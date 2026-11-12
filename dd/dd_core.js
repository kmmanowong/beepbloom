// DESK DUEL · แกนเกม (ใช้ร่วมทั้งเซิร์ฟเวอร์ _worker.js และหน้าเกม) · เกมปาร์ตี้ออฟฟิศ เล่นพร้อมกันหลายมือถือ + จอกลาง
// 4 เกมย่อย: m จำโต๊ะให้ได้ · d คิดต่างได้แต้ม · e ใกล้สุดชนะ (กะจำนวนลูกอม) · r เป่ายิ้งฉุบ (นับรอบ) / s เป่ายิ้งฉุบเอาตัวรอด (จนเหลือ K คน)
// v เสียงส่วนใหญ่ (ตอบตรงกับคนส่วนมาก) · b ประมูลลับ (ลงแต้มสูงสุดที่ไม่เกินค่าเฉลี่ยห้อง)
// c จับผิดโต๊ะ (แตะจุดที่เปลี่ยน: สลับ/เพิ่ม/หาย) · u เลขน้อยสุดที่ไม่ซ้ำ (1–20) · t นาฬิกาในใจ (จับเวลาเองบนมือถือ ไม่มีนาฬิกาให้ดู)
// f ตกปลาเสี่ยงดวง (เลือกล่วงหน้าว่าจะตกกี่ตัว · อุปสรรคชนิดเดิมโผล่ครั้งที่ 2 = เรือล่ม)
// ทุกรอบเต็ม 100 · ไม่มีโบนัสความเร็ว · เป่ายิ้งฉุบ: 0 ค้อน · 1 กระดาษ · 2 กรรไกร
// BANK = [{q:[th,en], o:[[th,en,1|0] ×6]}] (dd/data/diff.json) · VBANK = [{q:[th,en], o:[[th,en] ×2–4]}] (dd/data/vote.json)
function makeDDCore(BANK, VBANK) {
  VBANK = VBANK || [];
  const CFG = {
    INTRO: 3000, GRACE: 1500, MAX_PLAYERS: 80,
    M: { show: 8000, blank: 1000, answer: 10000, items: 12 },
    D: { answer: 20000 },
    E: { answer: 20000, ranges: [[25, 60], [55, 110], [90, 170], [40, 140], [60, 160]] },
    R: { answer: 10000, cap: 12 },
    V: { answer: 15000 }, B: { answer: 20000 },   // เวลาออกมือ · เอาตัวรอดเล่นได้สูงสุด 12 ตา
    C: { show: 7000, blank: 1000, answer: 12000, items: 10, cells: 12 },   // โต๊ะ 4×3 ช่อง วางของ 10 ชิ้น (เว้นว่าง 2 ช่องไว้ให้ "เพิ่ม")
    U: { answer: 15000, max: 20, other: 30 },   // เลขไม่ซ้ำแต่ไม่ใช่น้อยสุด ได้ 30
    T: { answer: 35000, targets: [10, 7, 15, 12, 20], zero: 0.4 },   // เป้าหมาย (วินาที) วนตามรอบ · คลาด 40% ของเป้า = 0
    F: { answer: 15000, max: 10, fish: [6, 12, 18, 25, 40], copies: [4, 4, 3, 2, 1], hazards: 3, hcopies: 3 },   // สำรับ 14 ปลา + อุปสรรค 3 ชนิด × 3 · จั่ว 10 ใบ
  };
  // ของบนโต๊ะ: [ชื่อไฟล์ภาพ dd/art/items/<ชื่อ>.webp (ภาพผู้ใช้ชุด set1–3 · tools/dd_items.py), ไทย, อังกฤษ]
  const ITEMS = [
    ["laptop", "แล็ปท็อป", "laptop"],
    ["monitor", "จอคอมพิวเตอร์", "monitor"],
    ["keyboard", "คีย์บอร์ด", "keyboard"],
    ["mouse", "เมาส์", "mouse"],
    ["webcam", "กล้องเว็บแคม", "webcam"],
    ["headphones", "หูฟัง", "headphones"],
    ["desk-phone", "โทรศัพท์ตั้งโต๊ะ", "desk phone"],
    ["calculator", "เครื่องคิดเลข", "calculator"],
    ["printer", "เครื่องพิมพ์", "printer"],
    ["scanner", "เครื่องสแกน", "scanner"],
    ["hard-drive", "ฮาร์ดดิสก์พกพา", "external hard drive"],
    ["usb-drive", "แฟลชไดรฟ์", "USB flash drive"],
    ["power-strip", "ปลั๊กพ่วง", "power strip"],
    ["smartphone", "มือถือ", "smartphone"],
    ["tablet", "แท็บเล็ต", "tablet"],
    ["speaker", "ลำโพง", "speaker"],
    ["charger", "ที่ชาร์จ", "charger"],
    ["desk-lamp", "โคมไฟตั้งโต๊ะ", "desk lamp"],
    ["digital-clock", "นาฬิกาดิจิทัล", "digital clock"],
    ["shredder", "เครื่องทำลายเอกสาร", "paper shredder"],
    ["coffee-mug", "แก้วกาแฟ", "coffee mug"],
    ["water-bottle", "กระบอกน้ำ", "water bottle"],
    ["succulent", "กระถางไม้อวบน้ำ", "succulent"],
    ["snake-plant", "ต้นลิ้นมังกร", "snake plant"],
    ["tissue-box", "กล่องทิชชู", "tissue box"],
    ["hand-sanitizer", "เจลล้างมือ", "hand sanitizer"],
    ["wastebasket", "ถังขยะ", "wastebasket"],
    ["letter-tray", "ถาดเอกสาร", "letter tray"],
    ["desk-organizer", "กล่องจัดระเบียบโต๊ะ", "desk organizer"],
    ["desk-calendar", "ปฏิทินตั้งโต๊ะ", "desk calendar"],
    ["wall-clock", "นาฬิกาแขวน", "wall clock"],
    ["whiteboard", "ไวต์บอร์ด", "whiteboard"],
    ["cork-board", "บอร์ดไม้ก๊อก", "cork board"],
    ["office-chair", "เก้าอี้สำนักงาน", "office chair"],
    ["filing-cabinet", "ตู้เอกสาร", "filing cabinet"],
    ["cardboard-box", "กล่องกระดาษ", "cardboard box"],
    ["id-badge", "บัตรพนักงาน", "ID badge"],
    ["leather-pouch", "กระเป๋าหนัง", "leather pouch"],
    ["backpack", "กระเป๋าเป้", "backpack"],
    ["umbrella", "ร่ม", "umbrella"],
    ["pen-holder", "กล่องใส่ปากกา", "pen holder"],
    ["ballpoint-pen", "ปากกาลูกลื่น", "ballpoint pen"],
    ["highlighter", "ปากกาเน้นข้อความ", "highlighter"],
    ["marker", "ปากกาเมจิก", "marker"],
    ["pencil", "ดินสอ", "pencil"],
    ["sharpener", "กบเหลาดินสอ", "pencil sharpener"],
    ["eraser", "ยางลบ", "eraser"],
    ["ruler", "ไม้บรรทัด", "ruler"],
    ["scissors", "กรรไกร", "scissors"],
    ["stapler", "แม็กเย็บกระดาษ", "stapler"],
    ["tape-dispenser", "แท่นเทปใส", "tape dispenser"],
    ["paper-clips", "คลิปหนีบกระดาษ", "paper clips"],
    ["binder-clips", "คลิปดำ", "binder clips"],
    ["push-pins", "หมุดปัก", "push pins"],
    ["sticky-notes", "กระดาษโน้ต", "sticky notes"],
    ["notebook", "สมุดโน้ต", "notebook"],
    ["clipboard", "คลิปบอร์ด", "clipboard"],
    ["file-folder", "แฟ้มกระดาษ", "file folder"],
    ["binder", "แฟ้มสันกว้าง", "ring binder"],
    ["correction-tape", "เทปลบคำผิด", "correction tape"],
  ];
  const CANDY = ["#ff5d8f", "#ffb84d", "#ffe14d", "#6fdc8c", "#4dc3ff", "#a98bff", "#ff7a5c", "#5ce1d6"];

  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shuffle(a, r) { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; }

  // ตั้งค่าเกม: { m, c, d, u, v, e, t, b, r: จำนวนรอบต่อเกม 0–5 (0 = ไม่เล่น), rps: "rounds" | "survive", keep: เหลือกี่คน }
  // (ห้องเก่า: ตัวเลข k = m d e อย่างละ k รอบ)
  const ORDER = ["m", "c", "d", "u", "v", "e", "t", "b", "f", "r"];
  function games(g) {
    if (typeof g === "number") { const o = { rps: "rounds", keep: 1 }; for (const t of ORDER) o[t] = t === "m" || t === "d" || t === "e" ? g : 0; return o; }
    const n = v => Number.isInteger(v) && v >= 0 && v <= 5 ? v : 0, o = {};
    for (const t of ORDER) o[t] = n(g && g[t]);
    o.rps = g && g.rps === "survive" ? "survive" : "rounds"; o.keep = Number.isInteger(g && g.keep) && g.keep >= 1 && g.keep <= 10 ? g.keep : 1;
    if (o.rps === "survive") o.r = o.r ? 1 : 0;   // เอาตัวรอดเป็นด่านเดียว (หลายตาในตัว) ไว้ท้ายสุด
    return o;
  }
  // ลำดับรอบ: สลับเกมกันตาม ORDER · เป่ายิ้งฉุบเอาตัวรอดอยู่ท้ายสุด (เริ่มด้วย "s" 1 ตา แล้วเซิร์ฟเวอร์ต่อเพิ่มจนเหลือ keep คน)
  //   (ห้องที่สร้างไว้แล้วเก็บ plan ของตัวเอง การเพิ่มเกมใหม่ไม่กระทบห้องเดิม)
  function plan(g) {
    const G = games(g), out = [], cnt = t => (t === "r" ? (G.rps === "rounds" ? G.r : 0) : G[t]) || 0, max = Math.max(...ORDER.map(cnt));
    for (let i = 0; i < max; i++) for (const t of ORDER) if (cnt(t) > i) out.push(t);
    if (G.rps === "survive" && G.r) out.push("s");
    return out;
  }
  const nth = (pl, r) => pl.slice(0, r).filter(t => t === pl[r]).length;   // รอบที่เท่าไรของเกมย่อยนี้ (เริ่ม 0)

  // เนื้อหารอบ (กำหนดจาก seed ห้อง + เลขรอบ: เซิร์ฟเวอร์และหน้าเกมได้ผลเหมือนกัน)
  function round(seed, pl, r) {
    const t = pl[r], R = rng(hashStr("dd|" + seed + "|" + r));
    if (t === "m") {
      const pick = shuffle([...ITEMS.keys()], R), on = pick.slice(0, CFG.M.items), off = pick.slice(CFG.M.items);
      // วางบนตาราง 4×3 ขยับตำแหน่ง/เอียงเล็กน้อย (หน่วย % ของโต๊ะ)
      const desk = on.map((it, k) => ({ it, x: 12.5 + (k % 4) * 25 + (R() - 0.5) * 9, y: 17 + Math.floor(k / 4) * 33 + (R() - 0.5) * 10, rot: Math.round((R() - 0.5) * 40), s: 0.9 + R() * 0.25 }));
      const miss = Math.floor(R() * on.length);
      const choices = shuffle([on[miss], ...off.slice(0, 3)], R);   // ตัวหลอก = ของที่ไม่เคยอยู่บนโต๊ะ (ของที่ยังเห็นอยู่จะง่ายเกินไป)
      return { t, desk, miss, choices, ans: choices.indexOf(on[miss]) };
    }
    if (t === "d") {
      const order = shuffle([...BANK.keys()], rng(hashStr("dd-bank|" + seed)));
      const q = BANK[order[nth(pl, r) % order.length]], o = shuffle(q.o.map((x, i) => i), R);
      return { t, q: q.q, opts: o.map(i => [q.o[i][0], q.o[i][1]]), ok: o.map(i => !!q.o[i][2]) };
    }
    if (t === "c") {
      // ช่อง c (0–11) ตาราง 4×3 · ของ 10 ชิ้นใน 10 ช่อง (ว่าง 2) · ชนิดการเปลี่ยนวน สลับ → เพิ่ม → หาย (จุดเริ่มสุ่มตามห้อง)
      const pick = shuffle([...ITEMS.keys()], R), cells = shuffle([...Array(CFG.C.cells).keys()], R), used = cells.slice(0, CFG.C.items), empty = cells.slice(CFG.C.items);
      const pos = c => ({ x: 12.5 + (c % 4) * 25 + (R() - 0.5) * 8, y: 17 + Math.floor(c / 4) * 33 + (R() - 0.5) * 9, rot: Math.round((R() - 0.5) * 36), s: 0.9 + R() * 0.2 });
      const desk = used.map((c, i) => ({ it: pick[i], c, ...pos(c) }));
      const kind = ["swap", "add", "gone"][(nth(pl, r) + hashStr("dd-c|" + seed) % 3) % 3], nw = pick[CFG.C.items];
      let after, cell;
      if (kind === "add") { cell = empty[0]; after = desk.concat([{ it: nw, c: cell, ...pos(cell) }]); }
      else { const j = Math.floor(R() * desk.length); cell = desk[j].c; after = kind === "gone" ? desk.filter((_, i) => i !== j) : desk.map((d, i) => i === j ? { ...d, it: nw } : d); }
      const was = kind === "add" ? null : desk.find(d => d.c === cell).it;
      return { t, desk, after, cell, kind, was, now: kind === "gone" ? null : nw };
    }
    if (t === "t") return { t, T: CFG.T.targets[nth(pl, r) % CFG.T.targets.length] };
    if (t === "f") {   // seq = การ์ดที่จั่วตามลำดับ {f: ชนิดปลา, v: แต้ม} หรือ {h: ชนิดอุปสรรค} · bust = ตำแหน่ง (เริ่ม 1) ที่เรือล่ม · 0 = ไม่ล่ม
      const F = CFG.F, deck = [];
      F.fish.forEach((v, i) => { for (let k = 0; k < F.copies[i]; k++) deck.push({ f: i, v }); });
      for (let h = 0; h < F.hazards; h++) for (let k = 0; k < F.hcopies; k++) deck.push({ h });
      const seq = shuffle(deck, R).slice(0, F.max), seen = {}; let bust = 0;
      for (let i = 0; i < seq.length; i++) { const c = seq[i]; if (c.h == null) continue; if (seen[c.h]) { bust = i + 1; break; } seen[c.h] = 1; }
      return { t, seq, bust };
    }
    if (t === "r" || t === "s" || t === "b" || t === "u") return { t };
    if (t === "v") {
      const order = shuffle([...VBANK.keys()], rng(hashStr("dd-vote|" + seed))), q = VBANK[order[nth(pl, r) % order.length]] || { q: ["?", "?"], o: [["A", "A"], ["B", "B"]] };
      const o = shuffle(q.o.map((x, i) => i), R);
      return { t, q: q.q, opts: o.map(i => q.o[i]) };
    }
    const rg = CFG.E.ranges[nth(pl, r) % CFG.E.ranges.length], n = rg[0] + Math.floor(R() * (rg[1] - rg[0] + 1));
    return { t, n, jar: Math.floor(R() * 2 ** 31) };
  }
  // เวลาแต่ละช่วง (ms นับจาก t0 = เวลาเริ่มรอบหลังนับถอยหลัง)
  function phases(t) {
    if (t === "m") return [["show", CFG.M.show], ["blank", CFG.M.blank], ["answer", CFG.M.answer]];
    if (t === "c") return [["show", CFG.C.show], ["blank", CFG.C.blank], ["answer", CFG.C.answer]];
    return [["answer", t === "d" ? CFG.D.answer : t === "e" ? CFG.E.answer : t === "v" ? CFG.V.answer : t === "b" ? CFG.B.answer : t === "u" ? CFG.U.answer : t === "t" ? CFG.T.answer : t === "f" ? CFG.F.answer : CFG.R.answer]];
  }
  const answerFrom = t => phases(t).slice(0, -1).reduce((a, p) => a + p[1], 0);
  const roundLen = t => phases(t).reduce((a, p) => a + p[1], 0);
  // ช่วงปัจจุบัน: intro → (show → blank →) answer → reveal · start = เวลากดเริ่มรอบ
  function phaseAt(t, start, now, early) {
    const t0 = start + CFG.INTRO;
    if (now < t0) return { ph: "intro", end: t0 };
    if (early) return { ph: "reveal", end: 0 };
    let s = t0; for (const [ph, d] of phases(t)) { if (now < s + d) return { ph, end: s + d }; s += d; }
    return { ph: "reveal", end: 0 };
  }

  // คะแนน · a = ตัวเลือก (m d) หรือจำนวนที่กรอก (e)
  function scoreM(rd, a) { return a === rd.ans ? 100 : 0; }
  function scoreE(rd, a) { if (!Number.isInteger(a) || a < 0) return 0; return Math.max(0, Math.round(100 - 100 * Math.abs(a - rd.n) / rd.n)); }
  // คิดต่าง: ถูก = 100 ÷ จำนวนคนเลือกข้อเดียวกัน (รวมตัวเอง) · ผิด = 0
  function scoreD(rd, answers) {
    const cnt = Array(6).fill(0); for (const a of answers) if (a >= 0 && a < 6) cnt[a]++;
    return { cnt, pts: a => (a >= 0 && a < 6 && rd.ok[a] && cnt[a]) ? Math.round(100 / cnt[a]) : 0 };
  }
  function valid(rd, a) { if (!Number.isInteger(a)) return false; if (rd.t === "m") return a >= 0 && a < 4;
    if (rd.t === "c") return a >= 0 && a < CFG.C.cells; if (rd.t === "u") return a >= 1 && a <= CFG.U.max; if (rd.t === "t") return a >= 0 && a <= 120000; if (rd.t === "f") return a >= 1 && a <= CFG.F.max; if (rd.t === "d") return a >= 0 && a < 6; if (rd.t === "r" || rd.t === "s") return a >= 0 && a < 3; if (rd.t === "v") return a >= 0 && a < rd.opts.length; if (rd.t === "b") return a >= 0 && a <= 100; return a >= 0 && a <= 9999; }
  // เป่ายิ้งฉุบ: a ชนะ b เมื่อ (a − b + 3) % 3 === 1 (ค้อนชนะกรรไกร · กระดาษชนะค้อน · กรรไกรชนะกระดาษ)
  const beats = (a, b) => (a - b + 3) % 3 === 1;
  // นับรอบ: คะแนน = 100 × จำนวนคนที่ชนะ ÷ จำนวนคนอื่นที่ออกมือ
  function scoreR(answers) {
    const cnt = [0, 0, 0]; for (const a of answers) if (a >= 0 && a < 3) cnt[a]++;
    const n = cnt[0] + cnt[1] + cnt[2];
    return { cnt, pts: a => (a >= 0 && a < 3 && n > 1) ? Math.round(100 * cnt[(a + 2) % 3] / (n - 1)) : 0 };
  }
  // เสียงส่วนใหญ่: เลือกข้อที่คนเลือกมากที่สุด = 100 · ข้อมากสุดเสมอกันหลายข้อ = 50 · ผู้โหวตไม่ถึง 2 คน = 0
  function scoreV(rd, answers) {
    const cnt = Array(rd.opts.length).fill(0); for (const a of answers) if (a >= 0 && a < cnt.length) cnt[a]++;
    const n = cnt.reduce((x, y) => x + y, 0), top = Math.max(...cnt), tops = cnt.filter(c => c === top).length;
    return { cnt, top: cnt.map(c => c === top && top > 0), pts: a => (n >= 2 && a >= 0 && a < cnt.length && cnt[a] === top) ? (tops > 1 ? 50 : 100) : 0 };
  }
  // ประมูลลับ: เส้น = ค่าเฉลี่ยของห้อง · ผู้ชนะ = ลงสูงสุดที่ไม่เกินเส้น (เสมอกันชนะร่วม) ได้ 100
  //   ไม่เกินเส้นแต่ไม่ชนะ = round(60 × ที่ลง ÷ ที่ผู้ชนะลง) · เกินเส้น = 0 · ผู้ลงไม่ถึง 2 คน = 0
  function scoreB(answers) {
    const bs = answers.filter(a => Number.isInteger(a) && a >= 0 && a <= 100), n = bs.length;
    const avg = n ? bs.reduce((x, y) => x + y, 0) / n : 0, ok = bs.filter(b => b <= avg), win = ok.length ? Math.max(...ok) : null;
    return { avg: Math.round(avg * 10) / 10, win, pts: a => (n < 2 || win === null || !(a <= avg)) ? 0 : a === win ? 100 : win > 0 ? Math.round(60 * a / win) : 0 };
  }
  // จับผิดโต๊ะ: แตะช่องที่เปลี่ยนถูก = 100
  const scoreC = (rd, a) => a === rd.cell ? 100 : 0;
  // เลขน้อยสุดที่ไม่ซ้ำ: เลขที่มีคนเลือกคนเดียวและน้อยที่สุด = 100 · ไม่ซ้ำแต่ไม่น้อยสุด = 30 · ซ้ำ = 0 · ผู้เล่นไม่ถึง 2 คน = 0
  function scoreU(answers) {
    const M = CFG.U.max, cnt = Array(M + 1).fill(0); for (const a of answers) if (a >= 1 && a <= M) cnt[a]++;
    const n = cnt.reduce((x, y) => x + y, 0); let win = null; for (let k = 1; k <= M; k++) if (cnt[k] === 1) { win = k; break; }
    return { cnt, win, pts: a => (n < 2 || !(a >= 1 && a <= M) || cnt[a] !== 1) ? 0 : a === win ? 100 : CFG.U.other };
  }
  // นาฬิกาในใจ: a = มิลลิวินาทีที่จับได้ · 100 − 100 × คลาด ÷ (40% ของเป้า) (ต่ำสุด 0) · ตรงเป๊ะ 100
  function scoreT(rd, a) { if (!Number.isInteger(a) || a < 0) return 0; const T = rd.T * 1000; return Math.max(0, Math.round(100 - 100 * Math.abs(a - T) / (CFG.T.zero * T))); }
  // ตกปลา: แต้ม = ปลาที่ได้จนถึงตัวที่ a (สูงสุด 100) · อยู่ถึงตำแหน่งที่เรือล่ม = 0
  const haulF = (rd, a) => rd.seq.slice(0, a).reduce((s, c) => s + (c.v || 0), 0);
  const scoreF = (rd, a) => !(Number.isInteger(a) && a >= 1 && a <= CFG.F.max) || (rd.bust && a >= rd.bust) ? 0 : Math.min(100, haulF(rd, a));
  const isNew = t => t === "c" || t === "u" || t === "t" || t === "f";
  // คะแนนรายคนของเกมใหม่ (as = คำตอบทุกคนในรอบ)
  function ptsNew(rd, as) { if (rd.t === "c") return a => scoreC(rd, a); if (rd.t === "t") return a => scoreT(rd, a); if (rd.t === "f") return a => scoreF(rd, a); return scoreU(as).pts; }
  // สิ่งที่ผู้เล่นเห็นของเกมใหม่ (ไม่ส่งเฉลยก่อนช่วงเฉลย)
  function viewNew(rd, ph) {
    const v = { t: rd.t };
    if (rd.t === "c") { if (ph === "show" || ph === "reveal") v.desk = rd.desk; if (ph === "answer" || ph === "reveal") v.after = rd.after; if (ph === "reveal") { v.cell = rd.cell; v.kind = rd.kind; v.was = rd.was; v.now = rd.now; } }
    else if (rd.t === "u") v.max = CFG.U.max;
    else if (rd.t === "t") v.T = rd.T;
    else if (rd.t === "f") { v.max = CFG.F.max; if (ph === "reveal") { v.seq = rd.seq; v.bust = rd.bust; v.haul = rd.seq.map((_, i) => haulF(rd, i + 1)); } }
    return v;
  }
  // ข้อมูลช่วงเฉลยของเกมใหม่ · rows = [{a, name}] ของทุกคนที่ตอบ
  function distNew(rd, rows) {
    const as = rows.map(x => x.a);
    if (rd.t === "c") { const cnt = Array(CFG.C.cells).fill(0); for (const a of as) if (a >= 0 && a < cnt.length) cnt[a]++; return { cnt, ok: cnt[rd.cell] || 0, n: as.length }; }
    if (rd.t === "f") { const cnt = Array(CFG.F.max).fill(0); for (const a of as) if (a >= 1 && a <= CFG.F.max) cnt[a - 1]++; return { cnt, safe: as.filter(a => !(rd.bust && a >= rd.bust) && a >= 1).length, n: as.length }; }
    if (rd.t === "u") { const U = scoreU(as); return { cnt: U.cnt.slice(1), win: U.win, name: U.win == null ? null : (rows.find(x => x.a === U.win) || {}).name || null }; }
    const T = rd.T * 1000, ok = rows.filter(x => Number.isInteger(x.a) && x.a >= 0);
    return { times: ok.map(x => x.a).sort((a, b) => a - b).slice(0, 200), best: ok.slice().sort((p, q) => Math.abs(p.a - T) - Math.abs(q.a - T)).slice(0, 3).map(x => ({ name: x.name || "", a: x.a })) };
  }
  // เอาตัวรอด: คืนมือที่ตกรอบในตานี้ · 2 แบบ → แบบที่แพ้ตก · 3 แบบ → แบบที่ "ชนะ − แพ้" ต่ำสุดตก (เสมอกันทุกแบบ = เป่าใหม่) · แบบเดียว = เป่าใหม่
  function rpsOut(answers) {
    const cnt = [0, 0, 0]; for (const a of answers) if (a >= 0 && a < 3) cnt[a]++;
    const has = [0, 1, 2].filter(k => cnt[k]);
    if (has.length < 2) return { cnt, out: [] };
    if (has.length === 2) return { cnt, out: [beats(has[0], has[1]) ? has[1] : has[0]] };
    const net = [0, 1, 2].map(k => cnt[(k + 2) % 3] - cnt[(k + 1) % 3]), lo = Math.min(...net);
    const out = [0, 1, 2].filter(k => net[k] === lo);
    return { cnt, out: out.length === 3 ? [] : out };
  }

  // ภาพโหลลูกอม: วางตามตารางหกเหลี่ยมจากก้นโหลขึ้นไป ได้จำนวนตรง n เสมอ (หน่วย: กรอบ 100 × 140)
  function jarLayout(jarSeed, n) {
    const R = rng(jarSeed), rad = 3.15, W = 72, X0 = 14, Y1 = 128, slots = [];
    for (let row = 0; row < 60; row++) {
      const y = Y1 - rad - row * rad * 1.74, off = row % 2 ? rad : 0;
      if (y < 20) break;
      for (let x = X0 + rad + off; x <= X0 + W - rad; x += rad * 2.02) slots.push({ x, y, row });
    }
    // สุ่มความสูงผิวบนให้ดูเป็นธรรมชาติ: เลือกช่องล่างก่อน มีสุ่มเล็กน้อยในแถว
    const ord = slots.map(s => ({ s, k: s.row + R() * 1.6 })).sort((a, b) => a.k - b.k).slice(0, n);
    return ord.map(({ s }, i) => ({ x: +(s.x + (R() - 0.5) * 1.1).toFixed(2), y: +(s.y + (R() - 0.5) * 1.1).toFixed(2), r: rad * (0.92 + R() * 0.1), c: CANDY[Math.floor(R() * CANDY.length)], i: i + 1 }));
  }
  const jarCap = () => jarLayout(1, 9999).length;

  return { CFG, ITEMS, ORDER, scoreC, scoreU, scoreT, scoreF, haulF, isNew, ptsNew, viewNew, distNew, games, plan, beats, scoreR, rpsOut, scoreV, scoreB, round, phases, phaseAt, answerFrom, roundLen, scoreM, scoreD, scoreE, valid, jarLayout, jarCap, rng, hashStr, shuffle };
}
if (typeof module === "object" && module.exports) module.exports = makeDDCore;
