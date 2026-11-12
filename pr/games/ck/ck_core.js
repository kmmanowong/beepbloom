// ชิงตำแหน่ง (COURT OF WHISPERS) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1
// อาณาจักรสมมติ "สุวรรณนที" · ทุกคนเป็นขุนนาง ถือการ์ดตำแหน่งลับ 2 ใบ (= อิทธิพล 2) + เบี้ย · เสียอิทธิพลครบ = ถูกปลดจากราชการ · คนสุดท้ายที่เหลือชนะเกม
// ตำแหน่ง r: 0 เจ้าพระยาคลัง · 1 ขุนแผนสายลับ · 2 พระโหราธิบดี · 3 นายกองทหาร · 4 พระมหาราชครู (N ≤ 6 มีอย่างละ 3 ใบ · 7–8 คน อย่างละ 4 ใบ)
// แอ็กชัน a: 0 เก็บภาษี +1 · 1 ทูลขอพระราชทาน +2 (อ้างโหรขวางได้) · 2 ถวายฎีกาปลด 7 เบี้ย (ขวางไม่ได้ · มี 10 เบี้ยต้องทำ)
//   3 คลัง +3 · 4 สายลับ จ่าย 3 แฉให้เป้าหมายเสียอิทธิพล (เป้าหมายอ้างราชครูขวาง) · 5 โหร จั่ว 2 แล้วเลือกเก็บ · 6 ทหาร ยึด 2 เบี้ย (เป้าหมายอ้างทหาร/ราชครูขวาง)
// ขั้นในตา (gs.cur.st): ch (ทุกคนคัดค้านคำอ้างได้) → blk (ขวาง) → bch (คัดค้านการขวาง) → do (ทำผล) → ex (โหรเลือกไพ่) → end
// คัดค้าน: คนอ้างมีตำแหน่งจริง → เปิดให้ดู สลับใบใหม่ คนคัดค้านเสียอิทธิพล · ไม่มี → คนอ้างเสียอิทธิพล (คำอ้างตก) · หลายคนคัดค้าน = คนที่นั่งถัดจากคนอ้างก่อน
// เสียอิทธิพล: เหลือ 2 ใบ เลือกเองว่าจะเปิดใบไหน (gs.lose คิว) · เหลือ 1 ใบ เปิดทันที
// พระราชโองการ (opts.dc): สุ่มใหม่ทุกต้นรอบ · 1 งานพระราชพิธี: งดคัดค้าน (คำอ้าง/การขวางผ่านเลย) · 2 ฝนแล้ง: เก็บภาษีได้ 0 · 3 ตรวจท้องพระคลัง: คนเบี้ยมากสุดเสีย 2 · 4 บุญใหญ่: ทุกคน +1
// แต้ม: หลายเกมต่อห้อง (opts.games) · ถูกปลดคนที่ k (เริ่ม 0) ได้ k แต้ม · ผู้ชนะได้ N−1 + 2 · ไม่มีเงินจริง
function makeCKCore() {
  const CFG = { games: [1, 5, 1], ms: { act: 50000, ch: 15000, blk: 17000, bch: 15000, lose: 30000, ex: 45000 }, start: 2, must: 10, coup: 7, spy: 3, win: 2 };
  const NR = 5;
  // c = ตำแหน่งที่ต้องอ้าง (−1 = ไม่ต้อง) · tg = มีเป้าหมาย · blk = ตำแหน่งที่ขวางได้ · cost
  const A = [{ c: -1, tg: 0, blk: [], cost: 0 }, { c: -1, tg: 0, blk: [2], cost: 0 }, { c: -1, tg: 1, blk: [], cost: 7 }, { c: 0, tg: 0, blk: [], cost: 0 },
    { c: 1, tg: 1, blk: [4], cost: 3 }, { c: 2, tg: 0, blk: [], cost: 0 }, { c: 3, tg: 1, blk: [3, 4], cost: 0 }];
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const opts = raw => { raw = raw || {}; const g = Number.isInteger(raw.games) ? raw.games : CFG.games[2]; return { games: Math.max(CFG.games[0], Math.min(CFG.games[1], g)), sip: raw.sip === true, dc: raw.dc !== false }; };
  const hid = (gs, i) => gs.cards[i].filter(c => !c.up).length;
  const alive = (gs, i) => hid(gs, i) > 0;
  const live = gs => [...Array(gs.N).keys()].filter(i => alive(gs, i));
  const others = (gs, p) => live(gs).filter(i => i !== p);
  const after = (gs, p, l) => l.slice().sort((a, b) => ((a - p + gs.N) % gs.N) - ((b - p + gs.N) % gs.N));   // ลำดับที่นั่งถัดจาก p
  const log = (gs, ev, x) => { ev.log.push(x); gs.hist.push(x); if (gs.hist.length > 14) gs.hist.shift(); };
  const sipAdd = (gs, i, n) => { if (gs.sip) gs.sips[i] += n; };
  function newGame(gs, R) {
    const cp = gs.N >= 7 ? 4 : 3, d = shuffle(Array.from({ length: NR * cp }, (_, k) => k % NR), R);
    gs.cards = Array.from({ length: gs.N }, () => [{ r: d.pop(), up: false }, { r: d.pop(), up: false }]);
    gs.deck = d; gs.coin = Array(gs.N).fill(CFG.start); gs.out = []; gs.lose = []; gs.cur = null; gs.exo = null; gs.turn = gs.gi % gs.N; gs.rnd = 1; gs.hist = [];
    gs.dec = 0; decree(gs, { log: [] }, R);
  }
  function init(N, o, seed) {
    const gs = { N, games: o.games, sip: !!o.sip, dc: o.dc !== false, gi: 0, sc: Array(N).fill(0), sips: Array(N).fill(0), over: false };
    newGame(gs, rng(seed ^ 0xc0c0)); return gs;
  }
  // พระราชโองการต้นรอบ
  function decree(gs, ev, R) {
    gs.dec = !gs.dc ? 0 : (x => x < 0.4 ? 0 : 1 + Math.floor((x - 0.4) / 0.15))(R());
    if (gs.dec > 4) gs.dec = 4;
    if (!gs.dec) return;
    log(gs, ev, { t: "dec", d: gs.dec });
    if (gs.dec === 3) { const L = live(gs), mx = Math.max(...L.map(i => gs.coin[i])); if (mx > 0) for (const i of L) if (gs.coin[i] === mx) { const n = Math.min(2, gs.coin[i]); gs.coin[i] -= n; log(gs, ev, { t: "pay", p: i, n }); } }
    if (gs.dec === 4) for (const i of live(gs)) { gs.coin[i]++; }
  }
  const rite = gs => gs.dec === 1;
  const blockers = gs => { const c = gs.cur; if (!A[c.a].blk.length) return []; if (!A[c.a].tg) return others(gs, c.p); return c.t !== c.p && alive(gs, c.t) ? [c.t] : []; };
  function step(gs) {
    if (gs.over) return null;
    const ms = CFG.ms;
    if (gs.lose.length) return { k: "lose", ms: ms.lose, who: [gs.lose[0]] };
    const c = gs.cur;
    if (!c) return { k: "act", ms: ms.act, who: [gs.turn] };
    if (c.st === "ch") return { k: "ch", ms: ms.ch, who: others(gs, c.p) };
    if (c.st === "blk") return { k: "blk", ms: ms.blk, who: blockers(gs) };
    if (c.st === "bch") return { k: "bch", ms: ms.bch, who: others(gs, c.b) };
    if (c.st === "ex") return { k: "ex", ms: ms.ex, who: [c.p] };
    return { k: "wait", ms: 0, who: [] };   // ไม่ควรเกิด (advance จัดการหมด)
  }
  function legal(gs, p, a, t) {
    if (!Number.isInteger(a) || a < 0 || a >= A.length || !Number.isInteger(t)) return false;
    if (gs.coin[p] >= CFG.must && a !== 2) return false;
    if (gs.coin[p] < A[a].cost) return false;
    if (A[a].tg) return t >= 0 && t < gs.N && t !== p && alive(gs, t);
    return t === -1;
  }
  function valid(gs, i, m) {
    const sp = step(gs); if (!sp || !Number.isInteger(i) || !sp.who.includes(i)) return false;
    if (sp.k === "act") return Array.isArray(m) && m.length === 2 && legal(gs, i, m[0], m[1]);
    if (sp.k === "ch" || sp.k === "bch") return m === 0 || m === 1;
    if (sp.k === "blk") return m === 0 || (Number.isInteger(m) && A[gs.cur.a].blk.includes(m - 1));
    if (sp.k === "lose") return Number.isInteger(m) && !!gs.cards[i][m] && !gs.cards[i][m].up;
    if (sp.k === "ex") { const k = hid(gs, i); return Array.isArray(m) && m.length === k && new Set(m).size === k && m.every(x => Number.isInteger(x) && x >= 0 && x < gs.exo.length); }
    return false;
  }
  // เปิดการ์ด (เสียอิทธิพล) · ถูกปลด = เบี้ยคืนคลัง
  function flip(gs, p, k, ev) {
    gs.cards[p][k].up = true; log(gs, ev, { t: "lose", p, r: gs.cards[p][k].r });
    if (!alive(gs, p)) { gs.out.push(p); gs.coin[p] = 0; gs.lose = gs.lose.filter(x => x !== p); log(gs, ev, { t: "out", p }); sipAdd(gs, p, 2); }
  }
  function hit(gs, p, ev) {
    if (!alive(gs, p)) return;
    const pend = gs.lose.filter(x => x === p).length;
    if (hid(gs, p) - pend <= 1) { gs.lose = gs.lose.filter(x => x !== p); gs.cards[p].forEach((c, k) => { if (!c.up && alive(gs, p)) flip(gs, p, k, ev); }); return; }
    gs.lose.push(p);
  }
  // คัดค้าน → true = คนอ้างพูดจริง
  function challenge(gs, who, role, by, ev, R) {
    const k = gs.cards[who].findIndex(c => !c.up && c.r === role);
    if (k >= 0) {
      log(gs, ev, { t: "ch", by, p: who, r: role, ok: true });
      gs.deck.push(role); gs.deck = shuffle(gs.deck, R); gs.cards[who][k].r = gs.deck.pop();   // เปิดให้ดูแล้วสลับใบใหม่จากกอง
      sipAdd(gs, by, 1); hit(gs, by, ev); return true;
    }
    log(gs, ev, { t: "ch", by, p: who, r: role, ok: false }); sipAdd(gs, who, 1); hit(gs, who, ev); return false;
  }
  const afterClaim = gs => blockers(gs).length ? "blk" : "do";
  function declare(gs, p, a, t, ev) {
    gs.coin[p] -= A[a].cost; log(gs, ev, { t: "act", p, a, x: t });
    gs.cur = { p, a, t, st: "", b: -1, br: -1 };
    gs.cur.st = A[a].c >= 0 && !rite(gs) ? "ch" : afterClaim(gs);
  }
  function doIt(gs, ev, R) {
    const c = gs.cur, p = c.p; c.st = "end";
    if (c.a === 0) { const n = gs.dec === 2 ? 0 : 1; gs.coin[p] += n; log(gs, ev, { t: "gain", p, n }); }
    else if (c.a === 1) { gs.coin[p] += 2; log(gs, ev, { t: "gain", p, n: 2 }); }
    else if (c.a === 3) { gs.coin[p] += 3; log(gs, ev, { t: "gain", p, n: 3 }); }
    else if (c.a === 2 || c.a === 4) { if (alive(gs, c.t)) { log(gs, ev, { t: "hit", p, x: c.t, a: c.a }); hit(gs, c.t, ev); } }
    else if (c.a === 6) { const n = Math.min(2, gs.coin[c.t]); gs.coin[c.t] -= n; gs.coin[p] += n; log(gs, ev, { t: "steal", p, x: c.t, n }); }
    else if (c.a === 5) { const mine = gs.cards[p].filter(x => !x.up).map(x => x.r); gs.exo = mine.concat([gs.deck.pop(), gs.deck.pop()]); c.st = "ex"; }
  }
  function endGame(gs, ev, R) {
    const L = live(gs); if (L.length === 1) gs.out.push(L[0]);
    const pts = Array(gs.N).fill(0); gs.out.forEach((p, k) => { pts[p] = k; }); const w = gs.out[gs.out.length - 1]; pts[w] += CFG.win;
    for (let i = 0; i < gs.N; i++) gs.sc[i] += pts[i];
    log(gs, ev, { t: "win", p: w }); ev.gend = { g: gs.gi, order: gs.out.slice(), pts, w, cards: gs.cards.map(h => h.map(c => c.r)) };
    gs.gi++;
    if (gs.gi >= gs.games) { gs.over = true; gs.cur = null; gs.lose = []; return; }
    newGame(gs, R);
  }
  function nextTurn(gs, ev, R) {
    const L = live(gs); let nx = gs.turn;
    for (let k = 1; k <= gs.N; k++) { const j = (gs.turn + k) % gs.N; if (L.includes(j)) { nx = j; break; } }
    const wrap = nx <= gs.turn; gs.turn = nx; gs.cur = null; gs.exo = null;
    if (wrap) { gs.rnd++; decree(gs, ev, R); }
  }
  // เดินขั้นอัตโนมัติจนกว่าจะต้องรอผู้เล่น
  function advance(gs, ev, R) {
    for (let g = 0; g < 30; g++) {
      if (gs.over) return;
      gs.lose = gs.lose.filter(p => alive(gs, p));
      if (live(gs).length <= 1) { endGame(gs, ev, R); return; }
      if (gs.lose.length) return;
      const c = gs.cur; if (!c) return;
      if (c.st === "ch" || c.st === "bch" || c.st === "ex") return;
      if (c.st === "blk") { if (blockers(gs).length) return; c.st = "do"; continue; }
      if (c.st === "do") { if (!alive(gs, c.p)) { c.st = "end"; continue; } doIt(gs, ev, R); continue; }
      if (c.st === "end") { nextTurn(gs, ev, R); return; }
      return;
    }
  }
  // หมดเวลา: ตาตัวเอง = เก็บภาษี (มี 10 เบี้ย = ฎีกาปลดคนเบี้ยมากสุด) · คัดค้าน/ขวาง = ผ่าน · เสียอิทธิพล = ใบแรก · โหร = เก็บใบเดิม
  function autoMove(gs, i, k) {
    if (k === "act") { if (gs.coin[i] >= CFG.must) { const t = after(gs, i, others(gs, i)).sort((a, b) => gs.coin[b] - gs.coin[a])[0]; return [2, t]; } return [0, -1]; }
    if (k === "lose") return gs.cards[i].findIndex(c => !c.up);
    if (k === "ex") return [...Array(hid(gs, i)).keys()];
    return 0;
  }
  function resolve(g0, moves, seed) {
    const gs = JSON.parse(JSON.stringify(g0)), R = rng(seed), sp = step(gs), ev = { k: sp ? sp.k : "end", log: [], auto: [] };
    if (!sp) return { gs, ev };
    const mv = i => { let m = moves[i]; if (!valid(gs, i, m)) { m = autoMove(gs, i, sp.k); ev.auto.push(i); } return m; };
    const c = gs.cur;
    if (sp.k === "lose") { const p = gs.lose[0], m = mv(p); gs.lose.shift(); flip(gs, p, m, ev); }
    else if (sp.k === "act") { const p = gs.turn, m = mv(p); declare(gs, p, m[0], m[1], ev); }
    else if (sp.k === "ch") {
      const by = after(gs, c.p, sp.who.filter(i => moves[i] === 1));
      if (!by.length) { log(gs, ev, { t: "pass", p: c.p, r: A[c.a].c }); c.st = afterClaim(gs); }
      else if (challenge(gs, c.p, A[c.a].c, by[0], ev, R)) c.st = afterClaim(gs);
      else { if (alive(gs, c.p)) gs.coin[c.p] += A[c.a].cost; c.st = "end"; }   // คำอ้างตก: แอ็กชันไม่เกิด คืนค่าใช้จ่าย
    }
    else if (sp.k === "blk") {
      const bs = after(gs, c.p, sp.who.filter(i => valid(gs, i, moves[i]) && moves[i] > 0));
      if (!bs.length) c.st = "do";
      else { c.b = bs[0]; c.br = moves[c.b] - 1; log(gs, ev, { t: "blk", by: c.b, p: c.p, r: c.br }); c.st = rite(gs) ? "end" : "bch"; if (rite(gs)) log(gs, ev, { t: "stop", p: c.p }); }
    }
    else if (sp.k === "bch") {
      const by = after(gs, c.b, sp.who.filter(i => moves[i] === 1));
      if (!by.length) { log(gs, ev, { t: "stop", p: c.p }); c.st = "end"; }
      else c.st = challenge(gs, c.b, c.br, by[0], ev, R) ? "end" : "do";
      if (c.st === "end" && by.length) log(gs, ev, { t: "stop", p: c.p });
    }
    else if (sp.k === "ex") {
      const p = c.p, m = mv(p), keep = m.map(k => gs.exo[k]), back = gs.exo.filter((_, k) => !m.includes(k));
      let j = 0; gs.cards[p].forEach(x => { if (!x.up) x.r = keep[j++]; });
      gs.deck = shuffle(gs.deck.concat(back), R); gs.exo = null; log(gs, ev, { t: "ex", p }); c.st = "end";
    }
    advance(gs, ev, R);
    if (!ev.auto.length) delete ev.auto;
    return { gs, ev };
  }
  const scores = gs => gs.sc.slice();
  // มุมมอง: การ์ดของตัวเองเห็นทุกใบ · ของคนอื่นเห็นเฉพาะใบที่เปิดแล้ว (r = −1 = คว่ำ) · ไพ่โหรเห็นเฉพาะคนที่ใช้ · ไม่ส่งกองไพ่
  function view(gs, i, ev) {
    const sp = step(gs);
    const v = { N: gs.N, gi: gs.gi, games: gs.games, rnd: gs.rnd, turn: gs.turn, coin: gs.coin.slice(), dec: gs.dec, sip: gs.sip, dc: gs.dc, sc: gs.sc.slice(), sips: gs.sips.slice(),
      cards: gs.cards.map((h, k) => h.map(c => k === i || c.up ? { r: c.r, up: c.up } : { r: -1, up: false })), out: gs.out.slice(), cur: gs.cur ? { ...gs.cur } : null,
      lose: gs.lose.length ? gs.lose[0] : -1, k: sp ? sp.k : "end", hist: gs.hist.slice(), deckN: gs.deck.length, ev };
    if (i >= 0 && gs.cur && gs.cur.st === "ex" && gs.cur.p === i && gs.exo) v.exo = gs.exo.slice();
    return v;
  }
  const revealMs = (ev, gs) => ev.intro ? 3500 : ev.gend ? 7000 : 1200 + 650 * Math.min(5, (ev.log || []).length);
  const hold = (ev, gs) => !!ev.gend && !gs.over;
  // บอท
  function bot(gs, i, r) {
    const sp = step(gs); if (!sp) return 0;
    const mine = gs.cards[i].filter(c => !c.up).map(c => c.r), has = x => mine.includes(x), c = gs.cur;
    if (sp.k === "act") {
      const os = others(gs, i).sort((a, b) => hid(gs, b) - hid(gs, a) || gs.coin[b] - gs.coin[a]), t0 = os[0], cn = gs.coin[i];
      if (cn >= CFG.coup) return [2, t0];
      if (cn >= CFG.spy && (has(1) || r() < 0.15)) return [4, t0];
      if (has(0) || r() < 0.2) return [3, -1];
      const rich = os.filter(k => gs.coin[k] >= 2).sort((a, b) => gs.coin[b] - gs.coin[a]);
      if (rich.length && (has(3) || r() < 0.15)) return [6, rich[0]];
      if (has(2) && r() < 0.3) return [5, -1];
      return r() < 0.5 ? [1, -1] : [0, -1];
    }
    if (sp.k === "ch") { const role = A[c.a].c, n = mine.filter(x => x === role).length, last = c.t === i && hid(gs, i) === 1; return r() < (n >= 2 ? 0.6 : last ? 0.45 : 0.1) ? 1 : 0; }
    if (sp.k === "blk") { const ok = A[c.a].blk.filter(has); if (ok.length) return ok[0] + 1; const last = c.a === 4 && hid(gs, i) === 1; return r() < (last ? 0.5 : 0.1) ? A[c.a].blk[0] + 1 : 0; }
    if (sp.k === "bch") return r() < 0.15 ? 1 : 0;
    if (sp.k === "lose") { const ks = gs.cards[i].map((x, k) => x.up ? -1 : k).filter(k => k >= 0); return ks[Math.floor(r() * ks.length)]; }
    if (sp.k === "ex") { const pref = [0, 3, 1, 4, 2]; return gs.exo.map((x, k) => k).sort((a, b) => pref.indexOf(gs.exo[a]) - pref.indexOf(gs.exo[b])).slice(0, hid(gs, i)); }
    return 0;
  }
  return { key: "ck", min: 3, max: 8, CFG, A, NR, opts, init, step, valid, resolve, view, scores, revealMs, hold, bot, legal };
}
if (typeof module === "object" && module.exports) module.exports = makeCKCore;
