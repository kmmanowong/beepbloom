// รวมข้อมูล THAI QUIZ → tq/data/tq_data.json + tq_meta.json
// ลำดับรัน: node tq/tools/tq_alpha.js ; node tq/tools/tq_vocab.js ; node tq/tools/tq_pack.js
// แถว: [id, lv, ไทย, คำอ่าน, ชนิด, [en, zh, ja, ko], ex|0 (= [ไทย, คำอ่าน, en, zh, ja, ko]), บท, หัวข้อ, ข้อมูล]
//   lv0: ชนิด = กลุ่ม (cons/vow/mark/tone) · ข้อมูล = ข้อมูลกลุ่มจาก alphabet.json · lv1+: ข้อมูล = ""
// id: lv0 = 1.. · lv1 = 10001.. · lv2 = 20001.. ตามลำดับแถวในไฟล์ (ต่อท้ายได้อย่างเดียว)
// บท: lv0 ตามที่กำหนด · lv1+ เรียงตามไฟล์ บทละ ~20 คำ
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const D = path.join(__dirname, "..", "data"), V = path.join(D, "vocab"), UNIT = 20;
const rows = [];
JSON.parse(fs.readFileSync(path.join(D, "alphabet.json"), "utf8")).forEach((r, i) =>
  rows.push([1 + i, 0, r[1], r[2], r[7], [r[3], r[4], r[5], r[6]], 0, r[0], r[7], r[8]]));
const meta = { n: {}, ids: {}, u: {}, topics: {} };
for (const lv of [1, 2, 3, 4, 5]) {
  const files = fs.existsSync(V) ? fs.readdirSync(V).filter(f => new RegExp(`^l${lv}_\\d+\\.tsv$`).test(f)).sort() : [];
  const words = [];
  for (const f of files) for (const ln of fs.readFileSync(path.join(V, f), "utf8").split(/\r?\n/)) {
    if (!ln.trim()) continue; const c = ln.split("\t").map(x => x.trim()); if (c.length !== 14) continue;
    words.push(c);
  }
  if (!words.length) continue;
  const nU = Math.max(1, Math.round(words.length / UNIT));
  words.forEach((c, i) => {
    const [topic, th, rom, pos, en, zh, ja, ko, exTh, exRom, exEn, exZh, exJa, exKo] = c;
    rows.push([lv * 10000 + 1 + i, lv, th, rom.normalize("NFC"), pos, [en, zh, ja, ko],
      exTh ? [exTh, exRom.normalize("NFC"), exEn, exZh, exJa, exKo] : 0, 1 + Math.floor(i * nU / words.length), topic, ""]);
  });
  meta.topics[lv] = [...new Set(words.map(c => c[0]))];
}
for (const lv of [...new Set(rows.map(r => r[1]))]) {
  const r = rows.filter(x => x[1] === lv);
  meta.n[lv] = r.length; meta.ids[lv] = [r[0][0], r[r.length - 1][0]]; meta.u[lv] = Math.max(...r.map(x => x[7]));
}
const blob = JSON.stringify(rows), ver = crypto.createHash("sha1").update(blob).digest("hex").slice(0, 8);
fs.writeFileSync(path.join(D, "tq_data.json"), `{"ver":"${ver}","w":${blob}}`);
fs.writeFileSync(path.join(D, "tq_meta.json"), JSON.stringify({ ver, ...meta }));
console.log("ver", ver, "· n", JSON.stringify(meta.n), "· units", JSON.stringify(meta.u), "· bytes", blob.length);
