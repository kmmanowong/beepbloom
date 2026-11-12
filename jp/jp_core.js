// JLPT Japanese Quiz · แกนเกม (ใช้ร่วมทั้งเซิร์ฟเวอร์ _worker.js และโหมดพรีวิวในเบราว์เซอร์)
// ไม่มี DOM / fetch — มีแค่ข้อมูลคำศัพท์, ตัวสร้างโจทย์, ตัวคิดคะแนน และสถานะรอบเล่น (JSON ธรรมดา เก็บลง D1 ได้)
// DATA = { ver, w: [[id, lv, word, reading, hasKanji, group, th, en, ex|0, common], ...] }  ex = [ประโยคญี่ปุ่น, คำแปลอังกฤษ, คำที่อยู่ในประโยค]
// ด่านคานะ (lv 0, id 100000+): [id, 0, ตัวอักษร/คำ, ตัวคู่อีกชุด|"", มีตัวคู่, group 10–13, "คำอ่านไทย (โรมาจิ)", "โรมาจิ", 0, 0, บทที่]
//   group 10 ฮิรางานะ · 11 คาตาคานะ · 12 คำฮิรางานะ · 13 คำคาตาคานะ (สร้างด้วย jp/tools/jp_kana.js)
function makeJPCore(DATA) {
  // ---------------- ค่าปรับสมดุล (แยกจาก UI) ----------------
  const CFG = {
    BASE: 100, LV_MULT: { 0: 1, 5: 1, 4: 1.2, 3: 1.5, 2: 1.8, 1: 2.2 },   // N1 ยากสุดได้คะแนนมากสุด
    SPEED_MAX: 50, SPEED_FULL: 2, SPEED_ZERO: 10,                    // ตอบไวกว่า 2 วิ +50 เต็ม · ช้ากว่า 10 วิไม่ได้โบนัส
    HINT_MULT: 0.5,                                                  // ใช้ตัวช่วย 50:50 ได้คะแนนครึ่งเดียว
    STREAK_EVERY: 5, STREAK_BONUS: 200, PERFECT_BONUS: 500,
    Q_LIMIT: 20, S_LIMIT: 30, LATE: 2, GRACE: 0.3,                   // 20 วิ/ข้อ (ข้อเติมประโยค 30 วิ)
    SPEED_SECS: 60, SPEED_PENALTY: 5, SPEED_MAX_Q: 80,               // Speed Run: 60 วิ · ตอบผิดหัก 5 วิ
    N: 10, UNIT: 20, FAST: 1.2, FAST_FLAG: 4,
    MIX: { unseen: 0.6, revenge: 0.25 },                              // ใหม่ 60% · เคยผิด 25% · ที่เหลือสุ่ม
    DAILY_TYPES: ["m", "m", "w", "r", "m", "s", "w", "r", "s", "m"],
  };
  const TYPES = ["m", "w", "r", "s"];   // m = คำ→ความหมาย · w = ความหมาย→คำ · r = คันจิ→คำอ่าน · s = เติมคำในประโยค
  const LVS = [0, 5, 4, 3, 2, 1];   // 0 = ด่านคานะ (ฮิรางานะ/คาตาคานะ)
  const W = DATA.w.map((a, i) => ({ i, id: a[0], lv: a[1], w: a[2], r: a[3], k: !!a[4] && a[2] !== a[3], g: a[5], th: a[6], en: a[7], ex: a[8] || null, u: a[10] || 0 }));
  const byId = new Map(W.map(x => [x.id, x.i]));
  const byLv = {}; for (const L of LVS) byLv[L] = [];
  for (const x of W) if (byLv[x.lv]) byLv[x.lv].push(x.i);
  const senses = s => String(s || "").toLowerCase().split(/[;；]/).map(t => t.replace(/\(.*?\)|（.*?）/g, "").replace(/^to\s+/, "").trim()).filter(Boolean);
  const SENSE = W.map(x => new Set([...senses(x.th), ...senses(x.en)]));
  const okType = (x, t) => t === "r" ? x.k : t === "s" ? !!x.ex : true;

  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  function bitsToSet(b64) { const s = new Set(); if (typeof b64 !== "string" || b64.length > Math.ceil(W.length / 6) + 8) return s;
    let bin = ""; try { bin = atob(b64); } catch (e) { return s; } for (let i = 0; i < W.length && (i >> 3) < bin.length; i++) if (bin.charCodeAt(i >> 3) & (1 << (i & 7))) s.add(i); return s; }
  function setToBits(set) { const b = new Uint8Array(Math.ceil(W.length / 8)); for (const i of set) if (i >= 0 && i < W.length) b[i >> 3] |= 1 << (i & 7); let t = ""; for (const x of b) t += String.fromCharCode(x); return btoa(t); }
  const dayIndex = day => Math.floor(Date.parse(day + "T00:00:00Z") / 864e5);

  // ---------------- บทเรียน (Unit) ----------------
  // แต่ละระดับแบ่งเป็นบทละ 20 คำ: คำที่ใช้บ่อยมาก่อน แล้วสลับลำดับแบบคงที่ (ทุกคนได้บทเดียวกัน)
  const UNITS = {};
  { const u = []; for (const i of byLv[0]) { const n = W[i].u - 1; (u[n] = u[n] || []).push(i); } UNITS[0] = u.filter(Boolean); }   // คานะ: บทตามลำดับตาราง (กำหนดในข้อมูล)
  for (const L of LVS) {
    if (L === 0) continue;
    const r = rng(hashStr("jp-units|" + L)), list = byLv[L];
    const order = shuffle(list, r).sort((a, b) => (DATA.w[b][9] || 0) - (DATA.w[a][9] || 0));
    const u = []; for (let k = 0; k < order.length; k += CFG.UNIT) u.push(order.slice(k, k + CFG.UNIT));
    if (u.length > 1 && u[u.length - 1].length < CFG.UNIT / 2) { const last = u.pop(); u[u.length - 1] = u[u.length - 1].concat(last); }
    UNITS[L] = u;
  }
  const unitsOf = L => UNITS[L] || [];

  // ---------------- ตัวสร้างโจทย์ ----------------
  // ตัวหลอกมาจากระดับเดียวกัน + ชนิดคำเดียวกัน (คำนาม/กริยา/คุณศัพท์/วิเศษณ์) และความหมายต้องไม่ซ้อนกับคำตอบ
  function overlap(a, b) { for (const s of SENSE[a]) if (SENSE[b].has(s)) return true; return false; }
  // คานะ: ตัวหลอกจากตัวที่หน้าตาคล้ายก่อน (さ/ち · シ/ツ) แล้วจากบทเดียวกัน · คำอ่านต้องไม่ซ้ำคำตอบ (ざ/さ อ่านไทยเหมือนกันจึงไม่หลอกกัน)
  const LOOK = ["さちきせ", "ぬめあおの", "ねれわ", "るろ", "はほけ", "いりこに", "うらつろ", "たなに", "まもよ", "しつ", "くへ", "そん", "かや", "みよ", "えん",
    "シツンソ", "クケタワウフヌラ", "ロコユヨ", "チテナ", "ノメヌ", "アマム", "セヒヤ", "ルレ", "オキホ", "エニュ", "スヌ", "トドイ", "ハル", "カヤ"];
  const base = s => [...String(s).normalize("NFD")].filter(c => c !== "゙" && c !== "゚");   // が → か (ตัดเครื่องหมายเสียงขุ่น)
  const LOOKOF = new Map(); LOOK.forEach((g, n) => { for (const c of g) { if (!LOOKOF.has(c)) LOOKOF.set(c, new Set()); LOOKOF.get(c).add(n); } });
  function looks(a, b) { const A = base(a), B = base(b); let s = 0;
    for (let k = 0; k < Math.min(A.length, B.length); k++) { if (A[k] === B[k]) { s += 0.5; continue; } const g = LOOKOF.get(A[k]), h = LOOKOF.get(B[k]); if (g && h && [...h].some(n => g.has(n))) s += 1; }
    return s - Math.abs(A.length - B.length) * 0.5; }
  function distractKana(wi, t, r) {
    const x = W[wi], key = t === "r" ? (y => y.r) : (y => y.w), out = [], used = new Set([key(x)]);
    const ok = j => { const y = W[j]; if (used.has(key(y)) || overlap(wi, j) || out.some(m => overlap(m, j))) return false; return t !== "r" || y.k; };
    const cand = byLv[0].filter(j => j !== wi && W[j].g === x.g), sc = new Map(cand.map(j => [j, looks(key(x), key(W[j])) + (W[j].u === x.u ? 0.6 : W[j].u < x.u ? 0.3 : -2) + r() * 0.8]));   // ตัวจากบทที่ยังไม่เรียนใช้เป็นตัวหลอกท้ายสุด
    for (const j of cand.sort((a, b) => sc.get(b) - sc.get(a))) { if (out.length >= 3) break; if (ok(j)) { out.push(j); used.add(key(W[j])); } }
    return out;
  }
  function distract(wi, t, r) {
    if (W[wi].lv === 0) return distractKana(wi, t, r);
    const x = W[wi], near = [x.lv, x.lv === 1 ? 2 : x.lv - 1, x.lv === 5 ? 4 : x.lv + 1];
    const out = [], usedW = new Set([x.w]), usedR = new Set([x.r]), usedM = [];
    const xk = [...x.w].filter(c => /[\u3400-\u9fff]/.test(c));   // ตัวหลอกที่ใช้คันจิเดียวกัน (เช่น 集まる/集める) ความหมายมักใกล้กันเกินไป ใช้เฉพาะข้อคำอ่าน
    const ok = j => { const y = W[j]; if (j === wi || usedW.has(y.w) || overlap(wi, j) || usedM.some(m => overlap(m, j))) return false;
      if (t !== "r" && xk.some(c => y.w.includes(c))) return false;
      if (t === "r") { if (!y.k || usedR.has(y.r) || Math.abs([...y.r].length - [...x.r].length) > 1) return false; }
      else if (t === "w" || t === "s") { if (usedR.has(y.r)) return false; }
      return true; };
    const take = j => { out.push(j); usedW.add(W[j].w); usedR.add(W[j].r); usedM.push(j); };
    // คำอ่าน: ให้ความสำคัญกับคำที่ใช้คันจิตัวเดียวกัน (หลอกได้เนียนกว่า)
    if (t === "r") {
      const ks = [...x.w].filter(c => /[㐀-鿿]/.test(c));
      const same = shuffle(W.filter(y => y.i !== wi && y.k && ks.some(c => y.w.includes(c))).map(y => y.i), r);
      for (const j of same) { if (out.length >= 2) break; if (ok(j)) take(j); }
    }
    for (const pass of [0, 1, 2]) {
      if (out.length >= 3) break;
      const pool = pass === 0 ? byLv[x.lv].filter(j => W[j].g === x.g) : pass === 1 ? near.flatMap(L => byLv[L] || []).filter(j => W[j].g === x.g) : W.filter(y => y.lv > 0).map(y => y.i);
      const sh = shuffle(pool, r);
      for (const j of sh) { if (out.length >= 3) break; if (ok(j)) take(j); }
    }
    return out;
  }
  function makeQ(wi, t, r) {
    const d = distract(wi, t, r); if (d.length < 3) return null;
    const o = shuffle([wi, ...d], r);
    return { t, w: wi, o, c: o.indexOf(wi) };
  }
  // ชนิดโจทย์ที่ใช้ได้กับคำนี้ เรียงตามลำดับที่อยากได้
  function typeFor(x, want, k, r) {
    const list = (want && want.length ? want : TYPES).filter(t => okType(x, t));
    if (!list.length) return okType(x, "m") ? "m" : null;
    return list[(k + Math.floor(r() * list.length)) % list.length];
  }
  // ชุดคำถาม: คำไม่ซ้ำ · ผสม ใหม่/เคยผิด ตามสัดส่วน · seed เดียวกัน = ชุดเดียวกันทุกคน
  function pickSet({ lv, count = CFG.N, seed = 1, types = null, plan = null, pool = null, hist = null, commonFirst = false }) {
    const r = rng(seed);
    let base = (pool || byLv[lv] || []).slice();
    if (types && types.length) base = base.filter(i => types.some(t => okType(W[i], t)));
    if (commonFirst) { const c = base.filter(i => DATA.w[i][9]); if (c.length >= count * 3) base = c; }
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
          const t = typeFor(W[i], plan ? [plan[out.length % plan.length]] : types, out.length, r); if (!t) { used.add(i); continue; }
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
  function dailySet(day, lv, ver) { return pickSet({ lv, seed: hashStr("jp-daily|" + day + "|" + lv + "|" + ver), plan: CFG.DAILY_TYPES, commonFirst: true }); }
  function unitSet(lv, u, seed, hist) { const pool = (UNITS[lv] || [])[u - 1]; if (!pool) return []; return pickSet({ lv, pool, seed, hist, count: CFG.N }); }
  function reviewSet(ids, seed) {
    const pool = [...new Set((ids || []).map(id => byId.get(id)).filter(i => i != null))];
    return pickSet({ lv: 5, pool, seed, count: Math.min(CFG.N, pool.length) });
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
    return { v: 1, mode: o.mode, lv: o.lv ?? 5, unit: o.unit || 0, day: o.day || null, types: o.types || null, qs: o.qs || [], k: -1, hint: false, issued: 0, answered: true,
      res: [], streak: 0, best: 0, score: 0, seed: o.seed >>> 0, started: 0, deadline: 0, hist: o.histBits || null };
  }
  const isSpeed = st => st.mode === "speed";
  const limitOf = (st, q) => q && q.t === "s" ? CFG.S_LIMIT : CFG.Q_LIMIT;
  function speedNextQ(st) {
    const k = st.qs.length, used = new Set(st.qs.map(q => q.w));
    const hist = st.hist ? { seen: bitsToSet(st.hist.seen), wrong: bitsToSet(st.hist.wrong) } : null;
    const pool = byLv[st.lv].filter(i => !used.has(i));
    const q = pickSet({ lv: st.lv, pool, count: 1, seed: (st.seed ^ Math.imul(k + 1, 2654435761)) >>> 0, types: st.types || ["m", "w", "r"], hist })[0];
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
  // ตัวช่วย 50:50 : ตัดตัวเลือกผิดออก 2 ข้อ (ได้คะแนนครึ่งเดียว)
  function cut(st) { const q = st.qs[st.k], wrong = [0, 1, 2, 3].filter(j => j !== q.c), r = rng((st.seed ^ Math.imul(st.k + 11, 2246822519)) >>> 0); return shuffle(wrong, r).slice(0, 2).sort(); }
  function hint(st, now) {
    if (st.answered) return { err: "no_question" };
    if (st.hint) return { err: "no_more" };
    st.hint = true;
    return { q: out(st, now) };
  }
  const blank = x => { const e = x.ex; if (!e) return ""; const p = e[0].indexOf(e[2]); return p < 0 ? e[0] : e[0].slice(0, p) + "＿＿" + e[0].slice(p + e[2].length); };
  // ส่วนที่ส่งให้ผู้เล่น: โจทย์ + ตัวเลือก · ไม่มีเฉลย · ไม่มี id คำ
  function out(st, now) {
    const q = st.qs[st.k], x = W[q.w], lim = limitOf(st, q);
    const o = { k: st.k, n: total(st), mode: st.mode, lv: x.lv, t: q.t, hint: st.hint, removed: st.hint ? cut(st) : [], streak: st.streak, score: st.score };
    const kana = x.lv === 0;   // คานะ: ไม่โชว์ตัวคู่ใต้โจทย์/ตัวเลือก (จะเฉลยข้อ ฮิรางานะ↔คาตาคานะ)
    if (q.t === "m") { o.word = x.w; o.reading = x.k && !kana ? x.r : ""; o.choices = q.o.map(j => [W[j].th, W[j].en]); }
    else if (q.t === "w") { o.meaning = [x.th, x.en]; o.choices = q.o.map(j => ({ w: W[j].w, r: W[j].k && !kana ? W[j].r : "" })); }
    else if (q.t === "r") { o.word = x.w; o.choices = q.o.map(j => W[j].r); }
    else { o.sent = blank(x); o.choices = q.o.map(j => ({ w: W[j].w, r: W[j].k ? W[j].r : "" })); }
    const elapsed = (now - st.issued) / 1000;
    if (isSpeed(st)) { o.limit = CFG.SPEED_SECS; o.left = timeLeft(st, now); o.qleft = Math.max(0, lim - elapsed); }
    else { o.limit = lim; o.left = Math.max(0, lim - elapsed); }
    const z = score({ correct: true, lv: x.lv, t: 99, hint: st.hint, streak: 0 }); o.potential = z.total; o.speedMax = CFG.SPEED_MAX;
    return o;
  }
  // บัตรคำ (เปิดเผยหลังตอบแล้วเท่านั้น)
  const card = wi => { const x = W[wi]; return { id: x.id, lv: x.lv, w: x.w, r: x.r, k: x.k, g: x.g, th: x.th, en: x.en, ex: x.ex ? [x.ex[0], x.ex[1]] : null }; };
  // ตอบ: choice = 0..3 · why = "timeout" | "away"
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
    const perfect = !isSpeed(st) && n > 0 && ok === n;
    const tot = st.score + (perfect ? CFG.PERFECT_BONUS : 0);
    return { mode: st.mode, lv: st.lv, unit: st.unit, day: st.day, score: tot, perfect, perfectBonus: perfect ? CFG.PERFECT_BONUS : 0, ok, n, bestStreak: st.best,
      acc: n ? Math.round(100 * ok / n) : 0, hints: res.filter(r => r.hint).length,
      fastest: times.length ? Math.min(...times) : null, avg: n ? Math.round(res.reduce((a, r) => a + r.t, 0) / n * 10) / 10 : null,
      ms: Math.round(res.reduce((a, r) => a + r.t, 0) * 1000), flag: res.filter(r => r.fast).length >= CFG.FAST_FLAG,
      res: res.map(r => ({ id: W[r.w].id, ok: r.ok, why: r.why, t: r.t, pts: r.pts, hint: r.hint, ty: r.ty, word: card(r.w) })) };
  }

  return { CFG, TYPES, LVS, W, byId, byLv, unitsOf, pickSet, dailySet, unitSet, reviewSet, makeQ, score, newState, next, hint, answer, final, out, card,
    rng, hashStr, bitsToSet, setToBits, dayIndex, okType, overlap, blank };
}
