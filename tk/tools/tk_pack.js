// คนไทยแท้ต้องตอบได้ (THAI KNOW-IT-ALL) · รวมคลังคำถาม → tk/data/tk_data.json + tk_meta.json
// รัน: node tk/tools/tk_pack.js [--sample] [--strict]
//   อ่าน tk/data/raw/*.json (อาร์เรย์ของข้อ) · ข้ามไฟล์ที่ขึ้นต้นด้วย "_" และข้อที่มี "drop": true
//   --sample : รวมไฟล์ "_*.json" ด้วย (ไว้ทดสอบ) · ถ้ายังไม่มีข้อจริงเลย จะใช้ไฟล์ "_" ให้อัตโนมัติพร้อมคำเตือน
//   --strict : เจอข้อผิดพลาดแม้แต่ข้อเดียว = ออกด้วยรหัส 1 (ปกติข้ามข้อที่ผิดแล้วรายงาน)
// ข้อดิบ: {"id":"lang-001","cat":"lang","sub":"...","d":1-4,"q":"...","o":["","","",""],"a":0-3,"h":["",""],"exp":"...","src":[{"t":"","u":"https://..."}],"conf":"high|medium"}
// แถวที่แพ็ก (ลำดับคงที่: หมวดตาม CATS แล้ว id แบบเรียงเลข):
//   [id, หมวด(ดัชนี), หัวข้อย่อย, ยาก 1-4, โจทย์, [ตัวเลือก×4], เฉลย 0-3, [คำใบ้...], คำอธิบาย, [[ชื่อที่มา, url]...], มั่นใจ(1 high / 0 medium)]
// id คือคีย์เซฟของผู้เล่น (ประวัติ/ข้อที่พลาด) ห้ามเปลี่ยนหรือเอาไปใช้กับคำถามอื่น · ข้อที่ไม่ใช้แล้วให้ใส่ "drop": true แทนการลบ
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const D = path.join(__dirname, "..", "data"), RAW = path.join(D, "raw");
const CATS = ["lang", "food", "culture", "geo", "lit"];   // เพิ่มหมวดใหม่ต่อท้ายเท่านั้น (ลำดับคือดัชนีที่เซฟใช้)
const ARGS = new Set(process.argv.slice(2));
const ID_RE = /^[a-z]+-\d{1,5}[a-z]?$/;
const str = v => typeof v === "string" ? v.normalize("NFC").replace(/[​‌‍﻿]/g, "").replace(/\s+/g, " ").trim() : "";
const natural = (a, b) => { const x = a.match(/^(.*?)(\d+)([a-z]?)$/), y = b.match(/^(.*?)(\d+)([a-z]?)$/);
  if (x && y && x[1] === y[1]) return (+x[2] - +y[2]) || (x[3] < y[3] ? -1 : x[3] > y[3] ? 1 : 0); return a < b ? -1 : a > b ? 1 : 0; };

const files = fs.existsSync(RAW) ? fs.readdirSync(RAW).filter(f => f.endsWith(".json")).sort() : [];
const real = files.filter(f => !f.startsWith("_")), under = files.filter(f => f.startsWith("_"));
let use = real.slice(), sample = false;
if (ARGS.has("--sample")) { use = use.concat(under); sample = under.length > 0; }
const errs = [], warns = [], items = [];
function loadFile(f) {
  let arr; try { arr = JSON.parse(fs.readFileSync(path.join(RAW, f), "utf8")); } catch (e) { errs.push(`${f}: อ่าน JSON ไม่ได้ (${e.message})`); return []; }
  if (!Array.isArray(arr)) { errs.push(`${f}: ต้องเป็นอาร์เรย์`); return []; }
  return arr.map((x, k) => ({ x, where: `${f}#${k}` }));
}
for (const f of use) items.push(...loadFile(f));
if (!items.some(it => it.x && !it.x.drop) && !sample && under.length) {   // ยังไม่มีข้อจริง: ใช้ข้อตัวอย่างให้ build ผ่าน
  warns.push("ยังไม่มีคำถามจริงใน raw/ → ใช้ไฟล์ตัวอย่าง " + under.join(", ") + " (ห้ามขึ้นเว็บจริงด้วยข้อมูลนี้)");
  for (const f of under) items.push(...loadFile(f)); sample = true;
}

const seen = new Map(), rows = [];
let dropped = 0;
for (const { x, where } of items) {
  if (!x || typeof x !== "object") { errs.push(`${where}: ไม่ใช่ออบเจกต์`); continue; }
  if (x.drop === true) { dropped++; if (typeof x.id === "string") seen.set(x.id, where); continue; }
  const id = str(x.id), bad = m => errs.push(`${where} (${id || "?"}): ${m}`);
  if (!ID_RE.test(id)) { bad("id ต้องเป็นแบบ lang-001"); continue; }
  if (seen.has(id)) { bad(`id ซ้ำกับ ${seen.get(id)}`); continue; }
  seen.set(id, where);
  const cat = CATS.indexOf(x.cat);
  if (cat < 0) { bad(`cat ต้องเป็น ${CATS.join("/")}`); continue; }
  if (!id.startsWith(x.cat + "-")) warns.push(`${where} (${id}): id ไม่ขึ้นต้นด้วยชื่อหมวด ${x.cat}`);
  const sub = str(x.sub), q = str(x.q), exp = str(x.exp);
  if (!sub) { bad("sub ว่าง"); continue; }
  if (!q) { bad("q ว่าง"); continue; }
  if (!exp) { bad("exp ว่าง"); continue; }
  if (!Number.isInteger(x.d) || x.d < 1 || x.d > 4) { bad("d ต้องเป็น 1–4"); continue; }
  if (!Array.isArray(x.o) || x.o.length !== 4) { bad("o ต้องมี 4 ตัวเลือก"); continue; }
  const o = x.o.map(str);
  if (o.some(s => !s)) { bad("มีตัวเลือกว่าง"); continue; }
  if (new Set(o.map(s => s.toLowerCase())).size !== 4) { bad("ตัวเลือกซ้ำกัน"); continue; }
  if (!Number.isInteger(x.a) || x.a < 0 || x.a > 3) { bad("a ต้องเป็น 0–3"); continue; }
  const h = Array.isArray(x.h) ? x.h.map(str).filter(Boolean) : [];
  if (!h.length) { bad("ต้องมีคำใบ้อย่างน้อย 1 ข้อ"); continue; }
  if (h.length > 2) warns.push(`${where} (${id}): คำใบ้เกิน 2 ข้อ ใช้แค่ 2 ข้อแรก`);
  if (h.length < 2) warns.push(`${where} (${id}): มีคำใบ้ข้อเดียว`);
  const srcIn = Array.isArray(x.src) ? x.src : [], src = [];
  for (const s of srcIn) {
    const t = str(s && s.t), u = str(s && s.u);
    let ok = false; try { const U = new URL(u); ok = U.protocol === "https:" && !!U.hostname && !/["'<>\s]/.test(u); } catch (e) { }
    if (!ok) { warns.push(`${where} (${id}): ตัดที่มาที่ไม่ใช่ลิงก์ https (${u || "ว่าง"})`); continue; }
    if (src.some(z => z[1] === u)) continue;
    src.push([t || new URL(u).hostname.replace(/^www\./, ""), u]);
  }
  if (!src.length) { bad("ต้องมีที่มา (src) อย่างน้อย 1 ลิงก์ https"); continue; }
  if (x.conf !== "high" && x.conf !== "medium") { bad(`conf ต้องเป็น high หรือ medium (ได้ ${JSON.stringify(x.conf)})`); continue; }
  if (h.some(s => o[x.a] && s.includes(o[x.a]) && o[x.a].length > 3)) warns.push(`${where} (${id}): คำใบ้มีคำตอบอยู่ในตัว`);
  rows.push([id, cat, sub, x.d, q, o, x.a, h.slice(0, 2), exp, src.slice(0, 4), x.conf === "high" ? 1 : 0]);
}
rows.sort((a, b) => (a[1] - b[1]) || natural(a[0], b[0]));

for (const w of warns) console.warn("WARN", w);
for (const e of errs) console.error("ERR ", e);
if (errs.length && ARGS.has("--strict")) { console.error(`ยกเลิก: พบข้อผิดพลาด ${errs.length} รายการ (--strict)`); process.exit(1); }
if (!rows.length) { console.error("ไม่มีคำถามที่ใช้ได้เลย (ใส่ไฟล์ใน tk/data/raw/ หรือรันด้วย --sample)"); process.exit(1); }

const blob = JSON.stringify(rows), ver = crypto.createHash("sha1").update(blob).digest("hex").slice(0, 8);
const cnt = CATS.map((_, c) => [1, 2, 3, 4].map(d => rows.filter(r => r[1] === c && r[3] === d).length));
const subs = CATS.map((_, c) => { const m = {}; for (const r of rows) if (r[1] === c) m[r[2]] = (m[r[2]] || 0) + 1; return m; });
const meta = { ver, n: rows.length, cats: CATS, cnt, byCat: Object.fromEntries(CATS.map((k, c) => [k, cnt[c].reduce((a, b) => a + b, 0)])),
  byD: Object.fromEntries([1, 2, 3, 4].map(d => [d, rows.filter(r => r[3] === d).length])), subs, high: rows.filter(r => r[10]).length, sample, ids: rows.map(r => r[0]) };
fs.writeFileSync(path.join(D, "tk_data.json"), `{"ver":"${ver}","cats":${JSON.stringify(CATS)},"q":${blob}}`);
fs.writeFileSync(path.join(D, "tk_meta.json"), JSON.stringify(meta));
console.log(`ver ${ver} · ${rows.length} ข้อ${sample ? " (ข้อมูลตัวอย่าง)" : ""} · หมวด ${JSON.stringify(meta.byCat)} · ระดับ ${JSON.stringify(meta.byD)} · drop ${dropped} · ผิด ${errs.length} · เตือน ${warns.length} · ${blob.length} ไบต์`);
