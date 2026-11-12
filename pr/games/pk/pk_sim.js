// โป๊กเกอร์ · จำลองทั้งเกมด้วยบอทผ่าน PR (pr_room.js) + ทดสอบตัวประเมินมือ/ไซด์พ็อต · รัน: node pr/games/pk/pk_sim.js
const PR = require("../../pr_room.js"), makePKCore = require("./pk_core.js");
const G = makePKCore();
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const CARD = /^(10|[2-9JQKA])[CDHS]$/;
function cardsIn(x, out = []) { if (typeof x === "string") { if (CARD.test(x)) out.push(x); } else if (Array.isArray(x)) x.forEach(y => cardsIn(y, out)); else if (x && typeof x === "object") Object.values(x).forEach(y => cardsIn(y, out)); return out; }
let fails = 0, games = 0, steps = 0, hands = 0, sds = 0, sidePots = 0, splits = 0, autos = 0, runs = 0, unit = 0;
const fail = (msg, ctx) => { fails++; if (fails <= 20) console.log("FAIL:", msg, ctx ? JSON.stringify(ctx) : ""); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sum = a => a.reduce((s, x) => s + x, 0);

// ===== ตัวประเมินอิสระ (อีกวิธี) ไว้เทียบกับ G.best: 7 ใบ → ทูเพิล [cat, ...ตัวตัดสิน]
const RV = c => "23456789TJQKA".indexOf(c.slice(0, -1) === "10" ? "T" : c.slice(0, -1)) + 2;
function ind7(cs) {
  const bySuit = {}, cnt = Array(15).fill(0); cs.forEach(c => { (bySuit[c.slice(-1)] = bySuit[c.slice(-1)] || []).push(RV(c)); cnt[RV(c)]++; });
  const stHi = rs => { const s = new Set(rs); if (s.has(14)) s.add(1); for (let h = 14; h >= 5; h--) { let ok = true; for (let k = 0; k < 5; k++) if (!s.has(h - k)) { ok = false; break; } if (ok) return h; } return 0; };
  const fs = Object.values(bySuit).find(a => a.length >= 5);
  if (fs) { const h = stHi(fs); if (h) return [8, h]; }
  const ranks = []; for (let r = 14; r >= 2; r--) ranks.push(r);
  const q = ranks.filter(r => cnt[r] === 4), t = ranks.filter(r => cnt[r] === 3), p = ranks.filter(r => cnt[r] === 2);
  const kick = (ex, n) => ranks.filter(r => cnt[r] > 0 && !ex.includes(r)).slice(0, n);
  if (q.length) return [7, q[0], ...kick([q[0]], 1)];
  if (t.length && (t.length > 1 || p.length)) return [6, t[0], t.length > 1 ? Math.max(t[1], p[0] || 0) : p[0]];
  if (fs) return [5, ...fs.sort((a, b) => b - a).slice(0, 5)];
  const h = stHi(cs.map(RV)); if (h) return [4, h];
  if (t.length) return [3, t[0], ...kick([t[0]], 2)];
  if (p.length >= 2) return [2, p[0], p[1], ...kick([p[0], p[1]], 1)];
  if (p.length) return [1, p[0], ...kick([p[0]], 3)];
  return [0, ...kick([], 5)];
}
const cmpT = (a, b) => { for (let k = 0; k < Math.max(a.length, b.length); k++) { const d = (a[k] || 0) - (b[k] || 0); if (d) return Math.sign(d); } return 0; };
const H = s => s.split(" ");

// ===== ทดสอบตัวประเมินมือด้วยมือที่รู้คำตอบ
function unitEval() {
  const cat = s => G.best(H(s)).cat, sc = s => G.best(H(s)).s;
  const want = [["AS KS QS JS 10S 2D 3C", 9], ["9H 8H 7H 6H 5H AD AC", 8], ["AH 2H 3H 4H 5H KD KC", 8], ["7C 7D 7H 7S 2D 3C 9H", 7], ["KC KD KH 2S 2D 9C 4H", 6], ["KC KD KH 2S 2D 2C 4H", 6],
    ["2H 9H JH 4H 6H KD KC", 5], ["AD 2C 3H 4S 5D 9C KH", 4], ["10D JC QH KS AD 2C 2H", 4], ["8C 8D 8H 2S 4D 9C KH", 3], ["8C 8D 4H 4S KD 9C 2H", 2], ["8C 8D 4H 3S KD 9C 2H", 1], ["AC 3D 5H 7S 9D JC KH", 0]];
  for (const [h, c] of want) { unit++; if (cat(h) !== c) fail(`cat ${h} = ${cat(h)} want ${c}`); }
  const gt = [["AS AD KC 7H 5S 3D 2C", "AS AD QC JH 9S 3D 2C"], ["6H 5D 4C 3S 2H KD 9C", "AH 2D 3C 4S 5H KD 9C"], ["KC KD KH 2S 2D 9C 4H", "QC QD QH AS AD 9C 4H"], ["2H 9H JH 4H 7H KD KC", "2H 9H JH 4H 6H KD KC"],
    ["8C 8D 4H 4S KD 9C 2H", "8C 8D 4H 4S QD JC 2H"], ["AH AD AC 3S 3D 2C 2H", "KH KD KC QS QD 2C 2H"], ["7C 7D 7H 7S AD 3C 9H", "7C 7D 7H 7S KD QC JH"]];
  for (const [a, b] of gt) { unit++; if (!(sc(a) > sc(b))) fail(`${a} should beat ${b}`); }
  // เสมอ: บอร์ดเล่นเอง / ชุดเดียวกันต่างดอก
  for (const [a, b] of [["2C 3D AS KS QS JS 10S", "4C 5D AS KS QS JS 10S"], ["AH KD 9C 7S 4D 3C 2H", "AS KC 9D 7H 4C 3S 2D"], ["QH QD 9C 9S 4D 3C 2H", "QS QC 9H 9D 4C 3S 2D"]]) { unit++; if (sc(a) !== sc(b)) fail(`${a} should tie ${b}`); }
  // เลือก 5 ใบที่ดีที่สุด
  unit++; if (!eq(G.best(H("2C 3D AS KS QS JS 10S")).best, ["AS", "KS", "QS", "JS", "10S"])) fail("best5 royal");
  unit++; if (!eq(G.best(H("KC KD KH 2S 2D 2C 4H")).best.filter(c => c[0] === "K").length, 3)) fail("best5 FH of two trips");
  // สุ่มเทียบกับตัวประเมินอิสระ
  const R = rng(4242);
  for (let k = 0; k < 20000; k++) {
    const d = G.DECK.slice(); for (let j = d.length - 1; j > 0; j--) { const x = Math.floor(R() * (j + 1)); [d[j], d[x]] = [d[x], d[j]]; }
    const a = d.slice(0, 7), b = d.slice(2, 9), s1 = Math.sign(G.best(a).s - G.best(b).s), s2 = cmpT(ind7(a), ind7(b)); unit++;
    if (s1 !== s2) { fail(`eval mismatch ${a} vs ${b}: ${s1} ${s2}`); break; }
    if (G.best(a).cat % 9 !== ind7(a)[0] % 9 && !(G.best(a).cat === 9 && ind7(a)[0] === 8)) { fail(`cat mismatch ${a}`); break; }
  }
}
// ===== ทดสอบไซด์พ็อต / แบ่งกอง
function unitPots() {
  const F = (n, f = []) => Array.from({ length: n }, (_, i) => f.includes(i));
  let ps = G.pots([100, 300, 300], F(3)); unit++;
  if (!eq(ps, [{ amt: 300, elig: [0, 1, 2] }, { amt: 400, elig: [1, 2] }])) fail("pots basic " + JSON.stringify(ps));
  let a = G.award(ps, [9, 5, 7], [1, 2, 0]); unit++; if (!eq(a.won, [300, 0, 400])) fail("award short stack wins main " + a.won);
  a = G.award(ps, [1, 5, 5], [1, 2, 0]); unit++; if (!eq(a.won, [0, 350, 350])) fail("award split both " + a.won);
  // คนหมอบลงชิปในกองหลัก + ไซด์พ็อตสองชั้น
  ps = G.pots([50, 200, 500, 500, 30], F(5, [0])); unit++;
  if (!eq(ps, [{ amt: 30 * 5, elig: [1, 2, 3, 4] }, { amt: 20 + 170 * 3, elig: [1, 2, 3] }, { amt: 600, elig: [2, 3] }])) fail("pots folded " + JSON.stringify(ps));
  unit++; if (sum(ps.map(p => p.amt)) !== 1280) fail("pots sum");
  a = G.award(ps, [-1, 3, 2, 1, 9], [0, 1, 2, 3, 4]); unit++; if (!eq(a.won, [0, 530, 600, 0, 150])) fail("award layered " + a.won);
  // ชิปเศษ: ให้คนแรกทางซ้ายปุ่ม
  ps = G.pots([15, 15, 15], F(3, [2])); a = G.award(ps, [4, 4, -1], [2, 1, 0]); unit++; if (!eq(a.won, [22, 23, 0])) fail("odd chip " + a.won);
  a = G.award([{ amt: 101, elig: [0, 1, 2] }], [7, 7, 7], [1, 2, 0]); unit++; if (!eq(a.won, [33, 34, 34])) fail("odd chips 3-way " + a.won);
}
// ===== สถานการณ์บังคับ: เรสขั้นต่ำ / ออลอินไม่ครบเรส / ตัวต่อตัว
function act(gs, m) { if (!G.valid(gs, gs.cur, m)) fail(`scripted move ${m} invalid for ${gs.cur}`, G.legal(gs, gs.cur)); return G.resolve(gs, Object.assign(Array(gs.N), { [gs.cur]: m }), 1).gs; }
function unitRules() {
  let gs = G.init(4, G.opts({ blinds: 20 }), 99); const b = gs.btn;
  unit++; if (gs.sbI !== (b + 1) % 4 || gs.bbI !== (b + 2) % 4 || gs.cur !== (b + 3) % 4) fail("blind seats 4p");
  unit++; if (gs.bet[gs.sbI] !== 10 || gs.bet[gs.bbI] !== 20) fail("blind amounts");
  unit++; if (G.valid(gs, gs.cur, 30) || !G.valid(gs, gs.cur, 40) || !G.valid(gs, gs.cur, 20) || G.valid(gs, gs.cur, 0)) fail("preflop min raise / check");
  gs = act(gs, 60);   // เรส 40 → ขั้นต่ำถัดไป 100
  unit++; if (G.valid(gs, gs.cur, 99) || !G.valid(gs, gs.cur, 100)) fail("re-raise min 100");
  gs = act(gs, 60); gs = act(gs, 60);   // คอล คอล → BB
  unit++; if (gs.cur !== gs.bbI || !G.valid(gs, gs.cur, 100)) fail("BB option to raise");
  gs = act(gs, 60); unit++; if (gs.street !== 1 || gs.board.length !== 3 || gs.cur !== gs.sbI) fail("flop + first to act after button", { st: gs.street, cur: gs.cur });
  unit++; if (!G.valid(gs, gs.cur, 0) || G.valid(gs, gs.cur, 19) || !G.valid(gs, gs.cur, 20)) fail("postflop min bet = BB");
  // ออลอินไม่ครบเรส ไม่เปิดสิทธิ์เรสให้คนที่พูดแล้ว
  gs = G.init(3, G.opts({ blinds: 20 }), 7); const o = gs.cur;   // ปุ่มพูดก่อน (3 คน)
  const s = gs.sbI; gs.chips[s] = 100 - gs.bet[s];   // SB มีรวม 100
  gs = act(gs, 80);   // ปุ่มเรสเป็น 80 (เรส 60)
  gs = act(gs, 100);  // SB ออลอิน 100 (เพิ่มแค่ 20 < 60)
  gs = act(gs, 100);  // BB คอล
  unit++; if (gs.cur !== o) fail("action back to opener");
  unit++; if (G.legal(gs, o).canRaise || !G.valid(gs, o, 100) || G.valid(gs, o, 160)) fail("short all-in must not reopen", G.legal(gs, o));
  // ตัวต่อตัว: ปุ่ม = SB พูดก่อนพรีฟล็อป · หลังฟล็อป BB พูดก่อน
  gs = G.init(2, G.opts({}), 5);
  unit++; if (gs.sbI !== gs.btn || gs.cur !== gs.btn) fail("heads-up blinds");
  gs = act(gs, 20); gs = act(gs, 20);
  unit++; if (gs.street !== 1 || gs.cur !== gs.bbI) fail("heads-up postflop BB first");
  // ออลอินจากบลายด์: สเต็ปว่าง แล้วรันเอาต์
  gs = G.init(2, G.opts({}), 11); gs.chips = gs.chips.map(() => 0); gs.cur = -1; gs.ph = "run";
  const r = G.resolve(gs, [], 3); unit++; if (!r.ev.end || r.ev.end.board.length !== 5 || !r.ev.end.sd) fail("run-out from blinds");
}

// ===== จ่ายกองแบบอิสระ (เลเยอร์ทีละชั้น) ไว้เทียบกับ ev.end.won
function indPay(con, live, tup, btn) {
  const N = con.length, c = con.slice(), won = Array(N).fill(0), ord = [...Array(N).keys()].map(k => (btn + 1 + k) % N);
  let lastW = null;
  while (sum(c) > 0) {
    const el = live.filter(i => c[i] > 0);
    if (!el.length) { const rest = sum(c); c.fill(0); let odd = rest % lastW.length; lastW.forEach(i => won[i] += Math.floor(rest / lastW.length)); for (const i of ord) if (lastW.includes(i) && odd > 0) { won[i]++; odd--; } break; }
    const lv = Math.min(...el.map(i => c[i])); let pot = 0; for (let i = 0; i < N; i++) { const x = Math.min(c[i], lv); pot += x; c[i] -= x; }
    let w = []; for (const i of el) { if (!w.length || cmpT(tup[i], tup[w[0]]) > 0) w = [i]; else if (cmpT(tup[i], tup[w[0]]) === 0) w.push(i); }
    const each = Math.floor(pot / w.length); let odd = pot - each * w.length; w.forEach(i => won[i] += each); for (const i of ord) if (w.includes(i) && odd > 0) { won[i]++; odd--; }
    lastW = w;
  }
  return won;
}
function checkViews(st, tag) {
  const gs = st.gs, N = gs.N, ev = st.ev || {};
  const evOk = new Set(ev.end ? ev.end.board.concat(...(ev.end.sd || []).map(x => x.hole)) : []);
  for (let i = -1; i < N; i++) {
    const v = JSON.parse(JSON.stringify(G.view(gs, i, st.ev, "move"))), vev = v.ev; delete v.ev;
    if (i < 0 && v.hole) fail("screen has hole cards", tag);
    if (i >= 0 && gs.ph === "bet" && gs.hole[i] && !eq(v.hole, gs.hole[i])) fail("own hole wrong", tag);
    const cs = cardsIn(v);
    for (let j = 0; j < N; j++) { if (j === i || !gs.hole || !gs.hole[j] || gs.ph === "done") continue; const leak = cs.filter(c => gs.hole[j].includes(c)); if (leak.length) { fail(`view(${i}) leaks hole of ${j}: ${leak}`, tag); break; } }
    const bad = cardsIn(vev).filter(c => !evOk.has(c)); if (bad.length) fail(`view(${i}).ev has non-showdown cards ${bad}`, tag);
  }
}
function play(N, seed, o) {
  const st = { o: G.opts(o), seed }, pids = Array.from({ length: N }, (_, k) => "p" + k), R = rng(seed ^ 0xabc), TOT = N * st.o.stack;
  let now = 1e6; PR.start(st, G, pids, now); games++; let hs = -1;
  for (let n = 0; n < 20000; n++) {
    const gs = st.gs;
    if (sum(gs.chips) + (gs.ph === "done" ? 0 : sum(gs.con)) !== TOT) { fail("chip total not conserved", { N, seed, n }); return; }
    if (gs.chips.some(c => c < 0 || !Number.isInteger(c))) fail("bad chips", { N, seed, n });
    if (gs.ph !== "done" && gs.h !== hs) {   // มือใหม่: ตรวจตำแหน่งบลายด์
      hs = gs.h; hands++;
      const alive = gs.inH.filter(Boolean).length, tag = { N, seed, h: gs.h };
      if (alive === 2 && gs.sbI !== gs.btn) fail("heads-up: button must post SB", tag);
      if (alive === 2 && gs.ph === "bet" && gs.cur !== gs.btn && gs.chips[gs.btn] > 0) fail("heads-up: button acts first preflop", tag);
      if (!gs.inH[gs.btn] || !gs.inH[gs.sbI] || !gs.inH[gs.bbI]) fail("busted player in blinds", tag);
      if (gs.inH.some((x, i) => x !== !!gs.hole[i])) fail("dealt to busted", tag);
      const all = gs.hole.filter(Boolean).flat().concat(gs.board, gs.deck); if (new Set(all).size !== all.length || all.length < 52 - 8) fail("dup cards", tag);
    }
    const ph = PR.phase(st, G, now, 0);
    if (ph.ph === "end") {
      const alive = gs.chips.filter(c => c > 0).length;
      if (gs.ph !== "done" || !(gs.h === gs.hands || alive === 1)) fail("ended wrongly", { N, seed, h: gs.h, alive });
      if (sum(G.scores(gs)) !== TOT) fail("final scores sum", { N, seed });
      return;
    }
    if (ph.ph === "reveal") { now = ph.end; continue; }
    const sp = ph.sp, moves = Array(N), tag = { N, seed, n: st.n, h: gs.h };
    if (sp.who.length > 1) fail("more than one actor", tag);
    for (let i = 0; i < N; i++) if (!sp.who.includes(i) && (G.valid(gs, i, -1) || G.valid(gs, i, gs.bet ? gs.bet[i] : 0))) { fail("non-turn valid", tag); break; }
    for (const i of sp.who) {
      const m = G.bot(gs, i, R);
      if (!PR.shape(m)) fail("bot shape", tag); if (!G.valid(gs, i, m)) fail("bot invalid " + m, { tag, lg: G.legal(gs, i) });
      const g = G.legal(gs, i);
      if (g.canRaise && g.minTo - 1 > g.cb && g.minTo < g.mx && G.valid(gs, i, g.minTo - 1)) fail("below min raise accepted", tag);
      if (G.valid(gs, i, g.mx + 1)) fail("over stack accepted", tag);
      const x = R(); if (x < 0.06) { autos++; continue; }                         // หมดเวลา
      if (x < 0.1) { moves[i] = Math.floor(R() * 3000) - 5; continue; }            // ส่งมั่ว
      moves[i] = m;
    }
    if (!sp.who.length) runs++;
    const pre = JSON.parse(JSON.stringify(gs));
    now = ph.end + PR.GRACE + 1; PR.resolve(st, G, moves, now); PR.next(st, st.at);   /* จำลองคนคุมกดเล่นตาต่อไป */ steps++;
    const ev = st.ev;
    if (ev.end) {
      const e = ev.end, tg = { N, seed, h: e.h };
      if (sum(e.pots.map(p => p.amt)) !== sum(e.con)) fail("pots do not sum to contributions", tg);
      if (e.pots.length > 1) sidePots++;
      if (e.pots.some(p => p.win.length > 1)) splits++;
      for (const p of e.pots) if (!p.win.every(w => p.elig.includes(w))) fail("winner not eligible", tg);
      const live = [...Array(N).keys()].filter(i => pre.inH[i] && !pre.fold[i] && !(ev.p === i && ev.a === "f"));
      if (e.sd) {
        sds++;
        if (e.board.length !== 5) fail("showdown without full board", tg);
        if (!eq(e.sd.map(x => x.i), live)) fail("showdown players != live players (folded revealed?)", { tg, sd: e.sd.map(x => x.i), live });
        for (const x of e.sd) if (!eq(x.hole, pre.hole[x.i])) fail("showdown hole mismatch", tg);
        const tup = Array(N).fill(null); live.forEach(i => tup[i] = ind7(pre.hole[i].concat(e.board)));
        const w = indPay(e.con, live, tup, e.btn);
        if (!eq(w, e.won)) fail("payout mismatch vs independent", { tg, w, won: e.won, con: e.con });
      } else {
        if (live.length !== 1 || e.win !== live[0]) fail("uncontested winner wrong", tg);
        if (e.won[live[0]] !== sum(e.con)) fail("uncontested pot", tg);
      }
      if (st.o.sip) { for (const b of e.bust) if (e.sip[b] !== 2) fail("bust sip", tg); if (e.sd) for (const x of e.sd) if (!e.bust.includes(x.i) && e.sip[x.i] !== (e.won[x.i] ? 0 : 1)) fail("showdown sip", tg); }
    }
    checkViews(st, tag);
  }
  fail("game did not end", { N, seed });
}
unitEval(); unitPots(); unitRules();
for (let N = G.min; N <= G.max; N++) for (let s = 0; s < 80; s++) {
  const seed = (Math.imul(s + 1, 2654435761) ^ N * 7919) >>> 0;
  play(N, seed, { stack: G.CFG.stack[s % 3], blinds: G.CFG.bb[(s >> 1) % 3], hands: G.CFG.hands[s % 4], up: G.CFG.up[(s >> 2) % 3], sip: s % 2 === 0 });
}
play(9, 777, { hands: 30, up: 3, stack: 500, blinds: 50 }); play(2, 31337, { hands: 30 });
console.log(`unit ${unit} · games ${games} · hands ${hands} · steps ${steps} · showdowns ${sds} · side-pot hands ${sidePots} · splits ${splits} · run-outs-from-blinds ${runs} · timeouts ${autos} · ${fails ? "FAILED " + fails : "OK"}`);
process.exit(fails ? 1 : 0);
