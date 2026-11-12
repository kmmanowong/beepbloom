// ===================== Beepbloom · BBMusic: เพลงประกอบระหว่างเล่น =====================
// สังเคราะห์สดด้วย Web Audio ไม่มีไฟล์เสียง · แต่ละเกมมีธีมของตัวเอง · เร่งจังหวะเมื่อเวลาใกล้หมด
// เปิด/ปิดตามปุ่มเสียง (esqSound) และสวิตช์เพลงประกอบ (bbMusic) · หลบเสียงอ่านภาษาญี่ปุ่นอัตโนมัติ
(function () {
  "use strict";
  if (window.BBMusic) return;
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }
  };
  const AC = window.AudioContext || window.webkitAudioContext;
  const VOL = 0.08;           // ระดับเพลงรวม (เบากว่าเสียงเอฟเฟกต์ของเกม)
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  // ---------- ธีมของแต่ละเกม ----------
  // drums: "x" = ตีเต็ม, "o" = ตีเบา · bass/arp: ตัวเลข = ขั้นในสเกลนับจากรากคอร์ด, "." = เว้น
  // mel: ทำนองหลัก 2 รอบ (รอบละ 8 ห้อง) · ตัวเลข/ตัวอักษร = ขั้นในสเกลนับจากโน้ตราก (a=10, b=11 …) · "-" = ลากเสียงต่อ · "." = เงียบ
  // lead: เครื่องดนตรีของทำนองแต่ละรอบ (รอบสองเปลี่ยนเครื่อง ให้เพลงไม่วนซ้ำเร็ว) · acc: เครื่องเล่นคลอ (arp)
  const THEMES = {
    // WHO AM I? Grand Line: เพลงลูกเรือโจรสลัด จังหวะจิ๊ก 12/8 · แอคคอร์เดียนนำ แมนโดลินคลอ (D dorian)
    gl: { bpm: 138, steps: 12, div: 3, root: 50, scale: [0, 2, 3, 5, 7, 9, 10], prog: [0, 0, 6, 6, 0, 3, 4, 0],
      drums: { kick: "x.....x.....", snare: "...x.....x.o", shk: "x.ox.ox.ox.o" }, fill: "snare", urgentHat: "hat",
      bass: "0..4..0..4..", bassType: "triangle", bassOct: -1, bassLen: 1.6, bassVol: .5, bassF: 900,
      arpA: "..4..2..4..2", arpB: "..7..4..7..4", acc: "pluck", accOct: 1, accVol: .07,
      mel: [["4-.4-34-.7-.", "6-.5-46-.4-.", "6-.6-56-.8-.", "8-.7-68-.6-.", "7-.8-97-.4-.", "5-.6-75-.3-.", "4-.5-64-.2-.", "1-.3-.0-----"],
            ["7-.7-87-.4-.", "6-.5-46-.4-.", "6-.8-96-.8-.", "8-.7-66-----", "7-.8-97-.b-.", "a-.9-8a-.7-.", "8-.6-58-.4-.", "3-.1-.0-----"]],
      lead: ["reed", "fiddle"], melOct: 1, melVol: [.15, .12],
      padType: "sawtooth", padVol: .022, padF: 800 },
    // DEVIL FRUIT LAB: ห้องแล็บลึกลับ ฟองเดือดปุด ๆ · เทอร์มินนำ ระฆังแก้วคลอ (E phrygian)
    df: { bpm: 108, steps: 16, div: 4, root: 52, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 1, 0, 6, 0, 1, 3, 0],
      drums: { kick: "x.....x...x.....", rim: "....x.......x..o", shk: "o.o.x.o.o.o.x.o." }, fill: "rim", urgentHat: "hat",
      bass: "0.0.0.0.0.0.4.2.", bassType: "sawtooth", bassOct: -1, bassLen: .9, bassVol: .3, bassF: 480,
      arpA: "0...4...7...4...", arpB: "7...4...2...1...", acc: "bell", accOct: 1, accVol: .07,
      fx: "bubble", fxPat: "..x.......x..x..",
      mel: [["7---8---7--.4---", "5---4---3-------", "7---8---a---8---", "7-------........", "4-5-7-5-4-3-1-3-", "4-------3-------", "1-3-4-5-4-3-1-0-", "0-------........"],
            ["7-8-7-5-4---....", "5-4-3-1-0---....", "7-8-a-8-7---....", "b---a---8---7---", "4---5---7---8---", "a-------8-------", "7-5-4-3-1-3-4---", "0-------........"]],
      lead: ["theremin", "bell"], melOct: 1, melVol: [.13, .1],
      padType: "triangle", padVol: .045, padF: 1300 },
    // JLPT JAPANESE QUIZ: โคโตะดีดทำนอง แล้วชากุฮาจิเป่ารับ + กลองไทโกะเบา ๆ (สเกล in ของญี่ปุ่นบนโน้ต A)
    jp: { bpm: 100, steps: 16, div: 4, root: 57, scale: [0, 1, 5, 7, 8], prog: [0, 0, 2, 3, 0, 0, 2, 0],
      drums: { taiko: "x.......x..x....", rim: "....x.......x...", shk: "..o...o...o...o." }, fill: "taiko", urgentHat: "shk",
      bass: "0.......0...3...", bassType: "triangle", bassOct: -1, bassLen: 3, bassVol: .3, bassF: 650,
      arpA: "0...2...3...2...", arpB: "3...2...0...2...", acc: "koto", accOct: 0, accVol: .07,
      mel: [["5.5.6.7-8---7---", "6---5---3-------", "4.4.3.2-3---2---", "1---0-----------", "5.7.8.9-8---7---", "8---7.6.5-------", "3.4.5.6-5---3---", "2---1---0-------"],
            ["5-------7---6---", "5-----------3---", "4-------3---2---", "0---------------", "7-------8---9---", "8-------7-------", "6---5---3---4---", "5---------------"]],
      lead: ["koto", "flute"], melOct: 1, melVol: [.2, .13],
      padType: "triangle", padVol: .022, padF: 900 },
    // NINJA QUIZ: ศึกนินจาจังหวะเร็ว ชามิเซ็นรัวริฟฟ์ แล้วขลุ่ยชิโนบุเอะเป่าสูง + ไทโกะ (D minor ฮาร์โมนิก)
    nj: { bpm: 150, steps: 16, div: 4, root: 50, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 0, 5, 5, 3, 3, 4, 4],
      drums: { kick: "x..x..x.x..x..x.", taiko: "x.......x.......", snare: "....x.......x..o", hat: "o.o.o.o.o.o.o.o." }, fill: "taiko", urgentHat: "hat",
      bass: "0.00..0.0.00..4.", bassType: "sawtooth", bassOct: -1, bassLen: .8, bassVol: .22, bassF: 600,
      arpA: "0...4...0...4...", arpB: "0...4...7...4...", acc: "pluck", accOct: 0, accVol: .05,
      mel: [["7.7.7.8.a.8.7.4.", "7.7.7.8.a.b.a.8.", "c.c.b.a.8.a.b.a.", "8.7.8.a.8---....", "a.a.a.8.7.8.a.b.", "a.8.7.5.4.5.7.8.", "7.4.6.4.7.4.8.4.", "7---6---4-------"],
            ["7-------a---8---", "7-------4-------", "c-------b---a---", "8-------........", "a---8---7---8---", "a-------b-------", "6-------4---6---", "7---------------"]],
      lead: ["shamisen", "flute"], melOct: 0, melVol: [.13, .12],
      padType: "triangle", padVol: .028, padF: 1100 },
    // ENGLISH QUIZ: ป๊อปสดใสแบบเพลงเปิดรายการ เปียโนไฟฟ้านำ แล้วเสียงผิวปากรับ + ปรบมือ (G major)
    en: { bpm: 122, steps: 16, div: 4, root: 55, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3, 0, 4, 3, 4],
      drums: { kick: "x...x...x...x...", snare: "....x.......x...", hat: "o.o.o.o.o.o.o.o.", clap: "............x..." }, fill: "snare", urgentHat: "hat",
      bass: "0...0.0.0...0.4.", bassType: "triangle", bassOct: -1, bassLen: 1, bassVol: .3, bassF: 800,
      arpA: "0.2.4.2.0.2.4.2.", arpB: "4.2.0.2.4.2.0.2.", acc: "keys", accOct: 0, accVol: .05,
      mel: [["4.4.4.2-4.5.4---", "6.6.6.5-4---....", "5.5.5.4-2.4.5---", "4---3---2---1---", "2.4.7---7.6.7---", "8---6---4---....", "7.5.4.3-2.3.4---", "4---------------"],
            ["4.4.4.2-4.5.4---", "6.6.6.5-4---....", "5.5.5.4-2.4.5---", "4---3---2---1---", "2.4.7---7.6.7---", "8---6---4---....", "7.5.4.3-2.3.4---", "4---------------"]],
      lead: ["keys", "whistle"], melOct: 1, melVol: [.15, .1],
      padType: "triangle", padVol: .026, padF: 1200 },
    // NEW HSK VOCAB QUIZ: เทศกาลโคมแดง เอ้อหูสีทำนอง แล้วกู่เจิงดีดรัว + เกราะไม้ ฆ้องต้นท่อน (D เพนทาโทนิกจีน gong)
    hsk: { bpm: 112, steps: 16, div: 4, root: 50, scale: [0, 2, 4, 7, 9], prog: [0, 0, 4, 3, 0, 0, 3, 0],
      drums: { kick: "x.....x...x.....", rim: "..x..x....x..x.x", shk: "o.o.o.o.o.o.o.o." }, fill: "rim", urgentHat: "shk",
      bass: "0...0.2.3...2...", bassType: "triangle", bassOct: -1, bassLen: 1.2, bassVol: .3, bassF: 700,
      arpA: "0.2.3.5.3.2.0.2.", arpB: "5.3.2.3.5.3.2.0.", acc: "guzheng", accOct: 0, accVol: .06, gong: 1,
      mel: [["5---6-5-3---2---", "3---5---6-------", "8---7-6-5---3---", "4-------........", "5-6-7-8-7---5---", "6---5-3-2-------", "3---2-1-0---1-2-", "0---------------"],
            ["5.6.5.3.2.3.5.6.", "7.6.5.6.8---6.5.", "8.7.6.5.6.5.3.2.", "4.3.2.3.4-------", "5.6.7.8.9.8.7.6.", "7.6.5.3.5---6.5.", "3.2.1.2.3.2.1.0.", "0-------........"]],
      lead: ["erhu", "guzheng"], melOct: 1, melVol: [.13, .17],
      padType: "triangle", padVol: .022, padF: 1000 },
    // TYPING SPROUT: สวนต้นกล้ายามเช้า มาริมบาเดินทำนอง ระฆังรับ + เสียงคีย์บอร์ดเบา ๆ (F major · I–vi–IV–V)
    ty: { bpm: 126, steps: 16, div: 4, root: 53, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 5, 3, 4, 0, 5, 3, 4],
      drums: { kick: "x.....x...x.....", rim: "....x.......x...", shk: "o.o.o.o.o.o.o.o.", clap: "............x..." }, fill: "rim", urgentHat: "hat",
      bass: "0...0...4...2...", bassType: "triangle", bassOct: -1, bassLen: 1.2, bassVol: .3, bassF: 800,
      arpA: "0.2.4.2.0.2.4.2.", arpB: "4.2.0.2.4.2.0.2.", acc: "pluck", accOct: 1, accVol: .04,
      mel: [["4.5.4.2.0---2.4.", "5---7---5---....", "3.4.3.1.0---1.3.", "4-------........", "7.8.7.5.4---5.7.", "9---7---5---4---", "3.4.5.4.3.1.0.1.", "2-------........"],
            ["7.7.9.7.5---4.5.", "7---9---8---....", "7.7.8.7.5---3.4.", "5-------........", "9.9.b.9.7---5.7.", "9---b---9---7---", "8.7.5.4.3.4.5.7.", "7-------........"]],
      lead: ["keys", "bell"], melOct: 1, melVol: [.15, .11],
      padType: "triangle", padVol: .022, padF: 1100 },
    // ทายเพลงจากอีโมจิ: ป๊อปแดนซ์ปาร์ตี้ ซินธ์ลีดนำ แล้วระฆังป๊อปรับ (C major · I–V–vi–IV)
    song: { bpm: 124, steps: 16, div: 4, root: 48, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3, 0, 4, 5, 3],
      drums: { kick: "x...x...x...x...", clap: "....x.......x...", ohat: "..x...x...x...x." }, fill: "clap", urgentHat: "hat",
      bass: "..7...7...7...7.", bassType: "sawtooth", bassOct: -1, bassLen: 1.6, bassVol: .28, bassF: 800,
      arpA: "0.4.7.4.0.4.7.4.", arpB: "7.4.2.4.7.4.2.4.", acc: "pluck", accOct: 1, accVol: .045,
      mel: [["7.7.6.7---4.5---", "6.6.5.6---4.2---", "5.5.4.5---7.8---", "7---6---5---4---", "7.7.6.7---9.8---", "8.8.7.8---6.4---", "5.7.9.8-7-5-4-2-", "4-----------...."],
            ["7.7.6.7---4.5---", "6.6.5.6---4.2---", "5.5.4.5---7.8---", "7---6---5---4---", "7.7.6.7---9.8---", "8.8.7.8---6.4---", "5.7.9.8-7-5-4-2-", "4-----------...."]],
      lead: ["synth", "bell"], melOct: 1, melVol: [.09, .12],
      padType: "sawtooth", padVol: .022, padF: 1000 }
  };
  // แปลงทำนองเป็นโน้ต {ขั้น, ความยาว} ล่วงหน้า
  const parseMel = str => { const m = {}; let cur = null;
    for (let i = 0; i < str.length; i++) { const c = str[i];
      if (c === "-") { if (cur) cur.len++; continue }
      if (c === ".") { cur = null; continue }
      cur = { deg: parseInt(c, 36), len: 1 }; m[i] = cur }
    return m };
  for (const k in THEMES) { const T = THEMES[k]; T._mel = T.mel.map(p => p.map(parseMel)) }

  let ctx = null, master = null, noise = null, timer = 0, idleT = 0;
  let want = null;            // เกมที่ขอให้เล่นอยู่ {id, fast}
  let th = null, step = 0, bar = 0, nextT = 0, tempo = 1, urgent = false, fast = false, level = 0, fading = false, stopT = 0;
  const enabled = () => LS.get("esqSound", true) !== false && LS.get("bbMusic", true) !== false;

  function init() {
    if (ctx || !AC) return ctx;
    try { ctx = new AC() } catch (e) { return null }
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18;
    master = ctx.createGain(); master.gain.value = 0;
    master.connect(comp); comp.connect(ctx.destination);
    const n = ctx.sampleRate; noise = ctx.createBuffer(1, n, n);
    const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  // เบราว์เซอร์มือถือเปิดเสียงได้เฉพาะตอนผู้ใช้แตะ: ปลุก AudioContext ไว้ทุกครั้งที่มีการแตะ
  function unlock() {
    if (!enabled()) return;
    if (!init()) return;
    if (ctx.state === "suspended" && !document.hidden) ctx.resume().catch(() => {});
  }
  ["pointerdown", "keydown", "touchend"].forEach(ev => window.addEventListener(ev, unlock, { capture: true, passive: true }));

  // ---------- เสียงเครื่องดนตรี ----------
  function env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(.0001, t + a + dec);
  }
  function tone(type, f, t, dur, peak, o) {
    o = o || {};
    const a = o.a || .005, os = ctx.createOscillator(), g = ctx.createGain();
    os.type = type; os.frequency.setValueAtTime(f, t);
    if (o.glide) os.frequency.exponentialRampToValueAtTime(f * o.glide, t + Math.min(dur, .25));
    let node = os;
    if (o.filter) { const fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(o.filter, t); fl.Q.value = o.q || .8; os.connect(fl); node = fl }
    node.connect(g); g.connect(master); env(g, t, a, peak, dur);
    os.start(t); os.stop(t + a + dur + .05);
  }
  function hiss(t, dur, peak, type, freq, q) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q || .7;
    s.connect(f); f.connect(g); g.connect(master); env(g, t, .002, peak, dur);
    s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  }
  const DR = {
    kick(t, v) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .13); o.connect(g); g.connect(master); env(g, t, .002, .95 * v, .24); o.start(t); o.stop(t + .32) },
    taiko(t, v) { tone("sine", 105, t, .45, .65 * v, { glide: .5 }); hiss(t, .07, .3 * v, "lowpass", 500) },
    snare(t, v) { hiss(t, .15, .42 * v, "bandpass", 1900, .8); tone("triangle", 185, t, .08, .3 * v) },
    clap(t, v) { [0, .011, .023].forEach(d => hiss(t + d, .1, .34 * v, "bandpass", 1500, 1.1)) },
    rim(t, v) { hiss(t, .035, .36 * v, "bandpass", 3300, 4); tone("square", 1650, t, .02, .05 * v) },
    hat(t, v) { hiss(t, .04, .2 * v, "highpass", 7600) },
    ohat(t, v) { hiss(t, .17, .15 * v, "highpass", 6800) },
    shk(t, v) { hiss(t, .055, .14 * v, "bandpass", 6200, 1.4) }
  };

  // ---------- เครื่องดนตรี (สังเคราะห์ทั้งหมด) ----------
  function vib(os, t, f, rate, depth, delay) {      // สั่นเสียง (vibrato) ค่อย ๆ เข้า
    const l = ctx.createOscillator(), g = ctx.createGain();
    l.frequency.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(f * depth, t + (delay || .15));
    l.connect(g); g.connect(os.frequency); l.start(t); return l;
  }
  function sustainEnv(g, t, a, peak, d, rel) {
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + Math.max(a, d)); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(a, d) + rel);
    return t + Math.max(a, d) + rel;
  }
  const V = {
    // ดีด: เสียงสว่างตอนต้นแล้วทึบลง (แมนโดลิน · โคโตะ · กู่เจิง · ชามิเซ็น)
    pluck(f, t, d, v, o) {
      o = o || {};
      const os = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), dec = o.dec || .5;
      os.type = o.wave || "sawtooth"; os.frequency.setValueAtTime(f * (o.bend || 1), t); if (o.bend) os.frequency.exponentialRampToValueAtTime(f, t + .05);
      fl.type = "lowpass"; fl.Q.value = o.q || 3; fl.frequency.setValueAtTime(Math.min(14000, f * (o.bright || 7)), t); fl.frequency.exponentialRampToValueAtTime(Math.max(180, f * 1.1), t + dec * .8);
      os.connect(fl); fl.connect(g); g.connect(master);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dec);
      os.start(t); os.stop(t + dec + .05);
      if (o.pick !== 0) hiss(t, .012, v * (o.pick || .25), "highpass", 2500);
    },
    koto(f, t, d, v) { V.pluck(f, t, d, v, { wave: "triangle", bright: 12, dec: .9, bend: 1.012, q: 2, pick: .35 }) },
    guzheng(f, t, d, v) { V.pluck(f, t, d, v, { wave: "sawtooth", bright: 6, dec: 1.1, bend: .99, q: 1.5, pick: .2 }) },
    shamisen(f, t, d, v) { V.pluck(f, t, d, v, { wave: "square", bright: 9, dec: .28, bend: 1.02, q: 5, pick: .5 }) },
    // ขลุ่ย: เสียงลม + สั่นเสียง (ชากุฮาจิ · ชิโนบุเอะ)
    flute(f, t, d, v) {
      const os = ctx.createOscillator(), g = ctx.createGain(), end = sustainEnv(g, t, .07, v, d * .92, .14);
      os.type = "sine"; os.frequency.setValueAtTime(f * .985, t); os.frequency.exponentialRampToValueAtTime(f, t + .08);
      const l = vib(os, t, f, 5.2, .012, .2); os.connect(g); g.connect(master); os.start(t); os.stop(end + .05); l.stop(end + .05);
      const os2 = ctx.createOscillator(), g2 = ctx.createGain(); os2.type = "triangle"; os2.frequency.value = f * 2;
      sustainEnv(g2, t, .07, v * .12, d * .92, .14); os2.connect(g2); g2.connect(master); os2.start(t); os2.stop(end + .05);
      hiss(t, Math.min(.25, d), v * .35, "bandpass", f * 2.2, 2.5);
    },
    whistle(f, t, d, v) { V.flute(f * 2, t, d, v * .8) },
    // แอคคอร์เดียน: ลิ้นสองลิ้นเพี้ยนกันนิด ๆ + ระลอกเสียง
    reed(f, t, d, v) {
      const g = ctx.createGain(), fl = ctx.createBiquadFilter(), end = sustainEnv(g, t, .03, v, d * .9, .08);
      fl.type = "lowpass"; fl.frequency.value = Math.min(5000, f * 5); fl.Q.value = .7; fl.connect(g); g.connect(master);
      for (const dt of [-7, 7]) { const os = ctx.createOscillator(); os.type = "sawtooth"; os.frequency.value = f; os.detune.value = dt; os.connect(fl); os.start(t); os.stop(end + .05) }
      const tr = ctx.createOscillator(), tg = ctx.createGain(); tr.frequency.value = 6; tg.gain.value = v * .18; tr.connect(tg); tg.connect(g.gain); tr.start(t); tr.stop(end + .05);
    },
    // ซอ: สีเข้า ไถลเสียงขึ้น สั่นเสียงลึก (ฟิดเดิล · เอ้อหู)
    bowed(f, t, d, v, o) {
      o = o || {};
      const os = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), end = sustainEnv(g, t, o.att || .08, v, d * .95, .12);
      os.type = "sawtooth"; os.frequency.setValueAtTime(f * (o.slide || .97), t); os.frequency.exponentialRampToValueAtTime(f, t + .09);
      bp.type = "bandpass"; bp.frequency.value = o.formant || 1400; bp.Q.value = .9;
      const l = vib(os, t, f, o.rate || 5.6, o.depth || .016, .18);
      os.connect(bp); bp.connect(g); g.connect(master); os.start(t); os.stop(end + .05); l.stop(end + .05);
    },
    fiddle(f, t, d, v) { V.bowed(f, t, d, v * 1.4, { formant: 2000, depth: .01, att: .04 }) },
    erhu(f, t, d, v) { V.bowed(f, t, d, v * 1.5, { formant: 1100, slide: .94, depth: .022, rate: 5.8, att: .1 }) },
    // ระฆัง/กลอคเกน (FM)
    bell(f, t, d, v) {
      const c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain(), dec = 1.3;
      c.type = "sine"; c.frequency.value = f; m.type = "sine"; m.frequency.value = f * 3.5;
      mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * .05, t + dec);
      m.connect(mg); mg.connect(c.frequency); c.connect(g); g.connect(master); env(g, t, .003, v, dec);
      c.start(t); m.start(t); c.stop(t + dec + .05); m.stop(t + dec + .05);
    },
    // เปียโนไฟฟ้า
    keys(f, t, d, v) {
      const dec = Math.max(.5, Math.min(1.4, d + .4));
      tone("sine", f, t, dec, v);
      tone("triangle", f * 2, t, dec * .5, v * .22);
      const c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
      c.frequency.value = f; m.frequency.value = f * 14; mg.gain.setValueAtTime(f * 1.2, t); mg.gain.exponentialRampToValueAtTime(1, t + .08);
      m.connect(mg); mg.connect(c.frequency); c.connect(g); g.connect(master); env(g, t, .002, v * .25, .12); c.start(t); m.start(t); c.stop(t + .2); m.stop(t + .2);
    },
    // เทอร์มิน: ไถลเสียงต่อเนื่อง สั่นเสียงกว้าง (บรรยากาศแล็บลึกลับ)
    theremin(f, t, d, v) {
      const os = ctx.createOscillator(), g = ctx.createGain(), end = sustainEnv(g, t, .09, v, d * .95, .2);
      os.type = "sine"; os.frequency.setValueAtTime(f * .92, t); os.frequency.exponentialRampToValueAtTime(f, t + .12);
      const l = vib(os, t, f, 6.5, .02, .1); os.connect(g); g.connect(master); os.start(t); os.stop(end + .05); l.stop(end + .05);
    },
    // ซินธ์ลีดปาร์ตี้ (ซอว์สองตัว + ฟิลเตอร์)
    synth(f, t, d, v) {
      const g = ctx.createGain(), fl = ctx.createBiquadFilter(), end = sustainEnv(g, t, .01, v, d * .9, .1);
      fl.type = "lowpass"; fl.Q.value = 4; fl.frequency.setValueAtTime(f * 8, t); fl.frequency.exponentialRampToValueAtTime(f * 3, t + .25);
      fl.connect(g); g.connect(master);
      for (const dt of [-9, 9]) { const os = ctx.createOscillator(); os.type = "sawtooth"; os.frequency.value = f; os.detune.value = dt; os.connect(fl); os.start(t); os.stop(end + .05) }
    },
    // ฟองเดือดปุด (เอฟเฟกต์แล็บ)
    bubble(f, t, d, v) {
      const os = ctx.createOscillator(), g = ctx.createGain(), base = f * (1 + Math.random());
      os.type = "sine"; os.frequency.setValueAtTime(base, t); os.frequency.exponentialRampToValueAtTime(base * 2.6, t + .07);
      os.connect(g); g.connect(master); env(g, t, .004, v, .08); os.start(t); os.stop(t + .12);
    },
    // ฆ้องจีนต้นท่อน
    gong(f, t, v) {
      [1, 1.48, 2.02, 2.74].forEach((r, i) => tone("sine", f * r, t, 2.6 - i * .4, v / (i + 1.4), { a: .01 }));
      hiss(t, .4, v * .25, "bandpass", 700, .6);
    },
    osc(f, t, d, v) { tone(th.leadType || "triangle", f, t, th.arpDec || .2, v, { filter: th.leadF }) }
  };

  // ---------- ตัวเรียงจังหวะ ----------
  const stepDur = () => 60 / (th.bpm * tempo) / th.div;
  function note(deg, oct) {
    const S = th.scale, n = S.length, k = Math.floor(deg / n);
    return mtof(th.root + 12 * (oct + k) + S[((deg % n) + n) % n]);
  }
  function play1(s, b, t) {
    const chord = th.prog[b % th.prog.length], sd = stepDur(), N = th.steps;
    const accent = s % th.div === 0 ? 1 : .72;
    for (const k in th.drums) { const c = th.drums[k][s]; if (c === "x") DR[k](t, accent); else if (c === "o") DR[k](t, .5) }
    const uh = th.drums[th.urgentHat] || "", has = uh[s] === "x" || uh[s] === "o";       // ไฮแฮตเสริมเมื่อเร่ง
    if (!has && (level >= 2 || (level >= 1 && s % (th.div === 3 ? 3 : 2) === 0))) DR[th.urgentHat](t, s % 2 ? .4 : .62);
    if (b % 4 === 3 && s >= N - 4) DR[th.fill](t, .4 + .16 * (s - N + 4));          // ลูกส่งท้ายทุก 4 ห้อง
    if (level >= 2 && b % 2 === 1 && s >= N - 2) DR.snare(t, .5);
    const bs = th.bass[s];
    if (bs !== "." && bs != null) tone(th.bassType, note(chord + +bs, th.bassOct), t, sd * th.bassLen, th.bassVol, { filter: th.bassF, q: 2 });
    // เครื่องคลอ (arp) · เร่งแล้วขึ้นคู่แปด
    const ap = (b % 2 ? th.arpB : th.arpA)[s];
    if (ap !== "." && ap != null) V[th.acc || "osc"](note(chord + +ap, (th.accOct || 0) + (level >= 2 ? 1 : 0)), t, sd * 2, th.accVol * (level >= 1 ? 1.15 : 1));
    // ทำนองหลัก: 8 ห้องต่อรอบ รอบสองเปลี่ยนเครื่องดนตรี
    const P = th._mel, pass = Math.floor(b / 8) % P.length, ev = P[pass][b % 8][s];
    if (ev) V[th.lead[pass % th.lead.length]](note(ev.deg, th.melOct), t, ev.len * sd, th.melVol[pass % th.melVol.length]);
    if (th.fx && th.fxPat[s] === "x" && Math.random() < .7) V[th.fx](mtof(th.root + 24), t, 0, .05);
    if (th.gong && s === 0 && b % 8 === 0) V.gong(mtof(th.root - 12), t, .3);
    if (s === 0) [0, 2, 4].forEach(k => tone(th.padType, note(chord + k, 0), t, sd * N * .95, th.padVol, { a: .09, filter: th.padF }));
  }
  function tick() {
    if (!ctx || !th) return;
    const target = (level >= 2 ? 1.14 : level >= 1 ? 1.07 : 1);
    tempo += (target - tempo) * .06;
    // หลบเสียงอ่าน (Text-to-Speech) ของเกม JLPT
    if (!fading) {
      const speaking = !!(window.speechSynthesis && window.speechSynthesis.speaking);
      const v = speaking ? VOL * .3 : VOL;
      if (Math.abs((master._v || 0) - v) > .001) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(v, ctx.currentTime, .12); master._v = v }
    }
    const now = ctx.currentTime;
    if (nextT < now - .05) nextT = now + .03;     // กลับมาจากพักแท็บ: ไม่ยิงโน้ตค้างรวดเดียว
    while (nextT < now + .14) {
      try { play1(step, bar, nextT) } catch (e) {}
      nextT += stepDur();
      if (++step >= th.steps) { step = 0; bar++ }
    }
  }
  function begin(id, opt) {
    if (!init()) return;
    clearTimeout(stopT); clearTimeout(idleT);
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const T = THEMES[id] || THEMES.song;
    fast = !!(opt && opt.fast); level = fast ? 1 : 0; urgent = false;
    if (th !== T || fading || !timer) {
      th = T; step = 0; bar = 0; tempo = fast ? 1.07 : 1; nextT = ctx.currentTime + .08;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(VOL, ctx.currentTime + .7); master._v = VOL;
    }
    fading = false;
    if (!timer) timer = setInterval(tick, 25);
  }
  function fadeOut(sec) {
    if (!ctx || !th) return;
    fading = true;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + sec); master._v = 0;
    clearTimeout(stopT);
    stopT = setTimeout(() => {
      clearInterval(timer); timer = 0; th = null; fading = false;
      clearTimeout(idleT); idleT = setTimeout(() => { if (!th && ctx && ctx.state === "running") ctx.suspend().catch(() => {}) }, 20000);
    }, sec * 1000 + 80);
  }

  const API = {
    themes: Object.keys(THEMES),
    get on() { return LS.get("bbMusic", true) !== false },
    get playing() { return !!th && !fading },
    play(id, opt) { want = { id, opt: opt || {} }; if (enabled()) begin(id, want.opt) },
    stop(sec) { want = null; fadeOut(sec == null ? .45 : sec) },
    urgent(on) {          // เวลาใกล้หมด: เร่งจังหวะ เพิ่มไฮแฮต เมโลดี้ขึ้นคู่แปด
      on = !!on; if (on === urgent) return; urgent = on;
      level = urgent ? 2 : fast ? 1 : 0;
    },
    setOn(v) { LS.set("bbMusic", !!v); API.sync() },
    sync() {               // เรียกหลังเปลี่ยนปุ่มเสียง/สวิตช์เพลง
      if (!enabled()) { if (th) fadeOut(.25) }
      else if (want && (!th || fading)) begin(want.id, want.opt);
    },
    // สำหรับทดสอบ: ทำเพลงออฟไลน์เป็นบัฟเฟอร์
    _render(id, sec, lvl) {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const oc = new OAC(2, Math.round(44100 * sec), 44100);
      const save = { ctx, master, noise, th, level, tempo };
      ctx = oc;
      return Promise.resolve().then(() => {
        const comp = oc.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18;
        master = oc.createGain(); master.gain.value = VOL; master.connect(comp); comp.connect(oc.destination);
        const n = 44100; noise = oc.createBuffer(1, n, n); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        th = THEMES[id]; level = lvl || 0; tempo = level >= 2 ? 1.14 : level ? 1.07 : 1;
        let t = .02, s = 0, b = 0; while (t < sec - .1) { play1(s, b, t); t += stepDur(); if (++s >= th.steps) { s = 0; b++ } }
        ctx = save.ctx; master = save.master; noise = save.noise; th = save.th; level = save.level; tempo = save.tempo;
        return oc.startRendering();
      });
    }
  };
  // ปุ่มลำโพงของเกม (#snd) สลับเสียงทั้งหมด → เพลงตามไปด้วย
  document.addEventListener("click", e => { if (e.target && e.target.closest && e.target.closest("#snd")) setTimeout(API.sync, 0) });
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) { if (ctx.state === "running") ctx.suspend().catch(() => {}) }
    else if (th && enabled()) { ctx.resume().catch(() => {}); nextT = 0 }
  });
  window.addEventListener("pagehide", () => { if (ctx && ctx.state === "running") ctx.suspend().catch(() => {}) });
  window.BBMusic = API;
})();
