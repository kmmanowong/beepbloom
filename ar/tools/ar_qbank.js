// รวมคลังข้อไวยากรณ์ data/qbank/<ระดับ>.jsonl + data/grammar_syllabus.json → data/ar_qbank.json  · node ar/tools/ar_qbank.js
// แต่ละบรรทัด: {"t":หัวข้อ,"k":g|e|d|t,"x":โจทย์ (t = ["ความหมายไทย","English meaning"]),"c":[4 ตัวเลือก ตัวแรกถูก],"e":คำอธิบายไทย,"n":คำอธิบายอังกฤษ}
// g = เติมช่องว่าง (มี ___) · e = เลือกประโยคที่ถูก (x ว่าง) · d = บทสนทนา (A:/B: มี ___) · t = ความหมาย → เลือกภาษาอาหรับ
// รหัสข้อ = <ระดับ>-<หัวข้อ>-<ลำดับในหัวข้อ> → ห้ามสลับลำดับข้อเดิม เติมท้ายได้
const fs = require("fs"), path = require("path");
const D = path.join(__dirname, "..", "data"), QD = path.join(D, "qbank");
const LV = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };
const syl = JSON.parse(fs.readFileSync(path.join(D, "grammar_syllabus.json"), "utf8"));
const q = [], errs = [], cnt = {};
for (const f of (fs.existsSync(QD) ? fs.readdirSync(QD) : []).filter(f => /^(A1|A2|B1|B2|C1|C2)\.jsonl$/.test(f)).sort()) {
  const L = f.slice(0, 2), lv = LV[L], topics = new Set((syl[lv] || []).map(t => t[0])), seq = {};
  fs.readFileSync(path.join(QD, f), "utf8").split(/\r?\n/).forEach((line, n) => {
    if (!line.trim()) return;
    let o; try { o = JSON.parse(line); } catch (e) { errs.push(`${f}:${n + 1} JSON เสีย`); return; }
    const at = `${f}:${n + 1} [${o.t}]`;
    if (!topics.has(o.t)) errs.push(at + " หัวข้อไม่อยู่ใน grammar_syllabus.json");
    if (!["g", "e", "d", "t"].includes(o.k)) errs.push(at + " ชนิดข้อผิด: " + o.k);
    if (!Array.isArray(o.c) || o.c.length !== 4 || new Set(o.c).size !== 4 || o.c.some(c => !String(c).trim())) errs.push(at + " ต้องมี 4 ตัวเลือกไม่ซ้ำ");
    if ((o.k === "g" || o.k === "d") && !/___/.test(o.x)) errs.push(at + " โจทย์ไม่มี ___");
    if (o.k === "t" && !(Array.isArray(o.x) && o.x.length === 2 && o.x[0] && o.x[1])) errs.push(at + " ข้อ t ต้องมี x = [ไทย, อังกฤษ]");
    if (!o.e || !o.n) errs.push(at + " ไม่มีคำอธิบายไทย/อังกฤษ");
    seq[o.t] = (seq[o.t] || 0) + 1;
    q.push([`${L}-${o.t}-${String(seq[o.t]).padStart(2, "0")}`, lv, o.t, o.k, o.x, o.c, o.e, o.n]);
    cnt[lv + ":" + o.t] = (cnt[lv + ":" + o.t] || 0) + 1;
  });
}
if (errs.length) { console.error(errs.join("\n")); console.error(errs.length + " ปัญหา"); process.exit(1); }
fs.writeFileSync(path.join(D, "ar_qbank.json"), JSON.stringify({ q, topics: syl }));
console.log("ar_qbank.json", q.length, "questions ·", Object.entries(cnt).map(([k, v]) => k + "=" + v).join(" "));
