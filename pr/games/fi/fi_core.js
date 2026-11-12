// ตกปลาเสี่ยงดวง (LUCKY CATCH) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1
// หลายทริป · ทุกทริปเริ่มจากจั่ว 1 ใบ · แต่ละสเต็ป คนที่ยังอยู่ในเรือเลือกพร้อมกัน: 1 ตกต่อ / 0 กลับฝั่ง (ไม่เลือก = กลับฝั่ง)
// กลับฝั่ง = เก็บของในเรือทริปนี้เข้ากระเป๋า (กลับคนเดียวและมีของ +5) · คนที่ตกต่อ → จั่วใบถัดไป: ปลาเพิ่มของในเรือ · อุปสรรคชนิดเดิมครั้งที่ 2 = เรือล่ม คนในเรือเสียของทริปนี้
function makeFICore() {
  const CFG = { fish: [6, 12, 18, 25, 40], copies: [4, 4, 3, 2, 1], hazards: 3, hcopies: 3, solo: 5, ms: 12000, trips: [3, 8, 5] };
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  function deck(seed) {
    const d = []; CFG.fish.forEach((v, f) => { for (let k = 0; k < CFG.copies[f]; k++) d.push({ f, v }); });
    for (let h = 0; h < CFG.hazards; h++) for (let k = 0; k < CFG.hcopies; k++) d.push({ h });
    return shuffle(d, rng(seed));
  }
  const opts = raw => { const t = raw && Number.isInteger(raw.trips) ? raw.trips : CFG.trips[2]; return { trips: Math.max(CFG.trips[0], Math.min(CFG.trips[1], t)) }; };
  // เริ่มทริปใหม่: ทุกคนลงเรือ · จั่วใบแรก (ใบแรกเป็นอุปสรรคก็แค่เตือน)
  function newTrip(gs, seed) {
    gs.deck = deck(seed); gs.drawn = []; gs.haul = 0; gs.hz = [0, 0, 0]; gs.aboard = Array(gs.N).fill(1);
    draw(gs);
  }
  function draw(gs) { const c = gs.deck.shift(); gs.drawn.push(c); if (c.h != null) { gs.hz[c.h]++; return gs.hz[c.h] >= 2 ? "sink" : "warn"; } gs.haul += c.v; return "fish"; }
  function init(N, o, seed) { const gs = { N, trips: o.trips, t: 0, bank: Array(N).fill(0), seed: seed >>> 0 }; newTrip(gs, gs.seed ^ 0x9e37); return gs; }
  const aboardIdx = gs => gs.aboard.map((a, i) => a ? i : -1).filter(i => i >= 0);
  const step = gs => gs.t >= gs.trips ? null : { k: "decide", ms: CFG.ms, who: aboardIdx(gs) };
  const valid = (gs, i, m) => m === 0 || m === 1;
  function resolve(g0, moves, seed) {
    const gs = JSON.parse(JSON.stringify(g0)), on = aboardIdx(gs), home = on.filter(i => moves[i] !== 1), stay = on.filter(i => moves[i] === 1);
    const ev = { trip: gs.t, home, haul0: gs.haul, gain: {}, solo: false, card: null, res: null, end: null };
    const bonus = home.length === 1 && gs.haul > 0 ? CFG.solo : 0; ev.solo = !!bonus;
    for (const i of home) { gs.bank[i] += gs.haul + bonus; ev.gain[i] = gs.haul + bonus; gs.aboard[i] = 0; }
    if (!stay.length) ev.end = "home";
    else if (!gs.deck.length) { for (const i of stay) { gs.bank[i] += gs.haul; ev.gain[i] = gs.haul; } ev.end = "empty"; }
    else {
      const res = draw(gs); ev.card = gs.drawn[gs.drawn.length - 1]; ev.res = res;
      if (res === "sink") { ev.end = "sink"; ev.lost = stay; }
      else if (!gs.deck.length) { for (const i of stay) { gs.bank[i] += gs.haul; ev.gain[i] = gs.haul; } ev.end = "empty"; }
    }
    ev.haul = gs.haul; ev.drawn = gs.drawn.slice();
    if (ev.end) { gs.t++; if (gs.t < gs.trips) newTrip(gs, (seed ^ 0x51ed) >>> 0); }
    return { gs, ev };
  }
  // ผู้เล่นเห็น: ทริปนี้ (ของในเรือ ไพ่ที่จั่ว อุปสรรคที่เคยโผล่) · ใครยังอยู่ในเรือ · กระเป๋าตัวเอง (ทุกอย่างเปิดเผยได้ ไม่มีข้อมูลลับ)
  function view(gs, i, ev) {
    return { t: gs.t, trips: gs.trips, drawn: gs.drawn, haul: gs.haul, hz: gs.hz, aboard: gs.aboard, me: i >= 0 ? { on: !!gs.aboard[i], bank: gs.bank[i] } : null, ev, left: gs.deck.length };
  }
  const scores = gs => gs.bank.slice();
  const revealMs = (ev) => ev.intro ? 3500 : ev.end === "sink" ? 5000 : ev.end ? 4200 : 2600;
  // บอท: ยิ่งของในเรือเยอะ/อุปสรรคโผล่หลายชนิด ยิ่งอยากกลับ
  function bot(gs, i, r) { const risk = gs.hz.filter(x => x).length, want = gs.haul / 90 + risk * 0.2 - (gs.drawn.length < 3 ? 0.25 : 0); return r() < Math.min(0.9, Math.max(0.03, want)) ? 0 : 1; }
  return { key: "fi", min: 2, max: 40, CFG, opts, init, step, valid, resolve, view, scores, revealMs, bot };
}
if (typeof module === "object" && module.exports) module.exports = makeFICore;
