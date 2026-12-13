import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";

// The order endpoint writes to Blob and emails through Resend. Both are
// replaced here so the test exercises the real handler without writing a real
// order or sending a real email.
process.env.BLOB_READ_WRITE_TOKEN = "test-blob-token";
process.env.RESEND_API_KEY = "test-resend-key";
delete process.env.CONTENT_ADMIN_PASSWORD;

const sent: Array<Record<string, any>> = [];
(globalThis as any).fetch = async (url: string, init: any) => {
  sent.push({ url: String(url), body: JSON.parse(String(init?.body || "{}")) });
  return { ok: true, status: 200, text: async () => "" } as any;
};

const { default: enquiries } = await import("../api/enquiries.ts");
const { default: contentRecords } = await import("../api/content-records.ts");
const { storePrice, orderableProducts } = await import("../api/_store-prices.ts");

if (!(globalThis as any).__blobs) {
  throw new Error("the @vercel/blob stub is not linked; run: ln -s ../../tests/stubs/vercel-blob node_modules/@vercel/blob");
}

function fakeRes() {
  const out: any = { statusCode: 0, body: null, headers: {} };
  out.status = (code: number) => { out.statusCode = code; return out; };
  out.json = (body: any) => { out.body = body; return out; };
  out.setHeader = (k: string, v: string) => { out.headers[k] = v; };
  out.end = () => out;
  return out;
}

async function order(payload: Record<string, unknown>) {
  const res = fakeRes();
  sent.length = 0;
  const store = (globalThis as any).__blobs as Map<string, string>;
  const before = new Set(store.keys());
  await enquiries(
    { method: "POST", body: payload, headers: { "user-agent": "store-price-test" }, socket: { remoteAddress: "203.0.113.9" }, query: {} },
    res,
  );
  const written = [...store.entries()].filter(([path]) => !before.has(path) && String(path).startsWith("nahalabs/orders/"));
  const stored = written.length ? JSON.parse(written[written.length - 1][1]) : undefined;
  return { res, stored, alert: sent.find((s) => s.url.includes("resend"))?.body };
}

const LIVE = "small-business-financial-toolkit"; // the one live product in public/store/products.json

test("a legitimate order is priced from the server list", async () => {
  const { res, stored, alert } = await order({
    kind: "order", name: "Nomsa Dlamini", email: "nomsa@example.co.za",
    productSlug: LIVE, product: "Small Business Financial Toolkit", amount: 99,
  });
  assert.equal(res.statusCode, 200);
  assert.equal(stored.amount, 99);
  assert.equal(stored.product, "Small Business Financial Toolkit");
  assert.match(alert.text, /Amount to charge: R99/);
});

test("a tampered amount is ignored and the order is priced from the server", async () => {
  const { res, stored, alert } = await order({
    kind: "order", name: "Sipho Nkosi", email: "sipho@example.co.za",
    productSlug: LIVE, product: "Small Business Financial Toolkit", amount: 1,
  });
  assert.equal(res.statusCode, 200);
  assert.equal(stored.amount, 99, "stored amount must be the catalogue price");
  assert.match(alert.text, /Amount to charge: R99/);
  assert.doesNotMatch(alert.text, /R1\b/, "the buyer's amount must not reach the email");
});

test("a product that is not on sale is refused", async () => {
  const { res, stored, alert } = await order({
    kind: "order", name: "Test Buyer", email: "buyer@example.co.za",
    productSlug: "tenderready", product: "Tender Readiness Pack", amount: 1,
  });
  assert.equal(res.statusCode, 400);
  assert.match(res.body.error, /not on sale/);
  assert.equal(stored, undefined, "nothing may be stored for a refused order");
  assert.equal(alert, undefined, "no alert may be sent for a refused order");
});

test("an unknown product is refused", async () => {
  const { res } = await order({ kind: "order", name: "Test Buyer", email: "buyer@example.co.za", productSlug: "not-a-product", amount: 99 });
  assert.equal(res.statusCode, 400);
});

test("the server price list matches the catalogue for every live product", () => {
  const catalogue = JSON.parse(readFileSync(new URL("../public/store/products.json", import.meta.url), "utf8"));
  const live = catalogue.groups.flatMap((g: any) => g.products).filter((p: any) => p.status === "live");
  for (const p of live) {
    const priced = storePrice(p.slug);
    assert.ok(priced, `live product ${p.slug} is missing from api/_store-prices.ts`);
    assert.equal(priced.amount, p.price.from, `price for ${p.slug} differs from the catalogue`);
    assert.equal(priced.name, p.name);
  }
  for (const priced of orderableProducts()) {
    assert.ok(live.some((p: any) => p.slug === priced.slug), `${priced.slug} is orderable but not live in the catalogue`);
  }
});

test("a content session cookie is refused when no admin password is configured", async () => {
  const expiry = String(Date.now() + 8 * 3600 * 1000);
  const forged = createHmac("sha256", "").update(expiry).digest("hex");
  const res = fakeRes();
  await contentRecords(
    { method: "GET", headers: { cookie: `nahalabs_content_session=${expiry}.${forged}` }, query: {} },
    res,
  );
  assert.equal(res.statusCode, 401, "an empty signing key must not authenticate anyone");
});
