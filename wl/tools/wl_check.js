// WHO LIED? · ตรวจชุดข้อมูลคดี: node wl/tools/wl_check.js [caseId]
// 1) WL.validate ทุกจำนวนผู้เล่น  2) จำลองเกมทุกขนาด ทุกภาษา: ข้อความต้องแทนชื่อครบ (ไม่มี {X} / undefined)
// 3) Delay Check ต้องมีหมวดที่ใช้ได้อย่างน้อย 1 หมวดในรอบ 1 หรือ 2  4) คู่เฉลยต้องอยู่คนละรอบ/คนละผู้ถือได้ แต่ไม่ใช่ชิ้นเดียวกัน
const { engine } = require("./wl_cases_load.js");
const only = process.argv[2];
let WL; try { WL = engine(only || undefined); } catch (e) { console.log("❌", e.message); process.exit(1); }
let bad = 0;
for (const c of WL.CASES) {
  if (!c.ready || (only && c.id !== only)) continue;
  const v = WL.VAL.get(c.id), oks = Object.keys(v.ok).map(Number);
  console.log(`\n== ${c.id} ${c.code} · ok: ${oks.join(",") || "-"}`);
  for (const e of v.errors) { console.log("  ❌", e); bad++; }
  for (let N = c.min; N <= c.max; N++) {
    if (!v.ok[N]) continue;
    const players = Array.from({ length: N }, (_, i) => ({ pid: "p" + i, name: "P" + i, ch: "CH" + String(i + 1).padStart(2, "0"), ready: true, joined: i }));
    let s = 1; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const st = { code: "TEST00", host: "p0", players, watch: [], caseId: c.id, played: [], g: null };
    const r = WL.act(st, "p0", { act: "start" }, 0, new Map(players.map(p => [p.pid, 0])), rnd);
    if (r.err) { console.log(`  ❌ N=${N} start: ${r.err}`); bad++; continue; }
    const g = st.g, seen = new Map(players.map(p => [p.pid, 1e15]));
    const phases = [["private", 1], ["talk", 3], ["reveal", 3]];
    for (const [ph, rnd2] of phases) {
      g.ph = ph; g.rnd = rnd2; if (ph === "reveal") { g.acc = g.role.indexOf("cul"); g.res = { why: "ok", pair: "E00|E99", accused: g.acc, accRole: "cul", pairOk: false, win: "cul" }; }
      for (const lang of ["th", "en"]) for (let i = 0; i < N; i++) {
        const out = JSON.stringify(WL.view(st, "p" + i, lang, 1e15, seen));
        const m = out.match(/\{[A-L]\}|undefined|"\?"|NaN/);
        if (m) { console.log(`  ❌ N=${N} ${ph} ${lang} seat ${i}: "${m[0]}" near ${out.slice(Math.max(0, m.index - 80), m.index + 40)}`); bad++; break; }
      }
    }
    // Delay Check: ต้องมีหมวดที่ใช้ได้ในรอบ 1 หรือ 2 (ไม่บังคับทุกหมวด)
    const ev = c.evidence.filter(e => WL.SLOTS.indexOf(e.holder) < N), inv = s2 => s2 !== c.culprit && !(N >= 9 && s2 === c.acc);
    const usable = [1, 2].some(r2 => ev.some(e => e.r === r2 && inv(e.holder)));
    if (!usable) { console.log(`  ❌ N=${N}: no Delay Check target`); bad++; }
  }
  for (const a of c.answers) if (a.pair[0] === a.pair[1]) { console.log("  ❌ answer pair uses one piece twice"); bad++; }
  console.log(`  evidence ${c.evidence.length} · answers ${c.answers.map(a => a.pair.join("+")).join(", ")} · culprit ${c.culprit} · accomplice ${c.acc}`);
}
console.log(bad ? `\n❌ ${bad} ปัญหา` : "\n✅ ผ่าน"); process.exitCode = bad ? 1 : 0;
