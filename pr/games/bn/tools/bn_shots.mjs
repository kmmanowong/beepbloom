// ภาพหน้าจอ BINGO ทุกขนาดจอ (ตรวจเลย์เอาต์ responsive) → <โฟลเดอร์ผลลัพธ์>/bingo-<ชื่อ>.png
// ใช้หน้าพรีวิว (art/ ผ่าน tools/serve_art.js) · สร้างห้องจำลองที่มีบอท แล้วเริ่มเกม จากนั้นถ่ายหน้าผู้เล่นและจอใหญ่
// รัน: node pr/games/bn/tools/bn_shots.mjs [โฟลเดอร์ผลลัพธ์] [http://localhost:8790]
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = process.argv[2] || "bn-shots";
const BASE = (process.argv[3] || "http://localhost:8790").replace(/\/+$/, "") + "/games/bingo-party.html?lang=th";
const CHROME = [String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`, String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`,
  "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
const SHOTS = [
  { name: "phone-portrait-390x844", w: 390, h: 844, dpr: 2, mobile: true },
  { name: "phone-landscape-844x390", w: 844, h: 390, dpr: 2, mobile: true },
  { name: "ipad-portrait-768x1024", w: 768, h: 1024, dpr: 2, mobile: true },
  { name: "ipad-landscape-1024x768", w: 1024, h: 768, dpr: 2, mobile: true },
  { name: "desktop-1440x900", w: 1440, h: 900, dpr: 1, mobile: false },
  { name: "bigscreen-1920x1080", w: 1920, h: 1080, dpr: 1, mobile: false, screen: true },
  { name: "bigscreen-ultrawide-2560x1080", w: 2560, h: 1080, dpr: 1, mobile: false, screen: true },
  { name: "bigscreen-tv-3840x2160", w: 3840, h: 2160, dpr: 1, mobile: false, screen: true },
];
const sleep = ms => new Promise(r => setTimeout(r, ms));
if (!CHROME) { console.error("ไม่พบ Chrome/Edge"); process.exit(1); }
mkdirSync(OUT, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "bn-shot-"))}`, "about:blank"], { stdio: "ignore" });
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
  // ห้องจำลอง: ตั้งชื่อ → สร้างห้อง → เริ่มเกม (บอท 5 ตัวเข้าห้องให้อัตโนมัติ)
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send("Page.navigate", { url: BASE }); await sleep(3000);
  const room = await js(`(async()=>{const c=[...document.querySelectorAll('button')].find(b=>/^(สร้างห้อง|Create room)$/.test(b.textContent.trim()));if(!c)return 'no-create-btn';
    const box=c.closest('section,form,.card')||document;const nm=[...box.querySelectorAll('input')].find(i=>i.type==='text'||!i.type);if(nm){nm.focus();nm.value='ผู้เล่น';nm.dispatchEvent(new Event('input',{bubbles:true}));nm.dispatchEvent(new Event('change',{bubbles:true}))}
    c.click();await new Promise(r=>setTimeout(r,2500));
    const s=[...document.querySelectorAll('button')].find(b=>/เริ่มเกม|Start game/.test(b.textContent));s&&s.click();await new Promise(r=>setTimeout(r,6000));return new URLSearchParams(location.search).get('room')||'no-room:'+(document.querySelector('.toast')?.textContent||'')})()`);
  if (typeof room !== "string" || !/^[A-Z0-9]{6}$/.test(room)) throw new Error("สร้างห้องไม่สำเร็จ: " + JSON.stringify(room));
  if (process.env.BN_DEBUG) console.log("room", room, await js(`JSON.stringify({keys:Object.keys(localStorage),rooms:Object.keys((JSON.parse(localStorage.getItem('prMock_bn')||'{}').rooms)||{}),ph:document.querySelector('#v-room')?.dataset.ph,url:location.href})`));
  for (const s of SHOTS) {
    await send("Emulation.setDeviceMetricsOverride", { width: s.w, height: s.h, deviceScaleFactor: s.dpr, mobile: s.mobile });
    await send("Emulation.setTouchEmulationEnabled", { enabled: s.mobile });
    await send("Page.navigate", { url: BASE + "&room=" + room + (s.screen ? "&screen=1" : "") });
    // รอจนเป็นช่วงเดิน (เห็นลูกบอลนิ่ง ไม่ใช่กำลังหมุน) แล้วรอแอนิเมชันเข้าเพจจบ
    await js(`new Promise(r=>{let n=0;(function t(){const v=document.querySelector('#v-room'),b=document.querySelector('.bn-now .bn-ball.big');
      if((v&&v.dataset.ph==='move'&&b&&getComputedStyle(b).opacity==='1'&&!document.querySelector('.bn-drop'))||++n>160)return setTimeout(r,400);setTimeout(t,200)})()})`);
    await js(`document.querySelectorAll('.bbcfg,.bbpop').forEach(e=>e.remove());scrollTo(0,0)`);
    const r = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(OUT, "bingo-" + s.name + ".png"), Buffer.from(r.result.data, "base64"));
    console.log(s.name);
  }
  ws.close();
} finally { proc.kill(); }
