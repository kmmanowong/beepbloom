// ไพ่แคง (KAENG) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1 · ไพ่ในมือเป็นความลับ
// กติกาแบบที่นิยมในแอป/วงทั่วไป: สำรับเดียว แจกคนละ 5 ใบ · A = 1 · 2–10 ตามหน้า · J Q K = 10 · แต้มน้อยสุดชนะ
// ผลัดตาทีละคน (ตาเดียวทำ 1 อย่าง):
//   แคง: หงายไพ่ทุกคน · ผู้ขานต้องแต้มน้อยกว่าทุกคน (เท่ากัน = แพ้ "เรือล่ม")
//   ไหล: ทิ้งไพ่ที่หน้าเดียวกับใบบนกองทิ้ง (ที่คนก่อนหน้าเพิ่งทิ้ง) ได้เลยโดยไม่ต้องจั่ว
//   จั่ว: จั่ว 1 ใบจากกอง แล้วทิ้ง 1 ใบ หรือคู่/ตอง/โฟร์ (หน้าเดียวกัน)
// ทิ้งจนหมดมือ = ชนะทันที · กองจั่วหมด = หงายไพ่ แต้มน้อยสุดชนะ · ไพ่พิเศษตอนแจก (ตอง / สี / เรียง) ชนะทันที
// แต้ม: แคงสำเร็จ +3 · เรือล่ม ผู้ขาน −2 และคนแต้มน้อยสุด +2 · หมดมือ +4 · ไพ่พิเศษ ตอง +3 สี/เรียง +4 · กองหมด คนแต้มน้อยสุด +2 · ไหลได้ +1
function makeKECore() {
  const CFG = { rounds: [3, 10, 5], ms: { turn: 60000, disc: 40000 }, R: ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"], S: ["C", "D", "H", "S"] };
  const PTS = { call: 3, fail: -2, failWin: 2, out: 4, tong: 3, flush: 4, straight: 4, dry: 2, flow: 1 };
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const rk = c => CFG.R.indexOf(c.slice(0, -1)), su = c => c.slice(-1);
  const val = c => Math.min(10, rk(c) + 1), total = h => h.reduce((s, c) => s + val(c), 0);
  const sortH = h => h.slice().sort((a, b) => rk(a) - rk(b) || CFG.S.indexOf(su(a)) - CFG.S.indexOf(su(b)));
  const opts = raw => { const n = raw && Number.isInteger(raw.rounds) ? raw.rounds : CFG.rounds[2]; return { rounds: Math.max(CFG.rounds[0], Math.min(CFG.rounds[1], n)), sip: !!(raw && raw.sip === true) }; };
  // ไพ่พิเศษ 5 ใบแรก: สี (ดอกเดียวกันหมด) / เรียง (5 หน้าเรียงกัน A ต่ำหรือ 10-J-Q-K-A) / ตอง (หน้าเดียวกัน 3 ใบขึ้นไป)
  function special(h) {
    if (h.length !== 5) return null;
    if (h.every(c => su(c) === su(h[0]))) return "flush";
    const r = h.map(rk).sort((a, b) => a - b), uniq = new Set(r).size === 5;
    if (uniq && (r[4] - r[0] === 4 || r.join() === "0,9,10,11,12")) return "straight";
    const cnt = {}; for (const x of r) cnt[x] = (cnt[x] || 0) + 1;
    return Object.values(cnt).some(n => n >= 3) ? "tong" : null;
  }
  function deal(gs, seed, starter) {
    const R = rng(seed), deck = shuffle(CFG.R.flatMap(r => CFG.S.map(s => r + s)), R);
    gs.hands = Array.from({ length: gs.N }, (_, i) => sortH(deck.slice(i * 5, i * 5 + 5)));
    gs.deck = deck.slice(gs.N * 5); gs.pile = []; gs.top = []; gs.topBy = -1; gs.cur = starter; gs.starter = starter; gs.drawn = null; gs.ph = "turn"; gs.t = 0; gs.spec = null;
    let best = null;   // ไพ่พิเศษ: สี/เรียง ก่อนตอง · เท่ากันเอาคนที่ใกล้ผู้เริ่มที่สุด
    for (let k = 0; k < gs.N; k++) { const i = (starter + k) % gs.N, s = special(gs.hands[i]); if (s && (!best || (s !== "tong" && best.kind === "tong"))) best = { i, kind: s }; }
    if (best) { gs.spec = best; gs.ph = "start"; }
  }
  function init(N, o, seed) { const gs = { N, rounds: o.rounds, sip: !!o.sip, r: 0, sc: Array(N).fill(0), sp: Array(N).fill(0), seed: seed >>> 0 }; deal(gs, gs.seed ^ 0x5a17, Math.floor(rng(gs.seed)() * N)); return gs; }
  const step = gs => gs.r >= gs.rounds ? null : gs.ph === "start" ? { k: "start", ms: 0, who: [] } : { k: gs.ph, ms: CFG.ms[gs.ph], who: [gs.cur] };
  // ชุดดัชนีไพ่ในมือ: ไม่ซ้ำ อยู่ในมือ หน้าเดียวกันทั้งหมด
  function group(h, m) {
    if (!Array.isArray(m) || !m.length || m.length > 4 || new Set(m).size !== m.length) return false;
    if (!m.every(k => Number.isInteger(k) && k >= 0 && k < h.length)) return false;
    return m.every(k => rk(h[k]) === rk(h[m[0]]));
  }
  const canFlow = (gs, i, m) => gs.top.length > 0 && gs.topBy !== i && group(gs.hands[i], m) && rk(gs.hands[i][m[0]]) === rk(gs.top[0]);
  function valid(gs, i, m) {
    if (gs.r >= gs.rounds || i !== gs.cur) return false;
    if (gs.ph === "turn") return m === "k" || m === "d" || canFlow(gs, i, m);
    if (gs.ph === "disc") return group(gs.hands[i], m);
    return false;
  }
  // ดัชนีไพ่ที่ไหลได้ทั้งหมด (หน้าเดียวกับใบบนกอง)
  const flowIdx = (gs, i) => gs.top.length && gs.topBy !== i ? gs.hands[i].map((c, k) => rk(c) === rk(gs.top[0]) ? k : -1).filter(k => k >= 0) : [];
  // ทิ้งกลุ่มที่แต้มรวมมากที่สุด (ปลอดภัยที่สุด)
  function bestDisc(h) {
    const by = {}; h.forEach((c, k) => { (by[rk(c)] = by[rk(c)] || []).push(k); });
    let top = null, tv = -1; for (const ks of Object.values(by)) { const v = ks.reduce((s, k) => s + val(h[k]), 0); if (v > tv) { tv = v; top = ks; } }
    return top;
  }
  // หมดเวลา: ไหลได้ก็ไหล ไม่งั้นจั่ว (ไม่ขานแคงแทน) · ตอนทิ้ง ทิ้งกลุ่มแต้มสูงสุด
  const auto = (gs, i) => gs.ph === "turn" ? (flowIdx(gs, i).length ? flowIdx(gs, i) : "d") : bestDisc(gs.hands[i]);
  function take(gs, i, m) { const h = gs.hands[i], cards = m.slice().sort((a, b) => b - a).map(k => h.splice(k, 1)[0]).reverse(); gs.pile.push(...cards); gs.top = cards; gs.topBy = i; return cards; }
  // จบรอบ: why = call | fail | out | special | dry · win = ผู้ชนะ
  function endRound(gs, ev, why, win, caller, seed, kind) {
    const N = gs.N, tot = gs.hands.map(total), pts = Array(N).fill(0), sip = Array(N).fill(0), others = j => !win.includes(j);
    if (why === "call") { pts[caller] += PTS.call; for (let j = 0; j < N; j++) if (j !== caller) sip[j] = 1; }
    else if (why === "fail") { pts[caller] += PTS.fail; win.forEach(j => pts[j] += PTS.failWin); sip[caller] = 2; }
    else if (why === "out") { pts[win[0]] += PTS.out; for (let j = 0; j < N; j++) if (others(j)) sip[j] = 2; }
    else if (why === "special") { pts[win[0]] += PTS[kind]; for (let j = 0; j < N; j++) if (others(j)) sip[j] = 1; }
    else { win.forEach(j => pts[j] += PTS.dry); const mx = Math.max(...tot); for (let j = 0; j < N; j++) if (tot[j] === mx && others(j)) sip[j] = 1; }
    for (let j = 0; j < N; j++) { gs.sc[j] += pts[j]; if (gs.sip) gs.sp[j] += sip[j]; }
    ev.end = { why, win, caller, kind: kind || null, hands: gs.hands.map(h => h.slice()), tot, pts, sip: gs.sip ? sip : null, r: gs.r };
    gs.r++; if (gs.r < gs.rounds) deal(gs, (seed ^ 0x2e91) >>> 0, win[0]); else { gs.ph = "over"; gs.top = []; }
  }
  // หงายไพ่: caller = −1 เมื่อกองจั่วหมด
  function showdown(gs, ev, caller, seed) {
    const tot = gs.hands.map(total), order = [...Array(gs.N).keys()].map(k => (Math.max(0, caller) + k) % gs.N);
    if (caller >= 0) {
      const ok = tot.every((t, j) => j === caller || t > tot[caller]);
      if (ok) return endRound(gs, ev, "call", [caller], caller, seed);
      const mn = Math.min(...tot.filter((_, j) => j !== caller));
      return endRound(gs, ev, "fail", order.filter(j => j !== caller && tot[j] === mn), caller, seed);
    }
    const mn = Math.min(...tot); endRound(gs, ev, "dry", order.filter(j => tot[j] === mn), -1, seed);
  }
  const next = gs => { gs.cur = (gs.cur + 1) % gs.N; gs.t++; gs.ph = "turn"; gs.drawn = null; };
  function resolve(g0, moves, seed) {
    const gs = JSON.parse(JSON.stringify(g0)), i = gs.cur, ev = { k: gs.ph, who: i, r: gs.r };
    if (gs.ph === "start") { ev.k = "special"; endRound(gs, ev, "special", [gs.spec.i], -1, seed, gs.spec.kind); return { gs, ev }; }
    let m = moves[i]; if (!valid(gs, i, m)) { m = auto(gs, i); ev.auto = true; }
    if (gs.ph === "turn") {
      if (m === "k") { ev.k = "call"; showdown(gs, ev, i, seed); }
      else if (m === "d") { gs.drawn = gs.deck.pop(); gs.hands[i].push(gs.drawn); gs.hands[i] = sortH(gs.hands[i]); gs.ph = "disc"; ev.k = "draw"; }
      else {
        const from = gs.topBy; ev.k = "flow"; ev.cards = take(gs, i, m); ev.from = from; gs.sc[i] += PTS.flow;
        if (gs.sip && from >= 0) { gs.sp[from]++; ev.sipBy = from; }
        if (!gs.hands[i].length) endRound(gs, ev, "out", [i], -1, seed); else next(gs);
      }
    } else {
      ev.k = "disc"; ev.cards = take(gs, i, m);
      if (!gs.hands[i].length) endRound(gs, ev, "out", [i], -1, seed);
      else if (!gs.deck.length) showdown(gs, ev, -1, seed);
      else next(gs);
    }
    return { gs, ev };
  }
  const scores = gs => gs.sc.slice();
  // ผู้เล่นเห็นมือตัวเอง · ทุกคนเห็นใบบนกองทิ้ง จำนวนไพ่ในมือ กองจั่ว · จอใหญ่ (i = −1) ไม่เห็นมือใคร · หงายไพ่เฉพาะตอนจบรอบ (ใน ev.end)
  function view(gs, i, ev) {
    const v = { r: gs.r, rounds: gs.rounds, sip: gs.sip, N: gs.N, ph: gs.ph, cur: gs.cur, starter: gs.starter, top: gs.top, topBy: gs.topBy, deck: gs.deck.length, pile: gs.pile.length,
      sizes: gs.hands.map(h => h.length), sc: gs.sc, sp: gs.sp, ev };
    if (i >= 0 && gs.ph !== "over") { v.hand = gs.hands[i]; v.tot = total(gs.hands[i]); v.flow = gs.ph === "turn" && gs.cur === i ? flowIdx(gs, i) : []; if (gs.ph === "disc" && gs.cur === i) v.drawn = gs.drawn; }
    return v;
  }
  const revealMs = ev => ev.intro ? 3500 : ev.end ? (ev.end.why === "special" ? 9000 : 11000) : ev.k === "draw" ? 1000 : ev.k === "flow" ? 2800 : 2300;
  // จบตา: ค้างผลไว้จนคนคุมกดเล่นตาต่อไป (ไม่เริ่มตาใหม่เอง)
  const hold = ev => !!ev.end;

  // บอท: แต้มน้อยพอก็ขานแคง (ระวังคนที่ไพ่เหลือน้อย) · ไหลได้ก็ไหล · ไม่งั้นจั่ว · ทิ้งกลุ่มแต้มสูงสุด
  function bot(gs, i, r) {
    if (gs.ph === "disc") return bestDisc(gs.hands[i]);
    const t = total(gs.hands[i]), few = Math.min(...gs.hands.map((h, j) => j === i ? 99 : h.length));
    const th = (few <= 1 ? 2 : few <= 2 ? 4 : 7) + (gs.deck.length < gs.N * 2 ? 2 : 0) + Math.floor(r() * 3) - 1;
    if (gs.t >= gs.N && t <= th) return "k";
    const f = flowIdx(gs, i); return f.length ? f : "d";
  }
  return { key: "ke", min: 2, max: 5, CFG, PTS, opts, init, step, valid, resolve, view, scores, revealMs, hold, bot, total, val, special, sortH };
}
if (typeof module === "object" && module.exports) module.exports = makeKECore;
