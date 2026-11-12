// ROUND PAW PARTY · แกนเกม (ไม่มี DOM): สำรับไพ่ ลำดับตา บทลงโทษ บัดดี้ ราชินี และภารกิจราชา
// สถานะวงเป็น JSON ธรรมดา เก็บลง localStorage ได้ (เล่นต่อ / ย้อน 1 ใบ)
function makePCCore() {
  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"], SUITS = ["H", "D", "C", "S"];
  // การทำงานของแต่ละแต้ม: auto = โดนทันที · pick = เลือกคน · loser = เลือกคนแพ้ (หรือไม่มี) · พิเศษ: buddy / dare / queen / king
  const ACT = { A: "self", 2: "pick1", 3: "pick2", 4: "left", 5: "all", 6: "right", 7: "loser", 8: "buddy", 9: "cat", 10: "dare", J: "loser", Q: "queen", K: "king" };
  const rankOf = code => code.slice(0, -1), suitOf = code => code.slice(-1);
  const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  function shuffled() { const d = SUITS.flatMap(s => RANKS.map(r => r + s)); for (let i = d.length - 1; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; }
  function newTable(names, mode) {
    return { v: 1, mode, players: names.map(n => ({ n, p: 0, bud: 0 })), deck: shuffled(), pos: 0, turn: 0, cur: null,
      buddy: null, queen: null, king: ["", "", ""], kN: 0, flips: 0, started: Date.now() };
  }
  const N = st => st.players.length;
  const left = (st, i) => (i - 1 + N(st)) % N(st), right = (st, i) => (i + 1) % N(st);
  // เปิดไพ่ใบถัดไป: คืน { code, rank, act, drawer } · ไพ่หมด = null
  function flip(st) {
    if (st.pos >= st.deck.length) return null;
    const code = st.deck[st.pos++], rank = rankOf(code), act = ACT[rank];
    st.cur = { code, rank, act, drawer: st.turn, done: false, hit: [] }; st.flips++;
    if (rank === "Q") { st.queen = st.turn; st.cur.done = true; }
    if (rank === "K") { st.kN++; st.cur.k = st.kN; if (st.kN >= 4) st.cur.done = false; }
    return st.cur;
  }
  // ลงโทษ: คนที่โดน + บัดดี้ของเขา (โดนด้วยกัน) · คืนรายชื่อ index ที่โดนจริง
  function hit(st, idxs, n = 1) {
    const set = new Set(idxs);
    if (st.buddy) for (const i of [...set]) { const [a, b] = st.buddy; if (i === a) set.add(b); else if (i === b) set.add(a); }
    for (const i of set) { st.players[i].p += n; if (st.buddy && st.buddy.includes(i) && !idxs.includes(i)) st.players[i].bud += n; }
    if (st.cur) st.cur.hit = st.cur.hit.concat([...set]);
    return [...set];
  }
  // ทำตามคำสั่งของไพ่ที่เปิด: o = { pick:[i..], loser:i|null, skip:bool, part:"text" }
  function resolve(st, o = {}) {
    const c = st.cur; if (!c || c.done) return [];
    const d = c.drawer; let out = [];
    switch (c.act) {
      case "self": out = hit(st, [d]); break;
      case "left": out = hit(st, [left(st, d)]); break;
      case "right": out = hit(st, [right(st, d)]); break;
      case "all": out = hit(st, st.players.map((_, i) => i)); break;
      case "pick1": case "pick2": out = hit(st, o.pick || []); break;
      case "loser": case "cat": out = o.loser == null ? [] : hit(st, [o.loser]); break;
      case "buddy": st.buddy = o.pick && o.pick[0] != null && o.pick[0] !== d ? [d, o.pick[0]] : null; break;
      case "dare": if (o.skip) out = hit(st, [d], 2); break;
      case "king": if (c.k < 4) st.king[c.k - 1] = String(o.part || "").slice(0, 60); break;
    }
    c.done = true; return out;
  }
  // นอกตา: มีคนชี้นิ้ว / มีคนคุยกับราชินี
  const penalty = (st, i) => hit(st, [i]);
  function next(st) { st.turn = right(st, st.turn); st.cur = null; return st.pos < st.deck.length; }
  const kingsLeft = st => 4 - st.kN, cardsLeft = st => st.deck.length - st.pos;
  function summary(st) {
    const ps = st.players.map((x, i) => ({ ...x, i })), tot = ps.reduce((a, x) => a + x.p, 0);
    const byP = ps.slice().sort((a, b) => b.p - a.p), low = ps.slice().sort((a, b) => a.p - b.p)[0], bud = ps.slice().sort((a, b) => b.bud - a.bud)[0];
    return { total: tot, flips: st.flips, n: ps.length, rank: byP, king: byP[0] && byP[0].p > 0 ? byP[0].i : null, dodge: low ? low.i : null, buddy: bud && bud.bud > 0 ? bud.i : null };
  }
  return { RANKS, SUITS, ACT, rankOf, suitOf, newTable, flip, resolve, hit, penalty, next, left, right, kingsLeft, cardsLeft, summary, rnd };
}
