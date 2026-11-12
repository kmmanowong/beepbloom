// Devil Fruit Lab · แกนเกม (ใช้ร่วมกันทั้งเซิร์ฟเวอร์ _worker.js และโหมดพรีวิวในเบราว์เซอร์)
// ไม่มี DOM / fetch — มีแค่ข้อมูล, QuestionEngine, ScoreEngine และสถานะรอบเล่น (JSON ธรรมดา เก็บลง D1 ได้)
function makeDFCore(DATA) {
  // ---------------- ค่าปรับสมดุลทั้งหมด (แยกจาก UI) ----------------
  const CFG = {
    REWARD: [1000, 750, 500, 250],        // ตอบถูกตอนเห็นคำใบ้ 1 / 2 / 3 / ตอนเปิดตัวเลือก (100 / 75 / 50 / 25%)
    SPEED_MAX: 500, SPEED_FULL: 3, SPEED_ZERO: 15,   // Fast bonus: ไวกว่า 3 วิได้เต็ม +500 · ช้ากว่า 15 วิไม่ได้
    NO_HINT_BONUS: 500,                   // ตอบได้โดยไม่เปิดคำใบ้เพิ่ม
    DIFF_MULT: [1, 1, 1.5, 2],            // easy / medium / hard ×1.5 / expert ×2
    STREAK_EVERY: 5, STREAK_BONUS: 1000,  // ถูกติดกันครบทุก 5 ข้อ +1000
    PERFECT_BONUS: 3000, HARDCORE_MULT: 1.25,
    Q_LIMIT: 35, LATE: 2, GRACE: 0.3,   // 35 วิต่อข้อ (โจทย์ระดับเซียนเป็นประโยคยาว + พิมพ์ตอบ Hardcore)
    LIVES: 3, RUSH_MAX: 60, RUSH_TIERS: [[5, [0]], [10, [0, 1]], [18, [1, 2]], [30, [2, 3]], [999, [3, 2]]],
    DAILY_N: 8, DAILY_DIFF: [0, 0, 1, 1, 2, 1, 2, 3], STAGE_N: 10, MODE_N: 10, ROOM_N: 10,
    FAST: 1.2, FAST_FLAG: 3,
    MIX: { unseen: 0.6, revenge: 0.25, slow: 0.1, easy: 0.05 },   // adaptive: ใหม่ 60 / เคยผิด 25 / เคยช้า 10 / ง่าย 5
  };
  const QT = DATA.qt, CATS = DATA.cats, FR = DATA.fruits, Q = DATA.q, NC = CATS.length;
  const T = k => QT.indexOf(k);
  // โหมดที่ล็อกประเภทคำถาม
  const MODE_TYPES = { whoate: [T("f2u"), T("u2f"), T("pair")], power: [T("a2f"), T("f2a"), T("prog")] };
  const byCat = Array.from({ length: NC }, () => []);
  Q.forEach((q, i) => byCat[FR[q.f].cat].push(i));
  const byFruit = Array.from({ length: FR.length }, () => []);
  Q.forEach((q, i) => byFruit[q.f].push(i));
  const stagesOf = c => Math.max(2, Math.min(10, Math.round(byCat[c].length / 40)));
  // ความยากของด่าน k (1-based) ใน S ด่าน: ไล่จากง่ายไปยาก ด่านสุดท้ายเป็นบอส
  function stageDiffs(c, k) { const S = stagesOf(c); if (k >= S) return [3, 2]; const p = (k - 1) / Math.max(1, S - 1); return p < 0.25 ? [0, 1] : p < 0.5 ? [1] : p < 0.75 ? [1, 2] : [2, 3]; }

  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  function bitsToSet(b64) { const s = new Set(); if (typeof b64 !== "string" || b64.length > Math.ceil(Q.length / 6) + 8) return s;
    let bin = ""; try { bin = atob(b64); } catch (e) { return s; } for (let i = 0; i < Q.length && (i >> 3) < bin.length; i++) if (bin.charCodeAt(i >> 3) & (1 << (i & 7))) s.add(i); return s; }
  function setToBits(set) { const b = new Uint8Array(Math.ceil(Q.length / 8)); for (const i of set) if (i >= 0 && i < Q.length) b[i >> 3] |= 1 << (i & 7); let t = ""; for (const x of b) t += String.fromCharCode(x); return btoa(t); }

  // ---------------- QuestionEngine ----------------
  // f = ตัวกรอง: cat (-1 = ทุกหมวด) · sp (สปอยล์สูงสุด 0..2) · film (รวม non-canon) · diffs · types · typed (เฉพาะข้อที่พิมพ์ตอบได้) · verified
  function okF(i, f) { const q = Q[i];
    return (f.cat == null || f.cat < 0 || FR[q.f].cat === f.cat) && q.s <= (f.sp ?? 2) && (f.film !== false || q.n === 0) && (!f.diffs || f.diffs.includes(q.d))
      && (!f.types || f.types.includes(q.t)) && (!f.typed || !!q.a) && (!f.verified || q.v === 1); }
  const pool = f => Q.map((_, i) => i).filter(i => okF(i, f));
  // ชุดคำถาม: ผลไม่ซ้ำในรอบ · ประเภทคำถามหลากหลาย · ผสม ใหม่/เคยผิด/เคยช้า/ง่าย ตามสัดส่วน · seed เดียวกัน = ชุดเดียวกันทุกคน
  function pickSet({ count, seed = 1, hist = null, diffPlan = null, avoidFruits = null, ...f }) {
    const r = rng(seed), base = pool({ ...f, diffs: null }), out = [], usedF = new Set(avoidFruits || []), usedQ = new Set(), usedT = new Map();
    const seen = hist && hist.seen || new Set(), slow = hist && hist.slow || new Set(), wrongF = new Set(hist && hist.wrongF || []);
    const seenF = new Set(); for (const i of seen) if (Q[i]) seenF.add(Q[i].f);
    const want = k => diffPlan ? [diffPlan[k % diffPlan.length]] : f.diffs;
    const okDiff = (i, k) => { const w = want(k); return !w || w.includes(Q[i].d); };
    const nTypes = new Set(base.map(i => Q[i].t)).size;
    const okType = i => (usedT.get(Q[i].t) || 0) < Math.ceil((out.length + 1) / Math.max(1, nTypes));   // กระจายประเภทคำถาม
    const fresh = l => seenF.size ? l.filter(i => !seenF.has(Q[i].f)).concat(l.filter(i => seenF.has(Q[i].f))) : l;
    const sh = fresh(shuffle(base, r)); let revN = 0; const revMax = count <= 5 ? 1 : 2;
    const PASSES = [0, 1, 2, 3];   // 0 = ตรงความยาก+ประเภท+ผลไม่ซ้ำ · 1 = ผ่อนประเภท · 2 = ผ่อนความยาก · 3 = ยอมผลซ้ำ
    for (let k = 0; k < count; k++) {
      const roll = r(), M = CFG.MIX;
      const buckets = hist ? (roll < M.unseen ? ["fresh", "unseen", "revenge", "slow", "any"] : roll < M.unseen + M.revenge ? ["revenge", "unseen", "slow", "any"] : roll < M.unseen + M.revenge + M.slow ? ["slow", "unseen", "any"] : ["easy", "unseen", "any"]) : ["any"];
      let pick = -1, rev = false;
      for (const b of buckets) {
        for (const pass of PASSES) {
          for (const i of sh) {
            if (usedQ.has(i)) continue; const q = Q[i];
            if (pass < 3 && usedF.has(q.f)) continue;
            if (pass < 1 && !okType(i)) continue;
            if (pass < 2 && !okDiff(i, k)) continue;
            if (b === "unseen" && seen.has(i)) continue;
            if (b === "fresh" && (seen.has(i) || seenF.has(q.f))) continue;
            if (b === "revenge" && (revN >= revMax || pass === 3 || !wrongF.has(q.f) || seen.has(i))) continue;
            if (b === "slow" && !slow.has(i)) continue;
            if (b === "easy" && (q.d !== 0 || pass > 1)) continue;
            pick = i; rev = b === "revenge"; if (rev) revN++; break;
          }
          if (pick >= 0) break;
        }
        if (pick >= 0) break;
      }
      if (pick < 0) break;
      usedQ.add(pick); usedF.add(Q[pick].f); usedT.set(Q[pick].t, (usedT.get(Q[pick].t) || 0) + 1); out.push(rev ? -1 - pick : pick);
    }
    return diffPlan ? out : shuffle(out, r);
  }
  const dayIndex = day => Math.floor(Date.parse(day + "T00:00:00Z") / 864e5);
  // Daily Fruit: ชุดเดียวกันทุกคน · เฉพาะแคนนอนที่ไม่สปอยล์ + ข้อมูลที่ตรวจสอบแล้ว
  function dailySet(day, ver) { return pickSet({ count: CFG.DAILY_N, sp: 0, film: false, verified: true, seed: hashStr("df-daily|" + day + "|" + ver), diffPlan: CFG.DAILY_DIFF }); }
  function stageSet(c, k, seed, sp, film, hist) { return pickSet({ count: CFG.STAGE_N, cat: c, sp, film: c === CATS.indexOf("film") ? true : film, diffs: stageDiffs(c, k), seed, hist }); }
  function modeSet(mode, o) {   // whoate / power / hardcore / practice
    const f = { cat: o.cat ?? -1, sp: o.sp, film: o.film, seed: o.seed, hist: o.hist, count: CFG.MODE_N };
    if (mode === "whoate" || mode === "power") f.types = MODE_TYPES[mode];
    if (mode === "hardcore") { f.typed = true; f.diffs = [1, 2, 3]; }
    if (mode === "practice") { if (o.diffs && o.diffs.length) f.diffs = o.diffs; if (o.types && o.types.length) f.types = o.types; if (o.typed) f.typed = true; }
    return pickSet(f);
  }

  // ---------------- ScoreEngine ----------------
  function score({ correct, tier, t, d, streak, hardcore }) {
    const z = { base: 0, hintPenalty: 0, speedBonus: 0, noHintBonus: 0, difficultyBonus: 0, hardcoreBonus: 0, streakBonus: 0, total: 0 };
    if (!correct) return z;
    z.base = CFG.REWARD[0]; z.hintPenalty = CFG.REWARD[0] - CFG.REWARD[Math.min(3, tier - 1)];
    const sp = Math.max(0, Math.min(1, (CFG.SPEED_ZERO - t) / (CFG.SPEED_ZERO - CFG.SPEED_FULL)));
    z.speedBonus = Math.round(CFG.SPEED_MAX * sp / 10) * 10;
    if (tier === 1) z.noHintBonus = CFG.NO_HINT_BONUS;
    const sub = z.base - z.hintPenalty + z.speedBonus + z.noHintBonus;
    z.difficultyBonus = Math.round(sub * (CFG.DIFF_MULT[d] - 1) / 10) * 10;
    if (hardcore) z.hardcoreBonus = Math.round((sub + z.difficultyBonus) * (CFG.HARDCORE_MULT - 1) / 10) * 10;
    if (streak > 0 && streak % CFG.STREAK_EVERY === 0) z.streakBonus = CFG.STREAK_BONUS;
    z.total = sub + z.difficultyBonus + z.hardcoreBonus + z.streakBonus;
    return z;
  }

  // ---------------- สถานะรอบเล่น ----------------
  // mode: daily | journey | rush | whoate | power | hardcore | practice | room
  function newState(o) {
    return { v: 1, mode: o.mode, cat: o.cat ?? -1, stage: o.stage || 0, day: o.day || null, sp: o.sp ?? 2, film: o.film !== false, f: o.f || null,
      qs: o.qs || [], k: -1, tier: 0, known: false, hardcore: !!o.hardcore, issued: 0, answered: true, res: [], lives: o.mode === "rush" ? CFG.LIVES : null,
      streak: 0, best: 0, score: 0, seed: o.seed >>> 0, hist: o.histBits || null };
  }
  const qOf = st => { const v = st.qs[st.k]; return v < 0 ? -1 - v : v; };
  const isRev = st => st.qs[st.k] < 0;
  function rushNextQ(st) {
    const k = st.qs.length; let diffs = [3, 2];
    for (const [n, d] of CFG.RUSH_TIERS) if (k < n) { diffs = d; break; }
    const hist = st.hist ? { seen: bitsToSet(st.hist.seen), slow: bitsToSet(st.hist.slow), wrongF: st.hist.wrongF || [] } : null;
    const used = new Set(st.qs.map(v => v < 0 ? -1 - v : v));
    const recent = st.qs.slice(-30).map(v => Q[v < 0 ? -1 - v : v].f);
    const cand = pickSet({ count: 1, sp: st.sp, film: st.film, cat: st.cat, diffs, seed: (st.seed ^ Math.imul(k + 1, 2654435761)) >>> 0, hist, avoidFruits: recent });
    let q = cand[0];
    if (q === undefined || used.has(q < 0 ? -1 - q : q)) { const p = pool({ sp: st.sp, film: st.film, cat: st.cat }).filter(i => !used.has(i)); q = p.length ? p[Math.floor(rng(st.seed + k)() * p.length)] : undefined; }
    if (q !== undefined) st.qs.push(q);
  }
  const total = st => st.mode === "rush" ? null : st.qs.length;
  function canNext(st) { if (st.mode === "rush") return st.lives > 0 && st.qs.length < CFG.RUSH_MAX; return st.k < st.qs.length - 1; }
  function next(st, now) {
    if (!st.answered) return { err: "not_answered" };
    if (!canNext(st)) return { err: "finished" };
    if (st.mode === "rush" && st.k >= st.qs.length - 1) rushNextQ(st);
    if (st.k >= st.qs.length - 1) return { err: "finished" };
    st.k++; st.tier = 1; st.known = false; st.issued = now; st.answered = false;
    st.perm = shuffle([0, 1, 2, 3], rng((st.seed ^ Math.imul(st.k + 7, 2246822519)) >>> 0));   // สลับตำแหน่งตัวเลือกต่อผู้เล่น
    return { q: out(st, now) };
  }
  function hint(st, now) {
    if (st.answered) return { err: "no_question" };
    if (st.tier >= 4) return { err: "no_more" };
    st.tier++; if (st.tier === 4) st.known = true;   // หลังคำใบ้ 3 = เปิดตัวเลือก (25%)
    return { q: out(st, now) };
  }
  function know(st, now) { if (st.answered) return { err: "no_question" }; st.known = true; return { q: out(st, now) }; }
  // ส่วนที่ส่งให้ผู้เล่น: โจทย์ + คำใบ้ที่เปิดแล้ว · ไม่มีเฉลย · ไม่มี ID คำถาม/ผลไม้
  function out(st, now) {
    const q = Q[qOf(st)], shown = Math.min(3, st.tier);
    const o = { k: st.k, n: total(st), mode: st.mode, tier: st.tier, prompt: q.q, hints: q.h.slice(0, shown), t: QT[q.t], d: q.d, revenge: isRev(st),
      typed: st.hardcore && !!q.a && !st.known, ans: q.a || "", potential: CFG.REWARD[Math.min(3, st.tier - 1)], lives: st.lives, streak: st.streak, score: st.score,
      limit: CFG.Q_LIMIT, left: Math.max(0, CFG.Q_LIMIT - (now - st.issued) / 1000) };
    if (st.known) o.choices = (st.perm || [0, 1, 2, 3]).map(j => q.o[j]);
    return o;
  }
  // บัตรผลไม้ (เปิดเผยหลังตอบแล้วเท่านั้น) → ใช้บันทึก Fruit Dex
  const card = fi => { const f = FR[fi]; return { i: fi, id: f.id, n: f.n, u: DATA.users[f.u], ab: f.ab, st: f.st, cat: f.cat, c: f.c, med: f.med }; };
  // ตอบ: choice = 0..3 · text = ชื่อที่พิมพ์ (Hardcore) · why = "timeout" | "away"
  function answer(st, { choice = null, text = null, why = null } = {}, now) {
    if (st.answered) return { err: "no_question" };
    const qi = qOf(st), q = Q[qi], t = (now - st.issued) / 1000, tAdj = Math.max(0, t - CFG.GRACE), late = t > CFG.Q_LIMIT + CFG.LATE;
    let ok = false, w = "timeout";
    const typed = st.hardcore && !st.known && !!q.a && typeof text === "string";
    if (!late && why !== "away") {
      if (typed) { ok = matchTyped(q, text); w = ok ? "ok" : "wrong"; }
      else if (st.known && Number.isInteger(choice) && choice >= 0 && choice < 4) { ok = (st.perm || [0, 1, 2, 3])[choice] === q.c; w = ok ? "ok" : "wrong"; }
    } else if (why === "away") w = "away";
    st.streak = ok ? st.streak + 1 : 0; st.best = Math.max(st.best, st.streak);
    const z = score({ correct: ok, tier: st.tier, t: tAdj, d: q.d, streak: st.streak, hardcore: typed && ok });
    st.score += z.total;
    if (st.mode === "rush" && !ok) st.lives = Math.max(0, st.lives - 1);
    st.res.push({ q: qi, ok, why: w, tier: st.tier, t: Math.round(Math.min(CFG.Q_LIMIT, tAdj) * 100) / 100, pts: z.total, rev: isRev(st), fast: ok && t < CFG.FAST, f: q.f, d: q.d, typed });
    st.answered = true;
    const last = !canNext(st);
    return { ok, why: w, correct: (st.perm || [0, 1, 2, 3]).indexOf(q.c), answer: q.o[q.c], fruit: card(q.f), breakdown: z, score: st.score, streak: st.streak, lives: st.lives, last, revenge: isRev(st) };
  }
  function final(st) {
    const res = st.res, ok = res.filter(r => r.ok).length, n = res.length, times = res.filter(r => r.ok).map(r => r.t);
    const perfect = st.mode !== "rush" && n > 0 && ok === n;
    const total = st.score + (perfect ? CFG.PERFECT_BONUS : 0);
    return { mode: st.mode, cat: st.cat, stage: st.stage, day: st.day, score: total, perfect, perfectBonus: perfect ? CFG.PERFECT_BONUS : 0, ok, n, bestStreak: st.best,
      acc: n ? Math.round(100 * ok / n) : 0, hints: res.reduce((a, r) => a + Math.max(0, Math.min(3, r.tier) - 1) + (r.tier >= 4 ? 1 : 0), 0),
      fastest: times.length ? Math.min(...times) : null, avg: n ? Math.round(res.reduce((a, r) => a + r.t, 0) / n * 10) / 10 : null,
      ms: Math.round(res.reduce((a, r) => a + r.t, 0) * 1000), flag: res.filter(r => r.fast).length >= CFG.FAST_FLAG,
      res: res.map(r => ({ id: Q[r.q].id, i: r.q, ok: r.ok, why: r.why, tier: r.tier, t: r.t, pts: r.pts, rev: r.rev, f: r.f, d: r.d, typed: r.typed, fruit: card(r.f) })) };
  }
  // ---------------- ตรวจชื่อที่พิมพ์ (Hardcore) ----------------
  const norm = s => String(s || "").toLowerCase().normalize("NFKC").replace(/[\s.\-'’"`,()_—–:/]/g, "");
  function matchTyped(q, text) { const k = norm(text); if (k.length < 3) return false;
    const al = q.a === "f" ? FR[q.x].al : q.a === "u" ? DATA.ual[q.x] : []; return (al || []).includes(k); }

  return { CFG, QT, CATS, FR, Q, NC, MODE_TYPES, byCat, byFruit, stagesOf, stageDiffs, pool, pickSet, dailySet, stageSet, modeSet, score,
    newState, next, hint, know, answer, final, out, card, rng, hashStr, bitsToSet, setToBits, dayIndex, norm, matchTyped };
}
