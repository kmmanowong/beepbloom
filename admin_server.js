// ===================== ADMIN (/api/admin/*) + ค่าตั้งเว็บสาธารณะ (/api/config) =====================
// - ไฟล์นี้อยู่ฝั่งเซิร์ฟเวอร์เท่านั้น (ฝังใน _worker.js ซึ่ง Pages ไม่เคยเสิร์ฟเป็นไฟล์ static)
// - รหัสผ่านไม่อยู่ในโค้ด: เก็บแค่ PBKDF2-SHA256 (100,000 รอบ, 32 ไบต์) แล้วเทียบแบบเวลาคงที่
// - session = cookie HttpOnly + Secure + SameSite=Strict · ในฐานข้อมูลเก็บแค่ SHA-256 ของ token
// - POST ทุกตัวผ่านตัวกรองกลางใน worker.js (Origin เดียวกัน + JSON) อยู่แล้ว
const ADM_USER = "Beepbloomadmin";
const ADM_SALT = "8fbaa24f76ca6958d3ac545ac383e119";
const ADM_HASH = "5ad5bea010bd4f932de72d0784de3e6c3d72984b8f6ca97a14f27a60f702b9cd";
const ADM_ITER = 100000, ADM_TTL = 8 * 36e5, ADM_COOKIE = "bb_adm";
const ADM_FAIL_MAX = 8, ADM_FAIL_WIN = 15 * 60e3, ADM_FAIL_GLOBAL = 40;   // ต่อ IP 8 ครั้ง / 15 นาที · ทั้งระบบ 40 ครั้ง / 15 นาที
const ADM_CFG_TTL = 30e3;
// เกมบนหน้าแรก (id ตรงกับ GAMES ใน hub.src.html · เฉพาะเกมที่เปิดอยู่) · [id, ชื่อ, หมวด = ชั้นเกม SHELVES ใน hub.src.html] · ลำดับในนี้ = ลำดับเริ่มต้นบนหน้าแรก
// เพิ่มเกมใหม่บนหน้าแรก: ใส่ทั้งที่ SHELVES (hub.src.html) และที่นี่ (tools/admin_dev.js ตรวจว่าตรงกัน)
const ADM_CATS = [["party", "🎉 ปาร์ตี้"], ["board", "🎲 บอร์ดเกม"], ["learn", "📚 ฝึกภาษา"], ["quiz", "❓ ควิซ"]];
const ADM_CAT_IDS = new Set(ADM_CATS.map(c => c[0]));
const ADM_GAMES = [["deskduel", "DESK DUEL", "party"], ["party", "ROUND PAW PARTY", "party"], ["spinwheel", "วงล้อสุ่ม", "party"], ["fridgethief", "ใครแอบกินขนมในตู้เย็น", "party"], ["luckycatch", "ตกปลาเสี่ยงดวง", "party"],
  ["wholied", "WHO LIED?", "board"], ["werewolf", "ใครคือหมาป่า", "board"], ["poker", "โป๊กเกอร์", "board"], ["pokdeng", "ป๊อกเด้ง", "board"], ["slavecards", "สลาฟ", "board"], ["colorchaos", "ไพ่สีป่วน", "board"],
  ["pasomsip", "ผสมสิบ", "board"], ["kaengcards", "ไพ่แคง", "board"], ["bingo", "บิงโกปาร์ตี้", "board"], ["court", "ชิงตำแหน่ง", "board"], ["firecracker", "ประทัดป่วน", "board"], ["towerrace", "ตึกสูงแข่งกัน", "board"], ["curryshop", "ร้านข้าวแกงเปิดใหม่", "board"],
  ["english", "ENGLISH QUIZ", "learn"], ["jlpt", "JLPT JAPANESE QUIZ", "learn"], ["arabic", "ARABIC QUIZ", "learn"], ["hsk", "NEW HSK VOCAB QUIZ", "learn"], ["cantonese", "CANTONESE QUIZ", "learn"], ["thai", "THAI QUIZ", "learn"], ["thaiknow", "คนไทยแท้ต้องตอบได้", "learn"], ["typing", "TYPING SPROUT", "learn"],
  ["grandline", "WHO AM I? Grand Line", "quiz"], ["devilfruit", "DEVIL FRUIT LAB", "quiz"], ["ninja", "NINJA QUIZ", "quiz"], ["song", "ทายเพลงจากอีโมจิ", "quiz"], ["speed", "Speed Bloom", "quiz"]];
const ADM_GAME_IDS = new Set(ADM_GAMES.map(g => g[0]));
const ADM_HOME_DEF = { order: {}, rand: "off", randCats: [], off: [] };   // order = เลขลำดับต่อเกม (น้อยขึ้นก่อน) · rand off | cats (สุ่มเฉพาะหมวดที่เลือก) | all (สุ่มทั้งหน้า รวมลำดับชั้น) · off = หมวดที่ปิด
// ตารางชาเลนจ์รายวัน (k = คอลัมน์แยกระดับ/ภาษา ถ้ามี)
const ADM_DAILY = [["song", "daily", "ทายเพลงจากอีโมจิ", null], ["gl", "gl_daily", "WHO AM I? Grand Line", null], ["df", "df_daily", "DEVIL FRUIT LAB", null], ["nj", "nj_daily", "NINJA QUIZ", null],
  ["jp", "jp_daily", "JLPT JAPANESE QUIZ", "lv"], ["hsk", "hsk_daily", "NEW HSK VOCAB QUIZ", "lv"], ["en", "en_daily", "ENGLISH QUIZ", "lv"], ["ar", "ar_daily", "ARABIC QUIZ", "lv"],
  ["yue", "yue_daily", "CANTONESE QUIZ", "lv"], ["tq", "tq_daily", "THAI QUIZ", "lv"], ["tk", "tk_daily", "คนไทยแท้ต้องตอบได้", null], ["ty", "ty_daily", "TYPING SPROUT · Rush", "lang"], ["typ", "ty_pdaily", "TYPING SPROUT · ข้อความ", "lang"]];
const ADM_DAILY_MAP = Object.fromEntries(ADM_DAILY.map(d => [d[0], { t: d[1], name: d[2], k: d[3] }]));
const ADM_ROOM_SCORES = ["scores", "df_scores", "jp_scores", "nj_scores", "hsk_scores", "en_scores", "ar_scores", "yue_scores", "tq_scores", "tk_scores", "ty_rscores"];
const ADM_TONES = ["info", "warn", "party"];
const ADM_POP_DEF = { on: false, freq: "daily", where: "all", from: "", to: "", tth: "", ten: "", th: "", en: "", img: "", link: "", img_th: "", img_en: "", link_th: "", link_en: "", bth: "", ben: "" };
const ADM_DEF = { announce: { on: false, th: "", en: "", tone: "info", link: "" }, popup: { ...ADM_POP_DEF }, maintenance: { on: false, th: "ปิดปรับปรุงชั่วคราว เดี๋ยวกลับมาเล่นต่อได้นะ", en: "Down for maintenance. We'll be back shortly." }, games: {} };

async function adminInit(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS admin_sessions (sid TEXT PRIMARY KEY, iph TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS admin_log (at INTEGER NOT NULL, action TEXT NOT NULL, detail TEXT)"),
    db.prepare("CREATE INDEX IF NOT EXISTS admin_log_at ON admin_log (at DESC)"),
    db.prepare("CREATE TABLE IF NOT EXISTS admin_settings (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS admin_fail (k TEXT PRIMARY KEY, n INTEGER NOT NULL, t INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS admin_files (id TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL, size INTEGER NOT NULL, w INTEGER, h INTEGER, name TEXT, created INTEGER NOT NULL)"),
    // ดัชนีสำหรับสถิติแดชบอร์ด (นับตามเวลา ไม่ต้องสแกนทั้งตาราง)
    db.prepare("CREATE INDEX IF NOT EXISTS sessions_created ON sessions (created)"),
    db.prepare("CREATE INDEX IF NOT EXISTS user_history_at ON user_history (at)"),
  ]);
}

const admHex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
async function admPwOk(pw) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  const got = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: admHex(ADM_SALT), iterations: ADM_ITER }, key, 256));
  const want = admHex(ADM_HASH);
  let r = got.length ^ want.length;
  for (let i = 0; i < want.length; i++) r |= (got[i] || 0) ^ want[i];
  return r === 0;
}
function admEqStr(a, b) {   // เทียบชื่อผู้ใช้แบบไม่หยุดกลางทาง
  a = String(a); b = String(b); let r = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return r === 0;
}
async function admTokHash(tok) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("bbadm|" + tok)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
const ADM_HDR = { ...HDR, "x-robots-tag": "noindex, nofollow" };
function AJ(o, s = 200, setCookie) {
  const h = new Headers(ADM_HDR); if (setCookie) h.append("set-cookie", setCookie);
  return new Response(JSON.stringify(o), { status: s, headers: h });
}
const AE = (code, s = 400) => AJ({ error: code }, s);
const admCookie = (val, maxAge) => `${ADM_COOKIE}=${val}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
async function admLog(db, action, detail) {
  try {
    await db.prepare("INSERT INTO admin_log (at, action, detail) VALUES (?1, ?2, ?3)").bind(Date.now(), action, String(detail || "").slice(0, 500)).run();
    if (Math.random() < 0.02) await db.prepare("DELETE FROM admin_log WHERE at < (SELECT at FROM admin_log ORDER BY at DESC LIMIT 1 OFFSET 2000)").run();
  } catch (e) { console.error("admLog", e && e.message); }
}
async function admSession(req, db, now) {
  const tok = getCookie(req, ADM_COOKIE);
  if (!tok || !/^[a-f0-9]{64}$/.test(tok)) return null;
  const sid = await admTokHash(tok);
  const s = await db.prepare("SELECT sid, expires FROM admin_sessions WHERE sid = ?1 AND expires > ?2").bind(sid, now).first();
  return s || null;
}

// ---------- ค่าตั้ง ----------
// ลิงก์: /path บนเว็บเรา (ห้าม //) หรือ https:// · http=true รับ http:// ด้วย (ลิงก์ป๊อปอัป) · javascript: data: ฯลฯ = null
function admLink(s, http) {
  s = String(s ?? "").trim().slice(0, 300);
  if (!s) return "";
  if (/^\/(?!\/)[A-Za-z0-9\-._~\/?=&%#+]*$/.test(s)) return s;
  try { const u = new URL(s); return u.protocol === "https:" || (http && u.protocol === "http:") ? u.href : null; } catch (e) { return null; }
}
const admImg = s => { const v = admLink(s); return v === null || (v && !v.startsWith("/")) ? null : v; };   // รูปต้องอยู่บนเว็บเรา (CSP img-src 'self') เช่น /covers/… หรือ /api/img/<id>
// ---------- รูปที่อัปโหลด (ป๊อปอัป) · เก็บใน D1 (ไม่มี R2) · เสิร์ฟที่ /api/img/<id> ----------
const ADM_IMG_MAX = 400 * 1024, ADM_IMG_MIME = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
function admSniff(b) {   // ตรวจชนิดไฟล์จากไบต์จริง (ไม่เชื่อ mime ที่ส่งมา)
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  return null;
}
async function imgServe(db, p) {
  const id = p.slice("/api/img/".length).replace(/\.(webp|jpg|png)$/, "");
  if (!/^[a-f0-9]{24}$/.test(id)) return new Response("not found", { status: 404 });
  const r = await db.prepare("SELECT mime, data FROM admin_files WHERE id = ?1").bind(id).first();
  if (!r) return new Response("not found", { status: 404, headers: { "cache-control": "public, max-age=60" } });
  return new Response(r.data instanceof ArrayBuffer || ArrayBuffer.isView(r.data) ? r.data : new Uint8Array(r.data), { status: 200, headers: { "content-type": r.mime, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'", "cross-origin-resource-policy": "same-origin" } });
}
const admText = s => clean(s, 300);
const admLines = s => String(s ?? "").split(/\r?\n/).map(x => clean(x, 600)).filter((x, i, a) => x || (i > 0 && a[i - 1])).slice(0, 8).join("\n").slice(0, 600);   // เก็บการขึ้นบรรทัดใหม่ (สูงสุด 8 บรรทัด)
function admNorm(k, v) {   // ตรวจค่าที่ส่งมา คืน null ถ้าไม่ถูกต้อง
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  if (k === "announce") {
    const link = admLink(v.link); if (link === null) return null;
    const tone = ADM_TONES.includes(v.tone) ? v.tone : "info";
    return { on: v.on === true, th: admText(v.th), en: admText(v.en), tone, link };
  }
  if (k === "maintenance") return { on: v.on === true, th: admText(v.th), en: admText(v.en) };
  if (k === "popup") {   // ป๊อปอัป: freq daily = วันละครั้งต่อเครื่อง · once = ครั้งเดียวต่อเครื่อง (จนกว่าจะบันทึกป๊อปอัปใหม่) · where all | home
    // รูป/ลิงก์ตามภาษา: img_th img_en link_th link_en (ว่าง = ใช้ของอีกภาษา → img / link เดิม · ผู้เล่นเลือกใน bb_config.js)
    const link = admLink(v.link, true), img = admImg(v.img); if (link === null || img === null) return null;
    const lang = {}; for (const l of ["th", "en"]) { const lk = admLink(v["link_" + l], true), im = admImg(v["img_" + l]); if (lk === null || im === null) return null; lang["link_" + l] = lk; lang["img_" + l] = im; }
    const day = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || "")) ? String(d) : "";
    return { on: v.on === true, freq: v.freq === "once" ? "once" : "daily", where: v.where === "home" ? "home" : "all", from: day(v.from), to: day(v.to),
      tth: clean(v.tth, 80), ten: clean(v.ten, 80), th: admLines(v.th), en: admLines(v.en), img, link, ...lang, bth: clean(v.bth, 30), ben: clean(v.ben, 30) };
  }
  if (k === "games") { const out = {}; for (const [id, st] of Object.entries(v)) if (ADM_GAME_IDS.has(id) && (st === "live" || st === "hidden")) out[id] = st; return out; }
  if (k === "home") {   // ลำดับเกม / สุ่ม / เปิด-ปิดหมวด บนหน้าแรก
    const order = {}; for (const [id, n] of Object.entries(v.order && typeof v.order === "object" ? v.order : {})) if (ADM_GAME_IDS.has(id) && Number.isInteger(n) && n >= 0 && n <= 9999) order[id] = n;
    const cats = a => Array.isArray(a) ? [...new Set(a.filter(c => ADM_CAT_IDS.has(c)))] : [];
    return { order, rand: v.rand === "all" || v.rand === "cats" ? v.rand : "off", randCats: cats(v.randCats), off: cats(v.off) };
  }
  return null;
}
const ADM_KEYS = ["announce", "maintenance", "games", "popup", "home"];
async function admSettings(db) {
  const rs = (await db.prepare("SELECT k, v, updated FROM admin_settings WHERE k IN ('announce', 'maintenance', 'games', 'popup', 'home')").all()).results || [];
  const out = { announce: { ...ADM_DEF.announce }, maintenance: { ...ADM_DEF.maintenance }, popup: { ...ADM_DEF.popup }, games: {}, home: { ...ADM_HOME_DEF }, updated: {} };
  for (const r of rs) { try { const n = admNorm(r.k, JSON.parse(r.v)); if (n) { out[r.k] = r.k === "games" || r.k === "home" ? n : { ...out[r.k], ...n }; out.updated[r.k] = r.updated; } } catch (e) { } }
  return out;
}
let ADM_CFG = null, ADM_CFG_AT = 0;
async function siteConfig(db, now) {
  if (ADM_CFG && now - ADM_CFG_AT < ADM_CFG_TTL) return ADM_CFG;
  const s = await admSettings(db), a = s.announce, m = s.maintenance, pp = s.popup, today = dayKey(now);
  const popOn = pp.on && (pp.tth || pp.ten || pp.th || pp.en || pp.img || pp.img_th || pp.img_en) && (!pp.from || today >= pp.from) && (!pp.to || today <= pp.to);
  ADM_CFG = {
    announce: a.on && (a.th || a.en) ? { on: true, th: a.th, en: a.en, tone: a.tone, link: a.link || "", id: "a" + (s.updated.announce || 0).toString(36) } : { on: false },
    maintenance: m.on ? { on: true, th: m.th, en: m.en, id: "m" + (s.updated.maintenance || 0).toString(36) } : { on: false },
    popup: popOn ? { on: true, id: "p" + (s.updated.popup || 0).toString(36), freq: pp.freq, where: pp.where, tth: pp.tth, ten: pp.ten, th: pp.th, en: pp.en, img: pp.img, link: pp.link, img_th: pp.img_th, img_en: pp.img_en, link_th: pp.link_th, link_en: pp.link_en, bth: pp.bth, ben: pp.ben } : { on: false },
    hidden: Object.entries(s.games).filter(([, st]) => st === "hidden").map(([id]) => id),
    home: s.home,
  };
  ADM_CFG_AT = now;
  return ADM_CFG;
}
async function configApi(db, now) {
  let cfg;
  try { cfg = await siteConfig(db, now); } catch (e) { cfg = { announce: { on: false }, maintenance: { on: false }, popup: { on: false }, hidden: [], home: { ...ADM_HOME_DEF } }; }
  const h = new Headers(HDR); h.set("cache-control", "public, max-age=60");
  return new Response(JSON.stringify(cfg), { status: 200, headers: h });
}
// ปิดปรับปรุง: ห้ามเริ่มเกม/สร้างห้องใหม่ (เกมที่เล่นค้างอยู่ ส่งคำตอบได้ตามปกติ)
const ADM_GATED = /^\/api\/(?:(?:play|gl|df|jp|nj|hsk|en|ar|yue|tq|tk|ty)\/(?:start|pstart|rstart|rooms)|rooms|dd\/rooms|dd\/join|pr\/rooms)$/;
async function admMaint(db, p, body, now) {
  if (!ADM_GATED.test(p)) return null;
  let cfg; try { cfg = await siteConfig(db, now); } catch (e) { return null; }
  if (!cfg.maintenance.on) return null;
  if (p === "/api/dd/join") {   // คนที่อยู่ในห้องอยู่แล้ว (เน็ตหลุด/รีโหลด) กลับเข้าห้องเดิมได้
    const code = String(body && body.code || "").toUpperCase(), pid = String(body && body.pid || "");
    if (CODE_RE.test(code) && /^[a-f0-9]{24}$/.test(pid) && await db.prepare("SELECT 1 FROM dd_players WHERE code = ?1 AND pid = ?2").bind(code, pid).first()) return null;
  }
  return J({ error: "maintenance", th: cfg.maintenance.th, en: cfg.maintenance.en }, 503);
}

// ---------- สถิติ ----------
const SEC_KEYS = ["adm_fail", "login_fail", "rate", "bot", "err500", "alert"];
// แจ้งเตือนทางอีเมล (Resend) · ตั้ง RESEND_API_KEY + ALERT_EMAIL (+ ALERT_FROM ถ้าโดเมนผู้ส่งไม่ใช่ alerts@beepbloom.com) ใน Cloudflare
// ส่งได้ไม่เกิน 1 ฉบับ/ชั่วโมง/หัวข้อ (กันอีเมลท่วมตอนโดนโจมตี) · ไม่ตั้งค่า = ไม่ส่ง (ยังนับในหน้าแอดมิน)
async function admAlert(env, db, topic, text) {
  if (!env || !env.RESEND_API_KEY || !env.ALERT_EMAIL || !db) return false;
  if (await limited(db, "global", "alert_" + topic, 1)) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
      body: JSON.stringify({ from: env.ALERT_FROM || "Beepbloom Alerts <alerts@beepbloom.com>", to: [env.ALERT_EMAIL], subject: "⚠️ Beepbloom: " + topic, text: text + "\n\nดูรายละเอียด: https://beepbloom.com/admin" }) });
    if (r.ok) { await evCount(db, "alert"); return true; }
    console.error("alert send", r.status, (await r.text()).slice(0, 200));
  } catch (e) { console.error("alert send", e && e.message); }
  return false;
}
// เติมสถิติการเล่นย้อนหลังจาก sessions ครั้งเดียว (ตัวนับ ev_daily เริ่ม 8 พ.ย. 2569 · แถวก่อนวันนี้มาจากการเติมนี้เท่านั้น → มีแล้ว = ข้าม ไม่นับซ้ำ)
async function evBackfill(db, today) {
  try {
    if (await db.prepare("SELECT 1 FROM ev_daily WHERE k LIKE 'p:%' AND d < ?1 LIMIT 1").bind(today).first()) return;
    await db.prepare("INSERT INTO ev_daily (d, k, n) SELECT date(created / 1000 + 25200, 'unixepoch') AS dd, 'p:' || CASE WHEN kind IN ('solo','daily','room') THEN 'song' ELSE kind END || ':' || COALESCE(lower(json_extract(data, '$.mode')), '-') AS kk, COUNT(*) FROM sessions WHERE date(created / 1000 + 25200, 'unixepoch') < ?1 GROUP BY dd, kk ON CONFLICT(d, k) DO UPDATE SET n = n + excluded.n").bind(today).run();
  } catch (e) { console.error("ev backfill", e && e.message); }
}
async function admStats(db, now) {
  const today = dayKey(now), days = [];
  await evBackfill(db, today);
  for (let i = 6; i >= 0; i--) days.push(dayKey(now - i * 864e5));
  const d0 = Date.parse(days[0] + "T00:00:00Z") - TZ_MS, t0 = Date.parse(today + "T00:00:00Z") - TZ_MS;
  const q = [
    db.prepare("SELECT COUNT(*) AS n FROM user_profiles"),
    db.prepare("SELECT COUNT(*) AS n FROM users WHERE created >= ?1").bind(now - 7 * 864e5),
    db.prepare("SELECT game, CAST((at + ?2) / 86400000 AS INTEGER) AS d, COUNT(*) AS n FROM user_history WHERE at >= ?1 GROUP BY game, d").bind(d0, TZ_MS),
    db.prepare("SELECT kind, COUNT(*) AS n FROM sessions WHERE created >= ?1 GROUP BY kind").bind(now - 864e5),
    db.prepare("SELECT COALESCE(json_extract(data, '$.game'), 'song') AS g, COUNT(*) AS n FROM rooms WHERE expires > ?1 GROUP BY g").bind(now),
    db.prepare("SELECT COUNT(*) AS n FROM dd_rooms WHERE expires > ?1").bind(now),
    db.prepare("SELECT COUNT(*) AS n FROM dd_players WHERE code IN (SELECT code FROM dd_rooms WHERE expires > ?1)").bind(now),
    db.prepare("SELECT COUNT(*) AS n FROM admin_sessions WHERE expires > ?1").bind(now),
    db.prepare("SELECT COUNT(*) AS n FROM user_local"),
    db.prepare("SELECT COUNT(*) AS n FROM users WHERE google_sub NOT LIKE 'local:%'"),
    // 10: สมัครใหม่ต่อวัน · 11: ผู้ใช้ล็อกอินที่เล่นต่อวัน (DAU จาก user_history) · 12: ผู้ใช้ที่เข้าใช้ 24 ชม. / 7 วัน (session last_seen)
    db.prepare("SELECT CAST((created + ?2) / 86400000 AS INTEGER) AS d, COUNT(*) AS n FROM users WHERE created >= ?1 GROUP BY d").bind(d0, TZ_MS),
    db.prepare("SELECT CAST((at + ?2) / 86400000 AS INTEGER) AS d, COUNT(DISTINCT user_id) AS n FROM user_history WHERE at >= ?1 GROUP BY d").bind(d0, TZ_MS),
    db.prepare("SELECT COUNT(DISTINCT CASE WHEN last_seen >= ?1 THEN user_id END) AS a1, COUNT(DISTINCT user_id) AS a7 FROM auth_sessions WHERE last_seen >= ?2").bind(now - 864e5, now - 7 * 864e5),
  ];
  const base = q.length;
  for (const [, t, , k] of ADM_DAILY) {
    q.push(db.prepare(`SELECT day, COUNT(*) AS n FROM ${t} WHERE day >= ?1 GROUP BY day`).bind(days[0]));
    q.push(db.prepare(`SELECT name, score, flag, ${k || "NULL"} AS sub FROM ${t} WHERE day = ?1 ORDER BY flag ASC, score DESC, ms ASC LIMIT 10`).bind(today));
  }
  const evAt = q.length; q.push(db.prepare("SELECT d, k, n FROM ev_daily WHERE d >= ?1").bind(days[0]));
  const r = await db.batch(q), R = i => r[i].results || [];
  // ความปลอดภัย 7 วัน: ล็อกอินแอดมินผิด · ล็อกอินผู้ใช้ผิด · โดนจำกัดความถี่ (IP/ชั่วโมง) · บอต (Turnstile) · error 500 · แจ้งเตือนที่ส่ง
  const security = {}; for (const k of SEC_KEYS) security[k] = Array(7).fill(0);
  for (const x of R(evAt)) { const i = days.indexOf(x.d); if (i >= 0 && security[x.k]) security[x.k][i] = x.n; }
  // การเข้าเล่น 7 วัน (นับทุกคน ไม่ต้องล็อกอิน): p:<เกม>:<โหมด> · room:<เกม> · join:dd/pr · pc:<โหมด>
  const events = {}; for (const x of R(evAt)) { if (SEC_KEYS.includes(x.k)) continue; const i = days.indexOf(x.d); if (i < 0) continue; (events[x.k] = events[x.k] || Array(7).fill(0))[i] += x.n; }
  const plays = {}, ptoday = {};
  for (const x of R(2)) { const dk = new Date(x.d * 864e5).toISOString().slice(0, 10), i = days.indexOf(dk); if (i < 0) continue; (plays[x.game] = plays[x.game] || Array(7).fill(0))[i] += x.n; if (dk === today) ptoday[x.game] = (ptoday[x.game] || 0) + x.n; }
  const daily = ADM_DAILY.map(([id, , name, k], j) => {
    const per = Array(7).fill(0); for (const x of R(base + 2 * j)) { const i = days.indexOf(x.day); if (i >= 0) per[i] = x.n; }
    return { id, name, sub: k, today: per[6], days: per, top: R(base + 2 * j + 1).map(x => ({ name: x.name, score: x.score, flag: !!x.flag, sub: x.sub })) };
  });
  const perDay = rows => { const a = Array(7).fill(0); for (const x of rows) { const i = days.indexOf(new Date(x.d * 864e5).toISOString().slice(0, 10)); if (i >= 0) a[i] = x.n; } return a; };
  const act = R(12)[0] || {};
  const byKind = {}; for (const x of R(3)) byKind[x.kind] = x.n;
  const byGame = {}; let rooms = 0; for (const x of R(4)) { byGame[x.g] = x.n; rooms += x.n; }
  return { now, day: today, days, since: t0,
    users: { total: R(0)[0].n, new7: R(1)[0].n, local: R(8)[0].n, google: R(9)[0].n, newDays: perDay(R(10)), dau: perDay(R(11)), active1: act.a1 || 0, active7: act.a7 || 0 },
    plays: { games: plays, today: ptoday, note: "เฉพาะผู้เล่นที่เข้าสู่ระบบ (user_history)" },
    daily, security, events, sessions24: byKind, rooms: { active: rooms, byGame, dd: { rooms: R(5)[0].n, players: R(6)[0].n } }, admin: { sessions: R(7)[0].n } };
}

// ---------- โปรไฟล์ผู้ใช้ (อ่านอย่างเดียว) ----------
// ไม่ส่ง salt / hash / token / google_sub / รหัสกู้คืน / id ของ session ออกไปเด็ดขาด (นับจำนวนอย่างเดียว)
const ADM_U_COLS = "u.id, u.email, u.display_name, u.status, u.created, u.last_login, l.username, p.nickname, p.avatar";
const ADM_U_FROM = "FROM users u LEFT JOIN user_local l ON l.user_id = u.id LEFT JOIN user_profiles p ON p.user_id = u.id";
const admURow = r => ({ id: r.id, type: r.username ? "local" : "google", username: r.username || null, email: r.email || null, display_name: r.display_name || null, nickname: r.nickname || null, avatar: r.avatar || null, status: r.status, created: r.created, last_login: r.last_login });
async function admUserSearch(db, q) {
  q = String(q).trim().slice(0, 64);
  if (!q) return { q, recent: true, list: ((await db.prepare(`SELECT ${ADM_U_COLS} ${ADM_U_FROM} ORDER BY u.last_login DESC LIMIT 20`).all()).results || []).map(admURow) };
  const like = "%" + q.replace(/^@/, "").replace(/[\\%_]/g, c => "\\" + c) + "%";
  const rs = await db.prepare(`SELECT ${ADM_U_COLS} ${ADM_U_FROM} WHERE u.id = ?1 OR l.username LIKE ?2 ESCAPE '\\' OR u.email LIKE ?2 ESCAPE '\\' OR p.nickname LIKE ?2 ESCAPE '\\' OR u.display_name LIKE ?2 ESCAPE '\\' ORDER BY u.last_login DESC LIMIT 30`).bind(q, like).all();
  return { q, list: (rs.results || []).map(admURow) };
}
// ระดับ Beepbloom โดยประมาณจากความคืบหน้าบนคลาวด์ (สูตรเดียวกับ bb_level.js ซึ่งคำนวณจาก localStorage ในเครื่องผู้เล่น)
const ADM_LV_AT = [0, 100, 300, 700, 1500, 3000, 6000, 12000, 25000, 50000];
function admLevel(prog) {
  const o = v => v && typeof v === "object" ? v : {}, days = new Set(); let dailies = 0, units = 0, words = 0, games = 0;
  const learned = m => Array.isArray(m) && m[7] === 1 && m[1] >= 2 && m[1] > m[2];
  for (const r of prog) {
    const P = o(r.d), seen = new Set(), u0 = units;
    for (const k in o(P.daily)) { const d = (k.match(/^\d{4}-\d{2}-\d{2}/) || [])[0]; if (d && !seen.has(d)) { seen.add(d); days.add(d); dailies++; } }
    if (r.game !== "song" && r.game !== "tk") for (const lv in o(P.units)) for (const u in o(P.units[lv])) if (+P.units[lv][u] > 0) units++;
    if (r.game === "gl") for (const i in o(P.jr)) for (const k in o(P.jr[i])) if (P.jr[i][k]) units++;
    if (r.game === "tk") for (const u in o(P.units)) if (+P.units[u] > 0 && typeof P.units[u] !== "object") units++;
    if (r.game === "nj") for (const a in o(P.arcs)) if (P.arcs[a] > 0) units++;
    for (const w in o(r.m)) if (learned(r.m[w])) words++;
    if (seen.size || Object.keys(P).length > 1) games++;
    r.dailies = seen.size; r.lastDaily = [...seen].sort().pop() || null; r.units = units - u0;
  }
  const pts = dailies * 30 + games * 50 + units * 15 + words * 2; let i = 0; for (let k = 0; k < ADM_LV_AT.length; k++) if (pts >= ADM_LV_AT[k]) i = k;
  return { lvl: i + 1, pts, next: ADM_LV_AT[i + 1] || null, dailies, dailyDays: days.size, games, units, words };
}
async function admUserGet(db, id, now) {
  const u = await db.prepare("SELECT u.id, u.email, u.email_verified, u.display_name, u.status, u.created, u.updated, u.last_login, l.username, l.created AS l_created, l.updated AS pw_updated FROM users u LEFT JOIN user_local l ON l.user_id = u.id WHERE u.id = ?1").bind(id).first();
  if (!u) return null;
  const since = dayKey(now - 120 * 864e5);
  const q = [
    db.prepare("SELECT nickname, nick_set, avatar, title, verified_bounty, games, correct, wrong, best_streak, updated FROM user_profiles WHERE user_id = ?1").bind(id),
    db.prepare("SELECT lang, sound, spoiler, hardcore, updated FROM user_preferences WHERE user_id = ?1").bind(id),
    db.prepare("SELECT COUNT(*) AS n, MAX(last_seen) AS seen FROM auth_sessions WHERE user_id = ?1 AND expires > ?2").bind(id, now),
    db.prepare("SELECT COUNT(*) AS total, SUM(used IS NULL) AS left FROM user_recovery WHERE user_id = ?1").bind(id),
    db.prepare("SELECT game, COUNT(*) AS n, SUM(official) AS official, MAX(score) AS best, SUM(ok) AS ok, SUM(n) AS q, MIN(at) AS first, MAX(at) AS last FROM user_history WHERE user_id = ?1 GROUP BY game ORDER BY n DESC").bind(id),
    db.prepare("SELECT game, mode, label, score, ok, n, best_streak, official, at FROM user_history WHERE user_id = ?1 ORDER BY at DESC LIMIT 50").bind(id),
    db.prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT CAST((at + ?2) / 86400000 AS INTEGER)) AS days FROM user_history WHERE user_id = ?1").bind(id, TZ_MS),
    db.prepare("SELECT game, data, mem, updated, length(data) AS sz FROM user_game_progress WHERE user_id = ?1").bind(id),
    db.prepare("SELECT achievement_id AS id, unlocked_at AS at FROM user_achievements WHERE user_id = ?1 ORDER BY unlocked_at DESC LIMIT 100").bind(id),
    db.prepare("SELECT COUNT(*) AS n, MAX(first_at) AS last FROM user_character_collection WHERE user_id = ?1").bind(id),
    db.prepare("SELECT COUNT(DISTINCT pid) AS devices, MAX(last_at) AS last FROM account_migrations WHERE user_id = ?1").bind(id),
  ];
  const base = q.length;
  for (const [, t, , k] of ADM_DAILY) {   // ชาเลนจ์รายวันที่ผูกกับบัญชี (คอลัมน์ uid) · 120 วันล่าสุด
    q.push(db.prepare(`SELECT day, score, ${t === "ty_daily" ? "cleared" : "ok"} AS ok, flag, at, ${k || "NULL"} AS sub FROM ${t} WHERE day >= ?2 AND uid = ?1 ORDER BY day DESC LIMIT 60`).bind(id, since));
  }
  const r = await db.batch(q), R = i => (r[i] && r[i].results) || [];
  const prog = R(7).map(x => { let d = {}, m = {}; try { d = JSON.parse(x.data); } catch (e) { } try { m = x.mem ? JSON.parse(x.mem) : {}; } catch (e) { } return { game: x.game, d, m, updated: x.updated, sz: x.sz }; });
  const level = admLevel(prog);
  const pr = R(0)[0] || null, ss = R(2)[0] || {}, rc = R(3)[0] || {}, hs = R(6)[0] || {}, cl = R(9)[0] || {}, mg = R(10)[0] || {};
  const daily = [], dsum = [];
  ADM_DAILY.forEach(([gid, , name, k], j) => {
    const rows = R(base + j); if (!rows.length) return;
    dsum.push({ id: gid, name, n: rows.length, best: Math.max(...rows.map(x => x.score)), last: rows[0].day, flags: rows.filter(x => x.flag).length });
    for (const x of rows) daily.push({ game: gid, name, sub: k, day: x.day, score: x.score, ok: x.ok, flag: !!x.flag, at: x.at, lv: x.sub });
  });
  daily.sort((a, b) => b.at - a.at);
  return {
    account: { id: u.id, type: u.username ? "local" : "google", username: u.username || null, email: u.email || null, email_verified: !!u.email_verified, display_name: u.display_name || null, status: u.status,
      created: u.created, updated: u.updated, last_login: u.last_login, pw_updated: u.username ? u.pw_updated : null,
      sessions: ss.n || 0, last_seen: ss.seen || null, recovery: u.username ? { total: rc.total || 0, left: rc.left || 0 } : null, devices: mg.devices || 0, last_sync: mg.last || null },
    profile: pr ? { ...pr, nick_set: !!pr.nick_set, rank: typeof rankIdx === "function" ? rankIdx(pr.verified_bounty) : null } : null,
    prefs: R(1)[0] || null,
    level,
    history: { total: hs.n || 0, days: hs.days || 0, games: R(4), recent: R(5) },
    progress: prog.map(x => ({ game: x.game, updated: x.updated, sz: x.sz, dailies: x.dailies, lastDaily: x.lastDaily, units: x.units, keys: Object.keys(x.d).slice(0, 20), words: Object.keys(x.m || {}).length })),
    achievements: R(8), characters: { n: cl.n || 0, last: cl.last || null },
    daily: { since, games: dsum, recent: daily.slice(0, 80) },
  };
}

// ---------- routes ----------
async function adminApi(req, db, url, body, now, iph, env) {
  const p = url.pathname.replace(/\/+$/, ""), M = req.method;
  if (p === "/api/admin/login" && M === "POST") {
    const user = typeof body.user === "string" ? body.user.slice(0, 64) : "", pw = typeof body.password === "string" ? body.password : "";
    if (!pw || pw.length > 256) return AE("bad_login", 401);
    // นับก่อนตรวจ (กันยิงพร้อมกันหลายคำขอ) · สำเร็จแล้วค่อยล้าง
    const bump = k => db.prepare("INSERT INTO admin_fail (k, n, t) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN ?2 - t > ?3 THEN 1 ELSE n + 1 END, t = CASE WHEN ?2 - t > ?3 THEN ?2 ELSE t END RETURNING n").bind(k, now, ADM_FAIL_WIN).first();
    const mine = await bump("ip:" + iph);
    const all = await db.prepare("SELECT n, t FROM admin_fail WHERE k = 'all'").first();
    if ((mine && mine.n > ADM_FAIL_MAX) || (all && now - all.t <= ADM_FAIL_WIN && all.n >= ADM_FAIL_GLOBAL)) {
      await admLog(db, "login_rate", "ip " + iph.slice(0, 8)); await evCount(db, "adm_fail");
      await admAlert(env, db, "admin_locked", `หน้าแอดมินถูกล็อกชั่วคราว เพราะล็อกอินผิดบ่อยเกินไป (IP ${iph.slice(0, 8)}…)\nถ้าไม่ใช่คุณ แปลว่ามีคนพยายามเดารหัสผ่าน ระบบบล็อกให้อัตโนมัติแล้ว`);
      return AE("rate", 429);
    }
    const pwOk = await admPwOk(pw), ok = admEqStr(user, ADM_USER) & pwOk;   // ตรวจรหัสเสมอ แม้ชื่อผิด (เวลาตอบเท่ากัน)
    if (!ok) {
      await bump("all");
      await admLog(db, "login_fail", "ip " + iph.slice(0, 8)); await evCount(db, "adm_fail");
      const recent = await db.prepare("SELECT n FROM admin_fail WHERE k = 'all'").first();
      if (recent && recent.n >= 5) await admAlert(env, db, "admin_login", `ล็อกอินหน้าแอดมินผิด ${recent.n} ครั้งใน 15 นาทีล่าสุด (IP ล่าสุด ${iph.slice(0, 8)}…)`);
      return AE("bad_login", 401);
    }
    await db.prepare("DELETE FROM admin_fail WHERE k = ?1").bind("ip:" + iph).run();
    const tok = hex(32), sid = await admTokHash(tok);
    await db.batch([
      db.prepare("DELETE FROM admin_sessions WHERE expires < ?1").bind(now),
      db.prepare("INSERT INTO admin_sessions (sid, iph, created, expires) VALUES (?1, ?2, ?3, ?4)").bind(sid, iph, now, now + ADM_TTL),
    ]);
    await admLog(db, "login_ok", "ip " + iph.slice(0, 8));
    return AJ({ ok: true, expires: now + ADM_TTL }, 200, admCookie(tok, Math.floor(ADM_TTL / 1000)));
  }
  if (p === "/api/admin/logout" && M === "POST") {
    const s = await admSession(req, db, now);
    if (s) { await db.prepare("DELETE FROM admin_sessions WHERE sid = ?1").bind(s.sid).run(); await admLog(db, "logout", ""); }
    return AJ({ ok: true }, 200, admCookie("", 0));
  }
  const s = await admSession(req, db, now);
  if (!s) return AE("auth", 401);
  if (p === "/api/admin/me" && M === "GET") return AJ({ ok: true, user: ADM_USER, expires: s.expires });
  if (p === "/api/admin/stats" && M === "GET") return AJ(await admStats(db, now));
  if (p === "/api/admin/log" && M === "GET") {
    // ?limit (≤500) · ?before=<at> โหลดเพิ่ม · ?action= กรองตามประเภท
    const lim = Math.max(1, Math.min(500, parseInt(url.searchParams.get("limit"), 10) || 50)), before = parseInt(url.searchParams.get("before"), 10) || 9e15, act = url.searchParams.get("action") || "";
    const rs = /^[a-z_]{1,24}$/.test(act)
      ? await db.prepare("SELECT at, action, detail FROM admin_log WHERE at < ?1 AND action = ?2 ORDER BY at DESC LIMIT ?3").bind(before, act, lim + 1).all()
      : await db.prepare("SELECT at, action, detail FROM admin_log WHERE at < ?1 ORDER BY at DESC LIMIT ?2").bind(before, lim + 1).all();
    const list = rs.results || [];
    return AJ({ list: list.slice(0, lim), more: list.length > lim });
  }
  if (p === "/api/admin/settings" && M === "GET") return AJ({ ...(await admSettings(db)), games_list: ADM_GAMES.map(([id, name, cat]) => ({ id, name, cat })), cats_list: ADM_CATS.map(([id, name]) => ({ id, name })) });
  if (p === "/api/admin/settings" && M === "POST") {
    const stmts = [], changed = [];
    for (const k of ADM_KEYS) {
      if (body[k] === undefined) continue;
      const v = admNorm(k, body[k]); if (!v) return AE("bad_" + k);
      stmts.push(db.prepare("INSERT INTO admin_settings (k, v, updated) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated = excluded.updated").bind(k, JSON.stringify(v), now));
      changed.push(k === "popup" ? "popup on=" + v.on + " freq=" + v.freq + " where=" + v.where : k === "games" ? "games hidden=[" + Object.entries(v).filter(([, x]) => x === "hidden").map(([id]) => id).join(",") + "]"
        : k === "home" ? `home rand=${v.rand}${v.rand === "cats" ? "[" + v.randCats.join(",") + "]" : ""} off=[${v.off.join(",")}] order=${Object.keys(v.order).length}` : k + " on=" + v.on);
    }
    if (!stmts.length) return AE("bad");
    await db.batch(stmts); ADM_CFG = null;
    await admLog(db, "settings", changed.join(" · "));
    return AJ({ ok: true, ...(await admSettings(db)) });
  }
  // อัปโหลดรูป (เบราว์เซอร์ย่อ/บีบอัดก่อนส่ง) · JSON { data: base64, w, h, name } · ตรวจชนิดจากไบต์จริง · ≤ 400 KB
  if (p === "/api/admin/upload" && M === "POST") {
    const b64 = typeof body.data === "string" ? body.data.replace(/^data:[^,]*,/, "") : "";
    if (!b64 || b64.length > Math.ceil(ADM_IMG_MAX / 3) * 4 + 8 || !/^[A-Za-z0-9+/]+=*$/.test(b64)) return AE("img_size");
    let bin; try { bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); } catch (e) { return AE("img_bad"); }
    const mime = admSniff(bin); if (!mime) return AE("img_type");
    if (bin.length > ADM_IMG_MAX) return AE("img_size");
    const n = await db.prepare("SELECT COUNT(*) AS n FROM admin_files").first(); if (n && n.n >= 300) return AE("img_full");
    const id = hex(12), dim = v => Number.isInteger(v) && v > 0 && v <= 10000 ? v : null;
    await db.prepare("INSERT INTO admin_files (id, mime, data, size, w, h, name, created) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)").bind(id, mime, bin.buffer, bin.length, dim(body.w), dim(body.h), clean(body.name, 80), now).run();
    await admLog(db, "file_upload", `${id} ${mime} ${Math.round(bin.length / 1024)} KB ${clean(body.name, 60)}`);
    return AJ({ ok: true, id, url: `/api/img/${id}.${ADM_IMG_MIME[mime]}`, mime, size: bin.length });
  }
  if (p === "/api/admin/files" && M === "GET") {
    const rs = await db.prepare("SELECT id, mime, size, w, h, name, created FROM admin_files ORDER BY created DESC LIMIT 60").all();
    return AJ({ list: (rs.results || []).map(x => ({ ...x, url: `/api/img/${x.id}.${ADM_IMG_MIME[x.mime] || "bin"}` })) });
  }
  if (p === "/api/admin/files/delete" && M === "POST") {
    const id = String(body.id || ""); if (!/^[a-f0-9]{24}$/.test(id)) return AE("bad");
    const r = await db.prepare("DELETE FROM admin_files WHERE id = ?1").bind(id).run();
    if (!((r.meta && r.meta.changes) || 0)) return AE("not_found", 404);
    await admLog(db, "file_delete", id); return AJ({ ok: true });
  }
  if (p === "/api/admin/users/search" && M === "GET") return AJ(await admUserSearch(db, url.searchParams.get("q") || ""));
  if (p === "/api/admin/users/get" && M === "GET") {
    const id = String(url.searchParams.get("id") || ""); if (!/^[\w-]{1,64}$/.test(id)) return AE("bad");
    const u = await admUserGet(db, id, now); if (!u) return AE("not_found", 404);
    await admLog(db, "user_view", u.account.username ? "@" + u.account.username : "id " + id.slice(0, 12));
    return AJ(u);
  }
  if (p === "/api/admin/daily" && M === "GET") {
    const g = ADM_DAILY_MAP[url.searchParams.get("game") || ""]; if (!g) return AE("bad_game");
    const day = url.searchParams.get("day") || dayKey(now); if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return AE("bad_day");
    const rs = await db.prepare(`SELECT rowid AS id, name, score, ok, flag, at, ${g.k || "NULL"} AS sub, uid IS NOT NULL AS acct FROM ${g.t} WHERE day = ?1 ORDER BY flag ASC, score DESC, ms ASC LIMIT 500`).bind(day).all();
    const total = (await db.prepare(`SELECT COUNT(*) AS n FROM ${g.t} WHERE day = ?1`).bind(day).first()).n;
    return AJ({ game: url.searchParams.get("game"), name: g.name, sub: g.k, day, total, list: (rs.results || []).map(x => ({ ...x, flag: !!x.flag, acct: !!x.acct })) });
  }
  if (p === "/api/admin/daily/delete" && M === "POST") {
    const gid = String(body.game || ""), g = ADM_DAILY_MAP[gid]; if (!g) return AE("bad_game");
    const day = String(body.day || ""); if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return AE("bad_day");
    const ids = Array.isArray(body.ids) ? [...new Set(body.ids.filter(x => Number.isInteger(x) && x > 0))].slice(0, 200) : [];
    if (!ids.length) return AE("bad_ids");
    const ph = ids.map((_, i) => "?" + (i + 2)).join(",");
    const names = ((await db.prepare(`SELECT name FROM ${g.t} WHERE day = ?1 AND rowid IN (${ph})`).bind(day, ...ids).all()).results || []).map(x => x.name);
    const r = await db.prepare(`DELETE FROM ${g.t} WHERE day = ?1 AND rowid IN (${ph})`).bind(day, ...ids).run();
    const n = (r.meta && r.meta.changes) || 0;
    await admLog(db, "daily_delete", `${gid} ${day} ลบ ${n} แถว: ${names.slice(0, 20).join(", ")}${names.length > 20 ? " …" : ""}`);
    return AJ({ ok: true, deleted: n });
  }
  if (p === "/api/admin/rooms" && M === "GET") {
    const [a, b] = await db.batch([
      db.prepare("SELECT code, COALESCE(json_extract(data, '$.game'), 'song') AS game, json_extract(data, '$.host') AS host, json_extract(data, '$.closed') AS closed, created, expires, (SELECT COUNT(DISTINCT s.pid) FROM sessions s WHERE s.code = rooms.code) AS players FROM rooms WHERE expires > ?1 ORDER BY created DESC LIMIT 200").bind(now),
      db.prepare("SELECT code, created, expires, json_extract(data, '$.r') AS r, json_extract(data, '$.over') AS over, json_extract(data, '$.lang') AS lang, (SELECT COUNT(*) FROM dd_players p WHERE p.code = dd_rooms.code) AS players FROM dd_rooms WHERE expires > ?1 ORDER BY created DESC LIMIT 200").bind(now),
    ]);
    return AJ({ rooms: (a.results || []).map(x => ({ ...x, closed: !!x.closed })), dd: (b.results || []).map(x => ({ ...x, over: !!x.over })) });
  }
  if (p === "/api/admin/rooms/action" && M === "POST") {
    const kind = body.kind === "dd" ? "dd" : body.kind === "room" ? "room" : null, act = body.action === "delete" ? "delete" : body.action === "close" ? "close" : null;
    const code = String(body.code || "").toUpperCase();
    if (!kind || !act || !CODE_RE.test(code)) return AE("bad");
    let n = 0;
    if (kind === "room") {
      if (act === "close") n = ((await db.prepare("UPDATE rooms SET data = json_set(data, '$.closed', json('true')) WHERE code = ?1").bind(code).run()).meta || {}).changes || 0;
      else { const rs = await db.batch([db.prepare("DELETE FROM rooms WHERE code = ?1").bind(code), db.prepare("DELETE FROM sessions WHERE code = ?1").bind(code), ...ADM_ROOM_SCORES.map(t => db.prepare(`DELETE FROM ${t} WHERE code = ?1`).bind(code))]); n = (rs[0].meta || {}).changes || 0; }
    } else {
      if (act === "close") n = ((await db.prepare("UPDATE dd_rooms SET data = json_set(data, '$.over', json('true')), rev = rev + 1 WHERE code = ?1").bind(code).run()).meta || {}).changes || 0;
      else { const rs = await db.batch([db.prepare("DELETE FROM dd_rooms WHERE code = ?1").bind(code), db.prepare("DELETE FROM dd_players WHERE code = ?1").bind(code), db.prepare("DELETE FROM dd_answers WHERE code = ?1").bind(code)]); n = (rs[0].meta || {}).changes || 0; }
    }
    if (!n) return AE("not_found", 404);
    await admLog(db, "room_" + act, `${kind === "dd" ? "DESK DUEL" : "ห้อง"} ${code}`);
    return AJ({ ok: true });
  }
  if (p === "/api/admin/users/reset-password" && M === "POST") {   // ตั้งรหัสผ่านชั่วคราวให้บัญชีชื่อผู้ใช้ (แอดมินพิมพ์/สุ่มที่หน้าเว็บ · ไม่บันทึกรหัสใน log)
    const uname = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    if (!USER_RE.test(uname)) return AE("username_bad");
    const row = await db.prepare("SELECT user_id FROM user_local WHERE username = ?1").bind(uname).first();
    if (!row) return AE("not_found", 404);
    if (!passwordOk(body.password, uname)) return AE("password_weak");
    const h = await pwNew(body.password);
    await db.batch([
      db.prepare("UPDATE user_local SET salt = ?1, hash = ?2, iter = ?3, updated = ?4 WHERE user_id = ?5").bind(h.salt, h.hash, h.iter, now, row.user_id),
      db.prepare("DELETE FROM auth_sessions WHERE user_id = ?1").bind(row.user_id),   // ออกจากระบบทุกเครื่อง
      db.prepare("DELETE FROM auth_fail WHERE k IN (?1, ?2)").bind("lun:" + uname, "run:" + uname),
    ]);
    await admLog(db, "user_pw_reset", "@" + uname);
    return AJ({ ok: true });
  }
  if (p === "/api/admin/cleanup" && M === "POST") {
    const st = [
      ["ห้องหมดอายุ (คะแนน)", ...ADM_ROOM_SCORES.map(t => db.prepare(`DELETE FROM ${t} WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)`).bind(now))],
      ["เซสชันในห้องหมดอายุ", db.prepare("DELETE FROM sessions WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now)],
      ["ห้องหมดอายุ", db.prepare("DELETE FROM rooms WHERE expires < ?1").bind(now)],
      ["เซสชันเกมเก่า", db.prepare("DELETE FROM sessions WHERE created < ?1").bind(now - SESS_TTL)],
      ["DESK DUEL คำตอบ", db.prepare("DELETE FROM dd_answers WHERE code IN (SELECT code FROM dd_rooms WHERE expires < ?1)").bind(now)],
      ["DESK DUEL ผู้เล่น", db.prepare("DELETE FROM dd_players WHERE code IN (SELECT code FROM dd_rooms WHERE expires < ?1)").bind(now)],
      ["DESK DUEL ห้อง", db.prepare("DELETE FROM dd_rooms WHERE expires < ?1").bind(now)],
      ["rate limit เก่า", db.prepare("DELETE FROM rl WHERE t < ?1").bind(now - 2 * 36e5)],
      ["รหัสย้ายเซฟหมดอายุ", db.prepare("DELETE FROM save_codes WHERE expires < ?1").bind(now)],
      ["session บัญชีหมดอายุ", db.prepare("DELETE FROM auth_sessions WHERE expires < ?1").bind(now)],
      ["session แอดมินหมดอายุ", db.prepare("DELETE FROM admin_sessions WHERE expires < ?1").bind(now)],
      ["ตัวนับล็อกอินผิดเก่า", db.prepare("DELETE FROM admin_fail WHERE t < ?1").bind(now - ADM_FAIL_WIN), db.prepare("DELETE FROM auth_fail WHERE t < ?1").bind(now - LOCAL_FAIL_WIN)],
    ];
    const flat = st.flatMap(([label, ...ps]) => ps.map(x => [label, x]));
    const rs = await db.batch(flat.map(x => x[1]));
    const out = {}; rs.forEach((r, i) => { const l = flat[i][0]; out[l] = (out[l] || 0) + ((r.meta && r.meta.changes) || 0); });
    await admLog(db, "cleanup", Object.entries(out).filter(([, n]) => n).map(([l, n]) => `${l} ${n}`).join(" · ") || "ไม่มีข้อมูลหมดอายุ");
    return AJ({ ok: true, deleted: out });
  }
  return AE("not_found", 404);
}
