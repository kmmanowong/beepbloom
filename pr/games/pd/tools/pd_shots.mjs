// ป๊อกเด้ง · ภาพหน้าจอทุกช่วง × ทุกขนาดจอ (ตรวจเลย์เอาต์โต๊ะไพ่ + ซูมเปิดไพ่) → <โฟลเดอร์>/pd-<ช่วง>-<จอ>[-<มิลลิวินาที>].png
// ใช้เซิร์ฟเวอร์จริงในเครื่อง (/api/pr) · ห้อง 9 คน (เต็มวง) แล้วเดินเกมผ่าน API · ถ่ายจาก "สถานะที่เก็บไว้" (หยุดโพล) เวลาไม่หมดระหว่างถ่าย
// รัน: node pr/games/pd/tools/pd_shots.mjs [โฟลเดอร์] [http://localhost:8791] · PD_SIZES=tv1080,phone เลือกขนาด
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = process.argv[2] || join(tmpdir(), "pd-shots");
const ORIGIN = (process.argv[3] || "http://localhost:8791").replace(/\/+$/, "");
const PAGE = ORIGIN + "/games/pok-deng?lang=th";
const CHROME = [String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`, String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, "/usr/bin/google-chrome"].find(existsSync);
const SIZES = [
  { n: "phone", w: 390, h: 844, dpr: 2, m: true }, { n: "phone-land", w: 844, h: 390, dpr: 2, m: true },
  { n: "ipad-land", w: 1024, h: 768, dpr: 1, m: true }, { n: "desktop", w: 1440, h: 900, dpr: 1, m: false },
  { n: "tv720", w: 1280, h: 720, dpr: 1, m: false, scr: true }, { n: "tv1080", w: 1920, h: 1080, dpr: 1, m: false, scr: true }, { n: "tv4k", w: 3840, h: 2160, dpr: 1, m: false, scr: true },
];
const ONLY = process.env.PD_SIZES ? process.env.PD_SIZES.split(",") : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async (p, b) => { const r = await fetch(ORIGIN + p, b ? { method: "POST", headers: { "content-type": "application/json", origin: ORIGIN }, body: JSON.stringify(b) } : {}); const j = await r.json(); if (j.error) throw new Error(p + " " + j.error); return j; };
mkdirSync(OUT, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "pd-shot-"))}`, "about:blank"], { stdio: "ignore" });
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

  const N = +(process.env.PD_N || 9);
  const room = await api("/api/pr/rooms", { game: "pd", lang: "th", o: { laps: 1, sip: true, dm: "rotate" } });
  const code = room.code, hk = room.hostKey, names = ["ขุนแผนแสนสะท้าน", "พิม", "ช้าง", "แก้วกิริยา", "Alexander", "ไอ้ทุย", "มาลัย", "Bob", "นางสาวสายสุนีย์"].slice(0, N), pids = [];
  for (const n of names) pids.push((await api("/api/pr/join", { code, name: n })).pid);
  const state = pid => api(`/api/pr/state?code=${code}&pid=${pid}`);
  const tv = () => api(`/api/pr/state?code=${code}`);
  const host = act => api("/api/pr/host", { code, key: hk, act });
  // เข้าห้องจริงในฐานะผู้เล่น i (−1 = จอใหญ่) แล้วหยุดโพลและวาดสถานะที่เก็บไว้ · ts = เวลาที่ถ่าย (มิลลิวินาทีหลังวาด)
  async function view(i, size, tag, frozen, ts, rm) {
    await send("Emulation.setDeviceMetricsOverride", { width: size.w, height: size.h, deviceScaleFactor: size.dpr, mobile: size.m });
    await send("Emulation.setTouchEmulationEnabled", { enabled: size.m });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: rm ? "reduce" : "no-preference" }] });
    await send("Page.navigate", { url: PAGE }); await sleep(700);
    await js(`(()=>{ROOMS.put(${JSON.stringify(code)},${JSON.stringify(i >= 0 ? { pid: pids[i], name: names[i], hk: i === 0 ? hk : null } : { hk })});return 1})()`);
    await send("Page.navigate", { url: PAGE + "&room=" + code + (i < 0 ? "&screen=1" : "") });
    await js(`new Promise(r=>{let n=0;(function t(){if((window.S&&S.st)||++n>60)return r(1);setTimeout(t,150)})()})`);
    await sleep(600);
    await js(`(()=>{const f=${JSON.stringify(frozen)};stopPoll();const now=Date.now()+(S.off||0);if(f.end)f.end=now+Math.max(4000,f.end-f.now);f.now=now;S.key="";apply(f);return 1})()`);
    const t0 = Date.now();
    for (const t of ts) {
      await sleep(Math.max(0, t - (Date.now() - t0)));
      await js(`document.querySelectorAll('.bbcfg,.bbpop').forEach(e=>e.remove());scrollTo(0,0);1`);
      const full = !size.scr && i >= 0;
      let clip;
      if (full) { const lm = await send("Page.getLayoutMetrics"); const h = Math.min(6000, Math.ceil(lm.result.cssContentSize.height)); clip = { x: 0, y: 0, width: size.w, height: h, scale: 1 }; }
      const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!full, ...(clip ? { clip } : {}) });
      writeFileSync(join(OUT, `pd-${tag}-${size.n}${ts.length > 1 ? "-" + t : ""}${rm ? "-rm" : ""}.png`), Buffer.from(r.result.data, "base64"));
    }
    // ตรวจ: ป้ายที่นั่งทับกัน / ล้นโต๊ะ · ข้อความถูกตัด · เลื่อนแนวนอน
    const bad = await js(`(()=>{const o=[],tv=document.querySelector('.pd-tv');if(tv){const R=tv.getBoundingClientRect(),s=[...tv.querySelectorAll('.pd-st')].map(e=>e.getBoundingClientRect());s.forEach((a,k)=>{if(a.left<R.left-1||a.right>R.right+1||a.top<R.top-1||a.bottom>R.bottom+1)o.push('out'+k);s.forEach((b,j)=>{if(j>k&&a.left<b.right-2&&b.left<a.right-2&&a.top<b.bottom-2&&b.top<a.bottom-2)o.push('ovl'+k+'/'+j)})})}
      document.querySelectorAll('.pd-st .st,.pd-st .sc,.pd-ev').forEach(e=>{if(e.scrollWidth>e.clientWidth+2&&!/…/.test(e.textContent))o.push('cut:'+e.textContent.slice(0,16))});
      if(document.documentElement.scrollWidth>innerWidth+2)o.push('hscroll');if(${!!size.scr}&&document.documentElement.scrollHeight>innerHeight+2)o.push('vscroll');return o.slice(0,8).join(' ')})()`);
    console.log(tag, size.n, rm ? "rm" : "", bad || "ok");
  }
  const SNAP = [];   // [tag, i, state, times, reducedMotion]
  const snap = async (tag, i, ts = [2200], rm) => SNAP.push([tag, i, await (i >= 0 ? state(pids[i]) : tv()), ts, rm]);
  const move = async (i, m) => { const st = await state(pids[i]); await api("/api/pr/move", { code, pid: pids[i], n: st.n, m }); };
  const settle = async () => { for (let k = 0; k < 80; k++) { const st = await state(pids[0]); if (st.ph === "move" || st.ph === "end") return st; if (st.ph === "reveal" && st.hold) await host("next"); await sleep(250); } return state(pids[0]); };
  const waitReveal = async () => { for (let k = 0; k < 60; k++) { const st = await state(pids[0]); if (st.ph === "reveal") return st; await sleep(120); } };

  await host("start"); await sleep(4200); let st = await settle();
  // หาตาที่มีช่วงจั่ว (เจ้ามือไม่ป๊อก)
  for (let g = 0; g < 9 && st.view.ph !== "draw"; g++) { if (st.view.ph === "dealer") await move(st.view.d, 0); st = await settle(); }
  const who = st.who, d = st.view.d;
  await snap("draw", who[0]); await snap("draw-dealer", d);
  await move(who[1], 1); await move(who[2], 0); await snap("draw-tv", -1);
  await snap("draw-locked", who[1]);
  for (const [j, i] of who.entries()) if (j === 0 || j > 2) await move(i, j % 2);
  await waitReveal(); await snap("drawn-tv", -1); await snap("drawn", who[1]);
  st = await settle(); await snap("dealer", d); await snap("dealer-tv", -1);
  await move(d, 1); await waitReveal();
  const T = [1200, 500 + 1800 * 3 + 1000, 500 + 1800 * N + 600];
  await snap("show-tv", -1, T); await snap("show-tv", -1, [1500], true); await snap("show", who[0], [500 + 1800 * N + 600]);
  console.log("snaps:", SNAP.map(s => s[0]).join(" "));
  for (const [tag, i, f, ts, rm] of SNAP) for (const s of SIZES) { if (ONLY && !ONLY.includes(s.n)) continue; if (s.scr ? i !== -1 : i === -1) continue; if (rm && s.n !== "tv1080") continue; await view(i, s, tag, f, ts, rm); }
  ws.close();
} finally { proc.kill(); }
