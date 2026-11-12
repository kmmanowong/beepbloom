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
