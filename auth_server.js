// ===================== บัญชีผู้ใช้ (Google Sign-In · ไม่บังคับ) =====================
// - OAuth 2.0 Authorization Code + PKCE + state + nonce · ขอแค่ openid email profile
// - ตรวจลายเซ็น ID token (RS256) กับ JWKS ของ Google + iss / aud / exp / nonce ที่เซิร์ฟเวอร์
// - ไม่เก็บ access / refresh token · session = cookie HttpOnly (ใน DB เก็บเฉพาะ SHA-256 ของ token)
// - ข้อมูลส่วนตัว (อีเมล, google sub, user id) ไม่ถูกส่งออกไปยังกระดาน/ห้อง/การ์ดแชร์
const AUTH_SESSION_DAYS = 30, AUTH_STATE_TTL = 600e3;
const GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_ISS = ["https://accounts.google.com", "accounts.google.com"];
const AVATARS = ["🐙", "🦊", "🐼", "🐯", "🦁", "🐸", "🐧", "🦉", "🐳", "🦈", "🐢", "🦜", "🐻", "🐨", "🐰", "🦀"];
// สวิตช์: Google ต้องมีครบ 3 ค่า · บัญชีชื่อผู้ใช้+รหัสผ่าน ต้องมีแค่ SESSION_SECRET (≥ 32 ตัว) · ระบบบัญชีเปิดถ้าอย่างใดอย่างหนึ่งเปิด
const localOn = env => !!(env && env.SESSION_SECRET && String(env.SESSION_SECRET).length >= 32);
const googleOn = env => !!(env && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && localOn(env));
const authOn = env => googleOn(env) || localOn(env);
// ---------- บัญชีชื่อผู้ใช้ + รหัสผ่าน (ไม่มีอีเมล จึงกู้รหัสผ่านไม่ได้ · แอดมินตั้งรหัสชั่วคราวให้ได้) ----------
// PBKDF2-SHA256 · salt สุ่ม 16 ไบต์ต่อผู้ใช้ · เก็บจำนวนรอบไว้ในแถว (Workers รองรับสูงสุด 100,000 รอบ)
const PW_ITER = 100000, LOCAL_FAIL_WIN = 15 * 60e3, LOCAL_FAIL_USER = 10, LOCAL_FAIL_IP = 20, LOCAL_SIGNUP_PER_HOUR = 10;
const USER_RE = /^[a-z0-9_.]{3,20}$/;
const USER_RESERVED_EXACT = new Set(["root", "mod", "mods", "staff", "system", "sysadmin", "official", "help", "null", "undefined", "guest", "api", "auth", "login", "signup", "profile", "privacy", "terms", "owner", "team", "bot"]);
const USER_RESERVED_PART = ["admin", "beepbloom", "moderator", "support", "webmaster"];
function usernameOk(u) {
  if (!USER_RE.test(u) || /^\.|\.$|\.\./.test(u)) return false;
  const core = u.replace(/[._0-9]/g, "");
  if (USER_RESERVED_EXACT.has(u) || USER_RESERVED_EXACT.has(core) || USER_RESERVED_PART.some(w => core.includes(w))) return false;
  return !BAD.test(core);
}
function passwordOk(pw, user) {
  if (typeof pw !== "string" || pw.length < 8 || pw.length > 72) return false;
  if (!/\p{L}/u.test(pw) || !/\d/.test(pw)) return false;
  return !user || pw.toLowerCase() !== String(user).toLowerCase();
}
async function pwDerive(pw, saltB64, iter) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(pw)), "PBKDF2", false, ["deriveBits"]);
  return b64u(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: b64uDec(saltB64), iterations: Math.min(PW_ITER, Math.max(1000, iter | 0)) }, key, 256));
}
async function pwNew(pw) { const salt = rand64(16); return { salt, hash: await pwDerive(pw, salt, PW_ITER), iter: PW_ITER }; }
const PW_DUMMY_SALT = "QmVlcGJsb29tRHVtbXlTYWx0";   // ใช้ตอนไม่พบชื่อผู้ใช้ เพื่อให้เวลาตอบเท่ากับกรณีรหัสผิด
// ---------- รหัสกู้คืน (8 ชุด ใช้ได้ชุดละครั้ง) · เก็บแค่ SHA-256(salt|code) · salt สุ่มต่อชุด ----------
// ตัวอักษร 31 ตัว (ไม่มี 0 O 1 I L) × 10 ตัว ≈ 49.5 บิตต่อรหัส · แสดงเป็น XXXXX-XXXXX
const RC_ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ", RC_N = 8, RC_LEN = 10;
function rcGen() {
  const out = [];
  while (out.length < RC_N) {
    let s = "";
    while (s.length < RC_LEN) { for (const b of crypto.getRandomValues(new Uint8Array(16))) { if (b < 248 && s.length < RC_LEN) s += RC_ABC[b % 31]; } }   // 248 = 31×8 กันเอนเอียง
    if (!out.includes(s)) out.push(s);
  }
  return out;
}
const rcFmt = c => c.slice(0, 5) + "-" + c.slice(5);
const rcNorm = c => String(c ?? "").toUpperCase().replace(/[\s\-_]/g, "").slice(0, 40);
const rcHash = (salt, code) => sha256b64("bbrc|" + salt + "|" + code);
async function rcStmts(db, uid) {   // คืน { codes (แสดงครั้งเดียว), stmts } · ลบชุดเก่าทิ้งทั้งหมด
  const codes = rcGen(), salt = rand64(16), stmts = [db.prepare("DELETE FROM user_recovery WHERE user_id = ?1").bind(uid)];
  for (let i = 0; i < codes.length; i++) stmts.push(db.prepare("INSERT INTO user_recovery (user_id, idx, salt, hash, used) VALUES (?1, ?2, ?3, ?4, NULL)").bind(uid, i, salt, await rcHash(salt, codes[i])));
  return { codes: codes.map(rcFmt), stmts };
}
async function rcMatch(rows, code) {   // เทียบกับทุกแถวที่ยังไม่ใช้ (ไม่หยุดกลางทาง) · คืน idx หรือ -1
  const c = rcNorm(code), ok = c.length === RC_LEN && [...c].every(x => RC_ABC.includes(x));
  let hit = -1;
  for (const r of rows.length ? rows : [{ idx: -1, salt: PW_DUMMY_SALT, hash: "" }]) { const h = await rcHash(r.salt, ok ? c : "-"); if (safeEq(h, r.hash) && ok && hit < 0) hit = r.idx; }
  return hit;
}
async function pwCheck(pw, row) {   // ตรวจเสมอ (แม้ไม่มีผู้ใช้) · เทียบแบบเวลาคงที่
  const got = await pwDerive(typeof pw === "string" ? pw.slice(0, 200) : "", row ? row.salt : PW_DUMMY_SALT, row ? row.iter : PW_ITER);
  return !!row && safeEq(got, row.hash);
}
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64uDec = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const rand64 = n => b64u(crypto.getRandomValues(new Uint8Array(n)));
async function sha256b64(s) { return b64u(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))); }
async function hmacSign(secret, msg) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)));
}
function safeEq(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
function getCookie(req, name) {
  const h = req.headers.get("cookie") || "";
  for (const part of h.split(/;\s*/)) { const i = part.indexOf("="); if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1); }
  return null;
}
const isHttps = url => url.protocol === "https:";
const sessCookieName = url => isHttps(url) ? "__Host-bb_s" : "bb_s";
const stateCookieName = url => isHttps(url) ? "__Host-bb_o" : "bb_o";
const cookie = (url, name, val, maxAge) => `${name}=${val}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isHttps(url) ? "; Secure" : ""}`;
function safeNext(n) { n = String(n || "/"); return /^\/(?!\/)[A-Za-z0-9\-._~\/?=&%#]*$/.test(n) && n.length < 200 ? n : "/"; }
const withQ = (path, q) => { const [a, h] = path.split("#"); return a + (a.includes("?") ? "&" : "?") + q + (h ? "#" + h : ""); };
const redirect = (loc, cookies = []) => { const h = new Headers({ location: loc, "cache-control": "no-store", "referrer-policy": "no-referrer" }); cookies.forEach(c => h.append("set-cookie", c)); return new Response(null, { status: 302, headers: h }); };
// ใช้ GOOGLE_REDIRECT_URI เฉพาะเมื่อเป็นโดเมนเดียวกับที่ผู้ใช้เปิดอยู่ (ย้ายโดเมนแล้ว ค่าเก่ายังชี้ pages.dev: ถ้าใช้ คุกกี้ล็อกอินจะไปติดโดเมนเก่า)
const redirectUri = (env, url) => { const own = url.origin + "/auth/google/callback"; try { if (env.GOOGLE_REDIRECT_URI && new URL(env.GOOGLE_REDIRECT_URI).host === url.host) return env.GOOGLE_REDIRECT_URI; } catch (e) { } return own; };

async function authInit(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, google_sub TEXT UNIQUE NOT NULL, email TEXT, email_verified INTEGER NOT NULL DEFAULT 0, display_name TEXT, picture TEXT, status TEXT NOT NULL DEFAULT 'active', created INTEGER NOT NULL, updated INTEGER NOT NULL, last_login INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS user_profiles (user_id TEXT PRIMARY KEY, nickname TEXT NOT NULL, nick_set INTEGER NOT NULL DEFAULT 0, avatar TEXT NOT NULL DEFAULT '🐙', title INTEGER NOT NULL DEFAULT 0, verified_bounty INTEGER NOT NULL DEFAULT 0, games INTEGER NOT NULL DEFAULT 0, correct INTEGER NOT NULL DEFAULT 0, wrong INTEGER NOT NULL DEFAULT 0, best_streak INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL)"),
    db.prepare("CREATE INDEX IF NOT EXISTS user_profiles_bounty ON user_profiles (verified_bounty DESC)"),
    db.prepare("CREATE TABLE IF NOT EXISTS user_preferences (user_id TEXT PRIMARY KEY, lang TEXT, sound INTEGER, spoiler INTEGER, hardcore INTEGER, updated INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS user_game_progress (user_id TEXT NOT NULL, game TEXT NOT NULL, data TEXT NOT NULL, mem TEXT, updated INTEGER NOT NULL, PRIMARY KEY (user_id, game))"),
    db.prepare("CREATE TABLE IF NOT EXISTS user_character_collection (user_id TEXT NOT NULL, character_id TEXT NOT NULL, first_at INTEGER NOT NULL, PRIMARY KEY (user_id, character_id))"),
    db.prepare("CREATE TABLE IF NOT EXISTS user_achievements (user_id TEXT NOT NULL, achievement_id TEXT NOT NULL, unlocked_at INTEGER NOT NULL, PRIMARY KEY (user_id, achievement_id))"),
    db.prepare("CREATE TABLE IF NOT EXISTS user_history (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, game TEXT NOT NULL, mode TEXT NOT NULL, label TEXT, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL, best_streak INTEGER NOT NULL DEFAULT 0, official INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)"),
    db.prepare("CREATE INDEX IF NOT EXISTS user_history_user ON user_history (user_id, at DESC)"),
    db.prepare("CREATE TABLE IF NOT EXISTS auth_sessions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL, last_seen INTEGER NOT NULL)"),
    db.prepare("CREATE INDEX IF NOT EXISTS auth_sessions_user ON auth_sessions (user_id)"),
    db.prepare("CREATE TABLE IF NOT EXISTS account_migrations (user_id TEXT NOT NULL, pid TEXT NOT NULL, game TEXT NOT NULL, first_at INTEGER NOT NULL, last_at INTEGER NOT NULL, base TEXT NOT NULL, PRIMARY KEY (user_id, pid, game))"),
    // บัญชีชื่อผู้ใช้: users.google_sub = "local:<user id>" (คอลัมน์เดิมเป็น NOT NULL UNIQUE · Google sub เป็นตัวเลขล้วน จึงไม่ชนกัน)
    db.prepare("CREATE TABLE IF NOT EXISTS user_local (username TEXT PRIMARY KEY, user_id TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, iter INTEGER NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS auth_fail (k TEXT PRIMARY KEY, n INTEGER NOT NULL, t INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS user_recovery (user_id TEXT NOT NULL, idx INTEGER NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, used INTEGER, PRIMARY KEY (user_id, idx))"),
  ]);
  for (const t of ["gl_daily", "daily"]) {   // ผูกแถวกระดานรายวันกับบัญชี (ไม่ส่งออกไปให้ใครเห็น ใช้กันเล่นทางการซ้ำข้ามเครื่องและลบตอนลบบัญชี)
    const cols = await db.prepare(`PRAGMA table_info(${t})`).all();
    if (!(cols.results || []).some(c => c.name === "uid")) { try { await db.prepare(`ALTER TABLE ${t} ADD COLUMN uid TEXT`).run(); } catch (e) { } }
  }
}

// ---------- session ----------
async function currentUser(req, env, db, url, now) {
  const tok = getCookie(req, sessCookieName(url));
  if (!tok || !/^[A-Za-z0-9_-]{30,60}$/.test(tok)) return null;
  const id = await sha256b64(tok);
  const s = await db.prepare("SELECT user_id, expires, last_seen FROM auth_sessions WHERE id = ?1").bind(id).first();
  if (!s || s.expires < now) { if (s) await db.prepare("DELETE FROM auth_sessions WHERE id = ?1").bind(id).run(); return null; }
  if (now - s.last_seen > 6 * 36e5) await db.prepare("UPDATE auth_sessions SET last_seen = ?1 WHERE id = ?2").bind(now, id).run();
  const u = await db.prepare("SELECT id, status FROM users WHERE id = ?1").bind(s.user_id).first();
  return u && u.status === "active" ? { uid: u.id, sid: id } : null;
}
async function profileOf(db, uid) {
  return await db.prepare("SELECT nickname, nick_set, avatar, title, verified_bounty, games, correct, wrong, best_streak FROM user_profiles WHERE user_id = ?1").bind(uid).first();
}

// ---------- Google ID token (RS256) ----------
let JWKS = null, JWKS_AT = 0;
async function googleKeys(env, force) {
  const now = Date.now();
  if (JWKS && !force && now - JWKS_AT < 6 * 36e5) return JWKS;
  const r = await fetch(env.AUTH_TEST_JWKS && env.AUTH_TEST_MODE === "1" ? env.AUTH_TEST_JWKS : "https://www.googleapis.com/oauth2/v3/certs");
  if (!r.ok) throw new Error("jwks " + r.status);
  JWKS = (await r.json()).keys || []; JWKS_AT = now; return JWKS;
}
async function verifyIdToken(env, idt, nonce) {
  const parts = String(idt || "").split(".");
  if (parts.length !== 3) throw new Error("format");
  const head = JSON.parse(new TextDecoder().decode(b64uDec(parts[0]))), claims = JSON.parse(new TextDecoder().decode(b64uDec(parts[1])));
  if (head.alg !== "RS256" || !head.kid) throw new Error("alg");
  const check = async force => {
    const jwk = (await googleKeys(env, force)).find(k => k.kid === head.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    return crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64uDec(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  };
  if (!(await check(false)) && !(await check(true))) throw new Error("sig");
  const now = Math.floor(Date.now() / 1000);
  if (!GOOGLE_ISS.includes(claims.iss)) throw new Error("iss");
  if (claims.aud !== env.GOOGLE_CLIENT_ID) throw new Error("aud");
  if (!(claims.exp > now - 30) || (claims.iat && claims.iat > now + 300)) throw new Error("exp");
  if (!nonce || claims.nonce !== nonce) throw new Error("nonce");
  if (!claims.sub || typeof claims.sub !== "string") throw new Error("sub");
  return claims;
}

// ---------- Cloudflare Turnstile (กันบอตสมัคร/ล็อกอิน/กู้รหัส) ----------
// เปิดเมื่อตั้ง TURNSTILE_SECRET + TURNSTILE_SITEKEY ใน Cloudflare (ไม่ตั้ง = ข้ามการตรวจ เช่น stg) · siteverify ล่ม = ปล่อยผ่าน (ไม่ให้ล็อกอินไม่ได้ทั้งเว็บ)
async function tsOk(env, token, req) {
  if (!env || !env.TURNSTILE_SECRET) return true;
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  let j = null;
  try {
    const f = new FormData(); f.append("secret", env.TURNSTILE_SECRET); f.append("response", token);
    const ip = req.headers.get("cf-connecting-ip"); if (ip) f.append("remoteip", ip);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: f }); j = await r.json();
  } catch (e) { console.error("turnstile verify", e && e.message); return true; }
  return !!(j && j.success);
}

// ---------- routes: /auth/* ----------
async function authRoutes(req, env, url) {
  const db = env.DB, p = url.pathname.replace(/\/+$/, ""), now = Date.now();
  const next = safeNext(url.searchParams.get("next"));
  if (p === "/auth/ts" && req.method === "GET") { const h = new Headers(HDR); h.set("cache-control", "public, max-age=300"); return new Response(JSON.stringify({ k: env.TURNSTILE_SECRET && env.TURNSTILE_SITEKEY || null }), { headers: h }); }
  if (p === "/auth/google" && req.method === "GET") {
    if (!googleOn(env) || !db) return redirect(withQ(next, "auth=off"));
    await init(db); const iph = await ipHash(req);
    if (await limited(db, iph, "au", 40)) return redirect(withQ(next, "auth=rate"));
    const state = rand64(24), nonce = rand64(24), cv = rand64(48);
    const challenge = await sha256b64(cv);
    const payload = b64u(new TextEncoder().encode(JSON.stringify({ s: state, n: nonce, v: cv, x: next, t: now })));
    const sig = await hmacSign(env.SESSION_SECRET, "oauth|" + payload);
    const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri(env, url), response_type: "code", scope: "openid email profile", state, nonce,
      code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account", include_granted_scopes: "false" });
    const base = env.AUTH_TEST_MODE === "1" && env.AUTH_TEST_AUTHURL ? env.AUTH_TEST_AUTHURL : GOOGLE_AUTH;
    return redirect(base + "?" + q, [cookie(url, stateCookieName(url), payload + "." + sig, 600)]);
  }
  if (p === "/auth/google/callback" && req.method === "GET") {
    const clearState = cookie(url, stateCookieName(url), "", 0);
    const raw = getCookie(req, stateCookieName(url)) || "";
    let st = null;
    const [payload, sig] = raw.split(".");
    if (payload && sig && googleOn(env) && safeEq(sig, await hmacSign(env.SESSION_SECRET, "oauth|" + payload))) { try { st = JSON.parse(new TextDecoder().decode(b64uDec(payload))); } catch (e) { } }
    const back = st ? safeNext(st.x) : "/";
    const fail = why => { console.log("auth fail", why); return redirect(withQ(back, "auth=fail"), [clearState]); };
    if (!st || now - st.t > AUTH_STATE_TTL) return fail("state");
    if (url.searchParams.get("error")) return redirect(withQ(back, "auth=cancel"), [clearState]);
    const code = url.searchParams.get("code"), state = url.searchParams.get("state");
    if (!code || !state || !safeEq(state, st.s)) return fail("state_mismatch");
    if (!db) return fail("no_db");
    await init(db); const iph = await ipHash(req);
    if (await limited(db, iph, "ac", 40)) return redirect(withQ(back, "auth=rate"), [clearState]);
    let claims;
    try {
      const tokenUrl = env.AUTH_TEST_MODE === "1" && env.AUTH_TEST_TOKENURL ? env.AUTH_TEST_TOKENURL : "https://oauth2.googleapis.com/token";
      const r = await fetch(tokenUrl, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri(env, url), grant_type: "authorization_code", code_verifier: st.v }) });
      if (!r.ok) return fail("token_http_" + r.status);
      const tok = await r.json();   // ใช้แค่ id_token · access_token / refresh_token ทิ้งทันที ไม่บันทึก ไม่ log
      claims = await verifyIdToken(env, tok.id_token, st.n);
    } catch (e) { return fail("verify:" + (e && e.message)); }
    // สร้างหรือเข้าบัญชีเดิม (อ้างอิง google sub เสมอ ไม่ใช้อีเมลเป็นกุญแจ)
    let u = await db.prepare("SELECT id, status FROM users WHERE google_sub = ?1").bind(claims.sub).first();
    let created = false;
    const email = typeof claims.email === "string" ? claims.email.slice(0, 254) : null, ev = claims.email_verified === true || claims.email_verified === "true" ? 1 : 0;
    const dname = clean(claims.name || "", 60), pic = typeof claims.picture === "string" && /^https:\/\//.test(claims.picture) ? claims.picture.slice(0, 500) : null;
    if (!u) {
      const id = crypto.randomUUID(), nick = "Pirate " + (1000 + Math.floor(Math.random() * 9000)), av = AVATARS[Math.floor(Math.random() * AVATARS.length)];
      await db.batch([
        db.prepare("INSERT INTO users (id, google_sub, email, email_verified, display_name, picture, status, created, updated, last_login) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'active', ?7, ?7, ?7)").bind(id, claims.sub, email, ev, dname, pic, now),
        db.prepare("INSERT INTO user_profiles (user_id, nickname, nick_set, avatar, updated) VALUES (?1, ?2, 0, ?3, ?4)").bind(id, nick, av, now),
        db.prepare("INSERT INTO user_preferences (user_id, updated) VALUES (?1, ?2)").bind(id, now),
      ]);
      u = { id, status: "active" }; created = true;
    } else {
      if (u.status !== "active") return fail("status");
      await db.prepare("UPDATE users SET email = ?1, email_verified = ?2, display_name = ?3, picture = ?4, updated = ?5, last_login = ?5 WHERE id = ?6").bind(email, ev, dname, pic, now, u.id).run();
    }
    return redirect(withQ(back, "auth=" + (created ? "new" : "ok")), [clearState, await newSession(db, url, u.id, now)]);
  }
  if (p.startsWith("/auth/local/")) {
    try { return await localRoutes(req, env, db, url, p, now); }
    catch (e) { console.error("local auth error", p, e && e.message); return E("server", 500); }
  }
  if (p === "/auth/logout" && req.method === "POST") {
    const o = req.headers.get("origin");
    if (!o || new URL(o).host !== url.host) return E("origin", 403);
    const tok = getCookie(req, sessCookieName(url));
    if (db && tok) { await init(db); await db.prepare("DELETE FROM auth_sessions WHERE id = ?1").bind(await sha256b64(tok)).run(); }
    const h = new Headers(HDR); h.append("set-cookie", cookie(url, sessCookieName(url), "", 0));
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: h });
  }
  return new Response("Not found", { status: 404 });
}

// session ใหม่ (ใช้ร่วมกันทั้ง Google และบัญชีชื่อผู้ใช้) · คืนค่า Set-Cookie
async function newSession(db, url, uid, now) {
  const tok = rand64(32), sid = await sha256b64(tok);
  await db.prepare("INSERT INTO auth_sessions (id, user_id, created, expires, last_seen) VALUES (?1, ?2, ?3, ?4, ?3)").bind(sid, uid, now, now + AUTH_SESSION_DAYS * 864e5).run();
  if (Math.random() < 0.1) await db.prepare("DELETE FROM auth_sessions WHERE expires < ?1").bind(now).run();
  return cookie(url, sessCookieName(url), tok, AUTH_SESSION_DAYS * 86400);
}
function JC(o, s, cookies) { const h = new Headers(HDR); (cookies || []).forEach(c => h.append("set-cookie", c)); return new Response(JSON.stringify(o), { status: s, headers: h }); }
// ตัวนับครั้งที่ผิดแบบหน้าต่างเวลา (นับก่อนตรวจ กันยิงพร้อมกันหลายคำขอ)
const failBump = (db, k, now) => db.prepare("INSERT INTO auth_fail (k, n, t) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN ?2 - t > ?3 THEN 1 ELSE n + 1 END, t = CASE WHEN ?2 - t > ?3 THEN ?2 ELSE t END RETURNING n").bind(k, now, LOCAL_FAIL_WIN).first();
const failUndo = (db, k) => db.prepare("UPDATE auth_fail SET n = MAX(0, n - 1) WHERE k = ?1").bind(k);
const failClear = (db, k) => db.prepare("DELETE FROM auth_fail WHERE k = ?1").bind(k);

// ---------- routes: /auth/local/* (POST JSON · Origin เดียวกัน) ----------
async function localRoutes(req, env, db, url, p, now) {
  if (req.method !== "POST") return E("method", 405);
  const o = req.headers.get("origin");
  let oh = null; try { oh = o ? new URL(o).host : null; } catch (e) { }
  if (!oh || oh !== url.host) return E("origin", 403);
  if (!/application\/json/.test(req.headers.get("content-type") || "")) return E("type", 415);
  if (!localOn(env)) return E("off", 403);
  if (!db) return E("no_db", 503);
  const txt = await req.text(); if (txt.length > 4096) return E("too_big", 413);
  let body; try { body = JSON.parse(txt || "{}"); } catch (e) { return E("bad"); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return E("bad");
  await init(db);
  const iph = await ipHash(req);
  const uname = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  if ((p === "/auth/local/signup" || p === "/auth/local/login" || p === "/auth/local/recover") && !(await tsOk(env, body.ts, req))) { await evCount(db, "bot"); return E("bot", 403); }

  if (p === "/auth/local/signup") {
    const pw = body.password;
    if (!usernameOk(uname)) return E("username_bad");
    if (!passwordOk(pw, uname)) return E("password_weak");
    if (await limited(db, iph, "su", LOCAL_SIGNUP_PER_HOUR)) return E("rate", 429);
    if (await db.prepare("SELECT 1 FROM user_local WHERE username = ?1").bind(uname).first()) return E("username_taken", 409);
    let nick = body.nickname != null ? clean(body.nickname) : "", nickSet = 1;
    if (!nick || [...nick].length < 2 || badText(nick)) { nick = uname; nickSet = 0; }   // ไม่ใส่/ใช้ไม่ได้ → ใช้ชื่อผู้ใช้ (ชื่อเล่นในเครื่องยังมาแทนได้ตอนซิงก์ครั้งแรก เหมือนบัญชี Google)
    const h = await pwNew(pw), id = crypto.randomUUID(), av = AVATARS[Math.floor(Math.random() * AVATARS.length)];
    const rc = await rcStmts(db, id);
    try {
      await db.batch([   // ทำทั้งชุดในธุรกรรมเดียว: ชื่อซ้ำ (PRIMARY KEY) = ไม่สร้างอะไรเลย
        db.prepare("INSERT INTO user_local (username, user_id, salt, hash, iter, created, updated) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6)").bind(uname, id, h.salt, h.hash, h.iter, now),
        db.prepare("INSERT INTO users (id, google_sub, email, email_verified, display_name, picture, status, created, updated, last_login) VALUES (?1, ?2, NULL, 0, NULL, NULL, 'active', ?3, ?3, ?3)").bind(id, "local:" + id, now),
        db.prepare("INSERT INTO user_profiles (user_id, nickname, nick_set, avatar, updated) VALUES (?1, ?2, ?3, ?4, ?5)").bind(id, nick, nickSet, av, now),
        db.prepare("INSERT INTO user_preferences (user_id, updated) VALUES (?1, ?2)").bind(id, now),
        ...rc.stmts,
      ]);
    } catch (e) {
      if (/UNIQUE|constraint/i.test(String(e && e.message))) return E("username_taken", 409);
      throw e;
    }
    // รหัสกู้คืนตัวจริงส่งกลับครั้งเดียวในคำตอบนี้เท่านั้น (ในฐานข้อมูลมีแค่ hash)
    return JC({ ok: true, created: true, recoveryCodes: rc.codes }, 200, [await newSession(db, url, id, now)]);
  }

  if (p === "/auth/local/login") {
    const kIp = "lip:" + iph, kUser = "lun:" + (USER_RE.test(uname) ? uname : "?");
    const a = await failBump(db, kIp, now), b = await failBump(db, kUser, now);
    if ((a && a.n > LOCAL_FAIL_IP) || (b && b.n > LOCAL_FAIL_USER)) return E("rate", 429);
    const row = USER_RE.test(uname) ? await db.prepare("SELECT l.user_id, l.salt, l.hash, l.iter, u.status FROM user_local l JOIN users u ON u.id = l.user_id WHERE l.username = ?1").bind(uname).first() : null;
    const good = await pwCheck(body.password, row);   // คำนวณ PBKDF2 เสมอ (แม้ไม่มีชื่อนี้) กันจับเวลา
    if (!good || row.status !== "active") { await evCount(db, "login_fail"); return E("bad_login", 401); }
    await db.batch([failClear(db, kUser), failUndo(db, kIp), db.prepare("UPDATE users SET last_login = ?1, updated = ?1 WHERE id = ?2").bind(now, row.user_id)]);
    return JC({ ok: true, created: false }, 200, [await newSession(db, url, row.user_id, now)]);
  }

  if (p === "/auth/local/password") {
    const me = await currentUser(req, env, db, url, now);
    if (!me) return E("auth", 401);
    const row = await db.prepare("SELECT username, salt, hash, iter FROM user_local WHERE user_id = ?1").bind(me.uid).first();
    if (!row) return E("not_local", 400);
    const kUser = "lun:" + row.username, b = await failBump(db, kUser, now);
    if (b && b.n > LOCAL_FAIL_USER) return E("rate", 429);
    if (!(await pwCheck(body.current, row))) return E("bad_login", 401);
    if (!passwordOk(body.next, row.username)) { await failUndo(db, kUser).run(); return E("password_weak"); }
    const h = await pwNew(body.next);
    await db.batch([
      db.prepare("UPDATE user_local SET salt = ?1, hash = ?2, iter = ?3, updated = ?4 WHERE user_id = ?5").bind(h.salt, h.hash, h.iter, now, me.uid),
      db.prepare("DELETE FROM auth_sessions WHERE user_id = ?1 AND id != ?2").bind(me.uid, me.sid),   // ออกจากระบบเครื่องอื่นทั้งหมด
      failClear(db, kUser),
    ]);
    return J({ ok: true });
  }

  if (p === "/auth/local/recover") {   // ลืมรหัสผ่าน: ชื่อผู้ใช้ + รหัสกู้คืน 1 ชุด → ตั้งรหัสใหม่ + เข้าสู่ระบบ
    const kIp = "rip:" + iph, kUser = "run:" + (USER_RE.test(uname) ? uname : "?");
    const a = await failBump(db, kIp, now), b = await failBump(db, kUser, now);
    if ((a && a.n > LOCAL_FAIL_IP) || (b && b.n > LOCAL_FAIL_USER)) return E("rate", 429);
    const acct = USER_RE.test(uname) ? await db.prepare("SELECT l.user_id, u.status FROM user_local l JOIN users u ON u.id = l.user_id WHERE l.username = ?1").bind(uname).first() : null;
    const rows = acct ? ((await db.prepare("SELECT idx, salt, hash FROM user_recovery WHERE user_id = ?1 AND used IS NULL").bind(acct.user_id).all()).results || []) : [];
    const idx = await rcMatch(rows, body.code);   // คำนวณ hash เสมอ (แม้ไม่มีผู้ใช้) · ไม่บอกว่าผิดเพราะอะไร
    if (!acct || acct.status !== "active" || idx < 0) return E("bad_recover", 401);
    if (!passwordOk(body.next, uname)) { await failUndo(db, kUser).run(); return E("password_weak"); }   // รหัสกู้คืนถูก แต่รหัสใหม่ไม่ผ่าน: ไม่เผาโค้ด
    const burn = await db.prepare("UPDATE user_recovery SET used = ?1 WHERE user_id = ?2 AND idx = ?3 AND used IS NULL").bind(now, acct.user_id, idx).run();
    if (!burn.meta || burn.meta.changes !== 1) return E("bad_recover", 401);   // ถูกใช้ไปพร้อมกันจากอีกคำขอ
    const h = await pwNew(body.next);
    await db.batch([
      db.prepare("UPDATE user_local SET salt = ?1, hash = ?2, iter = ?3, updated = ?4 WHERE user_id = ?5").bind(h.salt, h.hash, h.iter, now, acct.user_id),
      db.prepare("DELETE FROM auth_sessions WHERE user_id = ?1").bind(acct.user_id),   // ออกจากระบบทุกเครื่อง (รวมเครื่องของคนที่อาจรู้รหัสเดิม)
      db.prepare("UPDATE users SET last_login = ?1, updated = ?1 WHERE id = ?2").bind(now, acct.user_id),
      failClear(db, kUser), failClear(db, "lun:" + uname), failUndo(db, kIp),
    ]);
    const left = (await db.prepare("SELECT COUNT(*) AS n FROM user_recovery WHERE user_id = ?1 AND used IS NULL").bind(acct.user_id).first()).n;
    return JC({ ok: true, left }, 200, [await newSession(db, url, acct.user_id, now)]);
  }

  if (p === "/auth/local/recovery-codes") {   // สร้างรหัสกู้คืนชุดใหม่ (ชุดเก่าใช้ไม่ได้ทันที) · ต้องยืนยันรหัสผ่านปัจจุบัน
    const me = await currentUser(req, env, db, url, now);
    if (!me) return E("auth", 401);
    const row = await db.prepare("SELECT username, salt, hash, iter FROM user_local WHERE user_id = ?1").bind(me.uid).first();
    if (!row) return E("not_local", 400);
    const kUser = "lun:" + row.username, b = await failBump(db, kUser, now);
    if (b && b.n > LOCAL_FAIL_USER) return E("rate", 429);
    if (!(await pwCheck(body.current, row))) return E("bad_login", 401);
    const rc = await rcStmts(db, me.uid);
    await db.batch([...rc.stmts, failClear(db, kUser)]);
    return J({ ok: true, recoveryCodes: rc.codes });
  }
  return E("not_found", 404);
}

// ---------- merge (ไม่บวกซ้ำ: ตัวนับสะสมใช้ "ส่วนที่เพิ่มจากครั้งก่อนของเครื่องนี้") ----------
const GL_ADD = ["life", "runs", "bloom", "cnt.nohint", "cnt.fast", "cnt.rev", "cnt.film", "cnt.typed", "cnt.made"];
const getP = (o, k) => k.split(".").reduce((a, x) => (a && typeof a === "object" ? a[x] : undefined), o);
function setP(o, k, v) { const ks = k.split("."); let a = o; for (let i = 0; i < ks.length - 1; i++) { if (!a[ks[i]] || typeof a[ks[i]] !== "object") a[ks[i]] = {}; a = a[ks[i]]; } a[ks[ks.length - 1]] = v; }
const num = (v, max = 1e15) => { v = Number(v); return Number.isFinite(v) && v > 0 ? Math.min(v, max) : 0; };
const obj = v => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
function mergeGL(cloud, local, base) {
  const c = JSON.parse(JSON.stringify(obj(cloud))), l = obj(local), out = c;
  for (const k of GL_ADD) { const d = Math.max(0, num(getP(l, k)) - num(getP(base, k))); setP(out, k, num(getP(c, k)) + d); }
  // union: ตัวละคร / ความสำเร็จ (เก็บเวลาที่ได้ครั้งแรก)
  for (const k of ["coll", "ach"]) { const m = obj(c[k]); for (const [x, t] of Object.entries(obj(l[k]))) { if (!/^\d{1,4}$|^[a-z0-9]{1,24}$/i.test(x)) continue; const tt = num(t, 4e12) || 1; m[x] = m[x] ? Math.min(m[x], tt) : tt; } out[k] = m; }
  out.cnt = obj(out.cnt); out.cnt.boss = Object.assign({}, obj(obj(c.cnt).boss), obj(obj(l.cnt).boss));
  // ดาวด่าน / สัปดาห์: ค่าสูงสุด
  for (const k of ["jr", "wk"]) { const m = obj(c[k]); for (const [a, st] of Object.entries(obj(l[k]))) { const mm = obj(m[a]); for (const [b, v] of Object.entries(obj(st))) mm[b] = Math.max(num(mm[b]), num(v)); m[a] = mm; } out[k] = m; }
  // Daily: รวมวัน (ค่าหัวของวันนั้นเอาค่าสูงสุด)
  const dd = obj(c.daily); for (const [day, v] of Object.entries(obj(l.daily))) { if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue; if (!dd[day] || num(obj(v).b) > num(obj(dd[day]).b)) dd[day] = { b: num(obj(v).b), ok: num(obj(v).ok, 99), n: num(obj(v).n, 99) }; }
  const ks = Object.keys(dd).sort(); while (ks.length > 120) delete dd[ks.shift()]; out.daily = dd;
  { const pb = obj(c.pb); for (const [k, v] of Object.entries(obj(l.pb))) if (/^[a-z0-9:_-]{1,24}$/i.test(k)) pb[k] = Math.max(num(pb[k]), num(v)); out.pb = pb; }   // สถิติส่วนตัวต่อโหมด: ค่าสูงสุด
  out.best = { rush: Math.max(num(obj(c.best).rush), num(obj(l.best).rush)) };
  // Voyage: ใช้ชุดที่เล่นล่าสุด · ยาวสุด = ค่ามากสุด
  const vc = obj(c.voyage), vl = obj(l.voyage), pick = String(vl.last || "") > String(vc.last || "") || (vl.last === vc.last && num(vl.count) > num(vc.count)) ? vl : vc;
  out.voyage = { last: typeof pick.last === "string" ? pick.last.slice(0, 10) : null, count: num(pick.count, 1e5), best: Math.max(num(vc.best), num(vl.best), num(pick.count)), sm: String(pick.sm || "").slice(0, 7), su: num(pick.su, 9) };
  // การตั้งค่า/ของแต่ง: ใช้ของเครื่องที่กำลังใช้งาน
  if (l.set) out.set = { sp: Number.isInteger(l.set.sp) ? l.set.sp : null, tut: !!l.set.tut || !!obj(c.set).tut, hard: !!l.set.hard };
  if (l.cos) out.cos = { frame: String(obj(l.cos).frame || "classic").slice(0, 12), title: Math.min(9, num(obj(l.cos).title)) };
  out.v = 1;
  return out;
}
const DF_ADD = ["pts", "runs", "cnt.nohint", "cnt.fast", "cnt.typed", "cnt.perfect", "cnt.made"];
function mergeDF(cloud, local, base) {   // Devil Fruit Lab: ค่าสะสมบวกเฉพาะส่วนต่างจากครั้งก่อน · Dex รวมกัน · ดาว/สถิติใช้ค่าสูงสุด
  const c = JSON.parse(JSON.stringify(obj(cloud))), l = obj(local), out = c;
  for (const k of DF_ADD) { const d = Math.max(0, num(getP(l, k)) - num(getP(base, k))); setP(out, k, num(getP(c, k)) + d); }
  const dex = obj(c.dex); for (const [x, v] of Object.entries(obj(l.dex))) {
    if (!/^\d{1,4}$/.test(x) || !Array.isArray(v)) continue;
    const t = num(v[0], 4e12) || 1, rec = [t, ...v.slice(1, 4).map(s => String(s ?? "").slice(0, 240))];
    if (!Array.isArray(dex[x]) || num(dex[x][0], 4e12) > t) dex[x] = rec;
  } out.dex = dex;
  const ach = obj(c.ach); for (const [x, t] of Object.entries(obj(l.ach))) { if (!/^[a-z0-9]{1,24}$/i.test(x)) continue; const tt = num(t, 4e12) || 1; ach[x] = ach[x] ? Math.min(ach[x], tt) : tt; } out.ach = ach;
  const jr = obj(c.jr); for (const [a, st] of Object.entries(obj(l.jr))) { if (!/^\d{1,2}$/.test(a)) continue; const m = obj(jr[a]); for (const [b, v] of Object.entries(obj(st))) if (/^\d{1,2}$/.test(b)) m[b] = Math.min(3, Math.max(num(m[b]), num(v))); jr[a] = m; } out.jr = jr;
  const dd = obj(c.daily); for (const [day, v] of Object.entries(obj(l.daily))) { if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue; if (!dd[day] || num(obj(v).s) > num(obj(dd[day]).s)) dd[day] = { s: num(obj(v).s), ok: num(obj(v).ok, 99), n: num(obj(v).n, 99) }; }
  const ks = Object.keys(dd).sort(); while (ks.length > 120) delete dd[ks.shift()]; out.daily = dd;
  { const pb = obj(c.pb); for (const [k, v] of Object.entries(obj(l.pb))) if (/^[a-z0-9:_-]{1,24}$/i.test(k)) pb[k] = Math.max(num(pb[k]), num(v)); out.pb = pb; }   // สถิติส่วนตัวต่อโหมด: ค่าสูงสุด
  out.best = { rush: Math.max(num(obj(c.best).rush), num(obj(l.best).rush)) };
  const sc = obj(c.streak), sl = obj(l.streak), pk = String(sl.last || "") > String(sc.last || "") || (sl.last === sc.last && num(sl.count) > num(sc.count)) ? sl : sc;
  out.streak = { last: typeof pk.last === "string" ? pk.last.slice(0, 10) : null, count: num(pk.count, 1e5), best: Math.max(num(sc.best), num(sl.best), num(pk.count)) };
  if (l.set) { const ls = obj(l.set); out.set = { sp: Number.isInteger(ls.sp) && ls.sp >= 0 && ls.sp < 6 ? ls.sp : null, film: ls.film !== false, hard: !!ls.hard, tut: !!ls.tut || !!obj(c.set).tut }; }
  out.v = 1;
  return out;
}
const JP_ADD = ["pts", "runs", "cnt.nohint", "cnt.fast", "cnt.perfect", "cnt.made"];
function mergeJP(cloud, local, base) {   // JLPT Japanese Quiz: ค่าสะสมบวกเฉพาะส่วนต่าง · ดาวบทเรียน/สถิติใช้ค่าสูงสุด
  const c = JSON.parse(JSON.stringify(obj(cloud))), l = obj(local), out = c;
  for (const k of JP_ADD) { const d = Math.max(0, num(getP(l, k)) - num(getP(base, k))); setP(out, k, num(getP(c, k)) + d); }
  const ach = obj(c.ach); for (const [x, t] of Object.entries(obj(l.ach))) { if (!/^[a-z0-9]{1,24}$/i.test(x)) continue; const tt = num(t, 4e12) || 1; ach[x] = ach[x] ? Math.min(ach[x], tt) : tt; } out.ach = ach;
  const un = obj(c.units); for (const [lv, st] of Object.entries(obj(l.units))) { if (!/^[0-5]$/.test(lv)) continue; const m = obj(un[lv]); for (const [u, v] of Object.entries(obj(st))) if (/^\d{1,3}$/.test(u)) m[u] = Math.min(3, Math.max(num(m[u]), num(v))); un[lv] = m; } out.units = un;
  const dd = obj(c.daily); for (const [k, v] of Object.entries(obj(l.daily))) { if (!/^\d{4}-\d{2}-\d{2}:[0-5]$/.test(k)) continue; if (!dd[k] || num(obj(v).s) > num(obj(dd[k]).s)) dd[k] = { s: num(obj(v).s), ok: num(obj(v).ok, 99), n: num(obj(v).n, 99) }; }
  const ks = Object.keys(dd).sort(); while (ks.length > 300) delete dd[ks.shift()]; out.daily = dd;
  { const pb = obj(c.pb); for (const [k, v] of Object.entries(obj(l.pb))) if (/^[a-z0-9:_-]{1,24}$/i.test(k)) pb[k] = Math.max(num(pb[k]), num(v)); out.pb = pb; }
  { const sp = obj(obj(c.best).speed), ls = obj(obj(l.best).speed); for (const [k, v] of Object.entries(ls)) if (/^[0-5]$/.test(k)) sp[k] = Math.max(num(sp[k]), num(v)); out.best = { speed: sp }; }
  const sc = obj(c.streak), sl = obj(l.streak), pk = String(sl.last || "") > String(sc.last || "") || (sl.last === sc.last && num(sl.count) > num(sc.count)) ? sl : sc;
  out.streak = { last: typeof pk.last === "string" ? pk.last.slice(0, 10) : null, count: num(pk.count, 1e5), best: Math.max(num(sc.best), num(sl.best), num(pk.count)) };
  if (l.set) { const ls = obj(l.set); out.set = { lv: Number.isInteger(ls.lv) && ls.lv >= 0 && ls.lv <= 5 ? ls.lv : 5, furi: ["auto", "on", "off"].includes(ls.furi) ? ls.furi : "auto", voice: ls.voice !== false, tut: !!ls.tut || !!obj(c.set).tut }; }
  out.v = 1;
  return out;
}
const HSK_ADD = ["pts", "runs", "cnt.nohint", "cnt.fast", "cnt.perfect", "cnt.made"];
function mergeHSK(cloud, local, base) {   // NEW HSK Vocab Quiz: ค่าสะสมบวกเฉพาะส่วนต่าง · ดาวบทเรียน/สถิติใช้ค่าสูงสุด
  const c = JSON.parse(JSON.stringify(obj(cloud))), l = obj(local), out = c;
  for (const k of HSK_ADD) { const d = Math.max(0, num(getP(l, k)) - num(getP(base, k))); setP(out, k, num(getP(c, k)) + d); }
  const ach = obj(c.ach); for (const [x, t] of Object.entries(obj(l.ach))) { if (!/^[a-z0-9]{1,24}$/i.test(x)) continue; const tt = num(t, 4e12) || 1; ach[x] = ach[x] ? Math.min(ach[x], tt) : tt; } out.ach = ach;
  const un = obj(c.units); for (const [lv, st] of Object.entries(obj(l.units))) { if (!/^[1-7]$/.test(lv)) continue; const m = obj(un[lv]); for (const [u, v] of Object.entries(obj(st))) if (/^\d{1,3}$/.test(u)) m[u] = Math.min(3, Math.max(num(m[u]), num(v))); un[lv] = m; } out.units = un;
  const dd = obj(c.daily); for (const [k, v] of Object.entries(obj(l.daily))) { if (!/^\d{4}-\d{2}-\d{2}:[1-7]$/.test(k)) continue; if (!dd[k] || num(obj(v).s) > num(obj(dd[k]).s)) dd[k] = { s: num(obj(v).s), ok: num(obj(v).ok, 99), n: num(obj(v).n, 99) }; }
  const ks = Object.keys(dd).sort(); while (ks.length > 300) delete dd[ks.shift()]; out.daily = dd;
  { const pb = obj(c.pb); for (const [k, v] of Object.entries(obj(l.pb))) if (/^[a-z0-9:_-]{1,24}$/i.test(k)) pb[k] = Math.max(num(pb[k]), num(v)); out.pb = pb; }
  { const sp = obj(obj(c.best).speed), ls = obj(obj(l.best).speed); for (const [k, v] of Object.entries(ls)) if (/^[1-7]$/.test(k)) sp[k] = Math.max(num(sp[k]), num(v)); out.best = { speed: sp }; }
  const sc = obj(c.streak), sl = obj(l.streak), pk = String(sl.last || "") > String(sc.last || "") || (sl.last === sc.last && num(sl.count) > num(sc.count)) ? sl : sc;
  out.streak = { last: typeof pk.last === "string" ? pk.last.slice(0, 10) : null, count: num(pk.count, 1e5), best: Math.max(num(sc.best), num(sl.best), num(pk.count)) };
  if (l.set) { const ls = obj(l.set); out.set = { lv: Number.isInteger(ls.lv) && ls.lv >= 1 && ls.lv <= 7 ? ls.lv : 1, furi: ["auto", "on", "off"].includes(ls.furi) ? ls.furi : "auto", voice: ls.voice !== false, tut: !!ls.tut || !!obj(c.set).tut }; }
  out.v = 1;
  return out;
}
const EN_ADD = ["pts", "runs", "cnt.nohint", "cnt.fast", "cnt.perfect", "cnt.made"];
function mergeEN(cloud, local, base) {   // ENGLISH QUIZ: ค่าสะสมบวกเฉพาะส่วนต่าง · ดาวบทเรียน/สถิติใช้ค่าสูงสุด
  const c = JSON.parse(JSON.stringify(obj(cloud))), l = obj(local), out = c;
  for (const k of EN_ADD) { const d = Math.max(0, num(getP(l, k)) - num(getP(base, k))); setP(out, k, num(getP(c, k)) + d); }
  const ach = obj(c.ach); for (const [x, t] of Object.entries(obj(l.ach))) { if (!/^[a-z0-9]{1,24}$/i.test(x)) continue; const tt = num(t, 4e12) || 1; ach[x] = ach[x] ? Math.min(ach[x], tt) : tt; } out.ach = ach;
  const un = obj(c.units); for (const [lv, st] of Object.entries(obj(l.units))) { if (!/^[1-6]$/.test(lv)) continue; const m = obj(un[lv]); for (const [u, v] of Object.entries(obj(st))) if (/^\d{1,3}$/.test(u)) m[u] = Math.min(3, Math.max(num(m[u]), num(v))); un[lv] = m; } out.units = un;
  const dd = obj(c.daily); for (const [k, v] of Object.entries(obj(l.daily))) { if (!/^\d{4}-\d{2}-\d{2}:[1-6]$/.test(k)) continue; if (!dd[k] || num(obj(v).s) > num(obj(dd[k]).s)) dd[k] = { s: num(obj(v).s), ok: num(obj(v).ok, 99), n: num(obj(v).n, 99) }; }
  const ks = Object.keys(dd).sort(); while (ks.length > 300) delete dd[ks.shift()]; out.daily = dd;
  { const pb = obj(c.pb); for (const [k, v] of Object.entries(obj(l.pb))) if (/^[a-z0-9:_-]{1,24}$/i.test(k)) pb[k] = Math.max(num(pb[k]), num(v)); out.pb = pb; }
  { const sp = obj(obj(c.best).speed), ls = obj(obj(l.best).speed); for (const [k, v] of Object.entries(ls)) if (/^[1-6]$/.test(k)) sp[k] = Math.max(num(sp[k]), num(v)); out.best = { speed: sp }; }
  const sc = obj(c.streak), sl = obj(l.streak), pk = String(sl.last || "") > String(sc.last || "") || (sl.last === sc.last && num(sl.count) > num(sc.count)) ? sl : sc;
  out.streak = { last: typeof pk.last === "string" ? pk.last.slice(0, 10) : null, count: num(pk.count, 1e5), best: Math.max(num(sc.best), num(sl.best), num(pk.count)) };
  if (l.set) { const ls = obj(l.set); out.set = { lv: Number.isInteger(ls.lv) && ls.lv >= 1 && ls.lv <= 6 ? ls.lv : 1, furi: ["auto", "on", "off"].includes(ls.furi) ? ls.furi : "auto", voice: ls.voice !== false, tut: !!ls.tut || !!obj(c.set).tut }; }
  out.v = 1;
  return out;
}
const AR_ADD = EN_ADD;
function mergeAR(cloud, local, base) {   // ARABIC QUIZ: แบบเดียวกับ ENGLISH QUIZ แต่มีระดับ 0 (ตัวอักษร) และตั้งค่าคำอ่านไทย
  const c = JSON.parse(JSON.stringify(obj(cloud))), l = obj(local), out = c;
  for (const k of AR_ADD) { const d = Math.max(0, num(getP(l, k)) - num(getP(base, k))); setP(out, k, num(getP(c, k)) + d); }
  const ach = obj(c.ach); for (const [x, t] of Object.entries(obj(l.ach))) { if (!/^[a-z0-9]{1,24}$/i.test(x)) continue; const tt = num(t, 4e12) || 1; ach[x] = ach[x] ? Math.min(ach[x], tt) : tt; } out.ach = ach;
  const un = obj(c.units); for (const [lv, st] of Object.entries(obj(l.units))) { if (!/^[0-6]$/.test(lv)) continue; const m = obj(un[lv]); for (const [u, v] of Object.entries(obj(st))) if (/^\d{1,3}$/.test(u)) m[u] = Math.min(3, Math.max(num(m[u]), num(v))); un[lv] = m; } out.units = un;
  const dd = obj(c.daily); for (const [k, v] of Object.entries(obj(l.daily))) { if (!/^\d{4}-\d{2}-\d{2}:[0-6]$/.test(k)) continue; if (!dd[k] || num(obj(v).s) > num(obj(dd[k]).s)) dd[k] = { s: num(obj(v).s), ok: num(obj(v).ok, 99), n: num(obj(v).n, 99) }; }
  const ks = Object.keys(dd).sort(); while (ks.length > 300) delete dd[ks.shift()]; out.daily = dd;
  { const pb = obj(c.pb); for (const [k, v] of Object.entries(obj(l.pb))) if (/^[a-z0-9:_-]{1,24}$/i.test(k)) pb[k] = Math.max(num(pb[k]), num(v)); out.pb = pb; }
  { const sp = obj(obj(c.best).speed), ls = obj(obj(l.best).speed); for (const [k, v] of Object.entries(ls)) if (/^[0-6]$/.test(k)) sp[k] = Math.max(num(sp[k]), num(v)); out.best = { speed: sp }; }
  const sc = obj(c.streak), sl = obj(l.streak), pk = String(sl.last || "") > String(sc.last || "") || (sl.last === sc.last && num(sl.count) > num(sc.count)) ? sl : sc;
  out.streak = { last: typeof pk.last === "string" ? pk.last.slice(0, 10) : null, count: num(pk.count, 1e5), best: Math.max(num(sc.best), num(sl.best), num(pk.count)) };
  if (l.set) { const ls = obj(l.set); out.set = { lv: Number.isInteger(ls.lv) && ls.lv >= 0 && ls.lv <= 6 ? ls.lv : 0, read: ["auto", "on", "off"].includes(ls.read) ? ls.read : "auto", voice: ls.voice !== false, tut: !!ls.tut || !!obj(c.set).tut }; }
  out.v = 1;
  return out;
}
const TY_ADD = ["pts", "runs", "keys"];
function mergeTY(cloud, local, base) {   // TYPING SPROUT: ค่าสะสมบวกเฉพาะส่วนต่าง · ดาวบทเรียน/สถิติใช้ค่าสูงสุด · สถิติรายปุ่มใช้ชุดที่ฝึกมากกว่า
  const c = JSON.parse(JSON.stringify(obj(cloud))), l = obj(local), out = c;
  for (const k of TY_ADD) { const d = Math.max(0, num(getP(l, k)) - num(getP(base, k))); setP(out, k, num(getP(c, k)) + d); }
  const pl = obj(c.plots), ks = obj(c.kst), bs = obj(c.best);
  for (const lang of ["th", "en"]) {
    const m = obj(pl[lang]); for (const [u, v] of Object.entries(obj(obj(l.plots)[lang]))) if (/^\d{1,2}-\d$/.test(u)) m[u] = Math.min(3, Math.max(num(m[u]), num(v))); pl[lang] = m;
    const km = obj(ks[lang]); for (const [ch, v] of Object.entries(obj(obj(l.kst)[lang]))) { if ([...ch].length !== 1 || !Array.isArray(v)) continue; const cur = Array.isArray(km[ch]) ? km[ch] : [0, 0]; if (num(v[0]) > num(cur[0])) km[ch] = [num(v[0], 1e7), num(v[1], 1e7)]; else km[ch] = cur; } ks[lang] = km;
    const bm = obj(bs[lang]); for (const [k, v] of Object.entries(obj(obj(l.best)[lang]))) if (/^[a-z]{1,10}$/.test(k)) bm[k] = Math.max(num(bm[k]), num(v)); bs[lang] = bm;
  }
  out.plots = pl; out.kst = ks; out.best = bs;
  const dd = obj(c.daily); for (const [k, v] of Object.entries(obj(l.daily))) { if (!/^\d{4}-\d{2}-\d{2}:(th|en)$/.test(k)) continue; if (!dd[k] || num(obj(v).s) > num(obj(dd[k]).s)) dd[k] = { s: num(obj(v).s), w: num(obj(v).w, 400) }; }
  const dk = Object.keys(dd).sort(); while (dk.length > 300) delete dd[dk.shift()]; out.daily = dd;
  const sc = obj(c.streak), sl = obj(l.streak), pk = String(sl.last || "") > String(sc.last || "") || (sl.last === sc.last && num(sl.count) > num(sc.count)) ? sl : sc;
  out.streak = { last: typeof pk.last === "string" ? pk.last.slice(0, 10) : null, count: num(pk.count, 1e5), best: Math.max(num(sc.best), num(sl.best), num(pk.count)) };
  if (l.set) { const ls = obj(l.set); out.set = { lang: ls.lang === "en" ? "en" : "th", tut: !!ls.tut || !!obj(c.set).tut, kb: ls.kb !== false }; }
  out.v = 1;
  return out;
}
const MM_ADD = ["runs", "pairs"];
const MM_LV = /^[3-6]x[4-6]$/, mmRun = x => ({ s: Math.floor(num(x.s, 1e6)), t: Math.floor(num(x.t, 1e5)), m: Math.floor(num(x.m, 1e4)), st: Math.min(3, Math.floor(num(x.st))) });
function mergeMM(cloud, local, base) {   // จำให้แม่น: รอบ/คู่สะสมบวกเฉพาะส่วนต่าง · สถิติต่อระดับใช้คะแนนสูงสุด · ลำดับยาวสุดใช้ค่าสูงสุด · ชาเลนจ์รายวันเก็บรอบแรก (มีแล้วไม่ทับ)
  const c = JSON.parse(JSON.stringify(obj(cloud))), l = obj(local), out = c;
  for (const k of MM_ADD) { const d = Math.max(0, num(getP(l, k)) - num(getP(base, k))); setP(out, k, num(getP(c, k)) + d); }
  const bm = obj(c.best); for (const [k, v] of Object.entries(obj(l.best))) { if (!MM_LV.test(k)) continue; if (!bm[k] || num(obj(v).s) > num(obj(bm[k]).s)) bm[k] = mmRun(obj(v)); } out.best = bm;
  out.seq = Math.floor(Math.max(num(c.seq, 999), num(l.seq, 999)));
  const dd = obj(c.daily); for (const [k, v] of Object.entries(obj(l.daily))) { if (!/^\d{4}-\d{2}-\d{2}(:seq)?$/.test(k) || dd[k]) continue; dd[k] = k.endsWith(":seq") ? { n: Math.floor(num(obj(v).n, 999)) } : mmRun(obj(v)); }
  const dk = Object.keys(dd).sort(); while (dk.length > 400) delete dd[dk.shift()]; out.daily = dd;
  if (typeof l.theme === "string" && /^[a-z]{2,8}$/.test(l.theme)) out.theme = l.theme;
  if (typeof l.lv === "string" && MM_LV.test(l.lv)) out.lv = l.lv;
  out.v = 1;
  return out;
}
const NJ_ADD = ["pts", "runs", "cnt.nohint", "cnt.fast", "cnt.perfect", "cnt.made", "cnt.hardA"];
function mergeNJ(cloud, local, base) {   // NINJA QUIZ: ค่าสะสมบวกเฉพาะส่วนต่าง · ดาวด่านเนื้อเรื่อง/สถิติใช้ค่าสูงสุด
  const c = JSON.parse(JSON.stringify(obj(cloud))), l = obj(local), out = c;
  for (const k of NJ_ADD) { const d = Math.max(0, num(getP(l, k)) - num(getP(base, k))); setP(out, k, num(getP(c, k)) + d); }
  const ach = obj(c.ach); for (const [x, t] of Object.entries(obj(l.ach))) { if (!/^[a-z0-9]{1,24}$/i.test(x)) continue; const tt = num(t, 4e12) || 1; ach[x] = ach[x] ? Math.min(ach[x], tt) : tt; } out.ach = ach;
  const ar = obj(c.arcs); for (const [a, v] of Object.entries(obj(l.arcs))) if (/^\d{1,2}$/.test(a)) ar[a] = Math.min(3, Math.max(num(ar[a]), num(v))); out.arcs = ar;
  const dd = obj(c.daily); for (const [k, v] of Object.entries(obj(l.daily))) { if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue; if (!dd[k] || num(obj(v).s) > num(obj(dd[k]).s)) dd[k] = { s: num(obj(v).s), ok: num(obj(v).ok, 99), n: num(obj(v).n, 99) }; }
  const ks = Object.keys(dd).sort(); while (ks.length > 300) delete dd[ks.shift()]; out.daily = dd;
  { const pb = obj(c.pb); for (const [k, v] of Object.entries(obj(l.pb))) if (/^[a-z0-9:_-]{1,24}$/i.test(k)) pb[k] = Math.max(num(pb[k]), num(v)); out.pb = pb; }
  { const cb = obj(c.best), lb = obj(l.best); out.best = { rush: Math.max(num(cb.rush), num(lb.rush)), survive: Math.max(num(cb.survive), num(lb.survive)) }; }
  const sc = obj(c.streak), sl = obj(l.streak), pk = String(sl.last || "") > String(sc.last || "") || (sl.last === sc.last && num(sl.count) > num(sc.count)) ? sl : sc;
  out.streak = { last: typeof pk.last === "string" ? pk.last.slice(0, 10) : null, count: num(pk.count, 1e5), best: Math.max(num(sc.best), num(sl.best), num(pk.count)) };
  if (l.set) { const ls = obj(l.set); out.set = { cp: Number.isInteger(ls.cp) && ls.cp >= 1 && ls.cp <= 6 ? ls.cp : null, filler: !!ls.filler, movie: !!ls.movie, tut: !!ls.tut || !!obj(c.set).tut }; }
  out.v = 1;
  return out;
}
const TK_ADD = ["pts", "runs", "cnt.nohint", "cnt.fast", "cnt.perfect", "cnt.made", "cnt.hard", "cnt.src"];
function mergeTK(cloud, local, base) {   // คนไทยแท้ต้องตอบได้: แบบเดียวกับ NINJA QUIZ · ดาวด่าน (ระดับ×หมวด) / สถิติใช้ค่าสูงสุด
  const c = JSON.parse(JSON.stringify(obj(cloud))), l = obj(local), out = c;
  for (const k of TK_ADD) { const d = Math.max(0, num(getP(l, k)) - num(getP(base, k))); setP(out, k, num(getP(c, k)) + d); }
  const ach = obj(c.ach); for (const [x, t] of Object.entries(obj(l.ach))) { if (!/^[a-z0-9]{1,24}$/i.test(x)) continue; const tt = num(t, 4e12) || 1; ach[x] = ach[x] ? Math.min(ach[x], tt) : tt; } out.ach = ach;
  const un = obj(c.units); for (const [u, v] of Object.entries(obj(l.units))) if (/^\d{1,2}$/.test(u)) un[u] = Math.min(3, Math.max(num(un[u]), num(v))); out.units = un;
  const dd = obj(c.daily); for (const [k, v] of Object.entries(obj(l.daily))) { if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue; if (!dd[k] || num(obj(v).s) > num(obj(dd[k]).s)) dd[k] = { s: num(obj(v).s), ok: num(obj(v).ok, 99), n: num(obj(v).n, 99) }; }
  const ks = Object.keys(dd).sort(); while (ks.length > 300) delete dd[ks.shift()]; out.daily = dd;
  { const pb = obj(c.pb); for (const [k, v] of Object.entries(obj(l.pb))) if (/^[a-z0-9:_-]{1,24}$/i.test(k)) pb[k] = Math.max(num(pb[k]), num(v)); out.pb = pb; }
  { const cb = obj(c.best), lb = obj(l.best); out.best = { rush: Math.max(num(cb.rush), num(lb.rush)), thai: Math.min(100, Math.max(num(cb.thai), num(lb.thai))) }; }
  const sc = obj(c.streak), sl = obj(l.streak), pk = String(sl.last || "") > String(sc.last || "") || (sl.last === sc.last && num(sl.count) > num(sc.count)) ? sl : sc;
  out.streak = { last: typeof pk.last === "string" ? pk.last.slice(0, 10) : null, count: num(pk.count, 1e5), best: Math.max(num(sc.best), num(sl.best), num(pk.count)) };
  if (l.set) { const ls = obj(l.set), cs = obj(c.set); out.set = { tut: !!ls.tut || !!cs.tut, cat: Number.isInteger(ls.cat) && ls.cat >= -1 && ls.cat < 8 ? ls.cat : -1, d: Number.isInteger(ls.d) && ls.d >= 0 && ls.d <= 4 ? ls.d : 0 }; }
  out.v = 1;
  return out;
}
function mergeMem(cm, lm, keyRe = /^\d{1,5}$/) {   // ประวัติคำถาม: ต่อข้อ เลือกค่าที่ "เห็นมากกว่า" ไม่บวกรวม (คีย์ = เลขข้อ · คนไทยแท้ใช้ id แบบ lang-001)
  const out = obj(cm);
  for (const [q, v] of Object.entries(obj(lm))) {
    if (!keyRe.test(q) || !Array.isArray(v) || v.length !== 8) continue;
    const a = v.map(x => Math.max(0, Math.min(1e7, Math.round(Number(x) || 0)))), b = out[q];
    if (!b) { out[q] = a; continue; }
    const m = a[0] >= b[0] ? a.slice() : b.slice();
    m[1] = Math.max(a[1], b[1]); m[2] = Math.max(a[2], b[2]); m[3] = Math.max(a[3], b[3]); m[5] = Math.min(a[5] || 1e9, b[5] || 1e9) % 1e9; m[6] = Math.max(a[6], b[6]); m[7] = a[3] >= b[3] ? a[7] : b[7];
    out[q] = m;
  }
  return out;
}
function mergeSong(cloud, local) {
  const c = obj(cloud), l = obj(local), out = {};
  const best = obj(c.best); for (const [k, v] of Object.entries(obj(l.best))) if (/^[\w|:-]{1,40}$/.test(k)) best[k] = Math.max(num(best[k]), num(v));
  out.best = best;
  const sc = obj(c.streak), sl = obj(l.streak);
  out.streak = String(sl.last || "") >= String(sc.last || "") ? { ...sl, best: Math.max(num(sc.best), num(sl.best)) } : { ...sc, best: Math.max(num(sc.best), num(sl.best)) };
  const sc2 = v => typeof v === "number" ? num(v) : num(obj(v).score);
  const dl = obj(c.daily); for (const [d, v] of Object.entries(obj(l.daily))) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && (dl[d] == null || sc2(v) > sc2(dl[d]))) dl[d] = typeof v === "number" ? num(v) : v;
  const dk = Object.keys(dl).sort(); while (dk.length > 60) delete dl[dk.shift()]; out.daily = dl;
  const seen = new Set(String(c.seen || "").split(",").filter(Boolean)); for (const s of String(l.seen || "").split(",")) if (/^[0-9a-z]{1,8}$/.test(s)) seen.add(s);
  out.seen = [...seen].slice(-30000).join(",");
  return out;
}

// ---------- บันทึกรอบที่เซิร์ฟเวอร์ตรวจแล้ว (ใช้กับกระดานถาวร + ประวัติ) ----------
async function recordRun(db, uid, game, mode, label, score, ok, n, best, official, now) {
  if (!uid) return;
  try {
    await db.batch([
      db.prepare("INSERT INTO user_history (user_id, game, mode, label, score, ok, n, best_streak, official, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)").bind(uid, game, mode, label || null, Math.round(score) || 0, ok || 0, n || 0, best || 0, official ? 1 : 0, now),
      db.prepare("UPDATE user_profiles SET verified_bounty = verified_bounty + ?1, games = games + 1, correct = correct + ?2, wrong = wrong + ?3, best_streak = MAX(best_streak, ?4), updated = ?5 WHERE user_id = ?6")
        .bind(game === "gl" && !(mode === "daily" && !official) && mode !== "weekly" ? Math.max(0, Math.round(score) || 0) : 0, ok || 0, Math.max(0, (n || 0) - (ok || 0)), best || 0, now, uid),
    ]);
    if (Math.random() < 0.05) await db.prepare("DELETE FROM user_history WHERE user_id = ?1 AND id NOT IN (SELECT id FROM user_history WHERE user_id = ?1 ORDER BY at DESC LIMIT 300)").bind(uid).run();
  } catch (e) { console.error("recordRun", e && e.message); }
}

const RANK_AT_SRV = [0, 30e6, 100e6, 300e6, 1e9, 5e9];
const rankIdx = b => RANK_AT_SRV.reduce((r, v, i) => (b >= v ? i : r), 0);
const maskEmail = e => { if (!e) return null; const [a, d] = e.split("@"); return (a.length <= 2 ? a[0] + "*" : a.slice(0, 2) + "***") + "@" + d; };

// ---------- routes: /api/me /api/profile /api/sync /api/history /api/account /api/gl/allboard ----------
async function accountApi(req, env, db, url, body, now, iph, me) {
  const p = url.pathname.replace(/\/+$/, "");
  if (p === "/api/me" && req.method === "GET") {
    const sw = { authEnabled: authOn(env), google: googleOn(env), local: localOn(env) };
    if (!me) return J({ ...sw, authenticated: false });
    const pr = await profileOf(db, me.uid), u = await db.prepare("SELECT u.email, u.created, l.username, (SELECT COUNT(*) FROM user_recovery r WHERE r.user_id = u.id AND r.used IS NULL) AS rc_left FROM users u LEFT JOIN user_local l ON l.user_id = u.id WHERE u.id = ?1").bind(me.uid).first();
    if (!pr || !u) return J({ ...sw, authenticated: false });
    const pref = await db.prepare("SELECT lang, sound, spoiler, hardcore FROM user_preferences WHERE user_id = ?1").bind(me.uid).first();
    const has = await db.prepare("SELECT game, data FROM user_game_progress WHERE user_id = ?1").bind(me.uid).all();
    // สรุปในบัญชี (ใช้ในกล่องรวมความคืบหน้า): จำนวนเกมที่มีความคืบหน้า + วันชาเลนจ์ประจำวันที่เล่นรวมทุกเกม · life/coll คงไว้ให้หน้าเก่า
    let cs = { life: 0, coll: 0, voyage: 0, games: (has.results || []).length, dailies: 0 };
    for (const r of has.results || []) { try { const d = JSON.parse(r.data), dd = new Set(Object.keys(obj(d.daily)).map(k => k.slice(0, 10))); cs.dailies += dd.size; if (r.game === "gl") Object.assign(cs, { life: num(d.life), coll: Object.keys(obj(d.coll)).length, voyage: num(obj(d.voyage).count) }); } catch (e) { } }
    return J({ ...sw, authEnabled: true, authenticated: true, user: { nickname: pr.nickname, nicknameSet: !!pr.nick_set, avatar: pr.avatar, title: pr.title, verifiedBounty: pr.verified_bounty, rank: rankIdx(pr.verified_bounty),
      games: pr.games, correct: pr.correct, wrong: pr.wrong, bestStreak: pr.best_streak, since: u.created }, account: u.username ? { type: "local", username: u.username, email: null, recoveryLeft: u.rc_left || 0 } : { type: "google", email: maskEmail(u.email) }, prefs: pref || {}, cloud: (has.results || []).map(r => r.game), cloudSummary: cs });
  }
  if (!me) return E("auth", 401);
  if (p === "/api/profile" && req.method === "POST") {
    const cols = [], vals = [];
    if (body.nickname != null) {
      const n = clean(body.nickname);
      if (!n || [...n].length < 2 || badText(n)) return E("name_bad");
      cols.push("nickname", "nick_set"); vals.push(n, 1);
    }
    if (body.avatar != null) { if (!AVATARS.includes(body.avatar)) return E("bad"); cols.push("avatar"); vals.push(body.avatar); }
    if (body.title != null) { cols.push("title"); vals.push(Math.max(0, Math.min(9, Math.floor(Number(body.title) || 0)))); }
    if (cols.length) await db.prepare("UPDATE user_profiles SET " + cols.map((c, i) => `${c} = ?${i + 1}`).join(", ") + `, updated = ?${cols.length + 1} WHERE user_id = ?${cols.length + 2}`).bind(...vals, now, me.uid).run();
    if (body.prefs && typeof body.prefs === "object") {
      const pf = body.prefs, lang = pf.lang === "en" ? "en" : pf.lang === "th" ? "th" : null;
      await db.prepare("UPDATE user_preferences SET lang = COALESCE(?1, lang), sound = COALESCE(?2, sound), spoiler = COALESCE(?3, spoiler), hardcore = COALESCE(?4, hardcore), updated = ?5 WHERE user_id = ?6")
        .bind(lang, typeof pf.sound === "boolean" ? (pf.sound ? 1 : 0) : null, Number.isInteger(pf.spoiler) && pf.spoiler >= 0 && pf.spoiler < 10 ? pf.spoiler : null, typeof pf.hardcore === "boolean" ? (pf.hardcore ? 1 : 0) : null, now, me.uid).run();
    }
    const pr = await profileOf(db, me.uid);
    return J({ ok: true, nickname: pr.nickname, avatar: pr.avatar, title: pr.title });
  }
  if (p === "/api/sync" && req.method === "POST") {
    if (await limited(db, me.uid.slice(0, 12), "sy", 120)) return E("rate", 429);
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    const game = body.game === "song" ? "song" : body.game === "gl" ? "gl" : body.game === "df" ? "df" : body.game === "jp" ? "jp" : body.game === "nj" ? "nj" : body.game === "hsk" ? "hsk" : body.game === "en" ? "en" : body.game === "ar" ? "ar" : body.game === "yue" ? "yue" : body.game === "tq" ? "tq" : body.game === "tk" ? "tk" : body.game === "ty" ? "ty" : body.game === "mm" ? "mm" : null; if (!game) return E("bad");
    const row = await db.prepare("SELECT data, mem FROM user_game_progress WHERE user_id = ?1 AND game = ?2").bind(me.uid, game).first();
    const dev = await db.prepare("SELECT base FROM account_migrations WHERE user_id = ?1 AND pid = ?2 AND game = ?3").bind(me.uid, pid, game).first();
    const cloud = row ? JSON.parse(row.data) : {}, first = !dev;
    let data, mem = row && row.mem ? JSON.parse(row.mem) : {};
    if (game === "gl") {
      const base = dev ? JSON.parse(dev.base) : {};
      data = body.local ? mergeGL(cloud, body.local, base) : mergeGL(cloud, {}, {});
      if (body.mem) mem = mergeMem(mem, body.mem);
    } else if (game === "df") {
      const base = dev ? JSON.parse(dev.base) : {};
      data = body.local ? mergeDF(cloud, body.local, base) : mergeDF(cloud, {}, {});
      if (body.mem) mem = mergeMem(mem, body.mem);
    } else if (game === "jp") {
      const base = dev ? JSON.parse(dev.base) : {};
      data = body.local ? mergeJP(cloud, body.local, base) : mergeJP(cloud, {}, {});
      if (body.mem) mem = mergeMem(mem, body.mem);
    } else if (game === "en") {
      const base = dev ? JSON.parse(dev.base) : {};
      data = body.local ? mergeEN(cloud, body.local, base) : mergeEN(cloud, {}, {});
      if (body.mem) mem = mergeMem(mem, body.mem);
    } else if (game === "ar") {
      const base = dev ? JSON.parse(dev.base) : {};
      data = body.local ? mergeAR(cloud, body.local, base) : mergeAR(cloud, {}, {});
      if (body.mem) mem = mergeMem(mem, body.mem);
    } else if (game === "yue" || game === "tq") {   // CANTONESE QUIZ: โครงเดียวกับ ARABIC QUIZ (ระดับ 0 = ด่านเสียง · ตั้งค่าคำอ่าน)
      const base = dev ? JSON.parse(dev.base) : {};
      data = body.local ? mergeAR(cloud, body.local, base) : mergeAR(cloud, {}, {});
      if (body.mem) mem = mergeMem(mem, body.mem);
    } else if (game === "ty") {
      const base = dev ? JSON.parse(dev.base) : {};
      data = body.local ? mergeTY(cloud, body.local, base) : mergeTY(cloud, {}, {});
    } else if (game === "mm") {
      const base = dev ? JSON.parse(dev.base) : {};
      data = body.local ? mergeMM(cloud, body.local, base) : mergeMM(cloud, {}, {});
    } else if (game === "hsk") {
      const base = dev ? JSON.parse(dev.base) : {};
      data = body.local ? mergeHSK(cloud, body.local, base) : mergeHSK(cloud, {}, {});
      if (body.mem) mem = mergeMem(mem, body.mem);
    } else if (game === "nj") {
      const base = dev ? JSON.parse(dev.base) : {};
      data = body.local ? mergeNJ(cloud, body.local, base) : mergeNJ(cloud, {}, {});
      if (body.mem) mem = mergeMem(mem, body.mem);
    } else if (game === "tk") {
      const base = dev ? JSON.parse(dev.base) : {};
      data = body.local ? mergeTK(cloud, body.local, base) : mergeTK(cloud, {}, {});
      if (body.mem) mem = mergeMem(mem, body.mem, /^[a-z]{1,12}-\d{1,5}[a-z]?$/);
    } else data = body.local ? mergeSong(cloud, body.local) : cloud;
    const nextBase = {}; if (game === "gl") for (const k of GL_ADD) setP(nextBase, k, num(getP(data, k))); if (game === "df") for (const k of DF_ADD) setP(nextBase, k, num(getP(data, k))); if (game === "jp") for (const k of JP_ADD) setP(nextBase, k, num(getP(data, k))); if (game === "nj") for (const k of NJ_ADD) setP(nextBase, k, num(getP(data, k))); if (game === "tk") for (const k of TK_ADD) setP(nextBase, k, num(getP(data, k))); if (game === "hsk") for (const k of HSK_ADD) setP(nextBase, k, num(getP(data, k))); if (game === "en") for (const k of EN_ADD) setP(nextBase, k, num(getP(data, k))); if (game === "ar" || game === "yue" || game === "tq") for (const k of AR_ADD) setP(nextBase, k, num(getP(data, k))); if (game === "ty") for (const k of TY_ADD) setP(nextBase, k, num(getP(data, k))); if (game === "mm") for (const k of MM_ADD) setP(nextBase, k, num(getP(data, k)));
    const dataS = JSON.stringify(data), memS = game === "gl" || game === "df" || game === "jp" || game === "nj" || game === "hsk" || game === "en" || game === "ar" || game === "yue" || game === "tq" || game === "tk" ? JSON.stringify(mem) : null;
    if (dataS.length > 400e3 || (memS && memS.length > 400e3)) return E("too_big", 413);
    const stmts = [
      db.prepare("INSERT INTO user_game_progress (user_id, game, data, mem, updated) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(user_id, game) DO UPDATE SET data = excluded.data, mem = excluded.mem, updated = excluded.updated").bind(me.uid, game, dataS, memS, now),
      db.prepare("INSERT INTO account_migrations (user_id, pid, game, first_at, last_at, base) VALUES (?1, ?2, ?3, ?4, ?4, ?5) ON CONFLICT(user_id, pid, game) DO UPDATE SET last_at = excluded.last_at, base = excluded.base").bind(me.uid, pid, game, now, JSON.stringify(nextBase)),
    ];
    if (game === "gl") {
      const ids = Array.isArray(body.charIds) ? body.charIds : [];
      for (const [ci, t] of Object.entries(obj(data.coll)).slice(0, 400)) { const cid = ids[+ci]; if (typeof cid === "string" && /^[a-z0-9-]{1,48}$/.test(cid)) stmts.push(db.prepare("INSERT OR IGNORE INTO user_character_collection (user_id, character_id, first_at) VALUES (?1, ?2, ?3)").bind(me.uid, cid, num(t, 4e12) || now)); }
      for (const [a, t] of Object.entries(obj(data.ach)).slice(0, 60)) if (/^[a-z0-9]{1,24}$/i.test(a)) stmts.push(db.prepare("INSERT OR IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at) VALUES (?1, ?2, ?3)").bind(me.uid, a, num(t, 4e12) || now));
    }
    if (body.nickname && first) {   // ชื่อเล่นในเครื่องใช้ได้ก็ต่อเมื่อบัญชียังไม่เคยตั้งชื่อเอง (ไม่ทับชื่อบนคลาวด์)
      const n = clean(body.nickname); if (n && !badText(n)) stmts.push(db.prepare("UPDATE user_profiles SET nickname = ?1, nick_set = 1 WHERE user_id = ?2 AND nick_set = 0").bind(n, me.uid));
    }
    for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
    const pr = await profileOf(db, me.uid);
    return J({ ok: true, first, data, mem: (game === "gl" || game === "df" || game === "jp" || game === "nj" || game === "hsk" || game === "en" || game === "ar" || game === "yue" || game === "tq" || game === "tk") && body.wantMem ? mem : undefined, nickname: pr.nickname, avatar: pr.avatar });
  }
  if (p === "/api/history" && req.method === "GET") {
    const rs = await db.prepare("SELECT game, mode, label, score, ok, n, best_streak, official, at FROM user_history WHERE user_id = ?1 ORDER BY at DESC LIMIT 60").bind(me.uid).all();
    return J({ list: rs.results || [] });
  }
  if (p === "/api/export" && req.method === "GET") {
    const u = await db.prepare("SELECT u.email, u.email_verified, u.display_name, u.created, u.last_login, l.username, CASE WHEN l.username IS NULL THEN 'google' ELSE 'local' END AS type FROM users u LEFT JOIN user_local l ON l.user_id = u.id WHERE u.id = ?1").bind(me.uid).first();   // ไม่ส่ง salt / hash ออกไป
    const out = { exported: new Date(now).toISOString(), account: u, profile: await profileOf(db, me.uid),
      preferences: await db.prepare("SELECT lang, sound, spoiler, hardcore FROM user_preferences WHERE user_id = ?1").bind(me.uid).first(),
      progress: ((await db.prepare("SELECT game, data, updated FROM user_game_progress WHERE user_id = ?1").bind(me.uid).all()).results || []).map(r => ({ game: r.game, data: JSON.parse(r.data), updated: r.updated })),
      collection: (await db.prepare("SELECT character_id, first_at FROM user_character_collection WHERE user_id = ?1").bind(me.uid).all()).results || [],
      achievements: (await db.prepare("SELECT achievement_id, unlocked_at FROM user_achievements WHERE user_id = ?1").bind(me.uid).all()).results || [],
      history: (await db.prepare("SELECT game, mode, label, score, ok, n, best_streak, official, at FROM user_history WHERE user_id = ?1 ORDER BY at DESC").bind(me.uid).all()).results || [] };
    return new Response(JSON.stringify(out, null, 1), { headers: { ...HDR, "content-disposition": 'attachment; filename="beepbloom-my-data.json"' } });
  }
  if (p === "/api/account" && req.method === "POST" && body.action === "delete") {
    if (body.confirm !== "DELETE") return E("confirm");
    const uid = me.uid;
    await db.batch([
      db.prepare("DELETE FROM auth_sessions WHERE user_id = ?1").bind(uid),
      db.prepare("DELETE FROM user_local WHERE user_id = ?1").bind(uid),
      db.prepare("DELETE FROM user_recovery WHERE user_id = ?1").bind(uid),
      db.prepare("DELETE FROM user_game_progress WHERE user_id = ?1").bind(uid),
      db.prepare("DELETE FROM user_character_collection WHERE user_id = ?1").bind(uid),
      db.prepare("DELETE FROM user_achievements WHERE user_id = ?1").bind(uid),
      db.prepare("DELETE FROM user_history WHERE user_id = ?1").bind(uid),
      db.prepare("DELETE FROM account_migrations WHERE user_id = ?1").bind(uid),
      db.prepare("DELETE FROM user_preferences WHERE user_id = ?1").bind(uid),
      db.prepare("DELETE FROM user_profiles WHERE user_id = ?1").bind(uid),
      db.prepare("UPDATE gl_daily SET uid = NULL WHERE uid = ?1").bind(uid),
      db.prepare("UPDATE df_daily SET uid = NULL WHERE uid = ?1").bind(uid),
      db.prepare("UPDATE jp_daily SET uid = NULL WHERE uid = ?1").bind(uid),
      db.prepare("UPDATE nj_daily SET uid = NULL WHERE uid = ?1").bind(uid),
      db.prepare("UPDATE hsk_daily SET uid = NULL WHERE uid = ?1").bind(uid),
      db.prepare("UPDATE en_daily SET uid = NULL WHERE uid = ?1").bind(uid),
      db.prepare("UPDATE ar_daily SET uid = NULL WHERE uid = ?1").bind(uid),
      db.prepare("UPDATE yue_daily SET uid = NULL WHERE uid = ?1").bind(uid),
      db.prepare("UPDATE tq_daily SET uid = NULL WHERE uid = ?1").bind(uid),
      db.prepare("UPDATE tk_daily SET uid = NULL WHERE uid = ?1").bind(uid),
      db.prepare("UPDATE daily SET uid = NULL WHERE uid = ?1").bind(uid),
      db.prepare("DELETE FROM users WHERE id = ?1").bind(uid),
    ]);
    const h = new Headers(HDR); h.append("set-cookie", cookie(url, sessCookieName(url), "", 0));
    return new Response(JSON.stringify({ ok: true, deleted: true }), { status: 200, headers: h });
  }
  return E("method", 405);
}
async function allTimeBoard(db, me) {
  const rs = await db.prepare("SELECT user_id, nickname, avatar, verified_bounty FROM user_profiles WHERE verified_bounty > 0 ORDER BY verified_bounty DESC, updated ASC LIMIT 50").all();
  const total = (await db.prepare("SELECT COUNT(*) AS n FROM user_profiles WHERE verified_bounty > 0").first()).n;
  let mine = null;
  if (me) { const m = await profileOf(db, me.uid); if (m && m.verified_bounty > 0) { const a = await db.prepare("SELECT COUNT(*) AS n FROM user_profiles WHERE verified_bounty > ?1").bind(m.verified_bounty).first(); mine = { rank: a.n + 1, score: m.verified_bounty }; } }
  return J({ type: "all", total, me: mine, list: (rs.results || []).map(r => ({ name: r.nickname, avatar: r.avatar, score: r.verified_bounty, rank: rankIdx(r.verified_bounty), me: !!me && r.user_id === me.uid })) });
}
