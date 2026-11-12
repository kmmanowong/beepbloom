// แยกไฟล์ร่างชุดคำศัพท์ (รวมไทย+อังกฤษ) → data/vocab/<ชุด>.tsv + data/vocab_en/<ชุด>.psv
// รัน: node ar/tools/ar_split.js <ไฟล์ร่าง.psv> <ชื่อชุด เช่น a2_01>
// แต่ละบรรทัด: คำอาหรับ|ชนิดคำ|ไทย|ราก|ประโยค [คำหลัก]|คำแปลไทย|English|English sentence|คำอ่านไทย (ไม่บังคับ)|คำอ่านโรมัน (ไม่บังคับ)
const fs = require("fs"), path = require("path");
const [src, name] = process.argv.slice(2);
if (!src || !/^(a1|a2|b1|b2|c1|c2)_\d{2}$/.test(name || "")) { console.error("usage: ar_split.js <draft.psv> <a2_01>"); process.exit(1); }
const D = path.join(__dirname, "..", "data"), tsv = [], en = [];
for (const line of fs.readFileSync(src, "utf8").replace(/^﻿/, "").split(/\r?\n/)) {
  if (!line.trim()) continue;
  if (line.startsWith("#")) { tsv.push(line); continue; }
  const c = line.split("|").map(s => s.trim());
  if (c.length < 8) { console.error("คอลัมน์ไม่ครบ:", line.slice(0, 60)); process.exit(1); }
  const [ar, pos, th, root, ex, exTh, e, exEn, read = "", lat = ""] = c;
  tsv.push([ar, pos, th, root, ex, exTh, read, lat].join("\t").replace(/\t+$/, ""));
  en.push([ar, e, exEn].join("|"));
}
fs.writeFileSync(path.join(D, "vocab", name + ".tsv"), tsv.join("\n") + "\n");
fs.writeFileSync(path.join(D, "vocab_en", name + ".psv"), en.join("\n") + "\n");
console.log(name, en.length, "words");
