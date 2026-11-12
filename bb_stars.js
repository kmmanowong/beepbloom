// ดาวมุก Beepbloom (assets/stars) สุ่มประกอบหน้าเกม · ชุดดาวเลือกตามธีมเกม (build.py: STAR_POOLS) → window.BB_STARS = {p:[url], r:[url]}
// 1) สติกเกอร์ดาวแปะมุมปกเกม (img.gcover)  2) ดาวบนการ์ดสรุปผล (.bbr-hero · ใช้ชุดถ้วย/มงกุฎ)  3) แถวดาวในส่วน "เกี่ยวกับ" ท้ายหน้า
// ทั้งหมดเป็นภาพประกอบ (aria-hidden) · ไม่บังปุ่ม (pointer-events:none) · ปิดแอนิเมชันเมื่อผู้ใช้ลดการเคลื่อนไหว
(function () {
  var S = window.BB_STARS; if (!S || !S.p || !S.p.length) return;
  var pick = function (a, n) { a = a.slice(); for (var k = a.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)), t = a[k]; a[k] = a[j]; a[j] = t; } return a.slice(0, n || 1); };
  var img = function (u, cls) { var i = document.createElement("img"); i.src = u; i.alt = ""; i.className = "bbst " + cls; i.width = 160; i.height = 160; i.decoding = "async"; i.setAttribute("aria-hidden", "true"); return i; };
  var st = document.createElement("style");
  st.textContent = ".bbst{pointer-events:none;user-select:none;filter:drop-shadow(0 8px 14px rgba(0,0,0,.4))}" +
    ".bbst-covw{position:relative;width:100%;height:0;margin-left:auto;margin-right:auto;align-self:center;overflow:visible;z-index:3}" +
    ".bbst-cov{position:absolute;right:-8px;bottom:-22px;width:clamp(56px,14vw,92px);height:auto;z-index:3;animation:bbstBob 3.4s ease-in-out infinite}" +
    ".bbst-res{position:absolute;top:8px;right:8px;width:clamp(48px,12vw,72px);height:auto;z-index:2;animation:bbstPop .6s cubic-bezier(.2,1.6,.4,1) .4s both,bbstBob 3.4s ease-in-out 1s infinite}" +
    ".bbst-row{display:flex;justify-content:center;gap:10px;margin:0 0 6px}.bbst-row .bbst{width:58px;height:auto;animation:bbstBob 3.4s ease-in-out infinite}" +
    ".bbst-row .bbst:nth-child(2){animation-delay:-1.1s}.bbst-row .bbst:nth-child(3){animation-delay:-2.2s}" +
    "@keyframes bbstBob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-6px) rotate(4deg)}}" +
    "@keyframes bbstPop{0%{transform:scale(0) rotate(-30deg);opacity:0}100%{transform:none;opacity:1}}" +
    "@media (prefers-reduced-motion:reduce){.bbst{animation:none!important}}";
  document.head.appendChild(st);
  // แถบสูง 0 วางต่อท้ายปก กว้างเท่าปก (ตามขนาดจริง) → ดาวยื่นขึ้นไปทับมุมขวาล่างของปก
  function onCover(c) {
    if (c.dataset.bbst) return; c.dataset.bbst = "1"; if (!c.parentElement) return;
    var w = document.createElement("div"); w.className = "bbst-covw"; w.setAttribute("aria-hidden", "true"); w.appendChild(img(pick(S.p)[0], "bbst-cov"));
    var fit = function () { var r = c.getBoundingClientRect(); w.style.maxWidth = (r.width || c.clientWidth) + "px"; w.style.marginTop = -parseFloat(getComputedStyle(c).marginBottom || 0) + "px"; };
    c.insertAdjacentElement("afterend", w); fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(c); else window.addEventListener("resize", fit);
  }
  function onHero(h) {
    if (h.dataset.bbst) return; h.dataset.bbst = "1"; if (getComputedStyle(h).position === "static") h.style.position = "relative";
    h.appendChild(img(pick(S.r && S.r.length ? S.r : S.p)[0], "bbst-res"));
  }
  function scan(root) {
    (root.querySelectorAll ? root : document).querySelectorAll("img.gcover").forEach(onCover);
    (root.querySelectorAll ? root : document).querySelectorAll(".bbr-hero").forEach(onHero);
  }
  function about() {
    var a = document.querySelector(".bb-about"); if (!a || a.querySelector(".bbst-row")) return;
    var row = document.createElement("div"); row.className = "bbst-row"; row.setAttribute("aria-hidden", "true");
    pick(S.p, 3).forEach(function (u) { row.appendChild(img(u, "")); }); a.insertBefore(row, a.firstChild);
  }
  function boot() {
    scan(document); about();
    new MutationObserver(function (ms) { for (var k = 0; k < ms.length; k++) for (var j = 0; j < ms[k].addedNodes.length; j++) { var n = ms[k].addedNodes[j]; if (n.nodeType === 1) { if (n.matches && (n.matches("img.gcover") || n.matches(".bbr-hero"))) scan(n.parentElement || document); else scan(n); } } })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
