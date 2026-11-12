// ไพ่แคง · จำลองทั้งเกมด้วยบอทผ่าน PR (pr_room.js) · รัน: node pr/games/ke/ke_sim.js
const path = require("path");
const PR = require(path.join(__dirname, "..", "..", "pr_room.js"));
const makeKECore = require("./ke_core.js");
const G = makeKECore();
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const CARD = /^(A|[2-9]|10|J|Q|K)[CDHS]$/;
let fail = 0; const bad = (...a) => { fail++; if (fail < 30) console.error("FAIL", ...a); };
// เก็บรหัสไพ่ทุกใบที่อยู่ในออบเจกต์
function cardsIn(o, out = []) { if (typeof o === "string") { if (CARD.test(o)) out.push(o); } else if (Array.isArray(o)) o.forEach(x => cardsIn(x, out)); else if (o && typeof o === "object") for (const k in o) cardsIn(o[k], out); return out; }
function checkViews(st) {
  const gs = st.gs, N = gs.N;
  for (let i = -1; i < N; i++) {
    const v = JSON.parse(JSON.stringify(G.view(gs, i, st.ev, "move")));
    const ev = v.ev; delete v.ev;
    const seen = new Set(cardsIn(v));
    // ไพ่จบรอบ (ev.end) เป็นของรอบที่แล้ว (สับใหม่แล้ว) จึงตรวจ ev เฉพาะตอนไม่ใช่จบรอบ
    if (ev && !ev.end) cardsIn(ev).forEach(c => seen.add(c));
    for (let j = 0; j < N; j++) if (j !== i && gs.ph !== "over") for (const c of gs.hands[j]) if (seen.has(c)) bad("leak", "viewer", i, "sees", j, c);
    if (i === -1 && (v.hand || v.drawn)) bad("screen has hand");
    if (i >= 0 && gs.ph !== "over" && JSON.stringify(v.hand) !== JSON.stringify(gs.hands[i])) bad("own hand mismatch", i);
    if (v.drawn && !(gs.ph === "disc" && gs.cur === i)) bad("drawn leak", i);
  }
  if (gs.ph !== "over") {   // ไพ่ครบ 52 ใบไม่ซ้ำ
    const all = gs.hands.flat().concat(gs.deck, gs.pile);
    if (all.length !== 52 || new Set(all).size !== 52) bad("card count", all.length);
  }
}
function randomMove(gs, i, r) {
  const h = gs.hands[i], x = r();
  if (gs.ph === "turn") { if (x < 0.1) return "k"; if (x < 0.4) return "d"; }
  if (x < 0.7) { const k = Math.floor(r() * h.length); return [k]; }
  return [Math.floor(r() * (h.length + 2)), Math.floor(r() * h.length)];   // อาจไม่ถูกต้อง → ระบบเดินแทน
}
const stats = { games: 0, steps: 0, why: {}, rounds: 0, maxSteps: 0, flows: 0, autos: 0 };
for (let N = G.min; N <= G.max; N++) for (let s = 1; s <= 120; s++) {
  const seed = (s * 7919 + N * 104729) >>> 0, r = rng(seed ^ 0xabc), mode = s % 3;   // 0 บอทล้วน · 1 ผสมสุ่ม · 2 มีหมดเวลา
  const o = G.opts({ rounds: 3 + (s % 8), sip: s % 2 === 0 });
  const st = { o, seed }; let now = 0;
  PR.start(st, G, [...Array(N).keys()].map(k => "p" + k), now); now = st.at;
  let n = 0, rounds = 0;
  checkViews(st);
  while (!st.fin) {
    const ph = PR.phase(st, G, now, 0); if (ph.ph !== "move") { now = st.at; continue; }
    const sp = ph.sp, moves = Array(N);
    for (const i of sp.who) {
      const b = G.bot(st.gs, i, r);
      if (!G.valid(st.gs, i, b)) bad("bot invalid", N, s, st.gs.ph, JSON.stringify(b));
      if (!PR.shape(b)) bad("bot shape", JSON.stringify(b));
      const x = r();
      if (mode === 0 || x < 0.6) moves[i] = b; else if (mode === 1 || x < 0.8) moves[i] = randomMove(st.gs, i, r); // ที่เหลือ = ไม่ส่ง (หมดเวลา)
      if (moves[i] !== undefined && G.valid(st.gs, i, moves[i]) && !PR.shape(moves[i])) bad("valid but bad shape");
    }
    for (let i = 0; i < N; i++) if (!sp.who.includes(i) && G.valid(st.gs, i, "d")) bad("out-of-turn valid", i);
    const before = st.gs.r;
    PR.resolve(st, G, moves, now + 1000); PR.next(st, st.at);   /* จำลองคนคุมกดเล่นตาต่อไป */ now = st.at; n++;
    const ev = st.ev; if (ev.auto) stats.autos++; if (ev.k === "flow") stats.flows++;
    if (ev.end) { rounds++; stats.why[ev.end.why] = (stats.why[ev.end.why] || 0) + 1; if (st.gs.r !== before + 1) bad("round not advanced");
      if (!ev.end.win.length) bad("no winner"); if (ev.end.why === "fail" && ev.end.win.includes(ev.end.caller)) bad("caller in fail win");
      if (ev.end.hands.length !== N) bad("end hands"); }
    checkViews(st);
    if (n > 20000) { bad("no end", N, s); break; }
  }
  if (rounds !== o.rounds) bad("rounds", rounds, o.rounds);
  const sc = G.scores(st.gs); if (sc.length !== N || !sc.every(Number.isFinite)) bad("scores", sc);
  if (G.step(st.gs) !== null) bad("step after end");
  const b = PR.board(st, G, [...Array(N).keys()].map(k => "P" + k)); if (b.length !== N) bad("board");
  stats.games++; stats.steps += n; stats.rounds += rounds; stats.maxSteps = Math.max(stats.maxSteps, n);
}
// ตรวจไพ่พิเศษ
const sp = G.special;
if (sp(["2H", "5H", "9H", "JH", "KH"]) !== "flush" || sp(["AH", "2C", "3D", "4S", "5H"]) !== "straight" || sp(["10H", "JC", "QD", "KS", "AH"]) !== "straight" || sp(["7H", "7C", "7D", "2S", "9H"]) !== "tong" || sp(["7H", "7C", "8D", "2S", "9H"]) !== null || sp(["JH", "QC", "KD", "AS", "2H"]) !== null) bad("special");
if (G.total(["AH", "10C", "KD", "5S"]) !== 26) bad("total");
console.log(JSON.stringify(stats));
if (fail) { console.error(fail + " failure(s)"); process.exit(1); }
console.log("ke_sim OK");
