// WHO LIED? · โหลดคดีแบบเดียวกับตอน build (wl_chars + wl/cases/*.js + ทะเบียน WL_EXTRA + wl_cases + wl_engine) สำหรับเครื่องมือทดสอบใน Node
// only = "case07" → โหลดเฉพาะไฟล์คดีนั้น (ไฟล์คดีอื่นที่ยังเขียนไม่เสร็จไม่ทำให้การตรวจพัง) · syntax() ตรวจไฟล์คดีทีละไฟล์
const fs = require("fs"), path = require("path"), vm = require("vm");
const W = path.join(__dirname, "..");
function caseFiles(only) {
  const d = path.join(W, "cases");
  const all = fs.existsSync(d) ? fs.readdirSync(d).filter(f => /^case\d+\.js$/.test(f)).sort().map(f => path.join(d, f)) : [];
  return only ? all.filter(f => path.basename(f, ".js") === only) : all;
}
function syntax(files) { const bad = []; for (const f of files) { try { new vm.Script(fs.readFileSync(f, "utf8"), { filename: path.basename(f) }); } catch (e) { bad.push(path.basename(f) + ": " + e.message); } } return bad; }
function registry(files) { return "const WL_EXTRA = [" + files.map(f => "wl" + path.basename(f, ".js").replace(/^c/, "C")).join(", ") + "];\n"; }
function source(only) {   // โค้ดฝั่งเซิร์ฟเวอร์ทั้งหมดเรียงตามลำดับเดียวกับ build.py (ยกเว้น wl_server.js)
  const files = caseFiles(only), bad = syntax(files);
  if (bad.length) throw new Error("ไฟล์คดีมี SyntaxError:\n  " + bad.join("\n  "));
  return [path.join(W, "wl_chars.js"), ...files].map(f => fs.readFileSync(f, "utf8")).join("\n") + "\n" + registry(files) +
    fs.readFileSync(path.join(W, "wl_cases.js"), "utf8") + "\n" + fs.readFileSync(path.join(W, "wl_engine.js"), "utf8");
}
function engine(only) { return new Function("const module = undefined;\n" + source(only) + "\nreturn makeWL(makeWLCases(), WL_CHARS);")(); }
module.exports = { caseFiles, syntax, registry, source, engine };
