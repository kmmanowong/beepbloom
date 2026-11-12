// ตรวจไฟล์คำศัพท์ yue/data/vocab/l<ระดับ>_NN.tsv
// คอลัมน์ (TAB · ไม่มีหัวตาราง): หัวข้อ · อักษรตัวเต็ม · jyutping · ชนิดคำ · ไทย · อังกฤษ · ประโยคตัวอย่าง · แปลประโยคไทย · แปลประโยคอังกฤษ
// ตรวจ: Jyutping ถูกรูปแบบ · จำนวนพยางค์ = จำนวนอักษรจีน · มีไทย+อังกฤษ · ประโยคมีคำนั้นอยู่ · คำซ้ำ (ทั้งไฟล์เดียวกันและข้ามระดับ)
// รัน: node yue/tools/yue_vocab.js [ไฟล์ ...]   (ไม่ใส่ = ตรวจทุกไฟล์)
const fs = require("fs"), path = require("path"), T = require("./yue_translit.js");
const DIR = path.join(__dirname, "..", "data", "vocab");
const POS = new Set(["n", "v", "adj", "adv", "pron", "num", "cl", "part", "phr", "prep", "conj", "int", "q", "time", "place"]);
const han = s => [...String(s)].filter(c => /[㐀-鿿豈-﫿]/.test(c)).length;
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(DIR).filter(f => /^l\d_\d+\.tsv$/.test(f)).sort().map(f => path.join(DIR, f));
const seen = new Map(); let bad = 0, n = 0;
for (const f of files) {
  const lines = fs.readFileSync(f, "utf8").split(/\r?\n/);
  lines.forEach((ln, i) => {
    if (!ln.trim()) return; n++;
    const at = `${path.basename(f)}:${i + 1}`, c = ln.split("\t"), err = m => { bad++; console.log(`${at} ${m} | ${ln.slice(0, 90)}`); };
    if (c.length !== 9) return err(`ต้องมี 9 คอลัมน์ (มี ${c.length})`);
    const [topic, w, jp, pos, th, en, ex, exTh, exEn] = c.map(x => x.trim());
    if (!topic) err("ไม่มีหัวข้อ");
    if (!w || !han(w)) return err("ไม่มีอักษรจีน");
    if (!T.isValid(jp)) return err(`Jyutping ผิดรูปแบบ: ${jp}`);
    if (T.syllables(jp).length !== han(w) && !/[A-Za-z0-9]/.test(w)) err(`จำนวนพยางค์ ${T.syllables(jp).length} ≠ อักษร ${han(w)}`);
    if (!POS.has(pos)) err(`ชนิดคำไม่รู้จัก: ${pos}`);
    if (!/[฀-๿]/.test(th)) err("ไม่มีความหมายไทย");
    if (!/[A-Za-z]/.test(en)) err("ไม่มีความหมายอังกฤษ");
    if (ex && !ex.includes(w.replace(/[／/].*$/, ""))) err("ประโยคตัวอย่างไม่มีคำนี้");
    if (ex && (!/[฀-๿]/.test(exTh) || !/[A-Za-z]/.test(exEn))) err("ประโยคตัวอย่างต้องมีคำแปลไทยและอังกฤษ");
    const key = w + "|" + jp;
    if (seen.has(key)) err(`ซ้ำกับ ${seen.get(key)}`); else seen.set(key, at);
  });
}
console.log(`ตรวจ ${n} คำ ใน ${files.length} ไฟล์ · ผิด ${bad}`);
process.exitCode = bad ? 1 : 0;
