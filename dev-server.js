// Local test server (not deployed — see .vercelignore).
// Usage:
//   node dev-server.js          -> uses real keys from .env (real email + WhatsApp)
//   MOCK=1 node dev-server.js   -> no keys needed, prints what would be sent
// Then open http://localhost:3000/contact.html

const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;

// Load .env (simple KEY=VALUE parser)
const envFile = path.join(ROOT, ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

if (process.env.MOCK) {
  Object.assign(process.env, {
    RESEND_API_KEY: "mock", CONTACT_TO_EMAIL: process.env.CONTACT_TO_EMAIL || "bestechsmt@outlook.com",
    WHATSAPP_TOKEN: "mock", WHATSAPP_PHONE_NUMBER_ID: "mock", WHATSAPP_TO: process.env.WHATSAPP_TO || "917340717249",
  });
  global.fetch = async (url, opts) => {
    console.log(`\n[MOCK] POST ${url}\n${JSON.stringify(JSON.parse(opts.body), null, 2)}`);
    return { ok: true, status: 200, text: async () => "{}" };
  };
}

const handler = require("./api/contact.js");
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp", ".ico": "image/x-icon" };

http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === "/api/contact") {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = raw; }
      res.status = (c) => ((res.statusCode = c), res);
      res.json = (b) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(b)); };
      handler(req, res);
    });
    return;
  }

  let file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
  if (!file.startsWith(ROOT) || path.basename(file).startsWith(".")) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}).listen(PORT, () => console.log(`${process.env.MOCK ? "[MOCK MODE] " : ""}http://localhost:${PORT}/contact.html`));
