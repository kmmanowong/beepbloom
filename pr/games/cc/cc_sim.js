// ไพ่สีป่วน · จำลองทั้งเกมด้วยบอทผ่าน PR (pr_room.js) · รัน: node pr/games/cc/cc_sim.js
const PR = require("../../pr_room.js"), makeCCCore = require("./cc_core.js");
const G = makeCCCore();
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let fails = 0, games = 0, totSteps = 0, autos = 0, maxHand = 0, caps = 0, rounds = 0, stacked = 0;
const fail = (msg, ctx) => { fails++; if (fails <= 15) console.log("FAIL:", msg, ctx || ""); };
function check(st, tag) {
  const gs = st.gs, N = gs.N;
  if (gs.r < gs.rounds) {   // ไพ่ครบ 108 ใบ ไม่ซ้ำ: มือ + กองจั่ว + กองทิ้ง + ใบบน
    const all = gs.hands.flat().concat(gs.draw, gs.disc, [gs.top]);
    if (all.length !== 108 || new Set(all).size !== 108) fail("deck broken " + all.length, tag);
    if (!(gs.col >= 0 && gs.col < 4)) fail("bad color", tag);
    if (gs.ph === "drawn" && !gs.hands[gs.cur].includes(gs.drawn)) fail("drawn not in hand", tag);
  }
  for (let i = -1; i < N; i++) {
    const v = JSON.parse(JSON.stringify(G.view(gs, i, st.ev, "move")));
    if (i < 0 && (v.hand || v.drawn != null)) fail("screen has hand", tag);
    if (i >= 0 && gs.r < gs.rounds && JSON.stringify(v.hand) !== JSON.stringify(gs.hands[i])) fail("own hand wrong", tag);
    if (i >= 0 && v.drawn >= 0 && (i !== gs.cur || gs.ph !== "drawn")) fail("drawn leaks", tag);
    const s = JSON.stringify({ ...v, hand: 0 }); if (/"hands"|"draw"|"disc"/.test(s)) fail("view leaks piles", tag);
  }
}
function play(N, seed, o) {
  const st = { o: G.opts(o), seed }, pids = Array.from({ length: N }, (_, k) => "p" + k), R = rng(seed ^ 0xabc);
  let now = 1e6; PR.start(st, G, pids, now); games++;
  for (let n = 0; n < 20000; n++) {
    const ph = PR.phase(st, G, now, 0);
    if (ph.ph === "end") { if (st.gs.r !== st.gs.rounds) fail("ended early", { N, seed }); return; }
    if (ph.ph === "reveal") { now = ph.end; continue; }
    const sp = ph.sp, moves = Array(N), tag = { N, seed, n: st.n };
    for (const i of sp.who) {
      const m = G.bot(st.gs, i, R);
      if (!PR.shape(m)) fail("bot shape", tag); if (!G.valid(st.gs, i, m)) fail("bot invalid " + JSON.stringify(m), tag);
      const x = R(); if (x < 0.06) { autos++; continue; }   // หมดเวลา
      if (x < 0.09) { moves[i] = [99999]; continue; }       // ส่งมั่ว → ระบบเดินแทน
      moves[i] = m;
    }
    for (let i = 0; i < N; i++) if (!sp.who.includes(i) && G.valid(st.gs, i, [-1])) fail("non-turn valid", tag);
    for (const i of sp.who) maxHand = Math.max(maxHand, st.gs.hands[i].length);
    now = ph.end + PR.GRACE + 1; PR.resolve(st, G, moves, now); PR.next(st, st.at); totSteps++;
    if (st.ev.cap) caps++; if (st.ev.end) rounds++; if (st.ev.pend > 2) stacked++;
    check(st, tag);
  }
  fail("game did not end", { N, seed });
}
for (let N = G.min; N <= G.max; N++) for (let s = 0; s < 80; s++) {
  const seed = (Math.imul(s + 1, 2654435761) ^ N * 7919) >>> 0;
  play(N, seed, { rounds: 1 + (s % 3), stack: s % 2 === 0, sip: s % 3 === 0 });
}
play(10, 4242, { rounds: 10, stack: true });
// กติกาเล็ก ๆ
const g = G.init(4, G.opts({}), 7);
if (g.hands.some(h => h.length !== 7) || G.val(g.top) > G.NUM) fail("deal");
const id = (c, v) => G.DECK.findIndex(x => x[0] === c && x[1] === v);
const t = { ...g, top: id(0, 5), col: 0, pend: 0, stack: false };
if (!G.playable(t, id(0, 9)) || !G.playable(t, id(2, 5)) || G.playable(t, id(1, 7)) || !G.playable(t, id(4, G.W4))) fail("match rule");
if (G.valid({ ...t, cur: 0, hands: [[id(4, G.WILD)]] }, 0, [id(4, G.WILD)])) fail("wild needs color");
if (G.playable({ ...t, pend: 2, pk: G.D2 }, id(0, 3))) fail("pending blocks plain card");
console.log(`games ${games} · rounds ${rounds} · steps ${totSteps} · timeouts ${autos} · max hand ${maxHand} · capped ${caps} · stacks ${stacked} · ${fails ? "FAILED " + fails : "OK"}`);
process.exit(fails ? 1 : 0);
