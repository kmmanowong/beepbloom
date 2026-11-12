// รวม ar_alpha.json (ด่านตัวอักษร) + ar_vocab.json + ar_qbank.json → data/ar_data.json (ข้อมูลเกม) + data/ar_meta.json (สรุปให้หน้าเกม)
// รัน: node ar/tools/ar_letters.js && node ar/tools/ar_pack.js
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const D = path.join(__dirname, "..", "data");
const rd = (f, d) => fs.existsSync(path.join(D, f)) ? JSON.parse(fs.readFileSync(path.join(D, f), "utf8")) : d;
const A = rd("ar_alpha.json"), v = rd("ar_vocab.json", { w: [] }), q = rd("ar_qbank.json", { q: [], topics: {} });
const body = { a: A.a, units0: A.units0, w: v.w, q: q.q, topics: q.topics };
const ver = crypto.createHash("sha1").update(JSON.stringify(body)).digest("hex").slice(0, 8);
const data = { ver, ...body };
fs.writeFileSync(path.join(D, "ar_data.json"), JSON.stringify(data));
eval(fs.readFileSync(path.join(__dirname, "..", "ar_core.js"), "utf8") + ";globalThis.makeARCore=makeARCore");
const G = makeARCore(data);
const meta = { ver, lvs: [], n: {}, ids: {}, gn: {}, units: {}, quiz: {} };
for (const L of G.LVS) {
  const vs = G.W.filter(x => !x.g && x.lv === L), gs = G.W.filter(x => x.g && x.lv === L);
  if (!vs.length) continue;   // ระดับที่ยังไม่มีข้อมูล: ไม่แสดงในเกม
  meta.lvs.push(L);
  meta.n[L] = vs.length; meta.quiz[L] = G.byLv[L].length; meta.gn[L] = gs.length;
  meta.ids[L] = [Math.min(...vs.map(x => x.id)), Math.max(...vs.map(x => x.id))];
  meta.units[L] = G.unitsOf(L).map(u => u.topic ? u.topic : 0);
}
fs.writeFileSync(path.join(D, "ar_meta.json"), JSON.stringify(meta));
// ตรวจคร่าว ๆ: ทุกข้อสร้างโจทย์ได้ทุกแบบที่อนุญาต · รหัสไม่ซ้ำ
let bad = []; const r = G.rng(1);
for (const x of G.W) { if (!x.quiz) continue; for (const t of G.TYPES) if (G.okType(x, t) && !G.makeQ(x.i, t, r)) bad.push(t + ":" + (x.ar || x.sid)); }
const ids = new Set(); for (const x of G.W) { if (ids.has(x.id)) throw new Error("dup id " + x.id); ids.add(x.id); }
console.log("ver", ver, "W", G.W.length, "levels", meta.lvs.join(","), "n", JSON.stringify(meta.n), "units", Object.fromEntries(Object.entries(meta.units).map(([k, u]) => [k, u.length + " (" + u.filter(Boolean).length + " grammar)"])),
  "makeQ-fail", bad.length, bad.slice(0, 8).join(" "), "size", fs.statSync(path.join(D, "ar_data.json")).size);
