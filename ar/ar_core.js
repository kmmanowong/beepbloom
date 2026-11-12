// ARABIC QUIZ · แกนเกม (ใช้ร่วมทั้งเซิร์ฟเวอร์ _worker.js และโหมดพรีวิวในเบราว์เซอร์) · ต่อยอดจาก ENGLISH QUIZ (en_core.js)
// ไม่มี DOM / fetch — มีแค่คลังข้อ, ตัวสร้างโจทย์, ตัวคิดคะแนน และสถานะรอบเล่น (JSON ธรรมดา เก็บลง D1 ได้)
// DATA = { ver,
//   a: [[id, ชนิด L|F|S|A|R, ข้อความอาหรับ, คำอ่านไทย, ชื่อ/คำแปลไทย, กลุ่ม, บท(1–14), ข้อมูลเสริม]]   ← ด่านตัวอักษร (lv 0) สร้างด้วย tools/ar_letters.js
//   w: [[id, lv(1–6 = A1–C2), คำ(มีฮะเราะกาต), ชนิดคำ, ไทย, คำอ่านไทย, ราก, ประโยคตัวอย่าง (คำหลักอยู่ใน [ ]), คำแปลประโยค, คำอ่านอักษรโรมัน, ความหมายอังกฤษ, คำแปลประโยคอังกฤษ]],
//   q: [[รหัสข้อ, lv, หัวข้อ, ชนิด g|e|d|t, โจทย์ (t = [ไทย, อังกฤษ]), [ตัวเลือก; ตัวแรกถูก], คำอธิบายไทย, คำอธิบายอังกฤษ]], topics: { lv: [[หัวข้อ, ชื่อไทย, ชื่ออังกฤษ]] }, units0: [[k, th, en]] }
function makeARCore(DATA) {
  // ---------------- ค่าปรับสมดุล (แยกจาก UI) ----------------
  const CFG = {
    BASE: 100, LV_MULT: { 0: 1, 1: 1, 2: 1.15, 3: 1.3, 4: 1.5, 5: 1.75, 6: 2 },
    SPEED_MAX: 50, SPEED_FULL: 2, SPEED_ZERO: 10,
    HINT_MULT: 0.5,
    STREAK_EVERY: 5, STREAK_BONUS: 200, PERFECT_BONUS: 500,
    Q_LIMIT: 20, G_LIMIT: 30, LATE: 2, GRACE: 0.3,
    SPEED_SECS: 60, SPEED_PENALTY: 5, SPEED_MAX_Q: 80,
    N: 10, UNIT: 20, FAST: 1.2, FAST_FLAG: 4,
    MIX: { unseen: 0.6, revenge: 0.25 },
    DAILY_TYPES: ["m", "g", "w", "g", "c", "g", "m", "g", "w", "g"],
    DAILY0: ["n", "h", "N", "f", "h", "n", "s", "h", "r", "r"],
  };
  // ด่านตัวอักษร: n อักษร→ชื่อ · N ชื่อ→อักษร · f รูปตำแหน่ง→อักษร · h พยางค์→คำอ่าน · s อัล-→คำอ่าน · r อ่านคำ→คำอ่าน
  // คำศัพท์/ไวยากรณ์: m คำ→ความหมาย · w ความหมาย→คำ · c เติมคำในประโยค · l ฟังเสียง→ตัวเลือก (ไม่ใช้ในโหมดจัดอันดับ) · g ไวยากรณ์
  const TYPES0 = ["n", "N", "f", "h", "s", "r"], TYPES = ["m", "w", "c", "l", "g", ...TYPES0];
  const LVS = [0, 1, 2, 3, 4, 5, 6];
  const KIND_TYPES = { L: ["n", "N", "l"], F: ["f"], S: ["h", "l"], A: ["s"], R: ["r", "l"] };
  const W = [];
  for (const a of (DATA.a || [])) W.push({ i: W.length, id: a[0], lv: 0, a: 1, kind: a[1], ar: a[2], read: a[3], th: a[4], fam: a[5] || "", unit: a[6] || 0, x: a[7] || null, g: 0, quiz: true });
  for (const a of DATA.w) {
    const ex = a[7] || "", m = ex.match(/\[([^\]]+)\]/);
    W.push({ i: W.length, id: a[0], lv: a[1], ar: a[2], pos: a[3], th: a[4], read: a[5] || "", lat: a[9] || "", en: a[10] || "", exEn: a[11] || "", root: a[6] || "", ex: ex.replace(/[\[\]]/g, ""), exTh: a[8] || "",
      clz: m ? ex.replace(/\[[^\]]+\]/, "___") : null, g: 0, quiz: true });
  }
  for (const a of (DATA.q || [])) W.push({ i: W.length, id: 0, sid: a[0], lv: a[1], g: 1, topic: a[2], kind: a[3], text: a[4], ch: a[5], exp: a[6], expEn: a[7] || "", quiz: true });
  // ข้อไวยากรณ์: รหัสตัวเลขคงที่ = 100000 + ระดับ×10000 + ลำดับหัวข้อ×100 + เลขข้อ
  const TOPICS = DATA.topics || {}, TIDX = {};
  for (const L of LVS) (TOPICS[L] || []).forEach((t, k) => { TIDX[L + "|" + t[0]] = k + 1; });
  for (const x of W) if (x.g) { const tk = TIDX[x.lv + "|" + x.topic] || 99, nn = +(String(x.sid).match(/(\d+)$/) || [0, 0])[1]; x.id = 100000 + x.lv * 10000 + tk * 100 + nn; }
  const NV = W.filter(x => !x.g && !x.a).length;
  const byId = new Map(W.map(x => [x.id, x.i]));
  const byLv = {}, gByLv = {}, gByTopic = {}, aByKind = { L: [], F: [], S: [], A: [], R: [] };
  for (const L of LVS) { byLv[L] = []; gByLv[L] = []; }
  for (const x of W) {
    if (x.g) { gByLv[x.lv] && gByLv[x.lv].push(x.i); (gByTopic[x.lv + "|" + x.topic] = gByTopic[x.lv + "|" + x.topic] || []).push(x.i); }
    else { byLv[x.lv].push(x.i); if (x.a) aByKind[x.kind].push(x.i); }
  }
  const senses = s => String(s || "").toLowerCase().split(/[;；,]/).map(t => t.replace(/\(.*?\)/g, "").trim()).filter(t => t.length > 0);
  const SENSE = W.map(x => x.g || x.a ? new Set() : new Set(senses(x.th)));
  const strip = s => String(s || "").replace(/[ً-ْٰٓ]/g, "");
  const okType = (x, t) => x.g ? t === "g" : x.a ? KIND_TYPES[x.kind].includes(t) && (t !== "f" || !!(x.x && x.x.f)) : t === "g" || TYPES0.includes(t) ? false : t === "c" ? !!x.clz : true;

  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const shuffle = (a, r) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  function bitsToSet(b64) { const s = new Set(); if (typeof b64 !== "string" || b64.length > Math.ceil(W.length / 6) + 8) return s;
    let bin = ""; try { bin = atob(b64); } catch (e) { return s; } for (let i = 0; i < W.length && (i >> 3) < bin.length; i++) if (bin.charCodeAt(i >> 3) & (1 << (i & 7))) s.add(i); return s; }
  function setToBits(set) { const b = new Uint8Array(Math.ceil(W.length / 8)); for (const i of set) if (i >= 0 && i < W.length) b[i >> 3] |= 1 << (i & 7); let t = ""; for (const x of b) t += String.fromCharCode(x); return btoa(t); }
  const dayIndex = day => Math.floor(Date.parse(day + "T00:00:00Z") / 864e5);

  // ---------------- บทเรียน (Unit) ----------------
  // lv 0: 14 บทตามลำดับใน ar_letters.json (บทที่ยาวแบ่งย่อยบทละ 20 ข้อ) · lv 1+: บทคำศัพท์ 20 คำ สลับกับบทไวยากรณ์ (เหมือน ENGLISH QUIZ)
  const UNITS = {};
  { const u0 = [];
    for (const [k, th, en] of (DATA.units0 || [])) {
      const n = +k.slice(1), items = byLv[0].filter(i => W[i].unit === n);
      for (let s = 0; s < items.length; s += CFG.UNIT) { const a = items.slice(s, s + CFG.UNIT); if (a.length < 4 && u0.length && u0[u0.length - 1].src === n) { u0[u0.length - 1].push(...a); continue; } a.src = n; a.tname = th; a.tname_en = en; u0.push(a); }
    }
    UNITS[0] = u0; }
  for (const L of LVS.slice(1)) {
    const r = rng(hashStr("ar-units|" + L)), order = shuffle(byLv[L], r);
    const vu = []; for (let k = 0; k < order.length; k += CFG.UNIT) vu.push(order.slice(k, k + CFG.UNIT));
    if (vu.length > 1 && vu[vu.length - 1].length < CFG.UNIT / 2) { const last = vu.pop(); vu[vu.length - 1] = vu[vu.length - 1].concat(last); }
    const gu = (TOPICS[L] || []).map(t => { const a = (gByTopic[L + "|" + t[0]] || []).slice(); a.topic = t[0]; a.tname = t[1]; a.tname_en = t[2] || t[1]; return a; }).filter(a => a.length >= 4);
    const out = [], every = Math.max(1, Math.floor(vu.length / (gu.length + 1)));
    let gi = 0; vu.forEach((u, k) => { out.push(u); if ((k + 1) % every === 0 && gi < gu.length) out.push(gu[gi++]); });
    while (gi < gu.length) out.push(gu[gi++]);
    UNITS[L] = out;
  }
  const unitsOf = L => UNITS[L] || [];

  // ---------------- ตัวสร้างโจทย์ ----------------
  function overlap(a, b) { for (const s of SENSE[a]) if (SENSE[b].has(s)) return true; return false; }
  // ด่านตัวอักษร: ตัวหลอกจากกลุ่มรูปร่างเดียวกันก่อน (ب ت ث ن ي · ج ح خ · ...) แล้วค่อยชนิดเดียวกันทั้งหมด
  function distract0(wi, t, r) {
    const x = W[wi], pool = aByKind[x.kind], out = [], usedA = new Set([x.ar]), usedR = new Set([x.read, x.th]);
    const key = j => t === "h" || t === "s" || t === "r" ? W[j].read : t === "n" ? W[j].th : W[j].ar;
    const ok = j => { const y = W[j]; if (j === wi || usedA.has(y.ar) || usedR.has(key(j))) return false;
      if (t === "f" && !(y.x && y.x.f)) return false;
      if (x.kind === "R" && Math.abs([...strip(y.ar)].length - [...strip(x.ar)].length) > 2) return false;
      return true; };
    const take = j => { out.push(j); usedA.add(W[j].ar); usedR.add(key(j)); };
    // h: ตัวหลอกที่พยัญชนะเดียวกันแต่สระต่าง (ฝึกแยกฮะเราะกาต) ก่อน
    if (x.kind === "S") for (const j of shuffle(pool, r)) { if (out.length >= 2) break; if (W[j].fam === x.fam && ok(j)) take(j); }
    // s: ตัวหลอกที่อ่าน อัล- ผิดกฎ (เก็บไว้ใน x.x.bad)
    if (x.kind === "A" && x.x && x.x.bad) return { bad: x.x.bad, rest: shuffle(pool, r).filter(ok).slice(0, 2) };
    if (x.kind === "L" || x.kind === "F") for (const j of shuffle(pool, r)) { if (out.length >= 3) break; if (W[j].fam && W[j].fam === x.fam && ok(j)) take(j); }
    for (const j of shuffle(pool, r)) { if (out.length >= 3) break; if (ok(j)) take(j); }
    return out;
  }
  function distract(wi, t, r) {
    const x = W[wi], near = [x.lv, Math.max(1, x.lv - 1), Math.min(6, x.lv + 1)];
    const out = [], usedW = new Set([strip(x.ar)]), usedM = [];
    const ok = (j, strictPos) => { const y = W[j]; if (j === wi || y.g || y.a || usedW.has(strip(y.ar)) || overlap(wi, j) || usedM.some(m => overlap(m, j))) return false;
      if (y.th === x.th) return false;
      if (strictPos && y.pos !== x.pos) return false;
      if ((t === "c" || t === "l") && (/ /.test(y.ar) !== / /.test(x.ar))) return false;
      if (t === "l" && Math.abs([...strip(y.ar)].length - [...strip(x.ar)].length) > 2) return false;
      return true; };
    const take = j => { out.push(j); usedW.add(strip(W[j].ar)); usedM.push(j); };
    if (t === "l") for (const j of shuffle(byLv[x.lv].concat(near.flatMap(L => L !== x.lv ? byLv[L] : [])), r)) { if (out.length >= 2) break; if (strip(W[j].ar)[0] === strip(x.ar)[0] && ok(j, false)) take(j); }
    for (const pass of [0, 1, 2, 3]) {
      if (out.length >= 3) break;
      const pool = pass === 0 ? byLv[x.lv] : pass === 1 ? near.flatMap(L => byLv[L] || []) : LVS.slice(1).flatMap(L => byLv[L]);
      for (const j of shuffle(pool, r)) { if (out.length >= 3) break; if (ok(j, pass < 3)) take(j); }
    }
    return out;
  }
  function makeQ(wi, t, r) {
    const x = W[wi];
    if (x.g) { const o = shuffle([0, 1, 2, 3], r); return { t: "g", w: wi, o, c: o.indexOf(0) }; }
    if (x.a) {
      const d = distract0(wi, t, r);
      if (d.bad) { if (d.rest.length < 2) return null; const o = shuffle([wi, -1, ...d.rest], r); return { t, w: wi, o, c: o.indexOf(wi) }; }   // -1 = คำอ่านผิดกฎ อัล-
      if (d.length < 3) return null;
      const o = shuffle([wi, ...d], r); return { t, w: wi, o, c: o.indexOf(wi) };
    }
    const d = distract(wi, t, r); if (d.length < 3) return null;
    const o = shuffle([wi, ...d], r);
    return { t, w: wi, o, c: o.indexOf(wi) };
  }
  function pickSet({ lv, count = CFG.N, seed = 1, types = null, plan = null, pool = null, hist = null }) {
    const r = rng(seed);
    const want = (types && types.length ? types : lv === 0 ? TYPES0 : ["m", "w", "c", "l", "g"]).filter(t => TYPES.includes(t));
    const base = pool ? pool.slice() : (byLv[lv] || []).concat(want.includes("g") ? (gByLv[lv] || []) : []);
    const seen = hist && hist.seen || new Set(), wrong = hist && hist.wrong || new Set();
    const sh = shuffle(base, r), out = [], used = new Set();
    for (let k = 0; k < count && out.length < count; k++) {
      const slot = plan ? [plan[out.length % plan.length]] : null;
      const roll = r(), M = CFG.MIX;
      const buckets = hist ? (roll < M.unseen ? ["unseen", "any"] : roll < M.unseen + M.revenge ? ["wrong", "unseen", "any"] : ["any"]) : ["any"];
      let q = null;
      for (const pass of slot ? [slot, want] : [want]) {   // ช่องในแผนหาข้อไม่ได้ → ใช้ชนิดอื่นที่อนุญาต
        for (const b of buckets) {
          for (const i of sh) {
            if (used.has(i)) continue;
            if (b === "unseen" && seen.has(i)) continue;
            if (b === "wrong" && !wrong.has(i)) continue;
            const x = W[i], cand = pass.filter(t => okType(x, t));
            if (!cand.length) continue;
            const t = cand[(out.length + Math.floor(r() * cand.length)) % cand.length];
            q = makeQ(i, t, r); if (q) { used.add(i); break; }
          }
          if (q) break;
        }
        if (q) break;
      }
      if (!q) break;
      out.push(q);
    }
    return out;
  }
  function dailySet(day, lv, ver) {
    const seed = hashStr("ar-daily|" + day + "|" + lv + "|" + ver);
    return lv === 0 ? pickSet({ lv, seed, plan: CFG.DAILY0, types: TYPES0 }) : pickSet({ lv, seed, plan: CFG.DAILY_TYPES, types: ["m", "w", "c", "g"] });
  }
  function unitSet(lv, u, seed, hist, types) {
    const pool = (UNITS[lv] || [])[u - 1]; if (!pool) return [];
    if (lv === 0) {
      const want = types && types.length ? types : TYPES0.concat(["l"]);
      if (pool.length >= CFG.N) return pickSet({ lv, pool, seed, hist, types: want, count: CFG.N });
      // บทอักษรที่มีไม่กี่ตัว: ถามตัวละหลายแบบ (ชื่อ → หาอักษร → ฟังเสียง) จนครบ 10 ข้อ ไม่ให้ข้อซ้ำติดกัน
      const r = rng(seed), kinds = want.filter(t => pool.some(i => okType(W[i], t))), out = [], seen = new Set();
      for (let round = 0; out.length < CFG.N && round < 6; round++)
        for (const t of shuffle(kinds, r)) {
          for (const q of pickSet({ lv, pool, seed: (seed ^ Math.imul(round * 7 + 1, 2654435761)) >>> 0, types: [t], count: pool.length })) {
            if (out.length >= CFG.N || seen.has(q.w + "|" + q.t)) continue;
            if (out.length && out[out.length - 1].w === q.w) continue;
            seen.add(q.w + "|" + q.t); out.push(q);
          }
          if (out.length >= CFG.N) break;
        }
      return out;
    }
    if (pool.topic) return pickSet({ lv, pool, seed, hist, types: ["g"], count: CFG.N });
    return pickSet({ lv, pool, seed, hist, types: (types || ["m", "w", "c", "l"]).filter(t => t !== "g"), count: CFG.N });
  }
  function reviewSet(ids, seed, types) {
    const pool = [...new Set((ids || []).map(id => byId.get(id)).filter(i => i != null && W[i].quiz))];
    return pickSet({ lv: 1, pool, seed, types: (types && types.length ? types : ["m", "w", "c", "l"]).concat(["g"], TYPES0), count: Math.min(CFG.N, pool.length) });
  }

  // ---------------- ScoreEngine ----------------
  function score({ correct, lv, t, hint, streak, g }) {
    const z = { base: 0, levelBonus: 0, hintPenalty: 0, speedBonus: 0, streakBonus: 0, total: 0 };
    if (!correct) return z;
    const mult = CFG.LV_MULT[lv] || 1;
    z.base = CFG.BASE; z.levelBonus = Math.round(CFG.BASE * (mult - 1));
    if (hint) z.hintPenalty = Math.round((z.base + z.levelBonus) * (1 - CFG.HINT_MULT));
    const zero = g ? CFG.SPEED_ZERO + 6 : CFG.SPEED_ZERO, full = g ? CFG.SPEED_FULL + 3 : CFG.SPEED_FULL;
    const sp = Math.max(0, Math.min(1, (zero - t) / (zero - full)));
    z.speedBonus = Math.round(CFG.SPEED_MAX * sp / 5) * 5;
    if (streak > 0 && streak % CFG.STREAK_EVERY === 0) z.streakBonus = CFG.STREAK_BONUS;
    z.total = z.base + z.levelBonus - z.hintPenalty + z.speedBonus + z.streakBonus;
    return z;
  }

  // ---------------- สถานะรอบเล่น ----------------
  // mode: daily | unit | classic | speed | review | room
  function newState(o) {
    return { v: 1, mode: o.mode, lv: o.lv == null ? 1 : o.lv, unit: o.unit || 0, day: o.day || null, types: o.types || null, qs: o.qs || [], k: -1, hint: false, issued: 0, answered: true,
      res: [], streak: 0, best: 0, score: 0, seed: o.seed >>> 0, started: 0, deadline: 0, hist: o.histBits || null };
  }
  const isSpeed = st => st.mode === "speed";
  const limitOf = q => q && q.t === "g" ? CFG.G_LIMIT : CFG.Q_LIMIT;
  function speedNextQ(st) {
    const k = st.qs.length, used = new Set(st.qs.map(q => q.w));
    const hist = st.hist ? { seen: bitsToSet(st.hist.seen), wrong: bitsToSet(st.hist.wrong) } : null;
    const types = (st.types || (st.lv === 0 ? TYPES0 : ["m", "w", "g"])).filter(t => t !== "l");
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
  // ตัวเลือกของด่านตัวอักษร
  function choice0(q, j) {
    const x = W[q.w];
    if (j === -1) return { read: x.x.bad, lat: x.x.badLat };
    const y = W[j], X = y.x || {};
    if (q.t === "n") return { th: y.th, read: y.read, nlat: X.nlat, lat: X.lat };
    if (q.t === "N" || q.t === "f" || (q.t === "l" && x.kind === "L")) return { ar: y.ar };
    if (q.t === "l") return { ar: y.ar };
    return { read: y.read, lat: X.lat };
  }
  // ส่วนที่ส่งให้ผู้เล่น: โจทย์ + ตัวเลือก · ไม่มีเฉลย
  function out(st, now) {
    const q = st.qs[st.k], x = W[q.w], lim = limitOf(q);
    const o = { k: st.k, n: total(st), mode: st.mode, lv: x.lv, t: q.t, hint: st.hint, removed: st.hint ? cut(st) : [], streak: st.streak, score: st.score };
    if (q.t === "g") { o.kind = x.kind; o.text = x.text; o.topic = x.topic; o.choices = q.o.map(j => x.ch[j]); }
    else if (x.a) {
      o.kind = x.kind; o.choices = q.o.map(j => choice0(q, j));
      if (q.t === "n" || q.t === "h" || q.t === "s" || q.t === "r") o.ar = x.ar;
      else if (q.t === "N") { o.name = x.th; o.read = x.read; o.nameLat = x.x.nlat; o.lat = x.x.lat; }
      else if (q.t === "f") { const pos = ["ini", "med", "fin"][Math.floor(rng((st.seed ^ (st.k + 1) * 97) >>> 0)() * 3)]; o.form = x.x.f[pos]; o.pos = pos; }
      else if (q.t === "l") o.say = x.x && x.x.say || x.ar;
    }
    else if (q.t === "m") { o.ar = x.ar; o.read = x.read; o.lat = x.lat; o.pos = x.pos; o.choices = q.o.map(j => ({ mean: W[j].th, meanEn: W[j].en })); }
    else if (q.t === "w") { o.meaning = x.th; o.meaningEn = x.en; o.pos = x.pos; o.choices = q.o.map(j => ({ ar: W[j].ar, read: W[j].read, lat: W[j].lat })); }
    else if (q.t === "c") { o.sent = x.clz; o.meaning = x.th; o.meaningEn = x.en; o.pos = x.pos; o.choices = q.o.map(j => ({ ar: W[j].ar, read: W[j].read, lat: W[j].lat })); }
    else { o.say = x.ar; o.choices = q.o.map(j => ({ ar: W[j].ar, read: W[j].read, lat: W[j].lat })); }
    const elapsed = (now - st.issued) / 1000;
    if (isSpeed(st)) { o.limit = CFG.SPEED_SECS; o.left = timeLeft(st, now); }
    else { o.limit = lim; o.left = Math.max(0, lim - elapsed); }
    const z = score({ correct: true, lv: x.lv, t: 99, hint: st.hint, streak: 0, g: q.t === "g" }); o.potential = z.total; o.speedMax = CFG.SPEED_MAX;
    return o;
  }
  const card = wi => { const x = W[wi];
    if (x.g) return { id: x.id, lv: x.lv, g: 1, topic: x.topic, kind: x.kind, text: x.text, a: x.ch[0], exp: x.exp, expEn: x.expEn };
    if (x.a) return { id: x.id, lv: 0, a: 1, kind: x.kind, ar: x.ar, read: x.read, th: x.th, lat: x.x && x.x.lat, nlat: x.x && x.x.nlat, en: x.x && x.x.en, x: x.x && { sound: x.x.sound, soundEn: x.x.soundEn, f: x.x.f, ex: x.x.ex } };
    return { id: x.id, lv: x.lv, ar: x.ar, read: x.read, lat: x.lat, pos: x.pos, th: x.th, en: x.en, root: x.root, ex: x.ex, exTh: x.exTh, exEn: x.exEn }; };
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

  return { CFG, TYPES, TYPES0, LVS, W, NV, byId, byLv, gByLv, gByTopic, TOPICS, unitsOf, pickSet, dailySet, unitSet, reviewSet, makeQ, score, newState, next, hint, answer, final, out, card,
    rng, hashStr, bitsToSet, setToBits, dayIndex, okType, overlap, strip };
}
