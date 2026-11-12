// WHO LIED? · ตัวจำลอง D1 + ส่วนของ _worker.js ที่ /api/wl/* ต้องใช้ (สำหรับทดสอบในเครื่องด้วย Node 22+ · node:sqlite)
// ใช้โค้ดเซิร์ฟเวอร์ตัวจริง (wl_chars + wl_cases + wl_engine + wl_server) · ตัวช่วยเล็ก ๆ (clean/badText/limited/...) คัดลอกพฤติกรรมจาก worker.js
const fs = require("fs"), path = require("path"), { DatabaseSync } = require("node:sqlite");
const W = path.join(__dirname, "..");
function d1(file = ":memory:") {
  const db = new DatabaseSync(file);
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
  });
  return { prepare: sql => stmt(sql), batch: async ss => { const out = []; for (const s of ss) out.push(await s.run()); return out; }, raw: db };
}
function loadApi() {
  const src = require("./wl_cases_load.js").source() + "\n" + fs.readFileSync(path.join(W, "wl_server.js"), "utf8");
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
  return new Function(pre + src + "\nreturn wlApi;")();
}
// Party Rooms (/api/pr/*) ตัวจริงสำหรับทดสอบในเครื่อง: pr_room + แกนทุกเกมที่มี _ui.js + pr_server
function loadPrApi() {
  const P = path.join(W, "..", "pr"), G = path.join(P, "games");
  const keys = fs.readdirSync(G).filter(k => fs.existsSync(path.join(G, k, k + "_ui.js")) && fs.existsSync(path.join(G, k, k + "_core.js")));
  const src = fs.readFileSync(path.join(P, "pr_room.js"), "utf8") + "\n" + keys.map(k => fs.readFileSync(path.join(G, k, k + "_core.js"), "utf8")).join("\n") +
    "\nconst PRG = {" + keys.map(k => `${k}: make${k.toUpperCase()}Core()`).join(", ") + "};\nconst PR_PATH = {};\n" + fs.readFileSync(path.join(P, "pr_server.js"), "utf8");
  const pre = `
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_RE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
const E = (code, s = 400) => J({ error: code }, s);
const clean = (s, n = 20) => [...String(s ?? "").replace(/[\\u0000-\\u001f\\u007f-\\u009f<>]/g, "").replace(/\\s+/g, " ").trim()].slice(0, n).join("");
const badText = s => /(fuck|shit|เหี้ย|ควย)/i.test(String(s || ""));
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");
const rnd32 = () => crypto.getRandomValues(new Uint32Array(1))[0];
async function sha256hex(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function limited() { return false; }
async function evCount() {} async function evAdd() {}
const module = undefined;
`;
  return { keys, api: new Function(pre + src + "\nreturn prApi;")() };
}
const PR_SCHEMA = ["CREATE TABLE IF NOT EXISTS pr_rooms (code TEXT PRIMARY KEY, game TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, expires INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS pr_players (code TEXT NOT NULL, pid TEXT NOT NULL, name TEXT NOT NULL, joined INTEGER NOT NULL, PRIMARY KEY (code, pid))",
  "CREATE TABLE IF NOT EXISTS pr_moves (code TEXT NOT NULL, step INTEGER NOT NULL, pid TEXT NOT NULL, m TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (code, step, pid))"];
const SCHEMA = ["CREATE TABLE IF NOT EXISTS wl_rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, expires INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS wl_seen (code TEXT NOT NULL, pid TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY (code, pid))"];
module.exports = { d1, loadApi, SCHEMA, loadPrApi, PR_SCHEMA };
