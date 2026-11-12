// ===================== Beepbloom · ย้ายเซฟด้วยรหัส (ใช้ร่วมทุกหน้า) =====================
// ส่งเซฟออก: อัปโหลดความคืบหน้าทุกเกม → ได้รหัส 12 ตัว (ใช้ได้ครั้งเดียว ภายใน 7 วัน) + QR
// รับเซฟเข้า: กรอกรหัส → ดูสรุปก่อน → ยืนยันแทนที่ (สำรองเซฟเดิมไว้ ย้อนกลับได้)
// ไม่มีอินเทอร์เน็ต/หน้าพรีวิว: ใช้ "รหัสยาว" ที่บรรจุเซฟทั้งก้อนไว้ในตัว (คัดลอกไปวางได้เลย)
(() => {
  "use strict";
  if (window.BBSave) return;
  const KEYS = ["glProg", "glMem", "dfProg", "dfMem", "jpProg", "jpMem", "njProg", "njMem", "njBook", "hskProg", "hskMem", "enProg", "enMem", "arProg", "arMem", "yueProg", "yueMem", "tqProg", "tqMem", "tkProg", "tkMem", "tkBook", "tyProg", "mmProg", "esq2", "esq2best", "esqDaily", "esqSeen", "esqStreak", "esqName", "esqLang", "esqSound", "bbMusic", "esqMode", "esqPid"];
  const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", BKEY = "bbSaveBackup";
  const ONLINE = /^https?:$/.test(location.protocol) && !/claude|anthropic|usercontent/.test(location.hostname);
  const raw = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const js = (k, d) => { try { const v = raw(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const put = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } };
  const lang = () => { const l = js("esqLang", null); return l === "en" || l === "th" ? l : (/^th/i.test(navigator.language || "th") ? "th" : "en"); };
  const T = {
    th: { h: "ย้ายเซฟไปเครื่องอื่น", s: "เล่นต่อบนมือถือหรือคอมเครื่องใหม่ได้ ไม่ต้องสมัคร ความคืบหน้าทุกเกมย้ายไปพร้อมกัน", out: "ส่งเซฟออก", inn: "รับเซฟเข้า",
      outS: "สร้างรหัสบนเครื่องนี้ แล้วนำไปกรอกบนเครื่องใหม่", mine: "เซฟในเครื่องนี้", make: "สร้างรหัสย้ายเซฟ", making: "กำลังสร้างรหัส…", code: "รหัสย้ายเซฟของคุณ",
      once: d => `ใช้ได้ 1 ครั้ง ภายใน 7 วัน (ถึง ${d}) อย่าส่งรหัสให้คนอื่น ใครมีรหัสก็รับเซฟนี้ไปได้`, copy: "คัดลอกรหัส", copied: "คัดลอกแล้ว", scan: "หรือสแกน QR ด้วยเครื่องใหม่",
      inS: "กรอกรหัส 12 ตัวจากเครื่องเก่า (หรือวางรหัสยาว)", ph: "เช่น BLM4-7KQ2-X9TP", check: "ตรวจรหัส", checking: "กำลังตรวจ…", found: "เจอเซฟแล้ว!", made: d => `สร้างเมื่อ ${d}`,
      warn: "ความคืบหน้าบนเครื่องนี้จะถูกแทนที่ด้วยเซฟนี้ (เราสำรองเซฟเดิมไว้ให้ ย้อนกลับได้)", take: "รับเซฟนี้เลย", taking: "กำลังรับเซฟ…", done: "ย้ายเซฟสำเร็จ! กำลังโหลดใหม่…",
      undo: "ย้อนกลับเป็นเซฟก่อนหน้า", undoS: d => `มีเซฟเดิมสำรองไว้เมื่อ ${d}`, undoAsk: "เปลี่ยนกลับเป็นเซฟที่สำรองไว้? เซฟปัจจุบันจะถูกแทนที่", undone: "กู้เซฟเดิมแล้ว! กำลังโหลดใหม่…",
      empty: "ยังไม่มีความคืบหน้าในเครื่องนี้ เล่นสักเกมก่อนแล้วค่อยกลับมานะ", close: "ปิด", long: "รหัสยาว (ไม่ต้องใช้อินเทอร์เน็ต)", longS: "คัดลอกข้อความนี้ทั้งหมดแล้ววางในช่องรับเซฟบนเครื่องใหม่",
      longBtn: "ใช้รหัสยาวแทน (ออฟไลน์)", offline: "หน้านี้ใช้รหัสยาวแทนรหัสสั้น เพราะเชื่อมต่อเซิร์ฟเวอร์ไม่ได้",
      acct: "ถ้าเข้าสู่ระบบด้วย Google ความคืบหน้าจะซิงก์ข้ามเครื่องให้อัตโนมัติอยู่แล้ว",
      sum: { g: "เกมที่มีความคืบหน้า", dl: "ชาเลนจ์ที่เล่น", w: "คำศัพท์ที่จำได้", name: "ชื่อ" },
      e: { net: "เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง", rate: "ลองบ่อยเกินไป รอสักครู่แล้วค่อยลองใหม่", not_found: "ไม่พบรหัสนี้ หรือรหัสถูกใช้/หมดอายุแล้ว", bad_code: "รหัสต้องมี 12 ตัว (A–Z และ 2–9)", too_big: "เซฟใหญ่เกินไปสำหรับรหัสสั้น ลองใช้รหัสยาว", empty: "ยังไม่มีเซฟให้ย้าย", bad_long: "รหัสยาวไม่ถูกต้องหรือไม่ครบ ลองคัดลอกใหม่ทั้งหมด", busy: "ระบบกำลังยุ่ง ลองอีกครั้ง" } },
    en: { h: "Move your save", s: "Keep playing on a new phone or computer. No sign-up needed, and every game's progress moves together.", out: "Send save", inn: "Receive save",
      outS: "Create a code on this device, then enter it on the new one", mine: "Save on this device", make: "Create transfer code", making: "Creating code…", code: "Your transfer code",
      once: d => `Works once, within 7 days (until ${d}). Don't share it: anyone with the code can take this save.`, copy: "Copy code", copied: "Copied", scan: "Or scan the QR code with your new device",
      inS: "Enter the 12-character code from your old device (or paste a long code)", ph: "e.g. BLM4-7KQ2-X9TP", check: "Check code", checking: "Checking…", found: "Save found!", made: d => `Created ${d}`,
      warn: "Progress on this device will be replaced by this save (we keep a backup so you can undo).", take: "Load this save", taking: "Loading save…", done: "Save moved! Reloading…",
      undo: "Undo: restore previous save", undoS: d => `A backup from ${d} is available`, undoAsk: "Switch back to the backed-up save? Your current save will be replaced.", undone: "Previous save restored! Reloading…",
      empty: "There's no progress on this device yet. Play a game first, then come back!", close: "Close", long: "Long code (works offline)", longS: "Copy all of this text and paste it into Receive save on the new device",
      longBtn: "Use a long code instead (offline)", offline: "This page uses a long code because the server isn't reachable",
      acct: "Signed in with Google? Your progress already syncs across devices automatically.",
      sum: { g: "Games with progress", dl: "Dailies played", w: "Words learned", name: "Name" },
      e: { net: "Couldn't connect. Please try again.", rate: "Too many tries. Wait a moment and try again.", not_found: "Code not found, already used or expired", bad_code: "Codes have 12 characters (A–Z, 2–9)", too_big: "Save is too big for a short code. Try a long code.", empty: "There's no save to move yet", bad_long: "That long code is invalid or incomplete. Copy it again in full.", busy: "Server busy. Try again." } },
  };
  const L = k => T[lang()][k] ?? T.th[k];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtD = ms => new Date(ms).toLocaleString(lang() === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const nice = c => c.length === 12 ? c.slice(0, 4) + "-" + c.slice(4, 8) + "-" + c.slice(8) : c;
  const norm = s => [...String(s || "").toUpperCase()].filter(c => ALPH.includes(c)).join("");

  function collect() { const d = {}; for (const k of KEYS) { const v = raw(k); if (v != null && v !== "" && v !== "null" && v !== "{}") d[k] = v; } return d; }
  function summary(d) {
    const p = (k, def) => { try { return d[k] ? JSON.parse(d[k]) : def; } catch (e) { return def; } };
    const gl = p("glProg", {}) || {}, df = p("dfProg", {}) || {}, jpP = p("jpProg", {}) || {}, jm = p("jpMem", {}) || {}, nj = p("njProg", {}) || {}, hm = p("hskMem", {}) || {}, em = p("enMem", {}) || {}, sb = p("esq2best", {}) || {};
    let jw = 0; for (const k in jm) { const m = jm[k]; if (Array.isArray(m) && m[7] === 1 && m[1] >= 2 && m[1] > m[2]) jw++; }
    let hw = 0; for (const k in hm) { const m = hm[k]; if (Array.isArray(m) && m[7] === 1 && m[1] >= 2 && m[1] > m[2]) hw++; }
    let ew = 0; for (const k in em) { const m = em[k]; if (+k < 100000 && Array.isArray(m) && m[7] === 1 && m[1] >= 2 && m[1] > m[2]) ew++; }
    const song = Object.values(sb).map(Number).filter(isFinite).reduce((a, b) => Math.max(a, b), 0);
    const name = String(p("esqName", "") || "").slice(0, 20);
    // สรุปกลาง ไม่ผูกกับเกมใดเกมหนึ่ง: เกมที่มีความคืบหน้า · วันชาเลนจ์ประจำวันรวมทุกเกม · คำศัพท์ที่จำได้
    let g = 0, dl = 0, w = jw + hw + ew;
    for (const k of ["glProg", "dfProg", "jpProg", "njProg", "hskProg", "enProg", "arProg", "yueProg", "tqProg", "tkProg", "tyProg"]) { const P = p(k, null); if (!P || typeof P !== "object") continue; g++; dl += new Set(Object.keys(P.daily || {}).map(x => x.slice(0, 10))).size; }
    for (const k of ["arMem", "yueMem", "tqMem"]) { const M = p(k, {}) || {}; for (const x in M) { const m = M[x]; if (Array.isArray(m) && m[7] === 1 && m[1] >= 2 && m[1] > m[2]) w++; } }
    if (song || d.esqDaily) g++; dl += Object.keys(p("esqDaily", {}) || {}).length;
    return { g, dl, w, gl: +gl.life || 0, coll: Object.keys(gl.coll || {}).length, dex: Object.keys(df.dex || {}).length, jp: jw, jpp: +jpP.pts || 0, nj: +nj.pts || 0, hsk: hw, en: ew, song, name, at: Date.now() };
  }
  const hasAny = s => s && (s.g || s.dl || s.w || s.gl || s.coll || s.dex || s.jp || s.jpp || s.nj || s.hsk || s.en || s.song);
  // เซฟจากรุ่นเก่า (ไม่มี g/dl/w): ใช้จำนวนคำศัพท์รวมที่มีอยู่แทน และไม่แสดงตัวเลขที่ไม่รู้
  const sumHTML = s => `<div class="bbs-sum">${[["🎮", "g", s.g != null ? s.g : "–"], ["📅", "dl", s.dl != null ? s.dl : "–"], ["📚", "w", (s.w != null ? s.w : (s.jp || 0) + (s.hsk || 0) + (s.en || 0)).toLocaleString("en-US")]].map(([i, k, v]) => `<span><b>${i} ${esc(v)}</b><small>${esc(L("sum")[k])}</small></span>`).join("")}</div>${s.name ? `<p class="bbs-mut">${esc(L("sum").name)}: <b>${esc(s.name)}</b></p>` : ""}`;

  // ---- รหัสยาว (ออฟไลน์): BB1. + base64url(deflate(JSON)) ----
  const b64u = u8 => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const unb64u = s => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/")); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function pipe(u8, Stream, fmt) { const s = new Blob([u8]).stream().pipeThrough(new Stream(fmt)); return new Uint8Array(await new Response(s).arrayBuffer()); }
  async function longCode(obj) { const u = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream === "function") { try { return "BB1." + b64u(await pipe(u, CompressionStream, "deflate-raw")); } catch (e) { } } return "BB0." + b64u(u); }
  async function readLong(s) { s = String(s || "").replace(/\s+/g, ""); const m = /^BB([01])\.([A-Za-z0-9_-]+)$/.exec(s); if (!m) throw { code: "bad_long" };
    try { let u = unb64u(m[2]); if (m[1] === "1") u = await pipe(u, DecompressionStream, "deflate-raw"); const o = JSON.parse(new TextDecoder().decode(u)); if (!o || typeof o.data !== "object") throw 0; return o; } catch (e) { throw { code: "bad_long" }; } }

  async function api(path, body) { let r; try { r = await fetch(path, { method: "POST", cache: "no-store", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); } catch (e) { throw { code: "net" }; }
    let j = null; try { j = await r.json(); } catch (e) { } if (!r.ok || !j) throw { code: (j && j.error) || "net", status: r.status }; return j; }

  // ---- ย้ายโดเมน: มาจาก beepbloom.pages.dev พร้อม #bbmove=รหัส (&h=แฮชเดิม) → รับเซฟทุกคีย์ที่เครื่องนี้ยังไม่มี (ไม่ทับของเดิม) แล้วโหลดใหม่ ----
  const mv = /^#bbmove=([A-Z0-9]{12})(?:&h=(.*))?$/.exec(location.hash);
  if (mv && ONLINE) {
    let orig = ""; try { orig = mv[2] ? "#" + decodeURIComponent(mv[2]) : ""; } catch (e) { }
    history.replaceState(history.state, "", location.pathname + location.search + orig);
    if (orig) { try { window.dispatchEvent(new HashChangeEvent("hashchange")); } catch (e) { } }
    // ครั้งแรกที่ย้ายมา: เซฟจากโดเมนเก่าชนะ (หน้าเกมอาจเขียนค่าเริ่มต้นไว้ก่อนแล้ว) · สำรองเซฟเดิมของโดเมนนี้ไว้ ย้อนกลับได้ในหน้าย้ายเซฟ
    // ครั้งต่อ ๆ ไป: เติมเฉพาะคีย์ที่ยังไม่มี
    api("/api/save/move-redeem", { code: mv[1] }).then(j => { let n = 0; const d = j.data || {}, first = raw("bbMovedIn") == null;
      if (first) { const b = collect(); if (Object.keys(b).length) put(BKEY, JSON.stringify({ at: Date.now(), data: b })); }
      for (const k in d) if (typeof d[k] === "string" && k !== "bbMoved" && k !== BKEY && (first || raw(k) == null)) { put(k, d[k]); n++; }
      put("bbMovedIn", String(Date.now())); track("domain_move"); if (n) { put("bbSync", null); location.reload(); } }).catch(() => { });
  }

  function apply(data) {
    const backup = collect(); put(BKEY, JSON.stringify({ at: Date.now(), data: backup }));
    for (const k of KEYS) put(k, null);
    for (const k of KEYS) if (typeof data[k] === "string") put(k, data[k]);
    put("bbSync", null);   // ให้บัญชี (ถ้ามี) ซิงก์ใหม่จากเซฟนี้
  }

  // ---- UI ----
  const CSS = `.bbs-ovl{position:fixed;inset:0;z-index:210;display:flex;align-items:flex-end;justify-content:center;background:rgba(4,5,12,.72);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}
@media (min-width:700px){.bbs-ovl{align-items:center}}
.bbs{width:min(100%,460px);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;padding:20px 20px calc(20px + env(safe-area-inset-bottom,0px));border-radius:28px 28px 0 0;background:linear-gradient(180deg,#181B2C,#11131F);border:1px solid #2A2E48;border-bottom:0;color:#F7F7FF;font:15px/1.5 Anuphan,"Sarabun",system-ui,sans-serif;display:flex;flex-direction:column;gap:12px;box-shadow:0 -20px 60px -20px rgba(0,0,0,.95)}
@media (min-width:700px){.bbs{border-radius:28px;border-bottom:1px solid #2A2E48}}
.bbs *{box-sizing:border-box}.bbs h2{margin:0;font:600 21px/1.25 Mitr,Fredoka,system-ui,sans-serif}.bbs p{margin:0}
.bbs-top{display:flex;align-items:flex-start;gap:10px}.bbs-top>div{flex:1;min-width:0}
.bbs-x{all:unset;cursor:pointer;width:44px;height:44px;flex:none;border-radius:14px;display:grid;place-items:center;background:#1F2338;color:#F7F7FF;font-size:18px}
.bbs-mut{color:#B4B6D6;font-size:13.5px}
.bbs-seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:999px;background:rgba(0,0,0,.3)}
.bbs-seg button{all:unset;cursor:pointer;min-height:44px;border-radius:999px;text-align:center;font:600 14.5px Mitr,Fredoka,system-ui,sans-serif;color:#B4B6D6}
.bbs-seg button[aria-selected="true"]{background:#F7F7FF;color:#1a1640}
.bbs-btn{all:unset;box-sizing:border-box;cursor:pointer;min-height:50px;padding:0 18px;border-radius:999px;display:flex;align-items:center;justify-content:center;gap:8px;text-align:center;font:600 16px Mitr,Fredoka,system-ui,sans-serif;color:#120f2b;background:linear-gradient(120deg,#D4FF2E,#B9A6FF 50%,#FF8FB8)}
.bbs-btn.ghost{background:#1F2338;color:#F7F7FF;border:1px solid #353A5C}.bbs-btn:disabled{opacity:.55;cursor:default}
.bbs-btn.sm{min-height:44px;font-size:14px}
.bbs button:focus-visible,.bbs input:focus-visible,.bbs textarea:focus-visible{outline:2px solid #D4FF2E;outline-offset:2px}
.bbs-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:6px}
.bbs-sum span{display:flex;flex-direction:column;align-items:center;padding:8px 4px;border-radius:14px;background:#11131F;border:1px solid #2A2E48;text-align:center}
.bbs-sum b{font:700 15px Fredoka,Mitr,system-ui,sans-serif;color:#ffd23f}.bbs-sum small{font-size:11.5px;color:#B4B6D6;line-height:1.25}
.bbs-code{font:700 clamp(24px,8vw,32px)/1.2 "Fredoka",ui-monospace,monospace;letter-spacing:.08em;text-align:center;padding:14px;border-radius:18px;background:#0B0D1A;border:1.5px dashed #B9A6FF;color:#fff;user-select:all;word-break:break-all}
.bbs-qr{display:flex;justify-content:center}.bbs-qr svg{width:168px;height:168px;background:#fff;padding:8px;border-radius:14px}
.bbs input,.bbs textarea{width:100%;min-height:52px;padding:12px 14px;border-radius:14px;background:#0B0D1A;border:1.5px solid #353A5C;color:#fff;font:600 18px "Fredoka",ui-monospace,monospace;letter-spacing:.06em}
.bbs textarea{min-height:110px;font:12px/1.4 ui-monospace,monospace;letter-spacing:0;resize:vertical;word-break:break-all}
.bbs-msg{min-height:20px;font-size:13.5px;color:#ff8ca8}.bbs-ok{color:#3ee0a1}
.bbs-warn{padding:10px 12px;border-radius:14px;background:rgba(255,210,63,.1);border:1px solid rgba(255,210,63,.4);color:#ffe39a;font-size:13.5px}
.bbs-link{all:unset;cursor:pointer;color:#D4FF2E;font-size:13.5px;text-decoration:underline;align-self:flex-start;min-height:32px}`;
  let st = null;
  function open(opt = {}) {
    if (st) close();
    if (!document.getElementById("bbs-css")) { const s = document.createElement("style"); s.id = "bbs-css"; s.textContent = CSS; document.head.appendChild(s); }
    const o = document.createElement("div"); o.className = "bbs-ovl"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-labelledby", "bbs-h");
    o.innerHTML = `<div class="bbs"><div class="bbs-top"><div><h2 id="bbs-h">💾 ${esc(L("h"))}</h2><p class="bbs-mut">${esc(L("s"))}</p></div><button type="button" class="bbs-x" id="bbs-x" aria-label="${esc(L("close"))}">✕</button></div>
      <div class="bbs-seg" role="tablist"><button type="button" role="tab" id="bbs-t-out" aria-selected="true">📤 ${esc(L("out"))}</button><button type="button" role="tab" id="bbs-t-in" aria-selected="false">📥 ${esc(L("inn"))}</button></div>
      <div id="bbs-body" role="tabpanel"></div></div>`;
    document.body.appendChild(o); document.documentElement.style.overflow = "hidden";
    const prev = document.activeElement;
    st = { o, prev, tab: opt.tab || "out" };
    o.addEventListener("click", e => { if (e.target === o) close(); });
    o.querySelector("#bbs-x").onclick = close;
    o.querySelector("#bbs-t-out").onclick = () => tab("out"); o.querySelector("#bbs-t-in").onclick = () => tab("in");
    st.key = e => { if (e.key === "Escape") close(); if (e.key === "Tab") { const f = [...o.querySelectorAll("button:not([disabled]),input,textarea,a[href]")].filter(x => x.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } };
    document.addEventListener("keydown", st.key);
    tab(st.tab, opt.code);
    setTimeout(() => { const f = o.querySelector(opt.code ? "#bbs-take,#bbs-check" : "#bbs-x"); f && f.focus({ preventScroll: true }); }, 30);
  }
  function close() { if (!st) return; document.removeEventListener("keydown", st.key); st.o.remove(); document.documentElement.style.overflow = ""; try { st.prev && st.prev.focus({ preventScroll: true }); } catch (e) { } st = null; }
  const $ = id => st && st.o.querySelector("#" + id);
  const err = e => (L("e")[e && e.code]) || L("e").net;
  function tab(t, code) {
    st.tab = t; $("bbs-t-out").setAttribute("aria-selected", String(t === "out")); $("bbs-t-in").setAttribute("aria-selected", String(t === "in"));
    const b = $("bbs-body");
    if (t === "out") {
      const d = collect(), s = summary(d);
      if (!hasAny(s)) { b.innerHTML = `<p class="bbs-warn">${esc(L("empty"))}</p>`; return; }
      b.innerHTML = `<div style="display:flex;flex-direction:column;gap:12px"><p class="bbs-mut">${esc(L("outS"))}</p><p><b>${esc(L("mine"))}</b></p>${sumHTML(s)}
        <button type="button" class="bbs-btn" id="bbs-make">🔑 ${esc(ONLINE ? L("make") : L("longBtn"))}</button>${ONLINE ? `<button type="button" class="bbs-link" id="bbs-long">${esc(L("longBtn"))}</button>` : `<p class="bbs-mut">${esc(L("offline"))}</p>`}
        <div class="bbs-msg" id="bbs-msg" role="alert"></div><div id="bbs-res" aria-live="polite"></div><p class="bbs-mut">${esc(L("acct"))}</p></div>`;
      const mk = $("bbs-make"), lg = $("bbs-long");
      const doLong = async () => { const c = await longCode({ v: 1, sum: s, data: d });
        $("bbs-res").innerHTML = `<p><b>${esc(L("long"))}</b></p><p class="bbs-mut">${esc(L("longS"))}</p><textarea id="bbs-lt" readonly aria-label="${esc(L("long"))}">${esc(c)}</textarea><button type="button" class="bbs-btn ghost sm" id="bbs-lc">📋 ${esc(L("copy"))}</button>`;
        $("bbs-lc").onclick = () => copy(c); };
      mk.onclick = async () => {
        if (!ONLINE) { await doLong(); return; }
        mk.disabled = true; mk.textContent = L("making"); $("bbs-msg").textContent = "";
        try { const j = await api("/api/save/create", { data: d, sum: s }); track("save_code_created");
          const link = location.origin + "/profile#save=" + j.code; let qr = ""; try { qr = typeof qrSVG === "function" ? qrSVG(link) : ""; } catch (e) { }
          $("bbs-res").innerHTML = `<p><b>${esc(L("code"))}</b></p><div class="bbs-code" id="bbs-code">${esc(nice(j.code))}</div><button type="button" class="bbs-btn ghost sm" id="bbs-cp">📋 ${esc(L("copy"))}</button>
            <p class="bbs-mut">${esc(L("once")(fmtD(j.expires)))}</p>${qr ? `<p class="bbs-mut">${esc(L("scan"))}</p><div class="bbs-qr">${qr}</div>` : ""}`;
          $("bbs-cp").onclick = () => copy(nice(j.code)); mk.hidden = true; if (lg) lg.hidden = true;
        } catch (e) { $("bbs-msg").textContent = err(e); mk.disabled = false; mk.textContent = "🔑 " + L("make"); if (e.code === "too_big") doLong(); }
      };
      if (lg) lg.onclick = doLong;
    } else {
      const bk = js(BKEY, null);
      b.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px"><label class="bbs-mut" for="bbs-in">${esc(L("inS"))}</label>
        <input id="bbs-in" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="${esc(L("ph"))}">
        <button type="button" class="bbs-btn" id="bbs-check">${esc(L("check"))}</button><div class="bbs-msg" id="bbs-msg" role="alert"></div><div id="bbs-res" aria-live="polite"></div>
        ${bk && bk.data && Date.now() - bk.at < 30 * 864e5 ? `<p class="bbs-mut">${esc(L("undoS")(fmtD(bk.at)))}</p><button type="button" class="bbs-link" id="bbs-undo">↩️ ${esc(L("undo"))}</button>` : ""}</div>`;
      const inp = $("bbs-in");
      inp.addEventListener("input", () => { const v = inp.value; if (/^\s*BB[01]\./.test(v) || v.length > 40) return; const c = norm(v).slice(0, 12); inp.value = c.length > 8 ? nice(c.padEnd(12, " ")).trim() : c.length > 4 ? c.slice(0, 4) + "-" + c.slice(4) : c; $("bbs-msg").textContent = ""; });
      inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); check(); } });
      $("bbs-check").onclick = check;
      const u = $("bbs-undo"); if (u) u.onclick = () => { if (!confirm(L("undoAsk"))) return; const bk2 = js(BKEY, null); if (!bk2) return; for (const k of KEYS) put(k, null); for (const k of KEYS) if (typeof bk2.data[k] === "string") put(k, bk2.data[k]); put(BKEY, null); put("bbSync", null); done(L("undone")); };
      if (code) { inp.value = nice(norm(code).slice(0, 12)); check(); }
    }
  }
  async function check() {
    const inp = $("bbs-in"), btn = $("bbs-check"), v = inp.value.trim(), msg = $("bbs-msg"); msg.textContent = ""; $("bbs-res").innerHTML = "";
    let take;
    if (/^BB[01]\./.test(v.replace(/\s+/g, "")) || v.length > 40) {
      try { const o = await readLong(v); show(o.sum || summary(o.data), null, () => Promise.resolve(o.data)); } catch (e) { msg.textContent = err(e); }
      return;
    }
    const c = norm(v); if (c.length !== 12) { msg.textContent = L("e").bad_code; return; }
    if (!ONLINE) { msg.textContent = L("offline"); return; }
    btn.disabled = true; btn.textContent = L("checking");
    try { const j = await api("/api/save/peek", { code: c }); show(j.sum || {}, j.created, async () => (await api("/api/save/redeem", { code: c })).data); }
    catch (e) { msg.textContent = err(e); }
    finally { if (st) { btn.disabled = false; btn.textContent = L("check"); } }
    void take;
  }
  function show(s, created, getData) {
    const s2 = { gl: +s.gl || 0, coll: +s.coll || 0, dex: +s.dex || 0, jp: +s.jp || 0, jpp: +s.jpp || 0, nj: +s.nj || 0, hsk: +s.hsk || 0, en: +s.en || 0, song: +s.song || 0, name: String(s.name || "").slice(0, 20) };
    $("bbs-res").innerHTML = `<p class="bbs-ok"><b>✓ ${esc(L("found"))}</b>${created ? ` <span class="bbs-mut">· ${esc(L("made")(fmtD(created)))}</span>` : ""}</p>${sumHTML(s2)}<p class="bbs-warn">${esc(L("warn"))}</p><button type="button" class="bbs-btn" id="bbs-take">📥 ${esc(L("take"))}</button>`;
    const t = $("bbs-take"); t.focus({ preventScroll: true });
    t.onclick = async () => { t.disabled = true; t.textContent = L("taking");
      try { const data = await getData(); if (!data || typeof data !== "object") throw { code: "bad_long" }; apply(data); track("save_code_redeemed"); done(L("done")); }
      catch (e) { if (st) { $("bbs-msg").textContent = err(e); t.disabled = false; t.textContent = "📥 " + L("take"); } } };
  }
  function done(text) { if (st) $("bbs-body").innerHTML = `<p class="bbs-ok" role="status"><b>✓ ${esc(text)}</b></p>`; setTimeout(() => { const u = location.href.replace(/#save(=[A-Z0-9-]*)?$/i, ""); if (u === location.href) location.reload(); else location.replace(u); }, 900); }
  async function copy(t) { let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const ta = $("bbs-lt"); if (ta) { ta.select(); try { ok = document.execCommand("copy"); } catch (x) { } } }
    const m = $("bbs-msg"); if (m) { m.className = ok ? "bbs-msg bbs-ok" : "bbs-msg"; m.textContent = ok ? "✓ " + L("copied") : ""; } }
  function track(name) { try { window.dispatchEvent(new CustomEvent("beepbloom:analytics", { detail: { game: "site", name, t: Date.now() } })); } catch (e) { } }
  __QR__
  window.BBSave = { open, close };
  // ลิงก์ /#save หรือ /#save=รหัส (จาก QR) → เปิดหน้าต่างทันที
  const fromHash = () => { const m = /^#save(?:=([A-Za-z0-9-]{4,20}))?$/.exec(location.hash); if (m) open(m[1] ? { tab: "in", code: m[1] } : {}); };
  addEventListener("hashchange", fromHash);
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("[data-bbsave],[data-bbsave-in]"); if (a) { e.preventDefault(); open(a.hasAttribute("data-bbsave-in") ? { tab: "in" } : {}); } });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fromHash); else fromHash();
})();
