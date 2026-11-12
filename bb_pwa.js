// ===================== Beepbloom · แอป (PWA): service worker + ปุ่มติดตั้ง =====================
// ใส่ทุกหน้าผ่าน add_save ใน build.py · __PWA_ON__ = true เฉพาะเว็บจริง (พรีวิว art/ ไม่ลง SW)
(function () {
  var ON = __PWA_ON__, DAY = 864e5, KEY_DISMISS = "bbInstallDismiss", KEY_DONE = "bbInstalled";
  var mm = function (q) { try { return matchMedia(q).matches; } catch (e) { return false; } };
  var standalone = function () { return mm("(display-mode: standalone)") || mm("(display-mode: fullscreen)") || navigator.standalone === true; };
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } };

  // แอปที่ติดตั้งแล้ว: ไม่เด้งยางตอนเลื่อนสุดหน้า · ไม่มีไฮไลต์ตอนแตะ
  var css = document.createElement("style");
  css.textContent = "@media (display-mode:standalone){html,body{overscroll-behavior-y:none}body{-webkit-tap-highlight-color:transparent}}" +
    "html.bb-app,html.bb-app body{overscroll-behavior-y:none}" +
    ".bbpwa{display:flex;align-items:center;gap:12px;margin:14px 0 0;padding:12px 12px 12px 14px;border-radius:20px;background:linear-gradient(135deg,rgba(212,255,46,.12),rgba(42,69,255,.16)),#11131F;border:1px solid #2A2E48;color:#F7F7FF;font:15px/1.4 var(--body,system-ui),sans-serif}" +
    ".bbpwa img{width:40px;height:40px;border-radius:12px;flex:none}.bbpwa p{margin:0;flex:1;min-width:0}.bbpwa b{display:block;font:700 16px/1.25 var(--display,system-ui),sans-serif}.bbpwa small{color:#B4B6D6;font-size:13px}" +
    ".bbpwa-go{flex:none;min-height:44px;padding:0 16px;border:0;border-radius:999px;background:#D4FF2E;color:#07080F;font:700 15px var(--display,system-ui),sans-serif;cursor:pointer;white-space:nowrap}" +
    ".bbpwa-x{flex:none;width:44px;height:44px;margin:-4px -4px -4px -8px;border:0;border-radius:999px;background:none;color:#858AB0;font:22px/1 system-ui,sans-serif;cursor:pointer}" +
    ".bbpwa-go:focus-visible,.bbpwa-x:focus-visible,.bbpwa-ok:focus-visible{outline:2px solid #D4FF2E;outline-offset:3px}" +
    "@media (max-width:420px){.bbpwa small{display:none}.bbpwa-go{padding:0 12px}}" +
    ".bbpwa-ovl{position:fixed;inset:0;z-index:90;display:flex;align-items:flex-end;justify-content:center;background:rgba(4,5,12,.72);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px)}" +
    ".bbpwa-sh{width:min(100%,460px);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;padding:22px 20px calc(20px + env(safe-area-inset-bottom,0px));border-radius:28px 28px 0 0;background:linear-gradient(180deg,#181B2C,#11131F);border:1px solid #2A2E48;border-bottom:0;color:#F7F7FF;font:15px/1.5 var(--body,system-ui),sans-serif;box-shadow:0 -20px 60px -20px rgba(0,0,0,.95)}" +
    "@media (min-width:700px){.bbpwa-ovl{align-items:center}.bbpwa-sh{border-radius:28px;border-bottom:1px solid #2A2E48}}" +
    ".bbpwa-sh h2{margin:0 0 4px;font:700 20px/1.3 var(--display,system-ui),sans-serif}.bbpwa-sh ol{margin:14px 0 18px;padding:0;list-style:none;display:grid;gap:10px;counter-reset:s}" +
    ".bbpwa-sh li{counter-increment:s;display:flex;gap:12px;align-items:center;padding:10px 12px;border-radius:16px;background:#0B0D1A;border:1px solid #2A2E48}" +
    ".bbpwa-sh li::before{content:counter(s);flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:999px;background:#2A45FF;color:#fff;font:700 14px var(--display,system-ui),sans-serif}" +
    ".bbpwa-sh svg{width:22px;height:22px;vertical-align:-5px;color:#B9A6FF}.bbpwa-sh .en{display:block;color:#B4B6D6;font-size:13px}" +
    ".bbpwa-ok{width:100%;min-height:52px;border:0;border-radius:999px;background:#D4FF2E;color:#07080F;font:700 17px var(--display,system-ui),sans-serif;cursor:pointer}";
  document.head.appendChild(css);
  if (standalone()) document.documentElement.classList.add("bb-app");

  if (ON && "serviceWorker" in navigator && location.protocol === "https:") {
    addEventListener("load", function () { navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(function () { }); });
  }

  // ---------- ปุ่มติดตั้ง (เฉพาะหน้าแรก · ไม่ตื๊อ: ปิดแล้วเงียบ 2 วัน · ติดตั้งแล้ว/เปิดในแอป = ไม่แสดง) ----------
  var ua = navigator.userAgent || "";
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var inApp = /\bLine\/|FBAN|FBAV|Instagram|MicroMessenger|TikTok|BytedanceWebview/i.test(ua);
  var deferred = null, shown = false;
  var isHub = function () { return !!document.getElementById("shelves") && location.pathname === "/"; };
  var quiet = function () { return standalone() || get(KEY_DONE) || (+get(KEY_DISMISS) || 0) > Date.now() - 2 * DAY; };
  var en = function () { return (document.documentElement.lang || "th").slice(0, 2) === "en"; };
  var mark = (document.querySelector(".brand img") || {}).src || "/icon-192.png";

  function banner() {
    if (shown || !isHub() || quiet()) return;
    var main = document.getElementById("main"); if (!main) return;
    shown = true;
    var E = en(), d = document.createElement("section");
    d.className = "bbpwa"; d.id = "bb-install"; d.setAttribute("aria-label", E ? "Install app" : "ติดตั้งแอป");
    d.innerHTML = '<img alt="" width="40" height="40"><p><b></b><small></small></p><button type="button" class="bbpwa-go"></button><button type="button" class="bbpwa-x"><span aria-hidden="true">×</span></button>';
    d.querySelector("img").src = mark;
    d.querySelector("b").textContent = E ? "Get the Beepbloom app" : "ติดตั้ง Beepbloom เป็นแอป";
    d.querySelector("small").textContent = E ? "Opens from your home screen, full screen. Some games work offline." : "เปิดจากหน้าจอโฮมได้ทันที เต็มจอ บางเกมเล่นได้แม้ไม่มีเน็ต";
    d.querySelector(".bbpwa-go").textContent = E ? "Install app" : "ติดตั้งแอป";
    d.querySelector(".bbpwa-x").setAttribute("aria-label", E ? "Not now" : "ไว้ทีหลัง");
    d.querySelector(".bbpwa-go").onclick = install;
    d.querySelector(".bbpwa-x").onclick = function () { set(KEY_DISMISS, String(Date.now())); hide(); };
    // ห่อด้วย .wrap ของหน้าแรก = ระยะขอบซ้ายขวา/ความกว้างเท่าเนื้อหาส่วนอื่น (เดิมชิดขอบจอ)
    var w = document.createElement("div"); w.className = "wrap bbpwa-w"; w.id = "bb-install-w"; w.appendChild(d);
    main.insertBefore(w, main.firstChild);
  }
  function hide() { var w = document.getElementById("bb-install-w"); if (w) w.remove(); var d = document.getElementById("bb-install"); if (d) d.remove(); }
  function install() {
    if (deferred) {
      var p = deferred; deferred = null;
      p.prompt();
      (p.userChoice || Promise.resolve({})).then(function (c) {
        if (c && c.outcome === "accepted") { set(KEY_DONE, "1"); hide(); } else { set(KEY_DISMISS, String(Date.now())); hide(); }
      });
      return;
    }
    if (ios) iosSheet();
  }
  var SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  var ADD = window.BB_ICONS && BB_ICONS["add-home"] ? '<img src="' + BB_ICONS["add-home"] + '" alt="" width="22" height="22" aria-hidden="true" style="vertical-align:-5px">' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  function iosSheet() {
    var E = en(), o = document.createElement("div"), last = document.activeElement;
    o.className = "bbpwa-ovl"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-labelledby", "bbpwa-h");
    var step = function (th, enT) { return "<li><span>" + (E ? enT : th) + '<span class="en">' + (E ? th : enT) + "</span></span></li>"; };
    o.innerHTML = '<div class="bbpwa-sh"><h2 id="bbpwa-h">' + (E ? "Add Beepbloom to your Home Screen" : "เพิ่ม Beepbloom ไว้บนหน้าจอโฮม") + "</h2><ol>" +
      (inApp ? step("แตะ ⋯ หรือ ⋮ แล้วเลือก “เปิดใน Safari” / “เปิดในเบราว์เซอร์”", "Tap ⋯ or ⋮ and choose “Open in Safari” / “Open in browser”") : "") +
      step("แตะปุ่มแชร์ " + SHARE + " ที่แถบล่าง (iPhone) หรือมุมขวาบน (iPad)", "Tap Share " + SHARE + " in the bottom bar (iPhone) or top right (iPad)") +
      step("เลื่อนลงแล้วเลือก “เพิ่มไปยังหน้าจอโฮม” " + ADD, "Scroll down and choose “Add to Home Screen” " + ADD) +
      step("แตะ “เพิ่ม” มุมขวาบน แล้วเปิด Beepbloom จากหน้าจอโฮมได้เลย", "Tap “Add” at the top right, then open Beepbloom from your Home Screen") +
      '</ol><button type="button" class="bbpwa-ok">' + (E ? "Got it" : "เข้าใจแล้ว") + "</button></div>";
    var close = function () { o.remove(); document.removeEventListener("keydown", esc); try { last && last.focus(); } catch (e) { } };
    var esc = function (ev) { if (ev.key === "Escape") close(); };
    o.addEventListener("click", function (ev) { if (ev.target === o) close(); });
    o.querySelector(".bbpwa-ok").onclick = close;
    document.addEventListener("keydown", esc);
    document.body.appendChild(o);
    o.querySelector(".bbpwa-ok").focus();
  }
  window.bbInstall = { open: install, howto: iosSheet, ios: ios, canPrompt: function () { return !!deferred; } };

  addEventListener("beforeinstallprompt", function (ev) {
    ev.preventDefault(); deferred = ev;
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", banner); else banner();
  });
  addEventListener("appinstalled", function () { set(KEY_DONE, "1"); deferred = null; hide(); });
  // iOS ไม่มี beforeinstallprompt: แสดงปุ่มแล้วเปิดคำแนะนำแทน
  if (ios && !standalone()) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", banner); else banner(); }
  // ---------- ป้าย "เล่นออฟไลน์" ข้างปุ่มกลับหน้าแรก (เฉพาะเกมใน OFFLINE_GAMES ของ build.py) ----------
  var OFF = __OFFLINE__, path = location.pathname.replace(/\.html$|\/$/, "");
  function offTag() {
    if (OFF.indexOf(path) < 0) return;
    var t = document.getElementById("bb-off"), E = en();
    if (!t) {
      var hb = document.querySelector(".hubback"); if (!hb || !hb.parentNode) return;
      t = document.createElement("span"); t.id = "bb-off"; t.className = "bbpwa-off";
      hb.parentNode.insertBefore(t, hb.nextSibling);
    }
    t.textContent = E ? "Plays offline" : "เล่นออฟไลน์";
    t.title = E ? "Open it once, then it works without internet" : "เปิดครั้งแรกแล้ว เล่นต่อได้แม้ไม่มีเน็ต";
    fitOff();
  }
  // แถบบนแคบจนล้น (เช่นจอมือถือที่มีปุ่มเยอะ): ย้ายป้ายลงไปใต้ปุ่มหน้าแรก แทนที่จะดันปุ่มอื่นตกจอ
  function fitOff() {
    var t = document.getElementById("bb-off"), bar = t && t.parentNode; if (!bar) return;
    t.classList.remove("low"); bar.classList.remove("bbpwa-offbar");
    var q = t.getBoundingClientRect(), hit = q.width ? document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2) : t;
    // ล้นแถบ หรือมีอย่างอื่นทับ (เช่นเมนูลอยของ Typing Sprout บนจอกว้าง)
    if (bar.scrollWidth > bar.clientWidth + 1 || (hit && !t.contains(hit))) {
      var hb = document.querySelector(".hubback"), pr = bar.getBoundingClientRect(), r = hb.getBoundingClientRect();
      if (getComputedStyle(bar).position === "static") bar.classList.add("bbpwa-offbar");
      t.classList.add("low"); t.style.left = Math.round(r.left - pr.left + 6) + "px"; t.style.top = Math.round(r.bottom - pr.top + 2) + "px";
    }
  }
  addEventListener("resize", fitOff);
  css.textContent += ".bbpwa-off{flex:none;align-self:center;margin:0 6px 0 8px;padding:3px 9px 3px 8px;border-radius:999px;border:1px solid rgba(212,255,46,.35);background:rgba(212,255,46,.08);color:#D4FF2E;font:600 12px/1.3 var(--body,system-ui),sans-serif;white-space:nowrap;pointer-events:auto;cursor:default}" +
    ".bbpwa-off::before{content:'';display:inline-block;width:6px;height:6px;margin-right:5px;border-radius:50%;background:#D4FF2E;vertical-align:1px}" +
    "@media (max-width:420px){.bbpwa-off{margin:0 4px 0 6px;padding:2px 7px;font-size:11px}.bbpwa-off::before{display:none}}" +
    ".bbpwa-off.low{position:absolute;margin:0;z-index:4;background:#11131F}.bbpwa-offbar{position:relative}";
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", offTag); else offTag();
  addEventListener("load", function () { offTag(); setTimeout(fitOff, 800); });
  // ภาษาเปลี่ยน (ปุ่ม ไทย/EN บนหน้าแรก): สร้างแบนเนอร์ใหม่ให้ข้อความตรงภาษา
  try { new MutationObserver(function () { offTag(); if (document.getElementById("bb-install")) { hide(); shown = false; banner(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] }); } catch (e) { }
})();
