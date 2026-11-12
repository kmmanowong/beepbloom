// Beepbloom · ชื่อผู้เล่น (ใช้ร่วมทุกเกม) — ป้ายชื่อบนแถบบน + แผ่นแก้ชื่อ
// ใช้คีย์ esqName เดียวกับทุกเกม · ถ้าเข้าสู่ระบบอยู่ บันทึกเป็นชื่อเล่นในบัญชีด้วย
(() => {
  if (window.BBName) return;
  const KEY = "esqName";
  const get = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return typeof v === "string" ? v : ""; } catch (e) { return ""; } };
  const put = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  const clean = s => [...String(s || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim()].slice(0, 20).join("");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const th = () => (document.documentElement.lang || "th").startsWith("th");
  const T = (a, b) => th() ? a : b;
  const auth = () => window.BBAuth && BBAuth.state === "authenticated" && BBAuth.user && BBAuth.user.user ? BBAuth.user.user : null;
  const current = () => { const u = auth(); return u && u.nickname ? u.nickname : clean(get()); };
  function randomName() {
    try {
      if (typeof ANIMALS !== "undefined" && typeof ADJS !== "undefined") {
        for (let k = 0; k < 30; k++) { const a = ANIMALS[Math.floor(Math.random() * ANIMALS.length)], d = ADJS[Math.floor(Math.random() * ADJS.length)];
          const n = th() ? a[0] + " " + a[1] + d[0] : a[0] + " " + d[1] + " " + a[2]; if ([...n].length <= 20) return n; }
      }
    } catch (e) {}
    const A = th() ? ["แมวเหมียว", "เป็ดน้อย", "แพนด้า", "นกฮูก", "กบกระโดด", "จิ้งจอก"] : ["Kitty", "Duckling", "Panda", "Owl", "Frog", "Fox"];
    return A[Math.floor(Math.random() * A.length)] + " " + (10 + Math.floor(Math.random() * 90));
  }
  // ---------- สไตล์ (ใช้ตัวแปรสีของแต่ละเกม ถ้าไม่มีใช้ค่าสำรอง) ----------
  const css = `.bbn-chip{display:inline-flex;align-items:center;gap:8px;min-height:44px;max-width:210px;padding:0 14px 0 5px;border-radius:999px;border:1px solid var(--line,#2b2f55);background:var(--surface,#12152a);color:var(--fg,var(--text-primary,#f6f3ff));font:600 14px var(--display,system-ui),sans-serif;cursor:pointer}
.bbn-chip .av{width:34px;height:34px;flex:none;border-radius:50%;display:grid;place-items:center;background:linear-gradient(140deg,#a97bff,#ff86cf);color:#1b0b35;font-size:17px;line-height:1}
.bbn-chip .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.bbn-chip.bbn-empty .nm{color:var(--accent-yellow,#ffd23f)}
.bbn-chip:focus-visible{outline:2px solid var(--accent-cyan,#86e3ff);outline-offset:2px}
.bbn-chip[hidden]{display:none}
@media (max-width:520px){.bbn-chip{padding:0 4px;max-width:none}.bbn-chip .nm{display:none}}
@media (min-width:1024px) and (max-width:1439px){.bbn-chip{max-width:170px}}
.bbn-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(5,6,14,.66);display:grid;place-items:end center;padding:0}
@media (min-width:600px){.bbn-ov{place-items:center;padding:24px}}
.bbn-sh{width:min(100%,460px);box-sizing:border-box;background:#141734;color:#f6f3ff;border:1px solid #2b2f55;border-radius:24px 24px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom,0px));font-family:var(--body,system-ui),sans-serif;box-shadow:0 -20px 60px rgba(0,0,0,.5)}
@media (min-width:600px){.bbn-sh{border-radius:24px}}
.bbn-sh h2{margin:0 0 4px;font:700 21px var(--display,system-ui),sans-serif}
.bbn-sh p{margin:0 0 14px;color:#b9b3d9;font-size:14px;line-height:1.5}
.bbn-row{display:flex;gap:8px}
.bbn-row input{flex:1;min-width:0;min-height:48px;border-radius:14px;border:1.5px solid #3a3f72;background:#0d1020;color:#f6f3ff;padding:0 14px;font:500 17px var(--body,system-ui),sans-serif}
.bbn-row input:focus{outline:none;border-color:#86e3ff}
.bbn-b{min-height:48px;border-radius:14px;border:1.5px solid #3a3f72;background:#1a1d38;color:#f6f3ff;font:600 15px var(--display,system-ui),sans-serif;padding:0 14px;cursor:pointer}
.bbn-b.pri{background:#ffd23f;border-color:#ffd23f;color:#1b0b35;flex:1}
.bbn-msg{min-height:20px;margin:8px 2px 4px;color:#ff86a8;font-size:13.5px}
.bbn-bar{display:flex;gap:8px;margin-top:6px}`;
  function style() { if (document.getElementById("bbn-css")) return; const s = document.createElement("style"); s.id = "bbn-css"; s.textContent = css; document.head.appendChild(s); }
  // ---------- ป้ายชื่อ ----------
  const chips = new Set();
  function render() {
    const n = current(), u = auth();
    chips.forEach(b => {
      if (!b.isConnected) { chips.delete(b); return; }
      b.hidden = !!u;   // เข้าสู่ระบบแล้ว: ป้ายบัญชี (#acct) แสดงชื่อเล่นอยู่แล้ว ไม่ต้องซ้ำ
      b.classList.toggle("bbn-empty", !n);
      const av = u && u.avatar ? u.avatar : n ? [...n][0] : "?";
      b.innerHTML = `<span class="av" aria-hidden="true">${esc(av)}</span><span class="nm">${esc(n || T("ตั้งชื่อผู้เล่น", "Set your name"))}</span>`;
      b.setAttribute("aria-label", n ? T("ชื่อผู้เล่น: ", "Player name: ") + n + T(" (แตะเพื่อแก้)", " (tap to edit)") : T("ตั้งชื่อผู้เล่น", "Set your name"));
    });
  }
  function mount(slot) {
    style();
    const b = document.createElement("button"); b.type = "button"; b.className = "bbn-chip"; b.onclick = () => open();
    slot.parentNode.insertBefore(b, slot); chips.add(b); render();
  }
  // ---------- แผ่นแก้ชื่อ ----------
  function open(o = {}) {
    style();
    return new Promise(res => {
      const prev = document.activeElement, u = auth();
      const ov = document.createElement("div"); ov.className = "bbn-ov";
      ov.innerHTML = `<div class="bbn-sh" role="dialog" aria-modal="true" aria-labelledby="bbn-h"><h2 id="bbn-h">${esc(T("ชื่อผู้เล่น", "Player name"))}</h2>
        <p>${esc(u ? T("ชื่อนี้ใช้ในตารางอันดับและห้องดวลทุกเกม และบันทึกในบัญชีของคุณ", "Used on every leaderboard and duel room, and saved to your account.") : T("ใช้ชื่อเดียวกันในตารางอันดับและห้องดวลทุกเกม ใช้ชื่อเล่นหรือนามแฝงได้ ไม่ต้องใช้ชื่อจริง", "Used on every leaderboard and duel room. A nickname is fine, no real name needed."))}</p>
        <label class="bbn-row"><span style="position:absolute;left:-9999px">${esc(T("ชื่อผู้เล่น", "Player name"))}</span><input id="bbn-in" maxlength="20" autocomplete="off" spellcheck="false" enterkeyhint="done"><button class="bbn-b" type="button" id="bbn-r" aria-label="${esc(T("สุ่มชื่อ", "Random name"))}">🎲</button></label>
        <div class="bbn-msg" id="bbn-m" role="alert"></div>
        <div class="bbn-bar"><button class="bbn-b pri" type="button" id="bbn-ok">${esc(T("บันทึกชื่อ", "Save name"))}</button><button class="bbn-b" type="button" id="bbn-x">${esc(T("ปิด", "Close"))}</button></div></div>`;
      document.body.appendChild(ov);
      const inp = ov.querySelector("#bbn-in"), msg = ov.querySelector("#bbn-m");
      inp.value = current() || (o.suggest ? randomName() : "");
      setTimeout(() => { inp.focus(); inp.select(); }, 30);
      let done = false;
      const close = v => { if (done) return; done = true; document.removeEventListener("keydown", key); ov.remove(); try { prev && prev.focus({ preventScroll: true }); } catch (e) {} res(v); };
      const key = e => { if (e.key === "Escape") close(null); if (e.key === "Tab") { const f = [...ov.querySelectorAll("input,button")]; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } };
      document.addEventListener("keydown", key);
      ov.addEventListener("click", e => { if (e.target === ov) close(null); });
      ov.querySelector("#bbn-r").onclick = () => { inp.value = randomName(); inp.focus(); };
      ov.querySelector("#bbn-x").onclick = () => close(null);
      const save = async () => {
        const v = clean(inp.value);
        if ([...v].length < 2) { msg.textContent = T("ใส่ชื่ออย่างน้อย 2 ตัวอักษร", "Use at least 2 characters"); inp.focus(); return; }
        if (auth() && window.BBAuth && BBAuth.api) {
          const btn = ov.querySelector("#bbn-ok"); btn.disabled = true;
          try { await BBAuth.api("/api/profile", { method: "POST", body: JSON.stringify({ nickname: v }) }); if (BBAuth.refreshUser) await BBAuth.refreshUser(); }
          catch (e) { btn.disabled = false; msg.textContent = e && e.code === "name_bad" ? T("ใช้ชื่อนี้ไม่ได้ ลองชื่ออื่นนะ", "That name can't be used. Try another.") : T("บันทึกไม่สำเร็จ ลองอีกครั้ง", "Couldn't save. Try again."); return; }
        }
        put(v); render();
        try { window.dispatchEvent(new CustomEvent("beepbloom:name", { detail: { name: v } })); } catch (e) {}
        close(v);
      };
      ov.querySelector("#bbn-ok").onclick = save;
      inp.addEventListener("keydown", e => { if (e.key === "Enter") save(); });
    });
  }
  window.BBName = { get: current, open, render };
  addEventListener("storage", e => { if (e.key === KEY) render(); });
  addEventListener("beepbloom:synced", render);
  { let n = 0; const w = () => { if (window.BBAuth) BBAuth.subscribe(render); else if (n++ < 60) setTimeout(w, 100); }; w(); }
  // สลับภาษาในเกม → ข้อความบนป้ายเปลี่ยนตาม
  try { new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] }); } catch (e) {}
  const boot = () => { const slot = document.getElementById("acct"); if (slot && slot.closest("header")) mount(slot); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
