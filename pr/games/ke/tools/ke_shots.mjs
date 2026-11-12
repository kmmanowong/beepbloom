// ไพ่แคง · ภาพหน้าจอทุกช่วงเกม × ทุกขนาดจอ (ตรวจเลย์เอาต์ + การซูมเปิดไพ่) → <โฟลเดอร์>/ke-<ช่วง>-<จอ>.png
// ใช้เซิร์ฟเวอร์จริงในเครื่อง (/api/pr) · ห้อง 5 คน (สูงสุด) แล้วเดินเกมผ่าน API · ถ่ายจาก "สถานะที่เก็บไว้" (หยุดโพล ไม่ให้เวลาหมด)
// รัน: node pr/games/ke/tools/ke_shots.mjs [โฟลเดอร์] [http://localhost:8791]   (KE_SIZES=phone,tv1080 เลือกบางจอ)
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = process.argv[2] || join(tmpdir(), "ke-shots");
const ORIGIN = (process.argv[3] || "http://localhost:8791").replace(/\/+$/, "");
const PAGE = ORIGIN + "/games/kaeng-cards?lang=th";
const CHROME = [String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`, String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, "/usr/bin/google-chrome"].find(existsSync);
const SIZES = [
  { n: "phone", w: 390, h: 844, dpr: 2, m: true }, { n: "phone-land", w: 844, h: 390, dpr: 2, m: true },
  { n: "ipad", w: 1024, h: 768, dpr: 1, m: true }, { n: "desktop", w: 1440, h: 900, dpr: 1, m: false },
  { n: "tv720", w: 1280, h: 720, dpr: 1, m: false, scr: true }, { n: "tv1080", w: 1920, h: 1080, dpr: 1, m: false, scr: true }, { n: "tv4k", w: 3840, h: 2160, dpr: 1, m: false, scr: true },
];
const ONLY = process.env.KE_SIZES ? process.env.KE_SIZES.split(",") : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async (p, b) => { const r = await fetch(ORIGIN + p, b ? { method: "POST", headers: { "content-type": "application/json", origin: ORIGIN }, body: JSON.stringify(b) } : {}); const j = await r.json(); if (j.error) throw new Error(p + " " + j.error); return j; };
mkdirSync(OUT, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
const UDD = mkdtempSync(join(tmpdir(), "ke-shot-"));
const proc = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${UDD}`, "about:blank"], { stdio: "ignore" });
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

  const room = await api("/api/pr/rooms", { game: "ke", lang: "th", o: { rounds: 3, sip: true } });
  const code = room.code, hk = room.hostKey, names = ["น้องหมี", "พี่ต้นกล้า", "ป้าแจ่มจันทร์", "ลุงสมศักดิ์", "มะลิ"], pids = [];
  for (const n of names) pids.push((await api("/api/pr/join", { code, name: n })).pid);
  const state = pid => api(`/api/pr/state?code=${code}&pid=${pid}`);
  const host = act => api("/api/pr/host", { code, key: hk, act });
  // delays: ถ่ายหลายจังหวะหลังวาด (ms) · live = เล่นแอนิเมชันเฉลยเหมือนเพิ่งเข้าช่วงเฉลย
  async function view(i, size, tag, frozen, delays) {
    await send("Emulation.setDeviceMetricsOverride", { width: size.w, height: size.h, deviceScaleFactor: size.dpr, mobile: size.m });
    await send("Emulation.setTouchEmulationEnabled", { enabled: size.m });
    await send("Page.navigate", { url: PAGE }); await sleep(600);
    await js(`(()=>{ROOMS.put(${JSON.stringify(code)},${JSON.stringify(i >= 0 ? { pid: pids[i], name: names[i], hk: i === 0 ? hk : null } : { hk })});return 1})()`);
    await send("Page.navigate", { url: PAGE + "&room=" + code + (i < 0 ? "&screen=1" : "") });
    await js(`new Promise(r=>{let n=0;(function t(){if((window.S&&S.st)||++n>60)return r(1);setTimeout(t,150)})()})`);
    await js(`document.fonts.ready.then(()=>1)`);
    await sleep(400);
    await js(`(()=>{const f=${JSON.stringify(frozen)};stopPoll();const now=Date.now()+(S.off||0);if(f.end)f.end=now+Math.max(15000,f.end-f.now);f.now=now;S.key="";S.live=true;apply(f);document.querySelectorAll('.bbcfg,.bbpop').forEach(e=>e.remove());return 1})()`);
    let t = 0;
    for (const dd of delays) {
      // [ms, ส่วน] = หยุดแอนิเมชันทั้งหมดไว้ที่สัดส่วนนั้น (ภาพซูมแน่นอน ไม่ขึ้นกับความเร็วเครื่อง)
      const d = Array.isArray(dd) ? dd[0] : dd; await sleep(Math.max(0, d - t)); t = d;
      if (Array.isArray(dd)) await js(`new Promise(r=>{let n=0;(function t(){const z=[...document.getAnimations()].filter(a=>a.effect&&a.effect.target&&a.effect.target.classList.contains("ke-zm"));if(z.length||++n>40){z.forEach(a=>{a.pause();a.currentTime=a.effect.getTiming().duration*${dd[1]}});requestAnimationFrame(()=>r(z.length))}else setTimeout(t,50)})()})`);
      const full = !size.scr && i >= 0;
      let clip;
      if (full) { const lm = await send("Page.getLayoutMetrics"); const h = Math.min(6000, Math.ceil(lm.result.cssContentSize.height)); clip = { x: 0, y: 0, width: size.w, height: h, scale: 1 }; }
      const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!full, ...(clip ? { clip } : {}) });
      const nm = `ke-${tag}${delays.length > 1 ? "-" + d : ""}-${size.n}.png`;
      writeFileSync(join(OUT, nm), Buffer.from(r.result.data, "base64"));
      const bad = await js(`(()=>{const o=[];const W=innerWidth,H=innerHeight;if(document.documentElement.scrollWidth>W+2)o.push('hscroll '+document.documentElement.scrollWidth);
        if(document.body.classList.contains('scr')){document.querySelectorAll('.ke-ts,.ke-ctr,.ke-pi .ke-cd,.ke-hl').forEach(e=>{const q=e.getBoundingClientRect();if(q.right>W+1||q.bottom>H+1||q.left<-1||q.top<-1)o.push('out '+e.className+' '+Math.round(q.right)+'x'+Math.round(q.bottom))});
          const ts=[...document.querySelectorAll('.ke-ts')].map(e=>e.getBoundingClientRect());const ctr=document.querySelector('.ke-pl,.ke-hl');const c=ctr&&ctr.getBoundingClientRect();
          ts.forEach((a,k)=>{ts.forEach((b,m)=>{if(m>k&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)o.push('seat overlap '+k+'/'+m)});if(c&&a.left<c.right-2&&c.left<a.right-2&&a.top<c.bottom-2&&c.top<a.bottom-2)o.push('seat '+k+' over centre')});
          const p=document.querySelector('.ke-pi .ke-cd');if(p)o.push('pileH '+Math.round(p.getBoundingClientRect().height/H*100)+'%')}
        const hc=document.querySelector('.ke-hc');if(hc)o.push('handW '+Math.round(hc.getBoundingClientRect().width));return o.join(' | ')})()`);
      console.log(tag, d, size.n, bad || "");
      if (Array.isArray(dd)) await js(`document.getAnimations().forEach(a=>a.play());1`);
    }
  }
  const SNAP = [];   // [tag, i, state, delays]
  const snap = async (tag, i, delays = [1600]) => SNAP.push([tag, i, await (i >= 0 ? state(pids[i]) : api(`/api/pr/state?code=${code}`)), delays]);
  const move = async (i, m) => { const st = await state(pids[i]); await api("/api/pr/move", { code, pid: pids[i], n: st.n, m }); };
  const settle = async () => { for (let k = 0; k < 80; k++) { const st = await state(pids[0]); if (st.ph === "move" || st.ph === "end") return st; if (st.ph === "reveal" && st.hold) await host("next"); await sleep(200); } return state(pids[0]); };
  const waitReveal = async () => { for (let k = 0; k < 40; k++) { const st = await state(pids[0]); if (st.ph === "reveal") return st; await sleep(80); } };
  const hiGroup = h => { const v = c => Math.min(10, ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"].indexOf(c.slice(0, -1)) + 1), by = {}; h.forEach((c, k) => (by[c.slice(0, -1)] = by[c.slice(0, -1)] || []).push(k)); return Object.values(by).sort((a, b) => b.reduce((s, k) => s + v(h[k]), 0) - a.reduce((s, k) => s + v(h[k]), 0))[0]; };

  await host("start"); await sleep(3800); let st = await settle();
  let cur = st.view.cur;
  await snap("turn", cur); await snap("turn-tv", -1); await snap("wait", (cur + 1) % 5);
  await move(cur, "d"); await waitReveal(); await snap("rv-draw-tv", -1, [[900, .5]]);
  st = await settle(); await snap("disc", cur);
  { const me = await state(pids[cur]); const g = hiGroup(me.view.hand); await api("/api/pr/move", { code, pid: pids[cur], n: me.n, m: g }); }
  await waitReveal(); await snap("rv-disc-tv", -1, [[1500, .5], 2600]); await snap("rv-disc", (cur + 2) % 5);
  st = await settle(); cur = st.view.cur; await snap("turn2", cur); await snap("turn2-tv", -1);
  // อีก 2 ตา (จั่ว/ไหล + ทิ้ง) ให้กองทิ้งมีไพ่
  for (let k = 0; k < 2; k++) { st = await settle(); cur = st.view.cur; const me = await state(pids[cur]); if (me.view.flow && me.view.flow.length) { await move(cur, me.view.flow); continue; } await move(cur, "d"); st = await settle(); const m2 = await state(pids[cur]); await api("/api/pr/move", { code, pid: pids[cur], n: m2.n, m: hiGroup(m2.view.hand) }); }
  st = await settle(); cur = st.view.cur; await snap("turn3-tv", -1); await snap("turn3", cur);
  await move(cur, "k"); await waitReveal();
  await snap("end-tv", -1, [[2700, .5], 9500]); await snap("end", cur); await snap("end-o", (cur + 1) % 5);
  console.log("snaps:", SNAP.map(s => s[0]).join(" "));
  for (const [tag, i, f, d] of SNAP) for (const s of SIZES) { if (ONLY && !ONLY.includes(s.n)) continue; if (s.scr ? i !== -1 : i === -1) continue; await view(i, s, tag, f, d); }
  ws.close();
} finally { proc.kill(); await sleep(800); try { rmSync(UDD, { recursive: true, force: true }); } catch {} }
