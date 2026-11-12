// ===================== DESK DUEL (/api/dd/*) =====================
// เกมปาร์ตี้ออฟฟิศเล่นพร้อมกัน: มือถือทุกคน join ห้อง · คนสร้างห้องคุมเกม (hostKey) · จอกลางเปิดดูได้ด้วยลิงก์ห้อง
// ตาราง (สร้างใน init หลัก): dd_rooms (สถานะห้อง + rev กันเขียนชน) · dd_players · dd_answers (คำตอบที่ยืนยันแล้ว 1 แถว/คน/รอบ)
// ทุกคนในออฟฟิศมักใช้ IP เดียวกัน: ไม่จำกัดต่อ IP แบบเข้ม (จำกัดแค่การสร้างห้อง/เข้าห้องต่อชั่วโมงแบบหลวม)
const DDRAW = __DDDATA__, DDVRAW = __DDVDATA__;   // คลังคำถามคิดต่าง / เสียงส่วนใหญ่
let DD = null;
const DD_TTL = 12 * 36e5;   // ห้องอยู่ได้ 12 ชั่วโมง
const ddCode = c => (CODE_RE.test(String(c || "").toUpperCase()) ? String(c).toUpperCase() : null);
const ddPid = p => (/^[a-f0-9]{24}$/.test(String(p || "")) ? String(p) : null);
async function ddRoom(db, code, now) {
  const row = await db.prepare("SELECT data, rev FROM dd_rooms WHERE code = ?1 AND expires > ?2").bind(code, now).first();
  if (!row) return null;
  const st = JSON.parse(row.data); st.rev = row.rev; return st;
}
async function ddSave(db, st) {
  const { rev, ...data } = st;
  const r = await db.prepare("UPDATE dd_rooms SET data = ?1, rev = rev + 1 WHERE code = ?2 AND rev = ?3").bind(JSON.stringify(data), st.code, rev).run();
  return r.meta && r.meta.changes === 1;
}
const ddHostOk = async (st, key) => typeof key === "string" && key.length === 32 && (await sha256hex(key)) === st.hk;
async function sha256hex(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function ddCounts(db, code, r, st) {
  const a = await db.prepare("SELECT COUNT(*) AS n FROM dd_answers WHERE code = ?1 AND r = ?2").bind(code, r).first();
  const p = await db.prepare("SELECT COUNT(*) AS n FROM dd_players WHERE code = ?1").bind(code).first();
  const surv = st && st.sv && st.plan[r] === "s";   // เป่ายิ้งฉุบเอาตัวรอด: นับเฉพาะคนที่ยังไม่ตกรอบ
  return { answered: a ? a.n : 0, players: surv ? st.sv.alive.length : p ? p.n : 0, all: p ? p.n : 0 };
}
// เริ่มด่านเป่ายิ้งฉุบเอาตัวรอด: ทุกคนในห้องตอนนี้ลงแข่ง (คนเข้าทีหลังเป็นผู้ชม)
async function ddSurvStart(db, st) {
  const ps = ((await db.prepare("SELECT pid FROM dd_players WHERE code = ?1").bind(st.code).all()).results || []).map(x => x.pid);
  st.sv = { all: ps, alive: ps.slice(), out: {}, t: 0, now: [], done: false };
}
// ช่วงปัจจุบันของรอบ (ทุกคนยืนยันครบ → เฉลยทันที)
function ddPhase(st, now, cnt) {
  if (st.r < 0) return { ph: "lobby", end: 0 };
  if (st.over) return { ph: "end", end: 0 };
  if (!st.start) return { ph: "rules", end: 0 };   // อธิบายกติกาเกมใหม่: รอคนคุมกด "เริ่ม" (ยังไม่จับเวลา)
  const t = st.plan[st.r];
  const early = cnt && cnt.players > 0 && cnt.answered >= cnt.players && now >= st.start + DD.CFG.INTRO + DD.answerFrom(t);
  return DD.phaseAt(t, st.start, now, early || st.revealed === st.r);
}
// ฟังก์ชันคิดคะแนนของรอบ จากคำตอบทุกคน (บางเกมคะแนนขึ้นกับคำตอบคนอื่น เช่น เลขน้อยสุดที่ไม่ซ้ำ)
function ddPtsFn(rd, rs) {
  const as = rs.map(x => x.a);
  const D = rd.t === "d" ? DD.scoreD(rd, as) : rd.t === "r" ? DD.scoreR(as) : rd.t === "v" ? DD.scoreV(rd, as) : rd.t === "b" ? DD.scoreB(as) : DD.isNew(rd.t) ? { pts: DD.ptsNew(rd, as) } : null;
  return x => rd.t === "m" ? DD.scoreM(rd, x.a) : rd.t === "e" ? DD.scoreE(rd, x.a) : D.pts(x.a);
}
// ให้คะแนนรอบที่เฉลยแล้ว (ครั้งเดียว: ใช้ rev กันซ้ำ)
async function ddScore(db, st) {
  if (st.scored >= st.r) return st;
  const rd = DD.round(st.seed, st.plan, st.r);
  const rs = (await db.prepare("SELECT pid, a FROM dd_answers WHERE code = ?1 AND r = ?2").bind(st.code, st.r).all()).results || [];
  if (rd.t === "s") return ddScoreSurv(db, st, rs);
  const pts = ddPtsFn(rd, rs);
  const ups = rs.map(x => db.prepare("UPDATE dd_answers SET pts = ?1 WHERE code = ?2 AND r = ?3 AND pid = ?4").bind(pts(x), st.code, st.r, x.pid));
  st.scored = st.r; st.revealed = st.r;
  if (await ddSave(db, st)) { if (ups.length) await db.batch(ups); st.rev++; return st; }
  return await ddRoom(db, st.code, Date.now());   // มีคนอื่นให้คะแนนไปแล้ว
}
// เป่ายิ้งฉุบเอาตัวรอด: ตัดคนแพ้ (และคนไม่ออกมือ) · ยังเหลือเกิน keep คน → ต่อตาใหม่ · จบด่าน → แจกคะแนนตามลำดับที่อยู่รอด
async function ddScoreSurv(db, st, rs) {
  const sv = st.sv, alive = new Set(sv.alive), A = new Map(rs.filter(x => alive.has(x.pid)).map(x => [x.pid, x.a]));
  let out = [];
  if (A.size) {
    const lose = new Set(DD.rpsOut([...A.values()]).out);
    out = sv.alive.filter(p => !A.has(p) || lose.has(A.get(p)));
    if (out.length >= sv.alive.length) out = sv.alive.filter(p => !A.has(p)).length < sv.alive.length ? sv.alive.filter(p => !A.has(p)) : [];   // ห้ามตกหมดทุกคน
  }
  for (const p of out) sv.out[p] = sv.t;
  sv.alive = sv.alive.filter(p => !out.includes(p)); sv.now = out; sv.t++;
  const G = DD.games(st.g || st.k);
  sv.done = sv.alive.length <= G.keep || sv.t >= DD.CFG.R.cap;
  let ups;
  if (sv.done) {   // อยู่รอด 100 · ตกรอบ = 100 × จำนวนคนที่ตกก่อนเรา ÷ (ผู้เล่นทั้งหมด − 1)
    const N = sv.all.length, outs = Object.values(sv.out);
    const pts = p => alive.has(p) && !(p in sv.out) ? 100 : N > 1 ? Math.round(100 * outs.filter(t => t < sv.out[p]).length / (N - 1)) : 0;
    ups = sv.all.map(p => db.prepare("INSERT INTO dd_answers (code, r, pid, a, pts, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(code, r, pid) DO UPDATE SET pts = excluded.pts")
      .bind(st.code, st.r, p, A.has(p) ? A.get(p) : -1, pts(p), Date.now()));
  } else {
    st.plan.push("s");   // ตาถัดไป
    ups = rs.map(x => db.prepare("UPDATE dd_answers SET pts = 0 WHERE code = ?1 AND r = ?2 AND pid = ?3").bind(st.code, st.r, x.pid));
  }
  st.scored = st.r; st.revealed = st.r;
  if (await ddSave(db, st)) { if (ups.length) await db.batch(ups); st.rev++; return st; }
  return await ddRoom(db, st.code, Date.now());
}
async function ddBoard(db, code) {
  const rs = (await db.prepare("SELECT p.pid, p.name, COALESCE(SUM(a.pts), 0) AS score, COUNT(a.pts) AS n FROM dd_players p LEFT JOIN dd_answers a ON a.code = p.code AND a.pid = p.pid AND a.pts IS NOT NULL WHERE p.code = ?1 GROUP BY p.pid ORDER BY score DESC, p.joined ASC").bind(code).all()).results || [];
  let rank = 0, prev = null;
  return rs.map((x, i) => { if (x.score !== prev) { rank = i + 1; prev = x.score; } return { pid: x.pid, name: x.name, score: x.score, rank }; });
}
// สิ่งที่ผู้เล่นเห็นในแต่ละช่วง (ไม่ส่งเฉลยก่อนเวลา)
function ddView(st, ph, rd) {
  if (!rd) return null;
  const v = { t: rd.t };
  if (ph === "rules") { if (rd.t === "r" || rd.t === "s") { const G = DD.games(st.g || st.k); v.mode = G.rps; v.keep = G.keep; } return v; }   // ยังไม่เปิดโจทย์
  if (DD.isNew(rd.t)) return DD.viewNew(rd, ph);   // c จับผิดโต๊ะ · u เลขน้อยสุดที่ไม่ซ้ำ · t นาฬิกาในใจ
  if (rd.t === "m") {
    if (ph === "show" || ph === "reveal") v.desk = rd.desk;
    if (ph === "answer" || ph === "reveal") { v.after = rd.desk.filter((_, i) => i !== rd.miss); v.choices = rd.choices; }
    if (ph === "reveal") { v.ans = rd.ans; v.miss = rd.miss; }
  } else if (rd.t === "d") {
    v.q = rd.q; v.opts = rd.opts;
    if (ph === "reveal") v.ok = rd.ok;
  } else if (rd.t === "v") {
    v.q = rd.q; v.opts = rd.opts;
  } else if (rd.t === "b") {
  } else if (rd.t === "r" || rd.t === "s") {
    const G = DD.games(st.g || st.k); v.mode = G.rps; v.keep = G.keep;
    if (rd.t === "s" && st.sv) { v.alive = st.sv.alive.length; v.all = st.sv.all.length; v.throw = st.sv.t + (ph === "reveal" ? 0 : 1); if (ph === "reveal") { v.done = st.sv.done; v.outNow = st.sv.now.length; } }
  } else {
    v.jar = rd.jar; v.n = ph === "reveal" ? rd.n : null; v.x = rd.n ^ (rd.jar & 1023);   // หน้าเกมต้องรู้จำนวนเพื่อวาดภาพให้ครบ: ส่งแบบพรางไว้ (x ^ (jar & 1023)) ไม่ให้เห็นตรง ๆ ในข้อมูล
  }
  return v;
}

async function ddApi(req, db, url, body, now, iph) {
  if (!DD) DD = makeDDCore(typeof DDRAW === "string" ? JSON.parse(DDRAW) : DDRAW, typeof DDVRAW === "string" ? JSON.parse(DDVRAW) : DDVRAW);
  const p = url.pathname.replace(/\/+$/, "");
  if (p === "/api/dd/rooms" && req.method === "POST") {
    if (await limited(db, iph, "ddmk", 60)) return E("rate", 429);
    const g = DD.games(body.games && typeof body.games === "object" ? body.games : Number.isInteger(body.k) && body.k >= 1 && body.k <= 5 ? body.k : 3);
    const k = Math.max(g.m, g.d, g.e, g.r);
    if (!DD.plan(g).length) return E("no_games");
    const lang = body.lang === "en" ? "en" : "th", key = hex(16);
    if (Math.random() < 0.1) await db.batch([
      db.prepare("DELETE FROM dd_answers WHERE code IN (SELECT code FROM dd_rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM dd_players WHERE code IN (SELECT code FROM dd_rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM dd_rooms WHERE expires < ?1").bind(now),
    ]);
    for (let i = 0; i < 8; i++) {
      const code = [...crypto.getRandomValues(new Uint8Array(6))].map(x => ALPH[x % ALPH.length]).join("");
      const st = { code, hk: await sha256hex(key), lang, k, g, plan: DD.plan(g), seed: rnd32(), r: -1, start: 0, scored: -1, revealed: -1, over: false, created: now };
      const r = await db.prepare("INSERT OR IGNORE INTO dd_rooms (code, data, rev, created, expires) VALUES (?1, ?2, 0, ?3, ?4)").bind(code, JSON.stringify(st), now, now + DD_TTL).run();
      if (r.meta && r.meta.changes === 1) return J({ code, hostKey: key, k, g, lang, n: st.plan.length }, 201);
    }
    return E("busy", 503);
  }
  if (p === "/api/dd/join" && req.method === "POST") {
    const code = ddCode(body.code); if (!code) return E("bad");
    const st = await ddRoom(db, code, now); if (!st) return E("not_found", 404);
    const pid = ddPid(body.pid), name = clean(body.name, 16);
    if (pid) { const me = await db.prepare("SELECT name FROM dd_players WHERE code = ?1 AND pid = ?2").bind(code, pid).first(); if (me) return J({ pid, name: me.name, back: true }); }
    if (!name || badText(name)) return E("name_bad");
    const same = await db.prepare("SELECT pid FROM dd_players WHERE code = ?1 AND lower(name) = ?2").bind(code, name.toLowerCase()).first();
    if (same) return body.reclaim === true ? J({ pid: same.pid, name, back: true }) : E("name_taken", 409);   // เข้าใหม่จากเครื่อง/เบราว์เซอร์อื่นด้วยชื่อเดิม
    if (await limited(db, iph, "ddjoin", 600)) return E("rate", 429);
    const c = await db.prepare("SELECT COUNT(*) AS n FROM dd_players WHERE code = ?1").bind(code).first();
    if (c && c.n >= DD.CFG.MAX_PLAYERS) return E("full", 409);
    const np = hex(12);
    await db.prepare("INSERT INTO dd_players (code, pid, name, joined) VALUES (?1, ?2, ?3, ?4)").bind(code, np, name, now).run();
    return J({ pid: np, name }, 201);
  }
  if (p === "/api/dd/state" && req.method === "GET") {
    const code = ddCode(url.searchParams.get("code")); if (!code) return E("bad");
    let st = await ddRoom(db, code, now); if (!st) return E("not_found", 404);
    const pid = ddPid(url.searchParams.get("pid"));
    const cnt = st.r >= 0 && !st.over ? await ddCounts(db, code, st.r, st) : await ddCounts(db, code, -1);
    let { ph, end } = ddPhase(st, now, cnt);
    if (ph === "reveal" && st.scored < st.r) st = await ddScore(db, st);
    const rd = st.r >= 0 && !st.over ? DD.round(st.seed, st.plan, st.r) : null;
    const out = { code, lang: st.lang, k: st.k, g: DD.games(st.g || st.k), n: st.plan.length, plan: st.plan, r: st.r, ph, end, now, start: st.start, intro: DD.CFG.INTRO, players: cnt.players, answered: cnt.answered, view: ddView(st, ph, rd) };
    if (pid) {
      const me = await db.prepare("SELECT name FROM dd_players WHERE code = ?1 AND pid = ?2").bind(code, pid).first();
      out.me = me ? { name: me.name } : null;
      if (me && st.r >= 0 && !st.over) { const a = await db.prepare("SELECT a, pts FROM dd_answers WHERE code = ?1 AND r = ?2 AND pid = ?3").bind(code, st.r, pid).first(); out.me.a = a ? a.a : null;
        if (ph === "reveal") {
          // คะแนนยังไม่ถูกเขียน (อีกคำขอเพิ่งบันทึกว่าให้คะแนนแล้ว แต่ยังอัปเดตคะแนนไม่เสร็จ) → คิดเองจากคำตอบทั้งหมด ไม่งั้นมือถือขึ้น 0 ทั้งที่คะแนนรวมถูก
          let mp = a && a.pts != null ? a.pts : null;
          if (mp == null && a && rd && rd.t !== "s") { const rs = (await db.prepare("SELECT pid, a FROM dd_answers WHERE code = ?1 AND r = ?2").bind(code, st.r).all()).results || []; mp = ddPtsFn(rd, rs)(a); }
          out.me.pts = mp == null ? 0 : mp;
        }
        if (st.sv && st.plan[st.r] === "s") { out.me.alive = st.sv.alive.includes(pid); out.me.inSurv = st.sv.all.includes(pid); out.me.outNow = st.sv.now.includes(pid); } }
    }
    if (ph === "reveal" && rd && DD.isNew(rd.t)) {   // เกมใหม่: ต้องใช้ชื่อผู้ชนะ (เลขไม่ซ้ำ / นาฬิกาใกล้สุด)
      const rs = (await db.prepare("SELECT a.a AS a, p.name AS name FROM dd_answers a LEFT JOIN dd_players p ON p.code = a.code AND p.pid = a.pid WHERE a.code = ?1 AND a.r = ?2").bind(code, st.r).all()).results || [];
      out.dist = DD.distNew(rd, rs);
    } else if (ph === "reveal" && rd) {
      const rs = (await db.prepare("SELECT a, pts FROM dd_answers WHERE code = ?1 AND r = ?2").bind(code, st.r).all()).results || [];
      if (rd.t === "e") { const g = rs.map(x => x.a).sort((a, b) => a - b); out.dist = { guesses: g.slice(0, 200), best: rs.length ? Math.max(...rs.map(x => x.pts || 0)) : 0 }; }
      else if (rd.t === "b") { const B = DD.scoreB(rs.map(x => x.a)); out.dist = { bids: rs.map(x => x.a).sort((a, b) => a - b).slice(0, 200), avg: B.avg, win: B.win, winners: rs.filter(x => x.a === B.win).length }; }
      else if (rd.t === "v") { const V = DD.scoreV(rd, rs.map(x => x.a)); out.dist = { cnt: V.cnt, top: V.top }; }
      else { const c = Array(rd.t === "d" ? 6 : rd.t === "r" || rd.t === "s" ? 3 : 4).fill(0); for (const x of rs) if (x.a >= 0 && x.a < c.length) c[x.a]++; out.dist = { cnt: c }; }
    }
    if (ph === "reveal" && rd && rd.t === "s" && st.sv) {   // ชื่อคนที่ตกรอบตานี้ / ผู้รอดชีวิต
      const nm = new Map(((await db.prepare("SELECT pid, name FROM dd_players WHERE code = ?1").bind(code).all()).results || []).map(x => [x.pid, x.name]));
      out.surv = { outNow: st.sv.now.map(p => nm.get(p)).filter(Boolean).slice(0, 40), alive: st.sv.alive.map(p => nm.get(p)).filter(Boolean).slice(0, 40), done: st.sv.done };
    }
    if (ph === "lobby") out.names = ((await db.prepare("SELECT name FROM dd_players WHERE code = ?1 ORDER BY joined ASC LIMIT 100").bind(code).all()).results || []).map(x => x.name);
    if (ph === "reveal" || ph === "end" || ph === "intro") {
      const b = await ddBoard(db, code);
      out.board = b.slice(0, 80).map(({ pid: x, ...rest }) => ({ ...rest, me: !!pid && x === pid }));
      if (pid) { const m = b.find(x => x.pid === pid); if (m) out.myRank = { rank: m.rank, score: m.score, of: b.length }; }
    }
    return J(out);
  }
  if (p === "/api/dd/answer" && req.method === "POST") {
    const code = ddCode(body.code), pid = ddPid(body.pid); if (!code || !pid) return E("bad");
    const st = await ddRoom(db, code, now); if (!st) return E("not_found", 404);
    if (st.r < 0 || st.over || body.r !== st.r) return E("closed", 409);
    if (!await db.prepare("SELECT 1 FROM dd_players WHERE code = ?1 AND pid = ?2").bind(code, pid).first()) return E("no_player", 404);
    const t = st.plan[st.r], from = st.start + DD.CFG.INTRO + DD.answerFrom(t), to = from + DD.phases(t).slice(-1)[0][1] + DD.CFG.GRACE;
    if (now < from || now > to || st.revealed === st.r) return E("closed", 409);
    const rd = DD.round(st.seed, st.plan, st.r);
    if (!DD.valid(rd, body.a)) return E("bad");
    if (rd.t === "s" && !(st.sv && st.sv.alive.includes(pid))) return E("out", 409);
    const r = await db.prepare("INSERT OR IGNORE INTO dd_answers (code, r, pid, a, at) VALUES (?1, ?2, ?3, ?4, ?5)").bind(code, st.r, pid, body.a, now).run();
    if (!(r.meta && r.meta.changes === 1)) return E("locked", 409);   // ยืนยันแล้วเปลี่ยนไม่ได้
    return J({ ok: true, a: body.a });
  }
  if (p === "/api/dd/host" && req.method === "POST") {
    const code = ddCode(body.code); if (!code) return E("bad");
    for (let tries = 0; tries < 3; tries++) {
      const st = await ddRoom(db, code, now); if (!st) return E("not_found", 404);
      if (!await ddHostOk(st, body.key)) return E("not_host", 403);
      const act = body.act; let evT = null;   // สถิติแอดมิน: เกมย่อยที่เริ่มรอบใหม่
      if (act === "start" || act === "next") {
        if (st.over) return E("over", 409);
        if (st.r >= 0) { const { ph } = ddPhase(st, now, await ddCounts(db, code, st.r, st)); if (ph !== "reveal") return E("not_yet", 409); if (st.scored < st.r) { await ddScore(db, st); continue; } }
        if (act === "start" && st.r >= 0) return J({ ok: true });
        if (st.r >= st.plan.length - 1) { st.over = true; }
        else {
          st.r++; evT = st.plan[st.r];
          const t = st.plan[st.r], first = !st.plan.slice(0, st.r).some(x => x === t || (t === "s" && x === "s"));
          st.start = first && body.rules !== false ? 0 : now;   // เกมย่อยนี้เล่นครั้งแรก → หน้ากติกาก่อน
          if (t === "s" && !st.sv) await ddSurvStart(db, st);
        }
      } else if (act === "go") {   // จบหน้ากติกา → เริ่มนับถอยหลังรอบนี้
        if (st.r < 0 || st.over || st.start) return J({ ok: true });
        st.start = now;
      } else if (act === "reveal") {   // เฉลยก่อนหมดเวลา (เช่นมีคนหลุดไม่ตอบ)
        if (st.r < 0 || st.over) return E("bad");
        const { ph } = ddPhase(st, now, null); if (ph !== "answer") return E("not_yet", 409);
        st.revealed = st.r;
      } else if (act === "end") st.over = true;
      else if (act === "kick") {
        const name = clean(body.name, 16);
        const pl = await db.prepare("SELECT pid FROM dd_players WHERE code = ?1 AND name = ?2").bind(code, name).first();
        if (pl) await db.batch([db.prepare("DELETE FROM dd_answers WHERE code = ?1 AND pid = ?2").bind(code, pl.pid), db.prepare("DELETE FROM dd_players WHERE code = ?1 AND pid = ?2").bind(code, pl.pid)]);
        if (pl && st.sv && st.sv.alive.includes(pl.pid)) { st.sv.alive = st.sv.alive.filter(x => x !== pl.pid); st.sv.all = st.sv.all.filter(x => x !== pl.pid); await ddSave(db, st); }   // เอาออกจากด่านเอาตัวรอดด้วย
        return J({ ok: !!pl });
      } else return E("bad");
      if (await ddSave(db, st)) {
        // ddg:<เกมย่อย> = จำนวนรอบที่เล่น · ddpl:<เกมย่อย> = ผู้เล่นในห้องตอนเริ่มรอบ (คน×รอบ) · play:dd = เกมที่เริ่มเล่นจริง
        if (evT) { try { const c = await db.prepare("SELECT COUNT(*) AS n FROM dd_players WHERE code = ?1").bind(code).first(); await Promise.all([evCount(db, "ddg:" + evT), evAdd(db, "ddpl:" + evT, c ? c.n : 0), st.r === 0 ? evCount(db, "play:dd") : null]); } catch (e) { } }
        return J({ ok: true, r: st.r, over: st.over });
      }
    }
    return E("busy", 409);
  }
  return E("not_found", 404);
}
