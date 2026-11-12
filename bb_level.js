// ===================== Beepbloom · ระดับผู้เล่นรวมทุกเกม (BBLevel) =====================
// อ่านความคืบหน้าในเครื่อง (localStorage) ของทุกเกม → แต้มรวม ระดับ 1–10 (ดาว Beepbloom) สตรีครวม และเป้าหมายถัดไป
// ไม่ผูกกับเกมใดเกมหนึ่ง (แทนค่าหัว/ยศโจรสลัดเดิม) · ใช้ในหน้าแรก (ผลงานของฉัน) โปรไฟล์ และกล่องบันทึกความคืบหน้า (bb_auth.js)
// แต้ม: ชาเลนจ์ประจำวัน 30 · เกมที่เคยเล่น 50 · ด่าน/บทเรียนที่ผ่าน 15 · คำศัพท์ที่จำได้ 2
(function () {
  "use strict";
  if (window.BBLevel) return;
  const get = k => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  const keys = () => { try { return Object.keys(localStorage); } catch (e) { return []; } };
  const obj = v => v && typeof v === "object" ? v : {};
  const PROG = { gl: "glProg", df: "dfProg", jp: "jpProg", en: "enProg", ar: "arProg", yue: "yueProg", tq: "tqProg", hsk: "hskProg", nj: "njProg", tk: "tkProg", ty: "tyProg", mm: "mmProg" };
  const MEM = ["jpMem", "hskMem", "enMem", "arMem", "yueMem", "tqMem"];
  const AT = [0, 100, 300, 700, 1500, 3000, 6000, 12000, 25000, 50000];
  const ICON = ["star-04", "star-01", "star-02", "star-20", "star-15", "star-17", "star-18", "star-13", "star-16", "star-08"];
  const TITLE = {
    th: ["ดาวดวงใหม่", "ดาวกะพริบ", "ดาวประกาย", "ดาวรุ่ง", "ดาวเด่น", "ดาวจรัสแสง", "ซูเปอร์สตาร์", "ดาวค้างฟ้า", "กาแล็กซี", "จักรวาล Beepbloom"],
    en: ["New Star", "Twinkle", "Sparkle", "Rising Star", "Shining Star", "Bright Star", "Superstar", "Star of the Sky", "Galaxy", "Beepbloom Universe"]
  };
  const dayKey = (ms = Date.now()) => new Date(ms + 7 * 36e5).toISOString().slice(0, 10);   // วันตามเวลาไทย (เหมือนชาเลนจ์ประจำวัน)
  const dayIdx = d => Math.floor(Date.parse(d + "T00:00:00Z") / 864e5);
  const learned = m => Array.isArray(m) && m[7] === 1 && m[1] >= 2 && m[1] > m[2];
  function summary() {
    const days = new Set(), today = dayKey(); let dailies = 0, todayN = 0, units = 0, words = 0; const games = new Set();
    for (const g in PROG) {
      const P = get(PROG[g]); if (!P || typeof P !== "object") continue;
      const seen = new Set();
      for (const k in obj(P.daily)) { const d = (k.match(/^\d{4}-\d{2}-\d{2}/) || [])[0]; if (d && !seen.has(d)) { seen.add(d); days.add(d); dailies++; if (d === today) todayN++; } }
      for (const lv in obj(P.units)) for (const u in obj(P.units[lv])) if (+P.units[lv][u] > 0) units++;
      if (g === "gl") for (const i in obj(P.jr)) for (const k in obj(P.jr[i])) if (P.jr[i][k]) units++;
      if (g === "tk") for (const u in obj(P.units)) if (+P.units[u] > 0 && typeof P.units[u] !== "object") units++;
      if (g === "nj") for (const a in obj(P.arcs)) if (P.arcs[a] > 0) units++;
      if (seen.size || Object.keys(P).length > 1) games.add(g);
    }
    const sd = obj(get("esqDaily")); let songDays = 0;
    for (const d in sd) if (/^\d{4}-\d{2}-\d{2}$/.test(d)) { days.add(d); dailies++; songDays++; if (d === today) todayN++; }
    if (songDays || Object.keys(obj(get("esq2best"))).length) games.add("song");
    for (const k of MEM) { const M = obj(get(k)); for (const w in M) if (learned(M[w])) words++; }
    // เกมปาร์ตี้/เครื่องมือ: นับว่าเคยเล่นจากค่าที่เกมเก็บไว้
    if (get("ddPlay") || get("ddRooms")) games.add("dd");
    if (get("wlPlay")) games.add("wl");
    if (get("wwPlay") || get("wwRooms")) games.add("ww");
    if (get("pcTable") || get("pcKing") || get("pcBomb") || get("pcHilo") || get("pcDice") || get("pcHot")) games.add("pc");
    const wh = get("whState"); if (wh && Array.isArray(wh.hist) && wh.hist.length) games.add("wh");
    for (const k of keys()) if (/^prOpts_\w+$/.test(k)) games.add(k.slice(7));
    // สตรีครวม: เล่นชาเลนจ์ประจำวันเกมใดก็ได้ติดกันทุกวัน (นับถึงวันนี้หรือเมื่อวาน)
    const di = [...days].map(dayIdx).sort((a, b) => b - a), t = dayIdx(today); let streak = 0, best = 0, run = 0, prev = null;
    if (di.length && t - di[0] <= 1) { streak = 1; for (let i = 1; i < di.length && di[i - 1] - di[i] === 1; i++) streak++; }
    for (const x of [...di].reverse()) { run = prev != null && x - prev === 1 ? run + 1 : 1; prev = x; if (run > best) best = run; }
    const pts = dailies * 30 + games.size * 50 + units * 15 + words * 2, lv = level(pts);
    return { pts, lv, dailies, todayN, games: games.size, units, words, streak, best: Math.max(best, streak), has: pts > 0, ...lv };
  }
  function level(pts) {
    let i = 0; for (let k = 0; k < AT.length; k++) if (pts >= AT[k]) i = k;
    const next = AT[i + 1], pct = next ? Math.round(100 * (pts - AT[i]) / (next - AT[i])) : 100;
    return { lvl: i + 1, idx: i, next: next || null, need: next ? next - pts : 0, pct };
  }
  const title = (i, lang) => (TITLE[lang] || TITLE.th)[Math.max(0, Math.min(9, i))];
  const icon = (i, base) => (base == null ? "/stars/" : base) + ICON[Math.max(0, Math.min(9, i))] + ".webp";
  // เป้าหมายถัดไป: ระดับ · ชาเลนจ์วันนี้ 3 เกม · สตรีค · ลองเกมใหม่ (แต่ละข้อมีค่าปัจจุบัน/เป้า)
  const STEP = (v, a) => a.find(x => x > v) || a[a.length - 1];
  function goals(s, lang) {
    const th = lang !== "en", g = [];
    g.push({ k: "today", e: "📅", t: th ? "เล่นชาเลนจ์ประจำวัน 3 เกมวันนี้" : "Play 3 daily challenges today", v: Math.min(s.todayN, 3), n: 3 });
    const sn = STEP(s.streak, [3, 7, 14, 30, 60, 100, 365]);
    g.push({ k: "streak", e: "🔥", t: th ? `ต่อสตรีคให้ถึง ${sn} วัน` : `Reach a ${sn}-day streak`, v: Math.min(s.streak, sn), n: sn });
    const gn = STEP(s.games, [3, 5, 10, 15, 20, 26]);
    g.push({ k: "games", e: "🎮", t: th ? `ลองเล่นให้ครบ ${gn} เกม` : `Try ${gn} different games`, v: Math.min(s.games, gn), n: gn });
    if (s.next) g.push({ k: "level", e: "⭐", t: th ? `ขึ้นระดับ ${s.lvl + 1} · ${title(s.idx + 1, "th")}` : `Reach level ${s.lvl + 1} · ${title(s.idx + 1, "en")}`, v: s.pts, n: s.next });
    return g;
  }
  window.BBLevel = { summary, level, title, icon, goals, AT, dayKey };
})();
