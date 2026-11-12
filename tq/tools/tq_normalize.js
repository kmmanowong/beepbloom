// ปรับคำอ่านทุกไฟล์ให้ตรงข้อตกลงใน data/ROMAN_GUIDE.md (Conventions)
//   -วย → ua + y (sǔai → sǔay) · ฉัน chǎn · เขา kǎo · ไหม mǎi (เฉพาะแถวที่ตัวเขียนไทยมีคำนั้นและไม่มีรูปพูด)
// รัน: node tq/tools/tq_normalize.js [--dry]
const fs = require("fs"), path = require("path");
const DIR = path.join(__dirname, "..", "data", "vocab"), dry = process.argv.includes("--dry");
const B = "(?=$|[\\s\\-.,!?])", S = "(^|[\\s\\-])";
function fix(rom, th) {
  let s = rom.normalize("NFD");
  s = s.replace(new RegExp("(u[\\u0300-\\u036f]?a)i" + B, "g"), "$1y");
  const word = (re, to) => { s = s.replace(new RegExp(S + re + B, "g"), "$1" + to.normalize("NFD")); };
  if (th.includes("ฉัน")) word("chán", "chǎn");
  if (th.includes("เขา")) word("káo", "kǎo");
  if (th.includes("ไหม") && !th.includes("มั้ย")) word("mái", "mǎi");
  return s.normalize("NFC");
}
let changed = 0;
for (const f of fs.readdirSync(DIR).filter(f => /^l\d_\d+\.tsv$/.test(f)).sort()) {
  const p = path.join(DIR, f), out = [];
  let n = 0;
  for (const ln of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    if (!ln.trim()) continue;
    const c = ln.split("\t");
    if (c.length === 14) {
      const a = fix(c[2], c[1]), b = fix(c[9], c[8]);
      if (a !== c[2] || b !== c[9]) { n++; if (dry && n <= 5) console.log(f, c[2], "→", a, "|", c[9], "→", b); }
      c[2] = a; c[9] = b;
    }
    out.push(c.join("\t"));
  }
  changed += n; console.log(f, "แก้", n, "แถว");
  if (!dry) fs.writeFileSync(p, out.join("\n") + "\n");
}
console.log(dry ? "(ทดลอง)" : "", "รวมแก้", changed, "แถว");
