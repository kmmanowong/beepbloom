// โป๊กเกอร์ (TEXAS HOLD'EM · NO-LIMIT) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1 · ไพ่ในมือ (hole) เป็นความลับจนโชว์ดาวน์
// ชิปเป็นแต้ม ไม่ใช่เงิน · ทุกคนเริ่ม o.stack · ปุ่มดีลเลอร์หมุน · SB/BB (ตัวต่อตัว: ปุ่ม = SB และพูดก่อนตอนพรีฟล็อป)
// พรีฟล็อป → ฟล็อป → เทิร์น → ริเวอร์ · หมอบ/เช็ก/คอล/เบต/เรส/ออลอิน · เรสขั้นต่ำ = ขนาดเรสเต็มครั้งล่าสุด (อย่างน้อย BB)
// ออลอินไม่ครบเรสเต็ม ไม่เปิดสิทธิ์เรสให้คนที่พูดไปแล้ว · ไซด์พ็อตตามยอดลง · แบ่งกองเท่ากัน ชิปเศษให้คนแรกทางซ้ายปุ่ม
// การเดิน (ตัวเลข): −1 = หมอบ · T ≥ 0 = ยอดเดิมพันรวมของคนนี้ในรอบถนนนี้ (เช็ก = ยอดเดิม · คอล = ยอดสูงสุด · เรส = มากกว่านั้น)
// จบเมื่อครบ o.hands มือ หรือเหลือคนมีชิปคนเดียว · แต้ม = ชิป · คนหมดชิปดูต่อจนจบ
function makePKCore() {
  const CFG = { stack: [500, 1000, 2000], stack0: 1000, bb: [10, 20, 50], bb0: 20, hands: [10, 15, 20, 30], hands0: 15, up: [0, 3, 5], up0: 0,
    lvl: [1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64], ms: { act: 90000 } };
  const RK = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"], SU = ["S", "H", "D", "C"];
  const DECK = SU.flatMap(s => RK.map(r => r + s));
  const rv = c => RK.indexOf(c.slice(0, -1)) + 2, su = c => c.slice(-1);   // rv: 2..14
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const pick = (v, list, d) => list.includes(v) ? v : d;
  function opts(raw) {
    raw = raw || {}; let bb = raw.blinds; if (Array.isArray(bb)) bb = bb[1]; if (typeof bb === "string") bb = +bb.split("/").pop();
    return { stack: pick(raw.stack, CFG.stack, CFG.stack0), blinds: pick(bb, CFG.bb, CFG.bb0), hands: pick(raw.hands, CFG.hands, CFG.hands0), up: pick(raw.up, CFG.up, CFG.up0), sip: raw.sip === true };
  }
  // ===== ประเมินมือ: ห้าใบ → คะแนน (ยิ่งมากยิ่งดี) · cat 0 ไพ่สูง … 8 สเตรทฟลัช (9 = รอยัล ใช้แค่ชื่อ)
  function eval5(cs) {
    const r = cs.map(rv).sort((a, b) => b - a), fl = cs.every(c => su(c) === su(cs[0]));
    const cnt = {}; r.forEach(x => cnt[x] = (cnt[x] || 0) + 1);
    const g = Object.keys(cnt).map(Number).sort((a, b) => cnt[b] - cnt[a] || b - a), sh = g.map(x => cnt[x]);
    let st = 0; if (g.length === 5) { if (r[0] - r[4] === 4) st = r[0]; else if (r[0] === 14 && r[1] === 5) st = 5; }   // A-2-3-4-5 = สเตรท 5
    const sc = (cat, ks) => ks.reduce((s, k) => s * 15 + k, cat) * Math.pow(15, 5 - ks.length);
    if (st && fl) return sc(8, [st]);
    if (sh[0] === 4) return sc(7, g);
    if (sh[0] === 3 && sh[1] === 2) return sc(6, g);
    if (fl) return sc(5, r);
    if (st) return sc(4, [st]);
    if (sh[0] === 3) return sc(3, g);
    if (sh[0] === 2 && sh[1] === 2) return sc(2, g);
    if (sh[0] === 2) return sc(1, g);
    return sc(0, r);
  }
  const catOf = s => Math.floor(s / Math.pow(15, 5));
  // ดีที่สุดจาก 5–7 ใบ → {s คะแนน, cat, best 5 ใบ} · รอยัล = สเตรทฟลัชถึง A → cat 9
  function best(cs) {
    let b = null; const n = cs.length;
    for (let a = 0; a < n; a++) for (let b1 = a + 1; b1 < n; b1++) for (let c = b1 + 1; c < n; c++) for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) {
      const h = [cs[a], cs[b1], cs[c], cs[d], cs[e]], s = eval5(h); if (!b || s > b.s) b = { s, h };
    }
    if (!b) return null;
    let cat = catOf(b.s); if (cat === 8 && b.s % Math.pow(15, 5) === 14 * Math.pow(15, 4)) cat = 9;
    return { s: b.s, cat, best: b.h.sort((x, y) => rv(y) - rv(x)) };
  }
  // ===== กอง: แยกไซด์พ็อตจากยอดลงรวม (contrib) · คนหมอบลงชิปได้แต่ไม่มีสิทธิ์ชนะ
  function pots(contrib, folded) {
    const N = contrib.length, live = [...Array(N).keys()].filter(i => !folded[i] && contrib[i] > 0);
    const lv = [...new Set(live.map(i => contrib[i]))].sort((a, b) => a - b), out = [];
    let prev = 0;
    lv.forEach(L => { let amt = 0; for (let i = 0; i < N; i++) amt += Math.max(0, Math.min(contrib[i], L) - prev); const elig = live.filter(i => contrib[i] >= L); if (amt > 0) out.push({ amt, elig }); prev = L; });
    // ชิปของคนหมอบที่เกินยอดสูงสุดของคนที่เหลือ (ไม่ควรเกิดหลังคืนเบตที่ไม่มีคนสู้) → รวมเข้ากองบนสุด
    let rest = 0; for (let i = 0; i < N; i++) rest += Math.max(0, contrib[i] - prev);
    if (rest) { if (out.length) out[out.length - 1].amt += rest; else out.push({ amt: rest, elig: live }); }
    return out;
  }
  // แจกกอง: score[i] (ยิ่งมากยิ่งดี) · order = ลำดับที่นั่งเริ่มจากคนแรกทางซ้ายปุ่ม (รับชิปเศษก่อน)
  function award(ps, score, order) {
    const N = score.length, won = Array(N).fill(0);
    const res = ps.map(p => {
      const top = Math.max(...p.elig.map(i => score[i])), w = order.filter(i => p.elig.includes(i) && score[i] === top);
      const each = Math.floor(p.amt / w.length); let odd = p.amt - each * w.length;
      w.forEach(i => { won[i] += each + (odd > 0 ? 1 : 0); odd--; });
      return { amt: p.amt, elig: p.elig.slice(), win: w };
    });
    return { won, res };
  }
  // ===== สถานะมือ
  const nextOf = (gs, from, ok) => { for (let k = 1; k <= gs.N; k++) { const j = (from + k) % gs.N; if (ok(j)) return j; } return -1; };
  const able = (gs, i) => gs.inH[i] && !gs.fold[i] && gs.chips[i] > 0;
  const ableN = gs => gs.inH.filter((_, i) => able(gs, i)).length;
  const liveN = gs => gs.inH.filter((x, i) => x && !gs.fold[i]).length;
  const needAct = (gs, i) => able(gs, i) && (gs.bet[i] < gs.cb || (!gs.acted[i] && ableN(gs) >= 2));
  const blinds = gs => { const k = gs.up ? Math.floor(gs.h / gs.up) : 0, bb = Math.round(gs.bb0 * CFG.lvl[Math.min(k, CFG.lvl.length - 1)]); return [Math.floor(bb / 2), bb]; };
  function put(gs, i, x) { x = Math.min(x, gs.chips[i]); gs.chips[i] -= x; gs.bet[i] += x; gs.con[i] += x; return x; }
  function startHand(gs, seed) {
    const N = gs.N, alive = [...Array(N).keys()].filter(i => gs.chips[i] > 0);
    if (gs.h >= gs.hands || alive.length < 2) { gs.ph = "done"; gs.cur = -1; return; }
    const R = rng(seed), d = shuffle(DECK, R);
    gs.btn = gs.btn < 0 ? alive[Math.floor(R() * alive.length)] : nextOf(gs, gs.btn, j => gs.chips[j] > 0);
    gs.inH = gs.chips.map(c => c > 0); gs.fold = Array(N).fill(false); gs.bet = Array(N).fill(0); gs.con = Array(N).fill(0); gs.acted = Array(N).fill(false); gs.at = Array(N).fill(0);
    gs.hole = Array(N).fill(null); let k = 0;
    for (let r = 0; r < 2; r++) for (let s = 1; s <= N; s++) { const j = (gs.btn + s) % N; if (gs.inH[j]) (gs.hole[j] = gs.hole[j] || []).push(d[k++]); }
    gs.deck = d.slice(k); gs.board = []; gs.street = 0; gs.last = Array(N).fill(null);
    const [sb, bb] = blinds(gs); gs.bl = [sb, bb];
    const hu = alive.length === 2, inh = j => gs.inH[j];
    gs.sbI = hu ? gs.btn : nextOf(gs, gs.btn, inh); gs.bbI = nextOf(gs, gs.sbI, inh);
    put(gs, gs.sbI, sb); put(gs, gs.bbI, bb);
    gs.cb = bb; gs.mr = bb; gs.ph = "bet";
    gs.cur = -1; const f = nextOf(gs, gs.bbI, j => needAct(gs, j));   // พรีฟล็อป: คนถัดจาก BB (ตัวต่อตัว = ปุ่ม/SB)
    if (f < 0) { gs.ph = "run"; return; }   // ออลอินจากบลายด์ ไม่มีใครต้องพูด: สเต็ปว่างแล้วเปิดไพ่จนครบ
    gs.cur = f;
  }
  function init(N, o, seed) {
    const gs = { N, stack: o.stack, bb0: o.blinds, hands: o.hands, up: o.up, sip: !!o.sip, h: 0, btn: -1, seed: seed >>> 0, chips: Array(N).fill(o.stack), sips: Array(N).fill(0) };
    startHand(gs, gs.seed ^ 0x9e11); return gs;
  }
  const step = gs => gs.ph === "run" ? { k: "run", ms: 0, who: [] } : gs.ph !== "bet" ? null : { k: "act", ms: CFG.ms.act, who: [gs.cur] };
  // ทางเลือกของคนที่ถึงตา
  function legal(gs, i) {
    if (gs.ph !== "bet" || i !== gs.cur) return null;
    const mx = gs.bet[i] + gs.chips[i], call = Math.min(gs.cb, mx), others = gs.inH.some((_, j) => j !== i && able(gs, j));
    const reopen = !gs.acted[i] || gs.cb - gs.at[i] >= gs.mr, canRaise = others && mx > gs.cb && reopen;
    return { check: gs.bet[i] >= gs.cb, callTo: call, toCall: call - gs.bet[i], canRaise, minTo: canRaise ? Math.min(gs.cb + gs.mr, mx) : 0, maxTo: canRaise ? mx : 0, bet: gs.bet[i], mx, cb: gs.cb, pot: gs.con.reduce((s, x) => s + x, 0) };
  }
  function valid(gs, i, m) {
    const g = legal(gs, i); if (!g || !Number.isInteger(m)) return false;
    if (m === -1) return true;
    if (m === gs.bet[i]) return g.check;
    if (m === g.callTo && m > gs.bet[i]) return true;
    return g.canRaise && m > gs.cb && m <= g.maxTo && (m >= gs.cb + gs.mr || m === g.mx);
  }
  const auto = (gs, i) => legal(gs, i).check ? gs.bet[i] : -1;   // หมดเวลา: เช็กถ้าได้ ไม่งั้นหมอบ
  // คืนเบตส่วนที่ไม่มีใครสู้
  function refund(gs) {
    const N = gs.N; let hi = -1; for (let i = 0; i < N; i++) if (hi < 0 || gs.bet[i] > gs.bet[hi]) hi = i;
    if (hi < 0) return 0; let sec = 0; for (let i = 0; i < N; i++) if (i !== hi) sec = Math.max(sec, gs.bet[i]);
    const x = gs.bet[hi] - sec; if (x > 0) { gs.bet[hi] -= x; gs.con[hi] -= x; gs.chips[hi] += x; } return x > 0 ? x : 0;
  }
  // จบถนน: เปิดไพ่ถนนถัดไป / รันเอาต์ / โชว์ดาวน์
  function finishStreet(gs, ev) {
    ev = ev || {}; refund(gs);
    if (liveN(gs) <= 1) return endHand(gs, ev);
    gs.bet = Array(gs.N).fill(0); gs.acted = Array(gs.N).fill(false); gs.at = Array(gs.N).fill(0); gs.cb = 0; gs.mr = gs.bl[1];
    while (gs.street < 3) {
      gs.street++; const n = gs.street === 1 ? 3 : 1; gs.deck.shift(); gs.board.push(...gs.deck.splice(0, n)); ev.st = gs.street;   // เผาไพ่ 1 ใบก่อนเปิด
      gs.last = gs.last.map(x => x === "f" || x === "a" ? x : null);
      if (ableN(gs) >= 2) { gs.cur = nextOf(gs, gs.btn, j => needAct(gs, j)); return ev; }
      ev.run = true;   // ทุกคน (หรือเหลือคนเดียว) ออลอิน: เปิดไพ่จนครบ
    }
    return endHand(gs, ev);
  }
  function endHand(gs, ev) {
    const N = gs.N, live = [...Array(N).keys()].filter(i => gs.inH[i] && !gs.fold[i]), con = gs.con.slice(), before = gs.chips.map((c, i) => c + con[i]);
    const order = [...Array(N).keys()].map(k => (gs.btn + 1 + k) % N);
    const ps = pots(con, gs.fold), score = Array(N).fill(-1), sd = live.length > 1;
    let hv = null;
    if (sd) { hv = Array(N).fill(null); live.forEach(i => { hv[i] = best(gs.hole[i].concat(gs.board)); score[i] = hv[i].s; }); } else score[live[0]] = 0;
    const { won, res } = award(ps, score, order);
    for (let i = 0; i < N; i++) gs.chips[i] += won[i];
    const delta = gs.chips.map((c, i) => c - before[i]), bust = [...Array(N).keys()].filter(i => gs.inH[i] && gs.chips[i] === 0);
    const sip = Array(N).fill(0); if (gs.sip) { if (sd) live.forEach(i => { if (!won[i]) sip[i] = 1; }); bust.forEach(i => sip[i] = 2); sip.forEach((s, i) => gs.sips[i] += s); }
    ev.end = { h: gs.h, board: gs.board.slice(), btn: gs.btn, pots: res, won, delta, con, bust, sip: gs.sip ? sip : null,
      sd: sd ? live.map(i => ({ i, hole: gs.hole[i].slice(), best: hv[i].best, cat: hv[i].cat })) : null, win: sd ? null : live[0] };
    gs.h++; gs.cur = -1; startHand(gs, (gs.seed ^ Math.imul(gs.h + 7, 0x9e3779b1)) >>> 0);
    return ev;
  }
  function resolve(g0, moves, seed) {
    const gs = JSON.parse(JSON.stringify(g0)), p = gs.cur, ev = { h: gs.h, p, street: gs.street };
    if (gs.ph === "run") { gs.ph = "bet"; ev.p = -1; ev.run = true; finishStreet(gs, ev); return { gs, ev }; }
    let m = moves[p]; if (!valid(gs, p, m)) { m = auto(gs, p); ev.auto = true; }
    const was = gs.cb;
    if (m === -1) { gs.fold[p] = true; ev.a = "f"; }
    else {
      const x = m - gs.bet[p]; put(gs, p, x);
      if (m > was) { if (m - was >= gs.mr) gs.mr = m - was; gs.cb = m; }
      ev.a = gs.chips[p] === 0 ? "a" : x === 0 ? "k" : m > was ? (was === 0 ? "b" : "r") : "c"; ev.to = m; ev.x = x;
    }
    gs.acted[p] = true; gs.at[p] = gs.cb; gs.last[p] = ev.a;
    if (liveN(gs) <= 1) { finishStreet(gs, ev); return { gs, ev }; }
    const nx = nextOf(gs, p, j => needAct(gs, j));
    if (nx >= 0) gs.cur = nx; else finishStreet(gs, ev);
    return { gs, ev };
  }
  const scores = gs => gs.chips.slice();
  // มุมมอง: ไพ่ในมือเฉพาะเจ้าของ · จอใหญ่ (i = −1) เห็นแค่ไพ่กลาง กอง ชิป · ไพ่คนอื่นเปิดเฉพาะใน ev.end.sd (โชว์ดาวน์)
  function view(gs, i, ev) {
    const on = gs.ph === "bet" || gs.ph === "run", N = gs.N;
    const v = { N, h: Math.min(gs.h, gs.hands - 1), hands: gs.hands, ph: gs.ph, sip: gs.sip, sips: gs.sips.slice(), chips: gs.chips.slice(), stack: gs.stack, ev };
    if (on) {
      const cl = gs.con.map((c, k) => c - gs.bet[k]);
      Object.assign(v, { btn: gs.btn, sbI: gs.sbI, bbI: gs.bbI, bl: gs.bl, board: gs.board.slice(), street: gs.street, cur: gs.cur, cb: gs.cb, bet: gs.bet.slice(), inH: gs.inH.slice(), fold: gs.fold.slice(), last: gs.last.slice(),
        pots: pots(cl, gs.fold).map(p => ({ amt: p.amt, elig: p.elig })), pot: gs.con.reduce((s, x) => s + x, 0), nextBl: gs.up && (gs.h + 1) % gs.up === 0 && gs.h + 1 < gs.hands });
      if (i >= 0 && i < N && gs.hole[i]) v.hole = gs.hole[i].slice();
      if (i >= 0 && i === gs.cur) v.opt = legal(gs, i);
    }
    return v;
  }
  const revealMs = (ev, gs) => ev.intro ? 3500 : ev.end ? (ev.end.sd ? 6500 + 700 * ev.end.sd.length + (ev.run ? 1500 : 0) : 3200) + (gs && gs.ph === "done" ? 1500 : 0) : ev.st ? 2800 : 1800;
  // จบตา: ค้างผลไว้จนคนคุมกดเล่นตาต่อไป (ไม่เริ่มตาใหม่เอง)
  const hold = ev => !!ev.end;
  // บอท: ความแรงของมือ → หมอบ/เช็ก/คอล/เรส (บางทีบลัฟ/ออลอิน)
  function strength(gs, i) {
    const h = gs.hole[i], a = rv(h[0]), b = rv(h[1]);
    if (gs.board.length < 3) { let s = (Math.max(a, b) - 2) / 24 + (Math.min(a, b) - 2) / 40; if (a === b) s += 0.35 + a / 60; if (su(h[0]) === su(h[1])) s += 0.06; if (Math.abs(a - b) === 1) s += 0.04; return Math.min(1, s); }
    const e = best(h.concat(gs.board)), base = [0.12, 0.42, 0.62, 0.74, 0.8, 0.84, 0.92, 0.97, 0.99, 1][e.cat];
    return Math.min(1, base + (e.cat <= 1 ? (Math.max(a, b) - 2) / 80 : 0));
  }
  function bot(gs, i, r) {
    const g = legal(gs, i); if (!g) return -1;
    r = r || Math.random; const s = strength(gs, i) + (r() - 0.5) * 0.25, rnd = r();
    const raiseTo = f => { const t = Math.round(g.cb + f * (g.pot + g.toCall)); return Math.max(g.minTo, Math.min(g.maxTo, t)); };
    if (g.canRaise && rnd < 0.03) return g.maxTo;   // ออลอินมั่ว ๆ (ทดสอบไซด์พ็อต)
    if (g.canRaise && (s > 0.72 || (s > 0.5 && rnd < 0.25) || rnd < 0.06)) return raiseTo(s > 0.85 ? 1 : 0.5);
    if (g.check) return g.bet;
    const price = g.toCall / Math.max(1, g.mx);
    if (s > 0.45 || price < 0.06 || (s > 0.3 && price < 0.2) || rnd < 0.1) return g.callTo;
    return -1;
  }
  return { key: "pk", min: 2, max: 9, CFG, RK, SU, DECK, rv, opts, init, step, valid, legal, resolve, view, scores, revealMs, hold, bot, eval5, best, pots, award, blinds };
}
if (typeof module === "object" && module.exports) module.exports = makePKCore;
