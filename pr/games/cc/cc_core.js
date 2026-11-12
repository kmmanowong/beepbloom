// ไพ่สีป่วน (COLOR CHAOS) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1 · ไพ่ในมือเป็นความลับ
// ไพ่ 108 ใบของเราเอง: 4 สี (0 เขียวมะนาว ★ · 1 ฟ้า ● · 2 ม่วง ▲ · 3 ส้มพีช ■) สีละ 0 ×1, 1–9 ×2, ข้าม ×2, กลับทิศ ×2, +2 ×2 · ไพ่สายรุ้ง ×4 · สายรุ้ง +4 ×4
// ลงไพ่ที่สีตรงหรือเลข/สัญลักษณ์ตรงกับใบบนกอง · สายรุ้งลงได้ทุกเมื่อแล้วเลือกสี · ไม่มีไพ่ลง = จั่ว 1 ใบ (ลงได้ก็ลงทันทีหรือเก็บไว้)
// หมดมือก่อนชนะรอบ ได้แต้มเท่าจำนวนไพ่ที่เหลือในมือคนอื่นรวมกัน · ตัวเลือก: ซ้อน +2/+4 (stack) · โหมดวงเหล้า (sip)
// การเดิน (อาร์เรย์ตัวเลข): [id] ลงไพ่ · [id, สี] ลงสายรุ้ง · [-1] จั่ว/รับโทษ · [-2] เก็บใบที่จั่ว
function makeCCCore() {
  const CFG = { rounds: [1, 10, 3], hand: 7, ms: { turn: 30000, drawn: 15000 }, cap: 400 };
  const NUM = 9, SKIP = 10, REV = 11, D2 = 12, WILD = 13, W4 = 14, COLS = 4;
  // สำรับคงที่: id → [สี, ค่า] (สี 4 = สายรุ้ง)
  const DECK = []; for (let c = 0; c < COLS; c++) { DECK.push([c, 0]); for (let v = 1; v <= D2; v++) DECK.push([c, v], [c, v]); }
  for (let k = 0; k < 4; k++) DECK.push([4, WILD]); for (let k = 0; k < 4; k++) DECK.push([4, W4]);
  const col = id => DECK[id][0], val = id => DECK[id][1], wild = id => DECK[id][0] === 4;
  const CODE = ["L", "B", "P", "O", "W"], VC = v => v <= NUM ? String(v) : ["S", "R", "+2", "", "+4"][v - SKIP];
  const code = id => CODE[col(id)] + VC(val(id));
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const sortH = h => h.sort((a, b) => col(a) - col(b) || val(a) - val(b) || a - b);
  const opts = raw => { raw = raw || {}; const n = Number.isInteger(raw.rounds) ? raw.rounds : CFG.rounds[2]; return { rounds: Math.max(CFG.rounds[0], Math.min(CFG.rounds[1], n)), stack: raw.stack === true, sip: raw.sip === true }; };
  // ลงได้ไหม (ดูกองบน + สีปัจจุบัน + โทษค้าง)
  function playable(gs, id) {
    if (gs.pend > 0) return gs.stack && (val(id) === W4 || (val(id) === D2 && gs.pk === D2));
    return wild(id) || col(id) === gs.col || val(id) === val(gs.top);
  }
  function deal(gs, seed) {
    const R = rng(seed); let d = shuffle([...DECK.keys()], R), N = gs.N;
    gs.hands = Array.from({ length: N }, (_, i) => sortH(d.slice(i * CFG.hand, (i + 1) * CFG.hand))); d = d.slice(N * CFG.hand);
    const k = d.findIndex(id => val(id) <= NUM);   // ใบเปิดกองต้องเป็นไพ่เลข
    gs.top = d[k]; d.splice(k, 1); gs.draw = d; gs.disc = []; gs.col = col(gs.top);
    gs.dir = 1; gs.cur = gs.r % N; gs.pend = 0; gs.pk = 0; gs.drawn = -1; gs.ph = "turn"; gs.t = 0;
  }
  function init(N, o, seed) { const gs = { N, rounds: o.rounds, stack: !!o.stack, sip: !!o.sip, r: 0, seed: seed >>> 0, tot: Array(N).fill(0), sips: Array(N).fill(0) }; deal(gs, gs.seed ^ 0xc01c); return gs; }
  const step = gs => gs.r >= gs.rounds ? null : gs.ph === "drawn" ? { k: "drawn", ms: CFG.ms.drawn, who: [gs.cur] } : { k: "turn", ms: CFG.ms.turn, who: [gs.cur] };
  const okCol = c => Number.isInteger(c) && c >= 0 && c < COLS;
  function valid(gs, i, m) {
    if (!Array.isArray(m) || !m.length || gs.r >= gs.rounds || i !== gs.cur) return false;
    const id = m[0];
    if (gs.ph === "drawn") { if (id === -2) return m.length === 1; if (id !== gs.drawn || !playable(gs, id)) return false; }
    else { if (id === -1) return m.length === 1; if (!Number.isInteger(id) || !gs.hands[i].includes(id) || !playable(gs, id)) return false; }
    return wild(id) ? m.length === 2 && okCol(m[1]) : m.length === 1;
  }
  // จั่วจากกอง (หมดกอง: สับกองทิ้งกลับมาใช้ ยกเว้นใบบนสุด)
  function take(gs, n, R) {
    const got = [];
    for (let k = 0; k < n; k++) {
      if (!gs.draw.length) { if (!gs.disc.length) break; gs.draw = shuffle(gs.disc, R); gs.disc = []; }
      got.push(gs.draw.pop());
    }
    return got;
  }
  const nx = (gs, from, k) => ((from + gs.dir * k) % gs.N + gs.N * 2) % gs.N;
  const bestCol = h => { const n = [0, 0, 0, 0]; h.forEach(id => { if (!wild(id)) n[col(id)]++; }); return n.indexOf(Math.max(...n)); };
  function endRound(gs, ev, w) {
    const N = gs.N, left = gs.hands.map(h => h.length), pts = Array(N).fill(0), sip = Array(N).fill(0);
    pts[w] = left.reduce((s, x, j) => s + (j === w ? 0 : x), 0); gs.tot[w] += pts[w];
    if (gs.sip) { const mx = Math.max(...left); left.forEach((x, j) => { if (j !== w && x === mx) sip[j] = 2; }); sip.forEach((x, j) => gs.sips[j] += x); }
    ev.end = { r: gs.r, w, pts, left, sip: gs.sip ? sip : null }; gs.r++;
    if (gs.r < gs.rounds) deal(gs, (gs.seed ^ Math.imul(gs.r + 1, 0x9e3779b1)) >>> 0); else { gs.ph = "done"; gs.cur = -1; }
  }
  // หมดเวลา: ตาปกติ = จั่ว · หลังจั่ว = เก็บไว้
  const auto = gs => gs.ph === "drawn" ? [-2] : [-1];
  function resolve(g0, moves, seed) {
    const gs = JSON.parse(JSON.stringify(g0)), R = rng(seed), p = gs.cur, ev = { r: gs.r, k: gs.ph, p };
    let m = moves[p]; if (!valid(gs, p, m)) { m = auto(gs); ev.auto = true; }
    gs.t++; const id = m[0];
    if (id === -2) { ev.keep = true; gs.ph = "turn"; gs.drawn = -1; gs.cur = nx(gs, p, 1); }
    else if (id === -1) {
      if (gs.pend > 0) { const got = take(gs, gs.pend, R); gs.hands[p] = sortH(gs.hands[p].concat(got)); ev.take = got.length; gs.pend = 0; gs.pk = 0; gs.cur = nx(gs, p, 1); }
      else {
        const got = take(gs, 1, R); ev.drew = got.length;
        if (got.length) { gs.hands[p] = sortH(gs.hands[p].concat(got)); if (playable(gs, got[0])) { gs.ph = "drawn"; gs.drawn = got[0]; } }
        if (gs.ph !== "drawn") gs.cur = nx(gs, p, 1);
      }
    } else {
      gs.hands[p] = gs.hands[p].filter(x => x !== id); gs.disc.push(gs.top); gs.top = id; gs.col = wild(id) ? m[1] : col(id);
      gs.ph = "turn"; gs.drawn = -1; ev.c = id; ev.col = gs.col;
      if (!gs.hands[p].length) { endRound(gs, ev, p); return { gs, ev }; }
      if (gs.hands[p].length === 1) ev.one = true;
      const v = val(id);
      if (v === SKIP) { ev.skip = nx(gs, p, 1); gs.cur = nx(gs, p, 2); }
      else if (v === REV) { gs.dir = -gs.dir; ev.rev = true; gs.cur = nx(gs, p, gs.N === 2 ? 2 : 1); }
      else if (v === D2 || v === W4) {
        const n = v === D2 ? 2 : 4, q = nx(gs, p, 1);
        if (gs.stack) { gs.pend += n; gs.pk = v; ev.pend = gs.pend; gs.cur = q; }
        else { const got = take(gs, n, R); gs.hands[q] = sortH(gs.hands[q].concat(got)); ev.hit = { p: q, n: got.length }; gs.cur = nx(gs, p, 2); }
      } else gs.cur = nx(gs, p, 1);
    }
    // กันเกมยืดไม่จบ: ครบจำนวนตาสูงสุด คนไพ่น้อยสุดชนะรอบ
    if (gs.t >= CFG.cap && gs.r < gs.rounds) { const L = gs.hands.map(h => h.length), w = L.indexOf(Math.min(...L)); ev.cap = true; endRound(gs, ev, w); }
    return { gs, ev };
  }
  const scores = gs => gs.tot.slice();
  // มุมมอง: ไพ่ในมือเฉพาะเจ้าของ · ใบที่เพิ่งจั่วเห็นเฉพาะคนจั่ว · จอใหญ่ (i = −1) ไม่เห็นมือใคร
  function view(gs, i, ev) {
    const v = { r: Math.min(gs.r, gs.rounds - 1), rounds: gs.rounds, N: gs.N, stack: gs.stack, sip: gs.sip, ph: gs.ph, cur: gs.cur, dir: gs.dir, top: gs.top, col: gs.col, pend: gs.pend, pk: gs.pk,
      cnt: (gs.hands || []).map(h => h.length), deck: (gs.draw || []).length, tot: gs.tot, sips: gs.sips, ev };
    if (i >= 0 && i < gs.N && gs.hands) { v.hand = gs.hands[i].slice(); v.drawn = gs.ph === "drawn" && gs.cur === i ? gs.drawn : -1; }
    return v;
  }
  const revealMs = ev => ev.intro ? 3500 : ev.end ? 9000 : ev.hit || ev.take ? 2200 : ev.c != null ? 1500 : ev.drew ? 1000 : 800;
  const hold = ev => !!ev.end;
  // บอท: ไพ่สีเดียวกันค่าสูงก่อน → เลขตรง → สายรุ้ง → สายรุ้ง +4 · ไม่มี = จั่ว · ใบที่จั่วมาลงได้ก็ลง
  function bot(gs, i) {
    const h = gs.hands[i], mv = id => wild(id) ? [id, bestCol(h.filter(x => x !== id))] : [id];
    if (gs.ph === "drawn") return playable(gs, gs.drawn) ? mv(gs.drawn) : [-2];
    const ok = h.filter(id => playable(gs, id)); if (!ok.length) return [-1];
    const rank = id => wild(id) ? (val(id) === W4 ? 0 : 1) : col(id) === gs.col ? 3 + val(id) / 20 : 2;
    return mv(ok.sort((a, b) => rank(b) - rank(a))[0]);
  }
  return { key: "cc", min: 2, max: 10, CFG, DECK, COLS, NUM, SKIP, REV, D2, WILD, W4, col, val, wild, code, playable, opts, init, step, valid, resolve, view, scores, revealMs, hold, bot };
}
if (typeof module === "object" && module.exports) module.exports = makeCCCore;
