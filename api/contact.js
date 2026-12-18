// Contact form endpoint: POST /api/contact (Vercel serverless function).
// Emails the visitor's message to Devansh through Resend (https://resend.com).
// No packages needed: it calls Resend's HTTP API with the built-in fetch.
//
// Environment variables (Vercel → Project → Settings → Environment Variables):
//   RESEND_API_KEY  required: the API key from resend.com (starts with "re_")
//   CONTACT_TO      optional: inbox that receives messages (default below).
//                   Without a verified domain, Resend only delivers to the
//                   email address the Resend account was created with.
//   RESEND_FROM     optional: sender, once you verify your own domain in Resend,
//                   e.g. "Portfolio <contact@yourdomain.com>"

const DEFAULT_TO = "devanshrahatal@gmail.com";
const DEFAULT_FROM = "Portfolio Contact <onboarding@resend.dev>"; // Resend's test sender

const MAX = { name: 100, email: 200, message: 5000 };
// Optional "reason" flag from the form: tags the subject so the inbox sorts itself
const REASONS = { hiring: "Hiring", freelance: "Freelance", collab: "Collab", hello: "Hi" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Light per-IP rate limit: 5 messages per 10 minutes. It lives in memory, so it
// only covers one warm server instance, but it stops a page from being spammed.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const hits = (recent.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  return hits.length > MAX_PER_WINDOW;
}

const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  // Only accept posts from this site's own pages
  const origin = req.headers.origin;
  if (origin) {
    let originHost = "";
    try { originHost = new URL(origin).host; } catch (e) { /* bad header */ }
    if (originHost !== req.headers.host) return res.status(403).json({ error: "Forbidden." });
  }

  const { RESEND_API_KEY, CONTACT_TO, RESEND_FROM } = process.env;
  if (!RESEND_API_KEY) {
    console.error("Contact form: RESEND_API_KEY is not set.");
    return res.status(500).json({ error: "The mail server isn't configured yet." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { return res.status(400).json({ error: "Invalid request." }); }
  }
  body = body || {};

  // Honeypot: a hidden field people never see. Bots fill it; pretend it worked.
  if (body.website) return res.status(200).json({ ok: true });

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim();
  const message = String(body.message || "").trim();

  if (!name || !email || !message) return res.status(400).json({ error: "Please fill in your name, email and message." });
  if (name.length > MAX.name || email.length > MAX.email || message.length > MAX.message) {
    return res.status(400).json({ error: `Message is too long (max ${MAX.message} characters).` });
  }
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "That email address doesn't look right." });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket?.remoteAddress || "unknown";
  if (rateLimited(ip)) return res.status(429).json({ error: "Too many messages. Please try again in a few minutes." });

  const safeName = name.replace(/[\r\n]+/g, " ");
  const reason = REASONS[String(body.type || "")] || "";
  const tag = reason ? `[${reason}] ` : "";
  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: RESEND_FROM || DEFAULT_FROM,
        to: [CONTACT_TO || DEFAULT_TO],
        reply_to: email, // hitting Reply answers the visitor
        subject: `${tag}Portfolio message from ${safeName}`,
        text: `Name: ${safeName}\nEmail: ${email}\nReason: ${reason || "not given"}\n\n${message}`,
        html:
          `<p><strong>Name:</strong> ${escapeHtml(safeName)}<br>` +
          `<strong>Email:</strong> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a><br>` +
          `<strong>Reason:</strong> ${escapeHtml(reason || "not given")}</p>` +
          `<p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
      }),
    });
    if (!resp.ok) {
      const detail = await resp.text().catch(() => "");
      console.error(`Contact form: Resend returned ${resp.status}: ${detail.slice(0, 300)}`);
      return res.status(502).json({ error: "The mail server couldn't send it right now." });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Contact form: couldn't reach Resend:", err && err.message);
    return res.status(502).json({ error: "The mail server couldn't send it right now." });
  }
};
