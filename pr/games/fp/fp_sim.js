// ประทัดป่วน · จำลองทั้งเกมด้วยบอทผ่าน PR (pr_room.js) · รัน: node pr/games/fp/fp_sim.js
const PR = require("../../pr_room.js"), makeFPCore = require("./fp_core.js");
const G = makeFPCore();
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let fails = 0, games = 0, totSteps = 0, autos = 0, rounds = 0, booms = 0, saves = 0, nopes = 0, chains = 0, steals = 0, maxSteps = 0;
const fail = (msg, ctx) => { fails++; if (fails <= 15) console.log("FAIL:", msg, ctx || ""); };
const inGameN = N => G.DECK.map((_, id) => id).filter(id => G.inGame(id, N));
function check(st, tag) {
  const gs = st.gs, N = gs.N;
  if (gs.r < gs.rounds) {   // การ์ดครบ ไม่ซ้ำ: มือ + กองจั่ว + กองทิ้ง + ประทัดที่ระเบิดแล้ว + ประทัดที่รอวางคืน
    const all = gs.hands.flat().concat(gs.draw, gs.disc, gs.gone, gs.hb >= 0 ? [gs.hb] : []), want = inGameN(N);
    if (all.length !== want.length || new Set(all).size !== want.length || !all.every(id => G.inGame(id, N))) fail("deck broken " + all.length + "/" + want.length, tag);
    const alive = gs.alive.filter(Boolean).length, bombs = gs.draw.filter(id => G.ty(id) === G.BOMB).length + (gs.hb >= 0 ? 1 : 0);
    if (bombs !== alive - 1) fail("bombs " + bombs + " alive " + alive, tag);
    if (!gs.alive[gs.cur]) fail("dead player's turn", tag);
    gs.alive.forEach((a, i) => { if (!a && gs.hands[i].length) fail("dead has cards", tag); });
    if (gs.ph === "hide" && gs.hb < 0) fail("hide without bomb", tag);
  }
  for (let i = -1; i < N; i++) {
    const v = JSON.parse(JSON.stringify(G.view(gs, i, st.ev, "move")));
    if (i < 0 && (v.hand || v.peek || v.pv)) fail("screen has secrets", tag);
    if (i >= 0 && gs.r < gs.rounds && JSON.stringify(v.hand) !== JSON.stringify(gs.hands[i])) fail("own hand wrong", tag);
    if (i >= 0 && v.peek && !(gs.peek && gs.peek.p === i)) fail("peek leaks", tag);
    const s = JSON.stringify({ ...v, hand: 0, peek: 0, pv: 0 }); if (/"hands"|"draw"|"gone"|"hb"|"pv"\s*:\s*\{|"seed"/.test(s)) fail("view leaks piles", tag);
    if (/"(got|lost|pos|id|hand)"/.test(JSON.stringify(st.ev)) || (st.ev.drew != null && st.ev.drew !== true)) fail("ev leaks private", tag);
  }
}
function play(N, seed, o) {
  const st = { o: G.opts(o), seed }, pids = Array.from({ length: N }, (_, k) => "p" + k), R = rng(seed ^ 0xabc);
  let now = 1e6, steps = 0; PR.start(st, G, pids, now); games++;
  for (let n = 0; n < 50000; n++) {
    const ph = PR.phase(st, G, now, 0);
    if (ph.ph === "end") { if (st.gs.r !== st.gs.rounds) fail("ended early", { N, seed }); maxSteps = Math.max(maxSteps, steps); return; }
    if (ph.ph === "reveal") { now = ph.end; continue; }
    const sp = ph.sp, moves = Array(N), tag = { N, seed, n: st.n, k: sp.k };
    if (!sp.who.length) fail("nobody to move", tag);
    for (const i of sp.who) {
      const m = G.bot(st.gs, i, R);
      if (!PR.shape(m)) fail("bot shape", tag); if (!G.valid(st.gs, i, m)) fail("bot invalid " + JSON.stringify(m), tag);
      const x = R(); if (x < 0.05) { autos++; continue; }   // หมดเวลา
      if (x < 0.08) { moves[i] = [99999]; continue; }       // ส่งมั่ว → ระบบเดินแทน
      moves[i] = m;
    }
    for (let i = 0; i < N; i++) if (!sp.who.includes(i) && (G.valid(st.gs, i, [-1]) || G.valid(st.gs, i, [0]))) fail("non-turn valid", tag);
    now = ph.end + PR.GRACE + 1; PR.resolve(st, G, moves, now); PR.next(st, st.at); totSteps++; steps++;
    const ev = st.ev; if (ev.end) rounds++; if (ev.boom && ev.boom.out) booms++; if (ev.boom && ev.boom.saved) saves++; if (ev.nope) { nopes++; if (ev.nope.chain > 1) chains++; } if (ev.did === G.F0 && !ev.none) steals++;
    check(st, tag);
  }
  fail("game did not end", { N, seed });
}
for (let N = G.min; N <= G.max; N++) for (let s = 0; s < 80; s++) {
  const seed = (Math.imul(s + 1, 2654435761) ^ N * 7919) >>> 0;
  play(N, seed, { rounds: 1 + (s % 3), sip: s % 3 === 0 });
}
play(10, 4242, { rounds: 5, sip: true });
// กติกาเล็ก ๆ
const g = G.init(4, G.opts({}), 7);
if (g.hands.some(h => h.length !== 8 || h.filter(id => G.ty(id) === G.DEF).length !== 1)) fail("deal");
if (g.draw.filter(id => G.ty(id) === G.BOMB).length !== 3) fail("bombs in deck");
if (g.hands.flat().some(id => G.ty(id) === G.BOMB)) fail("bomb in hand");
const food = g.hands[0].find(G.food);
if (food != null && G.valid(g, 0, [food])) fail("single food playable");
const nope = g.hands[0].find(id => G.ty(id) === G.NOPE);
if (nope != null && G.valid(g, 0, [nope])) fail("nope on own turn");
// ไม่! สองชั้น = การ์ดทำงาน · ชั้นเดียว = ยกเลิก
{
  const t = JSON.parse(JSON.stringify(g)), sk = G.DECK.findIndex((x, id) => x[0] === G.SKIP && G.inGame(id, 4)), n1 = G.DECK.findIndex((x, id) => x[0] === G.NOPE && G.inGame(id, 4)), n2 = G.DECK.findIndex((x, id) => x[0] === G.NOPE && G.inGame(id, 4) && id !== n1);
  t.hands = t.hands.map(h => h.filter(id => ![sk, n1, n2].includes(id))); t.hands[0].push(sk); t.hands[1].push(n1); t.hands[0].push(n2); t.cur = 0;
  let r = G.resolve(t, [[sk]], 1).gs; if (r.ph !== "no") fail("skip opens window");
  r = G.resolve(r, [undefined, [n1]], 2).gs; if (r.pend.chain !== 1 || G.step(r).who.includes(1)) fail("nope chain");
  const r1 = G.resolve(r, [], 3).gs; if (r1.cur !== 0 || r1.ph !== "turn") fail("noped skip should be cancelled");
  r = G.resolve(r, [[n2]], 4).gs; r = G.resolve(r, [], 5).gs; if (r.cur !== 1) fail("double nope: skip works");
}
console.log(`games ${games} · rounds ${rounds} · steps ${totSteps} (max ${maxSteps}/game) · timeouts ${autos} · booms ${booms} · saves ${saves} · nopes ${nopes} (chains ${chains}) · steals ${steals} · ${fails ? "FAILED " + fails : "OK"}`);
process.exit(fails ? 1 : 0);
