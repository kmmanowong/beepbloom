// Beepbloom · เซิร์ฟเวอร์ทดสอบหน้าแอดมิน + หน้าแรกในเครื่อง (Node 22+ · node:sqlite)
// รัน _worker.js ตัวจริงที่ build แล้ว (prod/beepbloom) บน D1 จำลอง · ไฟล์ static เสิร์ฟจาก prod/beepbloom (ไม่มี _headers/CSP)
// รัน: python tools/build_locked.py แล้ว node tools/admin_dev.js → http://localhost:8793/admin
// - รหัสแอดมินในเครื่องเท่านั้น (แทนค่า hash ในสำเนาชั่วคราว ไม่แตะไฟล์ build): ชื่อผู้ใช้ Beepbloomadmin · รหัส "devadmin-local-1" (หรือตั้ง ADMIN_DEV_PW)
// - ใส่ผู้ใช้ตัวอย่าง 3 คน (mint_01 / nok@example.com / ploy_test) พร้อมประวัติ เซฟคลาวด์ ชาเลนจ์รายวัน ไว้ทดสอบแท็บ “ผู้ใช้”
// - ตรวจว่า ADM_GAMES (admin_server.js) ตรงกับ SHELVES (hub.src.html)
// - ฐานข้อมูลอยู่ในหน่วยความจำ (ปิดแล้วหาย) · ตั้ง ADMIN_DEV_DB=ไฟล์.sqlite เพื่อเก็บไว้
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto"), os = require("os"), { pathToFileURL } = require("url");
const { DatabaseSync } = require("node:sqlite");
const ARC = path.join(__dirname, ".."), ROOT = path.join(ARC, "prod", "beepbloom"), PORT = +process.env.PORT || 8793, PW = process.env.ADMIN_DEV_PW || "devadmin-local-1";

// ---- ADM_GAMES ↔ SHELVES ----
{
  const hub = fs.readFileSync(path.join(ARC, "hub.src.html"), "utf8"), adm = fs.readFileSync(path.join(ARC, "admin_server.js"), "utf8");
  const sh = [...(hub.match(/const SHELVES=\[([\s\S]*?)\];/) || [, ""])[1].matchAll(/\{id:"(\w+)"[^}]*ids:\[([^\]]*)\]/g)].flatMap(m => [...m[2].matchAll(/"(\w+)"/g)].map(x => x[1] + ":" + m[1]));
  const ag = [...(adm.match(/const ADM_GAMES = (\[[\s\S]*?\]\]);/) || [, ""])[1].matchAll(/\["(\w+)", "[^"]*", "(\w+)"\]/g)].map(m => m[1] + ":" + m[2]);
  const miss = sh.filter(x => !ag.includes(x)), extra = ag.filter(x => !sh.includes(x));
  console.log(miss.length || extra.length ? `⚠️ ADM_GAMES ไม่ตรง SHELVES · ขาด: ${miss.join(", ") || "-"} · เกิน: ${extra.join(", ") || "-"}` : `✓ ADM_GAMES ตรงกับ SHELVES (${sh.length} เกม)`);
}

// ---- D1 จำลอง ----
const raw = new DatabaseSync(process.env.ADMIN_DEV_DB || ":memory:");
const blobs = r => { if (r) for (const k in r) if (r[k] instanceof Uint8Array) r[k] = [...r[k]]; return r; };
const isRead = sql => /^\s*(SELECT|PRAGMA|WITH)\b/i.test(sql) || /\bRETURNING\b/i.test(sql);
const stmt = (sql, args = []) => ({
  sql, args,
  bind: (...a) => stmt(sql, a.map(v => v === undefined ? null : typeof v === "boolean" ? +v : v instanceof ArrayBuffer ? new Uint8Array(v) : v)),
  // D1 คืนค่า BLOB เป็น array ของตัวเลข → ทำแบบเดียวกัน
  first: async col => { const r = blobs(raw.prepare(sql).get(...args) ?? null); return col && r ? r[col] : r; },
  all: async () => ({ results: raw.prepare(sql).all(...args).map(blobs), meta: {} }),
  run: async () => { if (isRead(sql)) return { results: raw.prepare(sql).all(...args), meta: { changes: 0 } }; const r = raw.prepare(sql).run(...args); return { results: [], meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
  raw: async () => raw.prepare(sql).all(...args).map(o => Object.values(o)),
});
const DB = {
  prepare: sql => stmt(sql),
  batch: async ss => { raw.exec("BEGIN"); try { const out = []; for (const s of ss) out.push(await s.run()); raw.exec("COMMIT"); return out; } catch (e) { raw.exec("ROLLBACK"); throw e; } },
  exec: async sql => { raw.exec(sql); return { count: 1 }; },
};

// ---- static ----
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff": "font/woff", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".mp3": "audio/mpeg", ".ico": "image/x-icon" };
const ASSETS = {
  fetch: async req => {
    const u = new URL(req.url || req); let p = decodeURIComponent(u.pathname);
    if (p.endsWith("/")) p += "index.html";
    let f = path.join(ROOT, path.normalize(p).replace(/^([/\\])+/, ""));
    if (!f.startsWith(ROOT)) return new Response("forbidden", { status: 403 });
    if (!path.extname(f) && fs.existsSync(f + ".html")) f += ".html";
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response("not found", { status: 404 });
    return new Response(fs.readFileSync(f), { status: 200, headers: { "content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" } });
  },
};

(async () => {
  // สำเนา _worker.js ชั่วคราว: เปลี่ยน hash รหัสแอดมินเป็นรหัสทดสอบในเครื่อง
  const salt = crypto.randomBytes(16).toString("hex"), hash = crypto.pbkdf2Sync(PW, Buffer.from(salt, "hex"), 100000, 32, "sha256").toString("hex");
  let src = fs.readFileSync(path.join(ROOT, "_worker.js"), "utf8");
  src = src.replace(/const ADM_SALT = "[0-9a-f]+";/, `const ADM_SALT = "${salt}";`).replace(/const ADM_HASH = "[0-9a-f]+";/, `const ADM_HASH = "${hash}";`);
  if (!src.includes(hash)) throw new Error("แทนค่า ADM_HASH ไม่ได้");
  const tmp = path.join(os.tmpdir(), "bb_admin_dev_worker.mjs"); fs.writeFileSync(tmp, src);
  const W = (await import(pathToFileURL(tmp).href + "?t=" + Date.now())).default;
  const env = { DB, ASSETS };
  const call = (p, init = {}) => W.fetch(new Request("http://localhost:" + PORT + p, init), env, { waitUntil: () => { } });
  const hr = await call("/api/health"); console.log("health:", hr.status, (await hr.text()).slice(0, 120));
  await call("/api/me");   // สร้างตารางบัญชี
  seed();
  http.createServer(async (req, res) => {
    try {
      let body;
      if (req.method !== "GET" && req.method !== "HEAD") { const ch = []; for await (const c of req) ch.push(c); body = Buffer.concat(ch); }
      const h = new Headers(); for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") h.set(k, v);
      h.set("cf-connecting-ip", "127.0.0.1");
      const r = await W.fetch(new Request("http://localhost:" + PORT + req.url, { method: req.method, headers: h, body, redirect: "manual" }), env, { waitUntil: () => { } });
      const out = {}; r.headers.forEach((v, k) => { if (k !== "set-cookie" && k !== "content-security-policy" && k !== "strict-transport-security") out[k] = v; });
      const sc = typeof r.headers.getSetCookie === "function" ? r.headers.getSetCookie() : []; if (sc.length) out["set-cookie"] = sc;
      res.writeHead(r.status, out); res.end(Buffer.from(await r.arrayBuffer()));
    } catch (e) { console.error(e); res.writeHead(500); res.end("dev_500"); }
  }).listen(PORT, "127.0.0.1", () => console.log(`admin dev: http://localhost:${PORT}/admin  ·  หน้าแรก http://localhost:${PORT}/`));
})().catch(e => { console.error(e); process.exit(1); });

function seed() {
  if (raw.prepare("SELECT 1 FROM users WHERE id = 'u-mint'").get()) return;
  const now = Date.now(), D = 864e5, day = ms => new Date(ms + 7 * 36e5).toISOString().slice(0, 10);
  const ins = (sql, ...a) => raw.prepare(sql).run(...a);
  const users = [["u-mint", "local:u-mint", null, "mint_01", "Mint", "🐙", 40], ["u-nok", "1234567890", "nok@example.com", null, "Nok", "🦊", 9], ["u-ploy", "local:u-ploy", null, "ploy_test", "Ploy 50%_x", "🐼", 2]];
  for (const [id, sub, email, un, nick, av, age] of users) {
    ins("INSERT INTO users (id, google_sub, email, email_verified, display_name, picture, status, created, updated, last_login) VALUES (?, ?, ?, ?, ?, NULL, 'active', ?, ?, ?)", id, sub, email, email ? 1 : 0, email ? "Nok G." : null, now - age * D, now, now - age * 36e5);
    if (un) ins("INSERT INTO user_local (username, user_id, salt, hash, iter, created, updated) VALUES (?, ?, 'SALT-SHOULD-NOT-LEAK', 'HASH-SHOULD-NOT-LEAK', 1, ?, ?)", un, id, now - age * D, now - 5 * D);
    ins("INSERT INTO user_profiles (user_id, nickname, nick_set, avatar, title, verified_bounty, games, correct, wrong, best_streak, updated) VALUES (?, ?, 1, ?, 0, ?, ?, ?, ?, ?, ?)", id, nick, av, age * 1e6, age * 2, age * 15, age * 4, age, now);
    ins("INSERT INTO auth_sessions (id, user_id, created, expires, last_seen) VALUES (?, ?, ?, ?, ?)", "TOKEN-SHOULD-NOT-LEAK-" + id, id, now - D, now + 30 * D, now - age * 6e4);
  }
  ins("INSERT INTO user_recovery (user_id, idx, salt, hash, used) VALUES ('u-mint', 0, 'RSALT', 'RHASH', NULL), ('u-mint', 1, 'RSALT', 'RHASH', ?)", now);
  ins("INSERT INTO user_preferences (user_id, lang, sound, spoiler, hardcore, updated) VALUES ('u-mint', 'th', 1, 0, 0, ?)", now);
  for (let i = 0; i < 30; i++) ins("INSERT INTO user_history (user_id, game, mode, label, score, ok, n, best_streak, official, at) VALUES ('u-mint', ?, ?, NULL, ?, ?, 10, ?, ?, ?)", ["gl", "en", "jp"][i % 3], i % 2 ? "daily" : "classic", 5000 + i * 100, 5 + (i % 5), i % 7, i % 2, now - i * 0.7 * D);
  const daily = {}; for (let i = 0; i < 8; i++) daily[day(now - i * D)] = { s: 9000 - i * 100 };
  ins("INSERT INTO user_game_progress (user_id, game, data, mem, updated) VALUES ('u-mint', 'gl', ?, '{}', ?)", JSON.stringify({ daily, jr: { 0: { a: 1, b: 1 } }, life: 3 }), now - 36e5);
  ins("INSERT INTO user_game_progress (user_id, game, data, mem, updated) VALUES ('u-mint', 'en', ?, ?, ?)", JSON.stringify({ daily: { [day(now)]: 1 }, units: { 1: { u1: 3, u2: 2 } } }), JSON.stringify({ apple: [0, 3, 1, 0, 0, 0, 0, 1], dog: [0, 1, 0] }), now - D);
  ins("INSERT INTO user_achievements (user_id, achievement_id, unlocked_at) VALUES ('u-mint', 'first', ?), ('u-mint', 'streak7', ?)", now - 30 * D, now - 3 * D);
  ins("INSERT INTO user_character_collection (user_id, character_id, first_at) VALUES ('u-mint', 'luffy', ?)", now - D);
  ins("INSERT INTO account_migrations (user_id, pid, game, first_at, last_at, base) VALUES ('u-mint', 'aaa', 'gl', ?, ?, '{}'), ('u-mint', 'bbb', 'en', ?, ?, '{}')", now - 9 * D, now - D, now - 3 * D, now - 36e5);
  for (let i = 0; i < 5; i++) ins("INSERT INTO gl_daily (day, pid, eid, iph, name, score, ok, ms, flag, at, uid) VALUES (?, 'p1', 'e', 'i', 'Mint', ?, 8, 40000, ?, ?, 'u-mint')", day(now - i * D), 9000 - i * 50, i === 2 ? 1 : 0, now - i * D);
  ins("INSERT INTO en_daily (day, lv, pid, eid, iph, name, score, ok, n, hints, ms, flag, at, uid) VALUES (?, 2, 'p1', 'e', 'i', 'Mint', 8100, 9, 10, 0, 50000, 0, ?, 'u-mint')", day(now), now);
  ins("INSERT INTO ty_daily (day, lang, pid, eid, iph, name, score, cleared, wpm, acc, combo, ms, flag, at, uid) VALUES (?, 'th', 'p1', 'e', 'i', 'Mint', 3100, 22, 41.5, 0.97, 12, 60000, 0, ?, 'u-mint')", day(now), now);
  // ตัวนับ 7 วัน (ev_daily) ให้แดชบอร์ดมีข้อมูล
  const EV = { "pv:/": 140, "pv:/games/grand-line": 60, "pv:/games/english-quiz": 45, "pv:/games/desk-duel": 12, "pv:/games/bingo-party": 9, "pv:app": 4, "p:gl:daily": 40, "p:gl:classic": 22, "p:en:path": 30, "p:en:daily": 25, "p:jp:daily": 14, "p:tk:path": 18,
    "room:gl": 2, "room:dd": 2, "play:dd": 2, "join:dd": 18, "ddg:m": 3, "ddpl:m": 24, "room:pr_bn": 2, "play:pr_bn": 1, "prpl:bn": 9, "join:pr_bn": 10, "join:pr": 14, "pc:deck": 6, "pc:dice": 3, "login_fail": 5, "rate": 8, "bot": 1 };
  for (let i = 0; i < 7; i++) for (const [k, n] of Object.entries(EV)) ins("INSERT OR REPLACE INTO ev_daily (d, k, n) VALUES (?, ?, ?)", day(now - i * D), k, Math.max(0, Math.round(n * (0.5 + ((i * 7 + k.length) % 10) / 10))));
  ins("INSERT OR REPLACE INTO ev_daily (d, k, n) VALUES (?, 'adm_fail', 2)", day(now));
  console.log("seed: ผู้ใช้ตัวอย่าง 3 คน + ตัวนับ 7 วัน");
}
