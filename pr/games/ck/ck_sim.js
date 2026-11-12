// ชิงตำแหน่ง · จำลองทั้งเกมด้วยบอทผ่าน PR (pr_room.js) · รัน: node pr/games/ck/ck_sim.js
const path = require("path");
const PR = require(path.join(__dirname, "..", "..", "pr_room.js"));
const makeCKCore = require(path.join(__dirname, "ck_core.js"));
const G = makeCKCore();
let fails = 0, games = 0, steps = 0;
const kinds = {}, logs = {};
const ok = (c, msg) => { if (!c) { fails++; if (fails < 30) console.log("FAIL:", msg); } };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// มุมมอง: ไม่มีการ์ดคว่ำของคนอื่น · ไม่มีกอง · ไพ่โหรเห็นเฉพาะคนใช้
function checkView(st, i, tag) {
  const gs = st.gs, v = G.view(gs, i, st.ev, tag);
  ok(!("deck" in v), "view มีกองไพ่");
  for (let k = 0; k < gs.N; k++) gs.cards[k].forEach((c, j) => {
    const x = v.cards[k][j];
    if (k === i || c.up) ok(x.r === c.r && x.up === c.up, `${tag} view(${i}) การ์ด ${k}/${j} ไม่ตรง`);
    else ok(x.r === -1, `${tag} view(${i}) เห็นการ์ดคว่ำของ ${k}`);
  });
  if (v.exo) ok(gs.cur && gs.cur.st === "ex" && gs.cur.p === i, "exo หลุดไปคนอื่น");
  if (gs.cur && gs.cur.st === "ex" && gs.cur.p === i && i >= 0) ok(v.exo && v.exo.length === gs.exo.length, "คนใช้โหรไม่เห็นไพ่");
  // ev ห้ามมีตำแหน่งของการ์ดที่ยังคว่ำ ยกเว้นการ์ดที่เพิ่งพิสูจน์ (ch ok) และสรุปจบเกม
  const ev = st.ev || {};
  for (const x of ev.log || []) if ("r" in x && x.t !== "ch" && x.t !== "lose" && x.t !== "blk" && x.t !== "pass") ok(false, "log มีตำแหน่ง " + JSON.stringify(x));
}
function play(N, seed, o) {
  const st = { o: G.opts(o), seed }, R = rng(seed ^ 0xabc);
  PR.start(st, G, Array.from({ length: N }, (_, i) => "p" + i), 0);
  let n = 0;
  while (!st.fin) {
    const sp = G.step(st.gs); ok(sp && Array.isArray(sp.who) && sp.who.length > 0, `step ว่าง ${sp && sp.k}`);
    kinds[sp.k] = (kinds[sp.k] || 0) + 1;
    for (let i = -1; i < N; i++) checkView(st, i, "move");
    const moves = Array(N);
    for (const i of sp.who) {
      const m = G.bot(st.gs, i, R); ok(G.valid(st.gs, i, m), `bot ไม่ valid ${sp.k} ${i} ${JSON.stringify(m)}`);
      ok(!G.valid(st.gs, i, "x") && !G.valid(st.gs, i, 99), "valid รับค่าผิด");
      const x = R(); moves[i] = x < 0.08 ? undefined : x < 0.12 ? [9, 9] : m;
    }
    for (let k = 0; k < N; k++) if (!sp.who.includes(k)) ok(!G.valid(st.gs, k, 0) && !G.valid(st.gs, k, [0, -1]) && !G.valid(st.gs, k, 1), `คนนอก who เดินได้ ${sp.k} ${k}`);
    const coins0 = st.gs.coin.slice();
    PR.resolve(st, G, moves, 1000 * (++n)); PR.next(st, st.at);
    steps++;
    for (const x of st.ev.log) logs[x.t] = (logs[x.t] || 0) + 1;
    const gs = st.gs;
    if (!gs.over) {
      ok(gs.coin.every(c => Number.isInteger(c) && c >= 0), "เบี้ยติดลบ " + gs.coin);
      const cnt = gs.deck.length + gs.cards.reduce((s, h) => s + h.length, 0) + (gs.exo ? gs.exo.length - gs.cards[gs.cur.p].filter(c => !c.up).length : 0);
      ok(cnt === 5 * (N >= 7 ? 4 : 3), `จำนวนการ์ดรวมผิด ${cnt}`);
      for (let k = 0; k < N; k++) if (!gs.cards[k].some(c => !c.up)) ok(gs.coin[k] === 0 && gs.out.includes(k), "คนถูกปลดยังมีเบี้ย/ไม่อยู่ใน out");
      ok(gs.cards[gs.turn].some(c => !c.up), "ตาของคนที่ถูกปลด");
    }
    for (let i = -1; i < N; i++) checkView(st, i, "reveal");
    ok(G.revealMs(st.ev, st.gs) > 0, "revealMs");
    if (st.ev.gend) { const ord = st.ev.gend.order; ok(ord.length === N && new Set(ord).size === N, "ลำดับจบเกม " + ord); }
    if (n > 4000) { ok(false, `ไม่จบ N=${N} seed=${seed}`); break; }
    void coins0;
  }
  ok(st.gs.gi === st.o.games, `เล่นไม่ครบเกม ${st.gs.gi}/${st.o.games}`);
  const sc = G.scores(st.gs); ok(sc.length === N && sc.every(Number.isInteger), "scores");
  ok(sc.reduce((a, b) => a + b, 0) === st.o.games * (N * (N - 1) / 2 + G.CFG.win), "แต้มรวม");
  if (!st.o.sip) ok(st.gs.sips.every(x => x === 0), "จิบตอนปิด");
  PR.board(st, G, Array.from({ length: N }, (_, i) => "P" + i));
  games++;
}
for (let N = G.min; N <= G.max; N++) for (let s = 1; s <= 60; s++) play(N, (s * 7919 + N * 104729) >>> 0, { games: 1 + s % 3, sip: s % 2 === 0, dc: s % 4 !== 0 });
ok(G.opts({}).games === 1 && G.opts({ games: 99 }).games === 5 && G.opts({}).dc === true && G.opts({ dc: false }).dc === false, "opts");
console.log("steps:", JSON.stringify(kinds)); console.log("log:", JSON.stringify(logs));
console.log(fails ? `FAILED ${fails}` : "OK", `· ${games} เกม · ${steps} สเต็ป`);
process.exit(fails ? 1 : 0);
