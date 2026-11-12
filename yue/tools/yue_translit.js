// Jyutping → คำอ่านไทย (รูปพยัญชนะ+สระไทย + เลขวรรณยุกต์ตัวยก) · ตรวจรูปแบบ Jyutping
// ใช้ได้ทั้งใน Node (tools) และในเบราว์เซอร์ (ฝังในหน้าเกม) · มาตรฐานอยู่ใน data/TRANSLIT_GUIDE.md
// เช่น nei5 hou2 → เนย⁵ โฮว² · m4 goi1 → อึม⁴ กอย¹ · syu1 → ซวี¹
(function (root) {
  // พยัญชนะต้น (ยาวก่อน) → ไทย · ไม่มีพยัญชนะต้น = อ
  const INIT = [["gw", "กว"], ["kw", "คว"], ["ng", "ง"], ["b", "ป"], ["p", "พ"], ["m", "ม"], ["f", "ฟ"], ["d", "ต"], ["t", "ท"], ["n", "น"], ["l", "ล"],
    ["g", "ก"], ["k", "ค"], ["h", "ฮ"], ["w", "ว"], ["z", "จ"], ["c", "ช"], ["s", "ซ"], ["j", "ย"]];
  // สระ+ตัวสะกด → แม่แบบ (C = พยัญชนะต้น) · aa ยาว / a สั้น · oe/eo = เออ · yu = วี (ไทยไม่มีเสียง ü จึงใช้ ว นำ)
  const FIN = {
    aa: "Cา", aai: "Cาย", aau: "Cาว", aam: "Cาม", aan: "Cาน", aang: "Cาง", aap: "Cาบ", aat: "Cาด", aak: "Cาก",
    a: "Cะ", ai: "ไC", au: "เCา", am: "Cัม", an: "Cัน", ang: "Cัง", ap: "Cับ", at: "Cัด", ak: "Cัก",
    e: "เC", ei: "เCย", eu: "เCว", em: "เCม", eng: "เCง", ep: "เCบ", ek: "เCก",
    i: "Cี", iu: "Cิว", im: "Cิม", in: "Cิน", ing: "Cิง", ip: "Cิบ", it: "Cิด", ik: "Cิก",
    o: "Cอ", oi: "Cอย", ou: "โCว", on: "Cอน", ong: "Cอง", ot: "Cอด", ok: "Cอก",
    u: "Cู", ui: "Cูย", un: "Cูน", ung: "Cุง", ut: "Cูด", uk: "Cุก",
    oe: "เCอ", oeng: "เCอง", oek: "เCอก",
    eoi: "เCอย", eon: "เCิน", eot: "เCิด",
    yu: "Cวี", yun: "Cวีน", yut: "Cวีด",
  };
  const SYLL = { m: "อึม", ng: "อึง", hm: "ฮึม", hng: "ฮึง" };   // พยางค์ไม่มีสระ (唔 m4 · 五 ng5)
  const SUP = ["", "¹", "²", "³", "⁴", "⁵", "⁶"];
  const RE_FIN = Object.keys(FIN).sort((a, b) => b.length - a.length).join("|");
  const RE = new RegExp("^(?:(gw|kw|ng|[bpmfdtnlgkhwzcsj])?(" + RE_FIN + ")|(m|ng|hm|hng))([1-6])$");
  function parse(syl) {
    const m = RE.exec(String(syl).toLowerCase()); if (!m) return null;
    return m[3] ? { init: "", fin: m[3], tone: +m[4], syllabic: true } : { init: m[1] || "", fin: m[2], tone: +m[4] };
  }
  const isValid = jp => { const s = String(jp || "").trim().split(/\s+/); return s.length > 0 && s.every(x => parse(x)); };
  function sylThai(syl) {
    const p = parse(syl); if (!p) return syl;
    if (p.syllabic) return SYLL[p.fin] + SUP[p.tone];
    const C = p.init ? INIT.find(x => x[0] === p.init)[1] : "อ";
    return FIN[p.fin].replace("C", C) + SUP[p.tone];
  }
  const toThai = jp => String(jp || "").trim().split(/\s+/).map(sylThai).join(" ");
  // Jyutping แบบอ่านง่าย (หน้าอังกฤษ): เลขวรรณยุกต์ตัวยก nei⁵ hou²
  const toLatin = jp => String(jp || "").trim().split(/\s+/).map(s => s.replace(/([1-6])$/, d => SUP[+d])).join(" ");
  const tones = jp => String(jp || "").trim().split(/\s+/).map(s => +s.slice(-1));
  const syllables = jp => String(jp || "").trim().split(/\s+/).filter(Boolean);
  const api = { parse, isValid, toThai, toLatin, tones, syllables, INIT, FIN };
  if (typeof module === "object" && module.exports) module.exports = api; else root.YueTr = api;
})(typeof self !== "undefined" ? self : this);
