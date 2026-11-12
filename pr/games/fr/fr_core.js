// ใครแอบกินขนมในตู้เย็น (FRIDGE THIEF) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1 · บทบาทเป็นความลับ
// ทุกรอบ: 1 คนเป็นคนแอบกิน (รู้แค่หมวด) · คนอื่นรู้ชื่อขนม
//   clue: ทุกคนพิมพ์คำใบ้ 1 คำ (ห้ามมีชื่อขนม) → vote: เห็นคำใบ้ทุกคน คุยกันแล้วโหวตหาคนแอบกิน (ห้ามโหวตตัวเอง)
//   คนที่ได้โหวตมากสุด (ไม่เสมอ) คือคนแอบกิน → guess: คนแอบกินเดาชื่อขนมจาก 6 ตัวเลือก
// คะแนน: โหวตถูก +1 · จับได้และเดาผิด คนบริสุทธิ์คนละ +2 · จับได้แต่เดาถูก คนแอบกิน +3 · หนีรอด คนแอบกิน +4
function makeFRCore() {
  const CFG = { rounds: [3, 8, 5], ms: { clue: 60000, vote: 75000, guess: 25000 }, opts: 6 };
  // หมวด [ไทย, อังกฤษ] · ขนม [หมวด, ไทย, อังกฤษ, [คำใบ้สำหรับบอท]]
  const CATS = [["ขนมไทย", "Thai sweets"], ["ผลไม้", "Fruit"], ["เครื่องดื่ม", "Drinks"], ["ของกินเล่น", "Street snacks"], ["อาหารจานเดียว", "One-plate meals"], ["ของหวานฝรั่ง", "Western desserts"]];
  const BANK = [
    [0, "ขนมชั้น", "layered pandan cake", ["หลายชั้น", "ใบเตย", "ลอกกิน"]], [0, "ทองหยิบ", "golden egg-yolk flower", ["สีทอง", "ไข่แดง", "มงคล"]], [0, "ฝอยทอง", "golden egg threads", ["เส้นๆ", "หวานจัด", "ไข่"]],
    [0, "ลูกชุบ", "mini bean fruits", ["รูปผลไม้", "ถั่ว", "เคลือบวุ้น"]], [0, "ขนมเปียกปูน", "black coconut jelly", ["สีดำ", "หนึบ", "กะทิ"]], [0, "ขนมครก", "coconut pancakes", ["หลุม", "กะทิ", "เป็นคู่"]],
    [0, "บัวลอย", "rice balls in coconut milk", ["น้ำกะทิ", "เม็ดกลม", "อุ่นๆ"]],
    [1, "ทุเรียน", "durian", ["หนาม", "กลิ่นแรง", "ราชา"]], [1, "มังคุด", "mangosteen", ["สีม่วง", "ราชินี", "กลีบขาว"]], [1, "เงาะ", "rambutan", ["ขนๆ", "สีแดง", "แกะง่าย"]],
    [1, "ลำไย", "longan", ["ลูกเล็ก", "เปลือกน้ำตาล", "ฉ่ำ"]], [1, "มะม่วง", "mango", ["สุกเหลือง", "ข้าวเหนียว", "เปรี้ยว"]], [1, "ส้มโอ", "pomelo", ["ลูกใหญ่", "กุ้งเม็ด", "แกะยาก"]],
    [1, "แตงโม", "watermelon", ["แดงฉ่ำ", "เมล็ดดำ", "หน้าร้อน"]],
    [2, "ชาเย็น", "Thai iced tea", ["สีส้ม", "นมข้น", "หวาน"]], [2, "กาแฟเย็น", "iced coffee", ["ปลุกตื่น", "ขม", "ตอนเช้า"]], [2, "โอเลี้ยง", "black iced coffee", ["สีดำ", "ไม่มีนม", "โบราณ"]],
    [2, "ชาเขียว", "green tea", ["มัทฉะ", "สีเขียว", "ญี่ปุ่น"]], [2, "นมเย็น", "pink milk", ["สีชมพู", "น้ำแดง", "เด็กชอบ"]], [2, "น้ำมะพร้าว", "coconut water", ["ลูกกลม", "สดชื่น", "เจาะดื่ม"]],
    [2, "น้ำอัดลม", "soda", ["ซ่า", "ฟอง", "กระป๋อง"]],
    [3, "ลูกชิ้นปิ้ง", "grilled meatballs", ["ไม้เสียบ", "น้ำจิ้ม", "กลมๆ"]], [3, "หมูปิ้ง", "grilled pork skewers", ["ตอนเช้า", "ข้าวเหนียว", "หอมหวาน"]], [3, "ไส้กรอก", "sausage", ["ยาวๆ", "ร้านสะดวกซื้อ", "ทอด"]],
    [3, "กล้วยทอด", "fried banana", ["งา", "กรอบ", "สีทอง"]], [3, "ข้าวเกรียบ", "prawn crackers", ["บาง", "พอง", "กุ้ง"]], [3, "มันฝรั่งทอด", "potato chips", ["ซอง", "กรอบ", "เค็ม"]],
    [3, "ปาท่องโก๋", "Thai doughnut sticks", ["คู่กัน", "น้ำเต้าหู้", "ทอด"]],
    [4, "ผัดกะเพรา", "basil stir-fry", ["ไข่ดาว", "เผ็ด", "สั่งง่าย"]], [4, "ผัดไทย", "pad thai", ["เส้น", "ถั่วงอก", "ต่างชาติชอบ"]], [4, "ข้าวมันไก่", "chicken rice", ["น้ำซุป", "เต้าเจี้ยว", "มันๆ"]],
    [4, "ส้มตำ", "papaya salad", ["ครก", "มะละกอ", "แซ่บ"]], [4, "ต้มยำกุ้ง", "tom yum soup", ["เปรี้ยว", "ตะไคร้", "น้ำข้น"]], [4, "ก๋วยเตี๋ยวเรือ", "boat noodles", ["ชามเล็ก", "น้ำตก", "หลายชาม"]],
    [4, "ข้าวผัด", "fried rice", ["มะนาว", "แตงกวา", "กระทะ"]],
    [5, "ไอศกรีม", "ice cream", ["เย็น", "ละลาย", "โคน"]], [5, "เค้กช็อกโกแลต", "chocolate cake", ["วันเกิด", "เทียน", "หวานเข้ม"]], [5, "โดนัท", "donut", ["มีรู", "น้ำตาล", "วงกลม"]],
    [5, "ขนมปังปิ้ง", "toast", ["เตาปิ้ง", "สังขยา", "กรอบ"]], [5, "บิงซู", "bingsu", ["น้ำแข็งไส", "เกาหลี", "แบ่งกัน"]], [5, "ครัวซองต์", "croissant", ["เนย", "เสี้ยว", "ฝรั่งเศส"]],
    [5, "ช็อกโกแลต", "chocolate", ["โกโก้", "แท่ง", "วาเลนไทน์"]],
  ];
  const THIEF_CLUES = ["อร่อย", "ชอบมาก", "กินบ่อย", "ซื้อง่าย", "หอม", "ฟิน"];
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const norm = s => String(s || "").toLowerCase().replace(/\s+/g, "");
  const opts = raw => { const n = raw && Number.isInteger(raw.rounds) ? raw.rounds : CFG.rounds[2]; return { rounds: Math.max(CFG.rounds[0], Math.min(CFG.rounds[1], n)) }; };
  function newRound(gs) {
    gs.thief = gs.order[gs.r % gs.N]; gs.w = gs.words[gs.r % gs.words.length]; gs.ph = "clue"; gs.clues = Array(gs.N).fill(null); gs.votes = Array(gs.N).fill(-1); gs.opts = null;
  }
  function init(N, o, seed) {
    const R = rng(seed);
    const gs = { N, rounds: o.rounds, r: 0, order: shuffle([...Array(N).keys()], R), words: shuffle([...BANK.keys()], R), sc: Array(N).fill(0), seed: seed >>> 0 };
    newRound(gs); return gs;
  }
  const all = gs => [...Array(gs.N).keys()];
  const step = gs => gs.r >= gs.rounds ? null : gs.ph === "guess" ? { k: "guess", ms: CFG.ms.guess, who: [gs.thief] } : { k: gs.ph, ms: CFG.ms[gs.ph], who: all(gs) };
  function valid(gs, i, m) {
    if (gs.ph === "clue") { if (typeof m !== "string") return false; const c = norm(m), w = BANK[gs.w]; return c.length >= 1 && [...m.trim()].length <= 20 && !c.includes(norm(w[1])) && !c.includes(norm(w[2])); }
    if (gs.ph === "vote") return Number.isInteger(m) && m >= 0 && m < gs.N && m !== i;
    if (gs.ph === "guess") return i === gs.thief && Number.isInteger(m) && m >= 0 && m < CFG.opts;
    return false;
  }
  function nextRound(gs) { gs.r++; if (gs.r < gs.rounds) newRound(gs); }
  function resolve(g0, moves, seed) {
    const gs = JSON.parse(JSON.stringify(g0)), ev = { k: gs.ph, r: gs.r };
    if (gs.ph === "clue") {
      for (let i = 0; i < gs.N; i++) gs.clues[i] = valid(gs, i, moves[i]) ? String(moves[i]).trim() : null;
      gs.ph = "vote"; ev.clues = gs.clues;
    } else if (gs.ph === "vote") {
      const tally = Array(gs.N).fill(0);
      for (let i = 0; i < gs.N; i++) if (valid(gs, i, moves[i])) { gs.votes[i] = moves[i]; tally[moves[i]]++; }
      const top = Math.max(...tally), tops = tally.map((n, i) => n === top ? i : -1).filter(i => i >= 0);
      const accused = top > 0 && tops.length === 1 ? tops[0] : -1, caught = accused === gs.thief;
      for (let i = 0; i < gs.N; i++) if (gs.votes[i] === gs.thief) gs.sc[i] += 1;
      Object.assign(ev, { votes: gs.votes, tally, accused, caught, thief: gs.thief, clues: gs.clues });
      if (caught) { const R = rng(seed), dec = shuffle(BANK.map((b, k) => k).filter(k => BANK[k][0] === BANK[gs.w][0] && k !== gs.w), R).slice(0, CFG.opts - 1); gs.opts = shuffle([gs.w, ...dec], R); gs.ph = "guess"; }
      else { gs.sc[gs.thief] += 4; ev.w = gs.w; ev.esc = true; nextRound(gs); }
    } else if (gs.ph === "guess") {
      const m = moves[gs.thief], right = valid(gs, gs.thief, m) && gs.opts[m] === gs.w;
      if (right) gs.sc[gs.thief] += 3; else for (let i = 0; i < gs.N; i++) if (i !== gs.thief) gs.sc[i] += 2;
      Object.assign(ev, { right, pick: Number.isInteger(m) ? gs.opts[m] : -1, opts: gs.opts, w: gs.w, thief: gs.thief });
      nextRound(gs);
    }
    return { gs, ev };
  }
  const scores = gs => gs.sc.slice();
  const wd = k => ({ k, cat: BANK[k][0], th: BANK[k][1], en: BANK[k][2] });
  // มุมมอง: คนแอบกินเห็นแค่หมวด · คนบริสุทธิ์เห็นชื่อขนม · จอใหญ่ (i = −1) ไม่เห็นชื่อขนมระหว่างเล่น · คำใบ้คนอื่นเห็นหลังส่งครบ
  function view(gs, i, ev) {
    const v = { r: gs.r, rounds: gs.rounds, ph: gs.ph, N: gs.N, cat: gs.w != null ? BANK[gs.w][0] : 0, ev };
    if (gs.r < gs.rounds) {
      if (i >= 0) { v.thief = i === gs.thief; if (!v.thief) v.w = wd(gs.w); }
      v.myClue = i >= 0 ? gs.clues[i] : null;
      if (gs.ph !== "clue") v.clues = gs.clues;
      if (gs.ph === "guess") { v.accused = gs.thief; v.opts = gs.opts.map(wd); }
    }
    return v;
  }
  const revealMs = ev => ev.intro ? 4000 : ev.k === "clue" ? 3000 : ev.k === "vote" ? (ev.caught ? 6000 : 9000) : 8000;
  function bot(gs, i, r) {
    if (gs.ph === "clue") { const c = i === gs.thief ? THIEF_CLUES : BANK[gs.w][3]; return c[Math.floor(r() * c.length)]; }
    if (gs.ph === "vote") { if (i !== gs.thief && r() < 0.4) return gs.thief; let t; do { t = Math.floor(r() * gs.N); } while (t === i); return t; }
    return Math.floor(r() * CFG.opts);
  }
  return { key: "fr", min: 4, max: 15, CFG, CATS, BANK, opts, init, step, valid, resolve, view, scores, revealMs, bot };
}
if (typeof module === "object" && module.exports) module.exports = makeFRCore;
