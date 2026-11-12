// ลบคำซ้ำข้ามไฟล์ (อักษร + jyutping เหมือนกัน): เก็บตัวแรก (ระดับต่ำสุด/ไฟล์ก่อน) ลบตัวที่มาทีหลัง
// ใช้ได้เฉพาะก่อนเปิดใช้จริง (ลำดับแถว = id คำ · หลังขึ้น production ห้ามลบแถว ให้แก้ด้วยการไม่เพิ่มซ้ำแทน)
// รัน: node yue/tools/yue_dedupe.js [--dry]
const fs = require("fs"), path = require("path");
const DIR = path.join(__dirname, "..", "data", "vocab"), dry = process.argv.includes("--dry");
const files = fs.readdirSync(DIR).filter(f => /^l\d_\d+\.tsv$/.test(f)).sort();
const seen = new Map(); let removed = 0;
for (const f of files) {
  const p = path.join(DIR, f), lines = fs.readFileSync(p, "utf8").split(/\r?\n/), keep = [];
  let r = 0;
  for (const ln of lines) {
    if (!ln.trim()) continue;
    const c = ln.split("\t"), key = (c[1] || "").trim() + "|" + (c[2] || "").trim();
    if (seen.has(key)) { r++; continue; }
    seen.set(key, f); keep.push(ln);
  }
  removed += r;
  if (r) console.log(`${f}: ลบ ${r} · เหลือ ${keep.length}`);
  if (!dry && r) fs.writeFileSync(p, keep.join("\n") + "\n");
}
console.log(`${dry ? "(ทดลอง) " : ""}ลบคำซ้ำทั้งหมด ${removed} · เหลือ ${seen.size} คำ`);
