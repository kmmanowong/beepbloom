// ===================== WHO LIED? · แกนเกม (ฝั่งเซิร์ฟเวอร์เท่านั้น) =====================
// สถานะห้อง st (เก็บทั้งก้อนใน wl_rooms.data · rev กันเขียนชน):
//   { code, lang, created, host:pid, players:[{pid,name,ch,ready,joined}], caseId, played:[caseId], g:null|เกม }
// เกม g: { cid, N, seats:[{pid,name,ch}], slot:[slot ต่อที่นั่ง], role:["inv"|"cul"|"acc"], hold:{eid:seat}, late:{eid:รอบที่ส่งถึง},
//   ph, rnd, end, paused:null|{at}, pub:{eid:seat}, delay:null|{cat,r}, att, votes:{seat:target}, v:[{tally,acc}], acc, evotes:{seat:"E01|E02"}, ep, tie, tv:{seat:key}, res, spk }
// ทุกการกระทำผ่าน act() ที่ตรวจ สมาชิก · เฟส · สิทธิ์ · เวลา · การใช้ซ้ำ · ข้อมูลลับส่งผ่าน view() เฉพาะเจ้าของที่นั่งเท่านั้น
function makeWL(CASES, CHARS) {
  const SLOTS = "ABCDEFGHIJKL".split("");
  const UI_TYPES = ["table", "chat", "timeline", "chain", "map"];   // แผงข้อมูลของหลักฐาน (ใช้ใน validate ซึ่งรันตอนสร้าง WL)
  // คู่เฉลยที่ใช้ได้เฉพาะบางจำนวนผู้เล่น (เช่น ห้อง 4 คนที่ตัดทุกคนที่เหลือออกได้ด้วยหลักฐานชิ้นเดียว): answers[k].n = [4]
  const ansFor = (a, N) => !a.n || a.n.includes(N);
  const CFG = { MIN: 4, MAX: 12, BRIEF: 45e3, PRIV: 60e3, READ: 30e3, VOTE: 30e3, EVOTE: 45e3, TIE: 30e3, EXTRA: 60e3, SPK: 15e3,
    OFF: 40e3, HOSTOFF: 60e3, ONLINE: 10e3, CATS: ["records", "digital", "physical"] };
  // OFF: หลุดเกิน 40 วิ = หยุดคดีชั่วคราว · HOSTOFF: เจ้าของห้องหลุดเกิน 60 วิ = โอนสิทธิ์ (หน้าเกมขอ wake lock กันจอดับระหว่างคดี)
  const talkMs = N => (N <= 6 ? 120e3 : N <= 8 ? 180e3 : 240e3);
  const CH = new Map(CHARS.map(c => [c.id, c]));
  const CASE = new Map(CASES.map(c => [c.id, c]));
  const VOTING = ["vote", "evote", "tie"];
  const slotIdx = s => SLOTS.indexOf(s);
  const refs = s => [...String(s || "").matchAll(/\{([A-L])\}/g)].map(m => m[1]);
  const textRefs = t => t ? [...refs(t.th), ...refs(t.en)] : [];
  // หลักฐานในคดีสำหรับ N คน = หลักฐานที่ผู้ถืออยู่ใน slot ที่มี
  const present = (c, N) => c.evidence.filter(e => slotIdx(e.holder) < N);
  const has = (N, need) => !need || need.every(s => slotIdx(s) < N);
  const okLine = (x, N) => has(N, x.need) && !(x.not && x.not.some(s => slotIdx(s) < N));

  // ---------- ตรวจชุดข้อมูลคดีทุกจำนวนผู้เล่น ----------
  function validate(c) {
    const out = { ok: {}, errors: [] };
    if (!c.ready) return out;
    const ids = c.evidence.map(e => e.id);
    if (new Set(ids).size !== ids.length) out.errors.push("dup evidence id");
    for (let N = c.min; N <= c.max; N++) {
      const err = [], sl = SLOTS.slice(0, N), ev = present(c, N), evIds = new Set(ev.map(e => e.id));
      if (c.slots.length < N) err.push("slots < N");
      if (ev.length !== 3 * N) err.push("evidence " + ev.length + " != " + 3 * N);
      for (const s of sl) for (const r of [1, 2, 3]) if (ev.filter(e => e.holder === s && e.r === r).length !== 1) err.push(`slot ${s} round ${r}`);
      for (const e of ev) {
        if (!CFG.CATS.includes(e.cat)) err.push(e.id + " cat");
        if (typeof WL_ASSETS !== "undefined" && !WL_ASSETS.includes(e.asset)) err.push(e.id + " asset " + e.asset);
        if (!e.title || !e.title.th || !e.title.en || !e.fact || !e.fact.th || !e.fact.en) err.push(e.id + " text th/en");
        for (const x of [...textRefs(e.title), ...textRefs(e.fact)]) if (!sl.includes(x)) err.push(e.id + " refs " + x);
        if (e.kind && !["fact", "statement"].includes(e.kind)) err.push(e.id + " kind");
        if (e.ui) { if (!UI_TYPES.includes(e.ui.type)) err.push(e.id + " ui type"); for (const x of refs(JSON.stringify(e.ui))) if (!sl.includes(x)) err.push(e.id + " ui refs " + x); }
      }
      if (!sl.includes(c.culprit)) err.push("culprit missing");
      const accOn = N >= 9;
      if (accOn !== sl.includes(c.acc)) err.push("accomplice rule");
      for (const s of c.slots.slice(0, N)) for (const k of ["rel", "claim", "story", "secret"]) for (const x of textRefs(s[k])) if (!sl.includes(x)) err.push(`slot ${s.id}.${k} refs ${x}`);
      const ans = c.answers.filter(a => ansFor(a, N) && a.pair.every(id => evIds.has(id)));
      if (!ans.length) err.push("no answer pair");
      for (const a of c.answers) if (!a.pair.every(id => ids.includes(id))) err.push("answer refs unknown evidence");
      // ผู้บริสุทธิ์และผู้สมรู้ร่วมคิดทุกคนต้องมีหลักฐานยืนยันตำแหน่ง
      for (const s of sl) if (s !== c.culprit && !ev.some(e => (e.clears || []).includes(s))) err.push("no alibi evidence for " + s);
      // เฉลยต้องไม่อ้าง slot ที่ไม่มี
      for (const t of c.truth) if (okLine(t, N)) for (const x of [...refs(t.th), ...refs(t.en)]) if (!sl.includes(x)) err.push(`truth ${t.t} refs ${x}`);
      for (const h of c.herrings) if (okLine(h, N)) { for (const x of [...refs(h.th), ...refs(h.en)]) if (!sl.includes(x)) err.push("herring refs " + x); for (const id of h.ids) if (!evIds.has(id)) err.push("herring evidence " + id + " missing"); }
      if (err.length) out.errors.push(`N=${N}: ` + err.join("; ")); else out.ok[N] = true;
    }
    return out;
  }
  const VAL = new Map(CASES.map(c => [c.id, validate(c)]));
  const playable = (cid, N) => { const c = CASE.get(cid); return !!(c && c.ready && VAL.get(cid).ok[N]); };
  // สุ่มคดี: คดีที่พร้อมและรองรับจำนวนคนตอนนี้ · เลี่ยงคดีที่ห้องนี้เล่นแล้ว (และคดีที่เลือกอยู่ ถ้า avoid) ถ้ายังมีตัวเลือก
  const MYST = "mystery";
  function pickCase(st, N, rnd, avoid) {
    const ready = CASES.filter(c => c.ready), fit = ready.filter(c => playable(c.id, N)), base = fit.length ? fit : ready;
    const fresh = base.filter(c => !st.played.includes(c.id) && !(avoid && c.id === avoid)), other = base.filter(c => !(avoid && c.id === avoid));
    const pool = fresh.length ? fresh : other.length ? other : base; return pool.length ? pool[Math.floor(rnd() * pool.length)].id : null;
  }

  // ---------- ข้อความ: แทน {A}.. ด้วยชื่อตัวละครที่ผูกกับ slot ----------
  const namesOf = g => { const m = {}; g.slot.forEach((s, i) => { m[s] = CH.get(g.seats[i].ch).name; }); m._ids = g.disp || null; return m; };
  // เลขหลักฐานที่ผู้เล่นเห็นถูกสุ่มใหม่ทุกเกม (กันจำเฉลยข้ามเกม เช่น “คำตอบคือ E09+E10 เสมอ”) · ข้อความที่อ้างเลขหลักฐานถูกแปลงตาม
  const fill = (t, lang, nm) => { let s = t == null ? "" : String(typeof t === "string" ? t : t[lang] || t.th).replace(/\{([A-L])\}/g, (_, x) => nm[x] || "?");
    if (nm && nm._ids) s = s.replace(/\bE\d{2}\b/g, m => nm._ids[m] || m); return s; };
  const D = (g, id) => (g.disp && g.disp[id]) || id;   // เลขจริงในข้อมูลคดี → เลขที่แสดง
  const U = (g, d) => { if (!g.disp) return d; for (const k in g.disp) if (g.disp[k] === d) return k; return null; };   // เลขที่แสดง → เลขจริง
  // ข้อมูล UI ของหลักฐาน (ตาราง แชต ไทม์ไลน์ ลำดับส่งต่อ แผนผัง): แทนชื่อ/เลขหลักฐานในทุกข้อความ (T หรือ string) ทั้งโครงสร้าง
  const fillDeep = (x, lang, nm) => x == null ? x : typeof x === "string" ? fill(x, lang, nm) : Array.isArray(x) ? x.map(y => fillDeep(y, lang, nm))
    : typeof x === "object" ? (typeof x.th === "string" && typeof x.en === "string" && Object.keys(x).length <= 3 ? fill(x, lang, nm) : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fillDeep(v, lang, nm)]))) : x;
  const DK = (g, k) => k ? k.split("|").map(x => D(g, x)).sort().join("|") : k;   // คู่หลักฐาน (คีย์) → แบบที่แสดง

  // ---------- เริ่มเกม: สุ่มผูกที่นั่ง ↔ Actor Slot แล้วแจกหลักฐานตาม slot ----------
  function newGame(st, now, rnd) {
    const c = CASE.get(st.caseId), N = st.players.length;
    const seats = st.players.map(p => ({ pid: p.pid, name: p.name, ch: p.ch }));
    const perm = [...Array(N).keys()];
    for (let k = N - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [perm[k], perm[j]] = [perm[j], perm[k]]; }
    const slot = Array(N); perm.forEach((seat, k) => { slot[seat] = SLOTS[k]; });
    const role = slot.map(s => (s === c.culprit ? "cul" : s === c.acc && N >= 9 ? "acc" : "inv"));
    const hold = {}; for (const e of present(c, N)) hold[e.id] = slot.indexOf(e.holder);
    const ids = present(c, N).map(e => e.id), lab = ids.map((_, k) => "E" + String(k + 1).padStart(2, "0"));
    for (let k = lab.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [lab[k], lab[j]] = [lab[j], lab[k]]; }
    const disp = {}; ids.forEach((id, k) => { disp[id] = lab[k]; });
    return { cid: c.id, N, seats, slot, role, hold, disp, late: {}, ph: "brief", rnd: 0, t0: now, end: now + CFG.BRIEF, paused: null, pub: {}, delay: null,
      att: 1, votes: {}, v: [], acc: -1, evotes: {}, ep: null, tie: null, tv: {}, res: null, spk: null, seed: Math.floor(rnd() * 2 ** 31) };
  }
  const evOf = g => present(CASE.get(g.cid), g.N);
  const evById = (g, id) => evOf(g).find(e => e.id === id);
  const arriveR = (g, e) => g.late[e.id] || e.r;
  const preRound = g => g.ph === "brief" || g.ph === "private";
  const arrived = (g, e) => !preRound(g) && g.rnd >= arriveR(g, e);
  const opened = g => g.rnd === 3 && g.ph !== "read";   // รอบ 3: หลังช่วงอ่านส่วนตัว ระบบเปิดหลักฐานทั้งหมด
  const need = N => Math.floor(N / 2) + 1;
  const pairKey = (a, b) => [a, b].sort().join("|");

  function setPh(g, ph, base, ms) { g.ph = ph; g.t0 = base; g.end = base + ms; g.spk = null; }
  function startTalk(g, base) {
    setPh(g, "talk", base, talkMs(g.N));
    if (g.N >= 7) { const s = (g.rnd - 1) % g.N; g.spk = { order: [...Array(g.N).keys()].map(k => (k + s) % g.N), i: 0, at: base }; }
  }
  function tallyVotes(g, votes) { const t = Array(g.N).fill(0); for (const k in votes) { const v = votes[k]; if (Number.isInteger(v) && v >= 0 && v < g.N) t[v]++; } return t; }
  function tallyPairs(votes, allow) { const m = {}; for (const k in votes) { const v = votes[k]; if (typeof v === "string" && (!allow || allow.includes(v))) m[v] = (m[v] || 0) + 1; } return m; }
  function finish(g, base, why, pair) {
    const c = CASE.get(g.cid), ok = new Set(c.answers.filter(a => ansFor(a, g.N)).map(a => pairKey(...a.pair)));
    const accRole = g.acc >= 0 ? g.role[g.acc] : null, pairOk = !!pair && ok.has(pair);
    g.res = { why, pair: pair || null, accused: g.acc, accRole, pairOk, win: why === "ok" && accRole === "cul" && pairOk ? "inv" : "cul" };
    setPh(g, "reveal", base, 0); g.end = 0;
  }
  // เดินเฟสถัดไป ณ เวลา base (= เวลาจบเฟสเดิม ให้ทุกเครื่องเห็นเวลาเดียวกัน)
  function next(g, base) {
    switch (g.ph) {
      case "brief": setPh(g, "private", base, CFG.PRIV); break;
      case "private": g.rnd = 1; setPh(g, "read", base, CFG.READ); break;
      case "read": startTalk(g, base); break;
      case "talk": if (g.rnd < 3) { g.rnd++; setPh(g, "read", base, CFG.READ); } else { g.att = 1; g.votes = {}; setPh(g, "vote", base, CFG.VOTE); } break;
      case "extra": g.att = 2; g.votes = {}; setPh(g, "vote", base, CFG.VOTE); break;
      case "vote": {
        const t = tallyVotes(g, g.votes), top = Math.max(...t), win = top >= need(g.N) ? t.indexOf(top) : -1;
        g.v.push({ tally: t, acc: win });
        if (win >= 0) { g.acc = win; g.evotes = {}; setPh(g, "evote", base, CFG.EVOTE); }
        else if (g.att === 1) setPh(g, "extra", base, CFG.EXTRA);
        else finish(g, base, "nomaj");
        break;
      }
      case "evote": {
        const m = tallyPairs(g.evotes), ks = Object.keys(m);
        if (!ks.length) { g.ep = { tally: {} }; finish(g, base, "nopair"); break; }
        const top = Math.max(...ks.map(k => m[k])), tops = ks.filter(k => m[k] === top).sort();
        g.ep = { tally: m, top: tops };
        if (tops.length === 1) finish(g, base, "ok", tops[0]);
        else { g.tie = tops; g.tv = {}; setPh(g, "tie", base, CFG.TIE); }
        break;
      }
      case "tie": {
        const m = tallyPairs(g.tv, g.tie), ks = Object.keys(m), top = ks.length ? Math.max(...ks.map(k => m[k])) : 0, tops = ks.filter(k => m[k] === top);
        g.ep.tie = m;
        if (tops.length === 1) finish(g, base, "ok", tops[0]); else finish(g, base, "tie");
        break;
      }
    }
  }
  // ผู้พูดตอนนี้ (7–12 คน): คนละ 15 วิ ตามลำดับ · กดผ่านได้ · ครบแล้วคุยอิสระจนหมดเวลารอบ
  function spkNow(g, now) {
    if (!g.spk || g.ph !== "talk") return null;
    let { i, at } = g.spk; const o = g.spk.order;
    const t = g.paused ? g.paused.at : now;
    while (i < o.length && t >= at + CFG.SPK) { i++; at += CFG.SPK; }
    return { i, at, cur: i < o.length ? o[i] : -1, until: i < o.length ? at + CFG.SPK : 0, order: o };
  }
  // เดินเวลา: หยุดชั่วคราวเมื่อมีคนหลุด · โอนเจ้าของห้องเมื่อหลุดนาน · ข้ามเฟสที่หมดเวลา
  // seen: Map pid → เวลาโพลล่าสุด
  function tick(st, now, seen) {
    let ch = false;
    const on = pid => (seen.get(pid) || 0) >= now - CFG.HOSTOFF;
    if (!on(st.host)) {
      const cand = st.players.filter(p => p.pid !== st.host && (seen.get(p.pid) || 0) >= now - CFG.ONLINE).sort((a, b) => a.joined - b.joined)[0];
      if (cand) { st.host = cand.pid; ch = true; }
    }
    const g = st.g;
    if (!g || g.ph === "reveal") return ch;
    if (!g.paused) {
      const off = g.seats.filter(s => (seen.get(s.pid) || 0) < now - CFG.OFF);
      if (off.length) { g.paused = { at: Math.max(g.t0, Math.min(now, g.end || now)) }; return true; }
    }
    if (g.paused) return ch;
    for (let k = 0; k < 20 && g.ph !== "reveal" && g.end && now >= g.end; k++) { next(g, g.end); ch = true; }
    return ch;
  }
  const online = (seen, pid, now) => (seen.get(pid) || 0) >= now - CFG.ONLINE;
  // ช่องหลักฐานรอบถัดไปที่ฝ่ายคนร้ายชะลอได้ (ผู้ถือเป็นฝ่ายสืบสวน · ยังไม่ถูกแจก/เปิด)
  function delayTarget(g) {
    if (g.delay || g.paused) return 0;
    if (g.ph === "private") return 1;
    if (g.rnd === 1 && (g.ph === "read" || g.ph === "talk")) return 2;
    return 0;
  }
  const delayPool = (g, r, cat) => evOf(g).filter(e => e.r === r && e.cat === cat && g.role[g.hold[e.id]] === "inv" && !g.pub[e.id] && !g.late[e.id]);

  // ---------- การกระทำ (คืน {err} หรือ {ok}) ----------
  const HOST_ACTS = ["kick", "case", "start", "skip", "resume", "abort", "lobby"];
  const watcher = (st, pid) => (st.watch || []).find(x => x.pid === pid) || null;
  function act(st, pid, a, now, seen, rnd) {
    const pi = st.players.findIndex(p => p.pid === pid), w = watcher(st, pid);
    if (pi < 0 && !w) return { err: "no_player" };
    const me = st.players[pi], isHost = st.host === pid, g = st.g;
    const type = a && a.act;
    // ผู้คุมเกมที่ไม่ได้เล่น (สร้างห้องแบบไม่เล่นเอง): ใช้ได้เฉพาะคำสั่งของเจ้าของห้อง · ไม่มีบท ไม่มีหลักฐาน ไม่มีสิทธิ์โหวต
    if (w && (!isHost || !HOST_ACTS.includes(type))) return { err: isHost ? "no_player" : "not_host" };
    // ----- ล็อบบี้ -----
    if (!g) {
      if (type === "ch") {
        const c = String(a.ch || "");
        if (a.ch === null) { me.ch = null; me.ready = false; return { ok: 1 }; }
        if (!CH.has(c)) return { err: "bad" };
        if (st.players.some(p => p !== me && p.ch === c)) return { err: "ch_taken" };
        me.ch = c; me.ready = false; return { ok: 1 };
      }
      if (type === "ready") { if (!me.ch && a.on) return { err: "need_ch" }; me.ready = !!a.on; return { ok: 1 }; }
      if (type === "leave") { st.players.splice(pi, 1); if (isHost && st.players.length) st.host = st.players.slice().sort((x, y) => x.joined - y.joined)[0].pid; return { ok: 1 }; }
      if (type === "kick") { if (!isHost) return { err: "not_host" }; const t = Number(a.i); if (!Number.isInteger(t) || !st.players[t] || st.players[t].pid === pid) return { err: "bad" }; st.players.splice(t, 1); return { ok: 1 }; }
      if (type === "case") {
        if (!isHost) return { err: "not_host" };
        if (a.cid === "random") { st.caseId = pickCase(st, st.players.length, rnd, st.caseId) || st.caseId; return { ok: 1, cid: st.caseId }; }   // สุ่มทันที (ทุกคนเห็นคดี)
        if (a.cid === MYST) { st.caseId = MYST; return { ok: 1 }; }   // คดีแบบสุ่ม: ยังไม่รู้คดีจนกว่าจะเริ่ม
        const c = CASE.get(String(a.cid || "")); if (!c || !c.ready) return { err: "soon" }; st.caseId = c.id; return { ok: 1 };
      }
      if (type === "start") {
        if (!isHost) return { err: "not_host" };
        const N = st.players.length;
        if (N < CFG.MIN || N > CFG.MAX) return { err: "count" };
        if (st.players.some(p => !p.ch || !p.ready)) return { err: "not_ready" };
        const keep = st.caseId, cid = keep === MYST ? pickCase(st, N, rnd, null) : keep;
        if (!cid || !playable(cid, N)) return { err: "case_size" };
        st.caseId = cid; st.g = newGame(st, now, rnd); st.caseId = keep; return { ok: 1 };   // คดีแบบสุ่ม: กลับล็อบบี้แล้วยังเป็นโหมดสุ่ม
      }
      return { err: "closed" };
    }
    // ----- ในคดี -----
    const seat = g.seats.findIndex(s => s.pid === pid);
    if (seat < 0 && !w) return { err: "no_player" };
    if (type === "abort") { if (!isHost) return { err: "not_host" }; if (g.ph !== "reveal" && !g.paused) return { err: "closed" }; return toLobby(st); }
    if (type === "lobby") { if (!isHost) return { err: "not_host" }; if (g.ph !== "reveal") return { err: "closed" }; return toLobby(st); }
    if (type === "resume") {
      if (!isHost) return { err: "not_host" };
      if (!g.paused) return { ok: 1 };
      if (g.seats.some(s => !online(seen, s.pid, now))) return { err: "still_off" };
      const dt = now - g.paused.at; g.end += dt; g.t0 += dt; if (g.spk) g.spk.at += dt; g.paused = null; return { ok: 1 };
    }
    if (g.paused) return { err: "paused" };
    if (g.ph !== "reveal" && g.end && now >= g.end) return { err: "closed" };   // หมดเวลาแล้ว (เซิร์ฟเวอร์ยังไม่ได้เดินเฟส)
    if (type === "skip") {   // เจ้าของห้องข้ามช่วงเปิดคดี/อภิปราย (ไม่ข้ามช่วงอ่านและโหวต)
      if (!isHost) return { err: "not_host" };
      if (!["brief", "talk", "extra"].includes(g.ph)) return { err: "closed" };
      next(g, now); return { ok: 1 };
    }
    if (seat < 0) return { err: "no_player" };
    if (type === "publish") {
      const e = evById(g, U(g, String(a.eid || "")));
      if (!e || g.hold[e.id] !== seat) return { err: "not_yours" };
      if (!(g.ph === "read" || g.ph === "talk") || opened(g)) return { err: "closed" };
      if (!arrived(g, e)) return { err: "not_arrived" };
      if (g.pub[e.id] != null) return { ok: 1, dup: 1 };
      g.pub[e.id] = seat; return { ok: 1 };
    }
    if (type === "delay") {
      if (g.role[seat] === "inv") return { err: "no_right" };
      if (g.delay) return { err: "used" };
      const r = delayTarget(g); if (!r) return { err: "closed" };
      const cat = String(a.cat || ""); if (!CFG.CATS.includes(cat)) return { err: "bad" };
      const pool = delayPool(g, r, cat); if (!pool.length) return { err: "no_target" };
      const e = pool[Math.floor(rnd() * pool.length)];
      g.late[e.id] = r + 1; g.delay = { cat, r, by: seat }; return { ok: 1 };
    }
    if (type === "pass") {
      const s = spkNow(g, now); if (!s || s.cur !== seat) return { err: "not_turn" };
      g.spk.i = s.i + 1; g.spk.at = now; return { ok: 1 };
    }
    if (type === "vote") {
      if (g.ph !== "vote") return { err: "closed" };
      const t = Number(a.t); if (!Number.isInteger(t) || t < 0 || t >= g.N) return { err: "bad" };
      g.votes[seat] = t; return { ok: 1 };
    }
    if (type === "evote") {
      if (g.ph !== "evote") return { err: "closed" };
      const p = Array.isArray(a.pair) ? a.pair.map(x => U(g, String(x))) : [];
      if (p.length !== 2 || p[0] === p[1] || !p.every(id => evById(g, id))) return { err: "bad" };
      g.evotes[seat] = pairKey(p[0], p[1]); return { ok: 1 };
    }
    if (type === "tie") {
      if (g.ph !== "tie") return { err: "closed" };
      const k = g.tie.find(x => DK(g, x) === String(a.k || "")); if (!k) return { err: "bad" };
      g.tv[seat] = k; return { ok: 1 };
    }
    return { err: "bad" };
  }
  function toLobby(st) {
    if (st.g && !st.played.includes(st.g.cid)) st.played.push(st.g.cid);
    st.g = null; st.players.forEach(p => { p.ready = false; }); return { ok: 1 };
  }

  // ---------- มุมมองของผู้เล่นแต่ละคน: สาธารณะ + ส่วนตัว (เฉพาะเจ้าของ) · ไม่ส่งเฉลยก่อนเฟส reveal ----------
  function evPublic(g, e, lang, nm, withHolder) {
    const o = { id: D(g, e.id), cat: e.cat, asset: e.asset, r: e.r, title: fill(e.title, lang, nm), fact: fill(e.fact, lang, nm), time: e.time || "", place: e.place ? fill(e.place, lang, nm) : "",
      kind: e.kind === "statement" ? "statement" : "fact" };   // fact = ตรวจสอบแล้ว · statement = ยืนยันได้แค่ว่ามีคนพูด/เขียนข้อความนี้
    if (e.ui) o.ui = fillDeep(e.ui, lang, nm);
    if (g.pub[e.id] != null) o.by = g.pub[e.id];
    if (withHolder) o.holder = g.hold[e.id];
    return o;
  }
  function catalog(lang, N) {
    return CASES.map(c => ({ id: c.id, code: c.code, title: fill(c.title, lang, {}), core: fill(c.core, lang, {}), diff: c.diff, ready: !!c.ready, min: c.min, max: c.max, fits: N ? playable(c.id, N) : null }));
  }
  function view(st, pid, lang, now, seen) {
    lang = lang === "en" ? "en" : "th";
    const g = st.g, meP = st.players.find(p => p.pid === pid) || null, meW = pid ? watcher(st, pid) : null, hostW = watcher(st, st.host);
    const out = { code: st.code, now, host: st.players.findIndex(p => p.pid === st.host), cfg: { min: CFG.MIN, max: CFG.MAX }, played: st.played.slice(),
      hostName: hostW ? hostW.name : null, gm: hostW ? { name: hostW.name, on: online(seen, hostW.pid, now) } : null };   // gm = เจ้าของห้องแบบไม่เล่น
    if (meW) out.me = { i: -1, name: meW.name, host: st.host === pid, watcher: true };
    if (!g) {
      out.ph = "lobby"; out.caseId = st.caseId;
      out.players = st.players.map(p => ({ name: p.name, ch: p.ch, ready: !!p.ready, on: online(seen, p.pid, now) }));
      out.catalog = catalog(lang, st.players.length);
      if (meP) out.me = { i: st.players.indexOf(meP), name: meP.name, ch: meP.ch, ready: !!meP.ready, host: st.host === pid };
      return out;
    }
    const c = CASE.get(g.cid), nm = namesOf(g), seat = g.seats.findIndex(s => s.pid === pid), rev = g.ph === "reveal";
    Object.assign(out, { ph: g.ph, rnd: g.rnd, end: g.end, t0: g.t0, N: g.N, att: g.att, caseId: g.cid,
      paused: g.paused ? { at: g.paused.at, off: g.seats.map((s, i) => (online(seen, s.pid, now) ? -1 : i)).filter(i => i >= 0) } : null });
    out.players = g.seats.map(s => ({ name: s.name, ch: s.ch, on: online(seen, s.pid, now) }));
    out.host = g.seats.findIndex(s => s.pid === st.host);
    // ข้อมูลคดีสาธารณะ: เรื่องย่อ ข้อเท็จจริง ผู้เสียชีวิต · ความสัมพันธ์และคำให้การ (คำกล่าวอ้าง ไม่ใช่ข้อเท็จจริง)
    out.case = { id: c.id, code: c.code, title: fill(c.title, lang, nm), victim: fill(c.victim, lang, nm), brief: fill(c.brief, lang, nm), facts: c.facts.map(f => fill(f, lang, nm)),
      people: g.seats.map((s, i) => { const sl = c.slots[slotIdx(g.slot[i])]; return { rel: fill(sl.rel, lang, nm), claim: fill(sl.claim, lang, nm) }; }), total: 3 * g.N,
      map: c.map ? fillDeep(c.map, lang, nm) : null };   // แผนผังสถานที่สาธารณะ (ไม่มีข้อมูลลับ)
    // กระดานกลาง: Published + (รอบ 3 หลังช่วงอ่าน) เปิดทั้งหมด
    const all = evOf(g), op = opened(g) || rev;
    out.open = op;
    // ผู้ถือเริ่มต้นของชิ้นที่ไม่ได้ Publish เปิดเผยตอนเฉลยเท่านั้น (ระหว่างเล่นบอกได้แค่ว่าใคร Publish)
    out.board = all.filter(e => op || g.pub[e.id] != null).map(e => evPublic(g, e, lang, nm, rev)).sort((x, y) => x.id < y.id ? -1 : 1);
    out.notices = g.delay ? [{ cat: g.delay.cat, r: g.delay.r }] : [];
    const sp = spkNow(g, now); if (sp) out.spk = { cur: sp.cur, until: sp.until, order: sp.order, i: sp.i };
    // ผลโหวต: เปิดเฉพาะคะแนนรวมหลังหมดเวลา · ระหว่างโหวตบอกแค่จำนวนคนที่ส่งแล้ว
    out.vres = g.v.map(x => ({ tally: x.tally, acc: x.acc }));
    out.need = need(g.N);
    if (g.ph === "vote") out.sent = Object.keys(g.votes).length;
    if (g.ph === "evote") out.sent = Object.keys(g.evotes).length;
    if (g.ph === "tie") { out.sent = Object.keys(g.tv).length; out.tie = g.tie.map(k => DK(g, k)); }
    if (g.acc >= 0) out.acc = g.acc;
    const dmap = m => { if (!m) return null; const o = {}; for (const k in m) o[DK(g, k)] = m[k]; return o; };
    if (g.ep) out.ep = { tally: dmap(g.ep.tally), top: (g.ep.top || []).map(k => DK(g, k)), tie: dmap(g.ep.tie) };
    if (seat >= 0) out.me = { i: seat, name: g.seats[seat].name, ch: g.seats[seat].ch, host: st.host === pid, vote: g.ph === "vote" ? (g.votes[seat] ?? null) : null,
      evote: g.ph === "evote" ? DK(g, g.evotes[seat] || null) : null, tv: g.ph === "tie" ? DK(g, g.tv[seat] || null) : null };
    // ข้อมูลลับของเจ้าของที่นั่งนี้เท่านั้น (เปิดตั้งแต่ Private Briefing)
    if (seat >= 0 && g.ph !== "brief") out.priv = privView(g, c, seat, lang, nm);
    if (rev) out.reveal = revealView(g, c, lang, nm);
    return out;
  }
  function privView(g, c, seat, lang, nm) {
    const s = c.slots[slotIdx(g.slot[seat])], role = g.role[seat];
    const more = (s.more || []).filter(x => has(g.N, x.need)).map(x => fill(x, lang, nm));
    const p = { role, story: [fill(s.story, lang, nm), ...more].join(" · "), secret: fill(s.secret, lang, nm), claim: fill(s.claim, lang, nm) };
    if (role === "cul") { p.tips = fill(s.tips, lang, nm); const a = g.role.indexOf("acc"); p.partner = a; }
    if (role === "acc") p.partner = g.role.indexOf("cul");
    p.hand = evOf(g).filter(e => g.hold[e.id] === seat && !preRound(g) && g.rnd >= e.r).sort((a, b) => a.r - b.r).map(e => {
      if (!arrived(g, e)) return { id: null, r: e.r, cat: e.cat, st: "delayed", at: arriveR(g, e) };   // ถูกชะลอ: ยังไม่เห็นเนื้อหา
      const o = evPublic(g, e, lang, nm, false); o.st = g.pub[e.id] != null ? "published" : "private"; return o;
    });
    if (role !== "inv") {
      const r = delayTarget(g);
      p.delay = { used: !!g.delay, r, cats: r ? CFG.CATS.map(cat => ({ cat, ok: delayPool(g, r, cat).length > 0 })) : [] };
    }
    return p;
  }
  function revealView(g, c, lang, nm) {
    const ans = c.answers.filter(a => ansFor(a, g.N) && a.pair.every(id => g.hold[id] != null));
    const k = g.res.pair, note = k && !g.res.pairOk ? (c.pairNotes.find(x => pairKey(...x.pair) === k) || null) : null;
    return { res: Object.assign({}, g.res, { pair: DK(g, g.res.pair) }), roles: g.role.slice(), slots: g.slot.slice(),
      stories: g.seats.map((_, i) => { const s = c.slots[slotIdx(g.slot[i])]; return { claim: fill(s.claim, lang, nm), secret: fill(s.secret, lang, nm) }; }),
      truth: c.truth.filter(t => okLine(t, g.N)).map(t => ({ t: t.t, s: fill(t, lang, nm) })),
      answers: ans.map(a => ({ pair: a.pair.map(x => D(g, x)).sort(), why: fill(a.why, lang, nm) })),
      note: k && !g.res.pairOk ? fill(note ? note.why : c.pairDefault, lang, nm) : null,
      herrings: c.herrings.filter(h => okLine(h, g.N)).map(h => ({ ids: h.ids.map(x => D(g, x)).sort(), s: fill(h, lang, nm) })) };
  }
  return { CFG, SLOTS, CASES, VAL, validate, playable, newGame, tick, act, view, spkNow, talkMs, need, pairKey, opened, catalog };
}
if (typeof module === "object" && module.exports) module.exports = makeWL;
