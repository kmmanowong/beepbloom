// ตรวจว่าสคริปต์ inline ทุกตัวในหน้าที่ build แล้ว (prod/beepbloom/**/*.html) แปลความหมายได้ (ไม่มี SyntaxError)
// รัน: node tools/check_scripts.js   · กันกรณีหน้าเกมขาวทั้งหน้าเพราะสคริปต์พังทั้งก้อน
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "prod", "beepbloom");
let bad = 0, n = 0;
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) { walk(p); continue; }
    if (!f.endsWith(".html")) continue;
    const html = fs.readFileSync(p, "utf8");
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/g)) {
      n++;
      try { new vm.Script(m[1], { filename: path.relative(ROOT, p) }); }
      catch (e) { bad++; console.log("❌", path.relative(ROOT, p), "·", e.message); }
    }
  }
})(ROOT);
console.log(bad ? `❌ ${bad}/${n} สคริปต์มี SyntaxError` : `✅ สคริปต์ inline ${n} ตัว ไม่มี SyntaxError`); process.exitCode = bad ? 1 : 0;
