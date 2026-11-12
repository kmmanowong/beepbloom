// ใครคือหมาป่า · ภาพหน้าจอทุกช่วงเกม × ทุกขนาดจอ (ตรวจเลย์เอาต์จอใหญ่/ไอแพด/มือถือ) → <โฟลเดอร์>/ww-<ช่วง>-<มุมมอง>-<จอ>.png
// สถานะเกมสร้างในเครื่องด้วยเซิร์ฟเวอร์ตัวจริงบน D1 จำลอง (เวลาจำลอง) แล้ววาดในหน้าเกมจริงแบบหยุดโพล · หน้าเว็บจากเซิร์ฟเวอร์ที่รันอยู่ (node ww/tools/ww_dev.js)
// รัน: node ww/tools/ww_shots.js [โฟลเดอร์] [http://localhost:8792]   · WW_SIZES=desk1920,phone เลือกขนาด · WW_TMP ย้ายโปรไฟล์ Chrome ชั่วคราว
const { spawn } = require("child_process"), fs = require("fs"), os = require("os"), path = require("path");
const { d1, loadApi, SCHEMA } = require("./ww_d1.js");
const OUT = process.argv[2] || "ww-shots", ORIGIN = (process.argv[3] || "http://localhost:8792").replace(/\/+$/, ""), PAGE = ORIGIN + "/games/werewolf?lang=th";
const CHROME = [String.raw`C:\Program Files\Google\Chrome\Application\chrome.exe`, String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, "/usr/bin/google-chrome"].find(fs.existsSync);
const SIZES = [{ n: "phone", w: 390, h: 844, dpr: 2, m: true }, { n: "ipad", w: 768, h: 1024, dpr: 1, m: true }, { n: "ipad-land", w: 1024, h: 768, dpr: 1, m: true },
  { n: "desk1280", w: 1280, h: 800, dpr: 1 }, { n: "desk1440", w: 1440, h: 900, dpr: 1 }, { n: "desk1920", w: 1914, h: 1515, dpr: 1 }, { n: "desk2560", w: 2560, h: 1440, dpr: 1 }]
  .filter(s => !process.env.WW_SIZES || process.env.WW_SIZES.split(",").includes(s.n));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  // ---------- สร้างสถานะทุกช่วง: เจ้าของห้องคุมเกม (ไม่เล่น) + ผู้เล่น 8 คน ----------
  const db = d1(); for (const s of SCHEMA) db.raw.exec(s);
  const api = loadApi(); let t = 1_800_000_000_000;
  const call = async (method, p, body) => { const url = new URL("https://x" + p); if (method === "GET") for (const k in body) url.searchParams.set(k, body[k]);
    const res = await api({ method }, db, url, method === "POST" ? body : null, t, "ip"); const j = await res.json(); if (j.error) throw new Error(p + " " + j.error); return j; };
  const r = await call("POST", "/api/ww/rooms", { name: "ครูเอ", lang: "th", play: false }), code = r.code, gm = r.pid;
  const names = ["ขุนหลวงน้อย", "พลายแก้ว", "ศรีมาลา", "ขุนช้าง", "นางวันทอง", "พระไวย", "สร้อยฟ้า", "Somchai Longname"];
  const raw = () => JSON.parse(db.raw.prepare("SELECT data FROM ww_rooms WHERE code = ?").get(code).data);
  const st = pid => call("GET", "/api/ww/state", pid ? { code, pid, lang: "th" } : { code, screen: 1, lang: "th" });
  const snaps = [], ps = [];
  const snap = async (tag, who) => { for (const w of who) snaps.push({ tag, w, pid: w === "gm" ? gm : w === "scr" ? null : ps[+w.slice(1)], f: await st(w === "gm" ? gm : w === "scr" ? null : ps[+w.slice(1)]) }); };
  await snap("lobby0", ["gm", "scr"]);
  for (const n of names) ps.push((await call("POST", "/api/ww/join", { code, name: n })).pid);
  await snap("lobby", ["gm", "p0", "scr"]);
  await call("POST", "/api/ww/act", { code, pid: gm, act: "start" });
  const roles = ["werewolf", "seer", "villager", "werewolf", "witch", "guardian", "hunter", "villager"];
  { const s = raw(); s.g.role = roles.slice(); s.g.setup = roles.reduce((o, x) => (o[x] = (o[x] || 0) + 1, o), {}); db.raw.prepare("UPDATE ww_rooms SET data = ?, rev = rev + 1 WHERE code = ?").run(JSON.stringify(s), code); }
  const seatPid = () => raw().g.seats.map(s => s.pid);
  const A = (seat, a) => call("POST", "/api/ww/act", Object.assign({ code, pid: seatPid()[seat] }, a));
  const pollAll = async () => { await st(gm); for (const p of seatPid()) await st(p); };
  const go = async ph => { for (let k = 0; k < 1500; k++) { await pollAll(); const g = raw().g; if (g.ph === ph || g.ph === "end") return; t += 1000; } throw new Error("never " + ph); };
  await pollAll(); ps.splice(0, ps.length, ...seatPid());
  await snap("role", ["gm", "p0", "scr"]);
  await call("POST", "/api/ww/act", { code, pid: gm, act: "skip" }); await go("n1");
  await snap("night", ["gm", "p0", "p1", "scr"]);
  await go("talk"); await snap("day", ["gm", "p2", "scr"]);
  const alive = () => raw().g.alive.map((a, i) => a ? i : -1).filter(i => i >= 0);
  { const al = alive(), tg = al.includes(0) ? 0 : al[0], by = al.find(i => i !== tg), sec = al.find(i => i !== tg && i !== by);
    await A(by, { act: "nom", t: tg }); await A(sec, { act: "second" }); await A(tg, { act: "done" }); await pollAll();
    await snap("vote", ["gm", "p2", "scr"]);
    const g = raw().g; for (const i of alive()) if (i !== g.hush && i !== g.exile) try { await A(i, { act: "vote", y: i % 3 !== 0 }); } catch (e) {} }
  await go("vres"); await snap("vres", ["gm", "p2", "scr"]);
  // จบเกมเร็ว: หมาป่าตายหมด → หมู่บ้านชนะในการเปลี่ยนช่วงถัดไป
  { const s = raw(); s.g.role.forEach((x, i) => { if (x === "werewolf") s.g.alive[i] = false; }); db.raw.prepare("UPDATE ww_rooms SET data = ?, rev = rev + 1 WHERE code = ?").run(JSON.stringify(s), code); }
  await go("end"); await snap("end", ["gm", "p2", "scr"]);
  console.log("states:", snaps.length, "room", code, "end ph", raw().g.ph);

  // ---------- วาดในหน้าเกมจริง ----------
  fs.mkdirSync(OUT, { recursive: true });
  const port = 9300 + Math.floor(Math.random() * 500), PROF = fs.mkdtempSync(path.join(process.env.WW_TMP || os.tmpdir(), "ww-shot-"));
  const proc = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${PROF}`, "about:blank"], { stdio: "ignore" });
  try {
    for (let i = 0; i < 50; i++) { try { await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; } catch { await sleep(200); } }
    const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const ws = new WebSocket(tabs.find(x => x.type === "page").webSocketDebuggerUrl); await new Promise(r => ws.addEventListener("open", r, { once: true }));
    let id = 0; const wait = new Map();
    ws.addEventListener("message", ev => { const m = JSON.parse(ev.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
    const send = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
    const js = async expr => { const m = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (m.result && m.result.exceptionDetails) console.log("JS!", m.result.exceptionDetails.exception && m.result.exceptionDetails.exception.description); return m.result && m.result.result && m.result.result.value; };
    await send("Page.enable");
    const only = process.env.WW_TAGS ? process.env.WW_TAGS.split(",") : null;
    for (const size of SIZES) {
      await send("Emulation.setDeviceMetricsOverride", { width: size.w, height: size.h, deviceScaleFactor: size.dpr, mobile: !!size.m });
      await send("Emulation.setTouchEmulationEnabled", { enabled: !!size.m });
      for (const s of snaps) {
        if (only && !only.includes(s.tag)) continue;
        if (s.w === "scr" && size.m && size.n === "phone") continue;
        let ok = false;
        for (let k = 0; k < 4 && !ok; k++) { await send("Page.navigate", { url: PAGE }); await sleep(700 + k * 800);
          ok = await js(`new Promise(r=>{let n=0;(function t(){if(typeof stopPoll==="function")return r(true);if(++n>40)return r(false);setTimeout(t,100)})()})`); }
        if (!ok) { console.log("page not ready", s.tag, s.w, size.n, await js("document.readyState+' '+document.scripts.length+' '+document.title")); continue; }
        await js(`(()=>{const f=${JSON.stringify(s.f)};stopPoll();S.code=${JSON.stringify(code)};S.pid=${JSON.stringify(s.pid)};S.screen=${s.w === "scr"};S.off=f.now-Date.now();S.key="";S.st=null;show("room");document.body.classList.toggle("ww-scr",S.screen);apply(f);return 1})()`);
        await sleep(500);
        await js(`document.querySelectorAll('.bbcfg,.bbpop').forEach(e=>e.remove());scrollTo(0,0);1`);
        if (process.env.WW_EVAL) console.log(s.tag, s.w, size.n, JSON.stringify(await js(process.env.WW_EVAL)));
        const lm = await send("Page.getLayoutMetrics"), cs = lm.result.cssContentSize, h = Math.min(5000, Math.ceil(cs.height));
        const hs = await js(`document.documentElement.scrollWidth>innerWidth+1?document.documentElement.scrollWidth:0`);
        if (hs) console.log("HSCROLL", s.tag, s.w, size.n, hs);
        const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: size.w, height: h, scale: size.dpr > 1 ? 0.6 : 0.5 } });
        fs.writeFileSync(path.join(OUT, `ww-${s.tag}-${s.w}-${size.n}.png`), Buffer.from(shot.result.data, "base64"));
      }
    }
    ws.close();
  } finally { proc.kill(); await sleep(500); try { fs.rmSync(PROF, { recursive: true, force: true }); } catch (e) {} }
  console.log("done →", OUT);
})().catch(e => { console.error(e); process.exit(1); });
