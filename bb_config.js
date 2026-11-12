// ===================== Beepbloom · ค่าตั้งจากแอดมิน (ใส่ทุกหน้าผ่าน add_save) =====================
// โหลด /api/config ครั้งเดียวต่อหน้า → ป๊อปอัปแบนเนอร์ (วันละครั้ง/ครั้งเดียว) · แถบประกาศ / แจ้งปิดปรับปรุง (ปิดได้ต่อข้อความ ซ่อนถึงวันถัดไป) + ซ่อนเกมบนหน้าแรก
// พรีวิว static / เชื่อมต่อไม่ได้: เงียบ ไม่มี error
(() => {
  "use strict";
  if (window.__bbCfg || !__CFG_ON__) return;
  window.__bbCfg = 1;
  if (!/^https?:$/.test(location.protocol) || /claude|anthropic|usercontent/.test(location.hostname)) return;
  // ปิดแถบประกาศแล้ว: ไม่แสดงอีกจนถึงวันถัดไป (ตามวันที่ไทย) ต่อข้อความ · เก็บใน localStorage (เปิดหน้าใหม่/แท็บใหม่ก็ยังปิดอยู่)
  const DK = "bbCfgX2";
  const today = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
  const hidden = () => { try { const m = JSON.parse(localStorage.getItem(DK) || "{}"); return m && typeof m === "object" && !Array.isArray(m) ? m : {}; } catch (e) { return {}; } };
  const seen = id => hidden()[id] === today();
  const hide = id => { try { const m = hidden(), d = today(); for (const k in m) if (m[k] !== d) delete m[k]; m[id] = d; localStorage.setItem(DK, JSON.stringify(m)); } catch (e) { } };
  const CSS = `.bbcfg{position:relative;z-index:60;font:500 14.5px/1.5 Anuphan,"Sarabun","Leelawadee UI",system-ui,sans-serif;color:#f8f4ff}
.bbcfg .bc{display:flex;align-items:center;gap:10px;padding:8px max(12px,env(safe-area-inset-right,0px)) 8px max(16px,env(safe-area-inset-left,0px));border-bottom:1px solid rgba(255,255,255,.12)}
.bbcfg .bc+.bc{border-top:0}
.bbcfg .bi{flex:none;font-size:18px;line-height:1}
.bbcfg .bt{flex:1;min-width:0;overflow:hidden;contain:paint;-webkit-mask-image:linear-gradient(90deg,transparent,#000 18px,#000 calc(100% - 18px),transparent);mask-image:linear-gradient(90deg,transparent,#000 18px,#000 calc(100% - 18px),transparent)}
.bbcfg .bm{display:inline-flex;white-space:nowrap;animation:bbmq var(--d,18s) linear infinite;will-change:transform}
.bbcfg .bm>span{padding-right:56px}
.bbcfg .bc:hover .bm,.bbcfg .bc:focus-within .bm,.bbcfg .bc.hold .bm{animation-play-state:paused}
@keyframes bbmq{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.bbcfg .bt{-webkit-mask-image:none;mask-image:none}.bbcfg .bm{animation:none;white-space:normal;display:block}.bbcfg .bm>span{padding:0}.bbcfg .bm>span+span{display:none}}
.bbcfg a{flex:none;color:inherit;font-weight:700;text-decoration:underline;text-underline-offset:2px;white-space:nowrap}
.bbcfg button{all:unset;cursor:pointer;flex:none;width:36px;height:36px;border-radius:10px;display:grid;place-items:center;font-size:15px;background:rgba(0,0,0,.22)}
.bbcfg button:focus-visible,.bbcfg a:focus-visible{outline:2px solid #D4FF2E;outline-offset:2px}
.bbcfg .t-info{background:linear-gradient(90deg,#1c2fd8,#2A45FF 55%,#5a46d6);color:#fff}
.bbcfg .t-warn,.bbcfg .t-maint{background:linear-gradient(90deg,#5a3a06,#4a2a10);color:#ffe9b0}
.bbcfg .t-party{background:#D4FF2E;color:#07080F}.bbcfg .t-party button{background:rgba(7,8,15,.12)}
html[lang="en"] .bbcfg [data-l="th"],html:not([lang="en"]) .bbcfg [data-l="en"]{display:none}`;
  function msg(c) {
    const out = [];
    if (c.maintenance && c.maintenance.on) out.push({ id: c.maintenance.id || "m", tone: "maint", icon: "🛠️", th: c.maintenance.th, en: c.maintenance.en, link: "" });
    if (c.announce && c.announce.on) out.push({ id: c.announce.id || "a", tone: c.announce.tone || "info", icon: c.announce.tone === "warn" ? "⚠️" : c.announce.tone === "party" ? "🎉" : "📣", th: c.announce.th, en: c.announce.en, link: c.announce.link || "" });
    return out.filter(m => (m.th || m.en) && !seen(m.id));
  }
  function banner(list) {
    if (!list.length || !document.body) return;
    if (!document.getElementById("bbcfg-css")) { const s = document.createElement("style"); s.id = "bbcfg-css"; s.textContent = CSS; document.head.appendChild(s); }
    const box = document.createElement("div"); box.className = "bbcfg"; box.setAttribute("role", "region"); box.setAttribute("aria-label", "ประกาศ / Announcement");
    for (const m of list) {
      const row = document.createElement("div"); row.className = "bc t-" + m.tone; if (m.tone === "maint" || m.tone === "warn") row.setAttribute("role", "status");
      const ic = document.createElement("span"); ic.className = "bi"; ic.setAttribute("aria-hidden", "true"); ic.textContent = m.icon;
      // ข้อความเลื่อน (วิ่งจากขวาไปซ้ายวนต่อเนื่อง: ข้อความ 2 ชุดต่อกัน) · ชี้/แตะค้าง = หยุด · ลิงก์อยู่นอกข้อความเลื่อน กดง่าย
      const tx = document.createElement("div"); tx.className = "bt"; const links = [];
      for (const l of ["th", "en"]) {
        const txt = m[l] || m[l === "th" ? "en" : "th"] || "";
        const mq = document.createElement("div"); mq.className = "bm"; mq.dataset.l = l; mq.lang = l;
        mq.style.setProperty("--d", Math.max(12, Math.round([...txt].length * 0.28)) + "s");
        for (let k = 0; k < 2; k++) { const sp = document.createElement("span"); sp.textContent = txt; if (k) sp.setAttribute("aria-hidden", "true"); mq.appendChild(sp); }
        tx.appendChild(mq);
        if (m.link && (/^https:\/\//.test(m.link) || /^\/(?!\/)/.test(m.link))) {
          const a = document.createElement("a"); a.href = m.link; a.dataset.l = l; a.lang = l; a.textContent = l === "th" ? "ดูรายละเอียด" : "Details";
          if (/^https:\/\//.test(m.link) && !m.link.startsWith(location.origin + "/")) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
          links.push(a);
        }
      }
      row.addEventListener("touchstart", () => row.classList.add("hold"), { passive: true });
      row.addEventListener("touchend", () => row.classList.remove("hold"), { passive: true });
      const x = document.createElement("button"); x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", "ปิดประกาศถึงพรุ่งนี้ / Dismiss until tomorrow");
      x.addEventListener("click", () => { hide(m.id); row.remove(); if (!box.children.length) box.remove(); });
      row.append(ic, tx, ...links, x); box.appendChild(row);
    }
    document.body.insertBefore(box, document.body.firstChild);
    pushDown(box);
  }
  // แถบที่ติดขอบบนจอแบบ fixed (เช่นเมนูเกมบนคอม nav.dock) จะโดนแถบประกาศบัง → เลื่อนลงตามความสูงแถบประกาศที่ยังเห็นอยู่
  function pushDown(box) {
    let els = [];
    const pick = () => {
      els.forEach(e => { e.style.translate = ""; });
      const bh = box.isConnected ? box.offsetHeight : 0;
      els = bh ? [...document.querySelectorAll("body *")].filter(e => {
        if (box.contains(e) || e.closest(".bbpop")) return false;
        const cs = getComputedStyle(e); if (cs.position !== "fixed") return false;
        const r = e.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.top < bh && r.width < innerWidth * 0.95;
      }) : [];
      upd();
    };
    const upd = () => {
      const vis = box.isConnected ? Math.max(0, box.getBoundingClientRect().bottom) : 0;
      els.forEach(e => { e.style.translate = vis ? "0 " + Math.round(vis) + "px" : ""; });
      if (!box.isConnected) { removeEventListener("scroll", upd); removeEventListener("resize", pick); }
    };
    addEventListener("scroll", upd, { passive: true }); addEventListener("resize", pick);
    new MutationObserver(() => { if (!box.isConnected) { els.forEach(e => { e.style.translate = ""; }); els = []; } }).observe(document.body, { childList: true });
    setTimeout(pick, 0); setTimeout(pick, 800);
  }
  // ป๊อปอัปแบนเนอร์: daily = วันละครั้งต่อเครื่อง (ตามวันที่ไทย) · once = ครั้งเดียวต่อเครื่องต่อป๊อปอัป (id เปลี่ยนเมื่อแอดมินบันทึกใหม่)
  // ไม่แสดงในหน้าแอดมิน · จอใหญ่ DESK DUEL · ระหว่างอยู่ในห้องแข่ง (?room=)
  const PCSS = `.bbpop{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:20px;background:rgba(6,4,16,.66);backdrop-filter:blur(3px);animation:bbpf .25s ease both}
.bbpop .pc{position:relative;width:min(420px,100%);max-height:calc(100dvh - 40px);overflow:auto;border-radius:24px;background:#11131F;color:#F7F7FF;border:1px solid rgba(255,255,255,.14);box-shadow:0 30px 80px -20px rgba(0,0,0,.9);font:500 15.5px/1.55 Anuphan,"Sarabun","Leelawadee UI",system-ui,sans-serif;animation:bbpu .32s cubic-bezier(.2,.9,.3,1.2) both}
.bbpop img{display:block;width:100%;max-height:46dvh;object-fit:cover}.bbpop [hidden]{display:none!important}
.bbpop .pb{padding:18px 20px 20px}.bbpop h2{margin:0 0 8px;font:600 21px/1.3 Mitr,Anuphan,system-ui,sans-serif}.bbpop p{margin:0 0 14px;white-space:pre-line;color:#B4B6D6}
.bbpop .pa{display:flex;gap:10px;flex-wrap:wrap}
.bbpop .pgo{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 22px;border-radius:999px;font-weight:700;text-decoration:none;color:#07080F;background:#D4FF2E}
.bbpop .pno{all:unset;cursor:pointer;min-height:46px;padding:0 18px;border-radius:999px;display:inline-flex;align-items:center;color:#cbbff0;background:rgba(255,255,255,.08)}
.bbpop .px{all:unset;cursor:pointer;position:absolute;top:10px;right:10px;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-size:16px;color:#fff;background:rgba(0,0,0,.45)}
.bbpop a:focus-visible,.bbpop button:focus-visible{outline:2px solid #D4FF2E;outline-offset:2px}
@keyframes bbpf{from{opacity:0}}@keyframes bbpu{from{opacity:0;transform:translateY(16px) scale(.96)}}
@media (prefers-reduced-motion:reduce){.bbpop,.bbpop .pc{animation:none}}
.bbpop{padding:max(14px,env(safe-area-inset-top,0px)) max(14px,env(safe-area-inset-right,0px)) max(14px,env(safe-area-inset-bottom,0px)) max(14px,env(safe-area-inset-left,0px))}
.bbpop .pc{width:100%;max-width:520px;max-height:calc(100dvh - 28px)}.bbpop img{max-height:58dvh}
@media (min-width:700px) and (min-height:520px){.bbpop .pc{width:min(68vw,720px);max-width:none;border-radius:28px}.bbpop img{max-height:62dvh}.bbpop .pb{padding:22px 28px 26px}.bbpop h2{font-size:26px}.bbpop p{font-size:17px}.bbpop .pgo,.bbpop .pno{min-height:52px;font-size:17px;padding:0 26px}.bbpop .px{width:44px;height:44px;top:14px;right:14px}}
@media (min-width:1400px) and (min-height:800px){.bbpop .pc{width:min(56vw,900px)}.bbpop img{max-height:64dvh}}`;
  const PK = "bbPop";
  const thDay = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
  function popSeen(p) { try { const m = JSON.parse(localStorage.getItem(PK) || "{}"); return p.freq === "once" ? !!m[p.id] : m[p.id] === thDay(); } catch (e) { return false; } }
  function popMark(p) { try { const m = JSON.parse(localStorage.getItem(PK) || "{}"); m[p.id] = thDay(); const k = Object.keys(m); if (k.length > 20) delete m[k[0]]; localStorage.setItem(PK, JSON.stringify(m)); } catch (e) { } }
  const okUrl = u => typeof u === "string" && (/^https?:\/\/[^\s/]/i.test(u) || /^\/(?!\/)/.test(u));   // เฉพาะ /path บนเว็บเรา หรือ http(s):// (ไม่รับ javascript: data: //)
  function popup(p) {
    if (!p || !p.on || !p.id || !document.body) return;
    const q = new URLSearchParams(location.search), path = location.pathname.replace(/\.html$/, "");
    if (/^\/admin/.test(path) || q.has("room") || q.has("screen")) return;
    if (p.where === "home" && !(path === "/" || path === "/index")) return;
    if (popSeen(p)) return;
    if (!document.getElementById("bbpop-css")) { const st = document.createElement("style"); st.id = "bbpop-css"; st.textContent = PCSS; document.head.appendChild(st); }
    const mk = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
    const box = mk("div", "bbpop"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    const pc = mk("div", "pc"); box.appendChild(pc);
    let mo = null;
    const close = () => { popMark(p); box.remove(); document.removeEventListener("keydown", onKey); if (mo) mo.disconnect(); };
    const onKey = e => { if (e.key === "Escape") close(); };
    const im = mk("img"); im.alt = ""; im.decoding = "async";
    const pb = mk("div", "pb"), h = mk("h2"), pe = mk("p"), pa = mk("div", "pa"), a = mk("a", "pgo"), no = mk("button", "pno"), x = mk("button", "px");
    h.id = "bbpop-h"; no.type = x.type = "button"; x.textContent = "✕";
    pc.append(im, pb, x); pb.append(h, pe, pa); pa.append(a, no);
    a.addEventListener("click", () => popMark(p)); no.addEventListener("click", close); x.addEventListener("click", close);
    // ข้อความ/รูป/ลิงก์ตามภาษาของหน้า (html lang) · รูป/ลิงก์: ภาษานี้ → อีกภาษา → ค่าเริ่มต้น (img / link) · สลับภาษาตอนเปิดอยู่ = เปลี่ยนตามทันที
    const fill = () => {
      const en = (document.documentElement.lang || "").startsWith("en"), l = en ? "en" : "th", o = en ? "th" : "en", L = (t, e) => (en ? e || t : t || e) || "";
      const pick = k => [p[k + "_" + l], p[k + "_" + o], p[k]].find(v => typeof v === "string" && v) || "";
      const img = pick("img"), link = pick("link");
      im.hidden = !/^\/(?!\/)/.test(img); if (!im.hidden && im.getAttribute("src") !== img) im.src = img;
      const t = L(p.tth, p.ten); h.textContent = t; h.hidden = !t; if (t) box.setAttribute("aria-labelledby", "bbpop-h"); else box.removeAttribute("aria-labelledby");
      const tx = L(p.th, p.en); pe.textContent = tx; pe.hidden = !tx;
      if (okUrl(link)) {
        a.hidden = false; a.href = link; a.textContent = L(p.bth, p.ben) || (en ? "Let's go" : "ดูเลย");
        a.target = "_blank"; a.rel = "noopener noreferrer";   // ลิงก์ป๊อปอัปเปิดแท็บใหม่เสมอ (ทั้งในเว็บและภายนอก) · ผู้เล่นไม่หลุดจากเกมที่เล่นอยู่
      } else { a.hidden = true; a.removeAttribute("href"); }
      no.textContent = en ? "Close" : "ปิด"; x.setAttribute("aria-label", en ? "Close" : "ปิด");
    };
    fill();
    try { mo = new MutationObserver(fill); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] }); } catch (e) { }
    box.addEventListener("click", e => { if (e.target === box) close(); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(box);
    setTimeout(() => { try { (a.hidden ? no : a).focus({ preventScroll: true }); } catch (e) { } }, 50);
  }
  function apply(c) {
    try { window.BBConfig = c; } catch (e) { }
    try { if (Array.isArray(c.hidden) && c.hidden.length && window.BBHub && typeof window.BBHub.hide === "function") window.BBHub.hide(c.hidden); } catch (e) { }
    try { if (c.home && window.BBHub && typeof window.BBHub.home === "function") window.BBHub.home(c.home); } catch (e) { }   // ลำดับ/สุ่ม/หมวดที่ปิด บนหน้าแรก
    try { banner(msg(c)); } catch (e) { }
    try { if (!(c.maintenance && c.maintenance.on)) setTimeout(() => popup(c.popup), 700); } catch (e) { }
    try { window.dispatchEvent(new CustomEvent("beepbloom:config", { detail: c })); } catch (e) { }
  }
  const go = () => {
    let ctl = null, tm = 0;
    try { ctl = typeof AbortController === "function" ? new AbortController() : null; tm = setTimeout(() => ctl && ctl.abort(), 6000); } catch (e) { }
    fetch("/api/config", { credentials: "omit", signal: ctl ? ctl.signal : undefined })
      .then(r => (r.ok && /json/.test(r.headers.get("content-type") || "") ? r.json() : null))
      .then(c => { if (c && typeof c === "object") apply(c); })
      .catch(() => { })
      .finally(() => clearTimeout(tm));
  };
  try { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go(); } catch (e) { }
})();
