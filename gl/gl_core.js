// Grand Line Guess · แกนเกมที่ใช้ร่วมกันทั้งเซิร์ฟเวอร์ (_worker.js) และโหมดพรีวิวในเบราว์เซอร์
// ไม่มี DOM / fetch — มีแค่ข้อมูล, QuestionEngine, ScoreEngine และสถานะรอบเล่น (state machine)
// สถานะเป็น JSON ธรรมดา เก็บลง D1 ได้ตรง ๆ
function makeGLCore(DATA) {
  // ---------------- ค่าปรับสมดุลทั้งหมดอยู่ที่นี่ (ห้ามฝังตัวเลขใน UI) ----------------
  const CFG = {
    REWARD: [10e6, 7.5e6, 5e6, 2.5e6],   // ตอบถูกตอนเห็นคำใบ้ 1 / 2 / 3 / ตอนเปิดตัวเลือก
    SPEED_MAX: 3e6, SPEED_FULL: 3, SPEED_ZERO: 15,   // วินาที: ตอบไวกว่า 3 วิได้เต็ม · ช้ากว่า 15 วิไม่ได้
    DIFF_MULT: [1, 1.2, 1.5, 2],          // easy / medium / hard / expert
    COMBO: [[10, 2.5], [5, 2], [3, 1.5]],   // ถูกติดกัน ≥10 x2.5 · ≥5 x2 · ≥3 x1.5
    NO_HINT_BONUS: 3e6, REVENGE_BONUS: 2e6, PERFECT_BONUS: 25e6, HARDCORE_MULT: 1.25,
    BOSS_MULT: 1.5, SPEEDROUND_SPEED_MULT: 2,
    Q_LIMIT: 30, SPEEDROUND_LIMIT: 15, LATE: 2, GRACE: 0.3,   // เวลาต่อข้อ: ปกติ 30 วิ (อ่านคำใบ้ 3 ขั้น + ตัวเลือกทัน) · ด่านความเร็ว 15 วิ
    LIVES: 3, RUSH_MAX: 80, RUSH_TIERS: [[5, [0]], [10, [1]], [20, [2, 1]], [999, [3, 2]]],
    DAILY_N: 10, DAILY_DIFF: [0, 0, 1, 0, 1, 1, 2, 1, 2, 2], STAGE_N: 10, ROOM_N: 10,
    FAST: 1.0, FAST_FLAG: 3,
    MIX: { unseen: 0.6, revenge: 0.25, slow: 0.1, easy: 0.05 },
  };
  const Q = DATA.q, CH = DATA.chars, ISL = DATA.islands, NI = ISL.length, FILM = NI - 1;
  // ด่านในแต่ละเกาะ (สร้างจาก metadata ไม่ต้องเขียนเนื้อหาแยก)
  const STAGE_KINDS = ["famous", "relations", "abilities", "events", "whoami", "speed", "hardchars", "nohint", "expert", "boss"];
  const byIsl = Array.from({ length: NI }, () => []);
  Q.forEach((q, i) => byIsl[q.i].push(i));
  const stagesOf = isl => { const n = byIsl[isl].length; return n >= 150 ? 10 : Math.max(5, Math.min(10, Math.floor(n / 16))); };
  // ด่านที่ k (1-based) ของเกาะที่มี S ด่าน → ประเภทด่าน (ด่านสุดท้ายเป็นบอสเสมอ)
  const stageKind = (isl, k) => { const S = stagesOf(isl); if (k >= S) return "boss"; if (S === 10) return STAGE_KINDS[k - 1]; const pick = ["famous", "whoami", "abilities", "speed", "hardchars", "nohint", "expert", "events"]; return pick[(k - 1) % pick.length]; };
  // ความยากที่ใช้ในแต่ละประเภทด่าน
  const KIND_DIFF = { famous: [0], relations: [0, 1], abilities: [0, 1], events: [1], whoami: [1], speed: [0, 1], hardchars: [1, 2], nohint: [1, 2], expert: [2, 3, 1], boss: [2, 3, 1] };
  const KIND_START_HINT = { nohint: 2 };   // "No Easy Hints": เริ่มที่คำใบ้ 2 (คำใบ้ 1 ที่ง่ายสุดถูกข้าม)

  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };

  // บิตแมปประวัติ (ส่งจากเครื่องผู้เล่น) ↔ Set ของ index คำถาม
  function bitsToSet(b64) { const s = new Set(); if (typeof b64 !== "string" || b64.length > Math.ceil(Q.length / 6) + 8) return s;
    let bin = ""; try { bin = atob(b64); } catch (e) { return s; } for (let i = 0; i < Q.length && (i >> 3) < bin.length; i++) if (bin.charCodeAt(i >> 3) & (1 << (i & 7))) s.add(i); return s; }
  function setToBits(set) { const b = new Uint8Array(Math.ceil(Q.length / 8)); for (const i of set) if (i >= 0 && i < Q.length) b[i >> 3] |= 1 << (i & 7); let t = ""; for (const x of b) t += String.fromCharCode(x); return btoa(t); }

  // ---------------- QuestionEngine ----------------
  // pool ตามสปอยล์: sp = index เกาะสูงสุดที่ผู้เล่นอ่านถึง (NI-1 = ตามทันแล้ว)
  function pool({ isl = -1, sp = NI - 1, film = true, diffs = null }) {
    const src = isl >= 0 ? byIsl[isl] : Q.map((_, i) => i);
    return src.filter(i => { const q = Q[i]; return q.s <= sp && (film || q.f === 0) && (!diffs || diffs.includes(q.d)); });
  }
  // เลือกชุดคำถาม: ตัวละครไม่ซ้ำในรอบ · ผสมใหม่/แก้มือ/ตอบช้า/ข้อง่ายตามสัดส่วน · กำหนด seed ได้ (ชุดเดียวกันทุกคน)
  function pickSet({ count, isl = -1, sp = NI - 1, film = true, diffs = null, seed = 1, hist = null, diffPlan = null, avoidChars = null }) {
    const r = rng(seed), base = pool({ isl, sp, film, diffs: null }), out = [], usedCh = new Set(avoidChars || []), usedQ = new Set();
    const seen = hist && hist.seen || new Set(), slow = hist && hist.slow || new Set(), wrongCh = new Set(hist && hist.wrongCh || []);
    const seenCh = new Set(); for (const i of seen) if (Q[i]) seenCh.add(Q[i].x);   // ตัวละครที่เคยเจอแล้ว (ไม่ว่าจะคำถามแบบไหน)
    const okDiff = (i, k) => { const want = diffPlan ? [diffPlan[k % diffPlan.length]] : diffs; return !want || want.includes(Q[i].d); };
    const metLast = l => seenCh.size ? l.filter(i => !seenCh.has(Q[i].x)).concat(l.filter(i => seenCh.has(Q[i].x))) : l;   // ตัวละครที่ยังไม่เคยเจอมาก่อน
    const sh = metLast(shuffle(base, r)); let revN = 0; const revMax = count <= 5 ? 1 : 2;
    // เกาะที่มีตัวละครน้อยกว่าจำนวนข้อ: เติมจากเกาะก่อนหน้า (ไม่สปอยล์) ก่อนจะยอมให้ตัวละครซ้ำ
    const shX = isl >= 0 ? metLast(shuffle(Q.map((_, i) => i).filter(i => { const q = Q[i]; return q.i !== isl && q.f === 0 && q.s <= Math.min(sp, isl === FILM ? NI - 2 : isl) && (q.i < isl || isl === FILM); }), r)) : [];
    const PASSES = [[sh, 0], [sh, 1], [shX, 0], [shX, 1], [sh, 2]];
    for (let k = 0; k < count; k++) {
      const roll = r(), M = CFG.MIX;
      const buckets = hist ? (roll < M.unseen ? ["fresh", "unseen", "revenge", "slow", "any"] : roll < M.unseen + M.revenge ? ["revenge", "unseen", "slow", "any"] : roll < M.unseen + M.revenge + M.slow ? ["slow", "unseen", "any"] : ["easy", "unseen", "any"]) : ["any"];
      let pick = -1, rev = false;
      for (const b of buckets) {
        for (const [list, pass] of PASSES) {   // 0 = ตรงความยาก + ตัวละครไม่ซ้ำ · 1 = ผ่อนความยาก · (เกาะก่อนหน้า) · 2 = ยอมซ้ำตัวละคร
          for (const i of list) {
            if (usedQ.has(i)) continue; const q = Q[i];
            if (pass < 2 && usedCh.has(q.x)) continue;
            if (pass < 1 && !okDiff(i, k)) continue;
            if (b === "unseen" && seen.has(i)) continue;
            if (b === "fresh" && (seen.has(i) || seenCh.has(q.x))) continue;
            if (b === "revenge" && (revN >= revMax || pass === 2 || !wrongCh.has(q.x) || seen.has(i))) continue;
            if (b === "slow" && !slow.has(i)) continue;
            if (b === "easy" && (q.d !== 0 || pass > 0)) continue;
            pick = i; rev = b === "revenge"; if (rev) revN++; break;
          }
          if (pick >= 0) break;
        }
        if (pick >= 0) break;
      }
      if (pick < 0) break;
      usedQ.add(pick); usedCh.add(Q[pick].x); out.push(rev ? -1 - pick : pick);   // ค่าติดลบ = Revenge
    }
    return diffPlan ? out : shuffle(out, r);   // ตัวละครจากเกาะอื่นกระจายปนในรอบ (ชุดที่มีลำดับความยากคงลำดับไว้)
  }
  const dayIndex = day => Math.floor(Date.parse(day + "T00:00:00Z") / 864e5);
  const dailyIsland = day => dayIndex(day) % (NI - 1);   // หมุนเวียนทุกเกาะ (ไม่รวมภาพยนตร์)
  function dailySet(day, ver) { return pickSet({ count: CFG.DAILY_N, isl: dailyIsland(day), sp: NI - 1, film: false, seed: hashStr("gl-daily|" + day + "|" + ver), diffPlan: CFG.DAILY_DIFF }); }
  const weekIndex = day => Math.floor((dayIndex(day) + 3) / 7);   // สัปดาห์เริ่มวันจันทร์
  const weeklyIsland = day => (weekIndex(day) * 7 + 5) % (NI - 1);
  function stageSet(isl, k, seed, sp, hist) {
    const kind = stageKind(isl, k);
    return pickSet({ count: CFG.STAGE_N, isl, sp, film: true, diffs: KIND_DIFF[kind], seed, hist });
  }

  // ---------------- ScoreEngine ----------------
  const comboOf = streak => { for (const [n, m] of CFG.COMBO) if (streak >= n) return m; return 1; };
  function score({ correct, tier, t, d, streak, mode, kind, revenge, hardcore }) {
    const z = { base: 0, speedBonus: 0, hintPenalty: 0, noHintBonus: 0, difficultyBonus: 0, streakBonus: 0, revengeBonus: 0, bossBonus: 0, total: 0, mult: 1 };
    if (!correct) return z;
    z.base = CFG.REWARD[0]; z.hintPenalty = CFG.REWARD[0] - CFG.REWARD[Math.min(3, tier - 1)];
    const lim = kind === "speed" ? CFG.SPEEDROUND_LIMIT : CFG.SPEED_ZERO;
    const sp = Math.max(0, Math.min(1, (lim - t) / (lim - CFG.SPEED_FULL)));
    z.speedBonus = Math.round(CFG.SPEED_MAX * sp * (kind === "speed" ? CFG.SPEEDROUND_SPEED_MULT : 1) / 1e5) * 1e5;
    if (tier === 1) z.noHintBonus = CFG.NO_HINT_BONUS;
    const sub = z.base - z.hintPenalty + z.speedBonus + z.noHintBonus;
    z.difficultyBonus = Math.round(sub * (CFG.DIFF_MULT[d] - 1) / 1e5) * 1e5;
    if (kind === "boss") z.bossBonus = Math.round((sub + z.difficultyBonus) * (CFG.BOSS_MULT - 1) / 1e5) * 1e5;
    if (hardcore) z.bossBonus += Math.round((sub + z.difficultyBonus) * (CFG.HARDCORE_MULT - 1) / 1e5) * 1e5;
    z.mult = comboOf(streak);
    z.streakBonus = Math.round((sub + z.difficultyBonus + z.bossBonus) * (z.mult - 1) / 1e5) * 1e5;
    if (revenge) z.revengeBonus = CFG.REVENGE_BONUS;
    z.total = sub + z.difficultyBonus + z.bossBonus + z.streakBonus + z.revengeBonus;
    return z;
  }

  // ---------------- สถานะรอบเล่น ----------------
  // mode: daily | journey | rush | room | weekly ; kind: ประเภทด่าน (journey)
  function newState(o) {
    return { v: 1, mode: o.mode, kind: o.kind || null, isl: o.isl ?? -1, stage: o.stage || 0, day: o.day || null, sp: o.sp ?? NI - 1, film: o.film !== false,
      qs: o.qs || [], k: -1, tier: 0, known: false, typed: !!o.hardcore, hardcore: !!o.hardcore, issued: 0, answered: true, res: [], lives: o.mode === "rush" ? CFG.LIVES : null,
      streak: 0, best: 0, bounty: 0, seed: o.seed >>> 0, hist: o.histBits || null, usedCh: [], startHint: KIND_START_HINT[o.kind] || 1 };
  }
  const qOf = st => { const v = st.qs[st.k]; return v < 0 ? -1 - v : v; };
  const isRev = st => st.qs[st.k] < 0;
  const limitOf = st => st.kind === "speed" ? CFG.SPEEDROUND_LIMIT : CFG.Q_LIMIT;
  // Rush: เลือกข้อถัดไปตอนนี้เลย (ยากขึ้นเรื่อย ๆ)
  function rushNextQ(st) {
    const k = st.qs.length; let diffs = [3, 2];
    for (const [n, d] of CFG.RUSH_TIERS) if (k < n) { diffs = d; break; }
    const hist = st.hist ? { seen: bitsToSet(st.hist.seen), slow: bitsToSet(st.hist.slow), wrongCh: st.hist.wrongCh || [] } : null;
    const used = new Set(st.qs.map(v => v < 0 ? -1 - v : v));
    const recent = st.qs.slice(-25).map(v => Q[v < 0 ? -1 - v : v].x);
    const cand = pickSet({ count: 1, sp: st.sp, film: st.film, diffs, seed: (st.seed ^ Math.imul(k + 1, 2654435761)) >>> 0, hist, avoidChars: recent });
    let q = cand[0];
    if (q === undefined || used.has(q < 0 ? -1 - q : q)) { const p = pool({ sp: st.sp, film: st.film }).filter(i => !used.has(i)); q = p.length ? p[Math.floor(rng(st.seed + k)() * p.length)] : undefined; }
    if (q !== undefined) st.qs.push(q);
  }
  const total = st => st.mode === "rush" ? null : st.qs.length;
  function canNext(st) { if (st.mode === "rush") return st.lives > 0 && st.qs.length < CFG.RUSH_MAX; return st.k < st.qs.length - 1; }
  function next(st, now) {
    if (!st.answered) return { err: "not_answered" };
    if (!canNext(st)) return { err: "finished" };
    if (st.mode === "rush" && st.k >= st.qs.length - 1) rushNextQ(st);
    if (st.k >= st.qs.length - 1) return { err: "finished" };
    st.k++; st.tier = st.startHint; st.known = false; st.issued = now; st.answered = false;
    st.perm = shuffle([0, 1, 2, 3], rng((st.seed ^ Math.imul(st.k + 7, 2246822519)) >>> 0));   // สลับตำแหน่งตัวเลือกต่อผู้เล่น (บอกกันว่า "ข้อ B" ไม่ได้)
    return { q: out(st, now) };
  }
  function hint(st, now) {
    if (st.answered) return { err: "no_question" };
    if (st.tier >= 4) return { err: "no_more" };
    st.tier++; if (st.tier === 4) st.known = true;   // หลังคำใบ้ 3 = เปิดตัวเลือก (รางวัลขั้นต่ำ)
    return { q: out(st, now) };
  }
  function know(st, now) { if (st.answered) return { err: "no_question" }; st.known = true; st.typed = false; return { q: out(st, now) }; }
  function nameOf(ci) { const c = CH[ci]; return { th: c.th, en: c.en }; }
  // ส่วนที่ส่งให้ผู้เล่น: เฉพาะคำใบ้ที่เปิดแล้ว · ไม่มีเฉลย · ไม่มี ID คำถาม
  function out(st, now) {
    const qi = qOf(st), q = Q[qi], shown = Math.min(3, st.tier);
    const hints = []; for (let h = st.startHint - 1; h < shown; h++) hints.push(q.h[h]);
    const o = { k: st.k, n: total(st), mode: st.mode, kind: st.kind, tier: st.tier, startHint: st.startHint, hints, d: q.d, film: q.f, isl: q.i, revenge: isRev(st),
      potential: CFG.REWARD[Math.min(3, st.tier - 1)], lives: st.lives, streak: st.streak, bounty: st.bounty, limit: limitOf(st), left: Math.max(0, limitOf(st) - (now - st.issued) / 1000) };
    if (st.known) o.choices = (st.perm || [0, 1, 2, 3]).map(j => nameOf(q.o[j]));
    if (st.tier >= 4) o.profile = q.p;
    return o;
  }
  // ตอบ: choice = 0..3 (ตัวเลือก) หรือ char = index ตัวละคร (โหมดพิมพ์) · why = "timeout" | "away"
  function answer(st, { choice = null, char = null, why = null } = {}, now) {
    if (st.answered) return { err: "no_question" };
    const qi = qOf(st), q = Q[qi], t = (now - st.issued) / 1000, tAdj = Math.max(0, t - CFG.GRACE), late = t > limitOf(st) + CFG.LATE;
    let ok = false, w = "timeout";
    const typed = st.hardcore && !st.known && Number.isInteger(char);
    if (!late && why !== "away") {
      if (typed) { ok = char === q.x; w = ok ? "ok" : "wrong"; }
      else if (st.known && Number.isInteger(choice) && choice >= 0 && choice < 4) { ok = (st.perm || [0, 1, 2, 3])[choice] === q.c; w = ok ? "ok" : "wrong"; }
    } else if (why === "away") w = "away";
    st.streak = ok ? st.streak + 1 : 0; st.best = Math.max(st.best, st.streak);
    const z = score({ correct: ok, tier: st.tier, t: tAdj, d: q.d, streak: st.streak, mode: st.mode, kind: st.kind, revenge: isRev(st) && ok, hardcore: typed && ok });
    st.bounty += z.total;
    if (st.mode === "rush" && !ok) st.lives = Math.max(0, st.lives - 1);
    st.res.push({ q: qi, ok, why: w, tier: st.tier, t: Math.round(Math.min(limitOf(st), tAdj) * 100) / 100, pts: z.total, rev: isRev(st), fast: ok && t < CFG.FAST, x: q.x, d: q.d, typed });
    st.answered = true;
    const last = !canNext(st);
    return { ok, why: w, correct: (st.perm || [0, 1, 2, 3]).indexOf(q.c), char: { i: q.x, ...nameOf(q.x) }, profile: q.p, fact: q.h[2], breakdown: z, bounty: st.bounty, streak: st.streak, lives: st.lives, last, revenge: isRev(st) };
  }
  function final(st) {
    const res = st.res, ok = res.filter(r => r.ok).length, n = res.length, times = res.filter(r => r.ok).map(r => r.t);
    const perfect = st.mode !== "rush" && n > 0 && ok === n;
    let bounty = st.bounty; if (perfect) bounty += CFG.PERFECT_BONUS;
    return { mode: st.mode, kind: st.kind, isl: st.isl, stage: st.stage, day: st.day, bounty, perfect, perfectBonus: perfect ? CFG.PERFECT_BONUS : 0, ok, n, bestStreak: st.best,
      hints: res.reduce((a, r) => a + Math.max(0, r.tier - st.startHint), 0), fastest: times.length ? Math.min(...times) : null,
      avg: n ? Math.round(res.reduce((a, r) => a + r.t, 0) / n * 10) / 10 : null, ms: Math.round(res.reduce((a, r) => a + r.t, 0) * 1000),
      flag: res.filter(r => r.fast).length >= CFG.FAST_FLAG,
      res: res.map(r => ({ id: Q[r.q].id, i: r.q, ok: r.ok, why: r.why, tier: r.tier, t: r.t, pts: r.pts, rev: r.rev, x: r.x, d: r.d, isl: Q[r.q].i, name: nameOf(r.x) })) };
  }
  // ตรวจชื่อที่พิมพ์ (Hardcore): ไม่สนเครื่องหมาย/ช่องว่าง/ตัวพิมพ์
  const norm = s => String(s || "").toLowerCase().normalize("NFKC").replace(/[\s.\-'’"`,()_]/g, "");
  const ALIAS = new Map(), AMB = new Set();
  CH.forEach((c, i) => (c.al || [c.en, c.th]).forEach(a => { const k = norm(a); if (k.length < 3) return; if (ALIAS.has(k) && ALIAS.get(k) !== i) AMB.add(k); else ALIAS.set(k, i); }));
  AMB.forEach(k => ALIAS.delete(k));   // ชื่อย่อที่ซ้ำหลายตัวละคร (เช่น "Monkey") ใช้ไม่ได้
  const matchName = s => { const k = norm(s); return ALIAS.has(k) ? ALIAS.get(k) : -1; };

  return { CFG, Q, CH, ISL, NI, FILM, STAGE_KINDS, byIsl, stagesOf, stageKind, pool, pickSet, dailySet, dailyIsland, weeklyIsland, weekIndex, stageSet, score, comboOf,
    newState, next, hint, know, answer, final, out, rng, hashStr, bitsToSet, setToBits, matchName, dayIndex };
}
