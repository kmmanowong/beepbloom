// ผสมสิบ · จำลองทั้งเกมด้วยบอทผ่าน PR (pr_room.js) · รัน: node pr/games/ps/ps_sim.js
const path = require("path");
const PR = require(path.join(__dirname, "..", "..", "pr_room.js"));
const makePSCore = require(path.join(__dirname, "ps_core.js"));
const G = makePSCore();
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let fail = 0, games = 0, steps = 0, wins = 0, draws = 0, suits = 0, autos = 0, maxSteps = 0;
const err = (m) => { fail++; if (fail < 20) console.error("FAIL:", m); };
// ตรวจกติกาพื้นฐานของการจับคู่
const T = (a, b, jk, want) => { if (G.pairOk(a, b, jk) !== want) err(`pairOk ${a} ${b} jk=${jk} ≠ ${want}`); };
T("AS", "9H", "KC", true); T("3S", "7H", "KC", true); T("5S", "5H", "KC", true); T("10S", "10H", "KC", true); T("JS", "QH", "KC", false); T("10S", "KH", "QC", false);
T("4S", "9H", "4C", true);   // 4 เป็นโจ๊ก
T("6S", "9H", "4C", false);  // 6 เป็นขี้
T("6S", "4H", "4C", false);  // ขี้ + โจ๊ก ไม่ได้
T("4S", "4H", "4C", true);   // โจ๊ก + โจ๊ก
if (G.kiOf("5C") !== -1 || G.kiOf("KC") !== -1 || G.kiOf("AC") !== 8 || G.kiOf("3C") !== 6) err("kiOf");
if (!G.winOf(["AS", "9S", "2S", "8S", "KS", "KH"], "QC")) err("winOf 3 pairs");
if (!G.winOf(["AS", "3S", "5S", "7S", "JS", "QS"], "2C") || !G.winOf(["AS", "3S", "5S", "7S", "JS", "QS"], "2C").suit) err("winOf one suit");
if (G.winOf(["AS", "3H", "5S", "7S", "JS", "QS"], "2C")) err("winOf none");
// opts
const o1 = G.opts({}), o2 = G.opts({ hands: 99, sip: true }), o3 = G.opts({ hands: 0, sip: "yes" });
if (o1.hands !== 5 || o1.sip !== false || o2.hands !== 9 || o2.sip !== true || o3.hands !== 1 || o3.sip !== false) err("opts " + JSON.stringify([o1, o2, o3]));

function checkView(gs, ev) {
  // view(i): ห้ามมีไพ่ในมือคนอื่น · view(-1): ห้ามมีไพ่ในมือใคร (ยกเว้น ev.end = เปิดมือคนน็อกหลังจบตา และใบที่เก็บจากกองทิ้งซึ่งทุกคนเห็นอยู่แล้ว)
  const strip = v => { const x = JSON.parse(JSON.stringify(v)); if (x.ev) { if (x.ev.end) delete x.ev.card; delete x.ev.end; if (x.ev.src === "disc") delete x.ev.card; } return x; };   // จบตาแล้วแจกใหม่ ไพ่ของตาเก่าไม่ใช่ความลับ
  const cardsIn = o => { const s = new Set(); (function w(z) { if (typeof z === "string" && G.DECK.includes(z)) s.add(z); else if (z && typeof z === "object") Object.values(z).forEach(w); })(o); return s; };
  for (let i = -1; i < gs.N; i++) {
    const v = strip(G.view(gs, i, ev, "move")), own = new Set(i >= 0 ? v.hand || [] : []), seen = cardsIn(v);
    if (i >= 0 && gs.h < gs.hands_n && JSON.stringify(v.hand) !== JSON.stringify(gs.hands[i])) err("view hand mismatch");
    if (i < 0 && v.hand) err("big screen has hand");
    for (let j = 0; j < gs.N; j++) { if (j === i) continue; for (const c of gs.hands[j]) if (seen.has(c) && !own.has(c)) err(`view(${i}) leaks ${c} of player ${j}`); }
  }
}
function run(N, seed, o, mode) {
  const st = { o: G.opts(o), seed }; const R = rng(seed ^ 0xabc);
  PR.start(st, G, Array.from({ length: N }, (_, i) => "p" + i), 0);
  let now = 0, n = 0;
  checkView(st.gs, st.ev);
  while (true) {
    now = Math.max(now, st.at);
    const ph = PR.phase(st, G, now, 0);
    if (ph.ph === "end") break;
    if (ph.ph !== "move") { err("phase " + ph.ph); break; }
    const sp = ph.sp; if (sp.who.length !== 1 || sp.who[0] !== st.gs.cur || !sp.ms) err("step who/ms");
    const moves = Array(N);
    for (const i of sp.who) {
      if (mode === "timeout" && R() < 0.3) continue;   // บางตาปล่อยหมดเวลา
      const m = G.bot(st.gs, i, R);
      if (!PR.shape(m) || !G.valid(st.gs, i, m)) err(`bot invalid ${sp.k} ${m}`);
      moves[i] = m;
      if (mode === "junk" && R() < 0.3) moves[i] = [99, "x", -5, 7][Math.floor(R() * 4)];
    }
    for (let j = 0; j < N; j++) if (!sp.who.includes(j) && G.valid(st.gs, j, 0)) err("non-turn player valid");
    const before = JSON.stringify(st.gs);
    const tot0 = st.gs.hands.reduce((a, h) => a + h.length, 0) + st.gs.stock.length + st.gs.pile.length + (st.gs.disc ? 1 : 0) + 1;
    if (st.gs.h < st.gs.hands_n && tot0 !== 52) err("card count " + tot0);
    PR.resolve(st, G, moves, now + (moves[sp.who[0]] == null ? sp.ms + PR.GRACE : 500)); PR.next(st, st.at);   /* จำลองคนคุมกดเล่นตาต่อไป */
    if (JSON.stringify(st.gs) === before) err("no progress");
    const ev = st.ev; if (ev.auto) autos++;
    if (ev.end) { if (ev.end.w >= 0) { wins++; if (ev.end.suit) suits++; if (!G.winOf(ev.end.hand, ev.end.jk)) err("bad win"); } else draws++; }
    checkView(st.gs, ev);
    if (++n > 5000) { err(`stuck N=${N} seed=${seed}`); break; }
  }
  const sc = G.scores(st.gs); if (sc.length !== N || sc.some(x => !Number.isFinite(x))) err("scores");
  if (st.gs.h !== st.gs.hands_n) err("hands not finished");
  if (!st.o.sip && st.gs.sips.some(x => x)) err("sips without sip mode");
  games++; steps += n; maxSteps = Math.max(maxSteps, n);
}
for (let N = G.min; N <= G.max; N++) for (let s = 1; s <= 40; s++) for (const mode of ["bot", "timeout", "junk"]) run(N, (s * 7919 + N * 104729) >>> 0, { hands: 1 + (s % 5), sip: s % 2 === 0 }, mode);
console.log(`games ${games} · steps ${steps} (max ${maxSteps}) · wins ${wins} (one-suit ${suits}) · draws ${draws} · auto ${autos}`);
if (fail) { console.error(`${fail} failures`); process.exit(1); }
console.log("OK");
