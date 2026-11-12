// คำอ่านภาษาไทยแบบผู้เรียน (THAI QUIZ): ตรวจรูปแบบ + หาวรรณยุกต์ + สร้างตัวหลอกต่างวรรณยุกต์
// มาตรฐานใน data/ROMAN_GUIDE.md · พยางค์คั่นด้วย "-" คำคั่นด้วยเว้นวรรค
// วรรณยุกต์ (เครื่องหมายบนสระตัวแรกของพยางค์): สามัญ ไม่มี · เอก à (U+0300) · โท â (U+0302) · ตรี á (U+0301) · จัตวา ǎ (U+030C)
(function (root) {
  const MARK = { "̀": 1, "̂": 2, "́": 3, "̌": 4 }, MARKS = ["", "̀", "̂", "́", "̌"];
  const TONE_NAME = ["mid", "low", "falling", "high", "rising"];
  const RE = /^(bpr|bpl|dtr|bp|dt|ch|ng|kr|kl|kw|gr|gl|gw|pr|pl|tr|fr|fl|b|d|f|g|h|j|k|l|m|n|p|r|s|t|w|y)?([aeiouʉɛɔə]{1,4})(ng|k|t|p|n|m|w|y)?$/;
  const sylls = rom => String(rom || "").normalize("NFD").trim().toLowerCase().split(/[\s-]+/).filter(Boolean);
  function parseSyl(s) {
    const marks = [...s].filter(c => MARK[c]); if (marks.length > 1) return null;
    const bare = [...s].filter(c => !/[̀-ͯ]/.test(c)).join("");
    const m = RE.exec(bare); if (!m) return null;
    return { bare, tone: marks.length ? MARK[marks[0]] : 0, init: m[1] || "", vowel: m[2], fin: m[3] || "" };
  }
  const isValid = rom => { const s = sylls(rom); return s.length > 0 && s.every(x => parseSyl(x)); };
  const tones = rom => sylls(rom).map(s => (parseSyl(s) || { tone: 0 }).tone);
  // ใส่วรรณยุกต์ใหม่ให้พยางค์: เครื่องหมายอยู่บนสระตัวแรก
  function setTone(syl, t) {
    const p = parseSyl(syl); if (!p) return syl;
    const i = p.init.length; return (p.bare.slice(0, i + 1) + MARKS[t] + p.bare.slice(i + 1)).normalize("NFC");
  }
  // รูปเดิม (คั่นด้วย - หรือเว้นวรรค) แต่เปลี่ยนวรรณยุกต์ของพยางค์ที่ k
  function withTone(rom, k, t) {
    const parts = String(rom).normalize("NFD").split(/([\s-]+)/); let n = -1;
    return parts.map(x => /[\s-]/.test(x) || !x ? x : (++n === k ? setTone(x, t) : x)).join("").normalize("NFC");
  }
  const api = { isValid, tones, sylls, parseSyl, setTone, withTone, TONE_NAME };
  if (typeof module === "object" && module.exports) module.exports = api; else root.TqRom = api;
})(typeof self !== "undefined" ? self : this);
