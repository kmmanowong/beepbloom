// เสิร์ฟโฟลเดอร์ art/ (พรีวิว) ที่ http://localhost:8790 · node tools/serve_art.js
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "art"), PORT = +process.env.PORT || 8790;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff": "font/woff", ".svg": "image/svg+xml" };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, path.normalize(p).replace(/^([/\\])+/, ""));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(buf);
  });
}).listen(PORT, "127.0.0.1", () => console.log("serving art/ on http://localhost:" + PORT));
