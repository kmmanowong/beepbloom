// ชิงตำแหน่ง · ภาพหน้าจอทุกช่วงเกม × ทุกขนาดจอ (ตรวจเลย์เอาต์ + ข้อความไม่โดนตัด) → <โฟลเดอร์>/ck-<ช่วง>-<จอ>.png
// ใช้เซิร์ฟเวอร์จริงในเครื่อง (node wl/tools/wl_dev.js · /api/pr) · สร้างห้อง 4 คน แล้วบังคับเกมไปแต่ละช่วงผ่าน API
// รัน: node pr/games/ck/tools/ck_shots.mjs [โฟลเดอร์] [http://localhost:8791]
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = process.argv[2] || "ck-shots";
const ORIGIN = (process.argv[3] || "http://localhost:8791").replace(/\/+$/, "");
const PAGE = ORIGIN + "/games/court-of-whispers?lang=th";
const CHROME = [String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`, String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, "/usr/bin/google-chrome"].find(existsSync);
const SIZES = [
  { n: "phone", w: 390, h: 844, dpr: 2, m: true }, { n: "phone-land", w: 844, h: 390, dpr: 2, m: true },
  { n: "ipad", w: 768, h: 1024, dpr: 1, m: true }, { n: "ipad-land", w: 1024, h: 768, dpr: 1, m: true },
  { n: "desktop", w: 1440, h: 900, dpr: 1, m: false },
  { n: "tv720", w: 1280, h: 720, dpr: 1, m: false, scr: true }, { n: "tv1080", w: 1920, h: 1080, dpr: 1, m: false, scr: true }, { n: "tv4k", w: 3840, h: 2160, dpr: 1, m: false, scr: true },
];
const ONLY = process.env.CK_SIZES ? process.env.CK_SIZES.split(",") : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = async (p, b) => { const r = await fetch(ORIGIN + p, b ? { method: "POST", headers: { "content-type": "application/json", origin: ORIGIN }, body: JSON.stringify(b) } : {}); const j = await r.json(); if (j.error) throw new Error(p + " " + j.error); return j; };
mkdirSync(OUT, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
// โปรไฟล์ Chrome ชั่วคราว (ลบทิ้งตอนจบ ไม่ให้ไดรฟ์ temp เต็ม · ตั้ง CK_TMP เพื่อย้ายไปไดรฟ์อื่น)
const PROF = mkdtempSync(join(process.env.CK_TMP || tmpdir(), "ck-shot-"));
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

  // ห้อง: โฮสต์เล่นด้วย (P0) + ผู้เล่น 3 คน · พระราชโองการปิด (บังคับช่วงได้แน่นอน)
  const room = await api("/api/pr/rooms", { game: "ck", lang: "th", o: { games: 2, dc: false, sip: true } });
  const code = room.code, hk = room.hostKey, names = ["ขุนหลวงน้อย", "พลายแก้ว", "ศรีมาลา", "ขุนช้าง", "นางวันทอง", "พระไวย", "สร้อยฟ้า", "Somchai Longname"].slice(0, +(process.env.CK_N || 8)), pids = [];
  for (const n of names) pids.push((await api("/api/pr/join", { code, name: n })).pid);
  const state = pid => api(`/api/pr/state?code=${code}&pid=${pid}`);
  const host = act => api("/api/pr/host", { code, key: hk, act });
  // ภาพหน้าจอจาก "สถานะที่เก็บไว้" (เกมจริงมีเวลาจำกัด ถ่ายทุกขนาดไม่ทัน) · เข้าห้องจริงในฐานะผู้เล่น i (−1 = จอใหญ่) แล้วหยุดโพลและวาดสถานะที่เก็บไว้
  async function view(i, size, tag, frozen, delay = 2600) {
    await send("Emulation.setDeviceMetricsOverride", { width: size.w, height: size.h, deviceScaleFactor: size.dpr, mobile: size.m });
    await send("Emulation.setTouchEmulationEnabled", { enabled: size.m });
    await send("Page.navigate", { url: PAGE }); await sleep(700);
    await js(`(()=>{ROOMS.put(${JSON.stringify(code)},${JSON.stringify(i >= 0 ? { pid: pids[i], name: names[i], hk: i === 0 ? hk : null } : { hk })});return 1})()`);
    await send("Page.navigate", { url: PAGE + "&room=" + code + (i < 0 ? "&screen=1" : "") });
    await js(`new Promise(r=>{let n=0;(function t(){if((window.S&&S.st)||++n>60)return r(1);setTimeout(t,150)})()})`);
    await js(`(()=>{const f=${JSON.stringify(frozen)};stopPoll();const now=Date.now()+(S.off||0);if(f.end)f.end=now+Math.max(4000,f.end-f.now);f.now=now;S.key="";apply(f);return 1})()`);
    await sleep(delay);   // แอนิเมชันเฉลย/ไล่บรรทัดจบ (delay สั้น = ถ่ายตอนการ์ดซูมกลางจอ)
    await js(`document.querySelectorAll('.bbcfg,.bbpop').forEach(e=>e.remove());scrollTo(0,0);1`);
    const full = !size.scr && i >= 0;
    let clip;
    if (full) { const lm = await send("Page.getLayoutMetrics"); const h = Math.min(6000, Math.ceil(lm.result.cssContentSize.height)); clip = { x: 0, y: 0, width: size.w, height: h, scale: 1 }; }
    const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!full, ...(clip ? { clip } : {}) });
    writeFileSync(join(OUT, `ck-${tag}-${size.n}.png`), Buffer.from(r.result.data, "base64"));
    const clipBad = await js(`[...document.querySelectorAll('#v-room *')].filter(e=>{const s=getComputedStyle(e);return (s.overflowY==='hidden'||s.overflow==='hidden')&&e.scrollHeight>e.clientHeight+4&&e.clientHeight>40&&!e.matches('.ck-card,.ck-card *,img')}).map(e=>e.className.toString().slice(0,40)+':'+e.scrollHeight+'>'+e.clientHeight).slice(0,5)`);
    const wide = await js(`document.documentElement.scrollWidth>innerWidth+2?'hscroll '+document.documentElement.scrollWidth:''`);
    console.log(tag, size.n, (clipBad && clipBad.length ? "CLIP " + clipBad.join(" | ") : "") + (wide ? " " + wide : ""));
  }
  const SNAP = [];   // [tag, i, state]
  const snap = async (tag, i, delay) => SNAP.push([tag, i, await (i >= 0 ? state(pids[i]) : api(`/api/pr/state?code=${code}`)), delay]);
  const passAll = async (skip = []) => { const st = await state(pids[0]); for (const i of st.who || []) if (!skip.includes(i)) await move(i, 0); };
  const move = async (i, m) => { const st = await state(pids[i]); await api("/api/pr/move", { code, pid: pids[i], n: st.n, m }); };
  const settle = async () => { for (let k = 0; k < 60; k++) { const st = await state(pids[0]); if (st.ph === "move" || st.ph === "end") return st; if (st.ph === "reveal" && st.hold) await host("next"); await sleep(250); } return state(pids[0]); };
  const waitReveal = async () => { for (let k = 0; k < 40; k++) { const st = await state(pids[0]); if (st.ph === "reveal") return st; await sleep(120); } };

  await snap("lobby", 0); await snap("lobby", 1); await snap("lobby-tv", -1);
  await host("start"); await sleep(4200); let st = await settle();
  await snap("act", 0); await snap("act-tv", -1);
  await move(0, [6, 1]); st = await settle(); await snap("challenge", 2); await snap("challenge-wait", 0); await snap("challenge-tv", -1);
  await passAll(); st = await settle();
  await snap("block", 1);
  await move(1, 5); st = await settle(); await snap("blockch", 0); await snap("blockch-tv", -1);
  await move(0, 1); await passAll([0]);
  await waitReveal(); await snap("reveal-tv-zoom", -1, 700); await snap("reveal", 0); await snap("reveal-tv", -1);
  st = await settle();
  if (st.view.k === "lose") { const l = st.view.lose; await snap("lose", l); await snap("lose-tv", -1); await move(l, st.view.cards[l].findIndex(x => !x.up)); await waitReveal(); await snap("lose-reveal-tv-zoom", -1, 600); await snap("lose-reveal-tv", -1); }
  for (let g = 0; g < 40; g++) {
    st = await settle(); const v = st.view; if (st.ph === "end") break;
    if (v.k === "act") { await move(v.turn, [5, -1]); st = await settle(); if (st.view.k === "ch") { for (const i of st.who) await move(i, 0); st = await settle(); } if (st.view.k === "ex") break; continue; }
    for (const i of st.who) { const vv = (await state(pids[i])).view; await move(i, vv.k === "lose" ? vv.cards[i].findIndex(x => !x.up) : vv.k === "ex" ? [0, 1].slice(0, vv.cards[i].filter(x => !x.up).length) : 0); }
  }
  if (st.view && st.view.k === "ex") { const p = st.view.cur.p; await snap("exchange", p); await move(p, [...Array(st.view.cards[p].filter(x => !x.up).length).keys()]); }
  // จบเกมแรก (หน้าสรุปเกม · รอคนคุม) : ให้ทุกคนฎีกาปลดกันจนเหลือคนเดียว
  // ยาวมากเมื่อ 8 คน (ทุกช่วงเฉลยรอจริง) · เปิดด้วย CK_FULL=1
  for (let g = 0; g < (process.env.CK_FULL ? 600 : 0); g++) {
    st = await settle(); if (st.ph === "end") break;
    if (st.ph === "reveal" && st.hold) break;
    const v = st.view;
    if (v.k === "act") { const t = v.turn, tg = v.cards.map((h, k) => k !== t && h.some(x => !x.up) ? k : -1).filter(k => k >= 0)[0]; const ev = await (async () => { if (v.coin[t] >= 7) await move(t, [2, tg]); else await move(t, [3, -1]); })(); void ev; const s2 = await state(pids[0]); if (s2.ph === "reveal" && s2.view.ev && s2.view.ev.gend) { await snap("gameend", 0); await snap("gameend-tv", -1); break; } continue; }
    for (const i of st.who) { const vv = (await state(pids[i])).view; await move(i, vv.k === "lose" ? vv.cards[i].findIndex(x => !x.up) : vv.k === "ex" ? [0, 1].slice(0, vv.cards[i].filter(x => !x.up).length) : 0); }
    const s3 = await state(pids[0]); if (s3.ph === "reveal" && s3.view.ev && s3.view.ev.gend) { await snap("gameend", 0); await snap("gameend-tv", -1); break; }
  }
  await host("end"); await sleep(1200); await snap("end", 0); await snap("end-tv", -1);
  console.log("snaps:", SNAP.map(s => s[0]).join(" "));
  const TAGS = process.env.CK_TAGS ? process.env.CK_TAGS.split(",") : null;
  for (const [tag, i, f, d] of SNAP) for (const s of SIZES) { if (ONLY && !ONLY.includes(s.n)) continue; if (TAGS && !TAGS.includes(tag)) continue; if (s.scr ? i !== -1 : i === -1) continue; await view(i, s, tag, f, d); }  ws.close();
} finally { proc.kill(); await sleep(800); try { rmSync(PROF, { recursive: true, force: true }); } catch {} }
