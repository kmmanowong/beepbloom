// ROUND PAW PARTY · ภาพหน้าจอทุกโหมด × ทุกขนาดจอ (ตรวจเลย์เอาต์โฟกัสไพ่) → <โฟลเดอร์>/pc-<โหมด>-<ช่วง>-<จอ>.png
// ใช้หน้าพรีวิวที่ build แล้ว (dev server) · ตั้งสถานะเกมผ่าน JS ในหน้า (SET/T/KG/startMini) แล้วถ่าย: play = ก่อนเปิด · zoom = ระหว่างซูม · rev = หลังเปิด · res = หลังตอบ
// รัน: node pc/tools/pc_shots.mjs [โฟลเดอร์] [http://localhost:8791]   · เลือกบางจอ/โหมด: PC_SIZES=phone,tv1080 PC_MODES=play,king · ภาษา: PC_LANG=en
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = process.argv[2] || join(tmpdir(), "pc-shots");
const ORIGIN = (process.argv[3] || "http://localhost:8791").replace(/\/+$/, "");
const PAGE = ORIGIN + "/games/round-paw-party.html?lang=" + (process.env.PC_LANG || "th") + "&t=" + Date.now();
const CHROME = [String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`, String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
const SIZES = [
  { n: "phone", w: 390, h: 844, dpr: 2, m: true }, { n: "phone-land", w: 844, h: 390, dpr: 2, m: true },
  { n: "ipad", w: 768, h: 1024, dpr: 1, m: true }, { n: "ipad-land", w: 1024, h: 768, dpr: 1, m: true },
  { n: "desktop", w: 1440, h: 900, dpr: 1, m: false }, { n: "tv1080", w: 1920, h: 1080, dpr: 1, m: false }, { n: "tv4k", w: 3840, h: 2160, dpr: 1, m: false },
];
const NAMES = JSON.stringify(["มะลิ", "ต้นข้าว", "ภูผา", "น้ำใส", "ดาวเหนือ"]);
const BASE = `fzEnd();document.querySelectorAll('.ovl').forEach(e=>e.parentNode.innerHTML='');document.body.classList.remove('modal');FZ.on=false;fzApply();SET.names=${NAMES};SET.mode="sip";SET.theme="friends";SET.dtheme="funny";saveSet();`;
// แต่ละโหมด: setup = ตั้งสถานะ · steps = [ชื่อช่วง, โค้ดที่รัน, รอกี่ ms ก่อนถ่าย]
const deckSteps = (g, flipWait, res) => [["zoom", `$("dk-card").click()`, flipWait], ["rev", "", 2200], ...(res ? [["res", res, 1400]] : [])];
const MODES = {
  play: { setup: `T=C.newTable(SET.names,"sip");T.theme="friends";T.deck[T.pos]="7H";UNDO=[];saveT();go("play")`, steps: [["zoom", `$("p-card").click()`, 900], ["rev", "", 1800], ["show", `document.querySelector('[data-fz="show"]').click()`, 900]] },
  play9: { setup: `T=C.newTable(SET.names,"sip");T.theme="friends";T.deck[T.pos]="9S";UNDO=[];saveT();go("play")`, steps: [["rev", `$("p-card").click()`, 2700]] },
  king: { setup: `KG=newKing(SET.names,{theme:"friends",kingToo:true});KG.draw=false;KG.idea="เลข 2 กับเลข 4 เต้นคู่ 10 วินาที";KG.sel=[1,3];saveK();go("king")`, steps: [["zoom", `$("k-open").click()`, 1500], ["rev", "", 2200]] },
  hilo: { setup: `HL=null;startMini("hilo",SET.names)`, steps: [["zoom", `$("hl-up").click()`, 600], ["rev", "", 1800]] },
  bomb: { setup: `BM=null;startMini("bomb",SET.names)`, steps: [["mid", `BM.secret=37;BM.inp="50";renderBomb();document.querySelector('[data-k="OK"]').click()`, 500], ["zoom", `BM.inp="37";renderBomb();document.querySelector('#v-bomb [data-k="OK"]').click()`, 600], ["rev", "", 1800]] },
  dice: { setup: `DC=null;startMini("dice",SET.names)`, steps: [["roll", `$("dc-card").click()`, 1200], ["zoom", "", 2400], ["rev", "", 2200]] },
  hot: { setup: `HT=null;startMini("hot",SET.names)`, steps: [["run", `$("ht-card").click()`, 900], ["zoom", `HT.dl=Date.now()+30`, 700], ["rev", "", 1800]] },
  act: { setup: `DKS=null;startMini("act",SET.names)`, steps: deckSteps("act", 700, `$("dk-no").click()`) },
  tod: { setup: `DKS=null;startMini("tod",SET.names)`, steps: deckSteps("tod", 1800, `$("dk-yes").click()`) },
  chal: { setup: `DKS=null;startMini("chal",SET.names)`, steps: deckSteps("chal", 700, `$("dk-no").click()`) },
  nh: { setup: `DKS=null;startMini("nh",SET.names)`, steps: [["sus", `$("dk-card").click()`, 900], ["zoom", "", 1600], ["rev", "", 2000], ["pick", `document.querySelector('[data-w="1"]').click();document.querySelector('[data-w="3"]').click()`, 400], ["res", `$("dk-card").click()`, 1400]] },
};
const ONLY_S = process.env.PC_SIZES ? process.env.PC_SIZES.split(",") : null, ONLY_M = process.env.PC_MODES ? process.env.PC_MODES.split(",") : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
if (!CHROME) { console.error("ไม่พบ Chrome/Edge"); process.exit(1); }
mkdirSync(OUT, { recursive: true });
// โปรไฟล์ Chrome ชั่วคราว (ลบทิ้งตอนจบ) · PC_TMP = ที่วางโปรไฟล์ ถ้าไดรฟ์ temp เต็ม
const PROF = mkdtempSync(join(process.env.PC_TMP || tmpdir(), "pc-shot-"));
const port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--autoplay-policy=no-user-gesture-required", `--remote-debugging-port=${port}`, `--user-data-dir=${PROF}`, "about:blank"], { stdio: "ignore" });
try {
  for (let i = 0; i < 50; i++) { try { await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; } catch { await sleep(200); } }
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(tabs.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const wait = new Map();
  ws.addEventListener("message", ev => { const m = JSON.parse(ev.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async expr => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) console.log("  JS error:", r.result.exceptionDetails.exception?.description?.split("\n")[0] || r.result.exceptionDetails.text); return r.result?.result?.value; };
  await send("Page.enable"); await send("Network.enable"); await send("Network.setBypassServiceWorker", { bypass: true });
  const imgs = `new Promise(r=>{const a=[...document.images].filter(i=>!i.complete);if(!a.length)return r(1);let n=0;a.forEach(i=>{i.onload=i.onerror=()=>{if(++n>=a.length)r(1)}});setTimeout(r,2500)})`;
  // ตรวจ: ไพ่สูงกี่ % ของจอ · แถบปุ่มอยู่ในจอไหม · เลื่อนแนวนอนไหม
  const metrics = `(()=>{const v=document.querySelector('section.view:not([hidden])');if(!v)return '';const c=v.querySelector('.fz-cw,.dk-card,.fz-panel,.fz-multi .fz-stage'),b=v.querySelector('.fz-bar'),H=innerHeight,o=[];
    if(c){const r=c.getBoundingClientRect();o.push('card '+Math.round(r.width)+'x'+Math.round(r.height)+' ('+Math.round(100*r.height/H)+'%vh)'+(r.bottom>H+1?' CARD-BELOW-FOLD':''))}
    if(b&&getComputedStyle(b).display!=='none'){const r=b.getBoundingClientRect();if(r.bottom>H+1)o.push('bar-below-fold('+Math.round(r.bottom-H)+'px)')}
    if(document.documentElement.scrollWidth>innerWidth+2)o.push('HSCROLL '+document.documentElement.scrollWidth);return o.join(' · ')})()`;
  for (const s of SIZES) {
    if (ONLY_S && !ONLY_S.includes(s.n)) continue;
    await send("Emulation.setDeviceMetricsOverride", { width: s.w, height: s.h, deviceScaleFactor: s.dpr, mobile: s.m });
    await send("Emulation.setTouchEmulationEnabled", { enabled: s.m });
    // โหลดหน้า (ลองใหม่ถ้ายังไม่พร้อม · ครั้งแรกของโปรไฟล์ใหม่บางทีช้า)
    for (let tr = 0; tr < 3; tr++) { await send("Page.navigate", { url: PAGE }); await sleep(800); let ok = false; for (let k = 0; k < 40 && !(ok = await js(`typeof fzEnd==="function"&&typeof renderDeck==="function"`)); k++) await sleep(250); if (ok) break; }
    for (const [mk, M] of Object.entries(MODES)) {
      if (ONLY_M && !ONLY_M.includes(mk)) continue;
      const shot = async tag => {
        await js(`document.querySelectorAll('.bbcfg,.bbpop,.toast').forEach(e=>e.remove());scrollTo(0,0);1`);
        const r = await send("Page.captureScreenshot", { format: "png" });
        writeFileSync(join(OUT, `pc-${mk}-${tag}-${s.n}.png`), Buffer.from(r.result.data, "base64"));
        console.log(mk, tag, s.n, await js(metrics));
      };
      await js(BASE + M.setup + ";1"); await js(imgs); await sleep(900);
      await shot("play");
      for (const [tag, code, ms] of M.steps) { if (code) await js(code + ";1"); await sleep(ms); if (tag === "show" || tag !== "") await shot(tag); }
    }
  }
  ws.close();
} finally { proc.kill(); await sleep(800); try { rmSync(PROF, { recursive: true, force: true }); } catch {} }
console.log("→", OUT);
