// ป๊อกเด้ง (POK DENG) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1 · ไพ่ในมือเป็นความลับจนเปิดไพ่
// ทุกตา: เจ้ามือ = r % N (หมุนทุกตา เจ้ามือเป็นผู้เล่นด้วย) · แจกคนละ 2 ใบ · แต้ม = ผลรวม mod 10 (A=1, 10/J/Q/K=0)
//   ป๊อก 8/9 (2 ใบ) เปิดทันที ไม่จั่ว · เจ้ามือป๊อก = เปิดไพ่ทั้งวงทันที
//   draw: ลูกขาที่ไม่ป๊อกเลือกจั่ว/อยู่พร้อมกัน → dealer: เจ้ามือเห็นว่าใครจั่วบ้าง แล้วเลือกจั่ว/อยู่ → เปิดไพ่ เทียบกับเจ้ามือทีละคน
// ลำดับมือ: ป๊อก > ตอง > สเตรทฟลัช > เรียง > เซียน (J Q K) > แต้มธรรมดา · เด้ง: 2 ใบดอกเดียวกัน/คู่ = 2 · 3 ใบดอกเดียวกัน = 3
//   ตอง/สเตรทฟลัช = 5 · เรียง/เซียน = 3 · คนชนะได้แต้ม × เด้งของตัวเอง จากคนแพ้ · เสมอ = ไม่เสีย
// ไพ่: "AS" "10H" "KC" (แต้ม + ดอก H D C S)
function makePDCore() {
  const CFG = { laps: [1, 5, 2], ms: { draw: 40000, dealer: 40000, pick: 40000 }, sipCap: 5 };
  // dm: "rotate" = เจ้ามือวนทุกตา (ค่าเริ่ม) · "fixed" = เจ้ามือประจำ: ก่อนตาแรกทุกคนโหวตพร้อมกัน เสียงมากสุดเป็นเจ้ามือตลอดเกม (เสมอ/ไม่มีใครโหวต = สุ่มจากคนที่เสมอ)
  const RK = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"], SU = ["S", "H", "D", "C"];
  const DECK = SU.flatMap(s => RK.map(r => r + s));
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const rk = c => RK.indexOf(c.slice(0, -1)), su = c => c.slice(-1);   // rk: 0=A … 12=K
  const pv = c => { const k = rk(c); return k >= 9 ? 0 : k + 1; };
  const opts = raw => { raw = raw || {}; const n = Number.isInteger(raw.laps) ? raw.laps : CFG.laps[2]; return { laps: Math.max(CFG.laps[0], Math.min(CFG.laps[1], n)), sip: raw.sip === true, dm: raw.dm === "fixed" ? "fixed" : "rotate" }; };
  // ประเมินมือ → {p แต้ม, t ชนิด, x เด้ง, c อันดับชนิด, v ค่าตัดสินในชนิดเดียวกัน}
  // t: pok · tong · sf (สเตรทฟลัช) · st (เรียง) · sian (J Q K) · pt (แต้มธรรมดา)
  function ev3(h) {
    const p = h.reduce((s, c) => s + pv(c), 0) % 10, flush = h.every(c => su(c) === su(h[0]));
    if (h.length === 2) { const x = flush || rk(h[0]) === rk(h[1]) ? 2 : 1; return p >= 8 ? { p, t: "pok", x, c: 6, v: p } : { p, t: "pt", x, c: 1, v: p }; }
    const r = h.map(rk).sort((a, b) => a - b);
    if (r[0] === r[2]) return { p, t: "tong", x: 5, c: 5, v: r[0] === 0 ? 13 : r[0] };   // ตอง A ใหญ่สุด
    let hi = -1; if (r[1] === r[0] + 1 && r[2] === r[1] + 1) hi = r[2]; else if (r[0] === 0 && r[1] === 11 && r[2] === 12) hi = 13;   // A-2-3 … Q-K-A (ไม่วน K-A-2)
    if (hi >= 0) return flush ? { p, t: "sf", x: 5, c: 4, v: hi } : { p, t: "st", x: 3, c: 3, v: hi };
    if (r[0] >= 10) return { p, t: "sian", x: 3, c: 2, v: 0 };
    return { p, t: "pt", x: flush ? 3 : 1, c: 1, v: p };
  }
  const cmp = (a, b) => a.c - b.c || a.v - b.v;   // >0 = a ชนะ
  function deal(gs, seed) {
    const R = rng(seed), d = shuffle(DECK, R);
    gs.d = gs.dm === "fixed" ? gs.fd : gs.r % gs.N; gs.hands = Array.from({ length: gs.N }, (_, i) => [d[i], d[i + gs.N]]); gs.deck = d.slice(gs.N * 2);
    gs.open = gs.hands.map(h => ev3(h).t === "pok"); gs.drew = Array(gs.N).fill(false);
    gs.ph = gs.open[gs.d] ? "show" : drawers(gs).length ? "draw" : "dealer";
  }
  const drawers = gs => [...Array(gs.N).keys()].filter(i => i !== gs.d && !gs.open[i]);
  function init(N, o, seed) {
    const gs = { N, laps: o.laps, sip: !!o.sip, dm: o.dm === "fixed" ? "fixed" : "rotate", fd: -1, rounds: o.laps * N, r: 0, sc: Array(N).fill(0), sips: Array(N).fill(0), seed: seed >>> 0 };
    if (gs.dm === "fixed") { gs.ph = "pick"; gs.d = -1; return gs; }   // โหวตเลือกเจ้ามือประจำก่อน แล้วค่อยแจก
    deal(gs, gs.seed ^ 0x5d1e); return gs;
  }
  function step(gs) {
    if (gs.r >= gs.rounds) return null;
    if (gs.ph === "pick") return { k: "pick", ms: CFG.ms.pick, who: [...Array(gs.N).keys()] };
    if (gs.ph === "draw") return { k: "draw", ms: CFG.ms.draw, who: drawers(gs) };
    if (gs.ph === "dealer") return { k: "dealer", ms: CFG.ms.dealer, who: [gs.d] };
    return { k: "show", ms: 0, who: [] };   // เจ้ามือป๊อก: เปิดทันที
  }
  const valid = (gs, i, m) => gs.ph === "pick" ? Number.isInteger(m) && m >= 0 && m < gs.N && i >= 0 && i < gs.N : (m === 0 || m === 1) && gs.r < gs.rounds && (gs.ph === "draw" ? drawers(gs).includes(i) : gs.ph === "dealer" && i === gs.d);
  // หมดเวลา: จั่วเมื่อแต้ม ≤ 3 (ทางที่ปลอดภัย) · บอท: ≤3 จั่ว · 4 จั่ว 60% · 5 จั่ว 30% · ≥6 อยู่
  const autoMove = (gs, i) => ev3(gs.hands[i]).p <= 3 ? 1 : 0;
  function bot(gs, i, r) { if (gs.ph === "pick") return Math.floor(r() * gs.N); const p = ev3(gs.hands[i]).p; return p <= 3 ? 1 : p === 4 ? (r() < 0.6 ? 1 : 0) : p === 5 ? (r() < 0.3 ? 1 : 0) : 0; }
  function take(gs, i) { gs.hands[i].push(gs.deck.shift()); gs.drew[i] = true; }
  // เปิดไพ่: ลูกขาแต่ละคนเทียบกับเจ้ามือ (ลูกขาป๊อกเทียบกับไพ่ 2 ใบแรกของเจ้ามือ)
  function show(gs, ev) {
    const d = gs.d, de = ev3(gs.hands[d]), de2 = ev3(gs.hands[d].slice(0, 2)), N = gs.N;
    const res = Array(N).fill(null), delta = Array(N).fill(0), sip = Array(N).fill(0);
    for (let i = 0; i < N; i++) {
      if (i === d) continue;
      const me = ev3(gs.hands[i]), dv = gs.open[i] ? de2 : de, w = Math.sign(cmp(me, dv)), x = w > 0 ? me.x : w < 0 ? dv.x : 0;
      res[i] = { w, x }; delta[i] += w * x; delta[d] -= w * x;
      if (w > 0) sip[d] += x; else if (w < 0) sip[i] += x;
    }
    for (let i = 0; i < N; i++) { sip[i] = Math.min(CFG.sipCap, sip[i]); gs.sc[i] += delta[i]; if (gs.sip) gs.sips[i] += sip[i]; }
    Object.assign(ev, { k: "show", d, hands: gs.hands.map(h => h.slice()), hv: gs.hands.map(ev3), open: gs.open.slice(), drew: gs.drew.slice(), res, delta, sip: gs.sip ? sip : null, dpok: gs.open[d] });
    gs.r++; if (gs.r < gs.rounds) deal(gs, (ev.seed ^ 0x2b7f) >>> 0);
    delete ev.seed;
  }
  function resolve(g0, moves, seed) {
    const gs = JSON.parse(JSON.stringify(g0)), ev = { r: gs.r, seed };
    if (gs.ph === "pick") {   // นับโหวตเจ้ามือประจำ · ไม่โหวต = งดออกเสียง
      const t = Array(gs.N).fill(0); for (let i = 0; i < gs.N; i++) if (valid(gs, i, moves[i])) t[moves[i]]++;
      const top = Math.max(...t), tops = [...Array(gs.N).keys()].filter(k => t[k] === top), R = rng(seed);
      gs.fd = tops[Math.floor(R() * tops.length)]; deal(gs, (seed ^ 0x5d1e) >>> 0); delete ev.seed;
      Object.assign(ev, { k: "pick", d: gs.fd, tally: t, tie: tops.length > 1 }); return { gs, ev };
    }
    if (gs.ph === "draw") {
      const auto = [];
      for (const i of drawers(gs)) { let m = moves[i]; if (!valid(gs, i, m)) { m = autoMove(gs, i); auto.push(i); } if (m === 1) take(gs, i); }
      gs.ph = "dealer"; delete ev.seed; Object.assign(ev, { k: "draw", d: gs.d, drew: gs.drew.slice(), auto });   // ไม่บอกว่าจั่วได้ใบอะไร
      return { gs, ev };
    }
    if (gs.ph === "dealer") { let m = moves[gs.d]; ev.auto = []; if (!valid(gs, gs.d, m)) { m = autoMove(gs, gs.d); ev.auto.push(gs.d); } if (m === 1) take(gs, gs.d); }
    show(gs, ev); return { gs, ev };
  }
  const scores = gs => gs.sc.slice();
  // มุมมอง: เห็นไพ่ตัวเอง + ไพ่ป๊อกที่เปิดแล้ว · คนอื่นเห็นแค่จำนวนใบ · จอใหญ่ (i = −1) ไม่เห็นไพ่ที่ยังคว่ำ
  function view(gs, i, ev) {
    const v = { r: gs.r, rounds: gs.rounds, N: gs.N, d: gs.d, ph: gs.ph, sip: gs.sip, dm: gs.dm || "rotate", sc: gs.sc.slice(), sips: gs.sips.slice(), ev };
    if (gs.ph === "pick") return v;   // ยังไม่แจกไพ่
    if (gs.r < gs.rounds) {
      v.cnt = gs.hands.map(h => h.length); v.drew = gs.drew.slice();
      v.open = gs.hands.map((h, k) => gs.open[k] ? h.slice() : null); v.ov = gs.hands.map((h, k) => gs.open[k] ? ev3(h) : null);
      if (i >= 0) { v.hand = gs.hands[i].slice(); v.me = ev3(v.hand); }
    }
    return v;
  }
  // เฉลย: เปิดไพ่ทีละคน (ราว 1.8 วิ/คน + เจ้ามือ) ให้ลุ้น · จบตาแล้วค้างรอคนคุม
  const revealMs = (ev, gs) => ev.intro ? 3500 : ev.k === "pick" ? 4500 : ev.k === "draw" ? 3000 : 4500 + 1800 * (gs ? gs.N : 4);
  const hold = ev => ev.k === "show";
  return { key: "pd", min: 2, max: 9, CFG, RK, SU, DECK, opts, init, step, valid, resolve, view, scores, revealMs, hold, bot, ev3, cmp, pv };
}
if (typeof module === "object" && module.exports) module.exports = makePDCore;
