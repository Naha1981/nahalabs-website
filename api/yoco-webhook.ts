import crypto from "node:crypto";
import { put, head } from "@vercel/blob";
import { sendLeadAlert } from "./_alert.js";
import { deliverable, buyerEmail } from "./_store-delivery.js";

/**
 * Yoco sends a signed POST here when an online payment succeeds, and this
 * endpoint delivers the files the buyer paid for.
 *
 * The payment notification does NOT carry the buyer's email address. Yoco's
 * payload is: amount, currency, createdDate, id, mode, status, type, metadata
 * and card details. So the checkout that produced the payment must carry
 * `metadata.productSlug` and `metadata.email`, which our own checkout creation
 * sets. A payment without both is never guessed at: it is alerted and left for
 * a person.
 *
 * Verification is the Standard Webhooks scheme Yoco uses:
 * HMAC-SHA256 over "{webhook-id}.{webhook-timestamp}.{raw body}", keyed with
 * the base64-decoded part of the `whsec_` secret, compared to the `v1` values
 * in `webhook-signature`, with a 3 minute timestamp tolerance.
 */

export const config = { api: { bodyParser: false } };

const OWNER = "ai-solutions@nahalabs.co.za";
const FROM = "NahaLabs <ai-solutions@nahalabs.co.za>";
const TOLERANCE_SECONDS = 300;

type Headers = Record<string, string | string[] | undefined>;

function headerValue(headers: Headers, name: string): string {
  const raw = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(raw)) return raw[0] || "";
  return String(raw || "");
}

export function verifySignature(rawBody: string, headers: Headers, secret: string): boolean {
  const id = headerValue(headers, "webhook-id");
  const timestamp = headerValue(headers, "webhook-timestamp");
  const signature = headerValue(headers, "webhook-signature");
  if (!id || !timestamp || !signature) return false;

  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) return false;

  const keyPart = String(secret).trim().replace(/^whsec_/, "");
  let key: Buffer;
  try {
    key = Buffer.from(keyPart, "base64");
  } catch {
    return false;
  }
  if (!key.length) return false;

  const expected = crypto.createHmac("sha256", key).update(`${id}.${timestamp}.${rawBody}`).digest();
  return signature
    .split(" ")
    .map((part) => part.split(","))
    .some(([version, value]) => {
      if (version !== "v1" || !value) return false;
      let given: Buffer;
      try {
        given = Buffer.from(value, "base64");
      } catch {
        return false;
      }
      return given.length === expected.length && crypto.timingSafeEqual(given, expected);
    });
}

async function readRawBody(req: any): Promise<string> {
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  return Buffer.concat(chunks).toString("utf8");
}

async function sendBuyerEmail(to: string, subject: string, text: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured");
  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], reply_to: OWNER, subject, text }),
  });
  if (!resp.ok) throw new Error(`Resend rejected the delivery email: ${resp.status} ${await resp.text().catch(() => "")}`);
}

async function alreadyDelivered(reference: string): Promise<boolean> {
  try {
    await head(`nahalabs/deliveries/${reference}.json`, { token: process.env.BLOB_READ_WRITE_TOKEN });
    return true;
  } catch {
    return false;
  }
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const secret = process.env.YOCO_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[yoco] YOCO_WEBHOOK_SECRET is not configured");
    return res.status(500).json({ error: "Webhook secret is not configured" });
  }

  let raw: string;
  try {
    raw = await readRawBody(req);
  } catch (error) {
    console.error("[yoco] could not read body", error);
    return res.status(400).json({ error: "Unreadable body" });
  }

  if (!verifySignature(raw, req.headers, secret)) {
    console.warn("[yoco] rejected a delivery with a bad or stale signature");
    return res.status(401).json({ error: "Invalid signature" });
  }

  let event: any;
  try {
    event = JSON.parse(raw);
  } catch {
    return res.status(400).json({ error: "Invalid JSON" });
  }

  if (event?.type !== "payment.succeeded") {
    return res.status(200).json({ ok: true, ignored: event?.type || "unknown" });
  }

  const payment = event.payload || {};
  const reference = String(payment.id || event.id || "unknown");
  const metadata = payment.metadata || {};
  const slug = String(metadata.productSlug || metadata.product || "").trim().toLowerCase();
  const email = String(metadata.email || metadata.buyerEmail || "").trim();
  const amount = Number(payment.amount || 0);
  const mode = String(payment.mode || "");

  const product = deliverable(slug);
  if (!product || !email) {
    await sendLeadAlert(
      `Yoco payment needs a person: ${reference}`,
      [
        `A payment succeeded but could not be delivered automatically.`,
        ``,
        `Payment: ${reference}`,
        `Mode: ${mode || "unknown"}`,
        `Amount: ${amount / 100} ZAR`,
        `Product slug in metadata: ${slug || "(none)"}`,
        `Buyer email in metadata: ${email || "(none)"}`,
        ``,
        `Nothing was emailed to a buyer. Check the payment in Yoco and send the files by hand.`,
      ].join("\n"),
    );
    return res.status(200).json({ ok: true, escalated: true });
  }

  if (amount !== product.amount * 100) {
    await sendLeadAlert(
      `Yoco payment amount does not match the product: ${reference}`,
      [
        `Paid ${amount / 100} ZAR for ${product.name}, which costs ${product.amount} ZAR.`,
        `Buyer: ${email}`,
        `Nothing was emailed. Check the payment before delivering.`,
      ].join("\n"),
      email,
    );
    return res.status(200).json({ ok: true, escalated: true });
  }

  if (await alreadyDelivered(reference)) {
    return res.status(200).json({ ok: true, duplicate: true });
  }

  const { subject, text } = buyerEmail(product, reference);
  let delivered = true;
  let failure = "";
  try {
    await sendBuyerEmail(email, subject, text);
  } catch (error) {
    delivered = false;
    failure = error instanceof Error ? error.message : String(error);
  }

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (blobToken) {
    try {
      await put(
        `nahalabs/deliveries/${reference}.json`,
        JSON.stringify({ reference, product: product.slug, email, amount, mode, delivered, failure, at: new Date().toISOString() }, null, 2),
        { access: "private", token: blobToken, contentType: "application/json", allowOverwrite: true },
      );
    } catch (error) {
      console.error("[yoco] could not record the delivery", error);
    }
  }

  if (!delivered) {
    await sendLeadAlert(
      `Delivery email failed for ${product.name}: ${reference}`,
      [
        `The buyer paid but the email did not go out.`,
        ``,
        `Product: ${product.name}`,
        `Buyer: ${email}`,
        `Payment: ${reference}`,
        `Error: ${failure}`,
        ``,
        `Send these by hand now:`,
        ...product.files.map((f) => `- ${f.label}: ${f.url}`),
      ].join("\n"),
      email,
    );
    // Yoco retries a non-2xx, which gives the email another chance.
    return res.status(500).json({ error: "Delivery email failed" });
  }

  return res.status(200).json({ ok: true, delivered: product.slug });
}
