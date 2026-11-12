// สร้างข้อของด่านตัวอักษร (lv 0) จาก data/ar_letters.json → data/ar_alpha.json  (node ar/tools/ar_letters.js)
// ทุกข้อมีรหัสคงที่ตามตำแหน่ง (เปลี่ยนลำดับในไฟล์ = รหัสเปลี่ยน → ประวัติผู้เล่นเพี้ยน ห้ามสลับลำดับ เติมท้ายได้)
const fs = require("fs"), path = require("path");
const T = require("./ar_translit.js");
const D = path.join(__dirname, "..", "data");
const SRC = JSON.parse(fs.readFileSync(path.join(D, "ar_letters.json"), "utf8"));
const LET = SRC.letters, byK = Object.fromEntries(LET.map(l => [l.k, l]));
const LATS = { "ب": "b", "ت": "t", "ث": "th", "ج": "j", "ح": "ḥ", "خ": "kh", "د": "d", "ذ": "dh", "ر": "r", "ز": "z", "س": "s", "ش": "sh", "ص": "ṣ", "ض": "ḍ", "ط": "ṭ", "ظ": "ẓ",
  "ع": "ʿ", "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "و": "w", "ي": "y" };   // เสียงพยัญชนะ (อักษรโรมัน)
// ความหมายอังกฤษของคำในบท อัล- และบทอ่านคำ (คำตัวอย่างอักษรมาจาก ar_letters.json)
const EN_W = Object.fromEntries(LET.map(l => [l.ex[0], l.ex[2]]));
Object.assign(EN_W, { "الشَّمْس": "the sun", "الْقَمَر": "the moon", "الْبَيْت": "the house", "الدَّرْس": "the lesson", "النُّور": "the light", "الْكِتَاب": "the book",
  "السَّمَاء": "the sky", "الْبَاب": "the door", "التُّفَّاح": "the apples", "الْوَلَد": "the boy", "الرَّجُل": "the man", "الْمَاء": "the water", "الطَّالِب": "the student",
  "الْقَلَم": "the pen", "الصَّبَاح": "the morning", "الْيَوْم": "today", "الزَّهْرَة": "the flower", "الْعَيْن": "the eye", "النَّجْم": "the star", "الْجَمَل": "the camel",
  "الدَّار": "the home", "الْفِيل": "the elephant", "السَّمَك": "the fish", "الْخُبْز": "the bread", "الثَّعْلَب": "the fox", "الْحِصَان": "the horse", "الضَّيْف": "the guest",
  "الْغُرْفَة": "the room", "الذَّهَب": "the gold", "الْمَدْرَسَة": "the school",
  "مَرْحَبًا": "hello", "شُكْرًا": "thank you", "نَعَمْ": "yes", "لَا": "no", "أَنَا": "I", "أَنْتَ": "you (masc.)", "بَيْت": "house", "كِتَاب": "book", "قَلَم": "pen",
  "مَاء": "water", "وَلَد": "boy", "بِنْت": "girl" });
const FAM = { b: "بتثني", j: "جحخ", d: "دذ", r: "رز", s: "سش", S: "صض", T: "طظ", A: "عغ", f: "فق", k: "كل", m: "مه" };
const famOf = ch => Object.keys(FAM).find(k => FAM[k].includes(ch)) || "";
const unitOf = k => 1 + SRC.units.findIndex(u => Array.isArray(u.letters) && u.letters.includes(k));
const F = "َ", K = "ِ", U = "ُ", SK = "ْ", SH = "ّ";
const out = [], seen = new Set();
const add = (id, kind, ar, read, th, fam, unit, x) => {
  if (seen.has(id)) throw new Error("dup id " + id); seen.add(id);
  if (!read) throw new Error("no reading " + ar);
  out.push([id, kind, ar, read, th, fam, unit, x || null]);
};

// L: อักษรเดี่ยว (ชื่อ + เสียง) · F: รูปตามตำแหน่ง (เฉพาะตัวที่ต่อทั้งสองข้าง)
LET.forEach((l, i) => {
  const name = T.toThai(l.name);
  const lat = l.k === "alif" ? "ā / ʼ" : LATS[l.ch], nlat = T.toLatin(l.name);
  add(1000 + i, "L", l.ch, l.th, name, famOf(l.ch), unitOf(l.k), { sound: l.sound, soundEn: l.soundEn, say: l.name, ex: [l.ex[0], l.ex[1], T.toThai(l.ex[0]), T.toLatin(l.ex[0]), l.ex[2]], lat, nlat });
  if (!T.NONJOIN.has(l.ch)) { const f = T.forms(l.ch); add(1100 + i, "F", l.ch, l.th, name, famOf(l.ch), 12, { f: { ini: f.ini, med: f.med, fin: f.fin }, say: l.name, lat, nlat }); }
});
// S: พยางค์ · บท 8 สระสั้น · บท 9 สระยาว · บท 10 ซุกูน/ชัดดะฮ์ · บท 11 ตันวีน/ตาอ์มัรบูเฏาะฮ์
const CONS = LET.filter(l => l.k !== "alif");
const syl = (id, ar, fam, unit) => add(id, "S", ar, T.toThai(ar), "", fam, unit, { say: ar, lat: T.toLatin(ar) });
CONS.forEach((l, i) => {
  [F, K, U].forEach((v, k) => syl(2000 + i * 3 + k, l.ch + v, l.k, 8));
  [F + "ا", K + "ي", U + "و"].forEach((v, k) => syl(3000 + i * 3 + k, l.ch + v, l.k, 9));
  ["ً", "ٍ", "ٌ"].forEach((v, k) => syl(5000 + i * 3 + k, l.ch + v + (k === 0 ? "ا" : ""), l.k, 11));
  syl(5200 + i, l.ch + F + "ة", l.k, 11);
});
// บท 10: คู่พยัญชนะคงที่ (สุ่มแบบกำหนดเมล็ด) → CaCْ และ CaCّa
{ let s = 7; const r = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let n = 0; n < 28; n++) {
    const a = CONS[Math.floor(r() * CONS.length)], b = CONS[Math.floor(r() * CONS.length)];
    if (a === b) continue;
    syl(4000 + n, a.ch + F + b.ch + SK, a.k, 10);
    syl(4100 + n, a.ch + F + b.ch + SH + F, a.k, 10);
  } }
// A: อัล- กับอักษรสุริยะ/จันทรา (คำนามที่รู้จักกันดี)
const AL = [["الشَّمْس", "ดวงอาทิตย์"], ["الْقَمَر", "ดวงจันทร์"], ["الْبَيْت", "บ้าน"], ["الدَّرْس", "บทเรียน"], ["النُّور", "แสงสว่าง"], ["الْكِتَاب", "หนังสือ"],
  ["السَّمَاء", "ท้องฟ้า"], ["الْبَاب", "ประตู"], ["التُّفَّاح", "แอปเปิล"], ["الْوَلَد", "เด็กชาย"], ["الرَّجُل", "ผู้ชาย"], ["الْمَاء", "น้ำ"], ["الطَّالِب", "นักเรียน"],
  ["الْقَلَم", "ปากกา"], ["الصَّبَاح", "ตอนเช้า"], ["الْيَوْم", "วันนี้"], ["الزَّهْرَة", "ดอกไม้"], ["الْعَيْن", "ดวงตา"], ["النَّجْم", "ดวงดาว"], ["الْجَمَل", "อูฐ"],
  ["الدَّار", "บ้าน (ที่พัก)"], ["الْفِيل", "ช้าง"], ["السَّمَك", "ปลา"], ["الْخُبْز", "ขนมปัง"], ["الثَّعْلَب", "สุนัขจิ้งจอก"], ["الْحِصَان", "ม้า"], ["الضَّيْف", "แขก"], ["الْغُرْفَة", "ห้อง"],
  ["الذَّهَب", "ทองคำ"], ["الْمَدْرَسَة", "โรงเรียน"]];
AL.forEach(([w, th], i) => {
  const ch = [...w.replace(/[ً-ْ]/g, "")][2], sun = T.SUN.has(ch);
  const base = w.slice(w.indexOf("ل") + 1).replace(/^ْ/, "").replace(/^(.)([ً-ِ]*)ّ/, "$1$2");   // NFC เรียง ฟัตหะฮ์ ก่อน ชัดดะฮ์
  const baseTh = T.toThai(base);
  const bad = sun ? "อัล" + baseTh : "อั" + baseTh.replace(/^[เแโใไ]/, "")[0] + baseTh;
  const baseLat = T.toLatin(base), badLat = sun ? "al-" + baseLat : "a" + baseLat.match(/^(sh|th|dh|kh|gh|.)/)[0] + "-" + baseLat;
  add(6000 + i, "A", w, T.toThai(w), th, sun ? "sun" : "moon", 13, { sun, bad, badLat, say: w, lat: T.toLatin(w), en: EN_W[w] });
});
// R: อ่านคำแรก (คำตัวอย่างของแต่ละอักษร + คำทักทาย)
const RD = LET.map(l => [l.ex[0], l.ex[1]]).concat([["مَرْحَبًا", "สวัสดี"], ["شُكْرًا", "ขอบคุณ"], ["نَعَمْ", "ใช่"], ["لَا", "ไม่"], ["أَنَا", "ฉัน"], ["أَنْتَ", "คุณ (ผู้ชาย)"],
  ["بَيْت", "บ้าน"], ["كِتَاب", "หนังสือ"], ["قَلَم", "ปากกา"], ["مَاء", "น้ำ"], ["وَلَد", "เด็กชาย"], ["بِنْت", "เด็กหญิง"]]);
RD.forEach(([w, th], i) => add(7000 + i, "R", w, T.toThai(w), th, "", 14, { say: w, lat: T.toLatin(w), en: EN_W[w] }));
const noEn = out.filter(a => (a[1] === "A" || a[1] === "R") && !a[7].en).map(a => a[2]);
if (noEn.length) throw new Error("ไม่มีความหมายอังกฤษ: " + noEn.join(" "));

const units0 = SRC.units.map(u => [u.k, u.th, u.en]);
fs.writeFileSync(path.join(D, "ar_alpha.json"), JSON.stringify({ a: out, units0 }, null, 0));
const cnt = {}; for (const a of out) cnt[a[1]] = (cnt[a[1]] || 0) + 1;
console.log("ar_alpha.json", out.length, "items", JSON.stringify(cnt));
