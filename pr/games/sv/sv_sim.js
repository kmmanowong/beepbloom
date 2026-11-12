// สลาฟ · จำลองทั้งเกมด้วยบอทผ่าน PR (pr_room.js) · รัน: node pr/games/sv/sv_sim.js
const PR = require("../../pr_room.js"), makeSVCore = require("./sv_core.js");
const G = makeSVCore();
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const CARD = /^(10|[2-9JQKA])[CDHS]$/;
function cardsIn(x, out = []) { if (typeof x === "string") { if (CARD.test(x)) out.push(x); } else if (Array.isArray(x)) x.forEach(y => cardsIn(y, out)); else if (x && typeof x === "object") Object.values(x).forEach(y => cardsIn(y, out)); return out; }
let fails = 0, games = 0, totSteps = 0, autos = 0, maxHand = 0;
const fail = (msg, ctx) => { fails++; if (fails <= 15) console.log("FAIL:", msg, ctx || ""); };
function check(st, tag) {
  const gs = st.gs, N = gs.N;
  if (st.ev && st.ev.end) { const o = st.ev.end.out; if (o.length !== N || new Set(o).size !== N) fail("bad finish order " + o, tag); if (st.ev.end.tt[o[0]] !== "k" || st.ev.end.tt[o[N - 1]] !== "s") fail("titles", tag); }
  if (gs.r < gs.rounds) {   // ไพ่ครบสำรับ: ในมือ + ที่ลงไปแล้ว ไม่ซ้ำ
    const all = gs.hands.flat(); if (new Set(all).size !== all.length) fail("dup card in hands", tag);
    if (all.some(c => c < 0 || c > 51)) fail("bad card id", tag);
  }
  const hand = j => new Set((gs.hands[j] || []).map(G.code));
  for (let i = -1; i < N; i++) {
    const v = JSON.parse(JSON.stringify(G.view(gs, i, st.ev, "move")));
    if (v.ev && v.ev.end) delete v.ev.c;   // ใบสุดท้ายของรอบที่แล้ว (สำรับใหม่แจกแล้ว รหัสซ้ำได้ ไม่ใช่การรั่ว)
    const cs = cardsIn(v);
    if (i < 0 && v.hand) fail("screen has hand", tag);
    if (i >= 0 && gs.r < gs.rounds && JSON.stringify(v.hand) !== JSON.stringify(gs.hands[i].map(G.code))) fail("own hand wrong", tag);
    for (let j = 0; j < N; j++) { if (j === i) continue; const H = hand(j); const leak = cs.filter(c => H.has(c)); if (leak.length) { fail(`view(${i}) leaks hand of ${j}: ${leak}`, tag); break; } }
  }
}
function play(N, seed, o) {
  const st = { o: G.opts(o), seed }, pids = Array.from({ length: N }, (_, k) => "p" + k), R = rng(seed ^ 0xabc);
  let now = 1e6; PR.start(st, G, pids, now); games++;
  for (let n = 0; n < 6000; n++) {
    const ph = PR.phase(st, G, now, 0);
    if (ph.ph === "end") { if (st.gs.r !== st.gs.rounds) fail("ended early", { N, seed }); return; }
    if (ph.ph === "reveal") { now = ph.end; continue; }
    const sp = ph.sp, moves = Array(N), tag = { N, seed, n: st.n };
    for (const i of sp.who) {
      const m = G.bot(st.gs, i, R);
      if (!PR.shape(m)) fail("bot shape", tag); if (!G.valid(st.gs, i, m)) fail("bot invalid " + JSON.stringify(m), tag);
      const x = R(); if (x < 0.08) { autos++; continue; }   // หมดเวลา
      if (x < 0.12) { moves[i] = [99]; continue; }          // ส่งมั่ว → ระบบเดินแทน
      moves[i] = m;
    }
    // ผู้เล่นที่ไม่ได้อยู่ใน who ต้องเดินไม่ได้
    for (let i = 0; i < N; i++) if (!sp.who.includes(i) && st.gs.ph === "play" && G.valid(st.gs, i, [])) fail("non-turn valid", tag);
    if (st.gs.ph === "play" && st.gs.top === null && G.valid(st.gs, st.gs.cur, [])) fail("pass on lead allowed", tag);
    for (const i of sp.who) maxHand = Math.max(maxHand, st.gs.hands[i].length);
    now = ph.end + PR.GRACE + 1; PR.resolve(st, G, moves, now); PR.next(st, st.at);   /* จำลองคนคุมกดเล่นตาต่อไป */ totSteps++;
    check(st, tag);
  }
  fail("game did not end", { N, seed });
}
for (let N = G.min; N <= G.max; N++) for (let s = 0; s < 120; s++) {
  const seed = (Math.imul(s + 1, 2654435761) ^ N * 7919) >>> 0;
  play(N, seed, { rounds: 1 + (s % 4), sip: s % 2 === 0 });
}
play(5, 12345, { rounds: 10 });   // รอบสูงสุด
// ตรวจกติกาเล็ก ๆ
const g = G.init(4, G.opts({}), 7);
if (!g.hands[g.cur].includes(0)) fail("first lead not 3C holder");
if (G.beats([G.id("3S")], [G.id("3H")]) !== true || G.beats([G.id("2C")], [G.id("AS")]) !== true || G.beats([G.id("KS")], [G.id("AC")]) !== false) fail("rank/suit order");
if (G.beats([G.id("5C"), G.id("5D")], [G.id("4S")])) fail("count mismatch beats");
console.log(`games ${games} · steps ${totSteps} · timeouts ${autos} · max hand ${maxHand} · ${fails ? "FAILED " + fails : "OK"}`);
process.exit(fails ? 1 : 0);
