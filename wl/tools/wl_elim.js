// WHO LIED? · หาคู่หลักฐานที่ "ตัดทุกคนยกเว้นคนร้ายออกได้" (คนร้ายเป็นผู้เล่นเสมอ → คู่นี้พิสูจน์ได้โดยการตัดออก)
// คู่แบบนี้ต้องอยู่ใน answers (จำกัดจำนวนผู้เล่นด้วย n) หรือแก้หลักฐานไม่ให้ clears กว้างเกินไป · รัน: node wl/tools/wl_elim.js [caseId]
const { engine } = require("./wl_cases_load.js");
const only = process.argv[2], WL = engine(only || undefined);
let found = 0;
for (const c of WL.CASES.filter(c => c.ready && (!only || c.id === only))) {
  for (let N = c.min; N <= c.max; N++) {
    const sl = WL.SLOTS.slice(0, N), need = sl.filter(s => s !== c.culprit), ev = c.evidence.filter(e => sl.includes(e.holder));
    for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length; j++) {
      const cl = new Set([...(ev[i].clears || []), ...(ev[j].clears || [])]);
      if (!need.every(s => cl.has(s))) continue;
      const k = [ev[i].id, ev[j].id].sort().join("+"), acc = c.answers.some(a => a.pair.slice().sort().join("+") === k && (!a.n || a.n.includes(N)));
      if (!acc) { found++; console.log(`${c.id} N=${N}: ${k} ตัดทุกคนยกเว้น ${c.culprit} ได้ แต่ไม่อยู่ใน answers`); }
    }
  }
}
console.log(found ? `❌ ${found} คู่` : "✅ ไม่มีคู่ที่พิสูจน์ด้วยการตัดออกแต่ไม่ถูกยอมรับ"); process.exitCode = found ? 1 : 0;
