// โป๊กเกอร์ · ภาพหน้าจอแต่ละช่วง × ทุกขนาดจอ (ตรวจเลย์เอาต์ + ไม่โดนตัด) → <โฟลเดอร์>/pk-<ช่วง>-<จอ>.png
// ใช้เซิร์ฟเวอร์จริงในเครื่อง (/api/pr) · ห้อง 9 คน · เดินด้วย API แล้ว "แช่" สถานะไว้ถ่าย (ดัดแปลงจาก ck_shots.mjs)
// รัน: node pr/games/pk/tools/pk_shots.mjs [โฟลเดอร์] [http://localhost:8791] · PK_SIZES=phone,tv1080 เลือกจอ
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = process.argv[2] || "pk-shots";
const ORIGIN = (process.argv[3] || "http://localhost:8791").replace(/\/+$/, "");
const PAGE = ORIGIN + "/games/poker?lang=th";
const CHROME = [String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`, String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, "/usr/bin/google-chrome"].find(existsSync);
const SIZES = [
  { n: "phone", w: 390, h: 844, dpr: 2, m: true }, { n: "phone-land", w: 844, h: 390, dpr: 2, m: true },
  { n: "ipad-land", w: 1024, h: 768, dpr: 1, m: true }, { n: "desktop", w: 1440, h: 900, dpr: 1, m: false },
  { n: "tv720", w: 1280, h: 720, dpr: 1, m: false, scr: true }, { n: "tv1080", w: 1920, h: 1080, dpr: 1, m: false, scr: true }, { n: "tv4k", w: 3840, h: 2160, dpr: 1, m: false, scr: true },
];
const ONLY = process.env.PK_SIZES ? process.env.PK_SIZES.split(",") : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async (p, b) => { const r = await fetch(ORIGIN + p, b ? { method: "POST", headers: { "content-type": "application/json", origin: ORIGIN }, body: JSON.stringify(b) } : {}); const j = await r.json(); if (j.error) throw new Error(p + " " + j.error); return j; };
mkdirSync(OUT, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "pk-shot-"))}`, "about:blank"], { stdio: "ignore" });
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

  const NP = +(process.env.PK_N || 9);
  const room = await api("/api/pr/rooms", { game: "pk", lang: "th", o: { stack: 1000, blinds: 20, hands: 10, sip: true } });
  const code = room.code, hk = room.hostKey, names = ["น้องหมี", "พี่ต้น", "แพรวา", "ขุนแผน", "Maximilian", "จ๋า", "บอส", "ศรีสุดาวงศ์", "Kim"].slice(0, NP), pids = [];
  for (const n of names) pids.push((await api("/api/pr/join", { code, name: n })).pid);
  const state = pid => api(`/api/pr/state?code=${code}&pid=${pid}`);
  const host = act => api("/api/pr/host", { code, key: hk, act });
  // ถ่ายจากสถานะที่เก็บไว้ · i = ผู้เล่น (−1 = จอใหญ่) · live = เล่นแอนิเมชันเฉลย · wait = รอก่อนถ่าย
  async function view(i, size, tag, frozen, o = {}) {
    await send("Emulation.setDeviceMetricsOverride", { width: size.w, height: size.h, deviceScaleFactor: size.dpr, mobile: size.m });
    await send("Emulation.setTouchEmulationEnabled", { enabled: size.m });
    await send("Page.navigate", { url: PAGE }); await sleep(700);
    await js(`(()=>{ROOMS.put(${JSON.stringify(code)},${JSON.stringify(i >= 0 ? { pid: pids[i], name: names[i], hk: i === 0 ? hk : null } : { hk })});return 1})()`);
    await send("Page.navigate", { url: PAGE + "&room=" + code + (i < 0 ? "&screen=1" : "") });
    await js(`new Promise(r=>{let n=0;(function t(){if((window.S&&S.st)||++n>60)return r(1);setTimeout(t,150)})()})`);
    await js(`(()=>{const f=${JSON.stringify(frozen)};stopPoll();const now=Date.now()+(S.off||0);if(f.end)f.end=now+Math.max(60000,f.end-f.now);f.now=now;S.key="";S.live=${!!o.live};apply(f);return 1})()`);
    await sleep(o.wait || 1800);
    // ซูม: หยุดแอนิเมชันไว้กลางช่วง (ถ่ายได้แน่นอน ไม่ขึ้นกับจังหวะจับภาพ)
    if (o.live) await js(`document.getAnimations().filter(a=>a.effect&&a.effect.target&&a.effect.target.classList.contains("pk-zm")).forEach(a=>{a.pause();a.currentTime=a.effect.getTiming().duration*0.5});1`);
    await js(`document.querySelectorAll('.bbcfg,.bbpop').forEach(e=>e.remove());scrollTo(0,0);1`);
    const full = !size.scr && i >= 0;
    let clip;
    if (full) { const lm = await send("Page.getLayoutMetrics"); const h = Math.min(6000, Math.ceil(lm.result.cssContentSize.height)); clip = { x: 0, y: 0, width: size.w, height: h, scale: 1 }; }
    const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!full, ...(clip ? { clip } : {}) });
    writeFileSync(join(OUT, `pk-${tag}-${size.n}.png`), Buffer.from(r.result.data, "base64"));
    // ตรวจ: ล้นแนวนอน · ที่นั่งออกนอกโต๊ะ/ทับกัน/ทับไพ่กลาง
    const chk = await js(`(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth+2)o.push('hscroll '+document.documentElement.scrollWidth);
      const tb=document.querySelector('.pk-tb');if(tb){const B=tb.getBoundingClientRect(),R=e=>e.getBoundingClientRect(),ss=[...tb.querySelectorAll('.pk-seat,.pk-bp')],mid=R(tb.querySelector('.pk-board'));
        const ov=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
        ss.forEach((e,k)=>{const r=R(e);if(r.left<B.left-1||r.right>B.right+1||r.top<B.top-1||r.bottom>B.bottom+1)o.push('out:'+e.className+k);if(ov(r,mid))o.push('board:'+e.className+k);ss.slice(k+1).forEach((f,j)=>{if(ov(r,R(f)))o.push('ov:'+k+'/'+(k+1+j))})});
        const sm=document.querySelector('.scr-main');if(sm&&sm.scrollHeight>sm.clientHeight+2)o.push('scrclip '+sm.scrollHeight+'>'+sm.clientHeight)}
      document.querySelectorAll('.pk-seat .nm,.pk-tb .pk-note').forEach(e=>{if(e.scrollWidth>e.clientWidth+2)o.push('ellip:'+e.textContent.slice(0,14))});return o.join(' ')})()`);
    const an = await js(`document.getAnimations().filter(a=>a.effect&&a.effect.target&&a.effect.target.classList.contains("pk-zm")).map(a=>Math.round(a.currentTime)+"/"+a.playState+"/"+document.visibilityState).join(",")`);
    console.log(tag, size.n, chk || "ok", an || "");
  }
  const SNAP = [];   // [tag, i, state, opts]
  const snap = async (tag, i, o) => SNAP.push([tag, i, await (i >= 0 ? state(pids[i]) : api(`/api/pr/state?code=${code}`)), o]);
  const settle = async () => { for (let k = 0; k < 80; k++) { const st = await state(pids[0]); if (st.ph === "move" || st.ph === "end") return st; await sleep(200); } return state(pids[0]); };
  const cur = async () => { const st = await settle(); return st.view.cur; };
  const act = async (i, kind) => { const st = await state(pids[i]); const o = st.view.opt; const m = kind === "f" ? -1 : kind === "r" ? o.minTo : o.check ? o.bet : o.callTo; await api("/api/pr/move", { code, pid: pids[i], n: st.n, m }); };
  const waitReveal = async () => { for (let k = 0; k < 60; k++) { const st = await state(pids[0]); if (st.ph === "reveal") return st; await sleep(100); } };

  await host("start"); await sleep(4200); await settle();
  // พรีฟล็อป: คนแรกเรส ที่เหลือคอล · คนท้าย ๆ หมอบ 2 คน
  let p = await cur(); await act(p, "r"); await waitReveal(); await snap("preflop-rv-tv", -1);
  let folded = 0;
  for (let g = 0; g < 30; g++) { const st = await settle(); if (st.view.street > 0 || !st.view.board) break; p = st.view.cur; await act(p, folded < 2 && p % 3 === 1 ? (folded++, "f") : "c"); }
  // ฟล็อป: ถ่ายตาของคนที่ต้องพูด (มือถือ) + จอใหญ่
  let st = await settle(); p = st.view.cur;
  await snap("act", p); await snap("act-tv", -1);
  const other = (p + 1) % NP; await snap("wait", other);
  await act(p, "r"); await waitReveal(); await snap("flop-rv-tv", -1);
  st = await settle(); p = st.view.cur; await snap("call", p);
  // ที่เหลือ: คอล/เช็กจนโชว์ดาวน์
  for (let g = 0; g < 600; g++) { st = await state(pids[0]); if (st.ph === "reveal" && st.view.ev && st.view.ev.end) break; if (st.ph !== "move") { await sleep(150); continue; } p = st.view.cur; await act(p, "c"); }
  console.log("showdown players:", st.view.ev.end.sd ? st.view.ev.end.sd.length : 0);
  await snap("sd-zoom-tv", -1, { live: true, wait: 2300 }); await snap("sd-zoom2-tv", -1, { live: true, wait: 4920 }); await snap("sd-done-tv", -1); await snap("sd", 0);
  console.log("snaps:", SNAP.map(s => s[0]).join(" "));
  for (const [tag, i, f, o] of SNAP) for (const s of SIZES) { if (ONLY && !ONLY.includes(s.n)) continue; if (s.scr ? i !== -1 : i === -1) continue; await view(i, s, tag, f, o); }
  ws.close();
} finally { proc.kill(); }
