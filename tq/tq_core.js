// THAI QUIZ · แกนเกม (ใช้ร่วมทั้งเซิร์ฟเวอร์ _worker.js และโหมดพรีวิวในเบราว์เซอร์) · API เดียวกับ CANTONESE QUIZ core
// DATA = { ver, w: [[id, lv, ไทย, คำอ่าน, ชนิด/กลุ่ม, [en, zh, ja, ko], ex|0, บท, หัวข้อ, ข้อมูล], ...] }
//   ex = [ไทย, คำอ่าน, en, zh, ja, ko] · ความหมาย m เรียง en zh ja ko (หน้าเกมเลือกตามภาษาที่ใช้)
// lv 0 = ด่านอักษรไทย (กลุ่ม cons พยัญชนะ · vow สระ · mark รูปวรรณยุกต์ · tone พยางค์/คำฝึกวรรณยุกต์) · 1–5 = ระดับคำศัพท์
function makeTQCore(DATA) {
  const CFG = {
    BASE: 100, LV_MULT: { 0: 1, 1: 1, 2: 1.15, 3: 1.3, 4: 1.5, 5: 1.8 },
    SPEED_MAX: 50, SPEED_FULL: 2, SPEED_ZERO: 10, HINT_MULT: 0.5,
    STREAK_EVERY: 5, STREAK_BONUS: 200, PERFECT_BONUS: 500,
    Q_LIMIT: 20, S_LIMIT: 30, LATE: 2, GRACE: 0.3,
    SPEED_SECS: 60, SPEED_PENALTY: 5, SPEED_MAX_Q: 80,
    N: 10, UNIT: 20, FAST: 1.2, FAST_FLAG: 4,
    MIX: { unseen: 0.6, revenge: 0.25 },
    DAILY_TYPES: ["m", "r", "w", "j", "m", "s", "r", "w", "j", "m"],
  };
  // m = ไทย→ความหมาย · w = ความหมาย→ไทย · r = ไทย→คำอ่าน (คำ: ตัวหลอกต่างวรรณยุกต์ · อักษร: ชื่อ/เสียงตัวอื่น) · j = คำอ่าน→ไทย
  // s = เติมคำในประโยค · i = พยัญชนะ→เสียงต้น (ด่านอักษร)
  const TYPES = ["m", "w", "r", "j", "s", "i"];
  const LVS = [0, 1, 2, 3, 4, 5];
  const W = DATA.w.map((a, i) => ({ i, id: a[0], lv: a[1], w: a[2], r: a[3], g: a[4], m: a[5], ex: a[6] || null, u: a[7] || 1, topic: a[8] || "", info: a[9] || "" }));
  const byId = new Map(W.map(x => [x.id, x.i]));
  const byLv = {}; for (const L of LVS) byLv[L] = [];
  for (const x of W) if (byLv[x.lv]) byLv[x.lv].push(x.i);
  const senses = s => String(s || "").toLowerCase().split(/[;；,，、]/).map(t => t.replace(/\(.*?\)|（.*?）/g, "").replace(/^(to|a|an|the)\s+/, "").trim()).filter(Boolean);
  const SENSE = W.map(x => new Set([...senses(x.m[0]), ...senses(x.m[1])]));
  const INI = W.map(x => x.g === "cons" ? x.info.split("|")[1] : "");
  // คำอ่าน: พยางค์คั่นด้วย - หรือเว้นวรรค · วรรณยุกต์เป็นเครื่องหมายบนสระตัวแรก (เหมือน tools/tq_roman.js)
  const MK = ["", "̀", "̂", "́", "̌"], MKN = { "̀": 1, "̂": 2, "́": 3, "̌": 4 };
  const SYL = /^(bpr|bpl|dtr|bp|dt|ch|ng|kr|kl|kw|gr|gl|gw|pr|pl|tr|fr|fl|b|d|f|g|h|j|k|l|m|n|p|r|s|t|w|y)?([aeiouʉɛɔə]{1,4})(ng|k|t|p|n|m|w|y)?$/;
  const strip = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "");
  const bare = rom => strip(rom).toLowerCase().replace(/[.,!?]/g, "").split(/[\s-]+/).join(" ");   // ไม่มีวรรณยุกต์ (หาคำเสียงคล้าย)
  const BARE = W.map(x => bare(x.r));
  function toneVariants(rom, r, n) {
    const parts = String(rom).normalize("NFD").split(/([\s-]+)/), idx = [];
    parts.forEach((p, k) => { if (p && !/[\s-]/.test(p)) idx.push(k); });
    const out = new Set(), tries = shuffle([...Array(60).keys()], r), base = String(rom).normalize("NFC");
    for (const k of tries) {
      if (out.size >= n || !idx.length) break;
      const pi = idx[k % idx.length], s = parts[pi], b = s.replace(/[̀-ͯ]/g, ""), m = SYL.exec(b); if (!m) continue;
      const cur = MKN[[...s].find(c => MKN[c])] || 0;
      const dead = /^[ptk]$/.test(m[3] || "") || (!m[3] && m[2].length === 1);   // คำตาย: ปกติไม่มีเสียงสามัญ/จัตวา
      const opts = (dead ? [1, 2, 3] : [0, 1, 2, 3, 4]).filter(t => t !== cur); if (!opts.length) continue;
      const nt = opts[Math.floor(r() * opts.length)], at = (m[1] || "").length + 1, v = parts.slice();
      v[pi] = b.slice(0, at) + MK[nt] + b.slice(at);
      const vs = v.join("").normalize("NFC"); if (vs !== base) out.add(vs);
    }
    return [...out];
  }
  // ประเภทข้อที่ใช้ได้กับแต่ละคำ
  function okType(x, t) {
    if (x.lv === 0) {
      if (x.g === "cons") return t === "m" || t === "r" || t === "j" || (t === "i" && INI[x.i] !== "-");
      if (x.g === "vow") return t === "r" || t === "j";
      if (x.g === "mark") return t === "m" || t === "r";
      return t === "m" || t === "w" || t === "r" || t === "j";
    }
    return t === "s" ? !!x.ex : t !== "i";
  }

  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shuffle(a, r) { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; }
  function bitsToSet(b64) { const s = new Set(); if (typeof b64 !== "string" || b64.length > Math.ceil(W.length / 6) + 8) return s;
    let bin = ""; try { bin = atob(b64); } catch (e) { return s; } for (let i = 0; i < W.length && (i >> 3) < bin.length; i++) if (bin.charCodeAt(i >> 3) & (1 << (i & 7))) s.add(i); return s; }
  function setToBits(set) { const b = new Uint8Array(Math.ceil(W.length / 8)); for (const i of set) if (i >= 0 && i < W.length) b[i >> 3] |= 1 << (i & 7); let t = ""; for (const x of b) t += String.fromCharCode(x); return btoa(t); }
  const dayIndex = day => Math.floor(Date.parse(day + "T00:00:00Z") / 864e5);

  // ---------------- บทเรียน: ตามเลขบทในข้อมูล ----------------
  const UNITS = {};
  for (const L of LVS) { const u = []; for (const i of byLv[L]) { const n = W[i].u - 1; (u[n] = u[n] || []).push(i); } UNITS[L] = u.filter(Boolean); }
  const unitsOf = L => UNITS[L] || [];

  // ---------------- ตัวสร้างโจทย์ ----------------
  // สระ/รูปวรรณยุกต์ใช้ป้ายร่วมกัน (เช่น "short vowel") จึงไม่นับว่าความหมายซ้ำ
  function overlap(a, b) { if (W[a].g === "vow" || W[a].g === "mark") return false; for (const s of SENSE[a]) if (SENSE[b].has(s)) return true; return false; }
  function distract(wi, t, r) {
    const x = W[wi], out = [], usedW = new Set([x.w]), usedR = new Set([strip(x.r)]), usedM = [];
    const ok = j => { const y = W[j]; if (j === wi || usedW.has(y.w) || usedR.has(strip(y.r)) || usedM.some(m => overlap(m, j)) || overlap(wi, j)) return false;
      if (x.lv === 0) return y.lv === 0 && (x.g === y.g || (x.g === "tone" && y.g === "cons" && t !== "r")); return y.lv !== 0; };
    const take = j => { out.push(j); usedW.add(W[j].w); usedR.add(strip(W[j].r)); usedM.push(j); };
    // j (คำอ่าน→ไทย): เลือกคำเสียงคล้ายก่อน (สะกดเหมือนกันแต่ต่างวรรณยุกต์)
    if (t === "j") { const same = shuffle(W.filter(y => y.i !== wi && BARE[y.i] === BARE[wi]).map(y => y.i), r);
      for (const j of same) { if (out.length >= 3) break; const y = W[j]; if (!usedW.has(y.w) && y.r !== x.r && !out.some(o => W[o].r === y.r) && !overlap(wi, j) && (y.lv === 0) === (x.lv === 0)) { out.push(j); usedW.add(y.w); usedM.push(j); } } }
    const near = x.lv === 0 ? [0] : [x.lv, Math.max(1, x.lv - 1), Math.min(5, x.lv + 1)];
    for (const pass of [0, 1, 2]) {
      if (out.length >= 3) break;
      const pool = pass === 0 ? byLv[x.lv].filter(j => W[j].g === x.g) : pass === 1 ? near.flatMap(L => byLv[L] || []) : W.map(y => y.i);
      for (const j of shuffle(pool, r)) { if (out.length >= 3) break; if (ok(j)) take(j); }
    }
    return out;
  }
  function makeQ(wi, t, r) {
    const x = W[wi];
    if (t === "i") {   // เสียงต้นของพยัญชนะ: ตัวเลือกเป็นสตริงเสียง (ไม่ซ้ำกัน)
      const opts = new Set([INI[wi]]);
      for (const j of shuffle(byLv[0].filter(j => W[j].g === "cons" && INI[j] !== "-"), r)) { if (opts.size >= 4) break; opts.add(INI[j]); }
      if (opts.size < 4) return null;
      const o = shuffle([...opts], r); return { t, w: wi, ro: o, c: o.indexOf(INI[wi]) };
    }
    if (t === "r") {   // ตัวเลือกเป็นคำอ่าน (สตริง)
      const v = x.g === "cons" || x.g === "vow" || x.g === "mark" ? [] : toneVariants(x.r, r, 3);
      if (v.length < 3) for (const j of distract(wi, "w", r)) { if (v.length >= 3) break; if (!v.includes(W[j].r)) v.push(W[j].r); }
      if (v.length < 3) return null;
      const opts = shuffle([x.r, ...v], r);
      return { t, w: wi, ro: opts, c: opts.indexOf(x.r) };
    }
    const d = distract(wi, t, r); if (d.length < 3) return null;
    const o = shuffle([wi, ...d], r);
    return { t, w: wi, o, c: o.indexOf(wi) };
  }
  function typeFor(x, want, k, r) {
    let list = (want && want.length ? want : TYPES).filter(t => okType(x, t));
    if (!list.length) list = TYPES.filter(t => okType(x, t));
    if (!list.length) return "m";
    return list[(k + Math.floor(r() * list.length)) % list.length];
  }
  function pickSet({ lv, count = CFG.N, seed = 1, types = null, plan = null, pool = null, hist = null }) {
    const r = rng(seed);
    let base = (pool || byLv[lv] || []).slice();
    if (types && types.length) base = base.filter(i => types.some(t => okType(W[i], t)));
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
          q = makeQ(i, t, r); used.add(i); if (q) break;
        }
        if (q) break;
      }
      if (!q) break;
      out.push(q);
    }
    return out;
  }
  function dailySet(day, lv, ver) { return pickSet({ lv, seed: hashStr("tq-daily|" + day + "|" + lv + "|" + ver), plan: CFG.DAILY_TYPES }); }
  function unitSet(lv, u, seed, hist) { const pool = (UNITS[lv] || [])[u - 1]; if (!pool) return []; return pickSet({ lv, pool, seed, hist, count: CFG.N }); }
  function reviewSet(ids, seed) { const pool = [...new Set((ids || []).map(id => byId.get(id)).filter(i => i != null))]; return pickSet({ lv: 1, pool, seed, count: Math.min(CFG.N, pool.length) }); }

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
  function newState(o) {
    return { v: 1, mode: o.mode, lv: o.lv ?? 1, unit: o.unit || 0, day: o.day || null, types: o.types || null, qs: o.qs || [], k: -1, hint: false, issued: 0, answered: true,
      res: [], streak: 0, best: 0, score: 0, seed: o.seed >>> 0, started: 0, deadline: 0, hist: o.histBits || null };
  }
  const isSpeed = st => st.mode === "speed";
  const limitOf = (st, q) => q && q.t === "s" ? CFG.S_LIMIT : CFG.Q_LIMIT;
  function speedNextQ(st) {
    const k = st.qs.length, used = new Set(st.qs.map(q => q.w));
    const hist = st.hist ? { seen: bitsToSet(st.hist.seen), wrong: bitsToSet(st.hist.wrong) } : null;
    const pool = byLv[st.lv].filter(i => !used.has(i));
    const q = pickSet({ lv: st.lv, pool, count: 1, seed: (st.seed ^ Math.imul(k + 1, 2654435761)) >>> 0, types: st.types || ["m", "w", "r", "j", "i"], hist })[0];
    if (q) st.qs.push(q);
  }
  const total = st => isSpeed(st) ? null : st.qs.length;
  const timeLeft = (st, now) => Math.max(0, (st.deadline - now) / 1000);
  function canNext(st, now) { if (isSpeed(st)) return timeLeft(st, now) > 0.5 && st.qs.length < CFG.SPEED_MAX_Q; return st.k < st.qs.length - 1; }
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
  function hint(st, now) { if (st.answered) return { err: "no_question" }; if (st.hint) return { err: "no_more" }; st.hint = true; return { q: out(st, now) }; }
  const blank = x => { const e = x.ex; if (!e) return ""; const p = e[0].indexOf(x.w); return p < 0 ? e[0] : e[0].slice(0, p) + "＿＿" + e[0].slice(p + x.w.length); };
  // ส่วนที่ส่งให้ผู้เล่น: โจทย์ + ตัวเลือก · ไม่มีเฉลย · ไม่มี id คำ · ความหมายส่งครบ 4 ภาษา [en, zh, ja, ko]
  function out(st, now) {
    const q = st.qs[st.k], x = W[q.w], lim = limitOf(st, q);
    const o = { k: st.k, n: total(st), mode: st.mode, lv: x.lv, t: q.t, g: x.lv === 0 ? x.g : "", hint: st.hint, removed: st.hint ? cut(st) : [], streak: st.streak, score: st.score };
    if (q.t === "m") { o.word = x.w; o.reading = x.r; o.choices = q.o.map(j => W[j].m.slice()); }
    else if (q.t === "w") { o.meaning = x.m.slice(); o.choices = q.o.map(j => ({ w: W[j].w, r: W[j].r })); }
    else if (q.t === "r" || q.t === "i") { o.word = x.w; o.choices = q.ro.slice(); }
    else if (q.t === "j") { o.reading = x.r; o.choices = q.o.map(j => ({ w: W[j].w, r: "" })); }
    else { o.sent = blank(x); o.sentTr = x.ex ? x.ex.slice(2, 6) : null; o.choices = q.o.map(j => ({ w: W[j].w, r: W[j].r })); }
    const elapsed = (now - st.issued) / 1000;
    if (isSpeed(st)) { o.limit = CFG.SPEED_SECS; o.left = timeLeft(st, now); o.qleft = Math.max(0, lim - elapsed); }
    else { o.limit = lim; o.left = Math.max(0, lim - elapsed); }
    const z = score({ correct: true, lv: x.lv, t: 99, hint: st.hint, streak: 0 }); o.potential = z.total; o.speedMax = CFG.SPEED_MAX;
    return o;
  }
  const card = wi => { const x = W[wi]; return { id: x.id, lv: x.lv, w: x.w, r: x.r, g: x.g, m: x.m, ex: x.ex, topic: x.topic, info: x.info }; };
  function answer(st, { choice = null, why = null } = {}, now) {
    if (st.answered) return { err: "no_question" };
    const q = st.qs[st.k], x = W[q.w], t = (now - st.issued) / 1000, tAdj = Math.max(0, t - CFG.GRACE);
    const late = isSpeed(st) ? now > st.deadline + CFG.LATE * 1000 : t > limitOf(st, q) + CFG.LATE;
    let ok = false, w = "timeout";
    if (!late && why !== "away") {
      if (Number.isInteger(choice) && choice >= 0 && choice < 4 && !(st.hint && cut(st).includes(choice))) { ok = choice === q.c; w = ok ? "ok" : "wrong"; }
    } else if (why === "away") w = "away";
    st.streak = ok ? st.streak + 1 : 0; st.best = Math.max(st.best, st.streak);
    const z = score({ correct: ok, lv: x.lv, t: tAdj, hint: st.hint, streak: st.streak });
    st.score += z.total;
    if (isSpeed(st) && !ok && w === "wrong") st.deadline -= CFG.SPEED_PENALTY * 1000;
    st.res.push({ w: q.w, ok, why: w, t: Math.round(Math.min(limitOf(st, q), tAdj) * 100) / 100, pts: z.total, hint: st.hint, ty: q.t, fast: ok && t < CFG.FAST });
    st.answered = true;
    const last = !canNext(st, now);
    return { ok, why: w, correct: q.c, word: card(q.w), breakdown: z, score: st.score, streak: st.streak, last, left: isSpeed(st) ? timeLeft(st, now) : null, penalty: isSpeed(st) && w === "wrong" ? CFG.SPEED_PENALTY : 0 };
  }
  function final(st) {
    const res = st.res, ok = res.filter(r => r.ok).length, n = res.length, times = res.filter(r => r.ok).map(r => r.t);
    const perfect = !isSpeed(st) && n > 0 && ok === n, tot = st.score + (perfect ? CFG.PERFECT_BONUS : 0);
    return { mode: st.mode, lv: st.lv, unit: st.unit, day: st.day, score: tot, perfect, perfectBonus: perfect ? CFG.PERFECT_BONUS : 0, ok, n, bestStreak: st.best,
      acc: n ? Math.round(100 * ok / n) : 0, hints: res.filter(r => r.hint).length,
      fastest: times.length ? Math.min(...times) : null, avg: n ? Math.round(res.reduce((a, r) => a + r.t, 0) / n * 10) / 10 : null,
      ms: Math.round(res.reduce((a, r) => a + r.t, 0) * 1000), flag: res.filter(r => r.fast).length >= CFG.FAST_FLAG,
      res: res.map(r => ({ id: W[r.w].id, ok: r.ok, why: r.why, t: r.t, pts: r.pts, hint: r.hint, ty: r.ty, word: card(r.w) })) };
  }
  return { CFG, TYPES, LVS, W, byId, byLv, unitsOf, pickSet, dailySet, unitSet, reviewSet, makeQ, score, newState, next, hint, answer, final, out, card,
    rng, hashStr, bitsToSet, setToBits, dayIndex, okType, overlap, blank, toneVariants };
}
if (typeof module === "object" && module.exports) module.exports = makeTQCore;
