// รวม en_vocab.json + en_qbank.json → data/en_data.json (ข้อมูลเกม) + data/en_meta.json (สรุปให้หน้าเกม)
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const D = path.join(__dirname, "..", "data");
const v = JSON.parse(fs.readFileSync(path.join(D, "en_vocab.json"))), q = JSON.parse(fs.readFileSync(path.join(D, "en_qbank.json")));
const body = { w: v.w, q: q.q, topics: q.topics };
const ver = crypto.createHash("sha1").update(JSON.stringify(body)).digest("hex").slice(0, 8);
const data = { ver, ...body };
fs.writeFileSync(path.join(D, "en_data.json"), JSON.stringify(data));
eval(fs.readFileSync(path.join(__dirname, "..", "en_core.js"), "utf8") + ";globalThis.makeENCore=makeENCore");
const G = makeENCore(data);
const meta = { ver, n: {}, ids: {}, gn: {}, units: {}, quiz: {} };
for (const L of G.LVS) {
  const vs = G.W.filter(x => !x.g && x.lv === L), gs = G.W.filter(x => x.g && x.lv === L);
  meta.n[L] = vs.length; meta.quiz[L] = G.byLv[L].length; meta.gn[L] = gs.length;
  meta.ids[L] = [Math.min(...vs.map(x => x.id)), Math.max(...vs.map(x => x.id))];
  meta.units[L] = G.unitsOf(L).map(u => u.topic ? u.topic : 0);
}
fs.writeFileSync(path.join(D, "en_meta.json"), JSON.stringify(meta));
// ตรวจคร่าว ๆ: สร้างโจทย์ทุกแบบได้
let bad = 0; const r = G.rng(1);
for (const x of G.W) { if (!x.quiz) continue; for (const t of G.TYPES) if (G.okType(x, t) && !G.makeQ(x.i, t, r)) bad++; }
console.log("ver", ver, "W", G.W.length, "vocab", G.NV, "units", Object.fromEntries(Object.entries(meta.units).map(([k, u]) => [k, u.length + " (" + u.filter(Boolean).length + " grammar)"])), "makeQ-fail", bad, "size", fs.statSync(path.join(D, "en_data.json")).size);
