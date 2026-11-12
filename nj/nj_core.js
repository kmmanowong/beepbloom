// NINJA QUIZ · แกนเกม (ใช้ร่วมทั้งเซิร์ฟเวอร์ _worker.js และโหมดพรีวิวในเบราว์เซอร์)
// ไม่มี DOM / fetch — มีแค่คลังคำถาม ตัวคัดโจทย์ ตัวคิดคะแนน และสถานะรอบเล่น (JSON ธรรมดา เก็บลง D1 ได้)
// DATA = { ver, arcs: [[th, en, จุดสปอยล์]], cats: [...],
//          q: [[id, ชุด, กลุ่มเนื้อหา, ชนิด, ยาก1-4, จุดสปอยล์1-6, สื่อ(0 หลัก/1 ฟิลเลอร์/2 มูฟวี่), อาร์ก, หมวด, [โจทย์ th,en], [[ตัวเลือก th,en]×4], เฉลย, [[คำใบ้ th,en]...], [คำอธิบาย th,en]]] }
function makeNJCore(DATA) {
  // ---------------- ค่าปรับสมดุล (แยกจาก UI) ----------------
  const CFG = {
    BASE: 100, D_MULT: { 1: 1, 2: 1.2, 3: 1.5, 4: 2 },              // ยากกว่าได้มากกว่า
    HINT_COST: 0.25,                                                // เปิดคำใบ้แต่ละขั้น −25% ของคะแนนข้อ (สูงสุด 3 ขั้น)
    SPEED_MAX: 50, SPEED_FULL: 5, SPEED_ZERO: 18,                  // ตอบใน 5 วิ +50 เต็ม · ช้ากว่า 18 วิไม่ได้โบนัส
    STREAK_EVERY: 5, STREAK_BONUS: 200, PERFECT_BONUS: 500,
    Q_LIMIT: 30, LONG_LIMIT: 40, LATE: 2, GRACE: 0.3,               // 30 วิ/ข้อ · ข้อที่ตัวเลือกยาว 40 วิ
    RUSH_SECS: 60, RUSH_PENALTY: 5, RUSH_MAX_Q: 60,                // ชูริเคนรัช 60 วิ · ผิดหัก 5 วิ
    LIVES: 3, SURV_MAX_Q: 80, SURV_STEP: 4,                         // เอาตัวรอด: 3 ชีวิต · ยากขึ้นทุก 4 ข้อ
    N: 10, FAST: 1.5, FAST_FLAG: 4,                                 // ตอบไวกว่า 1.5 วิ ≥ 4 ข้อ = ธงตรวจสอบ
    MIX: { unseen: 0.6, revenge: 0.25 },
    DAILY_D: [1, 1, 2, 2, 2, 3, 3, 3, 4, 4],
  };
  const LONG = new Set(["cause", "outcome", "scene", "fact", "odd"]);
  const Q = DATA.q.map((a, i) => ({ i, id: a[0], set: a[1], g: a[2], ty: a[3], d: a[4], cp: a[5], md: a[6], arc: a[7], cat: a[8], q: a[9], ch: a[10], c: a[11], h: a[12], x: a[13] }));
  const byId = new Map(Q.map(x => [x.id, x.i]));
  const ARCS = DATA.arcs, CATS = DATA.cats, NARC = ARCS.length;
  const byArc = Array.from({ length: NARC }, () => []); for (const x of Q) if (x.arc >= 0) byArc[x.arc].push(x.i);

  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  function bitsToSet(b64) { const s = new Set(); if (typeof b64 !== "string" || b64.length > Math.ceil(Q.length / 6) + 8) return s;
    let bin = ""; try { bin = atob(b64); } catch (e) { return s; } for (let i = 0; i < Q.length && (i >> 3) < bin.length; i++) if (bin.charCodeAt(i >> 3) & (1 << (i & 7))) s.add(i); return s; }
  function setToBits(set) { const b = new Uint8Array(Math.ceil(Q.length / 8)); for (const i of set) if (i >= 0 && i < Q.length) b[i >> 3] |= 1 << (i & 7); let t = ""; for (const x of b) t += String.fromCharCode(x); return btoa(t); }
  const dayIndex = day => Math.floor(Date.parse(day + "T00:00:00Z") / 864e5);
  const limitOfQ = x => LONG.has(x.ty) ? CFG.LONG_LIMIT : CFG.Q_LIMIT;

  // ---------------- ตัวกรอง ----------------
  // f = { cp: 1..6 (ดูถึงไหน), md: [0,1,2] (สื่อที่เปิด), cat: -1|0..7, d: 0|1..4, arc: -1|0..24, short: true = ตัดข้อตัวเลือกยาว }
  function normF(f) {
    f = f || {};
    const cp = Number.isInteger(f.cp) && f.cp >= 1 && f.cp <= 6 ? f.cp : 6;
    let md = Array.isArray(f.md) ? [...new Set(f.md.filter(m => m === 0 || m === 1 || m === 2))] : [0];
    if (!md.length) md = [0];
    const cat = Number.isInteger(f.cat) && f.cat >= 0 && f.cat < CATS.length ? f.cat : -1;
    if (cat >= 0 && CATS[cat] === "filler" && !md.includes(1)) md.push(1);
    if (cat >= 0 && CATS[cat] === "movie" && !md.includes(2)) md.push(2);
    const d = Number.isInteger(f.d) && f.d >= 1 && f.d <= 4 ? f.d : 0;
    const arc = Number.isInteger(f.arc) && f.arc >= 0 && f.arc < NARC ? f.arc : -1;
    return { cp, md: md.sort(), cat, d, arc, short: !!f.short };
  }
  function poolOf(f) {
    f = normF(f);
    const base = f.arc >= 0 ? byArc[f.arc].map(i => Q[i]) : Q;
    return base.filter(x => (f.arc >= 0 || x.cp <= f.cp) && f.md.includes(x.md) && (f.cat < 0 || x.cat === f.cat) && (!f.d || x.d === f.d) && (!f.short || !LONG.has(x.ty))).map(x => x.i);
  }
  const countOf = f => poolOf(f).length;

  // ---------------- ตัวคัดโจทย์ ----------------
  // ไม่ซ้ำกลุ่มเนื้อหาในรอบเดียว (เหตุการณ์/หัวข้อเดียวกันถามคนละมุม) · ผสม ใหม่/เคยผิด · plan = ระดับยากที่อยากได้ตามลำดับ
  function makeQ(i, r) { const o = shuffle([0, 1, 2, 3], r); return { i, o, c: o.indexOf(Q[i].c) }; }
  function pickSet({ pool, count = CFG.N, seed = 1, hist = null, plan = null, usedG = null, perG = 1 }) {
    const r = rng(seed), sh = shuffle(pool, r), out = [], used = new Set(), gs = new Map();
    for (const g of usedG || []) gs.set(g, (gs.get(g) || 0) + 1);
    const seen = hist && hist.seen || new Set(), wrong = hist && hist.wrong || new Set();
    for (let k = 0; out.length < count && k < count * 3; k++) {
      const roll = r(), M = CFG.MIX;
      const buckets = hist ? (roll < M.unseen ? ["unseen", "any"] : roll < M.unseen + M.revenge ? ["wrong", "unseen", "any"] : ["any"]) : ["any"];
      const want = plan ? plan[out.length % plan.length] : 0;
      let q = null;
      for (const pass of want ? [0, 1, 2] : [2]) {          // 0 = ระดับตรง · 1 = ห่าง 1 ระดับ · 2 = ระดับไหนก็ได้
        for (const b of buckets) {
          for (const i of sh) {
            if (used.has(i) || (gs.get(Q[i].g) || 0) >= perG) continue;
            if (pass === 0 && Q[i].d !== want) continue;
            if (pass === 1 && Math.abs(Q[i].d - want) > 1) continue;
            if (b === "unseen" && seen.has(i)) continue;
            if (b === "wrong" && !wrong.has(i)) continue;
            q = makeQ(i, r); break;
          }
          if (q) break;
        }
        if (q) break;
      }
      if (!q) break;
      used.add(q.i); gs.set(Q[q.i].g, (gs.get(Q[q.i].g) || 0) + 1); out.push(q);
    }
    return out;
  }
  // ชุดทั่วไป: ไม่ซ้ำกลุ่มก่อน ถ้าคลังเล็กเกินค่อยยอมให้กลุ่มละ 2 ข้อ (คนละมุม)
  function pickSmart(o) { let s = pickSet(o); if (s.length < (o.count || CFG.N)) { const s2 = pickSet({ ...o, perG: 2 }); if (s2.length > s.length) s = s2; } return s; }
  // ภารกิจประจำวัน: ทุกคนได้ชุดเดียวกัน · เนื้อเรื่องหลักทั้งหมด · ง่าย→ยาก · หลายหมวด
  function dailySet(day, ver) {
    const r = rng(hashStr("nj-daily|" + day + "|" + ver)), pool = poolOf({ cp: 6, md: [0] });
    const out = [], gs = new Set(), cats = new Map();
    for (const want of CFG.DAILY_D) {
      const sh = shuffle(pool, r);
      let pick = null;
      for (const pass of [0, 1, 2]) {
        for (const i of sh) {
          const x = Q[i]; if (gs.has(x.g) || out.some(q => q.i === i)) continue;
          if (x.d !== want && pass < 2) continue;
          if (pass === 0 && (cats.get(x.cat) || 0) >= 3) continue;        // ไม่ให้หมวดเดียวกินทั้งชุด
          pick = i; break;
        }
        if (pick != null) break;
      }
      if (pick == null) break;
      gs.add(Q[pick].g); cats.set(Q[pick].cat, (cats.get(Q[pick].cat) || 0) + 1); out.push(makeQ(pick, r));
    }
    return out;
  }
  function arcSet(arc, seed, hist) {   // ด่านเนื้อเรื่อง: เหตุการณ์ละไม่เกิน 2 ข้อ (ด่านที่เหตุการณ์น้อยยอมให้ 3)
    const o = { pool: poolOf({ arc }), seed, hist, perG: 2, plan: [1, 2, 2, 3, 2, 3, 3, 4, 3, 4] };
    let s = pickSet(o); if (s.length < CFG.N) s = pickSet({ ...o, perG: 3 }); return s;
  }
  function reviewSet(ids, seed) {
    const pool = [...new Set((ids || []).map(id => byId.get(id)).filter(i => i != null))];
    return pickSet({ pool, seed, count: Math.min(CFG.N, pool.length), perG: 99 });   // ข้อที่เคยพลาดของผู้เล่นเอง: ซ้ำเรื่องได้
  }

  // ---------------- ScoreEngine ----------------
  function score({ correct, d, t, hints, streak }) {
    const z = { base: 0, diffBonus: 0, hintPenalty: 0, speedBonus: 0, streakBonus: 0, total: 0 };
    if (!correct) return z;
    z.base = CFG.BASE; z.diffBonus = Math.round(CFG.BASE * ((CFG.D_MULT[d] || 1) - 1));
    if (hints) z.hintPenalty = Math.round((z.base + z.diffBonus) * Math.min(0.75, CFG.HINT_COST * hints));
    const sp = Math.max(0, Math.min(1, (CFG.SPEED_ZERO - t) / (CFG.SPEED_ZERO - CFG.SPEED_FULL)));
    z.speedBonus = Math.round(CFG.SPEED_MAX * sp / 5) * 5;
    if (streak > 0 && streak % CFG.STREAK_EVERY === 0) z.streakBonus = CFG.STREAK_BONUS;
    z.total = z.base + z.diffBonus - z.hintPenalty + z.speedBonus + z.streakBonus;
    return z;
  }

  // ---------------- สถานะรอบเล่น ----------------
  // mode: daily | path | practice | rush | survive | review | room
  function newState(o) {
    return { v: 1, mode: o.mode, f: normF(o.f), arc: Number.isInteger(o.arc) ? o.arc : -1, day: o.day || null, qs: o.qs || [], k: -1, hints: 0, issued: 0, answered: true,
      res: [], streak: 0, best: 0, score: 0, lives: o.mode === "survive" ? CFG.LIVES : null, seed: o.seed >>> 0, started: 0, deadline: 0, hist: o.histBits || null };
  }
  const endless = st => st.mode === "rush" || st.mode === "survive";
  const isRush = st => st.mode === "rush";
  function genNext(st) {
    const k = st.qs.length, usedG = st.qs.map(q => Q[q.i].g);
    const hist = st.hist ? { seen: bitsToSet(st.hist.seen), wrong: bitsToSet(st.hist.wrong) } : null;
    const f = { ...st.f, short: isRush(st) };
    let pool = poolOf(f);
    if (isRush(st)) pool = pool.filter(i => Q[i].d <= 3);
    const want = st.mode === "survive" ? Math.min(4, 1 + Math.floor(k / CFG.SURV_STEP)) : (k < 6 ? 1 + (k % 2) : 2 + (k % 2));
    const seed = (st.seed ^ Math.imul(k + 1, 2654435761)) >>> 0;
    let q = pickSet({ pool, count: 1, seed, hist, plan: [want], usedG })[0];
    if (!q) q = pickSet({ pool, count: 1, seed, plan: [want] })[0];       // คลังหมดกลุ่มแล้ว: ยอมซ้ำกลุ่มได้
    if (q && st.qs.some(x => x.i === q.i)) q = null;
    if (q) st.qs.push(q);
  }
  const total = st => endless(st) ? null : st.qs.length;
  const timeLeft = (st, now) => Math.max(0, (st.deadline - now) / 1000);
  function canNext(st, now) {
    if (isRush(st)) return timeLeft(st, now) > 0.5 && st.qs.length < CFG.RUSH_MAX_Q;
    if (st.mode === "survive") return st.lives > 0 && st.qs.length < CFG.SURV_MAX_Q;
    return st.k < st.qs.length - 1;
  }
  function next(st, now) {
    if (!st.answered) return { err: "not_answered" };
    if (isRush(st) && !st.started) { st.started = now; st.deadline = now + CFG.RUSH_SECS * 1000; }
    if (!canNext(st, now)) return { err: "finished" };
    if (endless(st) && st.k >= st.qs.length - 1) genNext(st);
    if (st.k >= st.qs.length - 1) return { err: "finished" };
    st.k++; st.hints = 0; st.issued = now; st.answered = false;
    if (!st.started) st.started = now;
    return { q: out(st, now) };
  }
  // คำใบ้ทีละขั้น (สูงสุดเท่าที่ข้อนั้นมี) · แต่ละขั้นลดคะแนน
  function hint(st, now) {
    if (st.answered) return { err: "no_question" };
    const x = Q[st.qs[st.k].i];
    if (st.hints >= x.h.length) return { err: "no_more" };
    st.hints++;
    return { q: out(st, now) };
  }
  const limitOf = (st, q) => limitOfQ(Q[q.i]);
  // ส่วนที่ส่งให้ผู้เล่น: โจทย์ + ตัวเลือก (สลับลำดับแล้ว) + คำใบ้ที่เปิดแล้ว · ไม่มีเฉลย ไม่มี id
  function out(st, now) {
    const q = st.qs[st.k], x = Q[q.i], lim = limitOf(st, q);
    const o = { k: st.k, n: total(st), mode: st.mode, d: x.d, ty: x.ty, cat: x.cat, md: x.md, arc: x.arc, long: LONG.has(x.ty), q: x.q, choices: q.o.map(j => x.ch[j]),
      hints: x.h.slice(0, st.hints), hintMax: x.h.length, streak: st.streak, score: st.score, lives: st.lives };
    const elapsed = (now - st.issued) / 1000;
    if (isRush(st)) { o.limit = CFG.RUSH_SECS; o.left = timeLeft(st, now); }
    else { o.limit = lim; o.left = Math.max(0, lim - elapsed); }
    o.potential = score({ correct: true, d: x.d, t: 99, hints: st.hints, streak: 0 }).total; o.speedMax = CFG.SPEED_MAX;
    return o;
  }
  // บัตรเฉลย (เปิดเผยหลังตอบแล้วเท่านั้น)
  const card = i => { const x = Q[i]; return { id: x.id, d: x.d, cat: x.cat, md: x.md, arc: x.arc, ty: x.ty, q: x.q, a: x.ch[x.c], x: x.x }; };
  function answer(st, { choice = null, why = null } = {}, now) {
    if (st.answered) return { err: "no_question" };
    const q = st.qs[st.k], x = Q[q.i], t = (now - st.issued) / 1000, tAdj = Math.max(0, t - CFG.GRACE);
    const late = isRush(st) ? now > st.deadline + CFG.LATE * 1000 : t > limitOf(st, q) + CFG.LATE;
    let ok = false, w = "timeout";
    if (!late && why !== "away") {
      if (Number.isInteger(choice) && choice >= 0 && choice < 4) { ok = choice === q.c; w = ok ? "ok" : "wrong"; }
    } else if (why === "away") w = "away";
    st.streak = ok ? st.streak + 1 : 0; st.best = Math.max(st.best, st.streak);
    const z = score({ correct: ok, d: x.d, t: tAdj, hints: st.hints, streak: st.streak });
    st.score += z.total;
    if (isRush(st) && !ok && w === "wrong") st.deadline -= CFG.RUSH_PENALTY * 1000;
    if (st.mode === "survive" && !ok) st.lives = Math.max(0, st.lives - 1);
    st.res.push({ i: q.i, ok, why: w, t: Math.round(Math.min(isRush(st) ? 99 : limitOf(st, q), tAdj) * 100) / 100, pts: z.total, hints: st.hints, fast: ok && t < CFG.FAST });
    st.answered = true;
    const last = !canNext(st, now);
    return { ok, why: w, correct: q.c, card: card(q.i), breakdown: z, score: st.score, streak: st.streak, lives: st.lives, last,
      left: isRush(st) ? timeLeft(st, now) : null, penalty: isRush(st) && w === "wrong" ? CFG.RUSH_PENALTY : 0 };
  }
  function final(st) {
    const res = st.res, ok = res.filter(r => r.ok).length, n = res.length, times = res.filter(r => r.ok).map(r => r.t);
    const perfect = !endless(st) && n > 0 && ok === n;
    const tot = st.score + (perfect ? CFG.PERFECT_BONUS : 0);
    return { mode: st.mode, arc: st.arc, day: st.day, f: st.f, score: tot, perfect, perfectBonus: perfect ? CFG.PERFECT_BONUS : 0, ok, n, bestStreak: st.best, lives: st.lives,
      acc: n ? Math.round(100 * ok / n) : 0, hints: res.reduce((a, r) => a + r.hints, 0),
      fastest: times.length ? Math.min(...times) : null, avg: n ? Math.round(res.reduce((a, r) => a + r.t, 0) / n * 10) / 10 : null,
      ms: Math.round(res.reduce((a, r) => a + r.t, 0) * 1000), flag: res.filter(r => r.fast).length >= CFG.FAST_FLAG,
      res: res.map(r => ({ id: Q[r.i].id, ok: r.ok, why: r.why, t: r.t, pts: r.pts, hints: r.hints, card: card(r.i) })) };
  }

  return { CFG, LONG, Q, ARCS, CATS, NARC, byId, byArc, normF, poolOf, countOf, pickSet, pickSmart, dailySet, arcSet, reviewSet, makeQ, score, newState, next, hint, answer, final, out, card,
    rng, hashStr, bitsToSet, setToBits, dayIndex, limitOfQ };
}
