// ===================== PARTY ROOMS · ตรรกะห้องที่ใช้ร่วมกัน (เวิร์กเกอร์ _worker.js + mock ในหน้าเกม) =====================
// เกมแบบ "ทุกคนเดินพร้อมกันเป็นสเต็ป": สเต็ป n เปิด → ผู้เล่นที่ต้องเดิน (who) ส่งการเดินลับ → ครบ / หมดเวลา / คนคุมข้าม → resolve → ช่วงเฉลย (reveal) → สเต็ปถัดไป
// แกนเกม G (index ผู้เล่น 0..N-1 ไม่ใช้ pid เพื่อไม่ให้รหัสลับหลุด):
//   G.opts(raw) · G.init(n, o, seed) → gs · G.step(gs) → {k, ms, who:[i]} | null (จบเกม)
//   G.valid(gs, i, m) · G.resolve(gs, moves[], seed) → {gs, ev} · G.view(gs, i, ev, ph) · G.scores(gs) → [แต้ม] · G.revealMs(ev, gs) · G.bot(gs, i, rnd)
// สถานะห้อง st: { order:[pid] (ตั้งตอนเริ่ม), o, seed, gs, n (เลขสเต็ป), at (เวลาเปิดสเต็ป = ช่วงเฉลยก่อนหน้าจบ), ev (ผลล่าสุด), fin, over, skip }
const PR = (() => {
  const INTRO = 3500, GRACE = 1500;
  // เปลี่ยนคนเล่น (สเต็ปที่มีคนเดินคนเดียว และไม่ใช่คนเดิม): พักเพิ่มก่อนเริ่มตาใหม่ ให้ทุกคนเห็นว่าตาใคร (หน้าเกมขึ้นป้าย "ตาของ …") · st.lw = คนเดินคนเดียวล่าสุด
  const TURN_GAP = 1300;
  const solo = sp => sp && sp.who.length === 1 ? sp.who[0] : -1;
  const mix = (s, n) => (s ^ Math.imul(n + 1, 2654435761)) >>> 0;
  // ช่วงปัจจุบัน · moved = จำนวนคนที่เดินแล้วในสเต็ปนี้ (นับเฉพาะคนใน who)
  // hold: ผลที่ต้องรอคนคุมกด "เล่นตาต่อไป" (จบตา/จบรอบ · G.hold) → ค้างช่วงเฉลยไว้จนกว่าจะกด
  function phase(st, G, now, moved) {
    if (!st.order) return { ph: "lobby", end: 0 };
    if (st.over) return { ph: "end", end: 0 };
    const hold = st.hold === st.n && !st.fin;
    if (now < st.at) return { ph: "reveal", end: st.at, hold };
    if (hold) return { ph: "reveal", end: 0, hold };
    if (st.fin) return { ph: "end", end: 0 };
    const sp = G.step(st.gs);
    if (!sp) return { ph: "end", end: 0 };
    const end = sp.ms ? st.at + sp.ms : 0;
    const due = st.skip === st.n || !sp.who.length || moved >= sp.who.length || (end > 0 && now >= end + GRACE);
    return { ph: "move", end, sp, due };
  }
  function start(st, G, pids, now) {
    st.order = pids.slice(); st.gs = G.init(pids.length, st.o, st.seed); st.n = 0; st.at = now + INTRO; st.ev = { intro: 1 }; st.fin = false; st.over = false; st.skip = -1; st.hold = -1;
    const sp = G.step(st.gs); if (!sp) st.fin = true; st.lw = solo(sp);
  }
  // คนคุมกด "เล่นตาต่อไป": ปล่อยช่วงที่ค้างไว้ (กดก่อนแอนิเมชันเฉลยจบก็ได้)
  function next(st, now) { if (st.hold !== st.n) return false; st.hold = -1; if (st.at > now) st.at = now; return true; }
  // เล่นอีกรอบในห้องเดิม (ผู้เล่นชุดเดิม ไม่ต้องเข้าห้องใหม่) · g = รุ่นของเกมในห้อง (การเดินเก่าของรุ่นก่อนใช้ไม่ได้)
  function again(st, G, pids, seed, now) { st.seed = seed >>> 0; st.g = (st.g || 0) + 1; start(st, G, pids, now); }
  // moves: อาร์เรย์ยาว N (undefined = ไม่ได้เดิน)
  function resolve(st, G, moves, now) {
    const r = G.resolve(st.gs, moves, mix(st.seed, st.n));
    st.gs = r.gs; st.ev = r.ev || {}; st.n++; st.skip = -1;
    st.at = now + Math.max(0, G.revealMs(st.ev, st.gs) | 0);
    const sp = G.step(st.gs); if (!sp) st.fin = true;
    const w = solo(sp); if (w >= 0) { if (st.lw >= 0 && w !== st.lw) st.at += TURN_GAP; st.lw = w; }
    st.hold = !st.fin && G.hold && G.hold(st.ev, st.gs) ? st.n : -1;
  }
  // อันดับ (แต้มเท่ากันได้อันดับร่วม) · names[i] = ชื่อผู้เล่นตามลำดับ order
  function board(st, G, names) {
    const sc = st.gs ? G.scores(st.gs) : [];
    const rows = (st.order || []).map((_, i) => ({ i, name: names[i] || "?", score: sc[i] || 0 })).sort((a, b) => b.score - a.score || a.i - b.i);
    let rank = 0, prev = null;
    return rows.map((x, k) => { if (x.score !== prev) { rank = k + 1; prev = x.score; } return { ...x, rank }; });
  }
  // ตรวจรูปแบบการเดินทั่วไป: ตัวเลข / ข้อความสั้น / อาร์เรย์ตัวเลขสั้น ๆ (เกมตรวจความหมายเองใน G.valid)
  function shape(m) {
    if (typeof m === "number") return Number.isInteger(m) && Math.abs(m) <= 1e6;
    if (typeof m === "string") return m.length >= 1 && m.length <= 24;
    if (Array.isArray(m)) return m.length <= 12 && m.every(x => Number.isInteger(x) && Math.abs(x) <= 1e6);
    return false;
  }
  return { INTRO, GRACE, TURN_GAP, mix, phase, start, next, again, resolve, board, shape };
})();
if (typeof module === "object" && module.exports) module.exports = PR;
