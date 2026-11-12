// ป๊อกเด้ง · จำลองทั้งเกมด้วยบอทผ่าน PR (pr_room.js) · รัน: node pr/games/pd/pd_sim.js
const path = require("path");
const PR = require(path.join(__dirname, "..", "..", "pr_room.js"));
const makePDCore = require(path.join(__dirname, "pd_core.js"));
const G = makePDCore();
let fails = 0, games = 0, steps = 0;
const ok = (c, msg) => { if (!c) { fails++; if (fails < 30) console.log("FAIL:", msg); } };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- ตรวจการประเมินมือ ----
const E = h => G.ev3(h);
const T = (h, t, p, x) => { const e = E(h); ok(e.t === t && e.p === p && e.x === x, `ev3 ${h} → ${JSON.stringify(e)} (คาด ${t} ${p} ×${x})`); };
T(["9S", "KH"], "pok", 9, 1); T(["4S", "4H"], "pok", 8, 2); T(["3S", "5S"], "pok", 8, 2); T(["AS", "AH"], "pt", 2, 2); T(["10S", "KH"], "pt", 0, 1);
T(["7S", "7H", "7D"], "tong", 1, 5); T(["3S", "4S", "5S"], "sf", 2, 5); T(["3S", "4H", "5S"], "st", 2, 3); T(["QS", "KH", "AD"], "st", 1, 3); T(["AS", "2H", "3D"], "st", 6, 3);
T(["KS", "AH", "2D"], "pt", 3, 1); T(["JS", "QH", "KD"], "st", 0, 3); T(["QS", "KH", "QD"], "sian", 0, 3); T(["JS", "JH", "QD"], "sian", 0, 3); T(["2S", "6S", "9S"], "pt", 7, 3); T(["2S", "6H", "9S"], "pt", 7, 1);
ok(G.cmp(E(["9S", "KH"]), E(["JS", "JH", "KD"])) > 0, "pok > sian"); ok(G.cmp(E(["JS", "JH", "KD"]), E(["2S", "2H", "5D"])) > 0, "sian > 9 แต้ม");
ok(G.cmp(E(["7S", "7H", "7D"]), E(["3S", "4S", "5S"])) > 0, "tong > sf"); ok(G.cmp(E(["9S", "KH"]), E(["9D", "QC"])) === 0, "pok 9 เสมอ pok 9");

// ---- ตรวจมุมมอง: ไม่มีไพ่ที่ยังคว่ำของคนอื่น ----
function checkView(st, i, tag) {
  const gs = st.gs, v = G.view(gs, i, st.ev, tag), { ev, ...rest } = v, s = JSON.stringify(rest);
  if (gs.ph === "pick") { ok(!v.hand && !/"[0-9AJQK]{1,2}[SHDC]"/.test(s), "ช่วงเลือกเจ้ามือยังไม่มีไพ่"); return; }
  if (gs.r < gs.rounds) {
    for (let k = 0; k < gs.N; k++) { if (k === i || gs.open[k]) continue; for (const c of gs.hands[k]) ok(!s.includes(`"${c}"`), `${tag} view(${i}) เห็นไพ่ ${c} ของ ${k}`); }
    if (i >= 0) ok(JSON.stringify(v.hand) === JSON.stringify(gs.hands[i]), `view(${i}) มือไม่ตรง`); else ok(!v.hand, "จอใหญ่มีมือ");
  }
  if (ev && ev.k === "draw") ok(!G.DECK.some(c => JSON.stringify(ev).includes(`"${c}"`)), "ev draw มีไพ่");
  if (ev && ev.k === "show") ok(ev.r < gs.r, "ev show ของตาที่ยังไม่จบ");
  ok(!JSON.stringify(v).includes("deck"), "view มีกองไพ่");
}

function play(N, seed, o) {
  const st = { o: G.opts(o), seed }, R = rng(seed ^ 0xabc);
  PR.start(st, G, Array.from({ length: N }, (_, i) => "p" + i), 0);
  let n = 0, rounds = st.gs.rounds;
  ok(rounds === st.o.laps * N, "จำนวนตา");
  while (!st.fin) {
    const sp = G.step(st.gs); ok(sp && Array.isArray(sp.who), "step");
    for (let i = -1; i < N; i++) checkView(st, i, "move");
    const moves = Array(N);
    for (const i of sp.who) {
      const m = G.bot(st.gs, i, R); ok(G.valid(st.gs, i, m), `bot ไม่ valid ${sp.k} ${i} ${m}`);
      for (let k = 0; k < N; k++) if (!sp.who.includes(k)) ok(!G.valid(st.gs, k, 1), `คนนอก who เดินได้ ${k}`);
      if (sp.k === "pick") ok(!G.valid(st.gs, i, N) && !G.valid(st.gs, i, -1) && !G.valid(st.gs, i, "1"), "pick รับค่าผิด");
      else ok(!G.valid(st.gs, i, 2) && !G.valid(st.gs, i, "1"), "valid รับค่าผิด");
      const x = R(); moves[i] = x < 0.1 ? undefined : x < 0.15 ? 7 : m;   // บางคนหมดเวลา / ส่งค่าผิด
    }
    const sum0 = st.gs.sc.reduce((a, b) => a + b, 0);
    PR.resolve(st, G, moves, 1000 * (++n)); PR.next(st, st.at);   /* จำลองคนคุมกดเล่นตาต่อไป */
    ok(st.gs.sc.reduce((a, b) => a + b, 0) === sum0, "แต้มรวมไม่เป็นศูนย์");
    if (st.ev.k === "show") { ok(st.ev.hands.every(h => h.length >= 2 && h.length <= 3), "จำนวนไพ่"); ok(new Set(st.ev.hands.flat()).size === st.ev.hands.flat().length, "ไพ่ซ้ำ");
      if (st.o.sip) ok(st.ev.sip && st.ev.sip.every(s => s >= 0 && s <= G.CFG.sipCap), "จิบ"); else ok(!st.ev.sip, "จิบตอนปิด"); }
    for (let i = -1; i < N; i++) checkView(st, i, "reveal");
    if (st.o.dm === "fixed" && st.ev.k === "pick") { ok(st.gs.fd >= 0 && st.gs.fd < N && st.gs.d === st.gs.fd, "เลือกเจ้ามือประจำ"); st.fd = st.gs.fd; }
    if (st.o.dm === "fixed" && st.ev.k === "show") ok(st.ev.d === st.fd, "เจ้ามือประจำต้องไม่เปลี่ยน");
    ok(G.revealMs(st.ev, st.gs) > 0, "revealMs");
    if (++steps && n > rounds * 3 + 5) { ok(false, `ไม่จบ N=${N} seed=${seed}`); break; }
  }
  ok(st.gs.r === rounds, "จบไม่ครบตา"); ok(G.step(st.gs) === null, "step หลังจบ");
  const sc = G.scores(st.gs); ok(sc.length === N && sc.every(Number.isInteger), "scores");
  PR.board(st, G, Array.from({ length: N }, (_, i) => "P" + i));
  games++;
}
for (let N = G.min; N <= G.max; N++) for (let s = 1; s <= 40; s++) play(N, (s * 7919 + N * 104729) >>> 0, { laps: 1 + s % 5, sip: s % 2 === 0, dm: s % 3 === 0 ? "fixed" : "rotate" });
ok(G.opts({}).dm === "rotate" && G.opts({ dm: "fixed" }).dm === "fixed" && G.opts({ dm: "x" }).dm === "rotate", "opts dm");
ok(G.opts({}).laps === 2 && G.opts({}).sip === false && G.opts({ laps: 99 }).laps === 5 && G.opts({ laps: 0 }).laps === 1, "opts");
console.log(fails ? `FAILED ${fails}` : "OK", `· ${games} เกม · ${steps} สเต็ป`);
process.exit(fails ? 1 : 0);
