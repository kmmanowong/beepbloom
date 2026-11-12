// Beepbloom · Cloudflare Pages advanced-mode worker (_worker.js) — ตรวจคำตอบและให้คะแนนที่เซิร์ฟเวอร์
//   /api/play/*   เกม (เดี่ยวและห้องแข่ง): ส่งโจทย์ทีละข้อ จับเวลา ตรวจคำตอบ คิดคะแนน — เบราว์เซอร์ไม่เคยรู้คำตอบล่วงหน้า
//   /api/rooms/*  ห้องแข่ง โค้ดเชิญ อันดับ เจ้าของห้องลบผู้เล่น/ปิดห้องเพื่อเฉลย
//   อื่นๆ          ส่งต่อไฟล์ static (env.ASSETS) ซึ่งยังใช้ _headers / _redirects
// ต้องผูก D1 ชื่อ DB · DATA ถูกฝังตอน build (รายชื่อเพลง + อีโมจิ ใช้เฉพาะฝั่งเซิร์ฟเวอร์)
const DATA = __SONGS__;
const SONGS = DATA.songs, DVER = DATA.ver;
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_RE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
const ROOM_TTL = 7 * 864e5, SESS_TTL = 6 * 36e5, MAX_PLAYERS = 200, NQ = 10, PER_IP_PER_ROOM = 3;
const SPEED_TOTAL = 60, SPEED_SECS = 7, SPEED_Q = 45, DAILY_SECS = 10, DAILY_KEEP_DAYS = 15, DAILY_PER_IP = 3, TZ_MS = 7 * 36e5;   // วันเปลี่ยนตามเวลาไทย
const dayKey = now => new Date(now + TZ_MS).toISOString().slice(0, 10);
function weekRange(now) { const d = new Date(now + TZ_MS); const dow = (d.getUTCDay() + 6) % 7; const mon = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow));
  const sun = new Date(mon.getTime() + 6 * 864e5); return [mon.toISOString().slice(0, 10), sun.toISOString().slice(0, 10)]; }
const comboMult = streak => streak >= 5 ? 3 : streak >= 3 ? 2 : 1;   // Bloom combo: 3 ติด x2 · 5 ติด x3
const GRACE = 0.25, LATE = 1.5, FAST = 0.7, FAST_FLAG = 3;
const LANGS = ["all", "th", "intl"], ERAS = ["old", "90s", "00s", "10s", "20s"], GENS = ["pop", "rock", "luk", "life", "kpop", "hiphop", "dance"];
const HDR = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin", "x-frame-options": "DENY", "cross-origin-resource-policy": "same-origin" };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: HDR });
const E = (code, s = 400) => J({ error: code }, s);
const clean = (s, n = 20) => [...String(s ?? "").replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩<>]/g, "").replace(/\s+/g, " ").trim()].slice(0, n).join("");
const BAD = /(fuck|fuk|fck|shit|sh1t|bitch|b1tch|cunt|nigg|fag|porn|rape|hitler|nazi|whore|slut|pussy|asshole|onlyfans|xxx|เหี้ย|ควย|หี(?!บ)|เย็ด|สัส|ไอ้สัตว์|อีดอก|แตด|จัญไร|ระยำ|ส้นตีน|เงี่ยน|กะหรี่|อีตัว|ร่าน)/i;
// ลิงก์/ช่องทางติดต่อในชื่อ (สแปมโฆษณาบนกระดานคะแนน) · ตรวจกับข้อความดิบ (ยังมีจุด)
const LINKY = /(https?:|www\.|\b[a-z0-9-]{2,}\s*\.\s*(com|net|org|io|co|me|ly|gg|xyz|th|app|link|bet|vip|club|online|site|shop)\b|t\.me|line\.me|bit\.ly|discord\.gg|ไลน์\s*ไอดี|แอดไลน์|@[a-z0-9_.]{4,})/i;
// ชื่อ/ชื่อห้อง/ข้อความสั้นจากผู้เล่น: มีคำหยาบ (ตัดช่องว่างและเครื่องหมายที่ใช้หลบออกก่อน) หรือมีลิงก์ = ใช้ไม่ได้
const cleanLabel = s => { const v = clean(s, 40); return v && !badText(v) ? v : ""; };   // ชื่อห้อง/หมวด: ใช้ไม่ได้ = ว่าง (แสดงชื่อหมวดปกติแทน)
const badText = s => { s = String(s || ""); return BAD.test(s.replace(/[\s._\-*0-9]/g, "")) || BAD.test(s.replace(/[\s._\-*]/g, "")) || LINKY.test(s); };
const keyOf = s => s.t.toLowerCase().replace(/\(.*?\)/g, "").replace(/[\s()\-–.,!?'’…]/g, "");
const KEYS = SONGS.map(keyOf);
const EK = SONGS.map(s => String(s.e || "").replace(/\uFE0F/g, ""));   // อีโมจิเหมือนกัน = ห้ามเป็นตัวหลอกของกันและกัน
const rnd32 = () => crypto.getRandomValues(new Uint32Array(1))[0];
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, "0")).join("");
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
const match = (s, f) => (!f.nw || s.n) && (f.lang === "all" || s.c === f.lang) && (!f.era.length || f.era.includes(s.y)) && (!f.gen.length || f.gen.includes(s.g));
function validFilter(f) {
  if (!f || typeof f !== "object" || !LANGS.includes(f.lang)) return null;
  const era = Array.isArray(f.era) ? [...new Set(f.era)].filter(x => ERAS.includes(x)) : [];
  const gen = Array.isArray(f.gen) ? [...new Set(f.gen)].filter(x => GENS.includes(x)) : [];
  const out = { lang: f.lang, era, gen }; if (f.nw) out.nw = 1; return out;
}
const poolIds = f => SONGS.map((s, i) => i).filter(i => match(SONGS[i], f));
// เลือก 10 ข้อ (ไม่ซ้ำชื่อเพลง) + ตัวหลอกข้อละ 3 (ภาษาเดียวกัน ไม่ซ้ำโจทย์ในเกม ไม่ซ้ำกันเองถ้าเลี่ยงได้)
function buildGame(f, r, avoid, nq = NQ) {
  const pool = poolIds(f), av = new Set(avoid || []);
  const order = shuffle(pool, r); const pref = [...order.filter(i => !av.has(i)), ...order.filter(i => av.has(i))];
  const seen = new Set(), qs = [];
  for (const i of pref) { if (seen.has(KEYS[i])) continue; seen.add(KEYS[i]); qs.push(i); if (qs.length === nq) break; }
  if (qs.length < 4) return null;
  const gk = new Set(qs.map(i => KEYS[i])), used = new Set(), all = SONGS.map((s, i) => i);
  const ds = qs.map(q => {
    const out = [], ck = new Set([KEYS[q]]);
    const tiers = [i => !gk.has(KEYS[i]) && !used.has(KEYS[i]) && !av.has(i), i => !gk.has(KEYS[i]) && !used.has(KEYS[i]), i => !gk.has(KEYS[i]), () => true];
    for (const src of [pool, all]) { for (const ok of tiers) {
      for (const i of shuffle(src, r)) { if (out.length === 3) break; if (SONGS[i].c !== SONGS[q].c || ck.has(KEYS[i]) || EK[i] === EK[q] || !ok(i)) continue; ck.add(KEYS[i]); out.push(i); }
      if (out.length === 3) break; } if (out.length === 3) break; }
    out.forEach(i => used.add(KEYS[i])); return out;
  });
  return { qs, ds };
}
function hintOf(i, lang) {
  const s = SONGS[i];
  if (lang === "th" && s.h && !/^ชื่อศิลปินขึ้นต้นด้วย/.test(s.h)) return s.h;
  const c = [...s.a][0];
  return lang === "th" ? `ชื่อศิลปินขึ้นต้นด้วย “${c}”` : `Artist name starts with “${c}”`;
}
const reveal = i => ({ id: i, e: SONGS[i].e, t: SONGS[i].t, a: SONGS[i].a });

let ready = false;
const IP_DAILY_CAP = 12;
// นับเหตุการณ์รายวัน (วันตามเวลาไทย) · ไม่ให้การนับทำให้คำขอพัง
async function evCount(db, k) { return evAdd(db, k, 1); }
async function evAdd(db, k, n) { if (!db || !(n > 0)) return; try { const d = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); await db.prepare("INSERT INTO ev_daily (d, k, n) VALUES (?1, ?2, ?3) ON CONFLICT(d, k) DO UPDATE SET n = n + ?3").bind(d, k, n).run(); } catch (e) { } }
async function init(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, kind TEXT NOT NULL, code TEXT, pid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)"),
    db.prepare("CREATE INDEX IF NOT EXISTS sessions_room ON sessions (code, pid)"),
    db.prepare("CREATE TABLE IF NOT EXISTS scores (code TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS rl (k TEXT PRIMARY KEY, n INTEGER NOT NULL, t INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS daily (day TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (day, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS gl_daily (day TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (day, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS df_daily (day TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, hints INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, uid TEXT, PRIMARY KEY (day, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS save_codes (h TEXT PRIMARY KEY, data TEXT NOT NULL, sum TEXT NOT NULL, iph TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS jp_daily (day TEXT NOT NULL, lv INTEGER NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, hints INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, uid TEXT, PRIMARY KEY (day, lv, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS en_daily (day TEXT NOT NULL, lv INTEGER NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, hints INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, uid TEXT, PRIMARY KEY (day, lv, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS ty_pdaily (day TEXT NOT NULL, lang TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, uid TEXT, PRIMARY KEY (day, lang, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS ty_rscores (code TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, name TEXT NOT NULL, wpm REAL NOT NULL, acc REAL NOT NULL, ms INTEGER NOT NULL, done INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, tm TEXT, at INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS ty_daily (day TEXT NOT NULL, lang TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, cleared INTEGER NOT NULL, wpm REAL NOT NULL, acc REAL NOT NULL, combo INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, uid TEXT, PRIMARY KEY (day, lang, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS en_scores (code TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL, hints INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS ar_daily (day TEXT NOT NULL, lv INTEGER NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, hints INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, uid TEXT, PRIMARY KEY (day, lv, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS yue_daily (day TEXT NOT NULL, lv INTEGER NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, hints INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, uid TEXT, PRIMARY KEY (day, lv, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS yue_scores (code TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL, hints INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS tq_daily (day TEXT NOT NULL, lv INTEGER NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, hints INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, uid TEXT, PRIMARY KEY (day, lv, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS tq_scores (code TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL, hints INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS tk_daily (day TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, hints INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, uid TEXT, PRIMARY KEY (day, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS tk_scores (code TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL, hints INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS dd_rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, expires INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS dd_players (code TEXT NOT NULL, pid TEXT NOT NULL, name TEXT NOT NULL, joined INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS dd_answers (code TEXT NOT NULL, r INTEGER NOT NULL, pid TEXT NOT NULL, a INTEGER NOT NULL, pts INTEGER, at INTEGER NOT NULL, PRIMARY KEY (code, r, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS wl_rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, expires INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS wl_seen (code TEXT NOT NULL, pid TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS ww_rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, expires INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS ww_seen (code TEXT NOT NULL, pid TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS pr_rooms (code TEXT PRIMARY KEY, game TEXT NOT NULL, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, expires INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS pr_players (code TEXT NOT NULL, pid TEXT NOT NULL, name TEXT NOT NULL, joined INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS pr_moves (code TEXT NOT NULL, step INTEGER NOT NULL, pid TEXT NOT NULL, m TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (code, step, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS ar_scores (code TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL, hints INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS hsk_daily (day TEXT NOT NULL, lv INTEGER NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, hints INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, uid TEXT, PRIMARY KEY (day, lv, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS hsk_scores (code TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL, hints INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS nj_daily (day TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, hints INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, uid TEXT, PRIMARY KEY (day, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS nj_scores (code TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL, hints INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS jp_scores (code TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL, hints INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS df_scores (code TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL, hints INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
  ]);
  await authInit(db);
  await adminInit(db);   // admin_sessions / admin_log / admin_settings / admin_fail (admin_server.js)
  // กันปั่นกระดานคะแนนรายวัน: IP เดียวส่งเกิน 12 รายการ/วัน/เกม (สร้าง pid ใหม่รัว ๆ) → รายการถัดไปติดธง (ยังเห็นคะแนนตัวเอง แต่อันดับอยู่ท้าย)
  // ตัวนับเหตุการณ์รายวัน (หน้าแอดมิน: ล็อกอินผิด · โดนจำกัดความถี่ · error 500)
  const DAILY = ["daily", "gl_daily", "df_daily", "jp_daily", "en_daily", "ty_pdaily", "ty_daily", "ar_daily", "yue_daily", "tq_daily", "tk_daily", "hsk_daily", "nj_daily"];
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS ev_daily (d TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (d, k))"),
    ...DAILY.map(t => db.prepare(`CREATE TRIGGER IF NOT EXISTS ${t}_ipcap AFTER INSERT ON ${t} WHEN NEW.iph != '' AND NEW.flag = 0 AND (SELECT COUNT(*) FROM ${t} WHERE day = NEW.day AND iph = NEW.iph) > ${IP_DAILY_CAP} BEGIN UPDATE ${t} SET flag = 1 WHERE rowid = NEW.rowid; END`)),
  ]);
  ready = true;
}
async function sha(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].slice(0, 12).map(x => x.toString(16).padStart(2, "0")).join(""); }
const ipHash = req => sha((req.headers.get("cf-connecting-ip") || "0") + "|" + new Date().toISOString().slice(0, 10) + "|beepbloom");
async function limited(db, iph, action, max) {
  const now = Date.now(), k = action + ":" + Math.floor(now / 36e5) + ":" + iph;
  const row = await db.prepare("INSERT INTO rl (k, n, t) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = n + 1 RETURNING n").bind(k, now).first();
  if (row && row.n === max + 1 && iph !== "global") await evCount(db, "rate");   // นับครั้งแรกที่เกิน (ต่อ IP/งาน/ชั่วโมง) ไม่นับซ้ำทุกคำขอ
  return row && row.n > max;
}
const publicRoom = (r, players) => ({ code: r.code, f: r.f, secs: r.secs, host: r.host, pl: r.pl, ver: r.ver, created: r.created, expires: r.expires, closed: !!r.closed, players,
  answers: r.closed ? r.qs.map(reveal) : null });
async function getRoom(db, code, now, game = "song") {
  if (!CODE_RE.test(code)) return null;
  const row = await db.prepare("SELECT data FROM rooms WHERE code = ?1 AND expires > ?2").bind(code, now).first();
  if (!row) return null;
  const r = JSON.parse(row.data);
  return (r.game || "song") === game ? r : null;   // ห้องของเกมอื่นใช้ร่วมโค้ดไม่ได้
}
async function rankOf(db, code, me) {
  const ahead = await db.prepare("SELECT COUNT(*) AS n FROM scores WHERE code = ?1 AND (flag < ?2 OR (flag = ?2 AND (score > ?3 OR (score = ?3 AND ms < ?4) OR (score = ?3 AND ms = ?4 AND at < ?5))))").bind(code, me.flag, me.score, me.ms, me.at).first();
  const total = await db.prepare("SELECT COUNT(*) AS n FROM scores WHERE code = ?1 AND flag < 9").bind(code).first();
  return { rank: ahead.n + 1, total: total.n };
}
// คำถามปัจจุบันในรูปที่ส่งให้เบราว์เซอร์ (ไม่มีคำตอบ)
function questionOut(st, now) {
  const q = SONGS[st.qs[st.k]];
  const left = Math.max(0, st.secs - (now - st.issued) / 1000);
  const g = st.mode === "speed" && st.deadline ? Math.max(0, (st.deadline - now) / 1000) : null;
  return { mode: st.mode || "classic", gleft: g === null ? null : Math.round(g * 100) / 100, streak: st.streak || 0, k: st.k, n: st.mode === "speed" ? null : st.qs.length, e: q.e, c: q.c, y: q.y, g: q.g, nw: q.n ? 1 : 0, secs: st.secs, left: Math.round(left * 100) / 100,
    opts: st.order.map(i => ({ t: SONGS[i].t, a: SONGS[i].a })), hinted: !!st.hinted, hint: st.hinted ? hintOf(st.qs[st.k], st.lang || "th") : null };
}
function settle(st, choice, why, now) {   // บันทึกผลข้อปัจจุบัน (เรียกเมื่อยังไม่ได้ตอบ)
  const t = (now - st.issued) / 1000, tAdj = Math.max(0, t - GRACE), late = t > st.secs + LATE;
  const correctIdx = st.order.indexOf(st.qs[st.k]);
  let ok = false, pts = 0, w = "timeout";
  if (!late && Number.isInteger(choice) && choice >= 0 && choice < st.order.length && why !== "away") {
    ok = choice === correctIdx; w = ok ? "ok" : "wrong";
    if (ok) { const left = Math.max(0, st.secs - tAdj); pts = Math.round(50 + 50 * left / st.secs); if (st.hinted) pts = Math.round(pts / 2); }
  } else if (why === "away") w = "away";
  st.streak = ok ? (st.streak || 0) + 1 : 0; st.best = Math.max(st.best || 0, st.streak);
  const mult = ok ? comboMult(st.streak) : 1; pts *= mult;
  const tt = Math.min(st.secs, ok ? tAdj : st.secs);
  st.res.push({ pts, t: Math.round(tt * 100) / 100, ok, h: !!st.hinted, why: w, fast: ok && t < FAST, m: mult });
  st.answered = true;
  return { ok, pts, correctIdx, why: w, t: tt, mult, streak: st.streak };
}
async function saveSession(db, sid, st, rev, done) {
  const r = await db.prepare("UPDATE sessions SET data = ?1, rev = rev + 1, done = ?2 WHERE sid = ?3 AND rev = ?4").bind(JSON.stringify(st), done ? 1 : 0, sid, rev).run();
  return r.meta && r.meta.changes === 1;
}
async function finalize(db, s, st, now) {
  const score = st.res.reduce((a, r) => a + r.pts, 0), ok = st.res.filter(r => r.ok).length, ms = Math.round(st.res.reduce((a, r) => a + r.t, 0) * 1000);
  const flag = st.res.filter(r => r.fast).length >= FAST_FLAG ? 1 : 0;
  const n = st.mode === "speed" ? st.res.length : st.qs.length;
  const out = { mode: st.mode || "classic", score, ok, n, ms, flag: !!flag, bestStreak: st.best || 0, perfect: n > 0 && ok === n && st.mode !== "speed",
    res: st.res.map(r => ({ pts: r.pts, t: r.t, ok: r.ok, h: r.h, why: r.why, m: r.m || 1 })) };
  if (s.kind === "room") {
    const room = await getRoom(db, s.code, now);
    await db.prepare("INSERT OR IGNORE INTO scores (code, pid, eid, name, score, ok, ms, flag, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)").bind(s.code, s.pid, hex(8), s.name, score, ok, ms, flag, now).run();
    const me = await db.prepare("SELECT score, ms, at, flag FROM scores WHERE code = ?1 AND pid = ?2").bind(s.code, s.pid).first();
    Object.assign(out, await rankOf(db, s.code, me));
    out.review = room && room.closed ? st.qs.map(reveal) : null;
  } else if (s.kind === "daily") {
    out.day = s.code; out.official = !!st.official;
    if (st.official) {
      await db.prepare("INSERT OR IGNORE INTO daily (day, pid, eid, iph, name, score, ok, ms, flag, at, uid) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)").bind(s.code, s.pid, hex(8), st.iph || "", s.name, score, ok, ms, flag, now, st.uid || null).run();
      const me = await db.prepare("SELECT score, ms, at, flag FROM daily WHERE day = ?1 AND pid = ?2").bind(s.code, s.pid).first();
      const ahead = await db.prepare("SELECT COUNT(*) AS n FROM daily WHERE day = ?1 AND (flag < ?2 OR (flag = ?2 AND (score > ?3 OR (score = ?3 AND ms < ?4) OR (score = ?3 AND ms = ?4 AND at < ?5))))").bind(s.code, me.flag, me.score, me.ms, me.at).first();
      const total = (await db.prepare("SELECT COUNT(*) AS n FROM daily WHERE day = ?1").bind(s.code).first()).n;
      out.rank = ahead.n + 1; out.total = total;
      out.better = total >= 10 ? Math.round(100 * (total - out.rank) / total) : null;   // แสดงเปอร์เซ็นไทล์เฉพาะเมื่อมีคนเล่นพอ
    }
    out.review = st.qs.slice(0, n).map(reveal);
  } else out.review = st.qs.slice(0, n).map(reveal);
  await recordRun(db, st.uid, "song", s.kind === "room" ? "room" : st.mode || "classic", s.kind === "room" ? s.code : null, score, ok, n, st.best || 0, s.kind === "daily" && !!st.official, now);
  return out;
}

// รหัสห้อง → path ของเกม (GET /api/room?code=XXXXXX) · ห้องปาร์ตี้ (pr/wl/ww/dd) และห้องดวลควิซ (rooms) · ข้ามห้องที่หมดอายุ · ไม่เขียนฐานข้อมูล
const ROOM_QUIZ = { gl: "/games/grand-line", df: "/games/devil-fruit", jp: "/games/jlpt-vocab", nj: "/games/ninja-quiz", hsk: "/games/hsk-vocab", en: "/games/english-quiz", ar: "/games/arabic-quiz", ty: "/games/typing-sprout", yue: "/games/cantonese-quiz", tq: "/games/thai-quiz", tk: "/games/thai-know-it-all", song: "/games/emoji-song-quiz" };
async function roomLookup(db, url, now) {
  const code = String(url.searchParams.get("code") || "").toUpperCase().replace(/[\s-]+/g, "");
  if (!/^[A-Z0-9]{6}$/.test(code)) return E("bad_code");
  const go = path => J({ path: path + "?room=" + code });
  const pr = await db.prepare("SELECT game FROM pr_rooms WHERE code = ?1 AND expires > ?2").bind(code, now).first();
  if (pr && typeof PR_PATH !== "undefined" && PR_PATH[pr.game]) return go(PR_PATH[pr.game]);
  for (const [t, path] of [["dd_rooms", "/games/desk-duel"], ["wl_rooms", "/games/who-lied"], ["ww_rooms", "/games/werewolf"]])
    if (await db.prepare(`SELECT 1 FROM ${t} WHERE code = ?1 AND expires > ?2`).bind(code, now).first()) return go(path);
  const q = await db.prepare("SELECT json_extract(data, '$.game') AS game FROM rooms WHERE code = ?1 AND expires > ?2").bind(code, now).first();
  if (q) return go(ROOM_QUIZ[q.game] || ROOM_QUIZ.song);
  return E("not_found", 404);
}

async function api(req, env, url) {
  const db = env.DB, p = url.pathname.replace(/\/+$/, "");
  if (p === "/api/health") {
    if (!db) return J({ ok: false, error: "no_db", hint: "ยังไม่ได้ผูกฐานข้อมูล D1 ชื่อ DB (Settings > Bindings) แล้ว deploy ใหม่" }, 503);
    try { await init(db); await db.prepare("SELECT COUNT(*) AS n FROM rooms").first(); return J({ ok: true, ver: DVER, build: "__BUILD__", db: "ok", songs: SONGS.length }); }
    catch (e) { return J({ ok: false, error: "db_error", detail: String(e && e.message || e).slice(0, 200) }, 500); }
  }
  if (!db) return E("no_db", 503);
  let body = null;
  if (req.method === "POST") {
    const o = req.headers.get("origin");
    if (!o || new URL(o).host !== url.host) return E("origin", 403);
    if (!/application\/json/.test(req.headers.get("content-type") || "")) return E("type", 415);
    const txt = await req.text(); if (txt.length > (p === "/api/sync" || p === "/api/save/create" || p === "/api/save/move-create" || p === "/api/admin/upload" ? 900000 : 6144)) return E("too_big", 413);
    try { body = JSON.parse(txt || "{}"); } catch { return E("bad"); }
    if (!body || typeof body !== "object") return E("bad");
  }
  await init(db);
  const now = Date.now(), iph = await ipHash(req);
  if (p === "/api/config" && req.method === "GET") return configApi(db, now);
  if (p.startsWith("/api/img/") && req.method === "GET") return imgServe(db, p);   // รูปที่แอดมินอัปโหลด (ป๊อปอัป) · แคชยาว
  if (p === "/api/room" && req.method === "GET") return roomLookup(db, url, now);   // หน้าแรก: กรอกรหัสห้อง → บอกว่าห้องอยู่เกมไหน (อ่านอย่างเดียว)
  // นับการเล่นเกมที่ไม่ผ่านเซิร์ฟเวอร์ (ROUND PAW PARTY เล่นในเครื่อง): รับเฉพาะคีย์ที่กำหนด · จำกัดต่อ IP
  if (p === "/api/ev" && req.method === "POST") {
    const k = String(body.k || ""); if (!/^pc:(deck|king|hilo|bomb|dice|hot)$/.test(k)) return E("bad");
    if (await limited(db, iph, "ev", 300)) return E("rate", 429);
    await evCount(db, k); return J({ ok: true });
  }   // ประกาศ / ปิดปรับปรุง / ซ่อนเกม (สาธารณะ)
  if (p.startsWith("/api/admin/")) return adminApi(req, db, url, body, now, iph, env);
  if (req.method === "POST") { const mt = await admMaint(db, p, body, now); if (mt) return mt; }   // ปิดปรับปรุง: ห้ามเริ่มเกม/สร้างห้องใหม่
  if (p.startsWith("/api/dd/")) return ddApi(req, db, url, body, now, iph);   // DESK DUEL: ไม่ใช้บัญชี (โพลถี่ ต้องเบา)
  if (p.startsWith("/api/wl/")) return wlApi(req, db, url, body, now, iph);   // WHO LIED?: เฉลยอยู่ฝั่งเซิร์ฟเวอร์ · ไม่ใช้บัญชี
  if (p.startsWith("/api/ww/")) return wwApi(req, db, url, body, now, iph);   // ใครคือหมาป่า: บทลับอยู่ฝั่งเซิร์ฟเวอร์ · ไม่ใช้บัญชี
  if (p.startsWith("/api/pr/")) return prApi(req, db, url, body, now, iph);   // เกมปาร์ตี้ใน pr/ (ตกปลาเสี่ยงดวง ฯลฯ): ไม่ใช้บัญชี
  const ACCT = ["/api/me", "/api/profile", "/api/sync", "/api/history", "/api/export", "/api/account"];
  const me = (ACCT.includes(p) || p === "/api/gl/start" || p === "/api/play/start" || p === "/api/gl/board" || p === "/api/gl/rooms" || p === "/api/df/start" || p === "/api/df/rooms" || p === "/api/df/board" || p === "/api/jp/start" || p === "/api/jp/rooms" || p === "/api/jp/board" || p === "/api/nj/start" || p === "/api/nj/rooms" || p === "/api/nj/board" || p === "/api/hsk/start" || p === "/api/hsk/rooms" || p === "/api/hsk/board" || p === "/api/en/start" || p === "/api/en/rooms" || p === "/api/en/board" || p === "/api/ar/start" || p === "/api/ar/rooms" || p === "/api/ar/board" || p === "/api/yue/start" || p === "/api/yue/rooms" || p === "/api/yue/board" || p === "/api/tq/start" || p === "/api/tq/rooms" || p === "/api/tq/board" || p === "/api/tk/start" || p === "/api/tk/rooms" || p === "/api/tk/board" || p === "/api/ty/start" || p === "/api/ty/board" || p === "/api/ty/finish" || p === "/api/ty/pstart" || p === "/api/ty/rooms" || p === "/api/ty/rstart") && authOn(env) ? await currentUser(req, env, db, url, now) : null;
  if (ACCT.includes(p)) return accountApi(req, env, db, url, body, now, iph, me);
  if (p === "/api/gl/board" && url.searchParams.get("type") === "all") return allTimeBoard(db, me);
  const nick = me ? (await profileOf(db, me.uid)) : null;
  if (p.startsWith("/api/gl/")) return glApi(req, db, url, body, now, iph, me, nick);
  if (p.startsWith("/api/df/")) return dfApi(req, db, url, body, now, iph, me, nick);
  if (p.startsWith("/api/jp/")) return jpApi(req, db, url, body, now, iph, me, nick);
  if (p.startsWith("/api/en/")) return enApi(req, db, url, body, now, iph, me, nick);
  if (p.startsWith("/api/ar/")) return arApi(req, db, url, body, now, iph, me, nick);
  if (p.startsWith("/api/yue/")) return yueApi(req, db, url, body, now, iph, me, nick);
  if (p.startsWith("/api/tq/")) return tqApi(req, db, url, body, now, iph, me, nick);
  if (p.startsWith("/api/tk/")) return tkApi(req, db, url, body, now, iph, me, nick);
  if (p.startsWith("/api/ty/")) return tyApi(req, db, url, body, now, iph, me, nick);
  if (p.startsWith("/api/hsk/")) return hskApi(req, db, url, body, now, iph, me, nick);
  if (p.startsWith("/api/nj/")) return njApi(req, db, url, body, now, iph, me, nick);
  if (p.startsWith("/api/save/")) return saveApi(req, db, p, body, now, iph);

  // ---------- เกม ----------
  if (p === "/api/play/start" && req.method === "POST") {
    const pid = String(body.pid || "");
    if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    if (body.mode === "room") {
      if (await limited(db, iph, "rs", 60)) return E("rate", 429);
      const code = String(body.code || "").toUpperCase(), room = await getRoom(db, code, now);
      if (!room) return E("not_found", 404);
      if (room.closed) return E("closed", 409);
      if (room.ver !== DVER) return E("stale", 409);
      const doneRow = await db.prepare("SELECT score FROM scores WHERE code = ?1 AND pid = ?2").bind(code, pid).first();
      if (doneRow) return E("played", 409);
      const open = await db.prepare("SELECT sid, data, rev FROM sessions WHERE code = ?1 AND pid = ?2 AND done = 0").bind(code, pid).first();
      if (open) { const st = JSON.parse(open.data); return J({ sid: open.sid, n: st.qs.length, secs: st.secs, resume: true, k: st.k, answered: !!st.answered, res: st.res.map(r => ({ pts: r.pts, ok: r.ok, h: r.h, why: r.why, t: r.t, m: r.m || 1 })), streak: st.streak || 0, hide: true }); }
      const name = nick ? nick.nickname : clean(body.name);
      if (!name) return E("name_bad");
      if (badText(name)) return E("name_bad");
      const low = name.toLowerCase();
      const taken = await db.prepare("SELECT 1 FROM scores WHERE code = ?1 AND pid != ?2 AND lower(name) = ?3 UNION SELECT 1 FROM sessions WHERE code = ?1 AND pid != ?2 AND lower(name) = ?3 LIMIT 1").bind(code, pid, low).first();
      if (taken) return E("name_taken", 409);
      const ipc = await db.prepare("SELECT COUNT(DISTINCT pid) AS n FROM sessions WHERE code = ?1 AND iph = ?2 AND pid != ?3").bind(code, iph, pid).first();
      if (ipc && ipc.n >= PER_IP_PER_ROOM) return E("ip_limit", 429);
      const cnt = await db.prepare("SELECT COUNT(DISTINCT pid) AS n FROM sessions WHERE code = ?1").bind(code).first();
      if (cnt && cnt.n >= MAX_PLAYERS) return E("full", 409);
      const sid = hex(16), st = { qs: room.qs, ds: room.ds, k: -1, issued: 0, order: [], hinted: false, answered: true, res: [], secs: room.secs, seed: rnd32(), lang: body.lang === "en" ? "en" : "th", uid: me ? me.uid : null };
      await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'room', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, code, pid, iph, name, JSON.stringify(st), now).run();
      return J({ sid, n: st.qs.length, secs: st.secs, hide: true }, 201);
    }
    if (await limited(db, iph, "ss", 150)) return E("rate", 429);
    // Daily Bloom: โจทย์ชุดเดียวกันทั้งวัน · นับคะแนนจริงครั้งแรกต่ออุปกรณ์ · ครั้งต่อไปเป็นโหมดฝึก
    if (body.mode === "daily") {
      const day = dayKey(now), name = nick ? nick.nickname : clean(body.name);
      if (!name || badText(name)) return E("name_bad");
      const open = await db.prepare("SELECT sid, data FROM sessions WHERE kind = 'daily' AND code = ?1 AND pid = ?2 AND done = 0 ORDER BY created DESC LIMIT 1").bind(day, pid).first();
      if (open) { const st = JSON.parse(open.data); return J({ sid: open.sid, n: st.qs.length, secs: st.secs, mode: "daily", day, official: !!st.official, resume: true, k: st.k, answered: !!st.answered, res: st.res.map(r => ({ pts: r.pts, ok: r.ok, h: r.h, why: r.why, t: r.t, m: r.m || 1 })), streak: st.streak || 0, hide: false }); }
      const played = await db.prepare("SELECT score FROM daily WHERE day = ?1 AND (pid = ?2 OR (uid IS NOT NULL AND uid = ?3))").bind(day, pid, me ? me.uid : "-").first();
      const ipc = played ? null : await db.prepare("SELECT COUNT(*) AS n FROM daily WHERE day = ?1 AND iph = ?2").bind(day, iph).first();
      const official = !played && !(ipc && ipc.n >= DAILY_PER_IP);
      const seedRow = await sha("daily|" + day + "|" + DVER + "|bloom-v1");
      const g = buildGame({ lang: "all", era: [], gen: [] }, mulberry(parseInt(seedRow.slice(0, 8), 16)), []);
      const sid = hex(16), st = { ...g, mode: "daily", k: -1, issued: 0, order: [], hinted: false, answered: true, res: [], secs: DAILY_SECS, seed: rnd32(), lang: body.lang === "en" ? "en" : "th", official, iph, uid: me ? me.uid : null };
      await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'daily', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, day, pid, iph, name, JSON.stringify(st), now).run();
      return J({ sid, n: st.qs.length, secs: st.secs, mode: "daily", day, official, best: played ? played.score : null, hide: false }, 201);
    }
    // เกมเดี่ยว: classic (10 ข้อ) หรือ speed (60 วินาที ตอบให้ได้มากที่สุด)
    const mode = body.mode === "speed" ? "speed" : "classic";
    const f = validFilter(body.f), secs = mode === "speed" ? SPEED_SECS : Number(body.secs);
    if (!f || ![7, 10, 15].includes(secs)) return E("bad");
    // เพลงที่ผู้เล่นเคยเจอแล้ว: bitmap (base64) ตามลำดับ SONGS ของเวอร์ชันนี้ — เลือกเพลงที่ยังไม่เคยเล่นก่อนเสมอ
    let avoid = Array.isArray(body.avoid) ? body.avoid.filter(x => Number.isInteger(x) && x >= 0 && x < SONGS.length).slice(0, 300) : [];
    if (typeof body.ver === "string" && body.ver !== DVER) return E("stale", 409);   // หน้าเว็บเก่ากว่าข้อมูลเพลง: ให้รีโหลด
    if (typeof body.seen === "string" && body.ver === DVER && body.seen.length <= Math.ceil(SONGS.length / 6) + 8 && /^[A-Za-z0-9+/]*={0,2}$/.test(body.seen)) {
      try { const bin = atob(body.seen); avoid = []; for (let i = 0; i < SONGS.length && (i >> 3) < bin.length; i++) if (bin.charCodeAt(i >> 3) & (1 << (i & 7))) avoid.push(i); } catch (e) { }
    }
    const g = buildGame(f, mulberry(rnd32()), avoid, mode === "speed" ? SPEED_Q : NQ);
    if (!g || (mode === "speed" && g.qs.length < 10)) return E("few");
    if (Math.random() < 0.05) await db.batch([db.prepare("DELETE FROM sessions WHERE created < ?1").bind(now - SESS_TTL), db.prepare("DELETE FROM rl WHERE t < ?1").bind(now - 2 * 36e5)]);
    const sid = hex(16), st = { ...g, mode, k: -1, issued: 0, order: [], hinted: false, answered: true, res: [], secs, seed: rnd32(), lang: body.lang === "en" ? "en" : "th", uid: me ? me.uid : null };
    await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'solo', NULL, ?2, ?3, NULL, ?4, ?5)").bind(sid, pid, iph, JSON.stringify(st), now).run();
    return J({ sid, n: mode === "speed" ? null : st.qs.length, secs, mode, total: mode === "speed" ? SPEED_TOTAL : null, hide: false }, 201);
  }
  if ((p === "/api/play/next" || p === "/api/play/answer" || p === "/api/play/hint") && req.method === "POST") {
    const sid = String(body.sid || "");
    if (!/^[a-f0-9]{32}$/.test(sid)) return E("bad");
    const s = await db.prepare("SELECT sid, kind, code, pid, name, data, rev, done, created FROM sessions WHERE sid = ?1").bind(sid).first();
    if (!s || s.kind === "gl" || s.kind === "df" || s.kind === "jp" || s.kind === "nj" || s.kind === "hsk" || s.kind === "en" || s.kind === "ar" || s.kind === "yue" || s.kind === "tq" || s.kind === "tk" || now - s.created > SESS_TTL) return E("no_session", 404);
    if (s.done) return E("finished", 409);
    const st = JSON.parse(s.data);
    const speedOver = () => st.mode === "speed" && st.deadline && now > st.deadline;
    if (p === "/api/play/next") {
      if (speedOver()) { if (st.k >= 0 && !st.answered) settle(st, null, "timeout", now); const fin = await finalize(db, s, st, now); if (!await saveSession(db, sid, st, s.rev, true)) return E("busy", 409); return J({ final: fin, timedOut: true }); }
      if (st.k >= 0 && !st.answered) {
        if ((now - st.issued) / 1000 > st.secs + LATE) settle(st, null, "timeout", now);   // หมดเวลาไปแล้ว: นับเป็นหมดเวลา
        else { return J({ q: questionOut(st, now), resumed: true }); }                         // ยังไม่ตอบ: ส่งข้อเดิม เวลาเดินต่อ (รีโหลดไม่ได้เวลาเพิ่ม)
        if (st.k === st.qs.length - 1) { const fin = await finalize(db, s, st, now); if (!await saveSession(db, sid, st, s.rev, true)) return E("busy", 409); return J({ final: fin, timedOut: true }); }
      }
      if (st.k >= st.qs.length - 1) return E("finished", 409);
      st.k++; st.issued = now; st.hinted = false; st.answered = false;
      if (st.mode === "speed" && !st.deadline) st.deadline = now + SPEED_TOTAL * 1000;
      const r = mulberry((st.seed ^ (st.k + 1) * 2654435761) >>> 0);
      st.order = shuffle([st.qs[st.k], ...st.ds[st.k]], r);
      if (!await saveSession(db, sid, st, s.rev, false)) return E("busy", 409);
      return J({ q: questionOut(st, now) });
    }
    if (st.k < 0 || st.answered) return E("no_question", 409);
    if (p === "/api/play/hint") {
      if ((now - st.issued) / 1000 > st.secs + LATE) return E("late", 409);
      if (!st.hinted) { st.hinted = true; st.lang = body.lang === "en" ? "en" : "th"; if (!await saveSession(db, sid, st, s.rev, false)) return E("busy", 409); }
      return J({ hint: hintOf(st.qs[st.k], body.lang === "en" ? "en" : "th") });
    }
    // answer
    const choice = body.choice === null || body.choice === undefined ? null : Number(body.choice);
    const lateSpeed = st.mode === "speed" && now > st.deadline + LATE * 1000;
    const r = settle(st, lateSpeed ? null : (Number.isInteger(choice) ? choice : null), body.why === "away" ? "away" : null, now);
    const last = st.k === st.qs.length - 1 || (st.mode === "speed" && now >= st.deadline);
    const out = { ok: r.ok, pts: r.pts, mult: r.mult, streak: r.streak, why: r.why, t: Math.round(r.t * 100) / 100, correct: s.kind === "room" ? null : r.correctIdx, id: s.kind === "room" ? null : st.qs[st.k],
      score: st.res.reduce((a, x) => a + x.pts, 0), last, gleft: st.mode === "speed" ? Math.max(0, Math.round((st.deadline - now) / 10) / 100) : null };
    if (last) out.final = await finalize(db, s, st, now);
    if (!await saveSession(db, sid, st, s.rev, last)) return E("busy", 409);
    return J(out);
  }

  // ---------- Daily / อันดับรวม ----------
  if (p === "/api/daily" && req.method === "GET") {
    const day = dayKey(now), c = await db.prepare("SELECT COUNT(*) AS n FROM daily WHERE day = ?1").bind(day).first();
    return J({ day, players: c ? c.n : 0, secs: DAILY_SECS, n: NQ });
  }
  if (p === "/api/board" && req.method === "GET") {
    if (await limited(db, iph, "bd", 600)) return E("rate", 429);
    const type = url.searchParams.get("type") === "week" ? "week" : "today", pid = String(url.searchParams.get("pid") || "");
    if (Math.random() < 0.02) await db.prepare("DELETE FROM daily WHERE day < ?1").bind(dayKey(now - DAILY_KEEP_DAYS * 864e5)).run();
    if (type === "today") {
      const day = dayKey(now);
      const rs = await db.prepare("SELECT pid, name, score, ok, ms, flag FROM daily WHERE day = ?1 ORDER BY flag ASC, score DESC, ms ASC, at ASC LIMIT 50").bind(day).all();
      const total = (await db.prepare("SELECT COUNT(*) AS n FROM daily WHERE day = ?1").bind(day).first()).n;
      let me = null; const mine = pid && await db.prepare("SELECT score, ms, at, flag FROM daily WHERE day = ?1 AND pid = ?2").bind(day, pid).first();
      if (mine) { const a = await db.prepare("SELECT COUNT(*) AS n FROM daily WHERE day = ?1 AND (flag < ?2 OR (flag = ?2 AND (score > ?3 OR (score = ?3 AND ms < ?4) OR (score = ?3 AND ms = ?4 AND at < ?5))))").bind(day, mine.flag, mine.score, mine.ms, mine.at).first(); me = { rank: a.n + 1, score: mine.score }; }
      return J({ type, day, total, me, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, ok: r.ok, flag: !!r.flag, me: !!pid && r.pid === pid })) });
    }
    const [from, to] = weekRange(now);
    const rs = await db.prepare("SELECT pid, name, SUM(score) AS score, COUNT(*) AS days FROM daily WHERE day >= ?1 AND day <= ?2 AND flag = 0 GROUP BY pid ORDER BY score DESC LIMIT 50").bind(from, to).all();
    const total = (await db.prepare("SELECT COUNT(DISTINCT pid) AS n FROM daily WHERE day >= ?1 AND day <= ?2 AND flag = 0").bind(from, to).first()).n;
    let me = null; if (pid) { const m = await db.prepare("SELECT SUM(score) AS s FROM daily WHERE day >= ?1 AND day <= ?2 AND flag = 0 AND pid = ?3").bind(from, to, pid).first();
      if (m && m.s != null) { const a = await db.prepare("SELECT COUNT(*) AS n FROM (SELECT pid, SUM(score) AS s FROM daily WHERE day >= ?1 AND day <= ?2 AND flag = 0 GROUP BY pid) WHERE s > ?3").bind(from, to, m.s).first(); me = { rank: a.n + 1, score: m.s }; } }
    return J({ type, from, to, total, me, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, days: r.days, me: !!pid && r.pid === pid })) });
  }
  // ---------- ห้องแข่ง ----------
  if (p === "/api/rooms" && req.method === "POST") {
    if (await limited(db, iph, "mk", 30)) return E("rate", 429);
    const f = validFilter(body.f), secs = Number(body.secs), host = clean(body.host);
    if (!f || ![7, 10, 15].includes(secs) || !host) return E("bad");
    if (badText(host)) return E("name_bad");
    const g = buildGame(f, mulberry(rnd32()), []);
    if (!g || g.qs.length < NQ) return E("few");
    await db.batch([
      db.prepare("DELETE FROM scores WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM sessions WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM rooms WHERE expires < ?1").bind(now),
      db.prepare("DELETE FROM sessions WHERE kind = 'solo' AND created < ?1").bind(now - SESS_TTL),
      db.prepare("DELETE FROM rl WHERE t < ?1").bind(now - 2 * 36e5),
    ]);
    const hostKey = hex(16);
    for (let k = 0; k < 8; k++) {
      const code = [...crypto.getRandomValues(new Uint8Array(6))].map(x => ALPH[x % ALPH.length]).join("");
      const room = { code, f, secs, host, pl: clean(body.pl, 60), ver: DVER, created: now, expires: now + ROOM_TTL, closed: false, hk: await sha(hostKey), qs: g.qs, ds: g.ds };
      const r = await db.prepare("INSERT OR IGNORE INTO rooms (code, data, created, expires) VALUES (?1, ?2, ?3, ?4)").bind(code, JSON.stringify(room), now, room.expires).run();
      if (r.meta && r.meta.changes === 1) return J({ ...publicRoom(room, 0), hostKey }, 201);
    }
    return E("busy", 503);
  }
  const m = p.match(/^\/api\/rooms\/([A-Za-z0-9]{6})(?:\/(scores|kick|close))?$/);
  if (!m) return E("not_found", 404);
  const code = m[1].toUpperCase(), act = m[2] || "";
  const room = await getRoom(db, code, now);
  if (!room) { if (await limited(db, iph, "nf", 40)) return E("rate", 429); return E("not_found", 404); }
  if (!act && req.method === "GET") {
    const c = await db.prepare("SELECT COUNT(*) AS n FROM scores WHERE code = ?1 AND flag < 9").bind(code).first();
    return J(publicRoom(room, c ? c.n : 0));
  }
  if (act === "scores" && req.method === "GET") {
    const pid = String(url.searchParams.get("pid") || "");
    const rs = await db.prepare("SELECT pid, eid, name, score, ok, ms, flag, at FROM scores WHERE code = ?1 AND flag < 9 ORDER BY flag ASC, score DESC, ms ASC, at ASC LIMIT ?2").bind(code, MAX_PLAYERS).all();
    return J({ closed: !!room.closed, list: (rs.results || []).map(r => ({ eid: r.eid, name: r.name, score: r.score, ok: r.ok, ms: r.ms, flag: !!r.flag, at: r.at, me: !!pid && r.pid === pid })) });
  }
  if ((act === "kick" || act === "close") && req.method === "POST") {
    if (await limited(db, iph, "hk", 60)) return E("rate", 429);
    if (await sha(String(body.hostKey || "")) !== room.hk) return E("forbidden", 403);
    if (act === "kick") {
      const eid = String(body.eid || "");
      const row = await db.prepare("SELECT pid FROM scores WHERE code = ?1 AND eid = ?2").bind(code, eid).first();
      if (!row) return E("not_found", 404);
      // ลบคะแนน และกันไม่ให้คนนั้นเล่นห้องนี้ใหม่ (คงประวัติ session ไว้แบบเล่นจบแล้ว)
      await db.batch([db.prepare("DELETE FROM scores WHERE code = ?1 AND eid = ?2").bind(code, eid),
        db.prepare("INSERT OR IGNORE INTO scores (code, pid, eid, name, score, ok, ms, flag, at) VALUES (?1, ?2, ?3, '', -1, 0, 0, 9, ?4)").bind(code, row.pid, "x" + hex(7), now)]);
      return J({ ok: true });
    }
    room.closed = true;
    await db.prepare("UPDATE rooms SET data = ?1 WHERE code = ?2").bind(JSON.stringify(room), code).run();
    return J(publicRoom(room, 0));
  }
  return E("method", 405);
}

// ===================== ย้ายเซฟด้วยรหัส (ไม่ต้องสมัคร) =====================
// เครื่องเก่าอัปโหลดความคืบหน้า → ได้รหัส 12 ตัว (ใช้ได้ครั้งเดียว ภายใน 7 วัน) → เครื่องใหม่กรอกรหัสแล้วรับเซฟไป
// เก็บแค่แฮชของรหัสในฐานข้อมูล · ข้อมูลถูกลบทันทีเมื่อรับเซฟหรือหมดอายุ
const SAVE_KEYS = ["glProg", "glMem", "dfProg", "dfMem", "jpProg", "jpMem", "njProg", "njMem", "njBook", "hskProg", "hskMem", "enProg", "enMem", "arProg", "arMem", "yueProg", "yueMem", "tqProg", "tqMem", "tkProg", "tkMem", "tkBook", "tyProg", "mmProg", "esq2", "esq2best", "esqDaily", "esqSeen", "esqStreak", "esqName", "esqLang", "esqSound", "bbMusic", "esqMode", "esqPid"];
const SAVE_TTL = 7 * 864e5, SAVE_ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const saveNorm = s => [...String(s || "").toUpperCase()].filter(c => SAVE_ALPH.includes(c)).join("");
async function saveHash(code) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("bbsave|" + code)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function saveApi(req, db, p, body, now, iph) {
  if (req.method !== "POST") return E("method", 405);
  if (p === "/api/save/create") {
    if (await limited(db, iph, "svc", 20)) return E("rate", 429);
    const d = body.data; if (!d || typeof d !== "object" || Array.isArray(d)) return E("bad");
    const data = {}; let n = 0;
    for (const k of SAVE_KEYS) if (typeof d[k] === "string" && d[k].length) { data[k] = d[k]; n++; }
    if (!n) return E("empty");
    const ds = JSON.stringify(data); if (ds.length > 850000) return E("too_big", 413);
    const sum = JSON.stringify(body.sum && typeof body.sum === "object" ? body.sum : {}).slice(0, 2000);
    if (Math.random() < 0.1) await db.prepare("DELETE FROM save_codes WHERE expires < ?1").bind(now).run();
    for (let k = 0; k < 6; k++) {
      const code = [...crypto.getRandomValues(new Uint8Array(12))].map(x => SAVE_ALPH[x % 32]).join("");
      const r = await db.prepare("INSERT OR IGNORE INTO save_codes (h, data, sum, iph, created, expires) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(await saveHash(code), ds, sum, iph, now, now + SAVE_TTL).run();
      if (r.meta && r.meta.changes === 1) return J({ code, expires: now + SAVE_TTL, keys: n }, 201);
    }
    return E("busy", 503);
  }
  // ย้ายโดเมน (beepbloom.pages.dev → beepbloom.com): หน้าเก่าฝากทุกคีย์ใน localStorage ไว้ครั้งเดียว → หน้าใหม่รับด้วยรหัสใน # (ใช้ได้ครั้งเดียว 1 วัน)
  if (p === "/api/save/move-create") {
    if (await limited(db, iph, "svm", 20)) return E("rate", 429);
    const d = body.data; if (!d || typeof d !== "object" || Array.isArray(d)) return E("bad");
    const data = {}; let n = 0;
    for (const k of Object.keys(d).slice(0, 400)) if (k.length <= 64 && typeof d[k] === "string" && d[k].length) { data[k] = d[k]; n++; }
    if (!n) return E("empty");
    const ds = JSON.stringify(data); if (ds.length > 850000) return E("too_big", 413);
    for (let k = 0; k < 6; k++) {
      const code = [...crypto.getRandomValues(new Uint8Array(12))].map(x => SAVE_ALPH[x % 32]).join("");
      const r = await db.prepare("INSERT OR IGNORE INTO save_codes (h, data, sum, iph, created, expires) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(await saveHash(code), ds, '{"move":1}', iph, now, now + 864e5).run();
      if (r.meta && r.meta.changes === 1) return J({ code, keys: n }, 201);
    }
    return E("busy", 503);
  }
  if (p === "/api/save/move-redeem") {
    if (await limited(db, iph, "svr", 30)) return E("rate", 429);
    const code = saveNorm(body.code); if (code.length !== 12) return E("bad_code");
    const h = await saveHash(code);
    const row = await db.prepare("SELECT data, sum, expires FROM save_codes WHERE h = ?1").bind(h).first();
    if (!row || row.expires < now || !/"move":1/.test(row.sum || "")) return E("not_found", 404);
    const del = await db.prepare("DELETE FROM save_codes WHERE h = ?1").bind(h).run();
    if (!del.meta || del.meta.changes !== 1) return E("not_found", 404);
    return J({ data: JSON.parse(row.data) });
  }
  if (p === "/api/save/peek" || p === "/api/save/redeem") {
    if (await limited(db, iph, "svr", 30)) return E("rate", 429);   // กันสุ่มเดารหัส
    const code = saveNorm(body.code); if (code.length !== 12) return E("bad_code");
    const h = await saveHash(code);
    const row = await db.prepare("SELECT data, sum, created, expires FROM save_codes WHERE h = ?1").bind(h).first();
    if (!row || row.expires < now) return E("not_found", 404);
    if (p === "/api/save/peek") return J({ sum: JSON.parse(row.sum || "{}"), created: row.created, expires: row.expires });
    const del = await db.prepare("DELETE FROM save_codes WHERE h = ?1").bind(h).run();   // ใช้ได้ครั้งเดียว
    if (!del.meta || del.meta.changes !== 1) return E("not_found", 404);
    return J({ data: JSON.parse(row.data), sum: JSON.parse(row.sum || "{}"), created: row.created });
  }
  return E("not_found", 404);
}
// __AUTHCODE__
// __GLCODE__
// __DFCODE__
// __JPCODE__
// __NJCODE__
// __HSKCODE__
// __ENCODE__
// __ARCODE__
// __YUECODE__
// __TQCODE__
// __TKCODE__
// __DDCODE__
// __WLCODE__
// __WWCODE__
// __PRCODE__
// __TYCODE__
// __ADMINCODE__
// ===================== ลิงก์แยกภาษา (?lang=en) =====================
// หน้าเว็บสร้างเป็นภาษาไทย · เปิดด้วย ?lang=en → สลับ title/description/การ์ดแชร์ (og/twitter) เป็นภาษาอังกฤษ
// ให้ Facebook/LINE/X เห็นข้อมูลภาษาที่ถูกต้องตอนแชร์ · ตัวหน้าเกมอ่าน ?lang เองแล้วตั้งภาษาให้
const SEO = /*__SEOMAP__*/{};
const seoKey = p => (p.replace(/\.html$/, "").replace(/\/index$/, "/").replace(/\/+$/, "") || "/");
const escA = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const reqLang = url => { const l = url.searchParams.get("lang"); return l === "en" || l === "th" ? l : ""; };
const withLang = (u, lang) => lang ? u + (u.includes("?") ? "&" : "?") + "lang=" + lang : u;
function setMeta(h, attr, name, val) {
  const re = new RegExp(`(<meta ${attr}="${name}" content=")[^"]*"`);
  return h.replace(re, `$1${escA(val)}"`);
}
function localizeHtml(h, url, lang) {
  h = h.replace(/<html lang="[^"]*"/, `<html lang="${lang}"`);
  if (lang !== "en") return h;
  const m = SEO[seoKey(url.pathname)];
  if (!m) return h;
  h = h.replace(/<title>[^<]*<\/title>/, `<title>${escA(m.title)}</title>`);
  h = setMeta(h, "name", "description", m.desc);
  for (const [a, n] of [["property", "og:title"], ["name", "twitter:title"]]) h = setMeta(h, a, n, m.title);
  for (const [a, n] of [["property", "og:description"], ["name", "twitter:description"]]) h = setMeta(h, a, n, m.desc);
  for (const [a, n] of [["property", "og:image:alt"], ["name", "twitter:image:alt"]]) h = setMeta(h, a, n, m.alt);
  if (m.img) for (const [a, n] of [["property", "og:image"], ["property", "og:image:secure_url"], ["name", "twitter:image"]]) h = setMeta(h, a, n, m.img);
  h = h.replace('<meta property="og:locale" content="th_TH">', '<meta property="og:locale" content="en_US">')
       .replace('<meta property="og:locale:alternate" content="en_US">', '<meta property="og:locale:alternate" content="th_TH">')
       .replace(/(<link rel="canonical" href=")([^"?]*)"/, '$1$2?lang=en"')
       .replace(/(<meta property="og:url" content=")([^"?]*)"/, '$1$2?lang=en"');
  return h;
}
// ---------- โดเมนหลัก beepbloom.com ----------
// www → โดเมนหลัก (301) · beepbloom.pages.dev (โดเมนเก่า, ไม่รวม stg/พรีวิว) → 301 สำหรับบอต/ไฟล์ · คนเปิดหน้าเว็บ: หน้าสั้น ๆ ฝากเซฟในเครื่อง แล้วพาไปโดเมนใหม่
const CANON = "https://beepbloom.com", OLD_HOST = "beepbloom.pages.dev";
const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|facebookcatalog|line-poker|linespider|twitterbot|discord|whatsapp|telegram|slack|embedly|preview|inspectiontool|lighthouse|headless/i;
const MOVE_JS = `(function(){var h=location.hash,T=${JSON.stringify(CANON)}+location.pathname+location.search;function go(x){location.replace(T+(x||h))}
try{if(localStorage.getItem("bbMoved")){go();return}var d={},n=0;for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k!=="bbMoved"){d[k]=localStorage.getItem(k);n++}}
if(!n){go();return}var ac=window.AbortController?new AbortController():null,t=setTimeout(function(){ac&&ac.abort();go()},5000);
fetch("/api/save/move-create",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({data:d}),signal:ac&&ac.signal}).then(function(r){return r.json().then(function(j){clearTimeout(t);
if(r.ok&&j.code){try{localStorage.setItem("bbMoved","1")}catch(e){}go("#bbmove="+j.code+(h.length>1?"&h="+encodeURIComponent(h.slice(1)):""))}else go()})}).catch(function(){clearTimeout(t);go()})}catch(e){go()}})();`;
const MOVE_HTML = n => `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Beepbloom ย้ายไป beepbloom.com</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#12152a;color:#f6f3ff;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:16px}a{color:#86e3ff}</style></head><body><p>Beepbloom ย้ายบ้านไป <b>beepbloom.com</b> แล้ว กำลังพาไปพร้อมเซฟของคุณ…<br><small>Moving you to beepbloom.com with your progress…</small><br><br><a id="go" href="${CANON}/">ไปเลย / Go</a></p><script nonce="${n}">${MOVE_JS}</script></body></html>`;
function hostMove(req, url) {
  if (url.hostname === "www.beepbloom.com") return Response.redirect(CANON + url.pathname + url.search, 301);
  if (url.hostname !== OLD_HOST || url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return null;   // API ของโดเมนเก่ายังใช้ได้ (หน้าเก่าที่เปิดค้าง + ฝากเซฟ)
  const ua = req.headers.get("user-agent") || "", html = req.method === "GET" && /text\/html/.test(req.headers.get("accept") || "");
  if (!html || BOT_UA.test(ua)) return Response.redirect(CANON + url.pathname + url.search, 301);
  const n = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, "0")).join("");
  return new Response(MOVE_HTML(n), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "link": `<${CANON}${url.pathname}>; rel="canonical"`,
    "content-security-policy": `default-src 'none'; script-src 'nonce-${n}'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`, "referrer-policy": "no-referrer" } });
}
// ---------- สถิติการเล่นรายวัน (ev_daily: เก็บถาวร ไม่หายตามห้อง/เซสชันที่หมดอายุ) ----------
// p:<เกม>:<โหมด> = เริ่มเล่น (บทเรียน path · daily · ฝึก ฯลฯ) · room:<เกม> = สร้างห้อง · join:dd/pr = เข้าห้องปาร์ตี้ · pc:<โหมด> = ROUND PAW PARTY (เล่นในเครื่อง ส่งผ่าน /api/ev)
const EV_GAMES = "gl|df|jp|nj|hsk|en|ar|yue|tq|tk|ty";
const EV_START = new RegExp(`^/api/(${EV_GAMES}|play)/(start|pstart|rstart)$`), EV_ROOM = new RegExp(`^/api/(${EV_GAMES})/rooms$`);
async function evKeyOf(req, url) {
  const p = url.pathname.replace(/\/+$/, ""), md = s => String(s || "").replace(/[^a-z0-9_]/gi, "").slice(0, 16).toLowerCase() || "-";
  const body = async () => { try { return await req.clone().json(); } catch (e) { return {}; } };
  let m = EV_START.exec(p);
  if (m) { const g = m[1] === "play" ? "song" : m[1]; return `p:${g}:${m[2] === "start" ? md((await body()).mode) : m[2]}`; }
  if ((m = EV_ROOM.exec(p))) return "room:" + m[1];
  if (p === "/api/rooms") return "room:song";
  if (p === "/api/dd/rooms") return "room:dd";
  if (p === "/api/dd/join") return "join:dd";
  if (p === "/api/wl/rooms") return "room:wl";
  if (p === "/api/wl/join") return "join:wl";
  if (p === "/api/ww/rooms") return "room:ww";
  if (p === "/api/ww/join") return "join:ww";
  if (p === "/api/pr/rooms") return "room:pr_" + md((await body()).game);
  if (p === "/api/pr/join") return "join:pr";
  return null;
}
// การเข้าชมหน้าเว็บ (pv:<path>): เปิดหน้า HTML จริง (ไม่นับบอต/prefetch/ไฟล์อื่น) · 304 = เปิดซ้ำจากแคชเบราว์เซอร์ก็นับ · pv:app = เปิดจากไอคอนแอปที่ติดตั้ง
const PV_PATH = /^\/$|^\/games\/[a-z0-9-]{2,40}$|^\/(privacy|terms|profile)$/;
function pageViewKey(req, url, res) {
  if (req.method !== "GET" || !(res.status === 200 || res.status === 304)) return null;
  if (url.hostname !== CANON.slice(8)) return null;   // นับเฉพาะเว็บจริง (stg/พรีวิวใช้ฐานข้อมูลเดียวกัน ไม่ให้ยอดทดสอบปน)
  if (!/text\/html/.test(req.headers.get("accept") || "") || /prefetch|prerender/i.test((req.headers.get("sec-purpose") || "") + (req.headers.get("purpose") || ""))) return null;
  if (res.status === 200 && !/text\/html/.test(res.headers.get("content-type") || "")) return null;
  if (BOT_UA.test(req.headers.get("user-agent") || "")) return null;
  const p = url.pathname.replace(/\.html$/, "").replace(/\/+$/, "") || "/";
  if (!PV_PATH.test(p)) return null;
  return url.searchParams.get("source") === "pwa" ? ["pv:" + p, "pv:app"] : ["pv:" + p];
}
const APP = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const moved = hostMove(req, url); if (moved) return moved;
    if (url.pathname.startsWith("/auth/")) {
      try { return await authRoutes(req, env, url); } catch (e) { console.error("auth error", e && e.message); await evCount(env.DB, "err500"); return Response.redirect(url.origin + "/?auth=fail", 302); }
    }
    if (url.pathname.startsWith("/api/")) {
      const evk = req.method === "POST" ? await evKeyOf(req, url) : null;
      try { const r = await api(req, env, url); if (evk && r.status < 300 && ctx && env.DB) ctx.waitUntil(evCount(env.DB, evk)); return r; } catch (e) { console.error("api error", url.pathname, e && e.stack || e); await evCount(env.DB, "err500"); return E("server", 500); }
    }
    // กันไฟล์ระบบหลุดเป็น static (กรณี deploy แบบ Workers) — ไม่ให้ใครโหลดซอร์สที่มีเฉลยได้
    if (/^\/(_worker|wrangler|\.assetsignore|README-DEPLOY)/i.test(url.pathname)) return new Response("Not found", { status: 404 });
    // ลิงก์สั้น (ทำในเวิร์กเกอร์เอง ไม่พึ่ง _redirects)
    const SHORT = { "/lucky-catch": "/games/lucky-catch", "/fishing": "/games/lucky-catch", "/fridge-thief": "/games/fridge-thief", "/fridge": "/games/fridge-thief", "/tower-race": "/games/tower-race", "/tower": "/games/tower-race", "/curry-shop": "/games/curry-shop", "/curry": "/games/curry-shop", "/bingo": "/games/bingo-party", "/court": "/games/court-of-whispers", "/court-of-whispers": "/games/court-of-whispers", "/wheel": "/games/spin-wheel", "/memory": "/games/memory", "/spin-wheel": "/games/spin-wheel", "/bingo-party": "/games/bingo-party", "/desk-duel": "/games/desk-duel", "/werewolf": "/games/werewolf", "/wolf": "/games/werewolf", "/deskduel": "/games/desk-duel", "/office": "/games/desk-duel", "/thai": "/games/thai-quiz", "/learn-thai": "/games/thai-quiz", "/thai-quiz": "/games/thai-quiz", "/thaiknow": "/games/thai-know-it-all", "/tk": "/games/thai-know-it-all", "/thai-know-it-all": "/games/thai-know-it-all", "/cantonese": "/games/cantonese-quiz", "/yue": "/games/cantonese-quiz", "/cantonese-quiz": "/games/cantonese-quiz", "/song": "/games/emoji-song-quiz", "/emoji-song-quiz": "/games/emoji-song-quiz", "/gl": "/games/grand-line", "/grandline": "/games/grand-line", "/grand-line": "/games/grand-line", "/whoami": "/games/grand-line", "/df": "/games/devil-fruit", "/devilfruit": "/games/devil-fruit", "/devil-fruit": "/games/devil-fruit", "/fruit": "/games/devil-fruit", "/jp": "/games/jlpt-vocab", "/jlpt": "/games/jlpt-vocab", "/jlpt-vocab": "/games/jlpt-vocab", "/nihongo": "/games/jlpt-vocab", "/nj": "/games/ninja-quiz", "/ninja": "/games/ninja-quiz", "/ninja-quiz": "/games/ninja-quiz", "/naruto": "/games/ninja-quiz", "/naruto-quiz": "/games/ninja-quiz", "/hsk": "/games/hsk-vocab", "/hsk-vocab": "/games/hsk-vocab", "/chinese": "/games/hsk-vocab", "/zh": "/games/hsk-vocab", "/english": "/games/english-quiz", "/en": "/games/english-quiz", "/english-quiz": "/games/english-quiz", "/arabic": "/games/arabic-quiz", "/ar": "/games/arabic-quiz", "/arabic-quiz": "/games/arabic-quiz", "/typing": "/games/typing-sprout", "/ty": "/games/typing-sprout", "/type": "/games/typing-sprout", "/typing-sprout": "/games/typing-sprout", "/games": "/#games" };
    const sp = url.pathname.replace(/\/+$/, "") || "/";
    if (SHORT[sp]) return Response.redirect(url.origin + SHORT[sp] + (SHORT[sp].includes("#") ? "" : url.search), 301);
    const sm = /^\/(r|g)\/([A-Za-z0-9]{4,8})$/.exec(url.pathname);
    if (sm) {
      // โค้ดห้องใช้ร่วมกันทั้งเว็บ: ดูว่าห้องเป็นของเกมไหนแล้วพาไปถูกเกม (เช่น กรอกโค้ด Grand Line ที่หน้าแรก)
      const code = sm[2].toUpperCase(); let game = sm[1] === "r" ? "song" : "gl";
      try { if (env.DB) { const row = await env.DB.prepare("SELECT data FROM rooms WHERE code = ?1").bind(code).first(); if (row) { const g = JSON.parse(row.data).game || "song"; game = g === "gl" || g === "df" || g === "jp" || g === "nj" || g === "hsk" || g === "en" || g === "ar" || g === "ty" || g === "yue" || g === "tq" || g === "tk" ? g : "song"; } else if (await env.DB.prepare("SELECT 1 FROM dd_rooms WHERE code = ?1").bind(code).first()) game = "dd"; else if (await env.DB.prepare("SELECT 1 FROM ww_rooms WHERE code = ?1").bind(code).first()) game = "ww"; else { const pr = await env.DB.prepare("SELECT game FROM pr_rooms WHERE code = ?1").bind(code).first(); if (pr && PR_PATH[pr.game]) game = "pr:" + pr.game; } } } catch (e) { }
      return Response.redirect(url.origin + (game.startsWith("pr:") ? PR_PATH[game.slice(3)] : game === "gl" ? "/games/grand-line" : game === "df" ? "/games/devil-fruit" : game === "jp" ? "/games/jlpt-vocab" : game === "nj" ? "/games/ninja-quiz" : game === "hsk" ? "/games/hsk-vocab" : game === "en" ? "/games/english-quiz" : game === "ar" ? "/games/arabic-quiz" : game === "yue" ? "/games/cantonese-quiz" : game === "tq" ? "/games/thai-quiz" : game === "tk" ? "/games/thai-know-it-all" : game === "dd" ? "/games/desk-duel" : game === "ww" ? "/games/werewolf" : game === "ty" ? "/games/typing-sprout" : "/games/emoji-song-quiz") + withLang("?room=" + code, reqLang(url)), 302);
    }
    const res = await env.ASSETS.fetch(req);
    const pv = pageViewKey(req, url, res); if (pv && ctx && env.DB) ctx.waitUntil(Promise.all(pv.map(k => evCount(env.DB, k))));
    if (/^\/admin(\.html)?\/?$/.test(url.pathname)) {   // หน้าแอดมิน: ห้ามติดแคช ห้ามเก็บเข้าเสิร์ชเอนจิน
      const hd = new Headers(res.headers); hd.set("cache-control", "no-store"); hd.set("x-robots-tag", "noindex, nofollow"); hd.set("referrer-policy", "no-referrer");
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers: hd });
    }
    const lang = reqLang(url);
    const isHtml = res.status === 200 && (res.headers.get("content-type") || "").includes("text/html");
    // ลิงก์ห้อง (?room=) : og:url ต้องคงโค้ดห้องไว้ ไม่งั้น Facebook/LINE จะพาไปหน้าเกมเปล่า ๆ และชื่อการ์ดบอกว่าเป็นคำท้า
    const code = (url.searchParams.get("room") || "").toUpperCase();
    if (/^[A-Z0-9]{4,8}$/.test(code) && /^\/games\/(emoji-song-quiz|grand-line|devil-fruit|jlpt-vocab|ninja-quiz|hsk-vocab|english-quiz|arabic-quiz|typing-sprout|cantonese-quiz|thai-quiz|thai-know-it-all)(\.html)?$/.test(url.pathname) && res.status === 200 && (res.headers.get("content-type") || "").includes("text/html")) {
      const gl = url.pathname.includes("grand-line"), dfg = url.pathname.includes("devil-fruit"), jpg = url.pathname.includes("jlpt-vocab"), njg = url.pathname.includes("ninja-quiz"), hkg = url.pathname.includes("hsk-vocab"), eng = url.pathname.includes("english-quiz"), arg = url.pathname.includes("arabic-quiz"), tyg = url.pathname.includes("typing-sprout"), yug = url.pathname.includes("cantonese-quiz"), tqg = url.pathname.includes("thai-quiz"), tkg = url.pathname.includes("thai-know-it-all");
      const full = withLang(url.origin + url.pathname.replace(/\.html$/, "") + "?room=" + code, lang), EN = lang === "en";
      const t = tkg ? `🛕 ท้าดวลห้อง ${code} · คนไทยแท้ต้องตอบได้` : tqg ? `🐘 ท้าแข่งห้อง ${code} · THAI QUIZ` : yug ? `🏮 ท้าแข่งห้อง ${code} · CANTONESE QUIZ` : tyg ? `⌨️ ท้าแข่งพิมพ์ห้อง ${code} · TYPING SPROUT` : arg ? `🌙 ท้าแข่งห้อง ${code} · ARABIC QUIZ` : eng ? `🇬🇧 ท้าแข่งห้อง ${code} · ENGLISH QUIZ` : hkg ? `🀄 ท้าแข่งห้อง ${code} · NEW HSK VOCAB QUIZ` : njg ? `🌀 ท้าแข่งห้อง ${code} · NINJA QUIZ` : jpg ? `🌱 ท้าแข่งห้อง ${code} · JLPT JAPANESE QUIZ` : dfg ? `🧪 ท้าแข่งห้อง ${code} · DEVIL FRUIT LAB` : gl ? `⚔️ ท้าแข่งห้อง ${code} · WHO AM I? Grand Line` : `🎤 ท้าแข่งห้อง ${code} · ทายเพลงจากอีโมจิ`;
      const d = tkg ? "เพื่อนท้าคุณตอบควิซคนไทยแท้ชุดเดียวกัน ใครไทยแท้กว่าชนะ! กดลิงก์แล้วเล่นได้เลย ไม่บังคับสมัคร" : tqg ? "เพื่อนท้าคุณตอบคำถามภาษาไทยชุดเดียวกัน ใครคะแนนสูงกว่าชนะ! กดลิงก์แล้วเล่นได้เลย ไม่บังคับสมัคร" : yug ? "เพื่อนท้าคุณทายศัพท์ภาษาจีนกวางตุ้งชุดเดียวกัน ใครคะแนนสูงกว่าชนะ! กดลิงก์แล้วเล่นได้เลย ไม่บังคับสมัคร" : tyg ? "เพื่อนท้าคุณแข่งพิมพ์ข้อความเดียวกัน ใครพิมพ์จบเร็วกว่าชนะ! กดลิงก์แล้วเล่นได้เลย ไม่บังคับสมัคร" : arg ? "เพื่อนท้าคุณตอบคำถามภาษาอาหรับชุดเดียวกัน ใครคะแนนสูงกว่าชนะ! กดลิงก์แล้วเล่นได้เลย ไม่บังคับสมัคร" : eng ? "เพื่อนท้าคุณตอบคำถามภาษาอังกฤษชุดเดียวกัน ใครคะแนนสูงกว่าชนะ! กดลิงก์แล้วเล่นได้เลย ไม่บังคับสมัคร" : hkg ? "เพื่อนท้าคุณทายศัพท์ภาษาจีนชุดเดียวกัน ใครคะแนนสูงกว่าชนะ! กดลิงก์แล้วเล่นได้เลย ไม่บังคับสมัคร" : njg ? "เพื่อนท้าคุณตอบคำถามโลกนินจาชุดเดียวกัน ใครคะแนนสูงกว่าชนะ! กดลิงก์แล้วเล่นได้เลย ไม่บังคับสมัคร" : jpg ? "เพื่อนท้าคุณทายศัพท์ญี่ปุ่นชุดเดียวกัน ใครคะแนนสูงกว่าชนะ! กดลิงก์แล้วเล่นได้เลย ไม่บังคับสมัคร" : dfg ? "เพื่อนท้าคุณทายผลปีศาจชุดเดียวกัน ใครคะแนนสูงกว่าชนะ! กดลิงก์แล้วเล่นได้เลย ไม่บังคับสมัคร" : gl ? "เพื่อนท้าคุณทายตัวละครชุดเดียวกัน ใครค่าหัวสูงกว่าชนะ! กดลิงก์แล้วเล่นได้เลย ไม่บังคับสมัคร" : "เพื่อนท้าคุณทายเพลงชุดเดียวกัน ใครคะแนนสูงกว่าชนะ! กดลิงก์แล้วเล่นได้เลย ไม่บังคับสมัคร";
      const gname = tkg ? "THAI KNOW-IT-ALL" : tqg ? "THAI QUIZ" : yug ? "CANTONESE QUIZ" : tyg ? "TYPING SPROUT" : arg ? "ARABIC QUIZ" : eng ? "ENGLISH QUIZ" : hkg ? "NEW HSK VOCAB QUIZ" : njg ? "NINJA QUIZ" : jpg ? "JLPT JAPANESE QUIZ" : dfg ? "DEVIL FRUIT LAB" : gl ? "WHO AM I? Grand Line" : "Emoji Song Quiz";
      const what = tkg ? "the same real-Thai trivia questions" : tqg ? "the same Thai questions" : yug ? "the same Cantonese words" : tyg ? "a typing race on the same text" : arg ? "the same Arabic questions" : eng ? "the same English questions" : hkg ? "the same Chinese words" : njg ? "the same ninja-world questions" : jpg ? "the same Japanese words" : dfg ? "the same Devil Fruit mysteries" : gl ? "the same characters" : "the same songs";
      const tt = EN ? `${t.split(" ")[0]} Room ${code} challenge · ${gname}` : t;
      const dd = EN ? `A friend challenged you to ${what}. ${tyg ? "Fastest finish" : "Highest " + (gl ? "Bounty" : "score")} wins! Tap the link and play right away, no sign-up needed.` : d;
      let h = localizeHtml(await res.text(), url, lang || "th");
      h = h.replace(/(<meta property="og:url" content=")[^"]*"/, `$1${full}"`)
           .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${escA(tt)}"`).replace(/(<meta name="twitter:title" content=")[^"]*"/, `$1${escA(tt)}"`)
           .replace(/(<meta property="og:description" content=")[^"]*"/, `$1${escA(dd)}"`).replace(/(<meta name="twitter:description" content=")[^"]*"/, `$1${escA(dd)}"`);
      const hd = new Headers(res.headers); hd.delete("content-length"); hd.set("cache-control", "no-store");
      return new Response(h, { status: 200, headers: hd });
    }
    if (lang && isHtml) {
      const hd = new Headers(res.headers); hd.delete("content-length"); hd.set("content-language", lang);
      return new Response(localizeHtml(await res.text(), url, lang), { status: 200, headers: hd });
    }
    return res;
  },
};

// ---------- CSP ----------
// ใส่ CSP จากเวิร์กเกอร์ให้ทุกหน้า HTML (ใน _headers ใส่ไม่ได้: Cloudflare Pages ทิ้งบรรทัดที่ยาวเกิน 2,000 ตัวอักษรเงียบ ๆ)
// build.py แทน "__CSP__" ด้วยนโยบายจริง (sha256 ของสคริปต์ inline ทุกหน้า) · หน้าที่ตั้ง CSP เองแล้ว (หน้าย้ายโดเมน) ไม่แตะ
const CSP = "__CSP__";
function withCsp(res) {
  if (!res || !/text\/html/.test(res.headers.get("content-type") || "") || res.headers.has("content-security-policy") || CSP.startsWith("__")) return res;
  const hd = new Headers(res.headers); hd.set("content-security-policy", CSP);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: hd });
}
export default {
  async fetch(req, env, ctx) { return withCsp(await APP.fetch(req, env, ctx)); },
};