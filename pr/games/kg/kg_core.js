// ร้านข้าวแกงเปิดใหม่ (CURRY SHOP) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1 · มือเป็นความลับของแต่ละคน
// หลายรอบ · ทุกรอบแจกมือใหม่ + เปิดออเดอร์ลูกค้า 4 ใบ · ทุกตาเลือกเก็บ 1 ใบพร้อมกัน แล้วส่งที่เหลือให้คนถัดไป จนมือหมด
// จบรอบ: คิดคะแนนแบบดีที่สุดให้อัตโนมัติ (ใช้การ์ดแต่ละใบได้ครั้งเดียว · ออเดอร์เดิมเสิร์ฟซ้ำได้ถ้าการ์ดพอ)
//   + เมนูพื้นฐานเสมอ: ข้าว + แกงใดก็ได้ = 3 · ชาเย็นแก้วเดียว = 1
// การ์ด: 0 ข้าวสวย · 1 แกงเขียวหวาน · 2 มัสมั่น · 3 แกงส้ม · 4 พะแนง · 5 ไข่ดาว · 6 น้ำพริก · 7 ผักลวก · 8 ชาเย็น
function makeKGCore() {
  const CFG = { count: [14, 6, 6, 6, 6, 10, 8, 8, 8], rounds: [1, 3, 3], ms: 25000, T: 9 };
  // ออเดอร์ลูกค้า (การ์ดที่ต้องใช้, แต้ม)
  const ORD = [[[0, 1, 5], 8], [[0, 2], 5], [[0, 3, 7], 7], [[0, 4, 5], 8], [[0, 6, 7], 7], [[0, 5, 5], 6], [[8, 8], 4], [[0, 1, 2, 8], 11],
    [[5, 6, 7], 6], [[0, 3, 4], 9], [[0, 2, 8], 7], [[6, 7, 7], 5], [[0, 0, 1], 6], [[4, 7, 8], 6], [[1, 3, 5], 8]];
  const BASE = [[[0, 1], 3], [[0, 2], 3], [[0, 3], 3], [[0, 4], 3], [[8], 1]];
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const opts = raw => { const n = raw && Number.isInteger(raw.rounds) ? raw.rounds : CFG.rounds[2]; return { rounds: Math.max(CFG.rounds[0], Math.min(CFG.rounds[1], n)) }; };
  const handSize = N => N <= 3 ? 9 : N <= 5 ? 8 : 7;
  // คะแนนที่ดีที่สุดของการ์ดชุดหนึ่ง กับออเดอร์ของรอบ · คืน {pts, use:[ดัชนีเมนู]} (เมนู = ออเดอร์ 0–3 ตามด้วยเมนูพื้นฐาน)
  function best(cards, orders) {
    const menu = orders.map(k => ORD[k]).concat(BASE), cnt = Array(CFG.T).fill(0); for (const c of cards) cnt[c]++;
    const need = menu.map(([c]) => { const n = Array(CFG.T).fill(0); for (const x of c) n[x]++; return n; }), memo = new Map();
    function go(from) {
      const key = from + "|" + cnt.join(""); if (memo.has(key)) return memo.get(key);
      let res = { pts: 0, use: [] };
      for (let k = from; k < menu.length; k++) {
        const n = need[k]; if (n.some((v, t) => v > cnt[t])) continue;
        for (let t = 0; t < CFG.T; t++) cnt[t] -= n[t];
        const sub = go(k); const p = sub.pts + menu[k][1];
        if (p > res.pts) res = { pts: p, use: [k].concat(sub.use) };
        for (let t = 0; t < CFG.T; t++) cnt[t] += n[t];
      }
      memo.set(key, res); return res;
    }
    return go(0);
  }
  function deal(gs, seed) {
    const R = rng(seed), deck = []; CFG.count.forEach((n, t) => { for (let k = 0; k < n; k++) deck.push(t); });
    const d = shuffle(deck, R), H = handSize(gs.N);
    gs.hands = Array.from({ length: gs.N }, (_, i) => d.slice(i * H, (i + 1) * H).sort((a, b) => a - b));
    gs.picked = Array.from({ length: gs.N }, () => []);
    gs.orders = shuffle([...ORD.keys()], R).slice(0, 4).sort((a, b) => a - b); gs.pk = 0;
  }
  function init(N, o, seed) { const gs = { N, rounds: o.rounds, r: 0, seed: seed >>> 0, tot: Array(N).fill(0) }; deal(gs, gs.seed ^ 0x3c6e); return gs; }
  const step = gs => gs.r >= gs.rounds ? null : { k: "pick", ms: CFG.ms, who: Array.from({ length: gs.N }, (_, i) => i) };
  const valid = (gs, i, m) => Number.isInteger(m) && m >= 0 && m < gs.hands[i].length;
  // เลือกการ์ดที่ทำให้คะแนนดีสุดเพิ่มมากที่สุด (ใช้ตอนหมดเวลาและบอท) · เสมอ = ใบแรก (หรือสุ่มถ้ามี r)
  function bestPick(gs, i, r) {
    const base = best(gs.picked[i], gs.orders).pts; let top = -1, opts = [];
    gs.hands[i].forEach((c, k) => { const v = best(gs.picked[i].concat([c]), gs.orders).pts - base + (c === 0 ? 0.3 : 0); if (v > top + 1e-9) { top = v; opts = [k]; } else if (Math.abs(v - top) < 1e-9) opts.push(k); });
    return r ? opts[Math.floor(r() * opts.length)] : opts[0];
  }
  function resolve(g0, moves, seed) {
    const gs = JSON.parse(JSON.stringify(g0)), pick = [], auto = [];
    for (let i = 0; i < gs.N; i++) { let k = moves[i]; if (!valid(gs, i, k)) { k = bestPick(gs, i); auto.push(i); } const c = gs.hands[i][k]; gs.hands[i].splice(k, 1); gs.picked[i].push(c); pick.push(c); }
    gs.hands = gs.hands.map((_, i) => gs.hands[(i - 1 + gs.N) % gs.N]);   // ส่งมือให้คนถัดไป (i → i+1)
    gs.pk++;
    const ev = { r: gs.r, pk: gs.pk, pick, auto };
    if (!gs.hands[0].length) {   // จบรอบ: คิดคะแนน
      ev.end = gs.picked.map(p => best(p, gs.orders)); ev.orders = gs.orders; ev.picked = gs.picked;
      ev.end.forEach((x, i) => { gs.tot[i] += x.pts; });
      gs.r++; if (gs.r < gs.rounds) deal(gs, (seed ^ 0x7f4a) >>> 0);
    }
    return { gs, ev };
  }
  const scores = gs => gs.tot.slice();
  // ผู้เล่นเห็นมือตัวเองเท่านั้น · การ์ดที่ทุกคนเก็บแล้วเปิดเผย (วางหน้าร้าน)
  function view(gs, i, ev) {
    const v = { r: gs.r, rounds: gs.rounds, orders: (gs.orders || []).map(k => ({ k, c: ORD[k][0], v: ORD[k][1] })), picked: gs.picked, tot: gs.tot, left: gs.hands ? gs.hands[0].length : 0, ev };
    if (i >= 0 && gs.hands) { v.hand = gs.hands[i]; const b = best(gs.picked[i], gs.orders); v.best = b; }
    return v;
  }
  const revealMs = ev => ev.intro ? 3500 : ev.end ? 9000 : 1800;
  const bot = (gs, i, r) => bestPick(gs, i, r);
  return { key: "kg", min: 2, max: 8, CFG, ORD, BASE, opts, init, step, valid, resolve, view, scores, best, revealMs, bot };
}
if (typeof module === "object" && module.exports) module.exports = makeKGCore;
