// ===================== TYPING SPROUT · แกนกลาง (ใช้ร่วมกันทั้งหน้าเว็บและเซิร์ฟเวอร์) =====================
// แป้นพิมพ์ไทยเกษมณี / อังกฤษ QWERTY · คอร์สปลดล็อกทีละปุ่ม · ตัวสร้างบทเรียน · เกม "งอกไว" แบบจำลองซ้ำได้ (เซิร์ฟเวอร์เล่นซ้ำจากบันทึกการกดเพื่อคิดคะแนนเอง)
// ภาษาไทยตรวจทีละตัวอักษรตามลำดับการกด (สระบน/ล่างและวรรณยุกต์นับเป็นการกดหนึ่งครั้ง) จึงไม่ต้องพึ่งรูปร่างตัวอักษรที่แสดงผล
function makeTYCore(DATA) {
  "use strict";
  const CFG = { DAILY_MS: 60000, LANES: 3, LIVES: 3, MAX_KEYS: 3000, MIN_GAP: 28 };
  // ---------- สุ่มแบบกำหนดผลได้ ----------
  const hashStr = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0 } return h >>> 0 };
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } };
  const pick = (a, r) => a[Math.floor(r() * a.length)];
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
  const chars = s => Array.from(String(s || ""));

  // ---------- แป้นพิมพ์ (รหัสปุ่มจริง → [ปกติ, Shift]) ----------
  const ROWS = [
    ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9", "Digit0", "Minus", "Equal"],
    ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI", "KeyO", "KeyP", "BracketLeft", "BracketRight", "Backslash"],
    ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon", "Quote"],
    ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period", "Slash"]
  ];
  const TH = { Digit1: "ๅ+", Digit2: "/๑", Digit3: "-๒", Digit4: "ภ๓", Digit5: "ถ๔", Digit6: "ุู", Digit7: "ึ฿", Digit8: "ค๕", Digit9: "ต๖", Digit0: "จ๗", Minus: "ข๘", Equal: "ช๙",
    KeyQ: "ๆ๐", KeyW: "ไ\"", KeyE: "ำฎ", KeyR: "พฑ", KeyT: "ะธ", KeyY: "ัํ", KeyU: "ี๊", KeyI: "รณ", KeyO: "นฯ", KeyP: "ยญ", BracketLeft: "บฐ", BracketRight: "ล,", Backslash: "ฃฅ",
    KeyA: "ฟฤ", KeyS: "หฆ", KeyD: "กฏ", KeyF: "ดโ", KeyG: "เฌ", KeyH: "้็", KeyJ: "่๋", KeyK: "าษ", KeyL: "สศ", Semicolon: "วซ", Quote: "ง.",
    KeyZ: "ผ(", KeyX: "ป)", KeyC: "แฉ", KeyV: "อฮ", KeyB: "ิฺ", KeyN: "ื์", KeyM: "ท?", Comma: "มฒ", Period: "ใฬ", Slash: "ฝฦ", Space: "  " };
  const EN = { Digit1: "1!", Digit2: "2@", Digit3: "3#", Digit4: "4$", Digit5: "5%", Digit6: "6^", Digit7: "7&", Digit8: "8*", Digit9: "9(", Digit0: "0)", Minus: "-_", Equal: "=+",
    KeyQ: "qQ", KeyW: "wW", KeyE: "eE", KeyR: "rR", KeyT: "tT", KeyY: "yY", KeyU: "uU", KeyI: "iI", KeyO: "oO", KeyP: "pP", BracketLeft: "[{", BracketRight: "]}", Backslash: "\\|",
    KeyA: "aA", KeyS: "sS", KeyD: "dD", KeyF: "fF", KeyG: "gG", KeyH: "hH", KeyJ: "jJ", KeyK: "kK", KeyL: "lL", Semicolon: ";:", Quote: "'\"",
    KeyZ: "zZ", KeyX: "xX", KeyC: "cC", KeyV: "vV", KeyB: "bB", KeyN: "nN", KeyM: "mM", Comma: ",<", Period: ".>", Slash: "/?", Space: "  " };
  const LAYOUT = { th: TH, en: EN };
  for (const L of [TH, EN]) for (const k in L) L[k] = Array.from(L[k]);
  // นิ้ว: 0 ก้อยซ้าย 1 นางซ้าย 2 กลางซ้าย 3 ชี้ซ้าย 4 ชี้ขวา 5 กลางขวา 6 นางขวา 7 ก้อยขวา 8 นิ้วโป้ง
  const FCOL = [0, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7, 7, 7];
  const POS = {}; ROWS.forEach((r, ri) => r.forEach((c, ci) => { POS[c] = { row: ri, col: ci, finger: FCOL[ci] } })); POS.Space = { row: 4, col: 5, finger: 8 };
  // ตัวอักษร → ปุ่มที่ต้องกด
  const KEYOF = { th: {}, en: {} };
  for (const lang of ["th", "en"]) for (const code in LAYOUT[lang]) { const [n, s] = LAYOUT[lang][code]; if (!(n in KEYOF[lang])) KEYOF[lang][n] = { code, shift: false }; if (s !== n && !(s in KEYOF[lang])) KEYOF[lang][s] = { code, shift: true } }
  const keyOf = (lang, ch) => KEYOF[lang][ch] || null;
  const fingerOf = (lang, ch) => { const k = keyOf(lang, ch); return k ? POS[k.code].finger : -1 };
  // ปุ่มจริง → ตัวอักษร (ไม่ต้องสลับภาษาของเครื่องก็พิมพ์ไทยได้)
  const charOf = (lang, code, shift) => { const m = LAYOUT[lang][code]; return m ? m[shift ? 1 : 0] : null };
  const COMB = /[ัิ-ฺ็-๎]/;   // สระบน/ล่าง/วรรณยุกต์ (ต้องตามหลังพยัญชนะ)
  const isComb = ch => COMB.test(ch);

  // ---------- คอร์ส: แปลงละชุดปุ่ม ปลดล็อกสะสม ----------
  const K = (lang, codes, shift) => codes.map(c => LAYOUT[lang][c][shift ? 1 : 0]);
  const COURSE = {
    th: [
      { id: 1, keys: K("th", ["KeyA", "KeyS", "KeyD", "KeyF", "KeyJ", "KeyK", "KeyL", "Semicolon"]), wpm: 10 },
      { id: 2, keys: K("th", ["KeyG", "KeyH", "Quote"]), wpm: 12 },
      { id: 3, keys: K("th", ["KeyR", "KeyT", "KeyY", "KeyU", "KeyI", "KeyO"]), wpm: 13 },
      { id: 4, keys: K("th", ["KeyQ", "KeyW", "KeyE", "KeyP", "BracketLeft", "BracketRight"]), wpm: 14 },
      { id: 5, keys: K("th", ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period", "Slash"]), wpm: 15 },
      { id: 6, keys: K("th", ["Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9", "Digit0", "Minus", "Equal"]), wpm: 16 },
      { id: 7, keys: K("th", ["KeyF", "Semicolon", "KeyL", "KeyK", "KeyC", "KeyV", "KeyN", "KeyH", "KeyU", "KeyJ", "Digit6", "KeyP", "KeyI", "KeyT"], true), wpm: 16 },
      { id: 8, keys: [], wpm: 18, words: true }
    ],
    en: [
      { id: 1, keys: K("en", ["KeyA", "KeyS", "KeyD", "KeyF", "KeyJ", "KeyK", "KeyL", "Semicolon"]), wpm: 12 },
      { id: 2, keys: K("en", ["KeyE", "KeyI", "KeyR", "KeyU", "KeyG", "KeyH"]), wpm: 14 },
      { id: 3, keys: K("en", ["KeyT", "KeyY", "KeyO", "KeyP", "KeyQ", "KeyW"]), wpm: 16 },
      { id: 4, keys: K("en", ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period", "Slash"]), wpm: 18 },
      { id: 5, keys: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), wpm: 18, caps: true },
      { id: 6, keys: ["'", "?", "!", "-", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0"], wpm: 18 },
      { id: 7, keys: [], wpm: 22, words: true },
      { id: 8, keys: [], wpm: 24, sentences: true }
    ]
  };
  COURSE.th[7].sentences = true;
  const LESSONS = 5;   // ต่อแปลง: 1 ดริลปุ่มใหม่ · 2 ดริลรวม · 3 คำ · 4 คำ+ปุ่มที่อ่อน · 5 ทดสอบ
  function allowed(lang, plot) {   // ตัวอักษรที่ใช้ได้ถึงแปลงนี้
    const set = new Set([" "]); for (const p of COURSE[lang]) { if (p.id > plot) break; p.keys.forEach(c => set.add(c)) }
    if (plot >= 7 && lang === "en") for (const c of "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',.?!-0123456789") set.add(c);
    if (plot >= 8 && lang === "th") Object.keys(KEYOF.th).forEach(c => set.add(c));
    return set;
  }

  // ---------- คลังคำ ----------
  const W = { th: (DATA.th && DATA.th.w) || [], en: ((DATA.en && DATA.en.w) || []).map(x => Array.isArray(x) ? x : [x, 1]) };
  const SENT = { th: (DATA.th && DATA.th.s) || [], en: (DATA.en && DATA.en.s) || [] };
  const ENW = W.en.map(x => x[0]), THW = W.th;
  const fits = (w, set) => { for (const c of w) if (!set.has(c)) return false; return true };
  const cache = {};
  function wordsFor(lang, plot) {   // คำจริงที่พิมพ์ได้ด้วยปุ่มที่ปลดล็อกแล้ว
    const k = lang + plot; if (cache[k]) return cache[k];
    const set = allowed(lang, plot);
    if (lang === "th") return (cache[k] = THW.filter(w => fits(w, set)));
    const ok = W.en.filter(x => fits(x[0], set));   // อังกฤษ: ใช้คำระดับง่ายก่อน (มีพอค่อยตัดคำยาก)
    for (const lv of [2, 3, 4]) { const f = ok.filter(x => x[1] <= lv); if (f.length >= 40 || lv === 4) return (cache[k] = f.map(x => x[0])) }
    return (cache[k] = []);
  }
  // ---------- ตัวสร้างบทเรียน ----------
  const CONS_TH = "กดสวหฟงรนยบลพปมทผอคตจขชถภ";
  function drillUnit(lang, c, set, r) {   // หน่วยดริล: ตัวผสม (สระ/วรรณยุกต์) ต้องมีพยัญชนะนำ
    if (lang === "th" && isComb(c)) { const cs = [...CONS_TH].filter(x => set.has(x)); return (cs.length ? pick(cs, r) : "ก") + c }
    if (lang === "th" && c === "ำ") { const cs = [...CONS_TH].filter(x => set.has(x)); return (cs.length ? pick(cs, r) : "ก") + c }
    return c;
  }
  function drill(lang, focus, set, r, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const len = 2 + Math.floor(r() * 3); let g = "";
      for (let j = 0; j < len; j++) g += drillUnit(lang, pick(focus, r), set, r);
      out.push(g);
    }
    return out.join(" ");
  }
  function lesson(lang, plot, k, seed, weak) {
    const C = COURSE[lang], P = C.find(p => p.id === plot) || C[0], set = allowed(lang, plot), r = rng(seed >>> 0);
    const prev = C.filter(p => p.id < plot).flatMap(p => p.keys);
    const fresh = P.keys.length ? P.keys : (prev.length ? prev : [...set].filter(c => c !== " "));
    const weakK = (weak || []).filter(c => set.has(c) && c !== " ");
    if (P.sentences && (k >= 4 || (lang === "en" && plot === 8))) {
      const ss = SENT[lang].filter(s => fits(s, set)); const pool = shuffle(ss, r);
      return pool.slice(0, k === 5 ? 4 : 2).join(" ") || "";
    }
    if (!P.words && !P.sentences && k <= 2) {
      const focus = k === 1 ? fresh : fresh.concat(prev.length ? shuffle(prev, r).slice(0, 8) : [], weakK);
      return drill(lang, focus, set, r, k === 1 ? 12 : 14);
    }
    let ws = wordsFor(lang, plot);
    if (P.caps) ws = ws.map(w => r() < .5 ? w[0].toUpperCase() + w.slice(1) : w);
    if (lang === "en" && plot === 6) {   // เครื่องหมายและตัวเลข: เติมให้คำ
      const ext = ["it's", "don't", "I'm", "can't", "yes!", "why?", "how?", "wow!", "well-done", "re-do"];
      ws = ws.concat(ext.filter(w => fits(w, set)));
      ws = ws.map(w => r() < .15 ? w + pick(["!", "?", ","], r) : r() < .1 ? String(1 + Math.floor(r() * 99)) : w);
    }
    const n = k === 5 ? 22 : 14;
    if (ws.length < 6) return drill(lang, fresh.concat(prev), set, r, n);
    const hasNew = w => P.keys.some(c => w.includes(c)), hasWeak = w => weakK.some(c => w.includes(c));
    let pool = ws.filter(w => k === 4 && weakK.length ? hasWeak(w) || hasNew(w) : hasNew(w));
    if (pool.length < 8) pool = ws;
    const pickN = shuffle(pool, r).slice(0, n);
    while (pickN.length < n) pickN.push(pick(ws, r));
    return pickN.join(" ");
  }
  // ผลบทเรียน: ความแม่นคือด่านแรก ความเร็วคือดาวที่ 2–3
  function lessonStars(lang, plot, acc, wpm) {
    const P = COURSE[lang].find(p => p.id === plot) || COURSE[lang][0];
    if (acc < 0.9) return 0; if (acc < 0.95 || wpm < P.wpm) return 1; if (acc < 0.98 || wpm < P.wpm * 1.3) return 2; return 3;
  }
  const wpmOf = (nChars, ms) => ms > 0 ? (nChars / 5) / (ms / 60000) : 0;

  // ---------- งอกไว (Sprout Rush) ----------
  // คิวคำกำหนดจาก seed · เวลาเกิดของเมล็ดคิดในตัวจำลอง (ถ้าจอว่างเพราะพิมพ์หมดแล้ว เมล็ดถัดไปมาเร็วขึ้น) → เล่นซ้ำจากบันทึกการกดได้ผลเดิมทุกครั้ง
  function rushPool(lang) {
    if (lang === "th") return THW.filter(w => { const n = chars(w).length; return n >= 2 && n <= 12 });
    return W.en.filter(x => x[1] <= 3 && /^[a-z]{2,11}$/.test(x[0])).map(x => x[0]);
  }
  function schedule(seed, lang, mode) {
    const r = rng(seed >>> 0), pool = rushPool(lang), used = new Set(), out = [];
    const tiers = [4, 6, 8, 12].map(m => pool.filter(w => chars(w).length <= m)), N = mode === "daily" ? 140 : 500;
    for (let i = 0; out.length < N && i < N * 4; i++) {
      const k = out.length, ti = k < 8 ? 0 : k < 22 ? 1 : k < (mode === "daily" ? 50 : 70) ? 2 : 3, src = tiers[ti].length ? tiers[ti] : pool;
      const w = pick(src, r); if (used.has(w)) continue; used.add(w);
      out.push({ w, j: Math.round((0.85 + r() * 0.3) * 1000) / 1000, ln: Math.floor(r() * 64) });
    }
    return out;
  }
  const durAt = (mode, t) => mode === "daily" ? Math.max(5200, 8500 - (t / CFG.DAILY_MS) * 3300) : Math.max(3200, 8500 - Math.min(1, t / 90000) * 4000 - Math.max(0, t - 90000) / 50);
  const gapAt = (mode, t) => mode === "daily" ? Math.max(900, 1900 - (t / CFG.DAILY_MS) * 1000) : Math.max(550, 1900 - Math.min(1, t / 90000) * 1100 - Math.max(0, t - 90000) / 150);
  function newRush(queue, mode) {
    return { mode, q: queue.map(x => ({ w: x.w, j: x.j || 1, ln: x.ln || 0 })), qi: 0, next: 700, drops: [], t: 0, buf: 0, tgt: -1, combo: 0, maxCombo: 0, score: 0, cleared: 0, missed: 0, keys: 0, good: 0, errors: 0, typed: 0,
      lives: mode === "daily" ? null : CFG.LIVES, over: false, endT: mode === "daily" ? CFG.DAILY_MS : null, ev: [] };
  }
  const fever = st => st.combo >= 10;
  const alive = st => st.drops.filter(d => d.st === 0);
  function spawn(st) {
    const t = st.next, vis = alive(st), firsts = new Set(vis.map(d => d.ch[0]));
    let j = st.qi; for (let k = st.qi; k < Math.min(st.q.length, st.qi + 8); k++) if (!firsts.has(chars(st.q[k].w)[0])) { j = k; break }
    if (j !== st.qi) { const x = st.q[j]; st.q[j] = st.q[st.qi]; st.q[st.qi] = x }
    const e = st.q[st.qi++], last = st.drops[st.drops.length - 1], busy = new Set(vis.filter(d => (t - d.t0) / d.dur < 0.3).map(d => d.lane));
    if (last) busy.add(last.lane);
    const free = [0, 1, 2].filter(x => !busy.has(x)), lane = free.length ? free[e.ln % free.length] : e.ln % CFG.LANES;
    st.drops.push({ i: st.drops.length, w: e.w, ch: chars(e.w), lane, t0: t, dur: Math.round(durAt(st.mode, t)), st: 0 });
    st.next = t + Math.round(gapAt(st.mode, t) * e.j);
  }
  const canSpawn = st => st.qi < st.q.length && (st.endT == null || st.next < st.endT - 2500);
  function advance(st, t) {   // เวลาเดินไปถึง t ตามลำดับเหตุการณ์: เกิดเมล็ด / เมล็ดตกถึงดิน (= พลาด)
    if (st.over) return st;
    if (st.endT != null && t >= st.endT) t = st.endT;
    for (let guard = 0; guard < 5000; guard++) {
      const land = alive(st).reduce((m, d) => (!m || d.t0 + d.dur < m.t0 + m.dur ? d : m), null), tl = land ? land.t0 + land.dur : Infinity, ts = canSpawn(st) ? st.next : Infinity;
      const e = Math.min(tl, ts); if (e > t) break;
      if (ts <= tl) { spawn(st); continue }
      land.st = 2; st.missed++; st.combo = 0; st.ev.push({ k: "miss", i: land.i, t: tl });
      if (st.tgt === land.i) { st.tgt = -1; st.buf = 0 }
      if (st.lives != null) { st.lives--; if (st.lives <= 0) { st.over = true; st.t = tl; return st } }
      if (!alive(st).length && canSpawn(st)) st.next = Math.min(st.next, tl + 300);
    }
    st.t = Math.max(st.t, t);
    if (st.endT != null && t >= st.endT) st.over = true;
    if (st.lives != null && !canSpawn(st) && !alive(st).length) st.over = true;
    return st;
  }
  function key(st, t, ch) {   // หนึ่งการกด: ตัวแรกเลือกเมล็ด ตัวถัดไปต้องตรงลำดับ
    advance(st, t); if (st.over) return { over: true };
    st.keys++;
    if (st.tgt < 0) {
      const c = alive(st).filter(d => d.ch[0] === ch).sort((a, b) => (a.t0 + a.dur) - (b.t0 + b.dur))[0];
      if (!c) { st.errors++; st.combo = 0; st.ev.push({ k: "err", t }); return { err: true } }
      st.tgt = c.i; st.buf = 1; st.good++;
    } else {
      const d = st.drops[st.tgt];
      if (d.ch[st.buf] !== ch) { st.errors++; st.combo = 0; st.ev.push({ k: "err", t, i: d.i }); return { err: true, i: d.i } }
      st.buf++; st.good++;
    }
    const d = st.drops[st.tgt];
    if (st.buf >= d.ch.length) {
      d.st = 1; st.cleared++; st.combo++; st.maxCombo = Math.max(st.maxCombo, st.combo); st.typed += d.ch.length;
      const pts = Math.round(d.ch.length * 10 * (1 + Math.min(st.combo, 20) * 0.05) * (fever(st) ? 2 : 1));
      st.score += pts; st.tgt = -1; st.buf = 0; st.ev.push({ k: "clear", i: d.i, t, pts });
      if (!alive(st).length && canSpawn(st)) st.next = Math.min(st.next, t + 300);   // จอว่าง: เมล็ดถัดไปมาเลย
      return { clear: d.i, pts, fever: fever(st) };
    }
    return { ok: true, i: d.i, buf: st.buf };
  }
  function finish(st, t) {
    advance(st, t); const T = st.endT != null ? st.endT : st.t;
    const acc = st.keys ? st.good / st.keys : 0, wpm = wpmOf(st.typed, Math.max(1000, T));
    return { score: st.score, cleared: st.cleared, missed: st.missed, maxCombo: st.maxCombo, keys: st.keys, errors: st.errors, acc: Math.round(acc * 1000) / 10, wpm: Math.round(wpm * 10) / 10, ms: Math.round(T) };
  }
  // เล่นซ้ำจากบันทึก [[ห่างจากครั้งก่อน ms, ตัวอักษร], …] → คะแนนจริง + ธงน่าสงสัย
  function replay(drops, mode, log, endAt) {
    const st = newRush(drops, mode); let t = 0, gaps = [];
    const L = Array.isArray(log) ? log.slice(0, CFG.MAX_KEYS) : [];
    for (const e of L) {
      if (!Array.isArray(e) || e.length !== 2) continue;
      const dt = Math.max(0, Math.min(60000, Math.round(+e[0] || 0))), ch = typeof e[1] === "string" ? chars(e[1])[0] : null;
      if (!ch) continue; t += dt; gaps.push(dt);
      key(st, t, ch); if (st.over) break;
    }
    const fin = finish(st, st.endT != null ? st.endT : Math.max(t, Math.min(endAt || t, t + 15000)));
    fin.flag = suspicious(gaps, fin);
    return fin;
  }
  function suspicious(gaps, fin) {
    const g = gaps.slice(1); if (g.length < 25) return fin.wpm > 220;
    const s = g.slice().sort((a, b) => a - b), med = s[Math.floor(s.length / 2)];
    const mean = g.reduce((a, b) => a + b, 0) / g.length, sd = Math.sqrt(g.reduce((a, b) => a + (b - mean) * (b - mean), 0) / g.length);
    return med < CFG.MIN_GAP || sd < 6 || fin.wpm > 220;
  }
  const dailySeed = (day, lang) => hashStr("ty|" + day + "|" + lang + "|" + (DATA.ver || ""));

  // ---------- แข่งพิมพ์ (Sprout Race): ข้อความเดียวกัน พิมพ์ถูกถึงจะไปต่อ · บันทึกการกด = "เงา" ให้คนอื่นแข่งด้วย ----------
  function passage(lang, seed) {
    const r = rng(seed >>> 0), ss = SENT[lang].filter(s => chars(s).length >= 12 && chars(s).length <= (lang === "th" ? 40 : 70));
    const out = [], want = lang === "th" ? 90 : 140; let n = 0;
    for (const x of shuffle(ss, r)) { out.push(x); n += chars(x).length + 1; if (n >= want) break }
    return out.join(" ");
  }
  function race(text, log) {   // เล่นซ้ำ: เวลาที่พิมพ์ถูกแต่ละตัว (ms) → ความคืบหน้าเทียบเวลา
    const cp = chars(text), times = []; let t = 0, pos = 0, keys = 0, err = 0;
    for (const e of (Array.isArray(log) ? log.slice(0, CFG.MAX_KEYS) : [])) {
      if (!Array.isArray(e) || e.length !== 2) continue;
      const dt = Math.max(0, Math.min(60000, Math.round(+e[0] || 0))), ch = typeof e[1] === "string" ? chars(e[1])[0] : null;
      if (!ch) continue; t += dt; keys++;
      if (ch === cp[pos]) { times.push(t); pos++; if (pos >= cp.length) break } else err++;
    }
    const done = pos >= cp.length, ms = times.length ? times[times.length - 1] : 0;
    const wpm = done ? Math.round(wpmOf(cp.length, Math.max(1000, ms)) * 10) / 10 : 0, acc = keys ? Math.round(1000 * (keys - err) / keys) / 10 : 0;
    const gaps = times.map((x, i) => i ? x - times[i - 1] : x).slice(1);
    let flag = wpm > 220;
    if (gaps.length >= 25) { const s = gaps.slice().sort((a, b) => a - b), mean = gaps.reduce((a, b) => a + b, 0) / gaps.length, sd = Math.sqrt(gaps.reduce((a, b) => a + (b - mean) * (b - mean), 0) / gaps.length); if (s[s.length >> 1] < CFG.MIN_GAP || sd < 6) flag = true }
    return { done, ms, wpm, acc, keys, errors: err, pos, n: cp.length, flag, times };
  }
  const ghostAt = (times, t) => { let lo = 0, hi = times.length; while (lo < hi) { const m = (lo + hi) >> 1; if (times[m] <= t) lo = m + 1; else hi = m } return lo };   // จำนวนตัวที่พิมพ์ถูกแล้ว ณ เวลา t

  // ---------- ต่อสุภาษิต / Idiom Fill ----------
  const PROV = { th: (DATA.th && DATA.th.p) || [], en: (DATA.en && DATA.en.p) || [] };   // [ส่วนแรก, ส่วนที่ต้องพิมพ์, ความหมาย]
  const normA = s => String(s || "").normalize("NFC").replace(/[\u200b\u200c\u200d\s]+/g, "").replace(/[’‘]/g, "'").toLowerCase();
  function proverbSet(lang, seed, n) { const r = rng(seed >>> 0); return shuffle(PROV[lang].map((_, i) => i), r).slice(0, Math.min(n || 10, PROV[lang].length)) }
  const proverb = (lang, i) => { const x = PROV[lang][i]; return x ? { i, a: x[0], b: x[1], m: x[2] || "" } : null };
  const checkProverb = (lang, i, text) => { const x = PROV[lang][i]; return !!x && normA(text) === normA(x[1]) };
  const PCFG = { N: 10, LIMIT: 25, HINT: 40 };
  const proverbPts = (ok, secs, hints) => ok ? Math.max(20, 100 + Math.max(0, Math.round(100 - Math.max(0, secs - 3) * 6)) - hints * PCFG.HINT) : 0;
  const firstGrapheme = s => { const c = chars(s); let g = c[0] || ""; for (let k = 1; k < c.length && isComb(c[k]); k++) g += c[k]; return g };

  return { CFG, ROWS, LAYOUT, POS, COURSE, LESSONS, keyOf, fingerOf, charOf, isComb, allowed, wordsFor, lesson, lessonStars, wpmOf, chars,
    schedule, newRush, advance, key, finish, replay, dailySeed, hashStr, rng, fever,
    passage, race, ghostAt, PROV, proverbSet, proverb, checkProverb, PCFG, proverbPts, firstGrapheme, normA };
}
if (typeof module !== "undefined") module.exports = { makeTYCore };
