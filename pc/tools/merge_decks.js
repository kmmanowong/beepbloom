// ROUND PAW PARTY · รวมเนื้อหาไพ่ปาร์ตี้ที่เพิ่ม (pc/_add_act.js · _add_tod.js · _add_chal.js) เข้า pc/pc_decks_data.js
// ตรวจ: จำนวนไทย = อังกฤษ · ไพ่ท้าทายจับเวลาตรงกันทั้งสองภาษา · ไม่ซ้ำกับของเดิม · มีแต่ {p} · แล้วเขียนไฟล์ใหม่ (รายการละบรรทัด อ่านง่าย)
// รัน: node pc/tools/merge_decks.js   (ไฟล์ _add_*.js ที่ไม่มีจะข้ามไป · รวมเสร็จแล้วลบ _add_*.js ทิ้งได้)
const fs = require("fs"), path = require("path");
const PC = path.join(__dirname, ".."), F = path.join(PC, "pc_decks_data.js");
const src = fs.readFileSync(F, "utf8");
const { DECK_CATS, DECK_LAB, DECKS } = new Function(src + ";return {DECK_CATS,DECK_LAB,DECKS}")();
const load = (f, name) => { const p = path.join(PC, f); if (!fs.existsSync(p)) return null; return new Function(fs.readFileSync(p, "utf8") + ";return " + name)(); };
const norm = x => String(Array.isArray(x) ? x[0] : x).trim().toLowerCase();
const fail = m => { console.error("✗ " + m); process.exitCode = 1; };
function addList(cur, add, tag) {
  const seen = new Set(cur.map(norm)), out = cur.slice();
  for (const x of add) { const t = String(Array.isArray(x) ? x[0] : x); if (/\{(?!p\})/.test(t)) fail(tag + " เครื่องหมาย { แปลก: " + t); if (seen.has(norm(x))) { fail(tag + " ซ้ำ: " + t); continue; } seen.add(norm(x)); out.push(x); }
  return out;
}
const A = { act: load("_add_act.js", "ADD_ACT"), tod: load("_add_tod.js", "ADD_TOD"), chal: load("_add_chal.js", "ADD_CHAL") };
for (const g of ["act", "tod", "chal"]) {
  const add = A[g]; if (!add) { console.log(g, "ไม่มีไฟล์เพิ่ม · ข้าม"); continue; }
  for (const lg of ["th", "en"]) for (const c of DECK_CATS) {
    if (g === "tod") for (const k of ["t", "d"]) DECKS.tod[lg][c][k] = addList(DECKS.tod[lg][c][k], add[lg][c][k], `tod.${lg}.${c}.${k}`);
    else DECKS[g][lg][c] = addList(DECKS[g][lg][c], add[lg][c], `${g}.${lg}.${c}`);
  }
}
// ตรวจไทย/อังกฤษคู่กัน
for (const g of ["act", "tod", "chal"]) for (const c of DECK_CATS) {
  const piles = g === "tod" ? ["t", "d"] : [null];
  for (const k of piles) {
    const th = k ? DECKS[g].th[c][k] : DECKS[g].th[c], en = k ? DECKS[g].en[c][k] : DECKS[g].en[c];
    if (th.length !== en.length) fail(`${g}.${c}${k ? "." + k : ""}: ไทย ${th.length} ≠ อังกฤษ ${en.length}`);
    if (g === "chal") th.forEach((x, i) => { const a = Array.isArray(x) ? x[1] : 0, b = Array.isArray(en[i]) ? en[i][1] : 0; if (a !== b) fail(`chal.${c}[${i}] เวลาไม่ตรง ${a}/${b}`); if (a && (a < 10 || a > 60)) fail(`chal.${c}[${i}] เวลา ${a}`); });
    console.log(`${g}.${c}${k ? "." + k : ""}: ${th.length}`);
  }
}
if (process.exitCode) { console.error("ไม่เขียนไฟล์ (มีข้อผิดพลาด)"); process.exit(1); }
// เขียนใหม่: หัวไฟล์เดิม + DECK_CATS/DECK_LAB เดิม + DECKS รายการละบรรทัด
const J = x => JSON.stringify(x);
const list = (a, ind) => "[\n" + a.map(x => ind + "  " + J(x)).join(",\n") + "\n" + ind + "]";
let out = src.slice(0, src.indexOf("const DECK_CATS"));
out += "const DECK_CATS=" + J(DECK_CATS) + ";\nconst DECK_LAB=" + J(DECK_LAB) + ";\nconst DECKS={\n";
out += ["act", "tod", "chal"].map(g => " " + g + ":{\n" + ["th", "en"].map(lg => "  " + lg + ":{\n" + DECK_CATS.map(c => {
  const v = DECKS[g][lg][c];
  return "   " + c + ":" + (g === "tod" ? "{t:" + list(v.t, "    ") + ",d:" + list(v.d, "    ") + "}" : list(v, "   "));
}).join(",\n") + "\n  }").join(",\n") + "\n }").join(",\n") + "\n};\n";
fs.writeFileSync(F, out);
new Function(out + ";return DECKS")();   // ตรวจว่าไฟล์ใหม่ใช้งานได้
console.log("✓ เขียน " + F);
