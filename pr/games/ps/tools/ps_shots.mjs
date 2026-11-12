// ผสมสิบ · ภาพหน้าจอทุกช่วงเกม × ทุกขนาดจอ (ตรวจเลย์เอาต์ + ข้อความไม่โดนตัด) → <โฟลเดอร์>/ps-<ช่วง>-<จอ>.png
// ใช้เซิร์ฟเวอร์จริงในเครื่อง (/api/pr) · ห้อง 6 คน (สูงสุด) · เก็บสถานะแต่ละช่วงไว้แล้ววาดซ้ำทุกขนาด (เวลาไม่หมดระหว่างถ่าย)
// รัน: node pr/games/ps/tools/ps_shots.mjs [โฟลเดอร์] [http://localhost:8791] · PS_SIZES=tv1080,phone เลือกบางขนาด
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
const PSG = createRequire(import.meta.url)("../ps_core.js")();

const OUT = process.argv[2] || join(tmpdir(), "ps-shots");
const ORIGIN = (process.argv[3] || "http://localhost:8791").replace(/\/+$/, "");
const PAGE = ORIGIN + "/games/pasom-sip?lang=th";
const CHROME = [String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`, String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, "/usr/bin/google-chrome"].find(existsSync);
const SIZES = [
  { n: "phone", w: 390, h: 844, dpr: 2, m: true }, { n: "phone-land", w: 844, h: 390, dpr: 2, m: true },
  { n: "ipad-land", w: 1024, h: 768, dpr: 1, m: true }, { n: "desktop", w: 1440, h: 900, dpr: 1, m: false },
  { n: "tv720", w: 1280, h: 720, dpr: 1, m: false, scr: true }, { n: "tv1080", w: 1920, h: 1080, dpr: 1, m: false, scr: true }, { n: "tv4k", w: 3840, h: 2160, dpr: 1, m: false, scr: true },
];
const ONLY = process.env.PS_SIZES ? process.env.PS_SIZES.split(",") : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async (p, b) => { const r = await fetch(ORIGIN + p, b ? { method: "POST", headers: { "content-type": "application/json", origin: ORIGIN }, body: JSON.stringify(b) } : {}); const j = await r.json(); if (j.error) throw new Error(p + " " + j.error); return j; };
mkdirSync(OUT, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "ps-shot-"))}`, "about:blank"], { stdio: "ignore" });
try {
  for (let i = 0; i < 50; i++) { try { await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; } catch { await sleep(200); } }
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(tabs.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const wait = new Map();
  ws.addEventListener("message", ev => { const m = JSON.parse(ev.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async expr => (await Promise.race([send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }), sleep(15000).then(() => ({ result: { result: { value: "timeout" } } }))])).result?.result?.value;
  await send("Page.enable");

  const room = await api("/api/pr/rooms", { game: "ps", lang: "th", o: { hands: 2, sip: true } });
  const code = room.code, hk = room.hostKey, names = ["น้องเก่ง", "พี่ต้อม", "มาลีวรรณ", "ขุนแผน", "บัวผัน", "สมชายใจดีมาก"], pids = [];
  for (const n of names) pids.push((await api("/api/pr/join", { code, name: n })).pid);
  const state = pid => api(`/api/pr/state?code=${code}&pid=${pid}`);
  const host = act => api("/api/pr/host", { code, key: hk, act });
  // ถ่าย: เข้าห้องจริงในฐานะผู้เล่น i (−1 = จอใหญ่) · หยุดโพล · วาดสถานะที่เก็บไว้ · at = เวลาที่ถ่าย (ms หลังวาด) · sel = ใบที่เลือกไว้
  async function view(i, size, tag, frozen, at = 2600, sel = null) {
    await send("Emulation.setDeviceMetricsOverride", { width: size.w, height: size.h, deviceScaleFactor: size.dpr, mobile: size.m });
    await send("Emulation.setTouchEmulationEnabled", { enabled: size.m });
    await send("Page.navigate", { url: PAGE }); await sleep(700);
    await js(`(()=>{ROOMS.put(${JSON.stringify(code)},${JSON.stringify(i >= 0 ? { pid: pids[i], name: names[i], hk: i === 0 ? hk : null } : { hk })});return 1})()`);
    await send("Page.navigate", { url: PAGE + "&room=" + code + (i < 0 ? "&screen=1" : "") });
    await js(`new Promise(r=>{let n=0;(function t(){if((window.S&&S.st)||++n>60)return r(1);setTimeout(t,150)})()})`);
        await js(`(()=>{const f=${JSON.stringify(frozen)};stopPoll();const now=Date.now()+(S.off||0);if(f.end)f.end=now+Math.max(8000,f.end-f.now);f.now=now;S.key="";apply(f);${sel != null ? `S.sel=${sel};S.key="";draw();` : ""}return 1})()`);
    await js(`Promise.all([...document.images].map(m=>m.complete?1:new Promise(r=>{m.onload=m.onerror=r;setTimeout(r,3000)})))`);
    // รูปโหลดครบแล้ว วาดซ้ำอีกรอบ ให้แอนิเมชันเฉลยเริ่มใหม่ตรงเวลา at
    await js(`(()=>{S.key="";const f=S.st;apply(JSON.parse(JSON.stringify(f)));${sel != null ? `S.sel=${sel};S.key="";draw();` : ""}return 1})()`);
    await sleep(at);
    await js(`document.querySelectorAll('.bbcfg,.bbpop').forEach(e=>e.remove());1`);
    const full = !size.scr && i >= 0;
    let clip;
    if (full) { const lm = await send("Page.getLayoutMetrics"); const h = Math.min(6000, Math.ceil(lm.result.cssContentSize.height)); clip = { x: 0, y: 0, width: size.w, height: h, scale: 1 }; }
    const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!full, ...(clip ? { clip } : {}) });
    writeFileSync(join(OUT, `ps-${tag}-${size.n}.png`), Buffer.from(r.result.data, "base64"));
    const clipBad = await js(`[...document.querySelectorAll('#v-room *')].filter(e=>{const s=getComputedStyle(e);return (s.overflowY==='hidden'||s.overflow==='hidden')&&e.scrollHeight>e.clientHeight+4&&e.clientHeight>40&&!e.matches('.ps-card,.ps-card *,img,.ps-line')}).map(e=>e.className.toString().slice(0,40)+':'+e.scrollHeight+'>'+e.clientHeight).slice(0,5)`);
    const wide = await js(`document.documentElement.scrollWidth>innerWidth+2?'hscroll '+document.documentElement.scrollWidth:''`);
    const out = size.scr ? await js(`(()=>{const f=document.querySelector('.ps-felt');if(!f)return 'nofelt';const b=f.getBoundingClientRect();const o=[...f.querySelectorAll('.ps-st,.ps-slot,.ps-pairs,.ps-pile')].filter(e=>{const q=e.getBoundingClientRect();return q.bottom>b.bottom+2||q.top<b.top-2||q.right>b.right+2||q.left<b.left-2}).map(e=>e.className);return (b.bottom>innerHeight+1?'felt-below-fold ':'')+(o.length?'outside '+o.join(','):'')})()`) : "";
    console.log(tag, size.n, (clipBad && clipBad.length ? "CLIP " + clipBad.join(" | ") : "") + (wide ? " " + wide : "") + (out ? " " + out : ""));
  }
  const SNAP = [];   // [tag, i, state, at, sel]
  const snap = async (tag, i, at, sel) => SNAP.push([tag, i, await (i >= 0 ? state(pids[i]) : api(`/api/pr/state?code=${code}`)), at, sel]);
  const move = async (i, m) => { const st = await state(pids[i]); await api("/api/pr/move", { code, pid: pids[i], n: st.n, m }); };
  const settle = async () => { for (let k = 0; k < 80; k++) { const st = await state(pids[0]); if (st.ph === "move" || st.ph === "end") return st; if (st.ph === "reveal" && st.hold) await host("next"); await sleep(200); } return state(pids[0]); };

  await host("start"); await sleep(3800); let st = await settle();
  let cur = st.view.cur, nx = (cur + 1) % 6;
  await snap("draw", cur); await snap("wait", nx); await snap("draw-tv", -1);
  await move(cur, 0); await snap("rv-stock-tv", -1, 450);
  st = await settle(); await snap("disc", cur, 600, 2);
  await move(cur, 0); await snap("rv-disc-tv", -1, 900); await snap("rv-disc-end-tv", -1, 2600);
  st = await settle(); cur = st.view.cur;
  await move(cur, 1); const s1 = await state(pids[0]);
  if (s1.ph === "reveal" && !(s1.view.ev && s1.view.ev.end)) { await snap("rv-take-tv", -1, 650); st = await settle(); await snap("disc2-tv", -1); }
  // เล่นต่อจนจบตา (ได้หน้าน็อก)
  for (let g = 0; g < 200; g++) {
    st = await settle(); if (st.ph === "end") break;
    const s0 = await state(pids[0]); if (s0.ph === "reveal" && s0.hold) break;
    const c = st.view.cur; const vv = (await state(pids[c])).view;
    // บอทจากแกนเกม (เห็นแค่มือตัวเอง) จะได้มีคนน็อก
    const hs = []; hs[c] = vv.hand; await move(c, PSG.bot({ ph: vv.ph, hands: hs, disc: vv.disc, jk: vv.jk, stock: Array(vv.stock).fill("x") }, c, Math.random));
    const s2 = await state(pids[0]);
    if (s2.ph === "reveal" && s2.view.ev && s2.view.ev.end) { await snap("end-tv", -1, 1000); await snap("end-tv-done", -1, 3600); await snap("end", 0); break; }
  }
  console.log("snaps:", SNAP.map(s => s[0]).join(" "));
  for (const [tag, i, f, at, sel] of SNAP) for (const s of SIZES) { if (ONLY && !ONLY.includes(s.n)) continue; if (s.scr ? i !== -1 : i === -1) continue; await view(i, s, tag, f, at, sel); }
  ws.close();
} finally { proc.kill(); }
