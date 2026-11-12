// ตรวจไฟล์คำศัพท์ tq/data/vocab/l<ระดับ>_NN.tsv (TAB · ไม่มีหัวตาราง · 14 คอลัมน์)
// หัวข้อ · ไทย · คำอ่าน · ชนิด · อังกฤษ · จีน · ญี่ปุ่น · เกาหลี · ประโยคไทย · คำอ่านประโยค · แปลอังกฤษ · แปลจีน · แปลญี่ปุ่น · แปลเกาหลี
// ตรวจ: คำอ่านถูกรูปแบบ · มีความหมายครบ 4 ภาษา (ตรวจจากชนิดตัวอักษร) · ประโยคมีคำนั้น + แปลครบ · คำซ้ำทั้งไฟล์เดียวกันและข้ามระดับ
// รัน: node tq/tools/tq_vocab.js [ไฟล์ ...]
const fs = require("fs"), path = require("path"), R = require("./tq_roman.js");
const DIR = path.join(__dirname, "..", "data", "vocab");
const POS = new Set(["n", "v", "adj", "adv", "pron", "num", "cl", "part", "phr", "prep", "conj", "int", "q", "time", "place"]);
const TH = /[฀-๿]/, HAN = /[㐀-鿿]/, KANA = /[぀-ヿ]/, HANGUL = /[가-힯]/, LAT = /[A-Za-z]/;
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(DIR).filter(f => /^l\d_\d+\.tsv$/.test(f)).sort().map(f => path.join(DIR, f));
const seen = new Map(); let bad = 0, n = 0;
for (const f of files) {
  fs.readFileSync(f, "utf8").split(/\r?\n/).forEach((ln, i) => {
    if (!ln.trim()) return; n++;
    const at = `${path.basename(f)}:${i + 1}`, c = ln.split("\t").map(x => x.trim()), err = m => { bad++; console.log(`${at} ${m} | ${ln.slice(0, 80)}`); };
    if (c.length !== 14) return err(`ต้องมี 14 คอลัมน์ (มี ${c.length})`);
    const [topic, th, rom, pos, en, zh, ja, ko, exTh, exRom, exEn, exZh, exJa, exKo] = c;
    if (!topic) err("ไม่มีหัวข้อ");
    if (!TH.test(th)) return err("ไม่มีคำไทย");
    if (!R.isValid(rom)) err(`คำอ่านผิดรูปแบบ: ${rom}`);
    if (!POS.has(pos)) err(`ชนิดคำไม่รู้จัก: ${pos}`);
    if (!LAT.test(en)) err("ไม่มีความหมายอังกฤษ");
    if (!HAN.test(zh)) err("ไม่มีความหมายจีน");
    if (!(KANA.test(ja) || HAN.test(ja))) err("ไม่มีความหมายญี่ปุ่น");
    if (!HANGUL.test(ko)) err("ไม่มีความหมายเกาหลี");
    if (exTh) {
      if (!exTh.includes(th)) err("ประโยคตัวอย่างไม่มีคำนี้");
      if (!R.isValid(exRom.replace(/[.,!?'"“”‘’…:;()]/g, " "))) err(`คำอ่านประโยคผิดรูปแบบ: ${exRom}`);
      if (!LAT.test(exEn) || !HAN.test(exZh) || !(KANA.test(exJa) || HAN.test(exJa)) || !HANGUL.test(exKo)) err("ประโยคตัวอย่างต้องแปลครบ 4 ภาษา");
    }
    const key = th + "|" + rom.normalize("NFC");
    if (seen.has(key)) err(`ซ้ำกับ ${seen.get(key)}`); else seen.set(key, at);
  });
}
console.log(`ตรวจ ${n} คำ ใน ${files.length} ไฟล์ · ผิด ${bad}`);
process.exitCode = bad ? 1 : 0;
