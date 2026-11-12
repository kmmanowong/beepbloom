(() => {
"use strict";
// Beepbloom Admin · ไม่มีการเก็บรหัสผ่านฝั่งเบราว์เซอร์ (ใช้ cookie HttpOnly จากเซิร์ฟเวอร์อย่างเดียว)
const REMOTE = __ADM_REMOTE__ && /^https?:$/.test(location.protocol);
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = n => Number(n || 0).toLocaleString("en-US");
const TZ = { timeZone: "Asia/Bangkok" };
const fmtT = ms => ms ? new Date(ms).toLocaleString("th-TH", { ...TZ, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "–";
const fmtD = d => { const [, m, dd] = String(d).split("-"); return `${+dd}/${+m}`; };
const todayKey = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
const PAL = ["#86e3ff", "#b47cff", "#ff86cf", "#ffd23f", "#3ee0a1", "#ff9f5a", "#7aa2ff", "#e07bff", "#5fe0d0", "#ff6b8b", "#c9e86a", "#a8a0ff", "#ffc2e2", "#8fd0ff"];
const GNAME = { song: "ทายเพลงจากอีโมจิ", gl: "Grand Line", df: "Devil Fruit", nj: "Ninja", jp: "JLPT", hsk: "HSK", en: "English", ar: "Arabic", yue: "Cantonese", tq: "Thai", tk: "คนไทยแท้", ty: "Typing", typ: "Typing (ข้อความ)" };
const KIND = { solo: "ทายเพลง · เดี่ยว", room: "ทายเพลง · ห้อง", daily: "ทายเพลง · Daily", gl: "Grand Line", df: "Devil Fruit", jp: "JLPT", nj: "Ninja", hsk: "HSK", en: "English", ar: "Arabic", yue: "Cantonese", tq: "Thai", tk: "คนไทยแท้", ty: "Typing" };
const ERR = { bad_login: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง", rate: "ลองผิดหลายครั้งเกินไป รอ 15 นาทีแล้วลองใหม่", auth: "หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบใหม่", net: "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้", origin: "คำขอถูกปฏิเสธ (origin)", not_found: "ไม่พบข้อมูล (อาจถูกลบไปแล้ว)", bad_announce: "ข้อมูลประกาศไม่ถูกต้อง (ตรวจลิงก์: ต้องขึ้นต้นด้วย / หรือ https://)", server: "เซิร์ฟเวอร์ผิดพลาด" };
const em = e => ERR[e && e.code] || ("ผิดพลาด: " + ((e && e.code) || "unknown"));

async function api(path, body) {
  if (!REMOTE) throw { code: "net" };
  let r;
  try { r = await fetch(path, body === undefined ? { cache: "no-store", credentials: "same-origin" } : { method: "POST", cache: "no-store", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); }
  catch (e) { throw { code: "net" }; }
  let j = null; try { j = await r.json(); } catch (e) { }
  if (r.status === 401 && path !== "/api/admin/login") { showLogin(path === "/api/admin/me" ? "" : ERR.auth); throw { code: "auth" }; }
  if (!r.ok || !j) throw { code: (j && j.error) || "net", status: r.status };
  return j;
}
const msg = (id, text, ok) => { const m = $(id); if (!m) return; m.textContent = text || ""; m.className = "msg" + (ok ? " ok" : ""); };

// ---------- login ----------
function showLogin(text) {
  $("app").hidden = true; $("logout").hidden = true; $("who").hidden = true; $("login").hidden = false;
  $("l-pw").value = ""; msg("l-msg", text || "");
  setTimeout(() => ($("l-user").value ? $("l-pw") : $("l-user")).focus(), 30);
}
$("login").addEventListener("submit", async e => {
  e.preventDefault();
  const user = $("l-user").value.trim(), pw = $("l-pw").value, b = $("l-go");
  if (!user || !pw) { msg("l-msg", "กรอกชื่อผู้ใช้และรหัสผ่าน"); return; }
  b.disabled = true; b.textContent = "กำลังตรวจสอบ…"; msg("l-msg", "");
  try { await api("/api/admin/login", { user, password: pw }); $("l-pw").value = ""; await showApp(); }
  catch (x) { $("l-pw").value = ""; msg("l-msg", em(x)); $("l-pw").focus(); }
  finally { b.disabled = false; b.textContent = "เข้าสู่ระบบ"; }
});
$("logout").addEventListener("click", async () => { try { await api("/api/admin/logout", {}); } catch (e) { } showLogin("ออกจากระบบแล้ว"); });

// ---------- tabs ----------
const TABS = ["dash", "set", "users", "tools", "log"], loaded = {};
function go(t) {
  for (const k of TABS) { $("tab-" + k).setAttribute("aria-selected", String(k === t)); $("p-" + k).hidden = k !== t; }
  try { sessionStorage.setItem("bbAdmTab", t); } catch (e) { }
  if (!loaded[t]) { loaded[t] = 1; ({ dash: loadDash, set: loadSettings, users: searchUsers, tools: () => { initTools(); loadRooms(); }, log: loadLog })[t](); }
}
for (const k of TABS) $("tab-" + k).addEventListener("click", () => go(k));
$("main").addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) go(b.dataset.go); });
document.querySelector(".tabs").addEventListener("keydown", e => {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const i = TABS.findIndex(k => $("tab-" + k).getAttribute("aria-selected") === "true"), n = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
  go(n); $("tab-" + n).focus();
});
async function showApp() {
  $("login").hidden = true; $("app").hidden = false; $("logout").hidden = !REMOTE; $("who").hidden = false;
  $("who").textContent = REMOTE ? "Beepbloomadmin" : "พรีวิว";
  let t = "dash"; try { const s = sessionStorage.getItem("bbAdmTab"); if (TABS.includes(s)) t = s; } catch (e) { }
  for (const k of TABS) delete loaded[k];
  go(t);
}

// ---------- charts (inline SVG) ----------
const sumA = a => (a || []).reduce((x, y) => x + (y || 0), 0), addA = (a, b) => a.map((x, i) => x + ((b && b[i]) || 0)), Z7 = () => Array(7).fill(0);
function hbars(el, items, color) {
  items = items.filter(x => x.value > 0);
  if (!items.length) { el.innerHTML = `<p class="empty">ยังไม่มีข้อมูล</p>`; return; }
  const W = 600, LW = 190, RH = 26, H = items.length * RH + 6, max = Math.max(...items.map(x => x.value)), tot = sumA(items.map(x => x.value));
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(items.map(x => x.label + " " + x.value).join(", "))}">` + items.map((x, i) => {
    const w = Math.max(2, (W - LW - 90) * x.value / max), y = i * RH + 4;
    return `<g><title>${esc(x.label)}: ${nf(x.value)} (${Math.round(100 * x.value / tot)}%)</title><text class="lbl" x="${LW - 8}" y="${y + 15}" text-anchor="end">${esc(x.label.length > 26 ? x.label.slice(0, 25) + "…" : x.label)}</text><rect x="${LW}" y="${y + 3}" width="${w}" height="16" rx="5" fill="${x.color || color || PAL[i % PAL.length]}"/><text class="val" x="${LW + w + 6}" y="${y + 15}">${nf(x.value)} <tspan class="lbl">${Math.round(100 * x.value / tot)}%</tspan></text></g>`;
  }).join("") + `</svg>`;
}
// 6 ซีรีส์แรก (ตามยอดรวม) + "อื่น ๆ" · สีตามลำดับ
function topN(series, n = 6) {
  series = series.filter(s => s.vals.some(v => v > 0)).sort((a, b) => sumA(b.vals) - sumA(a.vals));
  if (series.length > n + 1) series = [...series.slice(0, n), { name: `อื่น ๆ (${series.length - n})`, vals: series.slice(n).reduce((t, s) => addA(t, s.vals), Z7()), color: "#6a6290" }];
  return series.map((s, i) => ({ ...s, color: s.color || PAL[i % PAL.length] }));
}
function cols(el, days, series, empty) {
  series = series.filter(s => s.vals.some(v => v > 0));
  if (!series.length) { el.innerHTML = `<p class="empty">${esc(empty || "ยังไม่มีข้อมูลใน 7 วันล่าสุด")}</p>`; return; }
  const W = 600, H = 230, B = 26, T = 22, cw = W / days.length, tot = days.map((_, i) => series.reduce((a, s) => a + (s.vals[i] || 0), 0)), max = Math.max(1, ...tot);
  let g = "";
  for (const f of [0.5]) { const y = H - B - (H - B - T) * f; g += `<line class="gl" x1="0" x2="${W}" y1="${y}" y2="${y}"/><text class="lbl" x="2" y="${y - 3}">${nf(Math.round(max * f))}</text>`; }
  g += `<line class="ax" x1="0" x2="${W}" y1="${H - B}" y2="${H - B}"/>`;
  days.forEach((d, i) => {
    let y = H - B; const x = i * cw + cw * 0.2, w = cw * 0.6, today = i === days.length - 1;
    const tip = `${fmtD(d)}${today ? " (วันนี้)" : ""}: ${nf(tot[i])}` + (series.length > 1 ? "\n" + series.filter(s => s.vals[i]).map(s => `${s.name} ${nf(s.vals[i])}`).join("\n") : "");
    g += `<g><title>${esc(tip)}</title><rect x="${i * cw}" y="0" width="${cw}" height="${H - B}" fill="transparent"/>`;
    for (const s of series) { const v = s.vals[i] || 0; if (!v) continue; const h = (H - B - T) * v / max; y -= h; g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${s.color}"${today ? ' opacity=".75"' : ""}/>`; }
    g += `<text class="val" x="${x + w / 2}" y="${y - 6}" text-anchor="middle">${tot[i] ? nf(tot[i]) : ""}</text><text class="lbl" x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${today ? "วันนี้" : fmtD(d)}</text></g>`;
  });
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(days.map((d, i) => fmtD(d) + " " + tot[i]).join(", "))}">${g}</svg>` + (series.length > 1 ? `<div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)} ${nf(sumA(s.vals))}</span>`).join("")}</div>` : "");
}
function spark(vals, color) {
  const W = 120, H = 28, max = Math.max(1, ...vals), pt = vals.map((v, i) => [i * W / (vals.length - 1), H - 3 - (H - 6) * v / max]);
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pt.map(p => p.join(",")).join(" ")}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><circle cx="${pt[pt.length - 1][0]}" cy="${pt[pt.length - 1][1]}" r="2.6" fill="${color}"/></svg>`;
}

// ---------- dashboard ----------
let STATS = null, OV = "plays", autoT = 0, dashBusy = false;
// ชื่อเกมปาร์ตี้ (คีย์ใน ev_daily: room:<k> play:<k> join:<k> · pr_<เกม>)
const PRN = { fi: "ตกปลาเสี่ยงดวง", fr: "ใครแอบกินขนมในตู้เย็น", tw: "ตึกสูงแข่งกัน", kg: "ร้านข้าวแกงเปิดใหม่", bn: "บิงโกปาร์ตี้", pd: "ป๊อกเด้ง", ps: "ผสมสิบ", sv: "สลาฟ", ke: "ไพ่แคง", pk: "โป๊กเกอร์", cc: "ไพ่สีป่วน", ck: "ชิงตำแหน่ง", fp: "ประทัดป่วน" };
const PNAME = k => k === "dd" ? "DESK DUEL" : k === "wl" ? "WHO LIED?" : k === "ww" ? "ใครคือหมาป่า" : /^pr_/.test(k) ? PRN[k.slice(3)] || k : GNAME[k] || k;
// ซีรีส์ 7 วันที่คำนวณจากข้อมูลแดชบอร์ด (ใช้ทั้งการ์ดและกราฟภาพรวม)
function series7(s) {
  const ev = s.events || {}, pick = re => Object.keys(ev).filter(k => re.test(k)).reduce((t, k) => addA(t, ev[k]), Z7());
  return {
    views: { name: "เข้าชมหน้าเว็บ", e: "👀", vals: pick(/^pv:\//), color: "#86e3ff", note: "ทุกหน้า รวมรีเฟรช ไม่นับบอต" },
    plays: { name: "เริ่มเล่นเกม", e: "🎮", vals: pick(/^(p:|pc:|play:)/), color: "#b47cff", note: "ทุกเกม ทุกคน (ไม่ต้องล็อกอิน)" },
    daily: { name: "ผู้เล่นชาเลนจ์รายวัน", e: "🏆", vals: s.daily.reduce((t, g) => addA(t, g.days), Z7()), color: "#ffd23f", note: "รวมทุกเกม รวมคนไม่ล็อกอิน" },
    dau: { name: "ผู้ใช้ล็อกอินที่เล่น", e: "🙋", vals: s.users.dau || Z7(), color: "#3ee0a1", note: "คนไม่ซ้ำต่อวัน (ประวัติในบัญชี)" },
    signup: { name: "สมัครใหม่", e: "✨", vals: s.users.newDays || Z7(), color: "#ff86cf", note: "บัญชีใหม่ (Google + ชื่อผู้ใช้)" },
    rooms: { name: "สร้างห้อง", e: "🚪", vals: pick(/^room:/), color: "#ff9f5a", note: "ห้องดวลควิซ + เกมปาร์ตี้" },
  };
}
function setDashState(state, text) {
  $("d-err").hidden = state !== "error"; if (state === "error") $("d-err-t").textContent = text;
  $("d-stats").setAttribute("aria-busy", String(state === "loading"));
  if (state === "loading" && !STATS) $("d-stats").innerHTML = Array(8).fill(`<div class="stat sk"><small>กำลังโหลด</small><b>0000</b><i>…</i></div>`).join("");
}
async function loadDash() {
  if (dashBusy) return; dashBusy = true;
  $("d-when").textContent = "กำลังโหลด…"; setDashState("loading"); $("d-reload").disabled = true;
  try {
    const [st, set] = await Promise.all([REMOTE ? api("/api/admin/stats") : DEMO.stats, SET || (REMOTE ? api("/api/admin/settings").catch(() => null) : DEMO.settings)]);
    STATS = st; if (set && !SET) SET = set;
    setDashState("ok"); renderDash();
  } catch (e) { if (e.code !== "auth") { setDashState("error", "โหลดข้อมูลแดชบอร์ดไม่สำเร็จ: " + em(e)); $("d-when").textContent = STATS ? `แสดงข้อมูลเดิม ณ ${fmtT(STATS.now)}` : ""; } }
  finally { dashBusy = false; $("d-reload").disabled = false; }
  try { const l = REMOTE ? await api("/api/admin/log?limit=6") : DEMO.log; $("d-log").innerHTML = logRows(l.list.slice(0, 6)); } catch (e) { }
}
$("d-reload").addEventListener("click", loadDash);
$("d-retry").addEventListener("click", loadDash);
$("d-auto").addEventListener("change", e => { clearInterval(autoT); autoT = e.target.checked ? setInterval(() => { if (!document.hidden && !$("p-dash").hidden) loadDash(); }, 60e3) : 0; try { localStorage.setItem("bbAdmAuto", e.target.checked ? "1" : ""); } catch (x) { } });
try { if (localStorage.getItem("bbAdmAuto")) { $("d-auto").checked = true; $("d-auto").dispatchEvent(new Event("change")); } } catch (e) { }

// ---------- ตาราง 7 วัน: แถวกลุ่มกางได้ · ระบายสีตามค่า · กรองชื่อ ----------
// แถว: { label, vals, extra?, kids?: [แถว], total?: true, warn? }
const EVT = {}, EVOPEN = new Set();
function evTable(id, title, rows, days, note, opt = {}) { EVT[id] = { title, rows, days, note, opt }; drawEv(id); }
function drawEv(id) {
  const box = $(id), T = EVT[id]; if (!box || !T) return;
  const { title, rows, days, note, opt } = T, q = $("d-filter").value.trim().toLowerCase(), all = q === "*";
  const hit = r => !q || all || r.label.toLowerCase().includes(q);
  const vis = rows.filter(r => r.total || r.keep || hit(r) || (r.kids || []).some(hit));
  const flat = rows.flatMap(r => r.total || r.keep ? [] : [r, ...(r.kids || [])]), max = Math.max(1, ...flat.flatMap(r => r.vals));
  const heat = (n, warn) => warn === false ? "" : warn != null ? (n >= warn ? "background:rgba(255,107,138,.28);color:#ffd0dc;font-weight:700" : "") : n ? `background:rgba(180,124,255,${(0.06 + 0.5 * Math.sqrt(n / max)).toFixed(2)})` : "";
  const cell = (n, x, warn) => `<td class="h" style="${heat(n, warn)}">${n ? nf(n) + (x != null ? `<small> / ${nf(x)}</small>` : "") : "·"}</td>`;
  const tr = (r, cls, key, open) => {
    const tot = sumA(r.vals), xt = r.extra ? sumA(r.extra) : null, kids = r.kids && r.kids.length;
    const lab = kids ? `<button type="button" data-ev="${esc(id)}" data-k="${esc(key)}" aria-expanded="${open}"><i aria-hidden="true">▸</i>${esc(r.label)} <small>(${r.kids.length})</small></button>` : esc(r.label);
    return `<tr class="${cls}"${kids ? ` aria-expanded="${open}"` : ""}><th>${lab}</th>${r.vals.map((n, i) => cell(n, r.extra ? r.extra[i] : null, r.total ? false : r.warn)).join("")}<td class="t">${tot ? nf(tot) + (xt != null ? `<small> / ${nf(xt)}</small>` : "") : "·"}</td></tr>`;
  };
  const body = vis.map(r => {
    const key = r.label, open = EVOPEN.has(id + "|" + key) || (!!q && !all && (r.kids || []).some(hit) && !hit(r)) || all;
    return tr(r, r.total ? "tot" : r.kids && r.kids.length ? "grp" : "", key, open) + (open && r.kids ? r.kids.filter(k => !q || all || hit(r) || hit(k)).map(k => tr(k, "sub")).join("") : "");
  }).join("");
  const head = days.map((d, i) => `<th class="num">${i === days.length - 1 ? "วันนี้" : esc(fmtD(d))}</th>`).join("");
  box.innerHTML = `<h2>${esc(title)}</h2>${rows.length ? (vis.length ? `<div class="tbl"><table class="ev"><thead><tr><th>${esc(opt.col || "รายการ")}</th>${head}<th class="num">รวม</th></tr></thead><tbody>${body}</tbody></table></div>` : `<p class="empty">ไม่มีแถวที่ตรงกับ “${esc(q)}”</p>`) : `<p class="empty">ยังไม่มีข้อมูลใน 7 วันล่าสุด</p>`}<p class="secnote">${esc(note)}</p>`;
}
$("p-dash").addEventListener("click", e => { const b = e.target.closest("button[data-ev]"); if (!b) return; const k = b.dataset.ev + "|" + b.dataset.k; if (EVOPEN.has(k)) EVOPEN.delete(k); else EVOPEN.add(k); drawEv(b.dataset.ev); const nb = $(b.dataset.ev).querySelector(`button[data-k="${CSS.escape(b.dataset.k)}"]`); if (nb) nb.focus(); });
{ let ft = 0; $("d-filter").addEventListener("input", () => { clearTimeout(ft); ft = setTimeout(() => Object.keys(EVT).forEach(drawEv), 120); }); }
$("d-expand").addEventListener("click", () => {
  const ks = Object.entries(EVT).flatMap(([id, T]) => T.rows.filter(r => r.kids && r.kids.length).map(r => id + "|" + r.label)), open = ks.some(k => !EVOPEN.has(k));
  ks.forEach(k => open ? EVOPEN.add(k) : EVOPEN.delete(k)); $("d-expand").textContent = open ? "ย่อทั้งหมด" : "กางทั้งหมด"; Object.keys(EVT).forEach(drawEv);
});
// ความปลอดภัย 7 วัน (นับจาก ev_daily) · ช่องที่ถึงเกณฑ์ขึ้นสีแดง
const SEC_ROWS = [["adm_fail", "🔐 ล็อกอินแอดมินผิด", 1], ["login_fail", "👤 ล็อกอินผู้ใช้ผิด", 30], ["rate", "🚦 IP ที่โดนจำกัดความถี่", 50], ["bot", "🤖 บอตที่ Turnstile กันไว้", 20], ["err500", "💥 error 500", 5], ["alert", "📧 อีเมลแจ้งเตือนที่ส่ง", 1]];
function renderSecurity(s) {
  const sec = s.security || {};
  evTable("d-sec", "🛡️ ความปลอดภัย 7 วัน", SEC_ROWS.map(([k, label, warn]) => ({ label, vals: sec[k] || Z7(), warn, keep: true })), s.days, "ช่องสีแดง = ถึงเกณฑ์ที่ควรตรวจสอบ · ล็อกอินแอดมินผิด 5 ครั้งใน 15 นาที หรือโดนล็อก จะส่งอีเมลแจ้งเตือน (ถ้าตั้ง RESEND_API_KEY + ALERT_EMAIL ไว้)", { col: "เหตุการณ์" });
}
// การเข้าเล่น 7 วัน (นับจาก ev_daily: ทุกคน ไม่ต้องล็อกอิน · เริ่มนับ 8 พ.ย. 2569)
const MODE = { path: "บทเรียน", unit: "บทเรียน", lesson: "บทเรียน", journey: "โหมดผจญภัย", weekly: "ชาเลนจ์รายสัปดาห์", daily: "ชาเลนจ์รายวัน", practice: "ฝึก", prac: "ฝึก", rush: "สปีดรัน", speed: "สปีด", room: "ห้องดวล (เข้าเล่น)", review: "ทบทวนข้อผิด", classic: "คลาสสิก", solo: "เดี่ยว", pstart: "ฝึกพิมพ์", rstart: "ห้องแข่งพิมพ์", "-": "ทั่วไป", made: "สร้างห้อง" };
const DDG = { m: "จำโต๊ะให้ได้", c: "จับผิดโต๊ะ", d: "คิดต่างได้แต้ม", u: "เลขน้อยสุดที่ไม่ซ้ำ", v: "เสียงส่วนใหญ่", e: "ใกล้สุดชนะ", t: "นาฬิกาในใจ", b: "ประมูลลับ", f: "ตกปลาเสี่ยงดวง", r: "เป่ายิ้งฉุบ", s: "เป่ายิ้งฉุบเอาตัวรอด" };
// ชื่อหน้าเว็บ (pv:<path>)
const PAGE = { "/": "🏠 หน้าแรก", "/games/emoji-song-quiz": "ทายเพลงจากอีโมจิ", "/games/grand-line": "WHO AM I? Grand Line", "/games/devil-fruit": "DEVIL FRUIT LAB", "/games/jlpt-vocab": "JLPT JAPANESE QUIZ",
  "/games/ninja-quiz": "NINJA QUIZ", "/games/hsk-vocab": "NEW HSK VOCAB QUIZ", "/games/english-quiz": "ENGLISH QUIZ", "/games/arabic-quiz": "ARABIC QUIZ", "/games/cantonese-quiz": "CANTONESE QUIZ",
  "/games/thai-quiz": "THAI QUIZ", "/games/thai-know-it-all": "คนไทยแท้ต้องตอบได้", "/games/typing-sprout": "TYPING SPROUT", "/games/round-paw-party": "ROUND PAW PARTY", "/games/desk-duel": "DESK DUEL",
  "/games/lucky-catch": "ตกปลาเสี่ยงดวง", "/games/fridge-thief": "ใครแอบกินขนมในตู้เย็น", "/games/tower-race": "ตึกสูงแข่งกัน", "/games/curry-shop": "ร้านข้าวแกงเปิดใหม่", "/games/bingo-party": "บิงโกปาร์ตี้", "/games/spin-wheel": "วงล้อสุ่ม", "/games/memory": "จำให้แม่น",
  "/games/who-lied": "WHO LIED?", "/games/werewolf": "ใครคือหมาป่า", "/games/pok-deng": "ป๊อกเด้ง", "/games/pasom-sip": "ผสมสิบ", "/games/slave-cards": "สลาฟ", "/games/kaeng-cards": "ไพ่แคง", "/games/poker": "โป๊กเกอร์",
  "/games/color-chaos": "ไพ่สีป่วน", "/games/court-of-whispers": "ชิงตำแหน่ง", "/games/firecracker-panic": "ประทัดป่วน",
  "/profile": "👤 โปรไฟล์", "/privacy": "นโยบายความเป็นส่วนตัว", "/terms": "ข้อตกลงการใช้งาน" };
const PCMODE = { deck: "ไพ่มือกลม", king: "เกม King", hilo: "สูงหรือต่ำ", bomb: "เลขระเบิด", dice: "ลูกเต๋าวงเหล้า", hot: "ระเบิดเวลาส่งต่อ" };
function renderPlays(s) {
  const ev = s.events || {}, byTot = (a, b) => sumA(b.vals) - sumA(a.vals);
  // เกมควิซ/ฝึก: แถวรวมต่อเกม (กดกางดูแยกโหมด)
  const games = {};
  for (const [k, v] of Object.entries(ev)) {
    let m = /^p:([a-z]+):(.+)$/.exec(k), g, mode;
    if (m) { g = m[1]; mode = m[2]; } else if ((m = /^room:([a-z]+)$/.exec(k)) && !["dd", "wl", "ww"].includes(m[1]) && !/^pr_/.test(m[1])) { g = m[1]; mode = "made"; } else continue;
    const G = games[g] = games[g] || { tot: Z7(), modes: {} }; G.tot = addA(G.tot, v); G.modes[mode] = addA(G.modes[mode] || Z7(), v);
  }
  const rows = Object.entries(games).map(([g, G]) => ({ label: GNAME[g] || g, vals: G.tot, kids: Object.entries(G.modes).map(([md, v]) => ({ label: MODE[md] || md, vals: v })).sort(byTot) })).sort(byTot);
  if (rows.length > 1) rows.unshift({ label: "รวมทุกเกม", vals: rows.reduce((t, r) => addA(t, r.vals), Z7()), total: true });
  evTable("d-plays7", "🎮 เกมควิซ/ฝึกภาษา · การเข้าเล่น 7 วัน", rows, s.days, "นับทุกครั้งที่เริ่มเล่น ทั้งคนล็อกอินและไม่ล็อกอิน · \"สร้างห้อง\" นับเฉพาะห้องที่สร้างสำเร็จ", { col: "เกม" });
  // เกมปาร์ตี้: ต่อเกม (สร้างห้อง เป็นแถวหลัก · กางดู เริ่มเล่น / ผู้เล่นเข้าห้อง / เกมย่อย)
  const v = k => ev[k] || Z7(), has = (...ks) => ks.some(k => ev[k]), prow = [];
  if (has("room:dd", "play:dd", "join:dd") || Object.keys(DDG).some(t => ev["ddg:" + t]))
    prow.push({ label: "🏢 DESK DUEL", vals: v("room:dd"), kids: [{ label: "เริ่มเล่นจริง (เกม)", vals: v("play:dd") }, { label: "ผู้เล่นเข้าห้อง", vals: v("join:dd") },
      ...Object.entries(DDG).filter(([t]) => ev["ddg:" + t]).map(([t, n]) => ({ label: "🎲 " + n + " (รอบ / คน)", vals: ev["ddg:" + t], extra: v("ddpl:" + t) })).sort(byTot)] });
  for (const k of ["wl", "ww"]) if (has("room:" + k, "play:" + k, "join:" + k)) prow.push({ label: "🎉 " + PNAME(k), vals: v("room:" + k), kids: [{ label: "เริ่มเล่นจริง", vals: v("play:" + k) }, { label: "ผู้เล่นเข้าห้อง", vals: v("join:" + k) }] });
  const prk = [...new Set(Object.keys(ev).map(k => (/^(?:room|play|join):pr_([a-z]+)$/.exec(k) || /^prpl:([a-z]+)$/.exec(k) || [])[1]).filter(Boolean))];
  for (const g of prk) prow.push({ label: "🎉 " + (PRN[g] || g), vals: v("room:pr_" + g), kids: [{ label: "เริ่มเล่นจริง (เกม / คน)", vals: v("play:pr_" + g), extra: v("prpl:" + g) }, { label: "ผู้เล่นเข้าห้อง", vals: v("join:pr_" + g) }] });
  const pc = Object.entries(PCMODE).filter(([m]) => ev["pc:" + m]);
  if (pc.length) prow.push({ label: "🃏 ROUND PAW PARTY · เริ่มเล่น", vals: pc.reduce((a, [m]) => addA(a, ev["pc:" + m]), Z7()), kids: pc.map(([m, n]) => ({ label: n, vals: ev["pc:" + m] })).sort(byTot) });
  prow.sort(byTot);
  if (ev["join:pr"]) prow.push({ label: "ผู้เล่นเข้าห้องเกมปาร์ตี้หลายมือถือ (รวมทุกเกม)", vals: ev["join:pr"], total: true });
  evTable("d-party7", "🎉 เกมปาร์ตี้ · สร้างห้อง 7 วัน", prow, s.days, "แถวหลัก = จำนวนห้องที่สร้าง (ROUND PAW PARTY = ครั้งที่กดเริ่ม เล่นในเครื่อง) · กดชื่อเกมดู เริ่มเล่นจริง / ผู้เล่นเข้าห้อง / เกมย่อย · DESK DUEL เกมย่อยนับ รอบ / คน×รอบ", { col: "เกม" });
}
// การเข้าชมแต่ละหน้า 7 วัน (pv:<path>) · pv:app = เปิดจากไอคอนแอปที่ติดตั้ง
function renderViews(s) {
  const ev = s.events || {}, pages = Object.keys(ev).filter(k => k.startsWith("pv:/")).sort((a, b) => sumA(ev[b]) - sumA(ev[a]));
  const rows = pages.map(k => ({ label: PAGE[k.slice(3)] || k.slice(3), vals: ev[k] }));
  if (rows.length) rows.unshift({ label: "รวมทุกหน้า", vals: pages.reduce((t, k) => addA(t, ev[k]), Z7()), total: true });
  if (ev["pv:app"]) rows.push({ label: "📱 เปิดจากแอปที่ติดตั้ง (รวมอยู่ในหน้าด้านบนแล้ว)", vals: ev["pv:app"], keep: true });
  evTable("d-views7", "👀 การเข้าชมแต่ละหน้า 7 วัน", rows, s.days, "นับทุกครั้งที่เปิดหน้า (รวมเปิดซ้ำ/รีเฟรช) ไม่นับบอตและการโหลดล่วงหน้า · เริ่มนับ 9 พ.ย. 2569", { col: "หน้า" });
}
// แถบแจ้งเตือนด้านบน: สิ่งที่ควรรู้ทันที (ปิดปรับปรุง / ความปลอดภัยวันนี้ / ประกาศที่เปิดอยู่)
function renderAlerts(s) {
  const out = [], t = k => ((s.security || {})[k] || [])[6] || 0;
  const A = (cls, icon, text, go, btn) => out.push(`<div class="alert ${cls}"><span aria-hidden="true">${icon}</span><span class="grow">${esc(text)}</span>${go ? `<button class="btn ghost sm" type="button" data-go="${go}">${esc(btn)}</button>` : ""}</div>`);
  if (SET && SET.maintenance && SET.maintenance.on) A("bad", "🛠️", "โหมดปิดปรับปรุงเปิดอยู่: ผู้เล่นเริ่มเกมใหม่/สร้างห้องไม่ได้", "set", "ไปที่ตั้งค่า");
  for (const [k, label, warn] of SEC_ROWS) if (k !== "alert" && t(k) >= warn) A("bad", "🛡️", `${label} วันนี้ ${nf(t(k))} ครั้ง (เกณฑ์ ${warn})`);
  const fl = s.daily.reduce((n, g) => n + g.top.filter(p => p.flag).length, 0);
  if (fl) A("", "🚩", `มีผู้เล่นตอบไวผิดปกติใน Top 10 ชาเลนจ์วันนี้ ${fl} คน`, "tools", "ตรวจ/ลบคะแนน");
  if (SET) {
    const on = [SET.popup && SET.popup.on && "ป๊อปอัป", SET.announce && SET.announce.on && "แถบประกาศ"].filter(Boolean), hid = Object.values(SET.games || {}).filter(x => x === "hidden").length, h = SET.home || {};
    const bits = [on.length ? `เปิดอยู่: ${on.join(", ")}` : "", hid ? `ซ่อนเกม ${hid} เกม` : "", (h.off || []).length ? `ปิดหมวด ${h.off.length} หมวด` : "", h.rand && h.rand !== "off" ? "หน้าแรกสุ่มลำดับ" : ""].filter(Boolean);
    if (bits.length) A("ok", "ℹ️", bits.join(" · "), "set", "ตั้งค่า");
  }
  $("d-alerts").innerHTML = out.join("");
}
function renderDash() {
  const s = STATS, S7 = series7(s), last = (a, i = 6) => a[i] || 0;
  $("d-when").textContent = `ข้อมูล ณ ${fmtT(s.now)} · วันนี้ ${s.day} (เวลาไทย)`;
  const kpi = (k, sub) => { const x = S7[k], t = last(x.vals), y = last(x.vals, 5); return { e: x.e, l: x.name, v: nf(t), d: y || t ? `เมื่อวาน ${nf(y)}` : "", up: t > y && y > 0, sp: spark(x.vals, x.color), sub: sub || x.note }; };
  const roomsNow = s.rooms.active + s.rooms.dd.rooms;
  const cards = [kpi("views"), kpi("plays"), kpi("daily"), kpi("dau"), kpi("signup", `ทั้งหมด ${nf(s.users.total)} คน · 7 วัน +${nf(s.users.new7)}`),
    { e: "👥", l: "ผู้ใช้ที่เข้าใช้", v: s.users.active1 != null ? nf(s.users.active1) : "–", d: s.users.active7 != null ? `7 วัน ${nf(s.users.active7)} คน` : "", sub: `24 ชม. (ล็อกอิน) · Google ${nf(s.users.google)} · ชื่อผู้ใช้ ${nf(s.users.local)}` },
    { e: "🚪", l: "ห้องที่เปิดอยู่ตอนนี้", v: nf(roomsNow), d: `DESK DUEL ${nf(s.rooms.dd.rooms)} ห้อง · ${nf(s.rooms.dd.players)} คน`, sub: Object.entries(s.rooms.byGame).map(([g, n]) => `${PNAME(g)} ${n}`).join(" · ") || "ไม่มีห้องดวลควิซ", sp: spark(S7.rooms.vals, S7.rooms.color) },
    { e: "🛡️", l: "เหตุการณ์ความปลอดภัยวันนี้", v: nf(SEC_ROWS.reduce((a, [k]) => a + (k === "alert" ? 0 : last((s.security || {})[k] || [])), 0)), d: "", sub: "ล็อกอินผิด · จำกัดความถี่ · บอต · error" }];
  $("d-stats").innerHTML = cards.map(c => `<div class="stat"><small>${c.e} ${esc(c.l)}</small><b>${esc(c.v)}</b>${c.d ? `<span class="dl${c.up ? " up" : ""}">${c.up ? "▲ " : ""}${esc(c.d)}</span>` : ""}<i>${esc(c.sub)}</i>${c.sp || ""}</div>`).join("");
  renderAlerts(s);
  $("d-ov-pick").innerHTML = Object.entries(S7).map(([k, x]) => `<button type="button" data-ov="${k}" aria-pressed="${k === OV}">${x.e} ${esc(x.name)}</button>`).join("");
  renderOverview();
  // เกมยอดนิยม 7 วัน: เริ่มเล่นต่อเกม (ควิซ/ฝึก + ปาร์ตี้ + ROUND PAW PARTY)
  const ev = s.events || {}, tg = {};
  for (const [k, v] of Object.entries(ev)) { let m; const g = (m = /^p:([a-z]+):/.exec(k)) ? GNAME[m[1]] || m[1] : (m = /^play:(.+)$/.exec(k)) ? PNAME(m[1]) : /^pc:/.test(k) ? "ROUND PAW PARTY" : null; if (g) tg[g] = (tg[g] || 0) + sumA(v); }
  hbars($("c-top7"), Object.entries(tg).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 12), "#b47cff");
  hbars($("c-today"), s.daily.map((g, i) => ({ label: g.name, value: g.today, color: PAL[i % PAL.length] })).sort((a, b) => b.value - a.value));
  cols($("c-daily"), s.days, topN(s.daily.map(g => ({ name: GNAME[g.id] || g.name, vals: g.days }))));
  cols($("c-plays"), s.days, topN(Object.keys(s.plays.games).map(g => ({ name: GNAME[g] || g, vals: s.plays.games[g] }))), "ยังไม่มีผู้เล่นล็อกอินใน 7 วันล่าสุด");
  hbars($("c-sess"), Object.entries(s.sessions24).map(([k, n]) => ({ label: KIND[k] || k, value: n })).sort((a, b) => b.value - a.value), "#b47cff");
  renderPlays(s); renderViews(s); renderSecurity(s);
  const sel = $("d-top-g"), cur = sel.value;
  sel.innerHTML = s.daily.slice().sort((a, b) => b.today - a.today).map(g => `<option value="${esc(g.id)}">${esc(g.name)} (${nf(g.today)} คน)</option>`).join("");
  sel.value = s.daily.some(g => g.id === cur) ? cur : (s.daily.slice().sort((a, b) => b.today - a.today)[0] || {}).id || "";
  renderTop();
}
function renderOverview() {
  if (!STATS) return; const x = series7(STATS)[OV];
  cols($("c-over"), STATS.days, [{ name: x.name, vals: x.vals, color: x.color }], "ยังไม่มีข้อมูลใน 7 วันล่าสุด");
  $("c-over").insertAdjacentHTML("beforeend", `<p class="secnote">${esc(x.e + " " + x.name + " · " + x.note)} · รวม 7 วัน ${nf(sumA(x.vals))} · เฉลี่ย ${nf(Math.round(sumA(x.vals.slice(0, 6)) / 6))}/วัน (ไม่นับวันนี้)</p>`);
}
$("d-ov-pick").addEventListener("click", e => { const b = e.target.closest("button[data-ov]"); if (!b) return; OV = b.dataset.ov; $("d-ov-pick").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); renderOverview(); });
function renderTop() {
  const g = STATS && STATS.daily.find(x => x.id === $("d-top-g").value);
  $("d-top").innerHTML = g && g.top.length ? g.top.map((p, i) => `<tr><td>${["🥇", "🥈", "🥉"][i] || i + 1}</td><td>${esc(p.name)}</td><td class="num">${nf(p.score)}</td><td>${p.sub == null ? "–" : esc(p.sub)}</td><td>${p.flag ? '<span class="chip warn">🚩 ตอบไวผิดปกติ</span>' : '<span class="chip on">ปกติ</span>'}</td></tr>`).join("") : `<tr><td colspan="5" class="empty">ยังไม่มีผู้เล่นวันนี้</td></tr>`;
}
$("d-top-g").addEventListener("change", renderTop);

// ---------- settings ----------
let SET = null;
async function loadSettings() {
  try { SET = REMOTE ? await api("/api/admin/settings") : DEMO.settings; fillSettings(); } catch (e) { if (e.code !== "auth") msg("a-msg", em(e)); }
}
function fillSettings() {
  const a = SET.announce, m = SET.maintenance;
  $("a-on").checked = !!a.on; $("a-th").value = a.th || ""; $("a-en").value = a.en || ""; $("a-tone").value = a.tone || "info"; $("a-link").value = a.link || "";
  $("m-on").checked = !!m.on; $("m-th").value = m.th || ""; $("m-en").value = m.en || "";
  const p = SET.popup || {};
  $("p-on").checked = !!p.on; $("p-freq").value = p.freq || "daily"; $("p-where").value = p.where || "all"; $("p-from").value = p.from || ""; $("p-to").value = p.to || "";
  for (const k of POPK) $("p-" + k).value = p[k] || "";
  popPv(); POP_IMG.forEach(upThumb);
  fillGames();
  annPv();
}
// ---------- เกมบนหน้าแรก: แสดง/ซ่อน · เลขลำดับ (↑ ↓ สลับในหมวด) · สุ่ม · เปิด/ปิดหมวด ----------
let GORD = {}, GVIS = {}, GHOME = { rand: "off", randCats: new Set(), off: new Set() };
const GCATS = () => SET.cats_list || [];
const defOrd = () => Object.fromEntries(SET.games_list.map((g, i) => [g.id, (i + 1) * 10]));
const gIn = c => SET.games_list.filter(g => g.cat === c).sort((a, b) => GORD[a.id] - GORD[b.id] || SET.games_list.indexOf(a) - SET.games_list.indexOf(b));
const gRand = c => GHOME.rand === "all" || (GHOME.rand === "cats" && GHOME.randCats.has(c));
function fillGames() {
  const h = SET.home || {}, o = h.order || {}, d = defOrd();
  GORD = {}; GVIS = {};
  for (const g of SET.games_list) { GORD[g.id] = Number.isInteger(o[g.id]) ? o[g.id] : d[g.id]; GVIS[g.id] = SET.games[g.id] !== "hidden"; }
  GHOME = { rand: h.rand || "off", randCats: new Set(h.randCats || []), off: new Set(h.off || []) };
  $("g-rand").value = GHOME.rand; renderGCats(); renderGList(); GDIRTY = false; $("g-msg").classList.remove("dirty"); renderSum();
}
function renderGCats() {
  $("g-cats").innerHTML = GCATS().map(c => {
    const gs = gIn(c.id);
    return `<tr><th style="text-align:left">${esc(c.name)} <small class="mut">${esc(c.id)}</small></th><td><span class="tg"><input type="checkbox" data-cat-on="${esc(c.id)}"${GHOME.off.has(c.id) ? "" : " checked"} aria-label="แสดงหมวด ${esc(c.name)} บนหน้าแรก"></span></td>`
      + `<td><span class="tg"><input type="checkbox" data-cat-rand="${esc(c.id)}"${GHOME.randCats.has(c.id) || GHOME.rand === "all" ? " checked" : ""}${GHOME.rand === "cats" ? "" : " disabled"} aria-label="สุ่มลำดับเกมในหมวด ${esc(c.name)}"></span></td><td class="num" data-cat-n="${esc(c.id)}">${gs.filter(g => GVIS[g.id]).length}/${gs.length}</td></tr>`;
  }).join("");
}
function renderGList(focus) {
  $("g-list").innerHTML = GCATS().map(c => {
    const gs = gIn(c.id), off = GHOME.off.has(c.id);
    return `<div class="gcat${off ? " off" : ""}"><h3>${esc(c.name)}${off ? ' <span class="chip off">ปิดหมวด</span>' : ""}${gRand(c.id) ? ' <span class="chip warn">🔀 สุ่มทุกครั้งที่โหลด</span>' : ""}</h3><ol class="gord">${gs.map((g, i) => `<li class="${GVIS[g.id] ? "" : "hid"}">`
      + `<input type="number" min="0" max="9999" step="1" inputmode="numeric" data-ord="${esc(g.id)}" value="${GORD[g.id]}" aria-label="เลขลำดับ ${esc(g.name)}">`
      + `<span class="nm">${esc(g.name)}<small>${esc(g.id)}</small></span>`
      + `<span class="mv"><button type="button" data-mv="-1" data-gid="${esc(g.id)}"${i ? "" : " disabled"} aria-label="เลื่อน ${esc(g.name)} ขึ้น">↑</button><button type="button" data-mv="1" data-gid="${esc(g.id)}"${i < gs.length - 1 ? "" : " disabled"} aria-label="เลื่อน ${esc(g.name)} ลง">↓</button></span>`
      + `<span class="tg"><input type="checkbox" data-gid="${esc(g.id)}"${GVIS[g.id] ? " checked" : ""} aria-label="แสดง ${esc(g.name)} บนหน้าแรก"></span></li>`).join("")}</ol></div>`;
  }).join("");
  gFilter();
  if (focus) { const b = $("g-list").querySelector(`button[data-gid="${focus[0]}"][data-mv="${focus[1]}"]`) || $("g-list").querySelector(`button[data-gid="${focus[0]}"]:not(:disabled)`); if (b) (b.disabled ? $("g-list").querySelector(`button[data-gid="${focus[0]}"]:not(:disabled)`) || b : b).focus(); }
}
// ยังไม่ได้บันทึก: ข้อความสีเหลือง + เตือนก่อนปิดหน้า
let GDIRTY = false;
function gDirty(t) { GDIRTY = true; msg("g-msg", "⚠️ " + t); $("g-msg").classList.add("dirty"); }
addEventListener("beforeunload", e => { if (GDIRTY) { e.preventDefault(); e.returnValue = ""; } });
// กรองชื่อเกมในรายการ (ซ่อนแถว/หมวดที่ไม่ตรง · ↑ ↓ ยังสลับตามลำดับจริงในหมวด)
function gFilter() {
  const q = $("g-q").value.trim().toLowerCase(); let n = 0;
  $("g-list").querySelectorAll(".gcat").forEach(c => { let k = 0; c.querySelectorAll("li").forEach(li => { const ok = !q || li.querySelector(".nm").textContent.toLowerCase().includes(q); li.hidden = !ok; if (ok) k++; }); c.hidden = !k; n += k; });
  $("g-cnt").textContent = q ? `แสดง ${n} จาก ${SET.games_list.length} เกม` : `${SET.games_list.length} เกม`;
}
$("g-q").addEventListener("input", gFilter);
// สถานะตอนนี้ (ด้านบนแท็บตั้งค่า): กดแล้วเลื่อนไปที่ฟอร์มนั้น
function renderSum() {
  if (!SET) return; const p = SET.popup || {}, a = SET.announce || {}, m = SET.maintenance || {}, h = SET.home || {}, hid = Object.values(SET.games || {}).filter(x => x === "hidden").length;
  const R = { off: "ตามเลขลำดับ", cats: "สุ่มบางหมวด", all: "สุ่มทั้งหน้า" };
  const it = (href, cls, e, l, v) => `<a href="#${href}" class="${cls}"><span aria-hidden="true">${e}</span>${esc(l)}: <b>${esc(v)}</b></a>`;
  $("s-sum").innerHTML = it("f-pop", p.on ? "on" : "", "🪧", "ป๊อปอัป", p.on ? "เปิด" + (p.to ? " ถึง " + p.to : "") : "ปิด") + it("f-ann", a.on ? "on" : "", "📣", "แถบประกาศ", a.on ? "เปิด" : "ปิด")
    + it("f-mt", m.on ? "bad" : "", "🛠️", "ปิดปรับปรุง", m.on ? "เปิดอยู่!" : "ปิด") + it("f-games", hid ? "" : "on", "🎮", "เกมที่แสดง", `${SET.games_list.length - hid}/${SET.games_list.length}`)
    + it("f-games", (h.off || []).length ? "bad" : "on", "🗂️", "หมวด", (h.off || []).length ? `ปิด ${h.off.length}` : "เปิดครบ") + it("f-games", "", "🔀", "การเรียง", R[h.rand] || R.off);
}
function gRenum() { let n = 10; for (const c of GCATS()) for (const g of gIn(c.id)) { GORD[g.id] = n; n += 10; } }
$("g-list").addEventListener("click", e => {
  const b = e.target.closest("button[data-mv]"); if (!b || b.disabled) return;
  const id = b.dataset.gid, d = +b.dataset.mv, g = SET.games_list.find(x => x.id === id), gs = gIn(g.cat), i = gs.findIndex(x => x.id === id), o = gs[i + d]; if (!o) return;
  if (GORD[id] === GORD[o.id]) gRenum();   // เลขซ้ำกัน: เรียงเลขใหม่ก่อนสลับ
  [GORD[id], GORD[o.id]] = [GORD[o.id], GORD[id]];
  renderGList([id, d]); gDirty("ยังไม่ได้บันทึก");
});
$("g-list").addEventListener("change", e => {
  const n = e.target.closest("input[data-ord]");
  if (n) { const v = Math.max(0, Math.min(9999, Math.round(Number(n.value)))); GORD[n.dataset.ord] = Number.isFinite(v) ? v : GORD[n.dataset.ord]; renderGList(); const f = $("g-list").querySelector(`input[data-ord="${n.dataset.ord}"]`); if (f) f.focus(); gDirty("ยังไม่ได้บันทึก"); return; }
  const c = e.target.closest("input[data-gid]");
  if (c) { GVIS[c.dataset.gid] = c.checked; c.closest("li").classList.toggle("hid", !c.checked); renderGCats(); gDirty("ยังไม่ได้บันทึก"); }
});
$("g-list").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("input[data-ord]")) { e.preventDefault(); e.target.dispatchEvent(new Event("change", { bubbles: true })); } });   // Enter ในช่องเลข = จัดลำดับใหม่ (ไม่บันทึกทันที)
$("g-cats").addEventListener("change", e => {
  const on = e.target.closest("input[data-cat-on]"), rd = e.target.closest("input[data-cat-rand]");
  if (on) { if (on.checked) GHOME.off.delete(on.dataset.catOn); else GHOME.off.add(on.dataset.catOn); }
  if (rd) { if (rd.checked) GHOME.randCats.add(rd.dataset.catRand); else GHOME.randCats.delete(rd.dataset.catRand); }
  renderGList(); gDirty("ยังไม่ได้บันทึก");
});
$("g-rand").addEventListener("change", () => { GHOME.rand = $("g-rand").value; renderGCats(); renderGList(); gDirty("ยังไม่ได้บันทึก"); });
$("g-renum").addEventListener("click", () => { gRenum(); renderGList(); gDirty("เรียงเลขใหม่แล้ว · ยังไม่ได้บันทึก"); });
$("g-reset").addEventListener("click", () => { if (!confirm("คืนลำดับเกมเป็นค่าเริ่มต้น (ตามลำดับในระบบ)?")) return; GORD = defOrd(); renderGList(); gDirty("คืนลำดับเริ่มต้นแล้ว · ยังไม่ได้บันทึก"); });
function annPv() {
  const tone = $("a-tone").value, t = $("a-th").value.trim() || $("a-en").value.trim();
  $("a-pv").className = "pv t-" + tone; $("a-pv").firstElementChild.textContent = tone === "warn" ? "⚠️" : tone === "party" ? "🎉" : "📣";
  $("a-pv-t").textContent = t || "(ยังไม่มีข้อความ)"; $("a-pv-t").className = t ? "" : "mut";
}
["a-th", "a-en", "a-tone"].forEach(id => $(id).addEventListener("input", annPv));
// ป๊อปอัป: รูป/ลิงก์แยกภาษา (img_th / img_en / link_th / link_en) · ว่าง = ใช้ของอีกภาษา → ค่าเริ่มต้น (img / link) · เหมือน bb_config.js
const POPK = ["tth", "ten", "th", "en", "img", "link", "img_th", "img_en", "link_th", "link_en", "bth", "ben"];
const POP_IMG = ["img", "img_th", "img_en"], POP_LINK = ["link", "link_th", "link_en"];
const okImg = u => !u || /^\/(?!\/)/.test(u), okLink = u => !u || /^\/(?!\/)/.test(u) || /^https?:\/\/[^\s/]/i.test(u);
// ---------- อัปโหลดรูปป๊อปอัป: ย่อในเบราว์เซอร์ (ด้านยาวสุด 1600px · WebP/JPEG ≤ 300 KB) → /api/admin/upload → ได้ /api/img/<id> ----------
const UP_MAX = 300 * 1024, UP_SIDE = 1600, UP_ERR = { img_type: "ไฟล์ไม่ใช่รูป PNG/JPEG/WebP", img_size: "รูปใหญ่เกินไปหลังบีบอัด", img_full: "รูปที่อัปโหลดเต็ม 300 รูปแล้ว ลบรูปเก่าก่อน", too_big: "ไฟล์ใหญ่เกินไป" };
async function shrinkImg(file) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw { msg: "เลือกไฟล์รูป PNG / JPEG / WebP / GIF" };
  if (file.size > 25e6) throw { msg: "ไฟล์ใหญ่เกิน 25 MB" };
  // createImageBitmap อ่านไฟล์ตรง ๆ (ไม่ใช้ blob: URL ซึ่ง CSP img-src 'self' บล็อก) · หมุนตาม EXIF ให้เอง
  let img; try { img = await createImageBitmap(file); } catch (e) { throw { msg: "เปิดรูปนี้ไม่ได้ (ลองบันทึกเป็น JPEG/PNG ก่อน)" }; }
  const W0 = img.width, H0 = img.height;
  let k = Math.min(1, UP_SIDE / Math.max(W0, H0));
  const enc = (c, type, q) => new Promise(r => c.toBlob(r, type, q));
  for (let round = 0; round < 4; round++, k *= 0.8) {
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(W0 * k)); c.height = Math.max(1, Math.round(H0 * k));
    const g = c.getContext("2d"); g.fillStyle = "#11131F"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);   // พื้นสีเดียวกับการ์ดป๊อปอัป (รูปโปร่งใส)
    for (const [type, qs] of [["image/webp", [0.86, 0.78, 0.7, 0.6]], ["image/jpeg", [0.85, 0.75, 0.65, 0.55]]]) {
      for (const q of qs) { const b = await enc(c, type, q); if (!b || b.type !== type) break; if (b.size <= UP_MAX) return { blob: b, w: c.width, h: c.height }; }   // เบราว์เซอร์ที่เข้ารหัส WebP ไม่ได้ → ข้ามไป JPEG
    }
  }
  throw { msg: "บีบอัดให้เหลือ ≤ 300 KB ไม่ได้ ลองรูปที่เล็กลง" };
}
const blobB64 = b => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = rej; fr.readAsDataURL(b); });
let UP_FOR = null;
function upThumb(k) { const v = $("p-" + k).value.trim(), tb = $("p-tb-" + k); if (!tb) return; tb.hidden = !v || !okImg(v); if (!tb.hidden && tb.getAttribute("src") !== v) tb.src = v; }
async function uploadTo(k, file) {
  const m = $("p-up-" + k), b = document.querySelector(`button[data-up="${k}"]`); b.disabled = true; m.textContent = "กำลังย่อรูป…"; m.className = "mut";
  try {
    const { blob, w, h } = await shrinkImg(file); m.textContent = `กำลังอัปโหลด ${Math.round(blob.size / 1024)} KB…`;
    const data = await blobB64(blob), j = REMOTE ? await api("/api/admin/upload", { data, w, h, name: file.name.slice(0, 80) }) : { url: data, size: blob.size };
    $("p-" + k).value = j.url; upThumb(k); popPv(); galLoaded = false; if ($("p-gal").open) loadGal();
    m.textContent = `✓ ${w}×${h} · ${Math.round(j.size / 1024)} KB · อย่าลืมกด “บันทึกป๊อปอัป”`; m.className = "mut ok-t";
  } catch (x) { if (x.code !== "auth") { m.textContent = x.msg || UP_ERR[x.code] || em(x); m.className = "msg"; } }
  finally { b.disabled = false; }
}
$("f-pop").addEventListener("click", e => { const b = e.target.closest("button[data-up]"); if (!b) return; UP_FOR = b.dataset.up; $("p-file").value = ""; $("p-file").click(); });
$("p-file").addEventListener("change", () => { const f = $("p-file").files[0]; if (f && UP_FOR) uploadTo(UP_FOR, f); });
// ลากไฟล์มาวางที่ช่องรูปได้
document.querySelectorAll("#f-pop .upl").forEach(u => {
  const k = u.querySelector("button[data-up]").dataset.up;
  u.addEventListener("dragover", e => { e.preventDefault(); u.classList.add("drop"); });
  u.addEventListener("dragleave", () => u.classList.remove("drop"));
  u.addEventListener("drop", e => { e.preventDefault(); u.classList.remove("drop"); const f = e.dataTransfer.files[0]; if (f) uploadTo(k, f); });
});
["img", "img_th", "img_en"].forEach(k => $("p-" + k).addEventListener("input", () => upThumb(k)));
// แกลเลอรีรูปที่อัปโหลดแล้ว: ใช้ซ้ำกับช่องไหนก็ได้ · ลบ (ป๊อปอัปที่ยังใช้รูปนั้นอยู่จะไม่มีรูป)
let galLoaded = false;
async function loadGal() {
  galLoaded = true; const box = $("p-gal-l"); box.innerHTML = `<p class="mut">กำลังโหลด…</p>`;
  try {
    const j = REMOTE ? await api("/api/admin/files") : { list: [] };
    box.innerHTML = j.list.length ? j.list.map(f => `<figure><img src="${esc(f.url)}" alt="" loading="lazy"><figcaption>${esc(f.name || f.id)} · ${f.w ? `${f.w}×${f.h} · ` : ""}${Math.round(f.size / 1024)} KB · ${esc(fmtT(f.created))}</figcaption>`
      + `<div class="row"><button class="btn ghost sm" type="button" data-use="img_th" data-url="${esc(f.url)}">ใช้: ไทย</button><button class="btn ghost sm" type="button" data-use="img_en" data-url="${esc(f.url)}">EN</button><button class="btn ghost sm" type="button" data-use="img" data-url="${esc(f.url)}">ค่าเริ่มต้น</button><button class="btn danger sm" type="button" data-del="${esc(f.id)}" aria-label="ลบรูป ${esc(f.name || f.id)}">ลบ</button></div></figure>`).join("")
      : `<p class="mut">ยังไม่มีรูปที่อัปโหลด</p>`;
  } catch (x) { if (x.code !== "auth") box.innerHTML = `<p class="msg">${esc(em(x))}</p>`; }
}
$("p-gal").addEventListener("toggle", () => { if ($("p-gal").open && !galLoaded) loadGal(); });
$("p-gal-l").addEventListener("click", async e => {
  const u = e.target.closest("button[data-use]"); if (u) { $("p-" + u.dataset.use).value = u.dataset.url; upThumb(u.dataset.use); popPv(); msg("p-msg", "เลือกรูปแล้ว · อย่าลืมกด “บันทึกป๊อปอัป”", true); return; }
  const d = e.target.closest("button[data-del]"); if (!d) return;
  const inUse = POP_IMG.some(k => ($("p-" + k).value || "").includes(d.dataset.del));
  if (!confirm(inUse ? "รูปนี้ใช้อยู่ในป๊อปอัป ลบแล้วป๊อปอัปจะไม่มีรูป · ลบเลย?" : "ลบรูปนี้? กู้คืนไม่ได้")) return;
  d.disabled = true;
  try { if (REMOTE) await api("/api/admin/files/delete", { id: d.dataset.del }); loadGal(); loaded.log = 0; } catch (x) { d.disabled = false; if (x.code !== "auth") msg("p-msg", em(x)); }
});
const popPick = (v, k, l) => v[k + "_" + l] || v[k + "_" + (l === "th" ? "en" : "th")] || v[k] || "";
function popVal() { const v = { on: $("p-on").checked, freq: $("p-freq").value, where: $("p-where").value, from: $("p-from").value, to: $("p-to").value }; for (const k of POPK) v[k] = $("p-" + k).value.trim(); return v; }
function popPv() {
  const v = popVal();
  for (const [l, box, lk] of [["th", "p-pv", "p-pv-l"], ["en", "p-pv-en", "p-pv-len"]]) {
    const o = l === "th" ? "en" : "th", img = popPick(v, "img", l), link = popPick(v, "link", l), t = v["t" + l] || v["t" + o], tx = v[l] || v[o], b = v["b" + l] || v["b" + o];
    $(box).innerHTML = (img && okImg(img) ? `<img src="${esc(img)}" alt="">` : "") + `<div class="pb"><b>${esc(t || "(ยังไม่มีหัวข้อ)")}</b>${tx ? `<p>${esc(tx)}</p>` : ""}${link ? `<span class="pbtn">${esc(b || (l === "en" ? "Let's go" : "ดูเลย"))}</span>` : ""}</div>`;
    $(lk).textContent = (img ? "รูป: " + img + (v["img_" + l] ? "" : v["img_" + o] ? " (ใช้ของอีกภาษา)" : " (ค่าเริ่มต้น)") : "ไม่มีรูป") + " · " + (link ? "ลิงก์: " + link + (v["link_" + l] ? "" : v["link_" + o] ? " (ใช้ของอีกภาษา)" : " (ค่าเริ่มต้น)") : "ไม่มีลิงก์ (ไม่มีปุ่ม)");
  }
}
POPK.forEach(k => $("p-" + k).addEventListener("input", popPv));
$("f-pop").addEventListener("submit", e => {
  e.preventDefault();
  const v = popVal(), okUrl = okLink;
  if (v.on && !v.tth && !v.ten && !v.th && !v.en && !POP_IMG.some(k => v[k])) { msg("p-msg", "ใส่หัวข้อ ข้อความ หรือรูป อย่างน้อย 1 อย่างก่อนเปิดป๊อปอัป"); return; }
  const bi = POP_IMG.find(k => !okImg(v[k])); if (bi) { msg("p-msg", "รูปต้องเป็นไฟล์บนเว็บเรา ขึ้นต้นด้วย / (เช่น /covers/deskduel-800.webp)"); $("p-" + bi).focus(); return; }
  const bl = POP_LINK.find(k => !okUrl(v[k])); if (bl) { msg("p-msg", "ลิงก์ต้องขึ้นต้นด้วย / (หน้าในเว็บ) หรือ http:// https:// เท่านั้น"); $("p-" + bl).focus(); return; }
  if (v.from && v.to && v.from > v.to) { msg("p-msg", "วันเริ่มต้องไม่หลังวันสิ้นสุด"); return; }
  saveSet({ popup: v }, "p-msg");
});
async function saveSet(part, msgId) {
  msg(msgId, "กำลังบันทึก…", true);
  try { SET = { ...SET, ...(REMOTE ? await api("/api/admin/settings", part) : part) }; msg(msgId, "✓ บันทึกแล้ว · " + fmtT(Date.now()), true); renderSum(); return true; }
  catch (e) { if (e.code !== "auth") msg(msgId, em(e)); return false; }
}
$("f-ann").addEventListener("submit", e => {
  e.preventDefault();
  const v = { on: $("a-on").checked, th: $("a-th").value.trim(), en: $("a-en").value.trim(), tone: $("a-tone").value, link: $("a-link").value.trim() };
  if (v.on && !v.th && !v.en) { msg("a-msg", "ใส่ข้อความอย่างน้อย 1 ภาษาก่อนเปิดประกาศ"); return; }
  if (v.link && !/^\/(?!\/)/.test(v.link) && !/^https:\/\//.test(v.link)) { msg("a-msg", ERR.bad_announce); return; }
  saveSet({ announce: v }, "a-msg");
});
$("f-mt").addEventListener("submit", e => {
  e.preventDefault();
  const v = { on: $("m-on").checked, th: $("m-th").value.trim(), en: $("m-en").value.trim() };
  if (v.on && !confirm("เปิดโหมดปิดปรับปรุง? ผู้เล่นจะเริ่มเกมใหม่หรือสร้างห้องไม่ได้จนกว่าจะปิด")) return;
  saveSet({ maintenance: v }, "m-msg");
});
$("f-games").addEventListener("submit", async e => {
  e.preventDefault();
  const games = {}; for (const g of SET.games_list) games[g.id] = GVIS[g.id] ? "live" : "hidden";
  const off = GCATS().map(c => c.id).filter(c => GHOME.off.has(c));
  if (off.length === GCATS().length && !confirm("ปิดทุกหมวด = หน้าแรกจะไม่มีชั้นเกมเลย ยืนยัน?")) return;
  if (GHOME.rand === "cats" && !GHOME.randCats.size) { msg("g-msg", "เลือก “สุ่ม” อย่างน้อย 1 หมวด หรือเปลี่ยนการเรียงเป็นแบบอื่น"); return; }
  if (await saveSet({ games, home: { order: { ...GORD }, rand: GHOME.rand, randCats: [...GHOME.randCats], off } }, "g-msg")) fillGames();
});

// ---------- tools: daily scores ----------
const DAILY = [["song", "ทายเพลงจากอีโมจิ"], ["gl", "WHO AM I? Grand Line"], ["df", "DEVIL FRUIT LAB"], ["nj", "NINJA QUIZ"], ["jp", "JLPT JAPANESE QUIZ"], ["hsk", "NEW HSK VOCAB QUIZ"], ["en", "ENGLISH QUIZ"], ["ar", "ARABIC QUIZ"], ["yue", "CANTONESE QUIZ"], ["tq", "THAI QUIZ"], ["tk", "คนไทยแท้ต้องตอบได้"], ["ty", "TYPING SPROUT · Rush"], ["typ", "TYPING SPROUT · ข้อความ"]];
let ROWS = [], PICK = new Set(), CUR = null, toolsInit = false;
function initTools() {
  if (toolsInit) return; toolsInit = true;
  $("t-game").innerHTML = DAILY.map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join("");
  $("t-day").value = todayKey(); $("t-day").max = todayKey();
}
async function loadDaily() {
  const game = $("t-game").value, day = $("t-day").value || todayKey();
  msg("t-msg", ""); $("t-info").textContent = "กำลังโหลด…"; PICK.clear();
  try {
    const j = REMOTE ? await api(`/api/admin/daily?game=${encodeURIComponent(game)}&day=${encodeURIComponent(day)}`) : DEMO.daily(game, day);
    ROWS = j.list; CUR = { game, day, name: j.name };
    $("t-info").textContent = `${j.name} · ${day} · ทั้งหมด ${nf(j.total)} คน${j.total > ROWS.length ? ` (แสดง ${ROWS.length} อันดับแรก)` : ""}`;
    renderDaily();
  } catch (e) { if (e.code !== "auth") $("t-info").textContent = em(e); }
}
function shown() { const q = $("t-q").value.trim().toLowerCase(); return q ? ROWS.filter(r => String(r.name).toLowerCase().includes(q)) : ROWS; }
function renderDaily() {
  const list = shown();
  $("t-rows").innerHTML = list.length ? list.map((r, i) => `<tr class="${PICK.has(r.id) ? "sel" : ""}"><td><input type="checkbox" data-id="${r.id}"${PICK.has(r.id) ? " checked" : ""} aria-label="เลือก ${esc(r.name)}"></td><td>${i + 1}</td><td>${esc(r.name)}</td><td class="num">${nf(r.score)}</td><td class="num">${r.ok == null ? "–" : nf(r.ok)}</td><td>${r.sub == null ? "–" : esc(r.sub)}</td><td>${r.acct ? '<span class="chip on">ล็อกอิน</span>' : '<span class="chip">ไม่ล็อกอิน</span>'}</td><td>${r.flag ? '<span class="chip warn">🚩</span>' : ""}</td><td>${fmtT(r.at)}</td></tr>`).join("")
    : `<tr><td colspan="9" class="empty">${ROWS.length ? "ไม่มีชื่อที่ตรงกับตัวกรอง" : "ไม่มีผู้เล่นในวันนี้"}</td></tr>`;
  $("t-all").checked = list.length > 0 && list.every(r => PICK.has(r.id));
  $("t-del").disabled = !PICK.size; $("t-del").textContent = PICK.size ? `ลบ ${PICK.size} แถวที่เลือก` : "ลบแถวที่เลือก";
}
$("t-load").addEventListener("click", loadDaily);
$("t-game").addEventListener("change", loadDaily);
$("t-day").addEventListener("change", loadDaily);
$("t-q").addEventListener("input", renderDaily);
$("t-rows").addEventListener("change", e => { const c = e.target.closest("input[data-id]"); if (!c) return; const id = +c.dataset.id; if (c.checked) PICK.add(id); else PICK.delete(id); renderDaily(); });
$("t-all").addEventListener("change", e => { for (const r of shown()) { if (e.target.checked) PICK.add(r.id); else PICK.delete(r.id); } renderDaily(); });
$("t-selq").addEventListener("click", () => { if (!$("t-q").value.trim()) { msg("t-msg", "พิมพ์ชื่อในช่องกรองก่อน"); return; } shown().forEach(r => PICK.add(r.id)); renderDaily(); });
$("t-clear").addEventListener("click", () => { PICK.clear(); renderDaily(); });
$("t-del").addEventListener("click", async () => {
  if (!CUR || !PICK.size) return;
  const ids = [...PICK], names = ROWS.filter(r => PICK.has(r.id)).map(r => r.name);
  if (ids.length > 200) { msg("t-msg", "ลบได้ครั้งละไม่เกิน 200 แถว"); return; }
  const list = names.slice(0, 15).join(", ") + (names.length > 15 ? ` และอีก ${names.length - 15} คน` : "");
  if (!confirm(`ลบคะแนน ${ids.length} แถว จาก ${CUR.name} วันที่ ${CUR.day}?\n\n${list}\n\nลบแล้วกู้คืนไม่ได้`)) return;
  $("t-del").disabled = true; msg("t-msg", "กำลังลบ…", true);
  try {
    const j = REMOTE ? await api("/api/admin/daily/delete", { game: CUR.game, day: CUR.day, ids }) : { deleted: ids.length };
    if (!REMOTE) ROWS = ROWS.filter(r => !PICK.has(r.id));
    msg("t-msg", `✓ ลบแล้ว ${j.deleted} แถว`, true); PICK.clear();
    if (REMOTE) await loadDaily(); else renderDaily();
    loaded.dash = 0; loaded.log = 0;
  } catch (e) { if (e.code !== "auth") msg("t-msg", em(e)); renderDaily(); }
});

// ---------- tools: rooms ----------
async function loadRooms() {
  msg("r-msg", "");
  $("r-rows").innerHTML = $("r-dd").innerHTML = `<tr><td colspan="8" class="empty">กำลังโหลด…</td></tr>`;
  try { ROOMS = REMOTE ? await api("/api/admin/rooms") : DEMO.rooms; renderRooms(); }
  catch (e) { if (e.code !== "auth") { msg("r-msg", em(e)); $("r-rows").innerHTML = $("r-dd").innerHTML = `<tr><td colspan="8" class="empty">โหลดไม่สำเร็จ · กด “โหลดห้อง” เพื่อลองใหม่</td></tr>`; } }
}
let ROOMS = null;
function renderRooms() {
  if (!ROOMS) return; const q = $("r-q").value.trim().toLowerCase(), hit = (...a) => !q || a.join(" ").toLowerCase().includes(q);
  const j = { rooms: ROOMS.rooms.filter(r => hit(r.code, r.game, PNAME(r.game), r.host)), dd: ROOMS.dd.filter(r => hit(r.code, "desk duel", r.lang)) };
  $("r-cnt").textContent = `· ห้องแข่ง ${nf(ROOMS.rooms.length)} · DESK DUEL ${nf(ROOMS.dd.length)}` + (q ? ` (ตรงกับตัวกรอง ${nf(j.rooms.length + j.dd.length)})` : "");
  {
    $("r-rows").innerHTML = j.rooms.length ? j.rooms.map(r => `<tr><td><b>${esc(r.code)}</b></td><td>${esc(PNAME(r.game))}</td><td>${esc(r.host || "–")}</td><td class="num">${nf(r.players)}</td><td>${r.closed ? '<span class="chip off">ปิดแล้ว</span>' : '<span class="chip on">เปิด</span>'}</td><td>${fmtT(r.created)}</td><td>${fmtT(r.expires)}</td><td><div class="row" style="flex-wrap:nowrap">${r.closed ? "" : `<button class="btn ghost sm" type="button" data-kind="room" data-act="close" data-code="${esc(r.code)}">ปิดห้อง</button>`}<button class="btn danger sm" type="button" data-kind="room" data-act="delete" data-code="${esc(r.code)}">ลบ</button></div></td></tr>`).join("")
      : `<tr><td colspan="8" class="empty">${q ? "ไม่มีห้องที่ตรงกับตัวกรอง" : "ไม่มีห้องที่เปิดอยู่"}</td></tr>`;
    $("r-dd").innerHTML = j.dd.length ? j.dd.map(r => `<tr><td><b>${esc(r.code)}</b></td><td class="num">${nf(r.players)}</td><td>${r.r == null || r.r < 0 ? "ล็อบบี้" : "รอบ " + (r.r + 1)}</td><td>${esc(r.lang || "–")}</td><td>${r.over ? '<span class="chip off">จบแล้ว</span>' : '<span class="chip on">กำลังเล่น</span>'}</td><td>${fmtT(r.created)}</td><td>${fmtT(r.expires)}</td><td><div class="row" style="flex-wrap:nowrap">${r.over ? "" : `<button class="btn ghost sm" type="button" data-kind="dd" data-act="close" data-code="${esc(r.code)}">จบเกม</button>`}<button class="btn danger sm" type="button" data-kind="dd" data-act="delete" data-code="${esc(r.code)}">ลบ</button></div></td></tr>`).join("")
      : `<tr><td colspan="8" class="empty">${q ? "ไม่มีห้องที่ตรงกับตัวกรอง" : "ไม่มีห้อง DESK DUEL ที่เปิดอยู่"}</td></tr>`;
  }
}
$("r-load").addEventListener("click", loadRooms);
$("r-q").addEventListener("input", renderRooms);
$("p-tools").addEventListener("click", async e => {
  const b = e.target.closest("button[data-act]"); if (!b) return;
  const { kind, act, code } = b.dataset, label = kind === "dd" ? "ห้อง DESK DUEL" : "ห้อง";
  const q = act === "delete" ? `ลบ${label} ${code} พร้อมคะแนน/ผู้เล่นทั้งหมดในห้อง? ลิงก์ห้องจะใช้ไม่ได้อีก และกู้คืนไม่ได้` : kind === "dd" ? `จบเกม DESK DUEL ห้อง ${code} ทันที?` : `ปิดห้อง ${code}? (เฉลยคำตอบ และไม่รับผู้เล่นใหม่)`;
  if (!confirm(q)) return;
  b.disabled = true;
  try { if (REMOTE) await api("/api/admin/rooms/action", { kind, action: act, code }); msg("r-msg", `✓ ${act === "delete" ? "ลบ" : "ปิด"}${label} ${code} แล้ว`, true); loaded.log = 0; if (REMOTE) loadRooms(); }
  catch (x) { b.disabled = false; if (x.code !== "auth") msg("r-msg", em(x)); }
});
$("c-run").addEventListener("click", async () => {
  if (!confirm("ล้างข้อมูลที่หมดอายุทั้งหมดตอนนี้?")) return;
  const b = $("c-run"); b.disabled = true; msg("c-msg", "กำลังล้าง…", true);
  try {
    const j = REMOTE ? await api("/api/admin/cleanup", {}) : { deleted: { "ห้องหมดอายุ": 3 } };
    const t = Object.entries(j.deleted).filter(([, n]) => n).map(([l, n]) => `${l} ${nf(n)}`).join(" · ");
    msg("c-msg", "✓ " + (t || "ไม่มีข้อมูลหมดอายุ"), true); loaded.log = 0; loaded.dash = 0;
  } catch (e) { if (e.code !== "auth") msg("c-msg", em(e)); }
  finally { b.disabled = false; }
});

// ---------- tools: รีเซ็ตรหัสผ่านผู้ใช้ (บัญชีชื่อผู้ใช้) ----------
// รหัสชั่วคราวสร้าง/พิมพ์ที่หน้านี้ ส่งไปเซิร์ฟเวอร์ครั้งเดียว (เซิร์ฟเวอร์เก็บแค่ hash และไม่บันทึกรหัสใน log)
const PW_ABC = "abcdefghjkmnpqrstuvwxyz23456789";
const genPw = () => { const b = crypto.getRandomValues(new Uint8Array(10)); let s = [...b].map(x => PW_ABC[x % PW_ABC.length]).join(""); if (!/\d/.test(s)) s = s.slice(0, 9) + "7"; if (!/[a-z]/.test(s)) s = "k" + s.slice(1); return s; };
const pwOkC = (pw, u) => pw.length >= 8 && pw.length <= 72 && /\p{L}/u.test(pw) && /\d/.test(pw) && pw.toLowerCase() !== u.toLowerCase();
$("u-gen").addEventListener("click", () => { $("u-pw").value = genPw(); $("u-pw").type = "text"; msg("u-msg", ""); });
$("f-upw").addEventListener("submit", async e => {
  e.preventDefault();
  const username = $("u-name").value.trim().toLowerCase().replace(/^@/, ""), password = $("u-pw").value;
  if (!/^[a-z0-9_.]{3,20}$/.test(username)) { msg("u-msg", "ชื่อผู้ใช้ต้องเป็น a-z 0-9 _ . ยาว 3–20 ตัว"); return; }
  if (!pwOkC(password, username)) { msg("u-msg", "รหัสชั่วคราวต้องยาว 8–72 ตัว มีตัวอักษรและตัวเลข และไม่ซ้ำชื่อผู้ใช้ (กด “สุ่มรหัส” ได้)"); return; }
  if (!confirm(`ตั้งรหัสผ่านชั่วคราวให้ @${username}?\nผู้ใช้จะถูกออกจากระบบทุกเครื่อง และต้องใช้รหัสใหม่นี้เข้าสู่ระบบ`)) return;
  const b = $("u-go"); b.disabled = true; msg("u-msg", "กำลังบันทึก…", true);
  try {
    if (REMOTE) await api("/api/admin/users/reset-password", { username, password });
    msg("u-msg", `✓ ตั้งรหัสชั่วคราวให้ @${username} แล้ว · คัดลอกรหัสในช่องด้านบนส่งให้ผู้ใช้ทางช่องทางที่ยืนยันตัวตนแล้ว และแนะนำให้เปลี่ยนรหัสที่หน้าโปรไฟล์`, true);
    loaded.log = 0;
  } catch (x) { if (x.code !== "auth") msg("u-msg", x.code === "not_found" ? "ไม่พบบัญชีชื่อผู้ใช้นี้ (บัญชี Google รีเซ็ตรหัสไม่ได้)" : x.code === "password_weak" ? "รหัสชั่วคราวไม่ผ่านเงื่อนไข" : x.code === "username_bad" ? "ชื่อผู้ใช้ไม่ถูกต้อง" : em(x)); }
  finally { b.disabled = false; }
});

// ---------- ผู้ใช้: ค้นหา + โปรไฟล์ (อ่านอย่างเดียว · เซิร์ฟเวอร์ไม่ส่งรหัสผ่าน/แฮช/โทเคนมาเลย) ----------
const fmtY = ms => ms ? new Date(ms).toLocaleString("th-TH", { ...TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "–";
const fmtDY = ms => ms ? new Date(ms).toLocaleDateString("th-TH", { ...TZ, day: "numeric", month: "short", year: "2-digit" }) : "–";
const ago = ms => { if (!ms) return ""; const m = Math.round((Date.now() - ms) / 6e4); return m < 1 ? "เมื่อสักครู่" : m < 60 ? `${m} นาทีที่แล้ว` : m < 1440 ? `${Math.round(m / 60)} ชม.ที่แล้ว` : `${Math.round(m / 1440)} วันที่แล้ว`; };
const HGAME = { ...GNAME, song: "ทายเพลงจากอีโมจิ", speed: "Speed Bloom" };
const LVT = ["ดาวดวงใหม่", "ดาวกะพริบ", "ดาวประกาย", "ดาวรุ่ง", "ดาวเด่น", "ดาวจรัสแสง", "ซูเปอร์สตาร์", "ดาวค้างฟ้า", "กาแล็กซี", "จักรวาล Beepbloom"];
let UCUR = null;
async function searchUsers() {
  const q = $("us-q").value.trim(); $("us-info").textContent = "กำลังค้นหา…";
  try {
    const j = REMOTE ? await api("/api/admin/users/search?q=" + encodeURIComponent(q)) : DEMO.users(q);
    $("us-info").textContent = j.recent ? `ผู้ใช้ที่เข้าใช้ล่าสุด ${j.list.length} คน` : `พบ ${j.list.length} คน${j.list.length >= 30 ? " (แสดง 30 คนแรก · พิมพ์ให้เจาะจงขึ้น)" : ""}`;
    $("us-list").innerHTML = j.list.length ? j.list.map(u => `<button type="button" data-uid="${esc(u.id)}"${u.id === UCUR ? ' aria-current="true"' : ""}><span class="av" aria-hidden="true">${esc(u.avatar || "👤")}</span>`
      + `<span style="min-width:0"><b>${esc(u.nickname || u.display_name || "(ไม่มีโปรไฟล์)")}</b><small>${u.type === "local" ? "@" + esc(u.username) : "Google · " + esc(u.email || "–")}${u.status !== "active" ? " · " + esc(u.status) : ""}</small></span>`
      + `<small style="text-align:right">สมัคร ${fmtDY(u.created)}<br>เข้า ${esc(ago(u.last_login))}</small></button>`).join("") : `<p class="empty">ไม่พบผู้ใช้ที่ตรงกับ “${esc(q)}”</p>`;
  } catch (e) { if (e.code !== "auth") $("us-info").textContent = em(e); }
}
$("f-usr").addEventListener("submit", e => { e.preventDefault(); searchUsers(); });
$("us-list").addEventListener("click", e => { const b = e.target.closest("button[data-uid]"); if (b) openUser(b.dataset.uid); });
async function openUser(id) {
  UCUR = id; document.querySelectorAll("#us-list button[data-uid]").forEach(b => { if (b.dataset.uid === id) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
  const box = $("us-prof"); box.hidden = false; box.innerHTML = `<p class="mut">กำลังโหลดโปรไฟล์…</p>`;
  try { const j = REMOTE ? await api("/api/admin/users/get?id=" + encodeURIComponent(id)) : DEMO.user(id); if (UCUR === id) { box.innerHTML = userHtml(j); box.scrollIntoView({ block: "start", behavior: "smooth" }); } loaded.log = 0; }
  catch (x) { if (x.code !== "auth") box.innerHTML = `<p class="msg">${esc(x.code === "not_found" ? "ไม่พบบัญชีนี้ (อาจถูกลบไปแล้ว)" : em(x))}</p>`; }
}
const kv = list => `<div class="kv">${list.filter(Boolean).map(([k, v]) => `<div><small>${esc(k)}</small><b>${v}</b></div>`).join("")}</div>`;
const tbl = (head, rows, empty) => `<div class="tbl sec"><table><thead><tr>${head.map(h => `<th${h[1] ? ' class="num"' : ""}>${esc(h[0])}</th>`).join("")}</tr></thead><tbody>${rows.length ? rows.join("") : `<tr><td colspan="${head.length}" class="empty">${esc(empty)}</td></tr>`}</tbody></table></div>`;
function userHtml(j) {
  const a = j.account, p = j.profile, L = j.level, pf = j.prefs || {}, H = j.history, D = j.daily;
  const who = a.type === "local" ? `<span class="chip">บัญชีชื่อผู้ใช้</span> @${esc(a.username)}` : `<span class="chip">Google</span> ${esc(a.email || "–")}${a.email_verified ? ' <span class="chip on">ยืนยันอีเมลแล้ว</span>' : ""}`;
  const acc = p ? Math.round(100 * p.correct / Math.max(1, p.correct + p.wrong)) : 0;
  return `<div class="uhead"><span class="av" aria-hidden="true">${esc((p && p.avatar) || "👤")}</span><div style="min-width:0"><h2 style="margin:0">${esc((p && p.nickname) || a.display_name || "(ไม่มีโปรไฟล์)")}${a.status !== "active" ? ` <span class="chip off">${esc(a.status)}</span>` : ""}</h2>`
    + `<p class="mut">${who}</p><p class="mut" style="overflow-wrap:anywhere">ไอดี: <code>${esc(a.id)}</code></p></div>`
    + `${a.type === "local" ? `<button class="btn ghost sm" type="button" id="us-pw" data-u="${esc(a.username)}" style="margin-left:auto">🔑 ตั้งรหัสชั่วคราว…</button>` : ""}</div>`
    + `<h3 class="sec">บัญชี</h3>` + kv([["สมัครเมื่อ", esc(fmtY(a.created))], ["เข้าสู่ระบบล่าสุด", esc(fmtY(a.last_login)) + `<small>${esc(ago(a.last_login))}</small>`], ["ใช้งานล่าสุด (session)", a.last_seen ? esc(fmtY(a.last_seen)) + `<small>${esc(ago(a.last_seen))}</small>` : "–"],
      ["session ที่ยังไม่หมดอายุ", nf(a.sessions) + " เครื่อง"], ["อุปกรณ์ที่เคยซิงก์เซฟ", nf(a.devices) + (a.last_sync ? `<small>ล่าสุด ${esc(fmtY(a.last_sync))}</small>` : "")],
      a.type === "local" && ["เปลี่ยนรหัสผ่านล่าสุด", esc(fmtY(a.pw_updated))], a.recovery && ["รหัสกู้คืนที่เหลือ", `${nf(a.recovery.left)} / ${nf(a.recovery.total)}`],
      ["ภาษา · เสียง", `${esc(pf.lang || "–")} · ${pf.sound == null ? "–" : pf.sound ? "เปิด" : "ปิด"}`]])
    + `<h3 class="sec">ระดับ · สถิติ</h3>` + kv([["ระดับ Beepbloom (โดยประมาณ)", `${L.lvl} · ${esc(LVT[L.lvl - 1] || "")}<small>${nf(L.pts)} แต้ม${L.next ? ` · อีก ${nf(L.next - L.pts)} ขึ้นระดับถัดไป` : ""}</small>`],
      ["ชาเลนจ์รายวันที่เล่น (คลาวด์)", `${nf(L.dailies)} ครั้ง<small>${nf(L.dailyDays)} วัน</small>`], ["เกมที่มีความคืบหน้า", nf(L.games) + " เกม"], ["ด่าน/บทเรียนที่ผ่าน · คำที่จำได้", `${nf(L.units)} · ${nf(L.words)}`],
      p && ["ค่าหัว (verified)", nf(p.verified_bounty) + (p.rank != null ? `<small>ยศ ${p.rank}</small>` : "")], p && ["เกมที่เล่น (โปรไฟล์)", `${nf(p.games)} เกม<small>ถูก ${nf(p.correct)} · ผิด ${nf(p.wrong)} (${acc}%) · สตรีคสูงสุด ${nf(p.best_streak)}</small>`],
      ["รอบที่บันทึกในประวัติ", `${nf(H.total)} รอบ<small>${nf(H.days)} วันที่เล่น</small>`], ["ความสำเร็จ · ตัวละครที่สะสม", `${nf(j.achievements.length)} · ${nf(j.characters.n)}`]])
    + `<p class="mut" style="margin-top:4px">ระดับคำนวณจากเซฟบนคลาวด์ด้วยสูตรเดียวกับหน้าเว็บ (ในเครื่องผู้เล่นอาจสูงกว่า ถ้ายังไม่ได้ซิงก์ หรือเล่นเกมปาร์ตี้ที่ไม่ผูกบัญชี)</p>`
    + `<h3 class="sec">ประวัติการเล่น · ต่อเกม</h3>` + tbl([["เกม"], ["รอบ", 1], ["ทางการ", 1], ["คะแนนสูงสุด", 1], ["ถูก/ข้อ", 1], ["ครั้งแรก"], ["ล่าสุด"]],
      H.games.map(g => `<tr><td>${esc(HGAME[g.game] || g.game)}</td><td class="num">${nf(g.n)}</td><td class="num">${nf(g.official)}</td><td class="num">${nf(g.best)}</td><td class="num">${nf(g.ok)}/${nf(g.q)}</td><td>${esc(fmtDY(g.first))}</td><td>${esc(fmtT(g.last))}</td></tr>`), "ยังไม่มีประวัติการเล่น")
    + `<h3 class="sec">ชาเลนจ์รายวันที่ผูกบัญชี · ตั้งแต่ ${esc(D.since)}</h3>` + tbl([["เกม"], ["ครั้ง", 1], ["คะแนนสูงสุด", 1], ["ล่าสุด"], ["🚩", 1]],
      D.games.map(g => `<tr><td>${esc(g.name)}</td><td class="num">${nf(g.n)}</td><td class="num">${nf(g.best)}</td><td>${esc(g.last)}</td><td class="num">${g.flags ? `<span class="chip warn">${nf(g.flags)}</span>` : "·"}</td></tr>`), "ไม่มีชาเลนจ์รายวันในช่วงนี้")
    + `<details class="sec"><summary>ชาเลนจ์ล่าสุด ${nf(D.recent.length)} รายการ</summary>` + tbl([["วันที่"], ["เกม"], ["ระดับ/ภาษา"], ["คะแนน", 1], ["ถูก", 1], ["สถานะ"]],
      D.recent.map(x => `<tr><td>${esc(x.day)}</td><td>${esc(x.name)}</td><td>${x.lv == null ? "–" : esc(x.lv)}</td><td class="num">${nf(x.score)}</td><td class="num">${x.ok == null ? "–" : nf(x.ok)}</td><td>${x.flag ? '<span class="chip warn">🚩 ตอบไวผิดปกติ</span>' : '<span class="chip on">ปกติ</span>'}</td></tr>`), "–") + `</details>`
    + `<details class="sec"><summary>รอบล่าสุด ${nf(H.recent.length)} รอบ</summary>` + tbl([["เวลา"], ["เกม"], ["โหมด"], ["คะแนน", 1], ["ถูก/ข้อ", 1], ["สตรีค", 1], ["ทางการ"]],
      H.recent.map(x => `<tr><td>${esc(fmtT(x.at))}</td><td>${esc(HGAME[x.game] || x.game)}</td><td>${esc(x.mode)}${x.label ? ` <small class="mut">${esc(x.label)}</small>` : ""}</td><td class="num">${nf(x.score)}</td><td class="num">${nf(x.ok)}/${nf(x.n)}</td><td class="num">${nf(x.best_streak)}</td><td>${x.official ? "✓" : ""}</td></tr>`), "–") + `</details>`
    + `<details class="sec"><summary>เซฟความคืบหน้าบนคลาวด์ ${nf(j.progress.length)} เกม</summary>` + tbl([["เกม"], ["อัปเดตล่าสุด"], ["ชาเลนจ์ (วัน)", 1], ["ชาเลนจ์ล่าสุด"], ["ด่าน/บทเรียน", 1], ["คำศัพท์ในคลัง", 1], ["ขนาด", 1]],
      j.progress.map(x => `<tr><td>${esc(HGAME[x.game] || x.game)}</td><td>${esc(fmtT(x.updated))}</td><td class="num">${nf(x.dailies)}</td><td>${esc(x.lastDaily || "–")}</td><td class="num">${nf(x.units)}</td><td class="num">${nf(x.words)}</td><td class="num">${nf(Math.round(x.sz / 1024 * 10) / 10)} KB</td></tr>`), "–") + `</details>`
    + `<details class="sec"><summary>ความสำเร็จ ${nf(j.achievements.length)} รายการ</summary><p class="sec">${j.achievements.length ? j.achievements.map(x => `<span class="chip" title="${esc(fmtY(x.at))}">${esc(x.id)}</span>`).join(" ") : "–"}</p></details>`;
}
$("us-prof").addEventListener("click", e => { const b = e.target.closest("#us-pw"); if (!b) return; go("tools"); $("u-name").value = b.dataset.u; $("u-pw").focus(); $("f-upw").scrollIntoView({ block: "center" }); });

// ---------- log ----------
const ACT = { login_ok: "✅ เข้าสู่ระบบ", login_fail: "⛔ รหัสผิด", login_rate: "🚫 ถูกจำกัดการลอง", logout: "👋 ออกจากระบบ", settings: "⚙️ ตั้งค่า", daily_delete: "🧹 ลบคะแนน", room_close: "🚪 ปิดห้อง", room_delete: "🗑️ ลบห้อง", cleanup: "🗑️ ล้างข้อมูล", user_pw_reset: "🔑 รีเซ็ตรหัสผ่านผู้ใช้", user_view: "👤 เปิดดูโปรไฟล์ผู้ใช้", file_upload: "🖼️ อัปโหลดรูป", file_delete: "🗑️ ลบรูป" };
const logRows = list => list.length ? list.map(x => `<tr><td>${fmtT(x.at)}</td><td>${esc(ACT[x.action] || x.action)}</td><td class="wrap-t">${esc(x.detail || "")}</td></tr>`).join("") : `<tr><td colspan="3" class="empty">ยังไม่มีบันทึก</td></tr>`;
// แท็บบันทึก: กรองประเภท (ฝั่งเซิร์ฟเวอร์) + ค้นข้อความ (ในรายการที่โหลดแล้ว) · โหลดเพิ่มทีละ 100
let LOG = [], LOGMORE = false;
$("lg-act").innerHTML = `<option value="">ทั้งหมด</option>` + Object.entries(ACT).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("");
async function loadLog(more) {
  const act = $("lg-act").value, before = more && LOG.length ? LOG[LOG.length - 1].at : "";
  $("lg-info").textContent = "กำลังโหลด…"; $("lg-more").disabled = true;
  try {
    const j = REMOTE ? await api(`/api/admin/log?limit=100${act ? "&action=" + act : ""}${before ? "&before=" + before : ""}`) : { list: DEMO.log.list.filter(x => !act || x.action === act), more: false };
    LOG = more ? LOG.concat(j.list) : j.list; LOGMORE = !!j.more; renderLog();
  } catch (e) { if (e.code !== "auth") { $("lg-info").textContent = em(e); if (!more) $("lg-rows").innerHTML = `<tr><td colspan="3" class="empty">โหลดไม่สำเร็จ · กด ↻ รีเฟรช</td></tr>`; } }
  finally { $("lg-more").disabled = false; }
}
function renderLog() {
  const q = $("lg-q").value.trim().toLowerCase(), list = q ? LOG.filter(x => (String(x.detail || "") + " " + (ACT[x.action] || x.action)).toLowerCase().includes(q)) : LOG;
  $("lg-rows").innerHTML = list.length ? logRows(list) : `<tr><td colspan="3" class="empty">${LOG.length ? "ไม่มีรายการที่ตรงกับคำค้น" : "ยังไม่มีบันทึก"}</td></tr>`;
  $("lg-info").textContent = `แสดง ${nf(list.length)} จาก ${nf(LOG.length)} รายการที่โหลด${LOGMORE ? " · ยังมีรายการเก่ากว่านี้" : ""}`;
  $("lg-more").hidden = !LOGMORE;
}
$("lg-load").addEventListener("click", () => loadLog());
$("lg-more").addEventListener("click", () => loadLog(true));
$("lg-act").addEventListener("change", () => loadLog());
$("lg-q").addEventListener("input", renderLog);

// ---------- พรีวิว static: ข้อมูลตัวอย่าง (ไม่มี API) ----------
const DEMO = REMOTE ? null : (() => {
  const now = Date.now(), days = [...Array(7)].map((_, i) => new Date(now + 7 * 36e5 - (6 - i) * 864e5).toISOString().slice(0, 10));
  const r = s => () => (s = (s * 9301 + 49297) % 233280) / 233280, rnd = r(7);
  const daily = DAILY.map(([id, name]) => { const per = days.map(() => Math.round(rnd() * 120)); return { id, name, sub: null, today: per[6], days: per, top: [...Array(Math.min(10, per[6]))].map((_, i) => ({ name: ["Mint", "Tester", "Nok", "Ploy", "Kai", "Beam", "Fah", "Tester2", "Jay", "Oat"][i], score: 9000 - i * 700, flag: i === 3, sub: null })) }; });
  return {
    stats: { now, day: days[6], days, users: { total: 1284, new7: 96, google: 1100, local: 184, newDays: [12, 9, 15, 18, 11, 20, 11], dau: [80, 72, 95, 102, 88, 110, 54], active1: 131, active7: 402 }, plays: { games: { gl: days.map(() => Math.round(rnd() * 80)), en: days.map(() => Math.round(rnd() * 60)), song: days.map(() => Math.round(rnd() * 40)) }, today: { gl: 41, en: 22, song: 9 } },
      daily, security: { adm_fail: [0, 0, 2, 0, 0, 7, 1], login_fail: [3, 5, 2, 8, 4, 6, 3], rate: [1, 0, 4, 2, 0, 63, 3], bot: [0, 0, 0, 1, 0, 12, 0], err500: [0, 1, 0, 0, 0, 0, 0], alert: [0, 0, 0, 0, 0, 1, 0] },
      events: { "p:tk:path": [12, 18, 9, 22, 30, 25, 14], "p:tk:daily": [40, 38, 51, 44, 39, 47, 20], "p:tq:path": [8, 6, 9, 12, 7, 10, 5], "p:jp:daily": [22, 19, 25, 30, 28, 26, 11], "room:tk": [2, 1, 3, 0, 4, 2, 1],
        "room:dd": [1, 0, 2, 1, 3, 2, 1], "join:dd": [9, 0, 21, 8, 34, 19, 6], "room:pr_fi": [0, 1, 0, 2, 1, 0, 1], "join:pr": [0, 5, 0, 11, 6, 0, 4], "pc:deck": [5, 3, 8, 6, 12, 15, 4], "pc:dice": [0, 0, 0, 2, 5, 7, 3],
        "play:dd": [1, 0, 2, 1, 2, 2, 1], "ddg:m": [2, 0, 4, 2, 4, 4, 2], "ddpl:m": [18, 0, 42, 16, 68, 38, 12], "ddg:u": [1, 0, 2, 1, 2, 2, 1], "ddpl:u": [9, 0, 21, 8, 34, 19, 6], "ddg:s": [0, 0, 3, 0, 4, 0, 0], "ddpl:s": [0, 0, 30, 0, 51, 0, 0],
        "play:pr_fi": [0, 1, 0, 2, 1, 0, 1], "prpl:fi": [0, 5, 0, 11, 6, 0, 4], "join:pr_fi": [0, 5, 0, 11, 6, 0, 4],
        "pv:/": [120, 98, 143, 160, 151, 170, 88], "pv:/games/thai-know-it-all": [60, 55, 71, 80, 66, 90, 41], "pv:/games/desk-duel": [8, 2, 15, 9, 22, 14, 6], "pv:/games/round-paw-party": [5, 3, 9, 7, 14, 18, 5], "pv:app": [0, 0, 0, 0, 0, 3, 6] }, sessions24: { gl: 312, en: 180, solo: 90, jp: 75, ty: 40 }, rooms: { active: 7, byGame: { song: 2, gl: 4, en: 1 }, dd: { rooms: 2, players: 23 } } },
    log: { list: [{ at: now - 6e4, action: "login_ok", detail: "ip 1a2b3c4d" }, { at: now - 36e5, action: "settings", detail: "announce on=true" }] },
    settings: { popup: { on: true, freq: "daily", where: "all", from: "", to: "", tth: "เกมใหม่! DESK DUEL", ten: "New: DESK DUEL", th: "เกมปาร์ตี้ออฟฟิศ เล่นพร้อมกันทุกมือถือ", en: "Office party game", img: "../covers/deskduel-800.webp", link: "/games/desk-duel", img_th: "", img_en: "", link_th: "", link_en: "/games/desk-duel?lang=en", bth: "เล่นเลย", ben: "Play now" }, announce: { on: true, th: "ฉลองผู้เล่นครบ 1,000 คน!", en: "1,000 players!", tone: "party", link: "" }, maintenance: { on: false, th: "ปิดปรับปรุงชั่วคราว", en: "Maintenance" }, games: { speed: "hidden" },
      games_list: [["deskduel", "DESK DUEL", "party"], ["party", "ROUND PAW PARTY", "party"], ["wholied", "WHO LIED?", "board"], ["werewolf", "ใครคือหมาป่า", "board"], ["bingo", "บิงโกปาร์ตี้", "board"], ["english", "ENGLISH QUIZ", "learn"], ["jlpt", "JLPT JAPANESE QUIZ", "learn"],
        ["grandline", "WHO AM I? Grand Line", "quiz"], ["devilfruit", "DEVIL FRUIT LAB", "quiz"], ["song", "ทายเพลงจากอีโมจิ", "quiz"], ["speed", "Speed Bloom", "quiz"]].map(([id, name, cat]) => ({ id, name, cat })),
      cats_list: [["party", "🎉 ปาร์ตี้"], ["board", "🎲 บอร์ดเกม"], ["learn", "📚 ฝึกภาษา"], ["quiz", "❓ ควิซ"]].map(([id, name]) => ({ id, name })),
      home: { order: { bingo: 25 }, rand: "cats", randCats: ["board"], off: ["quiz"] } },
    users: q => ({ q, recent: !q, list: [{ id: "u-demo-1", type: "local", username: "mint_01", email: null, nickname: "Mint", avatar: "🐙", status: "active", created: now - 40 * 864e5, last_login: now - 36e5 },
      { id: "u-demo-2", type: "google", username: null, email: "nok@example.com", nickname: "Nok", avatar: "🦊", status: "active", created: now - 9 * 864e5, last_login: now - 3 * 864e5 }].filter(u => !q || JSON.stringify(u).toLowerCase().includes(q.toLowerCase())) }),
    user: id => ({ account: { id, type: "local", username: "mint_01", email: null, email_verified: false, display_name: null, status: "active", created: now - 40 * 864e5, updated: now, last_login: now - 36e5, pw_updated: now - 20 * 864e5, sessions: 2, last_seen: now - 6e5, recovery: { total: 8, left: 7 }, devices: 2, last_sync: now - 6e5 },
      profile: { nickname: "Mint", nick_set: true, avatar: "🐙", title: 0, verified_bounty: 42e6, games: 88, correct: 610, wrong: 190, best_streak: 17, rank: 1 }, prefs: { lang: "th", sound: 1 },
      level: { lvl: 4, pts: 1180, next: 1500, dailies: 21, dailyDays: 14, games: 5, units: 12, words: 140 },
      history: { total: 88, days: 19, games: [{ game: "gl", n: 40, official: 12, best: 9200, ok: 300, q: 400, first: now - 39 * 864e5, last: now - 36e5 }, { game: "en", n: 30, official: 9, best: 8100, ok: 240, q: 300, first: now - 20 * 864e5, last: now - 864e5 }],
        recent: [{ game: "gl", mode: "daily", label: null, score: 9200, ok: 9, n: 10, best_streak: 6, official: 1, at: now - 36e5 }] },
      progress: [{ game: "gl", updated: now - 36e5, sz: 5400, dailies: 12, lastDaily: days[6], units: 4, words: 0 }, { game: "en", updated: now - 864e5, sz: 22000, dailies: 9, lastDaily: days[5], units: 8, words: 140 }],
      achievements: [{ id: "first", at: now - 39 * 864e5 }, { id: "streak7", at: now - 10 * 864e5 }], characters: { n: 37, last: now - 36e5 },
      daily: { since: days[0], games: [{ id: "gl", name: "WHO AM I? Grand Line", n: 12, best: 9200, last: days[6], flags: 0 }], recent: [{ game: "gl", name: "WHO AM I? Grand Line", day: days[6], score: 9200, ok: 9, flag: false, at: now - 36e5, lv: null }] } }),
    daily: (game, day) => ({ name: (DAILY.find(d => d[0] === game) || [])[1], total: 5, list: ["Mint", "Tester", "Nok", "Tester", "Ploy"].map((n, i) => ({ id: i + 1, name: n, score: 9000 - i * 900, ok: 9 - i, sub: null, acct: i % 2 === 0, flag: false, at: now - i * 6e5 })) }),
    rooms: { rooms: [{ code: "ABC234", game: "gl", host: "Mint", players: 6, closed: false, created: now - 36e5, expires: now + 6 * 864e5 }], dd: [{ code: "XYZ789", players: 12, r: 2, lang: "th", over: false, created: now - 18e5, expires: now + 10 * 36e5 }] },
  };
})();

// ---------- เริ่ม ----------
(async () => {
  if (!REMOTE) { $("offline").hidden = false; showApp(); return; }
  try { await api("/api/admin/me"); showApp(); }
  catch (e) { if (e.code !== "auth") showLogin(e.code === "net" ? ERR.net : ""); }
})();
})();
