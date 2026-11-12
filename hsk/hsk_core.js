// NEW HSK Vocab Quiz · แกนเกม (ใช้ร่วมทั้งเซิร์ฟเวอร์ _worker.js และโหมดพรีวิวในเบราว์เซอร์)
// ไม่มี DOM / fetch — มีแค่คำศัพท์, ตัวสร้างโจทย์, ตัวคิดคะแนน และสถานะรอบเล่น (JSON ธรรมดา เก็บลง D1 ได้)
// DATA = { ver, w: [[id, lv(1–7; 7 = 7–9), คำ, พินอิน, ไทย, อังกฤษ, [คำแปรรูป], ชนิดคำ|0], ...] }
function makeHSKCore(DATA) {
  // ---------------- ค่าปรับสมดุล (แยกจาก UI) ----------------
  const CFG = {
    BASE: 100, LV_MULT: { 1: 1, 2: 1.1, 3: 1.25, 4: 1.4, 5: 1.6, 6: 1.8, 7: 2.2 },   // ระดับสูงได้คะแนนมากกว่า
    SPEED_MAX: 50, SPEED_FULL: 2, SPEED_ZERO: 10,
    HINT_MULT: 0.5,                                                                // ตัวช่วย 50:50 ได้คะแนนครึ่งเดียว
    STREAK_EVERY: 5, STREAK_BONUS: 200, PERFECT_BONUS: 500,
    Q_LIMIT: 20, LATE: 2, GRACE: 0.3,
    SPEED_SECS: 60, SPEED_PENALTY: 5, SPEED_MAX_Q: 80,
    N: 10, UNIT: 20, FAST: 1.2, FAST_FLAG: 4,
    MIX: { unseen: 0.6, revenge: 0.25 },
    DAILY_TYPES: ["m", "m", "w", "r", "m", "w", "r", "m", "w", "r"],
  };
  const TYPES = ["m", "w", "r", "l"];   // m = คำ→ความหมาย · w = ความหมาย→คำ · r = คำ→พินอิน · l = ฟังเสียง→คำ (ไม่ใช้ในโหมดจัดอันดับ)
  const LVS = [1, 2, 3, 4, 5, 6, 7];
  const W = DATA.w.map((a, i) => ({ i, id: a[0], lv: a[1], w: a[2], p: a[3], th: a[4], en: a[5], alt: a[6] || [], tag: a[7] || "" }));
  const byId = new Map(W.map(x => [x.id, x.i]));
  const byLv = {}; for (const L of LVS) byLv[L] = [];
  for (const x of W) if (byLv[x.lv]) byLv[x.lv].push(x.i);
  const senses = s => String(s || "").toLowerCase().split(/[;；,，]/).map(t => t.replace(/\(.*?\)|（.*?）/g, "").replace(/^(to|a|an|the|v\.|n\.|adj\.|adv\.)\s+/g, "").replace(/^(to|a|an|the)\s+/, "").trim()).filter(t => t.length > 1);
  const SENSE = W.map(x => new Set([...senses(x.th), ...senses(x.en)]));
  // พินอินไม่มีวรรณยุกต์ (ใช้หาตัวหลอกที่เสียงคล้าย) และจำนวนพยางค์โดยประมาณ (= จำนวนอักษรจีน)
  const toneless = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ü/g, "v").toLowerCase().replace(/[^a-z]/g, "");
  const PY0 = W.map(x => toneless(x.p));
  const nch = s => [...String(s)].filter(c => /[㐀-鿿]/.test(c)).length;
  const NCH = W.map(x => nch(x.w));
  const okType = (x, t) => t === "l" ? true : t === "r" ? !!x.p : true;

  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  function bitsToSet(b64) { const s = new Set(); if (typeof b64 !== "string" || b64.length > Math.ceil(W.length / 6) + 8) return s;
    let bin = ""; try { bin = atob(b64); } catch (e) { return s; } for (let i = 0; i < W.length && (i >> 3) < bin.length; i++) if (bin.charCodeAt(i >> 3) & (1 << (i & 7))) s.add(i); return s; }
  function setToBits(set) { const b = new Uint8Array(Math.ceil(W.length / 8)); for (const i of set) if (i >= 0 && i < W.length) b[i >> 3] |= 1 << (i & 7); let t = ""; for (const x of b) t += String.fromCharCode(x); return btoa(t); }
  const dayIndex = day => Math.floor(Date.parse(day + "T00:00:00Z") / 864e5);

  // ---------------- บทเรียน (Unit) ----------------
  // แต่ละระดับแบ่งเป็นบทละ 20 คำ สลับลำดับแบบคงที่ (ทุกคนได้บทเดียวกัน) · คำสั้นมาก่อนเล็กน้อยในระดับต้น ๆ
  const UNITS = {};
  for (const L of LVS) {
    const r = rng(hashStr("hsk-units|" + L)), list = byLv[L];
    const order = shuffle(list, r);
    const u = []; for (let k = 0; k < order.length; k += CFG.UNIT) u.push(order.slice(k, k + CFG.UNIT));
    if (u.length > 1 && u[u.length - 1].length < CFG.UNIT / 2) { const last = u.pop(); u[u.length - 1] = u[u.length - 1].concat(last); }
    UNITS[L] = u;
  }
  const unitsOf = L => UNITS[L] || [];

  // ---------------- ตัวสร้างโจทย์ ----------------
  // ตัวหลอก: ระดับใกล้กัน · จำนวนอักษรใกล้กัน · ความหมายไม่ซ้อนกับคำตอบ · ไม่ใช่คำเดียวกัน (คำพ้องรูปที่แยกความหมาย)
  function overlap(a, b) { for (const s of SENSE[a]) if (SENSE[b].has(s)) return true; return false; }
  function distract(wi, t, r) {
    const x = W[wi], near = [x.lv, Math.max(1, x.lv - 1), Math.min(7, x.lv + 1)];
    const out = [], usedW = new Set([x.w, ...x.alt]), usedP = new Set([x.p.toLowerCase()]), usedM = [];
    const ok = j => { const y = W[j]; if (j === wi || usedW.has(y.w) || overlap(wi, j) || usedM.some(m => overlap(m, j))) return false;
      if (y.th === x.th) return false;
      if (t === "r" || t === "l") { if (usedP.has(y.p.toLowerCase())) return false; }
      if (t !== "m" && Math.abs(NCH[j] - NCH[wi]) > (t === "r" ? 0 : 1)) return false;
      return true; };
    const take = j => { out.push(j); usedW.add(W[j].w); usedP.add(W[j].p.toLowerCase()); usedM.push(j); };
    // พินอิน/ฟังเสียง: ตัวหลอกที่ "เสียงเดียวกันแต่วรรณยุกต์ต่าง" หรือใช้อักษรร่วมกัน หลอกได้เนียนกว่า
    if (t === "r" || t === "l") {
      const chars = [...x.w].filter(c => /[㐀-鿿]/.test(c));
      const same = shuffle(W.filter(y => y.i !== wi && (PY0[y.i] === PY0[wi] || chars.some(c => y.w.includes(c)))).map(y => y.i), r);
      for (const j of same) { if (out.length >= 2) break; if (ok(j)) take(j); }
    }
    for (const pass of [0, 1, 2]) {
      if (out.length >= 3) break;
      const pool = pass === 0 ? byLv[x.lv] : pass === 1 ? near.flatMap(L => byLv[L] || []) : W.map(y => y.i);
      for (const j of shuffle(pool, r)) { if (out.length >= 3) break; if (ok(j)) take(j); }
    }
    // คลังเล็ก/คำพิเศษ: ผ่อนเรื่องจำนวนอักษร
    if (out.length < 3) for (const j of shuffle(W.map(y => y.i), r)) { if (out.length >= 3) break; const y = W[j]; if (j !== wi && !usedW.has(y.w) && !overlap(wi, j) && y.th !== x.th) take(j); }
    return out;
  }
  function makeQ(wi, t, r) {
    const d = distract(wi, t, r); if (d.length < 3) return null;
    const o = shuffle([wi, ...d], r);
    return { t, w: wi, o, c: o.indexOf(wi) };
  }
  function typeFor(x, want, k, r) {
    const list = (want && want.length ? want : TYPES).filter(t => okType(x, t));
    if (!list.length) return "m";
    return list[(k + Math.floor(r() * list.length)) % list.length];
  }
  function pickSet({ lv, count = CFG.N, seed = 1, types = null, plan = null, pool = null, hist = null }) {
    const r = rng(seed);
    const base = (pool || byLv[lv] || []).slice();
    const seen = hist && hist.seen || new Set(), wrong = hist && hist.wrong || new Set();
    const sh = shuffle(base, r), out = [], used = new Set();
    for (let k = 0; k < count && out.length < count; k++) {
      const roll = r(), M = CFG.MIX;
      const buckets = hist ? (roll < M.unseen ? ["unseen", "any"] : roll < M.unseen + M.revenge ? ["wrong", "unseen", "any"] : ["any"]) : ["any"];
      let q = null;
      for (const b of buckets) {
        for (const i of sh) {
          if (used.has(i)) continue;
          if (b === "unseen" && seen.has(i)) continue;
          if (b === "wrong" && !wrong.has(i)) continue;
          const t = typeFor(W[i], plan ? [plan[out.length % plan.length]] : types, out.length, r);
          q = makeQ(i, t, r);
          used.add(i); if (q) break;
        }
        if (q) break;
      }
      if (!q) break;
      out.push(q);
    }
    return out;
  }
  function dailySet(day, lv, ver) { return pickSet({ lv, seed: hashStr("hsk-daily|" + day + "|" + lv + "|" + ver), plan: CFG.DAILY_TYPES }); }
  function unitSet(lv, u, seed, hist, types) { const pool = (UNITS[lv] || [])[u - 1]; if (!pool) return []; return pickSet({ lv, pool, seed, hist, types, count: CFG.N }); }
  function reviewSet(ids, seed, types) {
    const pool = [...new Set((ids || []).map(id => byId.get(id)).filter(i => i != null))];
    return pickSet({ lv: 1, pool, seed, types, count: Math.min(CFG.N, pool.length) });
  }

  // ---------------- ScoreEngine ----------------
  function score({ correct, lv, t, hint, streak }) {
    const z = { base: 0, levelBonus: 0, hintPenalty: 0, speedBonus: 0, streakBonus: 0, total: 0 };
    if (!correct) return z;
    const mult = CFG.LV_MULT[lv] || 1;
    z.base = CFG.BASE; z.levelBonus = Math.round(CFG.BASE * (mult - 1));
    if (hint) z.hintPenalty = Math.round((z.base + z.levelBonus) * (1 - CFG.HINT_MULT));
    const sp = Math.max(0, Math.min(1, (CFG.SPEED_ZERO - t) / (CFG.SPEED_ZERO - CFG.SPEED_FULL)));
    z.speedBonus = Math.round(CFG.SPEED_MAX * sp / 5) * 5;
    if (streak > 0 && streak % CFG.STREAK_EVERY === 0) z.streakBonus = CFG.STREAK_BONUS;
    z.total = z.base + z.levelBonus - z.hintPenalty + z.speedBonus + z.streakBonus;
    return z;
  }

  // ---------------- สถานะรอบเล่น ----------------
  // mode: daily | unit | classic | speed | review | room
  function newState(o) {
    return { v: 1, mode: o.mode, lv: o.lv || 1, unit: o.unit || 0, day: o.day || null, types: o.types || null, qs: o.qs || [], k: -1, hint: false, issued: 0, answered: true,
      res: [], streak: 0, best: 0, score: 0, seed: o.seed >>> 0, started: 0, deadline: 0, hist: o.histBits || null };
  }
  const isSpeed = st => st.mode === "speed";
  const limitOf = () => CFG.Q_LIMIT;
  function speedNextQ(st) {
    const k = st.qs.length, used = new Set(st.qs.map(q => q.w));
    const hist = st.hist ? { seen: bitsToSet(st.hist.seen), wrong: bitsToSet(st.hist.wrong) } : null;
    const pool = byLv[st.lv].filter(i => !used.has(i));
    const q = pickSet({ lv: st.lv, pool, count: 1, seed: (st.seed ^ Math.imul(k + 1, 2654435761)) >>> 0, types: (st.types || ["m", "w", "r"]).filter(t => t !== "l"), hist })[0];
    if (q) st.qs.push(q);
  }
  const total = st => isSpeed(st) ? null : st.qs.length;
  const timeLeft = (st, now) => Math.max(0, (st.deadline - now) / 1000);
  function canNext(st, now) {
    if (isSpeed(st)) return timeLeft(st, now) > 0.5 && st.qs.length < CFG.SPEED_MAX_Q;
    return st.k < st.qs.length - 1;
  }
  function next(st, now) {
    if (!st.answered) return { err: "not_answered" };
    if (isSpeed(st) && !st.started) { st.started = now; st.deadline = now + CFG.SPEED_SECS * 1000; }
    if (!canNext(st, now)) return { err: "finished" };
    if (isSpeed(st) && st.k >= st.qs.length - 1) speedNextQ(st);
    if (st.k >= st.qs.length - 1) return { err: "finished" };
    st.k++; st.hint = false; st.issued = now; st.answered = false;
    if (!st.started) st.started = now;
    return { q: out(st, now) };
  }
  function cut(st) { const q = st.qs[st.k], wrong = [0, 1, 2, 3].filter(j => j !== q.c), r = rng((st.seed ^ Math.imul(st.k + 11, 2246822519)) >>> 0); return shuffle(wrong, r).slice(0, 2).sort(); }
  function hint(st, now) {
    if (st.answered) return { err: "no_question" };
    if (st.hint) return { err: "no_more" };
    st.hint = true;
    return { q: out(st, now) };
  }
  // ส่วนที่ส่งให้ผู้เล่น: โจทย์ + ตัวเลือก · ไม่มีเฉลย · ไม่มี id คำ (ข้อฟังเสียงต้องส่งคำไปให้เครื่องอ่าน จึงไม่ใช้ในโหมดจัดอันดับ)
  function out(st, now) {
    const q = st.qs[st.k], x = W[q.w], lim = limitOf();
    const o = { k: st.k, n: total(st), mode: st.mode, lv: x.lv, t: q.t, hint: st.hint, removed: st.hint ? cut(st) : [], streak: st.streak, score: st.score };
    if (q.t === "m") { o.word = x.w; o.py = x.p; o.choices = q.o.map(j => [W[j].th, W[j].en]); }
    else if (q.t === "w") { o.meaning = [x.th, x.en]; o.choices = q.o.map(j => ({ w: W[j].w, p: W[j].p })); }
    else if (q.t === "r") { o.word = x.w; o.choices = q.o.map(j => W[j].p); }
    else { o.say = x.w; o.choices = q.o.map(j => ({ w: W[j].w, p: "" })); }
    const elapsed = (now - st.issued) / 1000;
    if (isSpeed(st)) { o.limit = CFG.SPEED_SECS; o.left = timeLeft(st, now); }
    else { o.limit = lim; o.left = Math.max(0, lim - elapsed); }
    const z = score({ correct: true, lv: x.lv, t: 99, hint: st.hint, streak: 0 }); o.potential = z.total; o.speedMax = CFG.SPEED_MAX;
    return o;
  }
  const card = wi => { const x = W[wi]; return { id: x.id, lv: x.lv, w: x.w, p: x.p, th: x.th, en: x.en, alt: x.alt, tag: x.tag }; };
  function answer(st, { choice = null, why = null } = {}, now) {
    if (st.answered) return { err: "no_question" };
    const q = st.qs[st.k], x = W[q.w], t = (now - st.issued) / 1000, tAdj = Math.max(0, t - CFG.GRACE);
    const late = isSpeed(st) ? now > st.deadline + CFG.LATE * 1000 : t > limitOf() + CFG.LATE;
    let ok = false, w = "timeout";
    if (!late && why !== "away") {
      if (Number.isInteger(choice) && choice >= 0 && choice < 4 && !(st.hint && cut(st).includes(choice))) { ok = choice === q.c; w = ok ? "ok" : "wrong"; }
    } else if (why === "away") w = "away";
    st.streak = ok ? st.streak + 1 : 0; st.best = Math.max(st.best, st.streak);
    const z = score({ correct: ok, lv: x.lv, t: tAdj, hint: st.hint, streak: st.streak });
    st.score += z.total;
    if (isSpeed(st) && !ok && w === "wrong") st.deadline -= CFG.SPEED_PENALTY * 1000;
    st.res.push({ w: q.w, ok, why: w, t: Math.round(Math.min(limitOf(), tAdj) * 100) / 100, pts: z.total, hint: st.hint, ty: q.t, fast: ok && t < CFG.FAST });
    st.answered = true;
    const last = !canNext(st, now);
    return { ok, why: w, correct: q.c, word: card(q.w), breakdown: z, score: st.score, streak: st.streak, last, left: isSpeed(st) ? timeLeft(st, now) : null, penalty: isSpeed(st) && w === "wrong" ? CFG.SPEED_PENALTY : 0 };
  }
  function final(st) {
    const res = st.res, ok = res.filter(r => r.ok).length, n = res.length, times = res.filter(r => r.ok).map(r => r.t);
    const perfect = !isSpeed(st) && n > 0 && ok === n;
    const tot = st.score + (perfect ? CFG.PERFECT_BONUS : 0);
    return { mode: st.mode, lv: st.lv, unit: st.unit, day: st.day, score: tot, perfect, perfectBonus: perfect ? CFG.PERFECT_BONUS : 0, ok, n, bestStreak: st.best,
      acc: n ? Math.round(100 * ok / n) : 0, hints: res.filter(r => r.hint).length,
      fastest: times.length ? Math.min(...times) : null, avg: n ? Math.round(res.reduce((a, r) => a + r.t, 0) / n * 10) / 10 : null,
      ms: Math.round(res.reduce((a, r) => a + r.t, 0) * 1000), flag: res.filter(r => r.fast).length >= CFG.FAST_FLAG,
      res: res.map(r => ({ id: W[r.w].id, ok: r.ok, why: r.why, t: r.t, pts: r.pts, hint: r.hint, ty: r.ty, word: card(r.w) })) };
  }

  return { CFG, TYPES, LVS, W, byId, byLv, unitsOf, pickSet, dailySet, unitSet, reviewSet, makeQ, score, newState, next, hint, answer, final, out, card,
    rng, hashStr, bitsToSet, setToBits, dayIndex, okType, overlap, toneless };
}
