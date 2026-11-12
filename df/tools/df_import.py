#!/usr/bin/env python3
"""Devil Fruit Lab · ตัวแปลงข้อมูล (adapter) + ตัวตรวจ (validator)

อ่าน BeepBloom_OnePiece_Devil_Fruit_Quiz_Database_*.xlsx แล้วสร้าง
  df_db.json    ฐานข้อมูลรูปแบบมาตรฐาน (normalized) ตามสเปก — ใช้ตรวจ/แก้ไข/นำเข้าครั้งถัดไป
  df_data.json  ข้อมูลกะทัดรัดสำหรับเอนจินเกม (มีเฉลย → ใช้ในเซิร์ฟเวอร์ และพรีวิวเท่านั้น)
  df_meta.json  ข้อมูลสำหรับหน้าเว็บจริง (ไม่มีคำถาม/เฉลย/ผู้ใช้ของแต่ละผล)
  df_report.json / df_report.md  รายงานการตรวจ

ถ้าตรวจไม่ผ่าน (ข้อผิดพลาดร้ายแรง) จะหยุดและไม่เขียนไฟล์ข้อมูล
ใช้:  python3 df_import.py <file.xlsx> <out_dir>
"""
import sys, os, re, json, hashlib, collections as C
import openpyxl

QTYPES = [  # key, ชื่อในไฟล์, ประเภทคำตอบที่พิมพ์ได้ (Hardcore)
    ("a2f", "Ability → Fruit", "f"), ("f2u", "Fruit → User", "u"), ("cls", "Classification", None),
    ("u2f", "User → Fruit", "f"), ("f2a", "Fruit → Ability", None), ("cont", "Continuity", None),
    ("comb", "Combined Clues", "f"), ("pair", "Correct Pair", None), ("prog", "Progressive Hints", "f"),
    ("exp", "Expert Detail", None)]
QT_BY_NAME = {n: (k, a) for k, n, a in QTYPES}
DIFFS = ["Easy", "Medium", "Hard", "Expert"]
TYPES = ["Paramecia", "Zoan", "Logia", "Undetermined"]
SUBTYPES = ["Paramecia", "Standard Zoan", "Mythical Zoan", "Ancient Zoan", "Awakened Zoan", "Zoan", "Unclassified Zoan", "Logia", "Undetermined"]
SPOILERS = {"Canon": 0, "Non-Canon": 0, "Wano": 1, "Final Saga": 2}
CANON = ["Canon", "Non-Canon"]
SUB_TH = {"Paramecia": "พารามีเซีย", "Standard Zoan": "โซออนสายปกติ", "Mythical Zoan": "โซออนสายมายา", "Ancient Zoan": "โซออนสายพันธุ์โบราณ",
          "Awakened Zoan": "โซออนที่ปลุกพลัง", "Zoan": "โซออน", "Unclassified Zoan": "โซออนที่ยังไม่จำแนกชัดเจน", "Logia": "โลเกีย", "Undetermined": "ยังไม่ระบุประเภท"}
MED_TH = {"Manga/Anime": "มังงะ/อนิเมะ", "Film": "ภาพยนตร์", "Anime filler": "ตอนเสริม (ฟิลเลอร์) ในอนิเมะ", "Video game": "วิดีโอเกม",
          "Crossover manga": "มังงะครอสโอเวอร์", "TV Special": "ตอนพิเศษทางทีวี", "Live Show": "การแสดงสด", "Live Attraction": "เครื่องเล่น/การแสดงสด",
          "Promotional": "สื่อโปรโมต", "Art project": "โปรเจกต์ศิลปะ", "Stage Play": "ละครเวที"}
# หมวดของ Fruit Journey (ลำดับปลดล็อก) — Artificial/SMILE ยังไม่มีคำถามในฐานข้อมูล
CATS = ["para", "zoan", "ancient", "mythic", "logia", "mystery", "film"]

def cat_of(f):
    if f["canon"] == "Non-Canon": return "film"
    s = f["subtype"]
    if s == "Paramecia": return "para"
    if s == "Logia": return "logia"
    if s == "Ancient Zoan": return "ancient"
    if s == "Mythical Zoan": return "mythic"
    if s == "Undetermined": return "mystery"
    return "zoan"

S = lambda v: ("" if v is None else str(v)).strip()
norm = lambda s: re.sub(r"[\s.\-'’\"`,()_—–:/]", "", S(s).lower())

def read_xlsx(path):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    def rows(name):
        it = wb[name].iter_rows(values_only=True); hdr = [S(h) for h in next(it)]
        return [dict(zip(hdr, r)) for r in it if any(c is not None and S(c) for c in r)]
    out = {"F": rows("Fruit_Master"), "Q": rows("Questions_TH_EN")}
    try: out["ART"] = rows("Artificial_Supplement")
    except KeyError: out["ART"] = []
    return out

def med_th(m):
    return " / ".join(MED_TH.get(p.strip(), p.strip()) for p in S(m).split("/") if p.strip()) if m not in MED_TH else MED_TH[m]

def main(src, outdir):
    raw = read_xlsx(src)
    err, warn = [], []
    E = lambda code, ref, msg: err.append({"code": code, "ref": ref, "msg": msg})
    W = lambda code, ref, msg: warn.append({"code": code, "ref": ref, "msg": msg})
    # ---------------- fruits ----------------
    fruits, fid_ix = [], {}
    for r in raw["F"]:
        fid = S(r.get("Fruit_ID"))
        if not re.fullmatch(r"DF-\d{3,4}", fid): E("fruit_id", fid, "Fruit_ID รูปแบบไม่ถูกต้อง"); continue
        if fid in fid_ix: E("fruit_dup", fid, "Fruit_ID ซ้ำ"); continue
        f = {"id": fid, "name": S(r.get("Fruit_Name")), "aliases": [a.strip() for a in S(r.get("Aliases")).split(";") if a.strip()],
             "user": S(r.get("Known_User")), "prev": S(r.get("Previous_User")), "type": S(r.get("Type")), "subtype": S(r.get("Subtype")),
             "canon": S(r.get("Canon_Status")), "medium": S(r.get("Source_Medium")), "ab": [S(r.get("Ability_TH")), S(r.get("Ability_EN"))],
             "spoiler": S(r.get("Spoiler_Level")), "ver": S(r.get("Verification_Status")), "src": S(r.get("Source_URL"))}
        for k in ("name", "user", "type", "subtype", "canon", "spoiler"):
            if not f[k]: E("fruit_field", fid, f"ไม่มีค่า {k}")
        if not f["ab"][0] or not f["ab"][1]: E("fruit_th_en", fid, "Ability TH/EN ไม่ครบ")
        if f["type"] not in TYPES: E("fruit_type", fid, f"Type ไม่ถูกต้อง: {f['type']}")
        if f["subtype"] not in SUBTYPES: E("fruit_subtype", fid, f"Subtype ไม่ถูกต้อง: {f['subtype']}")
        if f["canon"] not in CANON: E("fruit_canon", fid, f"Canon_Status ไม่ถูกต้อง: {f['canon']}")
        if f["spoiler"] not in SPOILERS: E("fruit_spoiler", fid, f"Spoiler_Level ไม่ถูกต้อง: {f['spoiler']}")
        f["cat"] = cat_of(f); f["sp"] = SPOILERS.get(f["spoiler"], 0)
        f["verified"] = f["ver"].startswith("Verified")
        fid_ix[fid] = len(fruits); fruits.append(f)
    names = [f["name"] for f in fruits]
    if len(set(map(norm, names))) != len(names): W("fruit_name_dup", "-", "มีชื่อผลไม้ซ้ำกัน (หลังตัดช่องว่าง/เครื่องหมาย)")
    users = sorted({f["user"] for f in fruits}, key=str.lower)
    uid_ix = {u: i for i, u in enumerate(users)}
    # สปอยล์ของชื่อผลไม้ที่โผล่ในตัวเลือก (เช่น ตัวหลอกเป็นผลไม้จากภาคล่าสุด)
    by_len = sorted(range(len(fruits)), key=lambda i: -len(fruits[i]["name"]))
    def fruits_in(text):
        t, hit = S(text), set()
        for i in by_len:
            n = fruits[i]["name"]
            if n in t: hit.add(i); t = t.replace(n, " ")
        return hit

    # ---------------- questions ----------------
    qs, qid_seen = [], set()
    stats = C.Counter()
    for r in raw["Q"]:
        qid = S(r.get("Question_ID")); bad = False
        if not re.fullmatch(r"DFQ-\d{4,5}", qid): E("q_id", qid, "Question_ID รูปแบบไม่ถูกต้อง"); continue
        if qid in qid_seen: E("q_dup", qid, "Question_ID ซ้ำ"); continue
        qid_seen.add(qid)
        fid = S(r.get("Fruit_ID"))
        if fid not in fid_ix: E("q_fruit", qid, f"อ้างถึงผลไม้ที่ไม่มี: {fid}"); continue
        f = fruits[fid_ix[fid]]
        qt = QT_BY_NAME.get(S(r.get("Question_Type")))
        if not qt: E("q_type", qid, f"Question_Type ไม่รู้จัก: {r.get('Question_Type')}"); continue
        d = S(r.get("Difficulty"))
        if d not in DIFFS: E("q_diff", qid, f"Difficulty ไม่ถูกต้อง: {d}"); continue
        sp = S(r.get("Spoiler_Level"))
        if sp not in SPOILERS: E("q_spoiler", qid, f"Spoiler_Level ไม่ถูกต้อง: {sp}"); continue
        if S(r.get("Type")) not in TYPES: E("q_ftype", qid, f"Type ไม่ถูกต้อง: {r.get('Type')}"); continue
        ch = [[S(r.get(f"Choice_{c}_TH")), S(r.get(f"Choice_{c}_EN"))] for c in "ABCD"]
        extra = [k for k in r if re.fullmatch(r"Choice_[E-Z]_(TH|EN)", k or "") and S(r.get(k))]
        if extra or any(not a or not b for a, b in ch): E("q_choices", qid, "ต้องมีตัวเลือกครบ 4 ข้อทั้งไทยและอังกฤษ"); continue
        cc = S(r.get("Correct_Choice")).upper()
        if cc not in ("A", "B", "C", "D"): E("q_answer", qid, f"Correct_Choice ไม่ถูกต้อง: {cc}"); continue
        ci = "ABCD".index(cc)
        if S(r.get("Correct_Answer_EN")) and S(r.get("Correct_Answer_EN")) != ch[ci][1]: E("q_answer_text", qid, "Correct_Answer_EN ไม่ตรงกับตัวเลือกที่เฉลย"); continue
        if len({norm(x[1]) for x in ch}) < 4: E("q_choice_dup", qid, "ตัวเลือกภาษาอังกฤษซ้ำกัน"); continue
        if len({norm(x[0]) for x in ch}) < 4: W("q_choice_dup_th", qid, "ตัวเลือกภาษาไทยซ้ำกัน")
        qtx = [S(r.get("Question_TH")), S(r.get("Question_EN"))]
        if not qtx[0] or not qtx[1]: E("q_th_en", qid, "คำถาม TH/EN ไม่ครบ"); continue
        src_h = [[S(r.get(f"Hint_{k}_TH")), S(r.get(f"Hint_{k}_EN"))] for k in (1, 2, 3)]
        if any(not a or not b for a, b in src_h): E("q_hint_th_en", qid, "คำใบ้ TH/EN ไม่ครบ"); continue
        if S(r.get("Fruit_Name")) != f["name"]: W("q_fruit_name", qid, "Fruit_Name ไม่ตรงกับ Fruit_Master")
        if qt[0] == "f2a":   # ตัวหลอกภาษาไทยเป็นคนละพลังกับภาษาอังกฤษ (เฉลยตรงกัน) — แจ้งเตือนอย่างเดียว
            stats["f2a_th_distractor_mismatch"] += 1
        q = {"id": qid, "fruit": fid_ix[fid], "qt": qt[0], "ans": qt[1], "d": DIFFS.index(d), "spoiler": sp, "sp": SPOILERS[sp],
             "q": qtx, "o": ch, "c": ci, "src_h": src_h, "tags": [t.strip() for t in S(r.get("Tags")).split(";") if t.strip()],
             "cat_th": [S(r.get("Main_Category_TH")), S(r.get("Subcategory_TH"))], "ver": S(r.get("Verification_Status"))}
        qs.append(q)
    if err:
        rep = {"ok": False, "errors": err, "warnings": warn}
        os.makedirs(outdir, exist_ok=True); json.dump(rep, open(os.path.join(outdir, "df_report.json"), "w"), ensure_ascii=False, indent=1)
        print("VALIDATION FAILED:", len(err), "errors"); [print(" ", e) for e in err[:30]]; sys.exit(1)

    # ---------------- คำใบ้: สร้างใหม่ตามบันไดความยาก + กันเฉลยหลุด ----------------
    def short_choice(q, i, L):
        t = q["o"][i][L]
        if q["qt"] == "exp": t = re.split(r" is used by | ใช้โดย ", t)[0]
        if q["qt"] == "pair": t = t.rsplit(" — ", 1)[0]
        return t if len(t) <= 70 else t[:67].rstrip() + "…"
    def fact(q, key, used_elim):
        f = fruits[q["fruit"]]; st = f["subtype"]; can = f["canon"] == "Canon"
        if key == "classcanon":
            return [f"ผลนี้จัดอยู่ในกลุ่ม{SUB_TH[st]} และเป็นเนื้อหา{'แคนนอน' if can else 'นอกแคนนอน'}", f"This fruit is a {st} and is {'canon' if can else 'non-canon'}."], [st]
        if key == "class": return [f"ประเภท: {SUB_TH[st]}", f"Class: {st}."], [st]
        if key == "user": return [f"ผู้ใช้ที่รู้จัก: {f['user']}", f"Known user: {f['user']}."], [f["user"]]
        if key == "ability": return [f"พลังเกี่ยวกับ: {f['ab'][0]}", f"Its power: {f['ab'][1]}."], [f["ab"][1]]
        if key == "medium": return [f"ปรากฏใน: {med_th(f['medium'])}", f"Appears in: {f['medium']}."], [f["medium"]]
        if key == "canonmed": return [f"เป็นเนื้อหา{'แคนนอน' if can else 'นอกแคนนอน'} · ปรากฏใน {med_th(f['medium'])}", f"{'Canon' if can else 'Non-canon'} · appears in {f['medium']}."], []
        if key == "name":
            n = f["name"]
            if n.startswith("Unnamed"): return ["ผลนี้ยังไม่มีชื่อเรียกอย่างเป็นทางการ", "This power has no official fruit name yet."], []
            m = re.search(r", Model: (.+)$", n)
            if m: return [f"ชื่อผลขึ้นต้นด้วย “{n[0]}” และมีชื่อโมเดลขึ้นต้นด้วย “{m.group(1)[0]}”", f"The fruit name starts with “{n[0]}” and its Model starts with “{m.group(1)[0]}”."], []
            return [f"ชื่อผลขึ้นต้นด้วย “{n[:2]}…”", f"The fruit name starts with “{n[:2]}…”."], []
        if key == "userclue":
            u = re.sub(r"\s*\(.*?\)", "", f["user"]).strip(); w = u.split()
            return [f"ชื่อผู้ใช้ขึ้นต้นด้วย “{u[0]}” และมี {len(w)} คำ", f"The user's name starts with “{u[0]}” and has {len(w)} word{'s' if len(w) > 1 else ''}."], []
        if key == "elim":
            wrong = [i for i in range(4) if i != q["c"]]
            h = int(hashlib.md5(q["id"].encode()).hexdigest(), 16); keep = wrong[h % 3]; a, b = [i for i in wrong if i != keep]   # เหลือตัวหลอก 1 ข้อ (สุ่มคงที่ต่อคำถาม)
            used_elim.update((a, b))
            return [f"ตัดตัวเลือกออก 2 ข้อ: “{short_choice(q, a, 0)}” และ “{short_choice(q, b, 0)}”", f"Two choices are out: “{short_choice(q, a, 1)}” and “{short_choice(q, b, 1)}”."], []
        raise KeyError(key)
    LADDER = {"a2f": ["classcanon", "name", "user"], "f2u": ["classcanon", "ability", "userclue"], "cls": ["user", "ability", "elim"],
              "u2f": ["classcanon", "ability", "name"], "f2a": ["user", "class", "elim"], "cont": ["class", "user", "medium"],
              "comb": ["canonmed", "name", "elim"], "pair": ["class", "ability", "name"], "prog": ["classcanon", "user", "ability"], "exp": ["classcanon", "name", "elim"]}
    FALLBACK = ["elim", "canonmed", "name", "class"]
    def singles_out(q, value):   # ค่านี้ชี้ไปที่ตัวเลือกที่ถูกเพียงข้อเดียว = เฉลยหลุด
        v = norm(value)
        if len(v) < 4: return False
        hit = [i for i in range(4) if v in norm(q["o"][i][1])]
        return hit == [q["c"]]
    def src_leak(q):   # คำใบ้เดิมในไฟล์ที่บอกคำตอบตรง ๆ หรือซ้ำกับโจทย์
        n = 0; ans = norm(q["o"][q["c"]][1])
        for th, en in q["src_h"]:
            e = norm(en)
            if (len(ans) >= 4 and ans in e) or (len(e) > 20 and e[:-1] in norm(q["q"][1])): n += 1
        return n
    excl = C.Counter()
    for q in qs:
        stats["src_hint_leak"] += src_leak(q)
        f = fruits[q["fruit"]]
        # โจทย์ที่เฉลยตัวเองได้ (เช่น ผลไม่มีชื่อที่ตั้งตามชื่อผู้ใช้) → ไม่ใช้ในเกม แต่เก็บไว้ในฐานข้อมูล
        ans = norm(q["o"][q["c"]][1]); qn = norm(q["q"][1])
        self_ref = (len(ans) >= 4 and ans in qn) or any(singles_out(q, v) for v in (f["user"], f["name"]) if norm(v) in qn)
        if q["qt"] in ("pair", "exp", "u2f", "f2u") and f["name"].startswith("Unnamed") and norm(re.sub(r"\s*\(.*?\)", "", f["user"])) in norm(f["name"]): self_ref = True
        if q["qt"] == "a2f" and norm(f["ab"][1]) == "" : self_ref = True
        q["excluded"] = "self_reference" if self_ref else None
        if self_ref: excl["self_reference"] += 1
        keys, hints, used = [], [], set()
        for k in LADDER[q["qt"]]:
            txt, vals = fact(q, k, used)
            leaks = lambda t, vs: any(singles_out(q, v) for v in vs) or (len(ans) >= 4 and ans in norm(t[1]) and q["qt"] not in ("cls", "cont")) or (k == "user" and norm(f["user"]) in norm(q["o"][q["c"]][1]))
            if leaks(txt, vals):
                stats["hint_leak_fixed"] += 1
                for fb in FALLBACK:
                    if fb not in keys and fb not in LADDER[q["qt"]]:
                        t2, v2 = fact(q, fb, set())
                        if not leaks(t2, v2): k = fb; txt, vals = fact(q, fb, used); break
            keys.append(k); hints.append(txt)
        q["hk"] = keys; q["h"] = hints
        # ตรวจซ้ำ: คำใบ้ห้ามมีข้อความคำตอบ
        for th, en in hints:
            if len(ans) >= 4 and ans in norm(en) and q["qt"] not in ("cls", "cont"): E("hint_leak", q["id"], "คำใบ้ยังมีคำตอบ: " + en)
        # สปอยล์จริง = สูงสุดของผลไม้ทุกผลที่โผล่ในโจทย์/ตัวเลือก
        seen = fruits_in(q["q"][1]) | set().union(*[fruits_in(o[1]) for o in q["o"]])
        q["sp_eff"] = max([q["sp"]] + [fruits[i]["sp"] for i in seen if fruits[i]["canon"] == "Canon"])
        if q["sp_eff"] > q["sp"]: stats["spoiler_raised_by_choices"] += 1
        if not f["verified"]: stats["unverified_fruit_q"] += 1
    if err:
        print("VALIDATION FAILED after hint rebuild:", err[:10]); sys.exit(1)

    # ---------------- ชื่อที่พิมพ์ได้ (Hardcore) ----------------
    def fruit_aliases(f):
        n = f["name"]; out = {n}
        out |= set(f["aliases"])
        out.add(re.sub(r"\s*\(.*?\)", "", n))
        m = re.match(r"(.+?) no Mi, Model: (.+)$", n)
        if m: out |= {f"{m.group(1)} {m.group(2)}", f"{m.group(1)} no Mi {m.group(2)}", m.group(2)}
        m2 = re.match(r"(.+?) no Mi$", n)
        if m2: out.add(m2.group(1))
        return out
    def user_aliases(u):
        base = re.sub(r"\s*\(.*?\)", "", u).strip(); out = {u, base}
        w = [x for x in re.split(r"\s+", base) if len(x) >= 4 and not x.endswith(".")]
        if len(w) >= 2: out |= {w[-1], w[0]}
        return out
    amap, amb = {}, set()
    def add(kind, i, s, prio):   # prio 0 = ชื่อเต็ม (ชนะชื่อย่อเสมอ) · 1 = ชื่อย่อ/ชื่อเรียก
        k = norm(s)
        if len(k) < 3: return
        key = (kind, k)
        if key in amap:
            j, pj = amap[key]
            if j == i: amap[key] = (i, min(prio, pj)); return
            if prio < pj: amap[key] = (i, prio); amb.discard(key); return
            if prio > pj: return
            amb.add(key); return
        amap[key] = (i, prio)
    for i, f in enumerate(fruits):
        add("f", i, f["name"], 0)
        for a in fruit_aliases(f): add("f", i, a, 1)
    for i, u in enumerate(users):
        add("u", i, u, 0)
        for a in user_aliases(u): add("u", i, a, 1)
    for k in amb: amap.pop(k, None)
    amap = {k: v[0] for k, v in amap.items()}
    alias_f = C.defaultdict(list); alias_u = C.defaultdict(list)
    for (kind, k), i in amap.items(): (alias_f if kind == "f" else alias_u)[i].append(k)

    # ---------------- เขียนไฟล์ ----------------
    used_q = [q for q in qs if not q["excluded"]]
    ver = hashlib.sha1(json.dumps([[q["id"], q["o"], q["c"], q["h"]] for q in qs], ensure_ascii=False).encode()).hexdigest()[:10]
    QK = [k for k, _, _ in QTYPES]
    db = {"ver": ver, "source": os.path.basename(src), "fruits": [{"id": f["id"], "fruitName": {"th": f["name"], "en": f["name"]}, "aliases": f["aliases"],
           "user": {"th": f["user"], "en": f["user"]}, "type": f["type"], "subtype": f["subtype"], "canonStatus": f["canon"], "sourceMedium": f["medium"],
           "ability": {"th": f["ab"][0], "en": f["ab"][1]}, "spoilerLevel": f["spoiler"], "category": f["cat"], "verification": f["ver"], "sourceUrl": f["src"]} for f in fruits],
          "questions": [{"id": q["id"], "fruitId": fruits[q["fruit"]]["id"], "fruitName": {"th": fruits[q["fruit"]]["name"], "en": fruits[q["fruit"]]["name"]},
           "user": {"th": fruits[q["fruit"]]["user"], "en": fruits[q["fruit"]]["user"]}, "type": fruits[q["fruit"]]["type"], "subtype": fruits[q["fruit"]]["subtype"],
           "canonStatus": fruits[q["fruit"]]["canon"], "questionType": q["qt"], "question": {"th": q["q"][0], "en": q["q"][1]},
           "choices": [{"th": a, "en": b} for a, b in q["o"]], "correctChoice": "ABCD"[q["c"]], "hints": [{"th": a, "en": b} for a, b in q["h"]],
           "hintSource": [{"th": a, "en": b} for a, b in q["src_h"]], "difficulty": DIFFS[q["d"]], "spoilerLevel": q["spoiler"], "spoilerEffective": q["sp_eff"],
           "category": fruits[q["fruit"]]["cat"], "tags": q["tags"], "verification": q["ver"], "excluded": q["excluded"]} for q in qs],
          "artificial": [{"id": S(a.get("Supplement_ID")), "name": S(a.get("Item")), "category": S(a.get("Category")), "user": S(a.get("User_or_System")),
                          "desc": {"th": S(a.get("Description_TH")), "en": S(a.get("Description_EN"))}} for a in raw["ART"]]}
    eng = {"ver": ver, "qt": QK, "cats": CATS, "users": users,
           "fruits": [{"id": f["id"], "n": f["name"], "t": TYPES.index(f["type"]), "st": f["subtype"], "cat": CATS.index(f["cat"]), "c": 1 if f["canon"] == "Canon" else 0,
                       "sp": f["sp"], "v": 1 if f["verified"] else 0, "u": uid_ix[f["user"]], "ab": f["ab"], "med": [med_th(f["medium"]), f["medium"]], "al": sorted(alias_f[i])} for i, f in enumerate(fruits)],
           "ual": [sorted(alias_u[i]) for i in range(len(users))],
           "q": [{"id": q["id"], "f": q["fruit"], "t": QK.index(q["qt"]), "d": q["d"], "s": q["sp_eff"], "n": 0 if fruits[q["fruit"]]["canon"] == "Canon" else 1,
                  "v": 1 if fruits[q["fruit"]]["verified"] else 0, "q": q["q"], "o": q["o"], "c": q["c"], "h": q["h"],
                  "a": q["ans"] or "", "x": (q["fruit"] if q["ans"] == "f" else uid_ix[fruits[q["fruit"]]["user"]] if q["ans"] == "u" else -1)} for q in used_q]}
    meta = {"ver": ver, "qt": QK, "cats": CATS, "nQ": len(used_q), "nF": len(fruits),
            "fruits": [{"id": f["id"], "n": f["name"], "t": TYPES.index(f["type"]), "st": f["subtype"], "cat": CATS.index(f["cat"]), "c": 1 if f["canon"] == "Canon" else 0, "sp": f["sp"]} for f in fruits],
            "names": sorted({f["name"] for f in fruits} | set(users), key=str.lower),   # รายชื่อสำหรับช่องพิมพ์ (ไม่บอกว่าผลไหนของใคร)
            "qmeta": [[q["fruit"], QK.index(q["qt"]), q["d"], q["sp_eff"], 0 if fruits[q["fruit"]]["canon"] == "Canon" else 1, 1 if q["ans"] else 0, 1 if fruits[q["fruit"]]["verified"] else 0] for q in used_q],
            "art": db["artificial"]}
    catN = C.Counter(fruits[q["fruit"]]["cat"] for q in used_q)
    rep = {"ok": True, "ver": ver, "source": os.path.basename(src), "fruits": len(fruits), "questions": len(qs), "playable": len(used_q), "users": len(users),
           "excluded": dict(excl), "by_category_questions": dict(catN), "by_category_fruits": dict(C.Counter(f["cat"] for f in fruits)),
           "by_type": dict(C.Counter(q["qt"] for q in used_q)), "by_difficulty": dict(C.Counter(DIFFS[q["d"]] for q in used_q)),
           "by_spoiler_effective": dict(C.Counter(q["sp_eff"] for q in used_q)), "stats": dict(stats), "artificial_supplement": len(raw["ART"]),
           "checks": ["unique question IDs", "unique fruit IDs", "exactly 4 choices TH+EN", "answer exists and matches Correct_Answer_EN", "no duplicate choices",
                      "TH/EN complete (question, choices, hints, ability)", "valid difficulty", "valid type/subtype", "valid canon status", "valid spoiler level",
                      "fruit reference exists", "hints never contain the answer", "self-answering questions excluded"],
           "errors": err, "warnings": warn[:200], "warnings_total": len(warn)}
    os.makedirs(outdir, exist_ok=True)
    dump = lambda o, n, ind=None: json.dump(o, open(os.path.join(outdir, n), "w", encoding="utf8"), ensure_ascii=False, indent=ind, separators=None if ind else (",", ":"))
    dump(db, "df_db.json", 1); dump(eng, "df_data.json"); dump(meta, "df_meta.json"); dump(rep, "df_report.json", 1)
    md = [f"# Devil Fruit Lab · Import report ({ver})", "", f"- Source: `{rep['source']}`", f"- Fruits: **{rep['fruits']}** · Questions: **{rep['questions']}** · Playable: **{rep['playable']}** · Users: {rep['users']}",
          f"- Excluded (kept in DB, not served): {rep['excluded'] or 0}", f"- Hints rebuilt from fruit facts; leaking source hints found: {stats['src_hint_leak']} · leaks auto-fixed during rebuild: {stats['hint_leak_fixed']}",
          f"- Spoiler level raised because a choice names a later-arc fruit: {stats['spoiler_raised_by_choices']}",
          f"- Fruit→Ability rows whose Thai distractors differ from English distractors (answer identical): {stats['f2a_th_distractor_mismatch']}",
          f"- Questions on fruits flagged for review (not used in Daily): {stats['unverified_fruit_q']}", f"- Artificial supplement rows (no questions yet): {rep['artificial_supplement']}", "",
          "## Checks passed", *[f"- ✅ {c}" for c in rep["checks"]], "", "## Playable questions by category", *[f"- {k}: {v}" for k, v in sorted(catN.items())],
          "", f"## Warnings ({len(warn)})", *[f"- {w['ref']}: {w['msg']}" for w in warn[:50]]]
    open(os.path.join(outdir, "df_report.md"), "w", encoding="utf8").write("\n".join(md) + "\n")
    print(json.dumps({k: rep[k] for k in ("ver", "fruits", "questions", "playable", "excluded", "stats", "by_category_questions", "warnings_total")}, ensure_ascii=False))

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
