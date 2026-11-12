// ใครคือหมาป่า · เซิร์ฟเวอร์ทดสอบในเครื่อง: ไฟล์จาก prod/beepbloom (หลัง python build.py) + /api/ww/* ตัวจริงบน D1 จำลอง (node:sqlite)
// รัน: node ww/tools/ww_dev.js  → http://localhost:8792/games/werewolf  (เปิดหลายแท็บ/หลายเบราว์เซอร์ = หลายผู้เล่น · ต้องมี 5 คนขึ้นไป)
// ตัวแปร WW_SPEED=5 เร่งเวลาเกม 5 เท่า (ไว้ทดสอบ UI จนจบเกมเร็ว ๆ) · PORT เปลี่ยนพอร์ต
const http = require("http"), fs = require("fs"), path = require("path");
const { d1, loadApi, SCHEMA } = require("./ww_d1.js");
const ROOT = path.join(__dirname, "..", "..", "prod", "beepbloom"), PORT = +process.env.PORT || 8792, SPEED = +process.env.WW_SPEED || 1;
const db = d1(); for (const s of SCHEMA) db.raw.exec(s);
const api = loadApi(), T0 = Date.now(), clock = () => Math.round(T0 + (Date.now() - T0) * SPEED);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff": "font/woff", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost:" + PORT);
  if (url.pathname.startsWith("/api/ww/")) {
    let body = null;
    if (req.method === "POST") { let s = ""; for await (const c of req) s += c; try { body = JSON.parse(s || "{}"); } catch (e) { body = {}; } }
    try {
      const r = await api({ method: req.method }, db, url, body, clock(), "dev");
      res.writeHead(r.status, { "content-type": "application/json", "cache-control": "no-store" }); res.end(await r.text());
    } catch (e) { console.error(e); res.writeHead(500); res.end(JSON.stringify({ error: "dev_500" })); }
    return;
  }
  if (url.pathname.startsWith("/api/")) { res.writeHead(404, { "content-type": "application/json" }); return res.end('{"error":"not_found"}'); }
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith("/")) p += "index.html";
  let f = path.join(ROOT, path.normalize(p).replace(/^([/\\])+/, ""));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (!path.extname(f) && fs.existsSync(f + ".html")) f += ".html";
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(buf);
  });
}).listen(PORT, "127.0.0.1", () => console.log(`WEREWOLF dev: http://localhost:${PORT}/games/werewolf  (speed x${SPEED})`));
