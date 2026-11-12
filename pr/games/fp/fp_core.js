// ประทัดป่วน (FIRECRACKER PANIC) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1 · ไพ่ในมือและลำดับกองจั่วเป็นความลับ
// เกมจั่วหนีประทัดของ Beepbloom เอง (ธีมงานวัด): ในกองมีประทัด N−1 ลูก · จั่วเจอแล้วไม่มีถังน้ำ = ตูม! ออกจากรอบ · คนรอดคนสุดท้ายชนะรอบ
// ตาของคุณ: ลงการ์ดกี่ใบก็ได้ แล้วจบตาด้วยการจั่ว 1 ใบ (หลบ/โยนให้ = จบตาโดยไม่จั่ว) · การ์ดที่ลงทุกใบโดน "ไม่!" ยกเลิกได้ (ซ้อนกันได้)
// สเต็ป: turn (คนเล่นตานี้) → no (ทุกคนที่ยังรอด ยกเว้นคนลงล่าสุด กด ไม่! หรือปล่อยผ่าน) → give (ขอหน่อย: เป้าหมายเลือกการ์ดให้) · hide (ใช้ถังน้ำแล้วเลือกตำแหน่งวางประทัดคืน)
// การเดิน: [-1] จั่ว/ปล่อยผ่าน · [id] ลงการ์ดเดี่ยว / ไม่! / ให้การ์ด · [id, เป้า] ขอหน่อย · [id, id, เป้า] คู่ของกิน ขโมยสุ่ม · [ตำแหน่ง] วางประทัด (0 = บนสุด)
function makeFPCore() {
  const CFG = { rounds: [1, 5, 3], hand: 7, ms: { turn: 40000, no: 7000, give: 20000, hide: 20000 } };
  const BOMB = 0, DEF = 1, NOPE = 2, PEEK = 3, SKIP = 4, ATK = 5, SHUF = 6, FAV = 7, F0 = 8, NF = 5;
  // สำรับคงที่ id → [ชนิด, ชุดที่] · ประทัด 9 · ถังน้ำ 13 · การ์ดอื่นมี 2 ชุด (2–5 คนใช้ชุดเดียว · 6–10 คนใช้ 2 ชุด)
  const CNT = [[NOPE, 5], [PEEK, 5], [SKIP, 4], [ATK, 4], [SHUF, 4], [FAV, 4]]; for (let f = 0; f < NF; f++) CNT.push([F0 + f, 4]);
  const DECK = []; for (let k = 0; k < 9; k++) DECK.push([BOMB, k]); for (let k = 0; k < 13; k++) DECK.push([DEF, k]);
  for (let s = 0; s < 2; s++) for (const [t, n] of CNT) for (let k = 0; k < n; k++) DECK.push([t, s]);
  const ty = id => DECK[id][0], food = id => ty(id) >= F0;
  const sets = N => N <= 5 ? 1 : 2, extra = N => N <= 5 ? 2 : 3;
  const inGame = (id, N) => { const [t, k] = DECK[id]; return t === BOMB ? k < N - 1 : t === DEF ? k < N + extra(N) : k < sets(N); };
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const sortH = h => h.sort((a, b) => ty(a) - ty(b) || a - b);
  // theme = ธีมภาพการ์ด (หน้าตาอย่างเดียว ไม่มีผลกับกติกา): sk สงกรานต์ (ค่าเริ่มต้น) · wat งานวัด
  const THEMES = ["sk", "wat"];
  const opts = raw => { raw = raw || {}; const n = Number.isInteger(raw.rounds) ? raw.rounds : CFG.rounds[2]; return { rounds: Math.max(CFG.rounds[0], Math.min(CFG.rounds[1], n)), sip: raw.sip === true, theme: THEMES.includes(raw.theme) ? raw.theme : "sk" }; };
  // แจก: การ์ดแอ็กชันคนละ 7 + ถังน้ำ 1 · ที่เหลือ + ถังน้ำสำรอง + ประทัด สับรวมเป็นกองจั่ว (draw[0] = ใบบนสุด)
  function deal(gs, seed) {
    const R = rng(seed), N = gs.N, ids = [...DECK.keys()].filter(id => inGame(id, N));
    const acts = shuffle(ids.filter(id => ty(id) > DEF), R), defs = ids.filter(id => ty(id) === DEF), bombs = ids.filter(id => ty(id) === BOMB);
    gs.hands = Array.from({ length: N }, (_, i) => sortH(acts.slice(i * CFG.hand, (i + 1) * CFG.hand).concat([defs[i]])));
    gs.draw = shuffle(acts.slice(N * CFG.hand).concat(defs.slice(N), bombs), R);
    gs.disc = []; gs.gone = []; gs.alive = Array(N).fill(true); gs.out = []; gs.sr = Array(N).fill(0);
    gs.cur = gs.r % N; gs.t = 1; gs.ph = "turn"; gs.pend = null; gs.peek = null; gs.hb = -1; gs.pv = {};
  }
  function init(N, o, seed) { const gs = { N, rounds: o.rounds, sip: !!o.sip, theme: THEMES.includes(o.theme) ? o.theme : "sk", r: 0, seed: seed >>> 0, tot: Array(N).fill(0), sips: Array(N).fill(0) }; deal(gs, gs.seed ^ 0xf1ec); return gs; }
  const nextAlive = (gs, p) => { for (let k = 1; k <= gs.N; k++) { const q = (p + k) % gs.N; if (gs.alive[q]) return q; } return p; };
  const noWho = gs => gs.alive.map((a, i) => a && i !== gs.pend.last ? i : -1).filter(i => i >= 0);
  function step(gs) {
    if (gs.r >= gs.rounds) return null;
    if (gs.ph === "no") return { k: "no", ms: CFG.ms.no, who: noWho(gs) };
    if (gs.ph === "give") return { k: "give", ms: CFG.ms.give, who: [gs.pend.tgt] };
    if (gs.ph === "hide") return { k: "hide", ms: CFG.ms.hide, who: [gs.cur] };
    return { k: "turn", ms: CFG.ms.turn, who: [gs.cur] };
  }
  const okTgt = (gs, i, t) => Number.isInteger(t) && t >= 0 && t < gs.N && t !== i && gs.alive[t] && gs.hands[t].length > 0;
  const has = (gs, i, ids) => new Set(ids).size === ids.length && ids.every(id => Number.isInteger(id) && gs.hands[i].includes(id));
  function valid(gs, i, m) {
    if (!Array.isArray(m) || !m.length || gs.r >= gs.rounds || !Number.isInteger(i) || i < 0 || i >= gs.N || !gs.alive[i]) return false;
    if (gs.ph === "turn") {
      if (i !== gs.cur) return false;
      if (m.length === 1 && m[0] === -1) return true;
      if (m.length === 1) return has(gs, i, m) && [PEEK, SKIP, ATK, SHUF].includes(ty(m[0]));
      if (m.length === 2) return has(gs, i, [m[0]]) && ty(m[0]) === FAV && okTgt(gs, i, m[1]);
      if (m.length === 3) return has(gs, i, [m[0], m[1]]) && food(m[0]) && ty(m[0]) === ty(m[1]) && okTgt(gs, i, m[2]);
      return false;
    }
    if (gs.ph === "no") return noWho(gs).includes(i) && m.length === 1 && (m[0] === -1 || (has(gs, i, m) && ty(m[0]) === NOPE));
    if (gs.ph === "give") return i === gs.pend.tgt && m.length === 1 && has(gs, i, m);
    if (gs.ph === "hide") return i === gs.cur && m.length === 1 && Number.isInteger(m[0]) && m[0] >= 0 && m[0] <= gs.draw.length;
    return false;
  }
  // จบหนึ่งตา (หลบ/จั่ว/วางประทัดแล้ว) · โดนโยนให้ = ต้องเล่นให้ครบจำนวนตาที่ค้าง
  function endTurn(gs, p) { gs.t--; gs.ph = "turn"; if (gs.t <= 0) { gs.cur = nextAlive(gs, p); gs.t = 1; gs.peek = null; } }
  function endRound(gs, ev) {
    const N = gs.N, w = gs.alive.indexOf(true), pts = Array(N).fill(0);
    gs.out.forEach((p, k) => { pts[p] = k; }); pts[w] = N - 1; pts.forEach((x, j) => gs.tot[j] += x);
    ev.end = { r: gs.r, w, out: gs.out.slice(), pts, sip: gs.sip ? gs.sr.slice() : null }; gs.r++;
    if (gs.r < gs.rounds) deal(gs, (gs.seed ^ Math.imul(gs.r + 1, 0x9e3779b1)) >>> 0); else { gs.ph = "done"; gs.cur = -1; gs.pend = null; gs.peek = null; }
  }
  function drawCard(gs, p, ev) {
    const id = gs.draw.shift();
    if (gs.peek && gs.peek.p === p) { if (gs.peek.ids[0] === id) gs.peek.ids.shift(); else gs.peek = null; }
    if (ty(id) !== BOMB) { gs.hands[p] = sortH(gs.hands[p].concat([id])); gs.pv[p] = { drew: id }; ev.drew = true; endTurn(gs, p); return; }
    const d = gs.hands[p].find(x => ty(x) === DEF);
    if (d != null) { gs.hands[p] = gs.hands[p].filter(x => x !== d); gs.disc.push(d); gs.hb = id; gs.ph = "hide"; gs.peek = null; ev.boom = { p, saved: true }; return; }
    // ตูม! ออกจากรอบ · ไพ่ในมือทิ้งหมด · ประทัดลูกนี้ออกจากเกม
    gs.alive[p] = false; gs.out.push(p); gs.disc.push(...gs.hands[p]); gs.hands[p] = []; gs.gone.push(id);
    if (gs.sip) gs.sr[p] += 2, gs.sips[p] += 2;
    ev.boom = { p, out: true, sip: gs.sip ? 2 : 0 };
    if (gs.alive.filter(Boolean).length <= 1) { endRound(gs, ev); return; }
    gs.cur = nextAlive(gs, p); gs.t = 1; gs.peek = null; gs.ph = "turn";
  }
  // การ์ดที่ไม่โดนยกเลิก: ทำงานจริง
  function apply(gs, ev, R) {
    const pd = gs.pend, p = pd.p; gs.pend = null; gs.ph = "turn"; ev.did = pd.ty; ev.p = p;
    if (pd.ty === PEEK) { gs.peek = { p, ids: gs.draw.slice(0, 3) }; return; }
    if (pd.ty === SKIP) { endTurn(gs, p); return; }
    if (pd.ty === ATK) { const q = nextAlive(gs, p); gs.cur = q; gs.t = 2; gs.peek = null; ev.to = q; return; }
    if (pd.ty === SHUF) { gs.draw = shuffle(gs.draw, R); gs.peek = null; return; }
    const t = pd.tgt; ev.to = t;
    if (!gs.hands[t].length) { ev.none = true; return; }
    if (pd.ty === FAV) { gs.pend = pd; gs.ph = "give"; return; }
    const id = gs.hands[t][Math.floor(R() * gs.hands[t].length)];   // คู่ของกิน: ขโมยสุ่ม 1 ใบ
    gs.hands[t] = gs.hands[t].filter(x => x !== id); gs.hands[p] = sortH(gs.hands[p].concat([id]));
    gs.pv[p] = { got: id, from: t }; gs.pv[t] = { lost: id, to: p };
  }
  // ค่าการ์ด (บอทให้ใบที่ค่าน้อยสุด / ระบบเลือกให้เมื่อหมดเวลา)
  const worth = id => { const t = ty(id); return t >= F0 ? 0 : [99, 9, 6, 2, 4, 5, 1, 3][t]; };
  const cheapest = h => h.slice().sort((a, b) => worth(a) - worth(b) || a - b)[0];
  function resolve(g0, moves, seed) {
    const gs = JSON.parse(JSON.stringify(g0)), R = rng(seed), ev = { r: gs.r, k: gs.ph }; gs.pv = {};
    if (gs.ph === "turn") {
      const p = gs.cur; let m = moves[p]; ev.p = p;
      if (!valid(gs, p, m)) { m = [-1]; ev.auto = true; }
      if (m[0] === -1) drawCard(gs, p, ev);
      else {
        const ids = m.length === 3 ? [m[0], m[1]] : [m[0]], tgt = m.length > 1 ? m[m.length - 1] : -1;
        gs.hands[p] = gs.hands[p].filter(x => !ids.includes(x)); gs.disc.push(...ids);
        gs.pend = { p, ids, ty: food(ids[0]) ? F0 : ty(ids[0]), tgt, chain: 0, last: p }; gs.ph = "no"; ev.play = { p, ids, tgt };
      }
    } else if (gs.ph === "no") {
      // ไม่! พร้อมกันหลายคน: ใช้ของคนที่นั่งถัดจากคนลงล่าสุดก่อน (ใบของคนอื่นยังอยู่ในมือ)
      const pd = gs.pend; let q = -1;
      for (let k = 1; k < gs.N && q < 0; k++) { const j = (pd.last + k) % gs.N, m = moves[j]; if (m && m[0] !== -1 && valid(gs, j, m)) q = j; }
      if (q >= 0) { const id = moves[q][0]; gs.hands[q] = gs.hands[q].filter(x => x !== id); gs.disc.push(id); pd.chain++; pd.last = q; ev.nope = { q, chain: pd.chain, p: pd.p }; }
      else if (pd.chain % 2) { gs.pend = null; gs.ph = "turn"; ev.cancel = { p: pd.p, ty: pd.ty }; }
      else apply(gs, ev, R);
    } else if (gs.ph === "give") {
      const pd = gs.pend, q = pd.tgt; let m = moves[q];
      if (!valid(gs, q, m)) { m = [cheapest(gs.hands[q])]; ev.auto = true; }
      const id = m[0]; gs.hands[q] = gs.hands[q].filter(x => x !== id); gs.hands[pd.p] = sortH(gs.hands[pd.p].concat([id]));
      gs.pv[pd.p] = { got: id, from: q }; gs.pv[q] = { gave: id, to: pd.p }; ev.gave = { from: q, to: pd.p }; gs.pend = null; gs.ph = "turn";
    } else if (gs.ph === "hide") {
      const p = gs.cur; let m = moves[p]; ev.p = p;
      if (!valid(gs, p, m)) { m = [Math.floor(R() * (gs.draw.length + 1))]; ev.auto = true; }
      gs.draw.splice(m[0], 0, gs.hb); gs.hb = -1; gs.pv[p] = { pos: m[0], len: gs.draw.length }; ev.hid = { p }; endTurn(gs, p);
    }
    return { gs, ev };
  }
  const scores = gs => gs.tot.slice();
  // มุมมอง: มือ/ใบที่ส่องเห็น/ข่าวลับ (pv) เฉพาะเจ้าของ · จอใหญ่ (i = −1) ไม่เห็นมือใคร · ไม่ส่งลำดับกองจั่ว
  function view(gs, i, ev) {
    const on = gs.r < gs.rounds, pd = gs.pend;
    const v = { r: Math.min(gs.r, gs.rounds - 1), rounds: gs.rounds, N: gs.N, sip: gs.sip, theme: gs.theme || "sk", ph: gs.ph, cur: gs.cur, t: gs.t, alive: gs.alive.slice(), out: gs.out.slice(),
      cnt: gs.hands.map(h => h.length), deck: on ? gs.draw.length : 0, bombs: on ? gs.draw.filter(id => ty(id) === BOMB).length : 0, disc: gs.disc.slice(-6),
      pend: pd ? { p: pd.p, ids: pd.ids.slice(), ty: pd.ty, tgt: pd.tgt, chain: pd.chain, last: pd.last } : null, tot: gs.tot, sips: gs.sips, ev };
    if (i >= 0 && i < gs.N) { v.hand = gs.hands[i].slice(); v.pv = gs.pv[i] || null; v.peek = gs.peek && gs.peek.p === i ? gs.peek.ids.slice() : null; }
    return v;
  }
  const revealMs = ev => ev.intro ? 3500 : ev.end ? 9000 : ev.boom ? (ev.boom.out ? 5400 : 3800) : ev.nope ? 1600 : ev.cancel ? 1800 : ev.did != null ? (ev.did === SHUF ? 2000 : 1700) : ev.gave || ev.hid ? 1500 : ev.play ? 900 : 1000;
  const hold = ev => !!ev.end;
  // บอท: รู้ว่าใบบนเป็นประทัด → หลบ/โยน/สับ · ไม่งั้นบางทีลงการ์ด แล้วจั่ว · ไม่!: ใช้เมื่อตัวเองโดน
  function bot(gs, i, R) {
    R = R || Math.random; const h = gs.hands[i], of = t => h.find(id => ty(id) === t);
    const tg = () => { const ok = gs.alive.map((_, j) => j).filter(j => okTgt(gs, i, j)); return ok.length ? ok[Math.floor(R() * ok.length)] : -1; };
    if (gs.ph === "no") {
      const pd = gs.pend, n = of(NOPE); if (n == null) return [-1];
      const hitMe = pd.tgt === i || (pd.ty === ATK && nextAlive(gs, pd.p) === i);
      return (pd.chain % 2 === 0 ? hitMe : pd.p === i) && R() < 0.6 ? [n] : [-1];
    }
    if (gs.ph === "give") return [cheapest(h)];
    if (gs.ph === "hide") return [R() < 0.5 ? 0 : Math.floor(R() * (gs.draw.length + 1))];
    const know = gs.peek && gs.peek.p === i ? gs.peek.ids : null, topBomb = know && know.length && ty(know[0]) === BOMB, def = of(DEF) != null;
    if (topBomb) { const x = of(SKIP) ?? of(ATK) ?? of(SHUF); return x != null ? [x] : [-1]; }
    const t = tg();
    if (t >= 0) for (let f = F0; f < F0 + NF; f++) { const ps = h.filter(id => ty(id) === f); if (ps.length >= 2 && R() < 0.5) return [ps[0], ps[1], t]; }
    if (R() < 0.3) {
      const c = [];
      if (!know && of(PEEK) != null) c.push([of(PEEK)]); if (of(SHUF) != null) c.push([of(SHUF)]); if (t >= 0 && of(FAV) != null) c.push([of(FAV), t]);
      if (!def && of(ATK) != null) c.push([of(ATK)]); if (!def && of(SKIP) != null) c.push([of(SKIP)]);
      if (c.length) return c[Math.floor(R() * c.length)];
    }
    return [-1];
  }
  return { key: "fp", min: 2, max: 10, CFG, THEMES, DECK, BOMB, DEF, NOPE, PEEK, SKIP, ATK, SHUF, FAV, F0, NF, ty, food, inGame, nextAlive, opts, init, step, valid, resolve, view, scores, revealMs, hold, bot };
}
if (typeof module === "object" && module.exports) module.exports = makeFPCore;
