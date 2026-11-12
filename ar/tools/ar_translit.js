// ARABIC: แปลงคำอาหรับที่ใส่ฮะเราะกาตครบ → คำอ่านไทย (ตามกฎใน data/TRANSLIT_GUIDE.md)
// ใช้ได้ทั้ง node (เครื่องมือสร้างข้อมูล) และเบราว์เซอร์ · ไม่มี dependency
// ข้อตกลง: คำศัพท์เขียนแบบหยุดอ่าน (วักฟ์) ไม่ใส่สระท้ายคำ · ทุกพยัญชนะที่ไม่มีสระต้องใส่สุกูน (ْ) ยกเว้นตัวท้ายคำ
(function (root) {
  const FATHA = "َ", KASRA = "ِ", DAMMA = "ُ", SUKUN = "ْ", SHADDA = "ّ",
    TAN_F = "ً", TAN_D = "ٌ", TAN_K = "ٍ", DAGGER = "ٰ", MADDA = "ٓ", WASLA = "ٱ";
  // พยัญชนะ → [ต้นพยางค์ไทย, เสียงหนัก (สระ a ออกเสียงเป็น อ)]
  const C = {
    "ء": ["อ"], "أ": ["อ"], "إ": ["อ"], "ؤ": ["อ"], "ئ": ["อ"], "ا": ["อ"],
    "ب": ["บ"], "ت": ["ต"], "ث": ["ษ"], "ج": ["จ"], "ح": ["ฮ"], "خ": ["ข", 1], "د": ["ด"], "ذ": ["ฑ"],
    "ر": ["ร"], "ز": ["ซ"], "س": ["ซ"], "ش": ["ช"], "ص": ["ศ", 1], "ض": ["ฎ", 1], "ط": ["ฏ", 1], "ظ": ["ฒ", 1],
    "ع": ["อ"], "غ": ["ฆ", 1], "ف": ["ฟ"], "ق": ["ก", 1], "ك": ["ค"], "ل": ["ล"], "م": ["ม"], "ن": ["น"],
    "ه": ["ห"], "ة": ["ต"], "و": ["ว"], "ي": ["ย"], "ى": ["ย"],
  };
  const NATURAL_FINAL = new Set(["บ", "ต", "ด", "ค", "ก", "ม", "น", "ย", "ว", "ล", "ร"]);   // ตัวสะกดที่เขียนตรง ไม่ต้องใส่การันต์ท้ายคำ (ล ร ตามแบบที่คนไทยคุ้น: ฮิลาล, กุรอาน)
  const GLOTTAL = new Set(["อ", "ห", "ฮ"]);   // ตัวสะกดที่ภาษาไทยปิดพยางค์ไม่ได้ → สระเปิด + ตัวนั้น + การันต์ (ซะห์ระฮ์, ษะอ์ลับ)
  const SUN = new Set("تثدذرزسشصضطظلن".split(""));
  const isHaraka = ch => /[ً-ْٰ]/.test(ch);

  // ---- 1) ตัวอักษร → หน่วยเสียง: [{c, v}] · v = a i u aa ii uu (หรือ null = ไม่มีสระ) ----
  function phonemes(word) {
    let s = word.normalize("NFC").replace(/ـ/g, "").replace(/آ/g, "ءَا").replace(WASLA, "ا");
    const P = [];
    const chars = [...s];
    // คำนำหน้านาม อัล- (ال) : ต้นคำเท่านั้น
    let i = 0;
    if (chars[0] === "ا" && chars[1] === "ل") {
      const next = chars[2] === SUKUN ? chars[3] : chars[2];
      P.push({ c: "อ", v: "a", base: "ا" });
      if (SUN.has(next)) {
        i = chars[2] === SUKUN ? 3 : 2;   // อักษรสุริยะ: ลาม ไม่ออกเสียง ตัวถัดไปซ้อน (ชัดดะฮ์)
      } else { P.push({ c: "ล", v: null, base: "ل" }); i = chars[2] === SUKUN ? 3 : 2; }
    }
    for (; i < chars.length; i++) {
      const ch = chars[i];
      if (isHaraka(ch) || ch === MADDA) continue;
      if (!C[ch] && ch !== " ") continue;
      const marks = []; let j = i + 1;
      while (j < chars.length && (isHaraka(chars[j]) || chars[j] === MADDA)) marks.push(chars[j++]);
      const has = m => marks.includes(m);
      const prev = P[P.length - 1];
      // สระยาว: ا หลังฟัตหะฮ์ · ي หลังกัสเราะฮ์ · و หลังฎ็อมมะฮ์ · ى ท้ายคำ (อะลิฟมักศูเราะฮ์)
      if (prev && !marks.length) {
        if ((ch === "ا" || ch === "ى") && prev.tan) continue;   // อะลิฟหลังตันวีนฟัตหะฮ์ (شُكْرًا = ชุครัน)
        if ((ch === "ا" || ch === "ى") && prev.v === "a") { prev.v = "aa"; continue; }
        if (ch === "ي" && prev.v === "i") { prev.v = "ii"; continue; }
        if (ch === "و" && prev.v === "u") { prev.v = "uu"; continue; }
      }
      if (ch === "ا" && !marks.length && P.length) continue;   // อะลิฟไม่มีเสียง (เช่น หลังวาวพหูพจน์)
      if (ch === "ة" && !marks.some(m => /[ً-ِ]/.test(m))) { P.push({ c: "ฮ", v: null, base: ch, tm: true }); i = j - 1; continue; }   // ตาอ์มัรบูเฏาะฮ์ หยุดอ่าน = ะฮ์ · มีสระ (อ่านต่อ) = ต
      const v = has(FATHA) ? "a" : has(KASRA) ? "i" : has(DAMMA) ? "u" : has(DAGGER) ? "aa" : null;
      const tanv = has(TAN_F) ? "a" : has(TAN_K) ? "i" : has(TAN_D) ? "u" : null;
      const ph = { c: C[ch][0], heavy: !!C[ch][1], v, base: ch };
      if (has(SHADDA)) P.push({ c: ph.c, heavy: ph.heavy, v: null, base: ch, gem: true });
      if (tanv) { ph.v = tanv; ph.tan = true; }
      P.push(ph);
      i = j - 1;
    }
    // อักษรสุริยะหลัง อัล-: ตัวแรกถัดจาก อะ ซ้อนเป็นตัวสะกด
    if (chars[0] === "ا" && chars[1] === "ل") {   // (ถ้าเขียนชัดดะฮ์มาแล้ว ตัวซ้อนถูกใส่ในลูปแล้ว)
      const next = chars[2] === SUKUN ? chars[3] : chars[2];
      if (SUN.has(next) && P[1] && !P[1].gem) P.splice(1, 0, { c: P[1].c, heavy: P[1].heavy, v: null, base: P[1].base, gem: true });
    }
    return P;
  }

  // ---- 2) หน่วยเสียง → พยางค์ไทย ----
  const LEAD = { a: "", aa: "", i: "", ii: "", u: "", uu: "" };
  function syl(on, v, coda, heavy, last) {
    // coda: [] ของตัวสะกดไทย · last = พยางค์ท้ายคำ
    if (last && coda.length === 2 && coda[0] === coda[1]) {   // ตัวซ้อนท้ายคำ: -iyy = อีย์ · -uww = อูว์
      coda = [coda[0]]; if (v === "i" && coda[0] === "ย") v = "ii"; if (v === "u" && coda[0] === "ว") v = "uu";
    }
    if (GLOTTAL.has(coda[0]) && !(coda[0] === "ฮ" && coda.length === 1 && last && v === "a")) {
      const rest = coda.slice(1).map(c => last ? c + "์" : c).join("");
      return syl(on, v, [], heavy, false) + coda[0] + "์" + rest;
    }
    let fin = coda.map((c, k) => (last && (k > 0 ? true : coda.length === 1 && !NATURAL_FINAL.has(c))) ? c + "์" : c).join("");
    if (v === "ii" && coda[0] === "ย") return on + "ีย" + (last ? "์" : "") + fin.slice(1);
    const closed = coda.length > 0;
    if (v === "a" && coda[0] === "ย") return on + "ัย" + fin.slice(1);                       // -ay = อัย
    if (v === "a" && coda[0] === "ว") return "เ" + on + "า" + fin.slice(1);                         // -aw = เอา
    switch (v) {
      case "a":
        if (coda[0] === "ฮ" && coda.length === 1 && last) return heavy ? "เ" + on + "าะ" + fin : on + "ะ" + fin;   // -ah = อะฮ์ / เกาะฮ์ (ตาอ์มัรบูเฏาะฮ์)
        if (heavy) return closed ? on + "็อ" + fin : "เ" + on + "าะ";                        // ก็อฟ · เศาะ
        return closed ? on + "ั" + fin : on + "ะ";
      case "aa": return heavy ? on + "อ" + fin : on + "า" + fin;
      case "i": return on + "ิ" + fin;
      case "ii": return on + "ี" + fin;
      case "u": return on + "ุ" + fin;
      case "uu": return on + "ู" + fin;
    }
    return on + fin;
  }
  function toThai(word) {
    const out = [];
    for (const part of String(word).trim().split(/\s+/)) {
      const P = phonemes(part), S = [];
      for (let k = 0; k < P.length; k++) {
        const p = P[k];
        if (p.v == null) { if (S.length) S[S.length - 1].coda.push(p.c); else S.push({ on: p.c, v: null, coda: [], heavy: p.heavy }); continue; }
        S.push({ on: p.c, v: p.v, coda: [], heavy: p.heavy, tan: p.tan });
      }
      // ตันวีน: เติมเสียง น (อ่านต่อเนื่อง) · คำศัพท์ส่วนใหญ่เขียนแบบหยุดอ่านจึงไม่มีตันวีน
      for (const s of S) if (s.tan) s.coda.push("น");
      out.push(S.map((s, k) => syl(s.on, s.v, s.coda, s.heavy, k === S.length - 1)).join(""));
    }
    return out.join(" ");
  }

  // ---- 3) คำอ่านอักษรโรมัน (หน้าเกมภาษาอังกฤษ) · แบบวิชาการอย่างง่าย: kitāb, madrasah, ash-shams ----
  const LAT = { "ء": "ʼ", "أ": "ʼ", "إ": "ʼ", "ؤ": "ʼ", "ئ": "ʼ", "ا": "ʼ", "ب": "b", "ت": "t", "ث": "th", "ج": "j", "ح": "ḥ", "خ": "kh", "د": "d", "ذ": "dh",
    "ر": "r", "ز": "z", "س": "s", "ش": "sh", "ص": "ṣ", "ض": "ḍ", "ط": "ṭ", "ظ": "ẓ", "ع": "ʿ", "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n",
    "ه": "h", "ة": "t", "و": "w", "ي": "y", "ى": "y" };
  const LV = { a: "a", i: "i", u: "u", aa: "ā", ii: "ī", uu: "ū" };
  function toLatin(word) {
    return String(word).trim().split(/\s+/).map(part => {
      const P = phonemes(part), al = /^ال/.test(part.normalize("NFC").replace(/[ً-ْ]/g, ""));
      let s = "";
      P.forEach((p, k) => {
        let c = p.tm ? "h" : LAT[p.base] || "";
        if (k === 0 && c === "ʼ") c = "";                                 // ฮัมซะฮ์ต้นคำไม่ต้องเขียน
        if (al && k === 1) c = (p.gem ? c : "l") + "-";                    // al- / ash-shams (อักษรสุริยะซ้อน)
        let v = p.v ? LV[p.v] : "";
        if (p.tan) v += "n";
        s += c + v;
      });
      return s.replace(/iyy?$/, "ī").replace(/uww?$/, "ū");   // -iyy ท้ายคำหยุดอ่าน = ī (ʿarabī)
    }).join(" ");
  }

  // รูปอักษรตามตำแหน่ง (ใช้ ZWJ ให้ฟอนต์เชื่อมรูปเอง) · อักษรที่ไม่ต่อทางซ้าย: ا د ذ ر ز و
  const NONJOIN = new Set("اأإآدذرزوؤةء".split(""));
  const ZWJ = "‍";
  function forms(ch) {
    if (ch === "ء") return { iso: ch, ini: ch, med: ch, fin: ch };
    const nj = NONJOIN.has(ch);
    return { iso: ch, ini: nj ? ch : ch + ZWJ, med: nj ? ZWJ + ch : ZWJ + ch + ZWJ, fin: ZWJ + ch };
  }
  const strip = s => String(s).replace(/[ً-ْٰٓ]/g, "");   // ตัดฮะเราะกาต (สำหรับเทียบคำ)

  const API = { toThai, toLatin, phonemes, forms, strip, SUN, NONJOIN };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.ARTR = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
