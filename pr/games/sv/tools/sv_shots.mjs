// สลาฟ · ภาพหน้าจอช่วงเกมหลัก × ทุกขนาดจอ (ตรวจไพ่ใหญ่ ไม่โดนตัด ไม่ล้น) → <โฟลเดอร์>/sv-<ช่วง>-<จอ>.png
// ใช้เซิร์ฟเวอร์จริงในเครื่อง (/api/pr) · ห้อง 8 คน (สูงสุด) · ดัดแปลงจาก pr/games/ck/tools/ck_shots.mjs (แช่สถานะไว้ ไม่ให้เวลาหมดระหว่างถ่าย)
// รัน: node pr/games/sv/tools/sv_shots.mjs [โฟลเดอร์] [http://localhost:8791]   · SV_SIZES=phone,tv1080 เลือกขนาด · SV_N=6 จำนวนคน
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const core = require(join(dirname(fileURLToPath(import.meta.url)), "..", "sv_core.js"))();
const OUT = process.argv[2] || join(tmpdir(), "sv-shots");
const ORIGIN = (process.argv[3] || "http://localhost:8791").replace(/\/+$/, "");
const PAGE = ORIGIN + "/games/slave-cards?lang=th";
const CHROME = [String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`, String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, "/usr/bin/google-chrome"].find(existsSync);
const SIZES = [
  { n: "phone", w: 390, h: 844, dpr: 2, m: true }, { n: "phone-land", w: 844, h: 390, dpr: 2, m: true },
  { n: "ipad", w: 1024, h: 768, dpr: 1, m: true }, { n: "desktop", w: 1440, h: 900, dpr: 1, m: false },
  { n: "tv720", w: 1280, h: 720, dpr: 1, m: false, scr: true }, { n: "tv1080", w: 1920, h: 1080, dpr: 1, m: false, scr: true }, { n: "tv4k", w: 3840, h: 2160, dpr: 1, m: false, scr: true },
];
const ONLY = process.env.SV_SIZES ? process.env.SV_SIZES.split(",") : null;
const NP = +(process.env.SV_N || 8);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async (p, b) => { const r = await fetch(ORIGIN + p, b ? { method: "POST", headers: { "content-type": "application/json", origin: ORIGIN }, body: JSON.stringify(b) } : {}); const j = await r.json(); if (j.error) throw new Error(p + " " + j.error); return j; };
mkdirSync(OUT, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
// โปรไฟล์ Chrome ชั่วคราว (SV_TMP เลือกไดรฟ์ได้ ถ้า C: เต็ม) · ลบทิ้งตอนจบ
const PROF = mkdtempSync(join(process.env.SV_TMP || tmpdir(), "sv-shot-"));
const proc = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${PROF}`, "about:blank"], { stdio: "ignore" });
try {
  for (let i = 0; i < 50; i++) { try { await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; } catch { await sleep(200); } }
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(tabs.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const wait = new Map();
  ws.addEventListener("message", ev => { const m = JSON.parse(ev.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async expr => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  await send("Page.enable");

  const room = await api("/api/pr/rooms", { game: "sv", lang: "th", o: { rounds: 2, sip: true } });
  const code = room.code, hk = room.hostKey, names = ["ขุนแผน", "พิมพิลาไลย", "ศรีปราชญ์", "Alexandra", "นายมั่น", "ทองประศรี", "Bob", "เจ้าเงาะผู้ยิ่งใหญ่"].slice(0, NP), pids = [];
  for (const n of names) pids.push((await api("/api/pr/join", { code, name: n })).pid);
  const state = pid => api(`/api/pr/state?code=${code}${pid ? "&pid=" + pid : ""}`);
  const host = act => api("/api/pr/host", { code, key: hk, act });
  // ถ่ายจากสถานะที่เก็บไว้ · i = ผู้เล่น (−1 = จอใหญ่) · ms = รอก่อนถ่าย (ถ่ายกลางแอนิเมชันซูมได้) · pick = แตะไพ่ก่อนถ่าย
  async function view(i, size, tag, frozen, ms = 2600, pick = 0) {
    await send("Emulation.setDeviceMetricsOverride", { width: size.w, height: size.h, deviceScaleFactor: size.dpr, mobile: size.m });
    await send("Emulation.setTouchEmulationEnabled", { enabled: size.m });
    await send("Page.navigate", { url: PAGE }); await sleep(700);
    await js(`(()=>{ROOMS.put(${JSON.stringify(code)},${JSON.stringify(i >= 0 ? { pid: pids[i], name: names[i], hk: i === 0 ? hk : null } : { hk })});return 1})()`);
    await send("Page.navigate", { url: PAGE + "&room=" + code + (i < 0 ? "&screen=1" : "") });
    await js(`new Promise(r=>{let n=0;(function t(){if((window.S&&S.st)||++n>60)return r(1);setTimeout(t,150)})()})`);
    await js(`new Promise(r=>{const im=[...document.images];Promise.all(im.map(x=>x.complete?1:new Promise(q=>{x.onload=x.onerror=q}))).then(()=>r(1));setTimeout(()=>r(1),2500)})`);
    await js(`(()=>{const f=${JSON.stringify(frozen)};stopPoll();const now=Date.now()+(S.off||0);if(f.end)f.end=now+Math.max(6000,f.end-f.now);f.now=now;S.key="";apply(f);return 1})()`);
    if (pick) await js(`(()=>{const b=[...document.querySelectorAll('#sv-hand .sv-c:not([disabled])')];if(b[0])b[0].click();return b.length})()`);
    await sleep(ms);
    await js(`document.querySelectorAll('.bbcfg,.bbpop').forEach(e=>e.remove());scrollTo(0,0);1`);
    const full = !size.scr && i >= 0;
    let clip;
    if (full) { const lm = await send("Page.getLayoutMetrics"); const h = Math.min(6000, Math.ceil(lm.result.cssContentSize.height)); clip = { x: 0, y: 0, width: size.w, height: h, scale: 1 }; }
    const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!full, ...(clip ? { clip } : {}) });
    writeFileSync(join(OUT, `sv-${tag}-${size.n}.png`), Buffer.from(r.result.data, "base64"));
    // ตรวจ: ที่นั่ง/ไพ่หลุดกรอบโต๊ะ · ข้อความล้น · เลื่อนแนวนอน · จอใหญ่ต้องไม่เลื่อนแนวตั้ง
    const bad = await js(`(()=>{const o=[],f=document.getElementById('sv-felt');if(f){const b=f.getBoundingClientRect();f.querySelectorAll('.sv-seat,.sv-top .sv-k,.sv-line').forEach(e=>{const r=e.getBoundingClientRect();if(r.left<b.left-2||r.right>b.right+2||r.top<b.top-2||r.bottom>b.bottom+2)o.push('out:'+e.className+(e.dataset.p||''))});const S=[...f.querySelectorAll('.sv-seat')].map(e=>e.getBoundingClientRect());for(let a=0;a<S.length;a++)for(let c=a+1;c<S.length;c++){const x=S[a],y=S[c];if(x.left<y.right-1&&y.left<x.right-1&&x.top<y.bottom-1&&y.top<x.bottom-1)o.push('overlap '+a+'/'+c)}
      const m=f.querySelector('.sv-ctr').getBoundingClientRect();f.querySelectorAll('.sv-seat').forEach((e,k)=>{const r=e.getBoundingClientRect();if(r.left<m.right-1&&m.left<r.right-1&&r.top<m.bottom-1&&m.top<r.bottom-1)o.push('seat-on-mid '+k)});const k0=f.querySelector('.sv-top .sv-k');if(k0)o.push('cardH='+Math.round(k0.getBoundingClientRect().height)+'/'+innerHeight)}
      const sm=document.querySelector('.scr-main');if(sm&&sm.scrollHeight>sm.clientHeight+2)o.push('scr-main overflow '+sm.scrollHeight+'>'+sm.clientHeight);
      document.querySelectorAll('.sv-seat .nm,.sv-line,.sv-tile b').forEach(e=>{if(e.scrollWidth>e.clientWidth+2&&!e.closest('.sv-seat'))o.push('trunc:'+e.className)});
      const h=document.getElementById('sv-hand');if(h){const c=h.querySelector('.sv-c');if(c)o.push('handW='+Math.round(c.getBoundingClientRect().width)+' handH='+h.offsetHeight)}
      if(document.documentElement.scrollWidth>innerWidth+2)o.push('hscroll '+document.documentElement.scrollWidth);return o.join(' | ')})()`);
    console.log(tag, size.n, bad);
  }
  const SNAP = [];   // [tag, i, state, ms, pick]
  const snap = async (tag, i, ms, pick, st) => SNAP.push([tag, i, st || await state(i >= 0 ? pids[i] : null), ms, pick]);
  // เลือกการเดิน: เปิดกอง = คู่เล็กสุด (ถ้ามี) ไม่งั้นใบเล็กสุด · ต่อกอง = ชุดเล็กสุดที่ชนะได้ · ไม่มี = ผ่าน
  const pickMove = v => {
    const h = v.hand.map(core.id); if (v.ph === "give") return h.slice(0, v.need);
    const ps = core.plays({ hands: [h], top: v.top ? v.top.map(core.id) : null }, 0);
    if (!v.top) return ps.find(p => p.length === 2) || [h[0]];
    return ps.length ? ps[0] : [];
  };
  const settle = async () => { for (let k = 0; k < 80; k++) { const st = await state(pids[0]); if (st.ph === "move" || st.ph === "end") return st; if (st.ph === "reveal" && st.hold) return st; await sleep(200); } return state(pids[0]); };
  // เดินหนึ่งตา (ทุกคนใน who) แล้วคืนสถานะช่วงเฉลยของจอใหญ่ + ผู้เล่น
  const step = async () => {
    const st = await settle(); if (st.ph !== "move") return null;
    for (const i of st.who) { const s = await state(pids[i]); await api("/api/pr/move", { code, pid: pids[i], n: s.n, m: pickMove(s.view) }); }
    for (let k = 0; k < 40; k++) { const tv = await state(null); if (tv.ph === "reveal") return { tv, n: tv.n }; await sleep(80); }
    return null;
  };

  await host("start"); await sleep(4200); let st = await settle();
  const c0 = st.who[0];
  await snap("lead", c0, 1200, 1); await snap("lead-tv", -1, 1200);
  let got = { pair: 0, pass: 0, clear: 0, mid: 0 };
  for (let g = 0; g < 400; g++) {
    const r = await step(); if (!r) { st = await settle(); if (st.ph === "reveal" && st.hold) break; if (st.ph === "end") break; continue; }
    const ev = r.tv.view.ev || {};
    if (ev.end) { await snap("end-tv", -1, 2600, 0, r.tv); await snap("end", ev.end.out[0], 2600, 0); break; }
    if (!got.pair && ev.c && ev.c.length >= 2 && !ev.clear) { got.pair = 1; await snap("zoom-tv", -1, 650, 0, r.tv); await snap("reveal-tv", -1, 2600, 0, r.tv); await snap("reveal", (r.tv.view.cur), 2600, 0); }
    else if (!got.pass && ev.pass && !ev.clear && g > 4) { got.pass = 1; await snap("pass-tv", -1, 1200, 0, r.tv); }
    else if (!got.clear && ev.clear) { got.clear = 1; await snap("clear-tv", -1, 900, 0, r.tv); }
    if (!got.mid && g > 10) { const s = await settle(); if (s.ph === "move" && (s.view.pile || []).length >= 2) { got.mid = 1; const w = s.who[0]; await snap("move", w, 1200, 1); await snap("move-tv", -1, 1200); } }
  }
  // รอบ 2: แลกไพ่
  await host("next"); await sleep(600); st = await settle();
  if (st.ph === "move" && st.view.ph === "give") { const k = st.who[0]; await snap("give", k, 1200, 1); await snap("give-tv", -1, 1200); }
  console.log("snaps:", SNAP.map(s => s[0]).join(" "));
  for (const [tag, i, f, ms, pick] of SNAP) for (const s of SIZES) { if (ONLY && !ONLY.includes(s.n)) continue; if (s.scr ? i !== -1 : i === -1) continue; await view(i, s, tag, f, ms, pick); }
  ws.close();
} finally { proc.kill(); await sleep(800); try { rmSync(PROF, { recursive: true, force: true }); } catch {} }
