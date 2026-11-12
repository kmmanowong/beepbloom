// ใครคือหมาป่า · ส่วนของ _worker.js ที่ /api/ww/* ต้องใช้ บน D1 จำลอง (Node 22+ · node:sqlite · ใช้ d1() ตัวเดียวกับ WHO LIED?)
// ใช้โค้ดเซิร์ฟเวอร์ตัวจริง (ww_engine + ww_server) · ตัวช่วยเล็ก ๆ (clean/badText/limited/...) คัดลอกพฤติกรรมจาก worker.js
const fs = require("fs"), path = require("path");
const { d1 } = require("../../wl/tools/wl_d1.js");
const W = path.join(__dirname, "..");
function loadApi() {
  const src = fs.readFileSync(path.join(W, "ww_engine.js"), "utf8") + "\n" + fs.readFileSync(path.join(W, "ww_server.js"), "utf8");
  const pre = `
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_RE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
const E = (code, s = 400) => J({ error: code }, s);
const clean = (s, n = 20) => [...String(s ?? "").replace(/[\\u0000-\\u001f\\u007f-\\u009f<>]/g, "").replace(/\\s+/g, " ").trim()].slice(0, n).join("");
const badText = s => /(fuck|shit|เหี้ย|ควย)/i.test(String(s || ""));
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");
async function limited() { return false; }
async function evCount() {} async function evAdd() {}
const module = undefined;
`;
  return new Function(pre + src + "\nreturn wwApi;")();
}
const SCHEMA = ["CREATE TABLE IF NOT EXISTS ww_rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, expires INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS ww_seen (code TEXT NOT NULL, pid TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY (code, pid))"];
module.exports = { d1, loadApi, SCHEMA };
