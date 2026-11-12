// ภาพหน้าจอสำหรับ manifest (screenshots: มือถือแนวตั้ง + จอกว้าง) → assets/screenshots/*.webp
// ถ่ายจากเว็บจริงด้วย Chrome headless ผ่าน DevTools (จำลองขนาดจอมือถือได้ตรง) แล้ว build.py ใส่ลง manifest ให้เอง
// รัน: node tools/pwa_shots.mjs [https://beepbloom.com]   (ต้องใช้ Node 22+ และ Chrome/Edge)
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "assets", "screenshots");
const URL0 = (process.argv[2] || "https://beepbloom.com").replace(/\/+$/, "") + "/?source=shot";
const CHROME = [String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`, String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`,
  "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
const SHOTS = [
  { name: "hub-narrow", w: 412, h: 892, dpr: 2, mobile: true, ua: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36" },
  { name: "hub-wide", w: 1280, h: 720, dpr: 1.5, mobile: false },
];
const sleep = ms => new Promise(r => setTimeout(r, ms));

if (!CHROME) { console.error("ไม่พบ Chrome/Edge"); process.exit(1); }
mkdirSync(OUT, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--lang=th", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "bb-shot-"))}`, "about:blank"], { stdio: "ignore" });
try {
  let ver;
  for (let i = 0; i < 50 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); } }
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(tabs.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const wait = new Map();
  ws.addEventListener("message", ev => { const m = JSON.parse(ev.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Page.enable");
  for (const s of SHOTS) {
    await send("Emulation.setDeviceMetricsOverride", { width: s.w, height: s.h, deviceScaleFactor: s.dpr, mobile: s.mobile });
    await send("Emulation.setTouchEmulationEnabled", { enabled: s.mobile });
    await send("Emulation.setUserAgentOverride", { userAgent: s.ua || ver["User-Agent"].replace("HeadlessChrome", "Chrome"), acceptLanguage: "th-TH,th" });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });   // ไม่ให้ภาพสไลด์กำลังเปลี่ยนตอนถ่าย
    await send("Page.navigate", { url: URL0 });
    await sleep(7000);
    // แถบประกาศเปลี่ยนตามวัน: ซ่อนไว้ไม่ให้ติดในภาพ · เลื่อนกลับบนสุด
    await send("Runtime.evaluate", { expression: `document.querySelectorAll('.bbcfg,.bbpop').forEach(e=>e.remove());scrollTo(0,0)` });
    await send("Runtime.evaluate", { awaitPromise: true, expression: `new Promise(r=>{let n=0;(function t(){const i=document.getElementById("spot-img");if((i&&i.complete&&i.naturalWidth)||++n>40)return setTimeout(r,600);setTimeout(t,250)})()})` });
    const r = await send("Page.captureScreenshot", { format: "webp", quality: 82 });
    writeFileSync(join(OUT, s.name + ".webp"), Buffer.from(r.result.data, "base64"));
    console.log(s.name, s.w * s.dpr + "x" + s.h * s.dpr);
  }
  ws.close();
} finally { proc.kill(); }
