// ENGLISH QUIZ · แกนเกม (ใช้ร่วมทั้งเซิร์ฟเวอร์ _worker.js และโหมดพรีวิวในเบราว์เซอร์)
// ไม่มี DOM / fetch — มีแค่คลังคำศัพท์ + คลังข้อไวยากรณ์, ตัวสร้างโจทย์, ตัวคิดคะแนน และสถานะรอบเล่น (JSON ธรรมดา เก็บลง D1 ได้)
// DATA = { ver, w: [[id, lv(1–6 = A1–C2), คำ, ชนิดคำ, ไทย, ประโยคตัวอย่าง, [รูปสะกดอื่น]]],
//          q: [[รหัสข้อ, lv, หัวข้อ, ชนิด g|e|d, โจทย์, [ตัวเลือก; ตัวแรกถูก], คำอธิบายไทย]], topics: { lv: [[หัวข้อ, ชื่อไทย]] } }
function makeENCore(DATA) {
  // ---------------- ค่าปรับสมดุล (แยกจาก UI) ----------------
  const CFG = {
    BASE: 100, LV_MULT: { 1: 1, 2: 1.15, 3: 1.3, 4: 1.5, 5: 1.75, 6: 2 },   // ระดับสูงได้คะแนนมากกว่า
    SPEED_MAX: 50, SPEED_FULL: 2, SPEED_ZERO: 10,
    HINT_MULT: 0.5,
    STREAK_EVERY: 5, STREAK_BONUS: 200, PERFECT_BONUS: 500,
    Q_LIMIT: 20, G_LIMIT: 30, LATE: 2, GRACE: 0.3,                          // ข้อไวยากรณ์อ่านยาวกว่า ให้เวลา 30 วิ
    SPEED_SECS: 60, SPEED_PENALTY: 5, SPEED_MAX_Q: 80,
    N: 10, UNIT: 20, FAST: 1.2, FAST_FLAG: 4,
    MIX: { unseen: 0.6, revenge: 0.25 },
    DAILY_TYPES: ["m", "g", "w", "g", "c", "g", "m", "g", "w", "g"],
  };
  // m = คำ→ความหมาย · w = ความหมาย→คำ · c = เติมคำในประโยค · l = ฟังเสียง→คำ (ไม่ใช้ในโหมดจัดอันดับ) · g = ไวยากรณ์/ประโยค/บทสนทนา
  const TYPES = ["m", "w", "c", "l", "g"];
  const LVS = [1, 2, 3, 4, 5, 6];
  const NOQUIZ = new Set(["be-verb", "do-verb", "have-verb", "infinitive-to"]);
  const W = [];
  for (const a of DATA.w) W.push({ i: W.length, id: a[0], lv: a[1], w: a[2], pos: a[3], th: a[4], ex: a[5] || "", alt: a[6] || [], g: 0, quiz: !NOQUIZ.has(a[3]) && !/^'/.test(a[2]) });
  const NV = W.length;
  // ข้อไวยากรณ์: รหัสตัวเลขคงที่ = 100000 + ระดับ×10000 + ลำดับหัวข้อ×100 + เลขข้อ
  const TOPICS = DATA.topics || {}, TIDX = {};
  for (const L of LVS) (TOPICS[L] || []).forEach((t, k) => { TIDX[L + "|" + t[0]] = k + 1; });
  for (const a of (DATA.q || [])) {
    const lv = a[1], tk = TIDX[lv + "|" + a[2]] || 99, nn = +(String(a[0]).match(/(\d+)$/) || [0, 0])[1];
    W.push({ i: W.length, id: 100000 + lv * 10000 + tk * 100 + nn, sid: a[0], lv, g: 1, topic: a[2], kind: a[3], text: a[4], ch: a[5], exp: a[6], quiz: true });
  }
  const byId = new Map(W.map(x => [x.id, x.i]));
  const byLv = {}, gByLv = {}, gByTopic = {};
  for (const L of LVS) { byLv[L] = []; gByLv[L] = []; }
  for (const x of W) {
    if (!x.quiz) continue;
    if (x.g) { gByLv[x.lv] && gByLv[x.lv].push(x.i); (gByTopic[x.lv + "|" + x.topic] = gByTopic[x.lv + "|" + x.topic] || []).push(x.i); }
    else if (byLv[x.lv]) byLv[x.lv].push(x.i);
  }
  const senses = s => String(s || "").toLowerCase().split(/[;；,]/).map(t => t.replace(/\(.*?\)/g, "").trim()).filter(t => t.length > 0);
  const SENSE = W.map(x => x.g ? new Set() : new Set(senses(x.th)));
  // ประโยคเติมคำ: ต้องพบคำหลักแบบตรงตัวในประโยคตัวอย่าง (ไม่ผันรูป) จึงออกข้อ c ได้
  const CLZ = W.map(x => {
    if (x.g || !x.ex || / /.test(x.w) || !/^[A-Za-z'-]+$/.test(x.w)) return null;
    const re = new RegExp("(^|[^A-Za-z'-])(" + x.w.replace(/[-']/g, m => "\\" + m) + ")(?=$|[^A-Za-z'-])", "i");
    const m = x.ex.match(re); if (!m) return null;
    const at = m.index + m[1].length, word = m[2];
    if (word[0] !== word[0].toLowerCase() && at === 0 && x.w[0] === x.w[0].toLowerCase()) return { s: "___" + x.ex.slice(at + word.length), cap: true };
    return { s: x.ex.slice(0, at) + "___" + x.ex.slice(at + word.length), cap: false };
  });
  const okType = (x, t) => x.g ? t === "g" : t === "g" ? false : t === "c" ? !!CLZ[x.i] : true;

  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  function bitsToSet(b64) { const s = new Set(); if (typeof b64 !== "string" || b64.length > Math.ceil(W.length / 6) + 8) return s;
    let bin = ""; try { bin = atob(b64); } catch (e) { return s; } for (let i = 0; i < W.length && (i >> 3) < bin.length; i++) if (bin.charCodeAt(i >> 3) & (1 << (i & 7))) s.add(i); return s; }
  function setToBits(set) { const b = new Uint8Array(Math.ceil(W.length / 8)); for (const i of set) if (i >= 0 && i < W.length) b[i >> 3] |= 1 << (i & 7); let t = ""; for (const x of b) t += String.fromCharCode(x); return btoa(t); }
  const dayIndex = day => Math.floor(Date.parse(day + "T00:00:00Z") / 864e5);

  // ---------------- บทเรียน (Unit) ----------------
  // ต่อระดับ: บทคำศัพท์ (บทละ 20 คำ สุ่มลำดับคงที่) สลับกับบทไวยากรณ์ (1 หัวข้อ/บท) กระจายเท่า ๆ กันตลอดเส้นทาง
  const UNITS = {};
  for (const L of LVS) {
    const r = rng(hashStr("en-units|" + L)), order = shuffle(byLv[L], r);
    const vu = []; for (let k = 0; k < order.length; k += CFG.UNIT) vu.push(order.slice(k, k + CFG.UNIT));
    if (vu.length > 1 && vu[vu.length - 1].length < CFG.UNIT / 2) { const last = vu.pop(); vu[vu.length - 1] = vu[vu.length - 1].concat(last); }
    const gu = (TOPICS[L] || []).map(t => { const a = (gByTopic[L + "|" + t[0]] || []).slice(); a.topic = t[0]; a.tname = t[1]; return a; }).filter(a => a.length >= 4);
    const out = [], every = Math.max(1, Math.floor(vu.length / (gu.length + 1)));
    let gi = 0; vu.forEach((u, k) => { out.push(u); if ((k + 1) % every === 0 && gi < gu.length) out.push(gu[gi++]); });
    while (gi < gu.length) out.push(gu[gi++]);
    UNITS[L] = out;
  }
  const unitsOf = L => UNITS[L] || [];

  // ---------------- ตัวสร้างโจทย์ ----------------
  function overlap(a, b) { for (const s of SENSE[a]) if (SENSE[b].has(s)) return true; return false; }
  function distract(wi, t, r) {
    const x = W[wi], near = [x.lv, Math.max(1, x.lv - 1), Math.min(6, x.lv + 1)];
    const out = [], usedW = new Set([x.w.toLowerCase(), ...x.alt.map(a => a.toLowerCase())]), usedM = [];
    const cap = t === "c" && CLZ[wi] && CLZ[wi].cap;
    const ok = (j, strictPos) => { const y = W[j]; if (j === wi || y.g || !y.quiz || usedW.has(y.w.toLowerCase()) || overlap(wi, j) || usedM.some(m => overlap(m, j))) return false;
      if (y.th === x.th) return false;
      if (strictPos && y.pos !== x.pos) return false;
      if ((t === "c" || t === "l") && (/ /.test(y.w) !== / /.test(x.w))) return false;
      if (t === "c" && !/^[A-Za-z'-]+$/.test(y.w)) return false;
      if (t === "l" && Math.abs(y.w.length - x.w.length) > 3) return false;
      return true; };
    const take = j => { out.push(j); usedW.add(W[j].w.toLowerCase()); usedM.push(j); };
    // ฟังเสียง: ตัวหลอกที่ขึ้นต้นด้วยตัวอักษรเดียวกัน ฟังแล้วสับสนได้
    if (t === "l") for (const j of shuffle(byLv[x.lv].concat(near.flatMap(L => L !== x.lv ? byLv[L] : [])), r)) { if (out.length >= 2) break; if (W[j].w[0].toLowerCase() === x.w[0].toLowerCase() && ok(j, false)) take(j); }
    for (const pass of [0, 1, 2, 3]) {
      if (out.length >= 3) break;
      const pool = pass === 0 ? byLv[x.lv] : pass === 1 ? near.flatMap(L => byLv[L] || []) : LVS.flatMap(L => byLv[L]);
      for (const j of shuffle(pool, r)) { if (out.length >= 3) break; if (ok(j, pass < 3)) take(j); }
    }
    return out;
  }
  function makeQ(wi, t, r) {
    const x = W[wi];
    if (x.g) { const o = shuffle([0, 1, 2, 3], r); return { t: "g", w: wi, o, c: o.indexOf(0) }; }
    const d = distract(wi, t, r); if (d.length < 3) return null;
    const o = shuffle([wi, ...d], r);
    return { t, w: wi, o, c: o.indexOf(wi) };
  }
  function pickSet({ lv, count = CFG.N, seed = 1, types = null, plan = null, pool = null, hist = null }) {
    const r = rng(seed);
    const want = (types && types.length ? types : ["m", "w", "c", "l", "g"]).filter(t => TYPES.includes(t));
    const base = pool ? pool.slice() : (byLv[lv] || []).concat(want.includes("g") ? (gByLv[lv] || []) : []);
    const seen = hist && hist.seen || new Set(), wrong = hist && hist.wrong || new Set();
    const sh = shuffle(base, r), out = [], used = new Set();
    for (let k = 0; k < count && out.length < count; k++) {
      const slot = plan ? [plan[out.length % plan.length]] : null;
      const roll = r(), M = CFG.MIX;
      const buckets = hist ? (roll < M.unseen ? ["unseen", "any"] : roll < M.unseen + M.revenge ? ["wrong", "unseen", "any"] : ["any"]) : ["any"];
      let q = null;
      for (const b of buckets) {
        for (const i of sh) {
          if (used.has(i)) continue;
          if (b === "unseen" && seen.has(i)) continue;
          if (b === "wrong" && !wrong.has(i)) continue;
          const x = W[i], cand = (slot || want).filter(t => okType(x, t));
          if (!cand.length) continue;
          const t = cand[(out.length + Math.floor(r() * cand.length)) % cand.length];
          used.add(i); q = makeQ(i, t, r); if (q) break;
        }
        if (q) break;
      }
      if (!q) break;
      out.push(q);
    }
    return out;
  }
  function dailySet(day, lv, ver) { return pickSet({ lv, seed: hashStr("en-daily|" + day + "|" + lv + "|" + ver), plan: CFG.DAILY_TYPES, types: ["m", "w", "c", "g"] }); }
  function unitSet(lv, u, seed, hist, types) {
    const pool = (UNITS[lv] || [])[u - 1]; if (!pool) return [];
    if (pool.topic) return pickSet({ lv, pool, seed, hist, types: ["g"], count: CFG.N });
    return pickSet({ lv, pool, seed, hist, types: (types || ["m", "w", "c", "l"]).filter(t => t !== "g"), count: CFG.N });
  }
  function reviewSet(ids, seed, types) {
    const pool = [...new Set((ids || []).map(id => byId.get(id)).filter(i => i != null && W[i].quiz))];
    return pickSet({ lv: 1, pool, seed, types: (types && types.length ? types : ["m", "w", "c", "l"]).concat(["g"]), count: Math.min(CFG.N, pool.length) });
  }

  // ---------------- ScoreEngine ----------------
  function score({ correct, lv, t, hint, streak, g }) {
    const z = { base: 0, levelBonus: 0, hintPenalty: 0, speedBonus: 0, streakBonus: 0, total: 0 };
    if (!correct) return z;
    const mult = CFG.LV_MULT[lv] || 1;
    z.base = CFG.BASE; z.levelBonus = Math.round(CFG.BASE * (mult - 1));
    if (hint) z.hintPenalty = Math.round((z.base + z.levelBonus) * (1 - CFG.HINT_MULT));
    const zero = g ? CFG.SPEED_ZERO + 6 : CFG.SPEED_ZERO, full = g ? CFG.SPEED_FULL + 3 : CFG.SPEED_FULL;   // ข้อไวยากรณ์ต้องอ่าน ให้เวลาโบนัสความไวยาวขึ้น
    const sp = Math.max(0, Math.min(1, (zero - t) / (zero - full)));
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
  const limitOf = q => q && q.t === "g" ? CFG.G_LIMIT : CFG.Q_LIMIT;
  function speedNextQ(st) {
    const k = st.qs.length, used = new Set(st.qs.map(q => q.w));
    const hist = st.hist ? { seen: bitsToSet(st.hist.seen), wrong: bitsToSet(st.hist.wrong) } : null;
    const types = (st.types || ["m", "w", "g"]).filter(t => t !== "l");
    const pool = byLv[st.lv].concat(types.includes("g") ? gByLv[st.lv] : []).filter(i => !used.has(i));
    const q = pickSet({ lv: st.lv, pool, count: 1, seed: (st.seed ^ Math.imul(k + 1, 2654435761)) >>> 0, types, hist })[0];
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
  // ส่วนที่ส่งให้ผู้เล่น: โจทย์ + ตัวเลือก · ไม่มีเฉลย
  function out(st, now) {
    const q = st.qs[st.k], x = W[q.w], lim = limitOf(q);
    const o = { k: st.k, n: total(st), mode: st.mode, lv: x.lv, t: q.t, hint: st.hint, removed: st.hint ? cut(st) : [], streak: st.streak, score: st.score };
    if (q.t === "g") { o.kind = x.kind; o.text = x.text; o.topic = x.topic; o.choices = q.o.map(j => x.ch[j]); }
    else if (q.t === "m") { o.word = x.w; o.pos = x.pos; o.choices = q.o.map(j => W[j].th); }
    else if (q.t === "w") { o.meaning = x.th; o.pos = x.pos; o.choices = q.o.map(j => W[j].w); }
    else if (q.t === "c") { const z = CLZ[q.w]; o.sent = z.s; o.meaning = x.th; o.pos = x.pos; o.choices = q.o.map(j => z.cap ? W[j].w[0].toUpperCase() + W[j].w.slice(1) : W[j].w); }
    else { o.say = x.w; o.choices = q.o.map(j => W[j].w); }
    const elapsed = (now - st.issued) / 1000;
    if (isSpeed(st)) { o.limit = CFG.SPEED_SECS; o.left = timeLeft(st, now); }
    else { o.limit = lim; o.left = Math.max(0, lim - elapsed); }
    const z = score({ correct: true, lv: x.lv, t: 99, hint: st.hint, streak: 0, g: q.t === "g" }); o.potential = z.total; o.speedMax = CFG.SPEED_MAX;
    return o;
  }
  const card = wi => { const x = W[wi]; return x.g ? { id: x.id, lv: x.lv, g: 1, topic: x.topic, kind: x.kind, text: x.text, a: x.ch[0], exp: x.exp } : { id: x.id, lv: x.lv, w: x.w, pos: x.pos, th: x.th, ex: x.ex, alt: x.alt }; };
  function answer(st, { choice = null, why = null } = {}, now) {
    if (st.answered) return { err: "no_question" };
    const q = st.qs[st.k], x = W[q.w], t = (now - st.issued) / 1000, tAdj = Math.max(0, t - CFG.GRACE), lim = limitOf(q);
    const late = isSpeed(st) ? now > st.deadline + CFG.LATE * 1000 : t > lim + CFG.LATE;
    let ok = false, w = "timeout";
    if (!late && why !== "away") {
      if (Number.isInteger(choice) && choice >= 0 && choice < 4 && !(st.hint && cut(st).includes(choice))) { ok = choice === q.c; w = ok ? "ok" : "wrong"; }
    } else if (why === "away") w = "away";
    st.streak = ok ? st.streak + 1 : 0; st.best = Math.max(st.best, st.streak);
    const z = score({ correct: ok, lv: x.lv, t: tAdj, hint: st.hint, streak: st.streak, g: q.t === "g" });
    st.score += z.total;
    if (isSpeed(st) && !ok && w === "wrong") st.deadline -= CFG.SPEED_PENALTY * 1000;
    st.res.push({ w: q.w, ok, why: w, t: Math.round(Math.min(lim, tAdj) * 100) / 100, pts: z.total, hint: st.hint, ty: q.t, fast: ok && t < CFG.FAST });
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

  return { CFG, TYPES, LVS, W, NV, byId, byLv, gByLv, gByTopic, TOPICS, unitsOf, pickSet, dailySet, unitSet, reviewSet, makeQ, score, newState, next, hint, answer, final, out, card,
    rng, hashStr, bitsToSet, setToBits, dayIndex, okType, overlap, CLZ };
}
