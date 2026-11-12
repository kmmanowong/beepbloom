// BEEPBLOOM BINGO (บิงโกปาร์ตี้) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1
// ทุกคนได้การ์ด 5×5 คนละ 1–5 ใบ (B 1–15 · I 16–30 · N 31–45 · G 46–60 · O 61–75 · ช่องกลางฟรี) · จอใหญ่หมุนลูกบอลทีละลูก
// จำนวนใบ: o.cm = "same" ทุกคน o.cards ใบเท่ากัน · "each" แต่ละคนเลือกเองตอนเริ่มเกม (สเต็ปแรก k:"cards")
// เลขที่ออกตรงกับการ์ด = ได้ช่องเสมอ (ไม่มีพลาด): แตะเองให้ไว หรือหมดเวลา/คนคุมกดข้าม ระบบวางเหรียญให้อัตโนมัติ
// ครบแถว/คอลัมน์/ทแยง ใบใดก็ได้ = BINGO! จบรอบ แล้วแจกการ์ดใหม่ (จำนวนใบเท่าเดิม)
// แต้ม: ทุกช่องที่ได้ +10 (ต่อใบ) · BINGO +100 (BINGO คนเดียว +50) ต่อคนต่อรอบ
function makeBNCore() {
  const CFG = { ms: 30000, pickMs: 25000, rounds: [1, 5, 3], cards: [1, 5, 1], daub: 10, bingo: 100, solo: 50 };
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  // 12 เส้น: 5 แถว · 5 คอลัมน์ · 2 ทแยง (บิตมาสก์ของช่อง 0..24 · ช่อง = แถว*5 + คอลัมน์)
  const LINES = (() => { const L = [], m = c => c.reduce((s, k) => s | (1 << k), 0);
    for (let k = 0; k < 5; k++) { L.push(m([0, 1, 2, 3, 4].map(c => k * 5 + c))); L.push(m([0, 1, 2, 3, 4].map(r => r * 5 + k))); }
    L.push(m([0, 6, 12, 18, 24])); L.push(m([4, 8, 12, 16, 20])); return L; })();
  const FREE = 1 << 12;
  const pop = x => { let n = 0; while (x) { x &= x - 1; n++; } return n; };
  const line = mk => LINES.findIndex(l => (mk & l) === l);
  const reach = mk => LINES.some(l => pop(mk & l) === 4);
  const clampInt = (v, lo, hi, d) => Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : d;
  function card(r) {   // คอลัมน์ c สุ่ม 5 เลขจากช่วง c*15+1..c*15+15
    const cd = Array(25).fill(0);
    for (let c = 0; c < 5; c++) { const pick = shuffle(Array.from({ length: 15 }, (_, k) => c * 15 + k + 1), r).slice(0, 5).sort((a, b) => a - b); for (let row = 0; row < 5; row++) cd[row * 5 + c] = pick[row]; }
    cd[12] = 0; return cd;
  }
  const opts = raw => { raw = raw || {};
    return { rounds: clampInt(raw.rounds, CFG.rounds[0], CFG.rounds[1], CFG.rounds[2]), cm: raw.cm === "each" ? "each" : "same", cards: clampInt(raw.cards, CFG.cards[0], CFG.cards[1], CFG.cards[2]) }; };
  function newRound(gs, seed) {
    const r = rng(seed); gs.cards = gs.nc.map(n => Array.from({ length: n }, () => card(r))); gs.mk = gs.nc.map(n => Array(n).fill(FREE));
    gs.balls = shuffle(Array.from({ length: 75 }, (_, k) => k + 1), r); gs.called = []; draw(gs);
  }
  function draw(gs) { gs.cur = gs.balls.shift(); gs.called.push(gs.cur); }
  function init(N, o, seed) {
    const gs = { N, R: o.rounds, cm: o.cm, r: 0, nc: Array(N).fill(o.cards), pts: Array(N).fill(0), bingos: Array(N).fill(0), seed: seed >>> 0, cur: 0, called: [] };
    if (o.cm === "each") gs.pick = true; else newRound(gs, gs.seed ^ 0xb1a6);
    return gs;
  }
  // ช่องที่ตรงกับเลขล่าสุด (ยังไม่ประทับ) ของผู้เล่น i: [[ใบ, ช่อง], ...]
  const hits = (gs, i) => { const out = []; if (!gs.cards) return out; gs.cards[i].forEach((cd, c) => { const k = cd.indexOf(gs.cur); if (k >= 0 && !(gs.mk[i][c] & (1 << k))) out.push([c, k]); }); return out; };
  const holders = gs => { const out = []; for (let i = 0; i < gs.N; i++) if (hits(gs, i).length) out.push(i); return out; };
  const allIdx = gs => Array.from({ length: gs.N }, (_, i) => i);
  const step = gs => gs.r >= gs.R ? null : gs.pick ? { k: "cards", ms: CFG.pickMs, who: allIdx(gs) } : { k: "daub", ms: CFG.ms, who: holders(gs) };
  const valid = (gs, i, m) => gs.pick ? Number.isInteger(m) && m >= CFG.cards[0] && m <= CFG.cards[1] : m === 1 && hits(gs, i).length > 0;
  function resolve(g0, moves, seed) {
    const gs = JSON.parse(JSON.stringify(g0));
    if (gs.pick) {   // แต่ละคนเลือกจำนวนใบ (ไม่เลือก = ค่าที่คนคุมตั้งไว้)
      gs.nc = gs.nc.map((d, i) => valid(gs, i, moves[i]) ? moves[i] : d); delete gs.pick;
      newRound(gs, gs.seed ^ 0xb1a6);
      return { gs, ev: { picked: gs.nc.slice(), next: gs.cur } };
    }
    const hs = holders(gs), daubed = hs.filter(i => moves[i] === 1), auto = hs.filter(i => moves[i] !== 1);
    const ev = { r: gs.r, ball: gs.cur, daubed, auto, win: null, next: null, dry: false };
    for (const i of hs) for (const [c, k] of hits(gs, i)) { gs.mk[i][c] |= 1 << k; gs.pts[i] += CFG.daub; }
    const wins = hs.filter(i => gs.mk[i].some(m => line(m) >= 0));
    if (wins.length) {
      const gain = CFG.bingo + (wins.length === 1 ? CFG.solo : 0);
      ev.win = wins.map(i => { gs.pts[i] += gain; gs.bingos[i]++; const c = gs.mk[i].findIndex(m => line(m) >= 0);
        return { i, c, line: line(gs.mk[i][c]), card: gs.cards[i][c], mk: gs.mk[i][c] }; });
      ev.gain = gain;
    } else if (!gs.balls.length) ev.dry = true;
    if (ev.win || ev.dry) { gs.r++; if (gs.r < gs.R) { newRound(gs, (seed ^ 0x51ed) >>> 0); ev.next = gs.cur; ev.newRound = true; } }
    else { draw(gs); ev.next = gs.cur; }
    return { gs, ev };
  }
  // ผู้เล่นเห็นเฉพาะการ์ดตัวเอง · ไม่ส่งข้อมูลว่าใครใกล้ BINGO ให้คนอื่น (จอใหญ่ไม่รู้ด้วย) · nc = จำนวนใบของทุกคน (สรุปตอนจบ)
  function view(gs, i, ev) {
    const me = i >= 0 ? { nc: gs.nc[i], pts: gs.pts[i], bingos: gs.bingos[i], cards: gs.cards ? gs.cards[i] : null, mks: gs.mk ? gs.mk[i] : null,
      has: hits(gs, i).length > 0, reach: !!(gs.mk && gs.mk[i].some(reach)) } : null;
    return { r: gs.r, R: gs.R, cm: gs.cm, pick: !!gs.pick, noone: !!gs.cards && !gs.pick && !holders(gs).length, cur: gs.cur, called: gs.called, left: gs.balls ? gs.balls.length : 75, nc: gs.nc, me, ev };
  }
  const scores = gs => gs.pts.slice();
  // ลูกใหม่ที่ไม่มีใครมีเลข: ค้างเพิ่ม 3.5 วิ ให้ทุกคนอ่าน "ไม่มีใครมีเลขนี้" ก่อนหมุนลูกต่อไป
  const revealMs = (ev, gs) => ev.intro ? 3500 : ev.picked ? 3500 : ev.win ? 8000 : ev.dry ? 5000 : 3200 + (gs && gs.cards && !holders(gs).length ? 3500 : 0);
  // จบรอบ (มีคน BINGO / ลูกหมด): ค้างผลไว้จนคนคุมกดเล่นรอบต่อไป
  const hold = ev => !!(ev.win || ev.dry);
  // บอท: เลือกจำนวนใบสุ่ม · แตะทันส่วนใหญ่ (ไม่ทันก็ได้ช่องอยู่ดี)
  const bot = (gs, i, r) => gs.pick ? 1 + Math.floor(r() * 5) : r() < 0.85 ? 1 : 0;
  return { key: "bn", min: 2, max: 40, CFG, LINES, opts, init, step, valid, resolve, view, scores, revealMs, hold, bot };
}
if (typeof module === "object" && module.exports) module.exports = makeBNCore;
