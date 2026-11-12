// สลาฟ (SLAVE / PRESIDENT) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1 · ไพ่ในมือเป็นความลับ
// แจกไพ่หมดสำรับ · แต้มต่ำ→สูง 3 4 5 6 7 8 9 10 J Q K A 2 · ดอกต่ำ→สูง ♣ ดอกจิก < ♦ ข้าวหลามตัด < ♥ โพธิ์แดง < ♠ โพธิ์ดำ
// ลงเดี่ยว/คู่/ตอง/โฟร์ (แต้มเดียวกัน) · คนต่อไปต้องลงจำนวนเท่ากันและใหญ่กว่า (เทียบใบที่ใหญ่สุดในชุด) หรือผ่าน
// ผ่านแล้วรอกองใหม่ · ทุกคนผ่านหมด คนลงล่าสุดเปิดกองใหม่ (ถ้าเขาหมดมือแล้ว คนถัดไปเปิด)
// รอบแรก: คนถือ 3♣ เปิดก่อน · รอบต่อไป: สลาฟเปิดก่อน หลังแลกไพ่ (สลาฟให้ไพ่ใหญ่สุด 2 ใบแก่คิง คิงคืนใบไหนก็ได้ 2 ใบ · 4 คนขึ้นไป รองสลาฟให้ 1 ใบแก่ควีน)
// การเดิน: อาร์เรย์รหัสไพ่ (0..51 = แต้ม×4+ดอก) · [] = ผ่าน
function makeSVCore() {
  const CFG = { rounds: [1, 10, 3], ms: { play: 60000, give: 60000 }, give: [2, 1] };
  const RK = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"], SU = ["C", "D", "H", "S"];
  const code = c => RK[c >> 2] + SU[c & 3], rank = c => c >> 2;
  const id = s => { const m = /^(10|[2-9JQKA])([CDHS])$/.exec(String(s)); return m ? RK.indexOf(m[1]) * 4 + SU.indexOf(m[2]) : -1; };
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const opts = raw => { raw = raw || {}; const n = Number.isInteger(raw.rounds) ? raw.rounds : CFG.rounds[2]; return { rounds: Math.max(CFG.rounds[0], Math.min(CFG.rounds[1], n)), sip: raw.sip === true }; };
  // ตำแหน่งจบ → ฉายา: k คิง · q ควีน · c ไพร่ · v รองสลาฟ · s สลาฟ
  const title = (pos, N) => pos === 0 ? "k" : pos === N - 1 ? "s" : N >= 4 && pos === 1 ? "q" : N >= 4 && pos === N - 2 ? "v" : "c";
  const sipOf = (pos, N) => pos === N - 1 ? 2 : N >= 4 && pos === N - 2 ? 1 : 0;
  // ชุดไพ่ถูกแบบไหม: 1–4 ใบ แต้มเดียวกัน ไม่ซ้ำ
  const isSet = cs => Array.isArray(cs) && cs.length >= 1 && cs.length <= 4 && new Set(cs).size === cs.length && cs.every(c => Number.isInteger(c) && c >= 0 && c < 52 && rank(c) === rank(cs[0]));
  const beats = (cs, top) => !top || (cs.length === top.length && Math.max(...cs) > Math.max(...top));
  const hasAll = (hand, cs) => cs.every(c => hand.includes(c));
  function deal(gs, seed) {
    const R = rng(seed), d = shuffle([...Array(52).keys()], R), N = gs.N;
    gs.hands = Array.from({ length: N }, () => []); d.forEach((c, k) => gs.hands[k % N].push(c));
    // แจกไม่ลงตัว: ใบเกินไปตกที่ใครก็สุ่มตามจุดเริ่มแจก
    const off = Math.floor(R() * N); gs.hands = gs.hands.map((_, i) => gs.hands[(i + off) % N]);
    gs.hands.forEach(h => h.sort((a, b) => a - b));
    gs.out = []; gs.pile = []; gs.top = null; gs.last = -1; gs.passed = Array(N).fill(false); gs.recv = Array.from({ length: N }, () => null); gs.need = Array(N).fill(0);
    if (gs.r === 0 || !gs.prev) { gs.ph = "play"; gs.cur = gs.hands.findIndex(h => h.includes(0)); return; }
    // แลกไพ่: ผู้แพ้ให้ไพ่ใหญ่สุดอัตโนมัติ · ผู้ชนะเลือกคืนในสเต็ป give
    const P = gs.prev, pairs = [[P[N - 1], P[0], CFG.give[0]]]; if (N >= 4) pairs.push([P[N - 2], P[1], CFG.give[1]]);
    for (const [lo, hi, n] of pairs) { const g = gs.hands[lo].slice(-n); gs.hands[lo] = gs.hands[lo].slice(0, -n); gs.hands[hi] = gs.hands[hi].concat(g).sort((a, b) => a - b); gs.recv[hi] = g; gs.need[hi] = n; }
    gs.pairs = pairs.map(p => p.slice()); gs.ph = "give"; gs.cur = P[N - 1];
  }
  function init(N, o, seed) { const gs = { N, rounds: o.rounds, sip: !!o.sip, r: 0, seed: seed >>> 0, tot: Array(N).fill(0), sips: Array(N).fill(0), titles: null, prev: null }; deal(gs, gs.seed ^ 0x51a7); return gs; }
  const step = gs => gs.r >= gs.rounds ? null : gs.ph === "give" ? { k: "give", ms: CFG.ms.give, who: gs.pairs.map(p => p[1]) } : { k: "play", ms: CFG.ms.play, who: [gs.cur] };
  function valid(gs, i, m) {
    if (!Array.isArray(m) || gs.r >= gs.rounds) return false;
    if (gs.ph === "give") return gs.need[i] > 0 && m.length === gs.need[i] && new Set(m).size === m.length && m.every(c => Number.isInteger(c)) && hasAll(gs.hands[i], m);
    if (i !== gs.cur) return false;
    if (!m.length) return !!gs.top;   // ผ่านได้เมื่อมีกองอยู่ (เปิดกองใหม่ห้ามผ่าน)
    return isSet(m) && hasAll(gs.hands[i], m) && beats(m, gs.top);
  }
  // ทางเลือกทั้งหมดที่ลงได้ (ใช้กับบอท/หมดเวลา): จัดกลุ่มตามแต้ม
  function plays(gs, i) {
    const h = gs.hands[i], g = {}, out = []; h.forEach(c => (g[rank(c)] = g[rank(c)] || []).push(c));
    const ranks = Object.keys(g).map(Number).sort((a, b) => a - b);
    if (!gs.top) { for (const r of ranks) out.push(g[r].slice()); return out; }   // เปิดกอง: ลงทั้งกลุ่มของแต้มนั้น
    const n = gs.top.length;
    for (const r of ranks) { const cs = g[r]; if (cs.length < n) continue; const lo = cs.slice(0, n - 1); for (let k = n - 1; k < cs.length; k++) { const m = lo.concat([cs[k]]); if (beats(m, gs.top)) { out.push(m); break; } } }
    return out;
  }
  // หมดเวลา: เปิดกอง = ลงใบเล็กสุดใบเดียว · ต่อกอง = ผ่าน · ให้ไพ่ = คืนใบเล็กสุด
  const auto = (gs, i) => gs.ph === "give" ? gs.hands[i].slice(0, gs.need[i]) : gs.top ? [] : [gs.hands[i][0]];
  const nextWith = (gs, from, ok) => { for (let k = 1; k <= gs.N; k++) { const j = (from + k) % gs.N; if (ok(j)) return j; } return -1; };
  function endRound(gs, ev) {
    const N = gs.N, pts = Array(N).fill(0), sip = Array(N).fill(0), tt = Array(N).fill("c");
    gs.out.forEach((p, pos) => { pts[p] = N - 1 - pos; tt[p] = title(pos, N); sip[p] = gs.sip ? sipOf(pos, N) : 0; gs.tot[p] += pts[p]; gs.sips[p] += sip[p]; });
    ev.end = { r: gs.r, out: gs.out.slice(), pts, tt, sip: gs.sip ? sip : null };
    gs.titles = tt; gs.prev = gs.out.slice(); gs.r++;
    if (gs.r < gs.rounds) deal(gs, (gs.seed ^ Math.imul(gs.r + 1, 0x9e3779b1)) >>> 0); else { gs.ph = "done"; gs.cur = -1; }
  }
  function resolve(g0, moves, seed) {
    const gs = JSON.parse(JSON.stringify(g0)), ev = { r: gs.r, k: gs.ph };
    if (gs.ph === "give") {
      ev.auto = [];
      for (const [lo, hi, n] of gs.pairs) {
        let m = moves[hi]; if (!valid(gs, hi, m)) { m = auto(gs, hi); ev.auto.push(hi); }
        gs.hands[hi] = gs.hands[hi].filter(c => !m.includes(c)); gs.hands[lo] = gs.hands[lo].concat(m).sort((a, b) => a - b); gs.recv[lo] = m.slice().sort((a, b) => a - b);
        gs.recv[hi] = gs.recv[hi].filter(c => gs.hands[hi].includes(c));   // ใบที่คืนกลับไปแล้วไม่ต้องโชว์
      }
      ev.pairs = gs.pairs; gs.need = Array(gs.N).fill(0); gs.ph = "play"; gs.cur = gs.prev[gs.N - 1];
      return { gs, ev };
    }
    const p = gs.cur; let m = moves[p]; if (!valid(gs, p, m)) { m = auto(gs, p); ev.auto = true; }
    ev.p = p;
    if (!m.length) { gs.passed[p] = true; ev.pass = true; }
    else {
      m = m.slice().sort((a, b) => a - b);
      gs.hands[p] = gs.hands[p].filter(c => !m.includes(c)); gs.top = m; gs.last = p; gs.pile.push({ p, c: m.map(code) }); ev.c = m.map(code);
      if (!gs.hands[p].length) { gs.out.push(p); ev.fin = gs.out.length; }
      const left = [...Array(gs.N).keys()].filter(j => gs.hands[j].length);
      if (left.length <= 1) { left.forEach(j => gs.out.push(j)); endRound(gs, ev); return { gs, ev }; }
    }
    const has = j => gs.hands[j].length > 0, nx = nextWith(gs, p, j => has(j) && !gs.passed[j] && j !== gs.last);
    if (nx >= 0 && !(gs.last === p && nx === p)) gs.cur = nx;
    else {   // ทุกคนผ่าน: เคลียร์กอง คนลงล่าสุดเปิดใหม่
      ev.clear = true; gs.top = null; gs.pile = []; gs.passed = Array(gs.N).fill(false);
      gs.cur = has(gs.last) ? gs.last : nextWith(gs, gs.last, has);
    }
    return { gs, ev };
  }
  const scores = gs => gs.tot.slice();
  // มุมมอง: ไพ่ในมือเฉพาะเจ้าของ · กองกลาง/จำนวนไพ่/ฉายา/ลำดับจบเปิดเผย · จอใหญ่ (i = −1) ไม่เห็นมือใคร
  function view(gs, i, ev) {
    const live = gs.r < gs.rounds;
    const v = { r: Math.min(gs.r, gs.rounds - 1), rounds: gs.rounds, N: gs.N, sip: gs.sip, ph: gs.ph, cur: gs.cur, lead: live && gs.ph === "play" && !gs.top, top: gs.top ? gs.top.map(code) : null, last: gs.last,
      pile: (gs.pile || []).slice(-8), cnt: (gs.hands || []).map(h => h.length), passed: gs.passed, out: gs.out, titles: gs.titles, tot: gs.tot, sips: gs.sips, pairs: gs.ph === "give" ? gs.pairs : null, ev };
    if (i >= 0 && i < gs.N && gs.hands) { v.hand = gs.hands[i].map(code); v.need = gs.need[i] || 0; v.recv = gs.recv && gs.recv[i] ? gs.recv[i].map(code) : null; }
    return v;
  }
  const revealMs = ev => ev.intro ? 3500 : ev.end ? 9000 : ev.k === "give" ? 3500 : ev.clear ? 2800 : ev.pass ? 1300 : 2300;
  // จบตา: ค้างผลไว้จนคนคุมกดเล่นตาต่อไป (ไม่เริ่มตาใหม่เอง)
  const hold = ev => !!ev.end;

  // บอท: ลงชุดเล็กสุดที่ลงได้ · บางทีเก็บ 2/A ไว้ (ผ่าน) ถ้ายังมีไพ่เยอะ
  function bot(gs, i, r) {
    if (gs.ph === "give") return gs.hands[i].slice(0, gs.need[i]);
    const ps = plays(gs, i); if (!ps.length) return [];
    const m = ps[0]; if (gs.top && rank(m[0]) >= 11 && gs.hands[i].length > 6 && r && r() < 0.5) return [];
    return m;
  }
  return { key: "sv", min: 3, max: 8, CFG, RK, SU, code, id, rank, isSet, beats, title, opts, init, step, valid, resolve, view, scores, revealMs, hold, bot, plays };
}
if (typeof module === "object" && module.exports) module.exports = makeSVCore;
