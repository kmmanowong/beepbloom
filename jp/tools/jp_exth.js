// คำแปลไทยของประโยคตัวอย่าง: jp/data/ex_th/xNN.tsv (id<TAB>ไทย) → ex[3] ใน jp/data/jp_data.json
// ลำดับรัน: python jp/tools/jp_merge.py ; node jp/tools/jp_kana.js ; node jp/tools/jp_exth.js
// ต้นฉบับให้แปล: jp/data/ex_src/xNN.tsv (id, คำ, ความหมายไทย, ประโยคญี่ปุ่น, คำแปลอังกฤษ)
// ตรวจ: id ต้องมีประโยคตัวอย่างจริง · ห้ามซ้ำ · ต้องเป็นอักษรไทย · ไม่มีอังกฤษยาว ๆ ปน · ความยาวไม่ผิดสังเกต
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const D = path.join(__dirname, "..", "data"), TH = path.join(D, "ex_th");
const f = path.join(D, "jp_data.json"), d = JSON.parse(fs.readFileSync(f, "utf8"));
const byId = new Map(d.w.map(r => [r[0], r]));
const tr = new Map(), bad = [];
for (const fn of fs.existsSync(TH) ? fs.readdirSync(TH).filter(x => /^x\d+\.tsv$/.test(x)).sort() : []) {
  fs.readFileSync(path.join(TH, fn), "utf8").split(/\r?\n/).forEach((ln, i) => {
    if (!ln.trim()) return;
    const tab = ln.indexOf("\t"), id = +ln.slice(0, tab), th = ln.slice(tab + 1).trim(), r = byId.get(id), at = `${fn}:${i + 1}`;
    if (tab < 0 || !Number.isInteger(id)) return bad.push(`${at} รูปแบบผิด`);
    if (!r || !r[8]) return bad.push(`${at} id ${id} ไม่มีประโยคตัวอย่าง`);
    if (tr.has(id)) return bad.push(`${at} id ${id} ซ้ำ`);
    if (!/[฀-๿]/.test(th)) return bad.push(`${at} id ${id} ไม่ใช่ภาษาไทย: ${th}`);
    if (/[A-Za-z]{4,}/.test(th)) bad.push(`${at} id ${id} มีอังกฤษปน (เตือน): ${th}`);
    if (/[぀-ヿ一-鿿]/.test(th)) bad.push(`${at} id ${id} มีอักษรญี่ปุ่นปน (เตือน): ${th}`);
    const ratio = [...th].length / Math.max(1, [...r[8][1]].length);
    if (ratio < 0.25 || ratio > 3) bad.push(`${at} id ${id} ความยาวผิดสังเกต (${ratio.toFixed(2)}): ${th}`);
    tr.set(id, th);
  });
}
let n = 0, miss = 0;
for (const r of d.w) if (r[8]) { r[8] = r[8].slice(0, 3); if (tr.has(r[0])) { r[8][3] = tr.get(r[0]); n++; } else miss++; }
const blob = JSON.stringify(d.w), ver = crypto.createHash("sha1").update(blob).digest("hex").slice(0, 8);
fs.writeFileSync(f, `{"ver":"${ver}","w":${blob}}`);
const mf = path.join(D, "jp_meta.json"), meta = JSON.parse(fs.readFileSync(mf, "utf8")); meta.ver = ver; fs.writeFileSync(mf, JSON.stringify(meta));
console.log(`ประโยคมีคำแปลไทย ${n} · ยังไม่มี ${miss} · ver ${ver}`);
if (bad.length) { console.log(`ข้อสังเกต ${bad.length} รายการ:`); for (const b of bad.slice(0, 40)) console.log(" -", b); }
if (bad.some(b => !/\(เตือน\)|ความยาว/.test(b))) process.exitCode = 1;
