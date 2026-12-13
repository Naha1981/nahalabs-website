import { clientIp, rateLimit } from "./_rate-limit.js";
import { put, get, list } from "@vercel/blob";
import { sendLeadAlert } from "./_alert.js";
import { storePrice, isPaused } from "./_store-prices.js";
import { deliverable, buyerEmail } from "./_store-delivery.js";
import { handleYocoWebhook } from "./_yoco-webhook.js";

/**
 * The Yoco payment webhook shares this function because the Hobby plan allows
 * 12 serverless functions and the site already has 12. vercel.json rewrites
 * /api/yoco-webhook here with __yoco=1. Signatures are checked against the raw
 * body, so the body parser is off and both paths read the stream themselves.
 */
export const config = { api: { bodyParser: false } };

async function readRawBody(req: any): Promise<string> {
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  return Buffer.concat(chunks).toString("utf8");
}

/**
 * Stores enquiry-form submissions so they are no longer lost.
 *
 * Previously the form only wrote to the visitor's own browser localStorage while
 * telling them the brief had been "transmitted" - nothing was ever sent anywhere
 * NahaLabs could read it. This writes each submission as a private JSON blob
 * (access: "private" - not reachable via a public URL) so it survives past the
 * visitor's session. Swap the storage call for a CRM/email integration later
 * without changing the client contract (POST -> { ok, reference } | { error }).
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;



function clip(value: unknown, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}


// The delivery email, sent from this endpoint so the success page can deliver
// without depending on the payment webhook. Same sender and same wording as the
// webhook path: both build the message with buyerEmail().
async function sendDeliveryEmail(to: string, subject: string, text: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured");
  const resp = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "NahaLabs <ai-solutions@nahalabs.co.za>",
      to: [to],
      reply_to: "ai-solutions@nahalabs.co.za",
      subject,
      text,
    }),
  });
  if (!resp.ok) throw new Error(`Resend rejected the delivery email: ${resp.status}`);
}

// Find a stored order by its reference. New orders are written to by-ref/ as
// well as the day folder, so the by-ref read is the fast path; the listing
// fallback finds orders placed before that index existed.
async function findOrder(reference: string, token: string): Promise<any | null> {
  try {
    const row = await get(`nahalabs/orders/by-ref/${reference}.json`, { access: "private", token, useCache: false });
    if (row?.stream) return await new Response(row.stream).json();
  } catch {
    // fall through to the listing
  }
  // Orders placed before the by-ref index: try the day folders around today.
  const nowMs = Date.now();
  for (const offset of [0, -1, 1, -2, 2]) {
    const day = new Date(nowMs + offset * 86400000).toISOString().slice(0, 10);
    try {
      const row = await get(`nahalabs/orders/${day}/${reference}.json`, { access: "private", token, useCache: false });
      if (row?.stream) return await new Response(row.stream).json();
    } catch {
      // try the next day
    }
  }
  try {
    const found = await list({ prefix: "nahalabs/orders/", token, limit: 1000 });
    const hit = (found.blobs || []).find((b: any) => String(b.pathname).endsWith(`/${reference}.json`));
    if (hit) {
      const row = await get(hit.pathname, { access: "private", token, useCache: false });
      if (row?.stream) return await new Response(row.stream).json();
    }
  } catch {
    // nothing found
  }
  return null;
}


// Ask Yoco whether a checkout has actually been paid, and for the right amount.
// Nothing is delivered on the strength of a reference or a payload alone: the
// order endpoint and the webhook both come through here first.
async function yocoCheckoutPaid(checkoutId: string, expectedAmount: number): Promise<{ paid: boolean; reason: string; debug?: any }> {
  const key = process.env.YOCO_CHECKOUT_KEY;
  if (!key) return { paid: false, reason: "not-configured" };
  if (!checkoutId) return { paid: false, reason: "no-checkout" };
  try {
    const resp = await fetch(`https://payments.yoco.com/api/checkouts/${encodeURIComponent(checkoutId)}`, {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
    });
    if (!resp.ok) return { paid: false, reason: `status-${resp.status}` };
    const data: any = await resp.json().catch(() => ({}));
    const amount = Number(data?.amount || 0);
    const status = String(data?.status || "").toLowerCase();
    // A checkout is only paid when Yoco says so in both places: a payment id and
    // a paid status. Either one alone is not enough.
    const paidStatuses = ["completed", "paid", "succeeded", "successful"];
    const paidFlag = Boolean(data?.paymentId) && paidStatuses.includes(status);
    if (!paidFlag) return { paid: false, reason: `unpaid-${status || "unknown"}`, debug: { status, amount, hasPaymentId: Boolean(data?.paymentId), keys: Object.keys(data || {}).slice(0, 20) } };
    if (amount !== expectedAmount) return { paid: false, reason: `amount-${amount}` };
    return { paid: true, reason: "paid", debug: { status, amount, hasPaymentId: Boolean(data?.paymentId), keys: Object.keys(data || {}).slice(0, 20) } };
  } catch (error) {
    return { paid: false, reason: "lookup-failed" };
  }
}

export { yocoCheckoutPaid };

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const isYocoWebhook = String(req.url || "").includes("__yoco=1") || String(req.headers?.["x-nahalabs-yoco"] || "") === "1";
  if (isYocoWebhook) {
    let raw = "";
    try {
      raw = await readRawBody(req);
    } catch (error) {
      console.error("[yoco] could not read body", error);
      return res.status(400).json({ error: "Unreadable body" });
    }
    const result = await handleYocoWebhook(raw, req.headers || {});
    return res.status(result.status).json(result.body);
  }

  if (!await rateLimit(req, res, "enquiries", 8)) return;
  const ip = clientIp(req);
  const now = Date.now();

  try {
    const bodyText = await readRawBody(req);
    const raw = bodyText ? JSON.parse(bodyText) : {};

    // Honeypot field: present in the form markup, hidden from real visitors via CSS,
    // and invisible to screen readers. Only a bot filling every field trips it.
    // Pretend success so the bot doesn't learn to adapt.
    if (clip(raw?.website, 500)) {
      return res.status(200).json({ ok: true, reference: `NL-ENQ-${now.toString(36).toUpperCase()}` });
    }

    // The success page calls this with the reference from the payment return
    // URL and the email the buyer used. It hands back that product's files and
    // sends the buyer email itself, so delivery never depends on a webhook.
    if (clip(raw?.kind, 40) === "recover") {
      const reference = clip(raw?.reference, 80);
      const email = clip(raw?.email, 320).toLowerCase();
      if (!reference || !EMAIL_RE.test(email)) {
        return res.status(400).json({ error: "Enter the email address you used on the order." });
      }
      const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
      if (!blobToken) {
        return res.status(503).json({ error: "Order lookup is not configured. Email ai-solutions@nahalabs.co.za and we will send the files." });
      }

      const stored = await findOrder(reference, blobToken);
      if (!stored || String(stored.email || "").toLowerCase() !== email) {
        return res.status(404).json({ error: "We could not find an order with that reference and email. Check the reference in your confirmation, or email ai-solutions@nahalabs.co.za." });
      }

      const product = deliverable(String(stored.productSlug || ""));
      if (!product) {
        return res.status(503).json({ error: "That order is fine but we cannot find its files. Email ai-solutions@nahalabs.co.za and we will send them by hand." });
      }

      // Payment gate. A reference is not a payment: Yoco has to say the checkout
      // is paid, and for the right amount, before a single file or email goes out.
      const paid = await yocoCheckoutPaid(String(stored.checkoutId || ""), product.amount * 100);
      if (!paid.paid) {
        console.log("[orders] recover refused, payment not confirmed", reference, paid.reason);
        return res.status(402).json({ v: 3, reason: paid.reason, error: "We have not received a payment for that order yet. If you have just paid, give it a minute and try again, or email ai-solutions@nahalabs.co.za with your reference." });
      }

      const deliveredPath = `nahalabs/deliveries/${reference}.json`;
      let already = false;
      try {
        already = Boolean(await get(deliveredPath, { access: "private", token: blobToken, useCache: false }));
      } catch {
        already = false;
      }

      let emailed = already;
      if (!already) {
        try {
          const { subject, text } = buyerEmail(product, reference, String(stored.name || "").trim().split(/\s+/)[0] || "");
          await sendDeliveryEmail(email, subject, text);
          emailed = true;
          await put(deliveredPath, JSON.stringify({ reference, product: product.slug, email, delivered: true, via: "success-page", at: new Date().toISOString() }, null, 2), {
            access: "private",
            token: blobToken,
            contentType: "application/json",
            addRandomSuffix: false,
            allowOverwrite: true,
          });
        } catch (error) {
          console.error("[orders] success page could not send the buyer email", error);
          emailed = false;
        }
      }

      return res.status(200).json({
        v: 3,
        paidReason: paid.reason,
        paidDebug: paid.debug,
        ok: true,
        reference,
        product: product.name,
        email,
        emailed,
        files: product.files.map((f) => ({ label: f.label, url: f.url, bytes: f.bytes })),
      });
    }

    // Store orders arrive with kind: "order" and a different shape: a product,
    // an amount and a buyer email. They get their own reference and their own
    // alert so an order is never mistaken for a website enquiry.
    if (clip(raw?.kind, 40) === "order") {
      const buyerName = clip(raw?.name, 200);
      const buyerEmail = clip(raw?.email, 320);
      const requestedSlug = clip(raw?.productSlug, 120);

      if (!buyerName || !buyerEmail || !requestedSlug) {
        return res.status(400).json({ error: "Name, email and product are required for an order." });
      }
      if (!EMAIL_RE.test(buyerEmail)) {
        return res.status(400).json({ error: "Enter a valid email address." });
      }

      // The price and the name come from the server's list, never from the
      // request: whatever amount the browser sends is ignored, so an order
      // cannot be priced by the visitor. A slug that is not on sale is refused.
      if (isPaused(requestedSlug)) {
        return res.status(503).json({ error: "This product is coming back shortly. Nothing has been charged." });
      }

      const priced = storePrice(requestedSlug);
      if (!priced) {
        return res.status(400).json({ error: "That product is not on sale right now." });
      }
      const product = priced.name;
      const productSlug = priced.slug;
      const amount = priced.amount;

      const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
      if (!blobToken) {
        console.error("[orders] BLOB_READ_WRITE_TOKEN is not configured");
        return res.status(500).json({ error: "Order storage is not configured yet. Please email ai-solutions@nahalabs.co.za directly." });
      }

      const orderReference = `NL-ORD-${now.toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const day = new Date(now).toISOString().slice(0, 10);

      // Create the Yoco checkout on the server, with the product, the buyer's
      // email and the buyer's first name in metadata. The payment webhook reads
      // that metadata to send the right files to the right address, so nothing
      // about who bought what is ever guessed once the money arrives.
      // If Yoco refuses, the order is still stored and alerted: no order is lost.
      let redirectUrl = "";
      let checkoutId = "";
      const yocoKey = process.env.YOCO_CHECKOUT_KEY || process.env.YOCO_SECRET_KEY;
      if (!yocoKey) {
        console.error("[orders] YOCO_SECRET_KEY is not configured, falling back to a manual payment link");
      } else {
        try {
          const checkoutResp = await fetch("https://payments.yoco.com/api/checkouts", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${yocoKey}`,
              "Content-Type": "application/json",
              "Idempotency-Key": orderReference,
            },
            body: JSON.stringify({
              amount: amount * 100,
              currency: "ZAR",
              successUrl: `https://www.nahalabs.co.za/store/?paid=1&ref=${encodeURIComponent(orderReference)}`,
              cancelUrl: `https://www.nahalabs.co.za/store/order/?product=${encodeURIComponent(productSlug)}&cancelled=1`,
              failureUrl: `https://www.nahalabs.co.za/store/order/?product=${encodeURIComponent(productSlug)}&failed=1`,
              metadata: {
                productSlug,
                email: buyerEmail,
                firstName: buyerName.trim().split(/\s+/)[0] || "",
                reference: orderReference,
              },
            }),
          });
          const checkout: any = await checkoutResp.json().catch(() => ({}));
          if (checkoutResp.ok && checkout?.redirectUrl) {
            redirectUrl = String(checkout.redirectUrl);
            checkoutId = String(checkout.id || "");
          } else {
            console.error("[orders] Yoco refused the checkout", checkoutResp.status, checkout);
          }
        } catch (error) {
          console.error("[orders] could not create the Yoco checkout", error);
        }
      }

      const order = {
        reference: orderReference,
        submittedAt: new Date(now).toISOString(),
        product,
        productSlug,
        amount,
        name: buyerName,
        email: buyerEmail,
        phone: clip(raw?.phone, 60),
        note: clip(raw?.note, 2000),
        sourceIp: ip,
        userAgent: clip(req.headers["user-agent"], 300),
        pageUrl: clip(raw?.pageUrl, 500),
        checkoutId,
        redirectUrl,
      };

      await put(`nahalabs/orders/${day}/${orderReference}.json`, JSON.stringify(order, null, 2), {
        access: "private",
        token: blobToken,
        contentType: "application/json",
      });

      // A copy keyed only by the reference, so the success page can find the
      // order without knowing which day it was placed.
      await put(`nahalabs/orders/by-ref/${orderReference}.json`, JSON.stringify(order, null, 2), {
        access: "private",
        token: blobToken,
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: true,
      });

      const orderLines = [
        `New store order (${orderReference})`,
        ``,
        `Product: ${product}`,
        `Product page: https://www.nahalabs.co.za/store/#/${productSlug}`,
        `Amount to charge: R${amount}`,
        ``,
        `Buyer: ${buyerName}`,
        `Email: ${buyerEmail}`,
        order.phone ? `Phone: ${order.phone}` : ``,
        order.note ? `Note from buyer: ${order.note}` : ``,
        ``,
        redirectUrl
          ? `The buyer was sent to the Yoco payment page. The files go out automatically when the payment clears.`
          : `Next step: reply to this email with the Yoco payment link for R${amount}, quoting ${orderReference}.`,
        redirectUrl ? `Checkout: ${redirectUrl}` : `Then send the delivery files once the payment reflects.`,
        ``,
        `Page: ${order.pageUrl || `unknown`}`,
        `Stored: nahalabs/orders/${day}/${orderReference}.json`,
      ].filter((line, index, all) => line !== `` || all[index - 1] !== ``);

      await sendLeadAlert(`New store order: ${product} - ${buyerName} (${orderReference})`, orderLines.join("\n"), buyerEmail);

      return res.status(200).json({ ok: true, reference: orderReference, redirectUrl });
    }

    const name = clip(raw?.name, 200);
    const company = clip(raw?.company, 200);
    const email = clip(raw?.email, 320);

    if (!name || !company || !email) {
      return res.status(400).json({ error: "Name, company and work email are required." });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Enter a valid email address." });
    }

    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) {
      console.error("[enquiries] BLOB_READ_WRITE_TOKEN is not configured");
      return res.status(500).json({ error: "Submission storage is not configured yet. Please email ai-solutions@nahalabs.co.za directly." });
    }

    const reference = `NL-ENQ-${now.toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const record = {
      reference,
      submittedAt: new Date(now).toISOString(),
      name,
      company,
      email,
      phone: clip(raw?.phone, 60),
      location: clip(raw?.location, 200),
      stakeholderType: clip(raw?.stakeholderType, 100),
      regionalDesk: clip(raw?.regionalDesk, 200),
      businessArea: clip(raw?.businessArea, 300),
      urgency: clip(raw?.urgency, 200),
      problem: clip(raw?.problem, 6000),
      sourceIp: ip,
      userAgent: clip(req.headers["user-agent"], 300),
      pageUrl: clip(raw?.pageUrl, 500),
    };

    await put(`nahalabs/enquiries/${new Date(now).toISOString().slice(0, 10)}/${reference}.json`, JSON.stringify(record, null, 2), {
      access: "private",
      token,
      contentType: "application/json",
    });

    const lines = [
      `New website enquiry (${reference})`,
      ``,
      `Name: ${name}`,
      `Company: ${company}`,
      `Email: ${email}`,
      record.phone ? `Phone: ${record.phone}` : ``,
      record.location ? `Location: ${record.location}` : ``,
      record.urgency ? `Urgency: ${record.urgency}` : ``,
      record.businessArea ? `Business area: ${record.businessArea}` : ``,
      ``,
      `What they need:`,
      record.problem || `(none given)`,
      ``,
      `Page: ${record.pageUrl || `unknown`}`,
      `Stored: nahalabs/enquiries/${new Date(now).toISOString().slice(0, 10)}/${reference}.json`,
    ];
    await sendLeadAlert(`New enquiry: ${name} (${company})`, lines.join("\n"), email);

    return res.status(200).json({ ok: true, reference });
  } catch (error) {
    console.error("[enquiries]", error);
    return res.status(500).json({ error: "Something went wrong. Please email ai-solutions@nahalabs.co.za directly." });
  }
}
