// Vercel Serverless Function: POST /api/contact
// Sends the inquiry by email (Resend) and WhatsApp (Meta WhatsApp Cloud API).
// All credentials come from Vercel Environment Variables — nothing secret is shipped to the browser.

const LIMITS = { name: 100, company: 150, phone: 30, email: 150, topic: 120, message: 3000 };

const clean = (v, max) => String(v == null ? "" : v).replace(/\s+$/g, "").trim().slice(0, max);

const validPhone = (v) => {
  if (/[^\d+\s\-().]/.test(v)) return false;
  const p = v.replace(/[\s\-().]/g, "");
  return /^(\+?91|0)?[6-9]\d{9}$/.test(p) || /^\+(?!91)\d{8,15}$/.test(p);
};

const validEmail = (v) =>
  !/\.\./.test(v) && /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(v);

const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function sendEmail(d) {
  const { RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !CONTACT_TO_EMAIL) throw new Error("Email not configured");

  const rows = [
    ["Name", d.name],
    ["Company", d.company || "N/A"],
    ["Phone", d.phone],
    ["Email", d.email],
    ["Topic", d.topic],
  ]
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0"><b>${k}</b></td><td>${escapeHtml(v)}</td></tr>`)
    .join("");

  const html = `<h2>New website inquiry</h2><table>${rows}</table>
<h3>Requirement</h3><p style="white-space:pre-wrap">${escapeHtml(d.message)}</p>`;

  const text = `New website inquiry\n\nName: ${d.name}\nCompany: ${d.company || "N/A"}\nPhone: ${d.phone}\nEmail: ${d.email}\nTopic: ${d.topic}\n\nRequirement:\n${d.message}`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: CONTACT_FROM_EMAIL || "BESTech Website <onboarding@resend.dev>",
      to: CONTACT_TO_EMAIL.split(",").map((s) => s.trim()),
      reply_to: d.email,
      subject: `Inquiry: ${d.topic}${d.company ? ` - ${d.company}` : ""}`,
      html,
      text,
    }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
}

async function sendWhatsApp(d) {
  const { WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TO, WHATSAPP_TEMPLATE_NAME, WHATSAPP_TEMPLATE_LANG } =
    process.env;
  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_NUMBER_ID || !WHATSAPP_TO) throw new Error("WhatsApp not configured");

  // WhatsApp params can't contain newlines/tabs or 4+ consecutive spaces.
  const flat = (s) => s.replace(/[\r\n\t]+/g, " ").replace(/ {4,}/g, "   ").slice(0, 900);

  let payload;
  if (WHATSAPP_TEMPLATE_NAME) {
    // Approved template with 6 body variables: {{1}} name, {{2}} company, {{3}} phone, {{4}} email, {{5}} topic, {{6}} message
    payload = {
      type: "template",
      template: {
        name: WHATSAPP_TEMPLATE_NAME,
        language: { code: WHATSAPP_TEMPLATE_LANG || "en" },
        components: [
          {
            type: "body",
            parameters: [d.name, d.company || "N/A", d.phone, d.email, d.topic, d.message].map((t) => ({
              type: "text",
              text: flat(t),
            })),
          },
        ],
      },
    };
  } else {
    // Free-form text only works inside a 24h customer-service window. Use a template in production.
    payload = {
      type: "text",
      text: {
        body: `New website inquiry\n\nName: ${d.name}\nCompany: ${d.company || "N/A"}\nPhone: ${d.phone}\nEmail: ${d.email}\nTopic: ${d.topic}\n\n${d.message}`,
      },
    };
  }

  const r = await fetch(`https://graph.facebook.com/v21.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: WHATSAPP_TO.replace(/\D/g, ""), ...payload }),
  });
  if (!r.ok) throw new Error(`WhatsApp ${r.status}: ${await r.text()}`);
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: "Invalid request" });
    }
  }

  // Honeypot: real users never fill this hidden field.
  if (body.website) return res.status(200).json({ ok: true });

  const d = {};
  for (const k of Object.keys(LIMITS)) d[k] = clean(body[k], LIMITS[k]);
  d.topic = d.topic || "General Inquiry";

  if (!d.name || !d.message) {
    return res.status(400).json({ ok: false, error: "Please fill in your name and your requirement." });
  }
  if (!validPhone(d.phone)) {
    return res.status(400).json({ ok: false, error: "Please enter a valid phone number." });
  }
  if (!validEmail(d.email)) {
    return res.status(400).json({ ok: false, error: "Please enter a valid email address." });
  }

  const [email, whatsapp] = await Promise.allSettled([sendEmail(d), sendWhatsApp(d)]);
  if (email.status === "rejected") console.error("Email failed:", email.reason);
  if (whatsapp.status === "rejected") console.error("WhatsApp failed:", whatsapp.reason);

  if (email.status === "rejected" && whatsapp.status === "rejected") {
    return res.status(502).json({ ok: false, error: "Could not send your inquiry. Please call or email us directly." });
  }
  return res.status(200).json({
    ok: true,
    email: email.status === "fulfilled",
    whatsapp: whatsapp.status === "fulfilled",
  });
};
