// ผสมสิบ (PASOM SIP) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1 · ไพ่ในมือเป็นความลับ
// กติกาแบบที่นิยม (จั่ว-ทิ้ง จับคู่ให้ได้ 10): สำรับ 52 ใบ 2–6 คน · แจกคนละ 5 ใบ · เปิด 1 ใบกลางวงเป็น "ไพ่โจ๊ก" (ห้ามเก็บ)
//   ไพ่แต้มเดียวกับใบโจ๊กอีก 3 ใบ = ไพ่โจ๊ก (คู่กับอะไรก็ได้) · ไพ่ที่บวกกับใบโจ๊กได้ 10 = "ไพ่ขี้" (เข้าคู่ไม่ได้ ต้องทิ้ง · โจ๊ก 5/10/J/Q/K ไม่มีขี้)
//   คู่: A+9 2+8 3+7 4+6 5+5 · 10+10 J+J Q+Q K+K · โจ๊ก + ใบใดก็ได้ (ยกเว้นขี้)
//   ผลัดตา: จั่วจากกอง หรือเก็บใบที่คนก่อนหน้าเพิ่งทิ้ง → ถือ 6 ใบ ถ้าเป็น 3 คู่ = น็อก (ระบบน็อกให้อัตโนมัติ) · ไม่งั้นทิ้ง 1 ใบ
//   พิเศษ: 6 ใบดอกเดียวกัน = น็อกได้ (แต้มสองเท่า) · กองจั่วหมด = เจ๊า (ไม่มีใครได้แต้ม)
// คะแนน: น็อก +3 (ดอกเดียว +6) · คนชนะแจกตาถัดไป · โทษวงเหล้า: คนแพ้จิบ 1 (ดอกเดียว 2) · คนทิ้งให้น็อกจิบเพิ่ม 1
function makePSCore() {
  const CFG = { hands: [1, 9, 5], ms: { draw: 40000, disc: 60000 }, hs: 5, win: 3, big: 6 };
  const R_ = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"], S_ = ["S", "H", "D", "C"];
  const DECK = []; for (const s of S_) for (const r of R_) DECK.push(r + s);
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const rk = c => c.slice(0, -1), st = c => c.slice(-1), ri = c => R_.indexOf(rk(c));   // ri: 0 = A … 12 = K
  // ไพ่ขี้ของใบโจ๊ก (ดัชนีแต้ม หรือ −1)
  const kiOf = jk => { const x = ri(jk); return x <= 8 && x !== 4 ? 8 - x : -1; };
  const isW = (c, jk) => ri(c) === ri(jk), isK = (c, jk) => ri(c) === kiOf(jk);
  function pairOk(a, b, jk) {
    if (isK(a, jk) || isK(b, jk)) return false;
    if (isW(a, jk) || isW(b, jk)) return true;
    const x = ri(a), y = ri(b);
    return x <= 8 && y <= 8 ? x + y === 8 : x === y;   // A..9 รวม 10 · 10/J/Q/K ต้องแต้มเดียวกัน
  }
  // จับคู่ได้มากสุด (ไพ่ ≤ 6 ใบ) · คืน [[a,b],…]
  function bestPairs(cards, jk) {
    let best = [];
    (function go(rest, acc) {
      if (acc.length > best.length) best = acc.slice();
      if (rest.length < 2 || acc.length + (rest.length >> 1) <= best.length) return;
      const [a, ...r] = rest;
      r.forEach((b, k) => { if (pairOk(a, b, jk)) go(r.filter((_, j) => j !== k), acc.concat([[a, b]])); });
      go(r, acc);
    })(cards.slice(), []);
    return best;
  }
  const oneSuit = cs => cs.length === CFG.big && cs.every(c => st(c) === st(cs[0]));
  // ผลน็อกของมือ 6 ใบ: null | {pairs, suit}
  function winOf(cards, jk) { if (cards.length !== CFG.big) return null; const p = bestPairs(cards, jk); if (p.length >= CFG.win) return { pairs: p, suit: oneSuit(cards) }; if (oneSuit(cards)) return { pairs: p, suit: true }; return null; }
  const sortH = (h, jk) => h.slice().sort((a, b) => (isW(b, jk) - isW(a, jk)) || (isK(a, jk) - isK(b, jk)) || ri(a) - ri(b) || S_.indexOf(st(a)) - S_.indexOf(st(b)));
  const opts = raw => { const n = raw && Number.isInteger(raw.hands) ? raw.hands : CFG.hands[2]; return { hands: Math.max(CFG.hands[0], Math.min(CFG.hands[1], n)), sip: !!(raw && raw.sip === true) }; };
  function deal(gs, seed, first) {
    const d = shuffle(DECK, rng(seed));
    gs.hands = Array.from({ length: gs.N }, (_, i) => d.slice(i * CFG.hs, (i + 1) * CFG.hs));
    gs.jk = d[gs.N * CFG.hs]; gs.stock = d.slice(gs.N * CFG.hs + 1);
    gs.hands = gs.hands.map(h => sortH(h, gs.jk));
    gs.cur = first; gs.dealer = first; gs.ph = "draw"; gs.disc = null; gs.dby = -1; gs.pile = []; gs.nw = null; gs.took = false;
  }
  function init(N, o, seed) {
    const gs = { N, hands_n: o.hands, sip: !!o.sip, h: 0, seed: seed >>> 0, tot: Array(N).fill(0), sips: Array(N).fill(0), wins: Array(N).fill(0) };
    deal(gs, gs.seed ^ 0x51b7, Math.floor(rng(gs.seed ^ 0x9e37)() * N)); return gs;
  }
  const step = gs => gs.h >= gs.hands_n ? null : { k: gs.ph, ms: CFG.ms[gs.ph], who: [gs.cur] };
  function valid(gs, i, m) {
    if (gs.h >= gs.hands_n || i !== gs.cur || !Number.isInteger(m)) return false;
    if (gs.ph === "draw") return m === 0 ? gs.stock.length > 0 : m === 1 && !!gs.disc;
    return m >= 0 && m < gs.hands[i].length;
  }
  // การเดินที่ปลอดภัย (หมดเวลา + บอท)
  function autoDraw(gs, i) {
    const h = gs.hands[i];
    if (gs.disc && (winOf(h.concat([gs.disc]), gs.jk) || bestPairs(h.concat([gs.disc]), gs.jk).length > bestPairs(h, gs.jk).length)) return 1;
    return gs.stock.length ? 0 : 1;
  }
  function discScore(h, k, jk) {   // ยิ่งมากยิ่งควรทิ้ง
    const c = h[k], rest = h.filter((_, j) => j !== k);
    return bestPairs(rest, jk).length * 100 + (isK(c, jk) ? 50 : 0) - (isW(c, jk) ? 80 : 0) - h.filter((x, j) => j !== k && pairOk(c, x, jk)).length * 5;
  }
  function autoDisc(gs, i, r) {
    const h = gs.hands[i]; let top = -1e9, o = [];
    h.forEach((_, k) => { const v = discScore(h, k, gs.jk); if (v > top) { top = v; o = [k]; } else if (v === top) o.push(k); });
    return r ? o[Math.floor(r() * o.length)] : o[0];
  }
  function endHand(gs, ev, w, feed, seed) {
    const hand = w >= 0 ? gs.hands[w] : [], wo = w >= 0 ? winOf(hand, gs.jk) : null;
    const pts = wo ? (wo.suit ? CFG.big : CFG.win) : 0, sp = Array(gs.N).fill(0);
    if (w >= 0) {
      gs.tot[w] += pts; gs.wins[w]++;
      if (gs.sip) { for (let i = 0; i < gs.N; i++) if (i !== w) sp[i] += wo.suit ? 2 : 1; if (feed >= 0 && feed !== w) sp[feed] += 1; sp.forEach((x, i) => { gs.sips[i] += x; }); }
    }
    ev.end = w >= 0 ? { h: gs.h, w, hand: hand.slice(), pairs: wo.pairs, suit: wo.suit, pts, feed, jk: gs.jk, sp } : { h: gs.h, w: -1, jk: gs.jk, sp };
    gs.h++;
    const nx = w >= 0 ? w : (gs.dealer + 1) % gs.N;
    if (gs.h < gs.hands_n) deal(gs, (seed ^ 0x2c1b) >>> 0, nx); else { gs.hands = gs.hands.map(() => []); gs.ph = "draw"; gs.disc = null; }
  }
  function resolve(g0, moves, seed) {
    const gs = JSON.parse(JSON.stringify(g0)), i = gs.cur, ev = { k: gs.ph, h: gs.h, who: i };
    let m = moves[i]; if (!valid(gs, i, m)) { m = gs.ph === "draw" ? autoDraw(gs, i) : autoDisc(gs, i); ev.auto = 1; }
    if (gs.ph === "draw") {
      if (!gs.stock.length && !gs.disc) { endHand(gs, ev, -1, -1, seed); return { gs, ev }; }
      let c, feed = -1;
      if (m === 1) { c = gs.disc; feed = gs.dby; gs.disc = null; gs.dby = -1; ev.src = "disc"; ev.card = c; } else { c = gs.stock.shift(); ev.src = "stock"; }
      gs.hands[i] = sortH(gs.hands[i].concat([c]), gs.jk); gs.nw = c; gs.took = m === 1;
      if (winOf(gs.hands[i], gs.jk)) { endHand(gs, ev, i, feed, seed); return { gs, ev }; }
      gs.ph = "disc";
    } else {
      const c = gs.hands[i][m]; gs.hands[i].splice(m, 1);
      if (gs.disc) gs.pile.push(gs.disc);   // ใบเดิมที่ไม่มีใครเก็บ ตายแล้ว
      gs.disc = c; gs.dby = i; gs.nw = null; ev.card = c;
      gs.cur = (i + 1) % gs.N; gs.ph = "draw";
      if (!gs.stock.length) { ev.out = 1; endHand(gs, ev, -1, -1, seed); }   // กองหมด = เจ๊า
    }
    return { gs, ev };
  }
  const scores = gs => gs.tot.slice();
  // ผู้เล่นเห็นมือตัวเองเท่านั้น · จอใหญ่เห็นโจ๊ก กองทิ้ง จำนวนไพ่ในมือ
  function view(gs, i, ev) {
    const live = gs.h < gs.hands_n;
    const v = { h: gs.h, hands: gs.hands_n, sip: gs.sip, N: gs.N, cur: gs.cur, ph: gs.ph, jk: live ? gs.jk : null, ki: live ? kiOf(gs.jk) : -1, disc: gs.disc, dby: gs.dby, pile: (gs.pile || []).slice(-8), stock: live ? gs.stock.length : 0,
      cnt: gs.hands.map(h => h.length), tot: gs.tot, sips: gs.sips, wins: gs.wins, dealer: gs.dealer, ev };
    if (i >= 0 && live) { v.hand = gs.hands[i].slice(); if (i === gs.cur && gs.ph === "disc") { v.nw = gs.nw; v.took = gs.took; } v.pairs = bestPairs(v.hand, gs.jk).length; }
    return v;
  }
  // เก็บใบทิ้ง = จอใหญ่ซูมไพ่ใบนั้น เลยนานกว่าจั่วจากกองเล็กน้อย
  const revealMs = ev => ev.intro ? 3500 : ev.end ? 9000 : ev.k === "draw" ? (ev.src === "disc" ? 1900 : 1500) : 2400;
  // จบตา: ค้างผลไว้จนคนคุมกดเล่นตาต่อไป (ไม่เริ่มตาใหม่เอง)
  const hold = ev => !!ev.end;

  const bot = (gs, i, r) => gs.ph === "draw" ? autoDraw(gs, i) : autoDisc(gs, i, r);
  return { key: "ps", min: 2, max: 6, CFG, R_, S_, DECK, ri, kiOf, isW, isK, pairOk, bestPairs, winOf, opts, init, step, valid, resolve, view, scores, revealMs, hold, bot };
}
if (typeof module === "object" && module.exports) module.exports = makePSCore;
