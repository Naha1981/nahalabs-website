import { clientIp, rateLimit } from "./_rate-limit.js";
import { put } from "@vercel/blob";
import { sendLeadAlert } from "./_alert.js";

/**
 * Store notify capture.
 *
 * Every product in the NahaLabs store that is still in development has no buy
 * button. This is the only action on those products: leave an email address (and
 * optionally a WhatsApp number) and get told when the product opens, with the
 * final price, before anything is charged.
 *
 * Each submission is written as a private JSON blob so it survives past the
 * visitor's session, and a copy is emailed to the owner. Storage is the source of
 * truth; the email is only an alert, so a mail failure never fails the visitor.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,59}$/;

function clip(value: unknown, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  if (!await rateLimit(req, res, "store-notify", 12)) return;
  const ip = clientIp(req);
  const now = Date.now();

  try {
    const raw = typeof req.body === "string" ? JSON.parse(req.body) : req.body;

    // Honeypot: hidden from visitors, so only a bot fills it. Pretend success.
    if (clip(raw?.website, 500)) {
      return res.status(200).json({ ok: true, reference: `NL-NOTIFY-${now.toString(36).toUpperCase()}` });
    }

    const slug = clip(raw?.product, 60).toLowerCase();
    const productName = clip(raw?.productName, 120) || slug;
    const email = clip(raw?.email, 320);
    const phone = clip(raw?.phone, 40);
    const note = clip(raw?.note, 1000);

    if (!SLUG_RE.test(slug)) return res.status(400).json({ error: "Unknown product." });
    if (!email) return res.status(400).json({ error: "An email address is required." });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "Enter a valid email address." });

    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) {
      console.error("[store-notify] BLOB_READ_WRITE_TOKEN is not configured");
      return res.status(500).json({ error: "Notification storage is not configured yet. Please email ai-solutions@nahalabs.co.za directly." });
    }

    const reference = `NL-NOTIFY-${now.toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const day = new Date(now).toISOString().slice(0, 10);
    const record = {
      reference,
      submittedAt: new Date(now).toISOString(),
      product: slug,
      productName,
      email,
      phone,
      note,
      sourceIp: ip,
      userAgent: clip(req.headers?.["user-agent"], 300),
      pageUrl: clip(raw?.pageUrl, 500),
    };

    await put(`nahalabs/store-notify/${day}/${reference}.json`, JSON.stringify(record, null, 2), {
      access: "private",
      token,
      contentType: "application/json",
    });

    const lines = [
      `Store notify request (${reference})`,
      ``,
      `Product: ${productName} (${slug})`,
      `Email: ${email}`,
      phone ? `WhatsApp: ${phone}` : ``,
      note ? `` : ``,
      note ? `Note: ${note}` : ``,
      ``,
      `Page: ${record.pageUrl || `unknown`}`,
      `Stored: nahalabs/store-notify/${day}/${reference}.json`,
    ].filter((line) => line !== "");

    await sendLeadAlert(`Store notify: ${productName}`, lines.join("\n"), email);

    return res.status(200).json({ ok: true, reference, product: slug });
  } catch (error) {
    console.error("[store-notify]", error);
    return res.status(500).json({ error: "Something went wrong. Please email ai-solutions@nahalabs.co.za directly." });
  }
}
