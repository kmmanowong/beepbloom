// ตึกสูงแข่งกัน (TOWER RACE) · แกนเกม (ใช้ร่วมเซิร์ฟเวอร์ + หน้าเกม) · ผู้เล่น index 0..N-1
// ทุกรอบมีวัสดุ 3 กอง {f ชั้น, el วัสดุ} · ทุกคนเลือกกองลับ ๆ พร้อมกัน (m = 0–2)
//   กองที่มีคนเลือก k คน: ได้คนละ max(1, f − (k − 1)) ชั้น + วัสดุ 1 ชิ้น · เลือกคนเดียว +1 ชั้น · ไม่เลือก = ไม่ได้อะไร
//   รอบแผ่นดินไหว (ประกาศล่วงหน้า): หลังแจกของ ตึกที่ไม่มีเหล็กเลยเสีย 2 ชั้น
// คะแนน = ชั้น + ชุดวัสดุครบ 4 อย่าง ชุดละ 5 + มีวัสดุชนิดนั้นมากที่สุด (≥ 1 ชิ้น) ชนิดละ 3 (เสมอได้ทุกคน)
function makeTWCore() {
  const CFG = { rounds: [6, 10, 8], ms: 15000, EL: 4, STEEL: 3, quakeLoss: 2, setBonus: 5, majBonus: 3, solo: 1 };
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const opts = raw => { const n = raw && Number.isInteger(raw.rounds) ? raw.rounds : CFG.rounds[2]; return { rounds: Math.max(CFG.rounds[0], Math.min(CFG.rounds[1], n)) }; };
  // กองวัสดุของรอบ: ใหญ่ (4–5) · กลาง (2–3) · เล็ก (1–2) วัสดุไม่ซ้ำกันในรอบ · เรียงสุ่ม
  function piles(seed, r) {
    const R = rng((seed ^ Math.imul(r + 1, 0x85ebca6b)) >>> 0), els = shuffle([0, 1, 2, 3], R);
    return shuffle([{ f: 4 + Math.floor(R() * 2), el: els[0] }, { f: 2 + Math.floor(R() * 2), el: els[1] }, { f: 1 + Math.floor(R() * 2), el: els[2] }], R);
  }
  // แผ่นดินไหว 2 ครั้ง (ไม่ใช่รอบแรก/สุดท้าย) กำหนดจาก seed
  function quakes(seed, n) { const R = rng(seed ^ 0x2545f491), a = Math.max(1, Math.floor(n * 0.35) + Math.floor(R() * 2)), b = Math.min(n - 2, Math.floor(n * 0.7) + Math.floor(R() * 2)); return a === b ? [a] : [a, b]; }
  function init(N, o, seed) {
    const gs = { N, rounds: o.rounds, r: 0, seed: seed >>> 0, f: Array(N).fill(0), el: Array.from({ length: N }, () => [0, 0, 0, 0]), q: quakes(seed >>> 0, o.rounds) };
    gs.p = piles(gs.seed, 0); return gs;
  }
  const step = gs => gs.r >= gs.rounds ? null : { k: "pick", ms: CFG.ms, who: Array.from({ length: gs.N }, (_, i) => i) };
  const valid = (gs, i, m) => m === 0 || m === 1 || m === 2;
  function resolve(g0, moves) {
    const gs = JSON.parse(JSON.stringify(g0)), pick = [[], [], []], gain = Array(gs.N).fill(0), got = Array(gs.N).fill(-1);
    for (let i = 0; i < gs.N; i++) if (valid(gs, i, moves[i])) pick[moves[i]].push(i);
    pick.forEach((ps, k) => { const P = gs.p[k], each = Math.max(1, P.f - (ps.length - 1)) + (ps.length === 1 ? CFG.solo : 0); for (const i of ps) { gs.f[i] += each; gs.el[i][P.el]++; gain[i] = each; got[i] = k; } });
    const quake = gs.q.includes(gs.r), lost = [];
    if (quake) for (let i = 0; i < gs.N; i++) if (!gs.el[i][CFG.STEEL] && gs.f[i] > 0) { const l = Math.min(CFG.quakeLoss, gs.f[i]); gs.f[i] -= l; lost.push([i, l]); }
    const ev = { r: gs.r, piles: gs.p, pick, gain, got, quake, lost };
    gs.r++; if (gs.r < gs.rounds) gs.p = piles(gs.seed, gs.r);
    return { gs, ev };
  }
  // คะแนนรวม (ใช้ทั้งระหว่างเกมและตอนจบ) + รายละเอียด
  function detail(gs) {
    const max = [0, 1, 2, 3].map(e => Math.max(0, ...gs.el.map(x => x[e])));
    return gs.f.map((f, i) => { const sets = Math.min(...gs.el[i]), maj = [0, 1, 2, 3].filter(e => max[e] > 0 && gs.el[i][e] === max[e]).length;
      return { f, sets, maj, total: f + sets * CFG.setBonus + maj * CFG.majBonus }; });
  }
  const scores = gs => detail(gs).map(x => x.total);
  // ข้อมูลเปิดเผยทั้งหมด (ไม่มีข้อมูลลับ) · next = รอบถัดไปมีแผ่นดินไหวไหม
  function view(gs, i, ev) { return { r: gs.r, rounds: gs.rounds, piles: gs.p || [], f: gs.f, el: gs.el, det: detail(gs), quake: gs.q.includes(gs.r), q: gs.q, me: i, ev }; }
  const revealMs = ev => ev.intro ? 3500 : ev.quake ? 6500 : 4800;
  // บอท: ชอบกองใหญ่ แต่สุ่มกระจาย · ก่อนแผ่นดินไหวถ้ายังไม่มีเหล็กอยากได้เหล็ก
  function bot(gs, i, r) {
    const w = gs.p.map(P => P.f + (gs.q.includes(gs.r) && !gs.el[i][CFG.STEEL] && P.el === CFG.STEEL ? 4 : 0) + (gs.el[i][P.el] === 0 ? 1 : 0));
    let x = r() * w.reduce((a, b) => a + b, 0); for (let k = 0; k < 3; k++) { x -= w[k]; if (x <= 0) return k; } return 0;
  }
  return { key: "tw", min: 2, max: 20, CFG, opts, init, step, valid, resolve, view, scores, detail, revealMs, bot };
}
if (typeof module === "object" && module.exports) module.exports = makeTWCore;
