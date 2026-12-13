import crypto from "node:crypto";
import { put, head } from "@vercel/blob";
import { sendLeadAlert } from "./_alert.js";
import { deliverable, buyerEmail } from "./_store-delivery.js";

/**
 * Yoco sends a signed POST when an online payment succeeds, and this delivers
 * the files the buyer paid for.
 *
 * This lives inside api/enquiries.ts rather than as its own route because the
 * Hobby plan allows 12 serverless functions and the site already has 12.
 *
 * The payment notification does NOT carry the buyer's email address. Yoco's
 * payload is: amount, currency, createdDate, id, mode, status, type, metadata
 * and card details. So the checkout that produced the payment must carry
 * `metadata.productSlug` and `metadata.email`, which our own checkout creation
 * sets. A payment without both is never guessed at: it is alerted and left for
 * a person.
 *
 * Verification is the Standard Webhooks scheme Yoco uses: HMAC-SHA256 over
 * "{webhook-id}.{webhook-timestamp}.{raw body}", keyed with the base64-decoded
 * part of the `whsec_` secret, compared to the `v1` values in
 * `webhook-signature`, with a 3 minute timestamp tolerance.
 */

const OWNER = "ai-solutions@nahalabs.co.za";
const FROM = "NahaLabs <ai-solutions@nahalabs.co.za>";
const TOLERANCE_SECONDS = 300;

type Headers = Record<string, string | string[] | undefined>;
export type WebhookResult = { status: number; body: Record<string, unknown> };

function headerValue(headers: Headers, name: string): string {
  const raw = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(raw)) return raw[0] || "";
  return String(raw || "");
}

export function verifySignature(rawBody: string, headers: Headers, secret: string, nowSeconds = Math.floor(Date.now() / 1000)): boolean {
  const id = headerValue(headers, "webhook-id");
  const timestamp = headerValue(headers, "webhook-timestamp");
  const signature = headerValue(headers, "webhook-signature");
  if (!id || !timestamp || !signature) return false;

  const age = Math.abs(nowSeconds - Number(timestamp));
  if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) return false;

  const keyPart = String(secret).trim().replace(/^whsec_/, "");
  if (!keyPart) return false;
  const key = Buffer.from(keyPart, "base64");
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

export async function sendBuyerEmail(to: string, subject: string, text: string): Promise<void> {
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

export async function handleYocoWebhook(rawBody: string, headers: Headers): Promise<WebhookResult> {
  const secret = process.env.YOCO_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[yoco] YOCO_WEBHOOK_SECRET is not configured");
    return { status: 500, body: { error: "Webhook secret is not configured" } };
  }

  if (!verifySignature(rawBody, headers, secret)) {
    console.warn("[yoco] rejected a delivery with a bad or stale signature");
    return { status: 401, body: { error: "Invalid signature" } };
  }

  let event: any;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return { status: 400, body: { error: "Invalid JSON" } };
  }

  if (event?.type !== "payment.succeeded") {
    return { status: 200, body: { ok: true, ignored: event?.type || "unknown" } };
  }

  const payment = event.payload || {};
  const reference = String(payment.id || event.id || "unknown");
  const metadata = payment.metadata || {};
  const slug = String(metadata.productSlug || metadata.product || "").trim().toLowerCase();
  const email = String(metadata.email || metadata.buyerEmail || "").trim();
  const firstName = String(metadata.firstName || "").trim();
  const orderReference = String(metadata.reference || "").trim() || reference;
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
    return { status: 200, body: { ok: true, escalated: true } };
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
    return { status: 200, body: { ok: true, escalated: true } };
  }

  if (await alreadyDelivered(reference)) {
    return { status: 200, body: { ok: true, duplicate: true } };
  }

  // The payload says paid, but the payload is not the authority: ask Yoco.
  const checkoutId = String((metadata && (metadata.checkoutId || metadata.checkout)) || payment.checkoutId || "");
  if (checkoutId) {
    try {
      const key = process.env.YOCO_CHECKOUT_KEY;
      const resp = key
        ? await fetch(`https://payments.yoco.com/api/checkouts/${encodeURIComponent(checkoutId)}`, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } })
        : null;
      if (resp && resp.ok) {
        const data: any = await resp.json().catch(() => ({}));
        const confirmed = Boolean(data?.paymentId) || ["completed", "paid", "succeeded", "successful"].includes(String(data?.status || "").toLowerCase());
        if (!confirmed || Number(data?.amount || 0) !== product.amount * 100) {
          await sendLeadAlert(
            `Yoco payment not confirmed by Yoco for ${product.name}: ${reference}`,
            [`A webhook said the payment succeeded, but Yoco's checkout does not show it paid for the right amount.`, `Payment: ${reference}`, `Checkout: ${checkoutId}`, `Nothing was emailed to the buyer.`].join("\n"),
          );
          return { status: 200, body: { ok: true, escalated: true } };
        }
      }
    } catch (error) {
      console.error("[yoco] could not confirm the checkout with Yoco", error);
    }
  }

  const { subject, text } = buyerEmail(product, orderReference, firstName);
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
    return { status: 500, body: { error: "Delivery email failed" } };
  }

  return { status: 200, body: { ok: true, delivered: product.slug } };
}
