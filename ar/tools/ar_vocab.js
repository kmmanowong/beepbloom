// รวมคลังคำศัพท์ data/vocab/*.tsv → data/ar_vocab.json (ตรวจรูปแบบตาม data/AUTHOR_GUIDE.md)  · node ar/tools/ar_vocab.js
const fs = require("fs"), path = require("path");
const T = require("./ar_translit.js");
const D = path.join(__dirname, "..", "data"), VD = path.join(D, "vocab");
const LV = { a1: 1, a2: 2, b1: 3, b2: 4, c1: 5, c2: 6 };
const POS = new Set(["noun", "verb", "adjective", "adverb", "pronoun", "preposition", "conjunction", "number", "particle", "interjection", "phrase", "question", "demonstrative"]);
const norm = s => T.strip(s).replace(/[ٱأإآ]/g, "ا").replace(/ة/g, "ت").replace(/ى/g, "ي").replace(/[ئؤ]/g, "ء").replace(/[‌-‏]/g, "");
const LETTER = /[ء-ي]/g, MARK = /[ً-ْٰ]/g;
const files = fs.existsSync(VD) ? fs.readdirSync(VD).filter(f => /^(a1|a2|b1|b2|c1|c2)_\d+\.tsv$/.test(f)).sort() : [];
const w = [], errs = [], seq = {}, seen = new Map();
// คำแปลอังกฤษ: data/vocab_en/<ชื่อชุด>.psv  (คำอาหรับ|ความหมาย|คำแปลประโยค) จับคู่ด้วยคำอาหรับ (มีสระ)
const EN = {};
for (const f of files) {
  const p = path.join(D, "vocab_en", f.replace(/\.tsv$/, ".psv")), m = new Map();
  if (fs.existsSync(p)) for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) { if (!line.trim() || line.startsWith("#")) continue; const [a, en, exEn = ""] = line.split("|").map(s => s.trim()); m.set(a.normalize("NFC"), [en, exEn]); }
  EN[f] = m;
}
for (const f of files) {
  const lv = LV[f.slice(0, 2)];
  fs.readFileSync(path.join(VD, f), "utf8").replace(/^﻿/, "").split(/\r?\n/).forEach((line, n) => {
    if (!line.trim() || line.startsWith("#")) return;
    const [ar, pos, th, root = "", ex = "", exTh = "", read = "", lat = ""] = line.split("\t").map(s => s.trim());
    const at = `${f}:${n + 1} ${ar}`;
    seq[lv] = (seq[lv] || 0) + 1;
    const id = lv * 10000 + seq[lv];
    if (!ar || !pos || !th) { errs.push(at + " · ขาดคอลัมน์ ar/pos/th"); return; }
    if (!POS.has(pos)) errs.push(at + " · ชนิดคำไม่รู้จัก: " + pos);
    const nl = (T.strip(ar).match(LETTER) || []).length, nm = (ar.match(MARK) || []).length;
    if (nl > 1 && nm < Math.ceil((nl - 1) / 2)) errs.push(at + " · ฮะเราะกาตไม่ครบ");
    const m = ex.match(/\[([^\]]+)\]/);
    if (!m) errs.push(at + " · ประโยคตัวอย่างไม่มี [คำหลัก]");
    else if (!norm(m[1]).includes(norm(ar).replace(/^ال/, "")) && !(pos === "verb" && norm(m[1]).length >= 2)) errs.push(at + " · คำใน [ ] ไม่ตรงกับคำหลัก: " + m[1]);
    if (ex && !exTh) errs.push(at + " · ไม่มีคำแปลประโยค");
    if (/[฀-๿]/.test(ar + ex) || /[؀-ۿ]/.test(read + exTh)) errs.push(at + " · ปนอักษรผิดช่อง (ไทยในช่องอาหรับ หรืออาหรับในช่องไทย)");
    const key = ar.normalize("NFC") + "|" + pos;   // เทียบแบบมีสระ (أَنْتَ ≠ أَنْتِ) · ข้ามระดับด้วย (คำ A1 ไม่ควรซ้ำใน A2)
    if (seen.has(key)) errs.push(at + " · ซ้ำกับ " + seen.get(key)); else seen.set(key, at);
    const en = EN[f].get(ar.normalize("NFC")); EN[f].delete(ar.normalize("NFC"));
    if (!en || !en[0]) errs.push(at + " · ไม่มีความหมายภาษาอังกฤษใน vocab_en/" + f.replace(/\.tsv$/, ".psv"));
    else if (ex && !en[1]) errs.push(at + " · ไม่มีคำแปลประโยคภาษาอังกฤษ");
    w.push([id, lv, ar, pos, th, read || T.toThai(ar), root, ex, exTh, lat || T.toLatin(ar), en ? en[0] : "", en ? en[1] : ""]);
  });
}
for (const [f, m] of Object.entries(EN)) for (const a of m.keys()) errs.push(f + " · คำใน vocab_en ไม่มีในคลัง (สะกด/สระไม่ตรง?): " + a);
if (errs.length) { console.error(errs.join("\n")); console.error(errs.length + " ปัญหา"); process.exit(1); }
fs.writeFileSync(path.join(D, "ar_vocab.json"), JSON.stringify({ w }));
const cnt = {}; for (const x of w) cnt[x[1]] = (cnt[x[1]] || 0) + 1;
console.log("ar_vocab.json", w.length, "words", JSON.stringify(cnt), "from", files.length, "files");
