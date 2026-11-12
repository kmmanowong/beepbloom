# NINJA QUIZ · สร้างคลังคำถามจากไฟล์ Excel 3 ชุด (TH/EN) → nj/data/nj_data.json + nj_meta.json
# ตรวจคุณภาพอัตโนมัติ (คำตอบหลุดในโจทย์/คำใบ้, ตัวเลือกกำกวม, ตัวเลือกขยะ) + รวมผลรีวิวข้อเท็จจริง (data/review*.json)
import openpyxl, json, re, os, hashlib, collections, sys
HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, "..", "data")
norm = lambda s: re.sub(r"\s+", " ", str(s if s is not None else "")).strip()
TH = re.compile(r"[฀-๿]")

def load(n):
    ws = openpyxl.load_workbook(os.path.join(D, f"set{n}.xlsx"), read_only=True)["Questions_TH_EN"]
    it = ws.iter_rows(values_only=True); h = next(it)
    return [dict(zip(h, r)) for r in it if r[0]]

# ---- ด่านเนื้อเรื่อง (ชุดที่ 1: 25 อาร์กตามลำดับเรื่อง) ----
ARCS = []      # [th, en, checkpoint]
# จุดสปอยล์ที่ผู้เล่นเลือก ("ดูถึงไหนแล้ว") 1..6
ARC_CP = [1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6]
LABEL_CP = {"Academy": 1, "Early Part I": 1, "Early Naruto": 1,
            "Chunin Exams / Mid Part I": 2, "Chunin Exams / Konoha Crush": 2, "Land of Waves / Chunin": 2, "Late Part I": 2, "Konoha Crush / Sasuke Recovery": 2,
            "Early Shippuden": 3, "Akatsuki / Pain Era": 4,
            "Pain / Five Kage": 5, "Five Kage / Early War": 5, "Five Kage / War Era": 5,
            "Fourth Shinobi World War": 6, "Late War / Final": 6, "Late War / Finale": 6, "Late War / The Last": 6, "Post-war / The Last": 6}
# หมวดฝึก
CATS = ["story", "chars", "clans", "jutsu", "beasts", "world", "filler", "movie"]
KC = {"Supporting Character": "chars", "Supporting Shinobi": "chars", "Relationship": "chars",
      "Clan": "clans", "Clans and Bloodlines": "clans", "Jutsu": "jutsu", "Techniques and Tactics": "jutsu",
      "Tailed Beasts and Summons": "beasts", "World and Organizations": "world", "War and Strategy": "world", "Artifacts and Operations": "world", "Timeline": "world",
      "Anime Original": "filler", "Anime Original / Filler": "filler", "Movie": "movie", "Movies": "movie"}
# ชนิดคำถาม → รหัสสั้น (ใช้แสดงป้ายในเกม)
TY = {"WHO": "who", "WHERE": "where", "KEY": "key", "CAUSE": "cause", "OUTCOME": "outcome", "ARC": "arc", "SCENE": "scene", "CLUE": "clue",
      "IDENTIFY": "identify", "AFFILIATION": "where", "RELATED": "bond", "SIGNATURE": "key", "FACT_A": "fact", "FACT_B": "fact", "EXPERT": "fact",
      "DETAIL_CHECK": "fact", "PAIR_MATCH": "identify", "ODD_ONE_OUT": "odd", "CLUE_HUNT": "clue"}
# จากการรีวิวข้อเท็จจริง: ข้อมูลที่คลาดเคลื่อน/ชวนเข้าใจผิดเพิ่มเติม และการติดป้ายสื่อที่ผิด
EXTRA_BAD = {"NKF-023", "NKF-170"}          # อิโนอิจิไม่ได้นำหน่วยตรวจจับ · ไกไม่ได้เสียชีวิตจากประตูที่ 8
FIX_MD = {"NKF-120": 2}                      # เท็นเซย์กัน มาจากภาพยนตร์ The Last
LONG = {"cause", "outcome", "scene", "fact", "odd"}     # ตัวเลือกยาว → ให้เวลามากขึ้น

def clean_q(r, en, th):
    t = r["Question_Type"]
    en = en.replace(" in this database", "").replace(" as used in this set", "")
    th = th.replace(" ในฐานข้อมูลนี้", "").replace("ตามการจัดหมวดในชุดนี้", "")
    if t == "FACT_B": en = en.replace("Which second-detail statement", "Which statement")
    if t == "EXPERT": en = en.replace("Which expert-level detail", "Which detail"); th = th.replace("รายละเอียดระดับยากข้อใด", "รายละเอียดข้อใด")
    if t == "CLUE_HUNT":
        en = re.sub(r"^Clue Hunt:\s*", "", en); th = re.sub(r"^โหมดเปิดคำใบ้:\s*", "", th)
        en = en[:1].upper() + en[1:]
    if t == "ODD_ONE_OUT":   # ตัด "ข้อมูลอ้างอิง" ท้ายโจทย์ (เป็นคำอธิบายของคู่ที่ถูก ทำให้งง)
        en = f"Which name–description pair is mismatched? ({norm(r.get('Knowledge_Category_EN'))})"
        th = f"คู่ชื่อกับรายละเอียดข้อใดจับคู่ผิด? (หมวด{norm(r.get('Knowledge_Category_TH'))})"
    if t == "IDENTIFY" and str(r.get("Set")) == "3":
        th = th.replace("จงระบุข้อมูลจากนารูโตะที่ตรงกับรายละเอียดต่อไปนี้:", "ข้อใดตรงกับรายละเอียดนี้:")
        en = en.replace("Identify the Naruto entry described by this fact:", "Which entry matches this detail?")
    th = re.sub(r"\s{2,}", " ", th).replace(" ?", "?").strip(); en = re.sub(r"\s{2,}", " ", en).strip()
    return en, th

def main():
    rev = {}
    for n in (1, 2, 3):
        p = os.path.join(D, f"review{n}.json")
        if os.path.exists(p): rev[n] = json.load(open(p, encoding="utf8"))
    drop_ids, bad_groups, bad_text, rename = {}, set(), set(), {}
    for n, R in rev.items():
        for x in R.get("drop", []): drop_ids[x["id"]] = "review: " + x.get("why", "")
        for k in ("bad_events", "bad_topics", "bad_facts"):
            for x in R.get(k, []):
                if x.get("field") and k == "bad_topics": continue      # ข้อผิดเฉพาะบางฟิลด์: ตัดเฉพาะข้อที่ระบุใน drop
                bad_groups.add(x["g"])
        for x in R.get("rename", []): rename[x["g"]] = x
    bad_groups |= EXTRA_BAD
    # ข้อความของข้อเท็จจริงที่ผิด (ชุด 3) → ห้ามใช้เป็นตัวเลือก
    m3 = openpyxl.load_workbook(os.path.join(D, "set3.xlsx"), read_only=True)["Facts_Master"]; it = m3.iter_rows(values_only=True); h = next(it)
    REN = []   # (เก่า, ใหม่) ชื่อหัวข้อที่แก้จากการรีวิว — แทนทุกที่ในชุด 3 (ตัวเลือกของข้ออื่นด้วย)
    for r in it:
        d = dict(zip(h, r))
        if d.get("Fact_ID") in bad_groups: bad_text.add(norm(d["Fact_EN"]).lower())
        if d.get("Fact_ID") in rename:
            x = rename[d["Fact_ID"]]
            if x.get("en"): REN.append(("en", norm(d["Topic_Title_EN"]), x["en"]))
            if x.get("th"): REN.append(("th", norm(d["Topic_Title_TH"]), x["th"]))
    def ren(s, lg):
        for l, a, b in REN:
            if l != lg or not a or a == b: continue
            s = re.sub(r"(?<![\w])" + re.escape(a) + r"(?![\w])", b, s) if lg == "en" else s.replace(a, b)
        return s
    renamed = {x.get("en") for x in rename.values()} | {x.get("th") for x in rename.values()}

    out, groups, report = [], {}, collections.Counter()
    arc_idx = {}
    for n in (1, 2, 3):
        for r in load(n):
            qid = r["Question_ID"]; t = r["Question_Type"]; g = r.get("Event_ID") or r.get("Topic_ID") or r.get("Fact_ID")
            why = None
            if t in ("TIMELINE", "PAIR"): why = "type"
            elif qid in drop_ids: why = "review"
            elif g in bad_groups: why = "bad_group"
            cc = r["Correct_Choice"]; ci = "ABCD".index(cc)
            ch = [[norm(r[f"Choice_{L}_TH"]), norm(r[f"Choice_{L}_EN"])] for L in "ABCD"]
            if t == "PAIR_MATCH" and all(" — " in c[1] for c in ch) and all(" — " in c[0] for c in ch):
                ch = [[c[0].split(" — ")[0].strip(), c[1].split(" — ")[0].strip()] for c in ch]
            qen, qth = clean_q(r, norm(r["Question_EN"]), norm(r["Question_TH"]))
            if n == 3 and REN:
                qen, qth = ren(qen, "en"), ren(qth, "th"); ch = [[ren(c[0], "th"), ren(c[1], "en")] for c in ch]
            a_en, a_th = ch[ci][1].lower(), ch[ci][0].lower()
            if not why:
                if any("none of the above" in c[1].lower() for c in ch): why = "junk_choice"
                elif len({c[1].lower() for c in ch}) < 4 or len({c[0] for c in ch}) < 4: why = "dup_choice"
                elif len(a_en) >= 4 and a_en in qen.lower() and t != "ODD_ONE_OUT": why = "leak_q"
                elif len(a_th) >= 4 and a_th in qth.lower() and t != "ODD_ONE_OUT": why = "leak_q"
                elif any(len(a_en) >= 4 and len(c[1]) >= 4 and k != ci and (a_en in c[1].lower() or c[1].lower() in a_en) for k, c in enumerate(ch)): why = "ambiguous"
                elif bad_text and any(any(bt and bt in c[1].lower() for bt in bad_text) for c in ch): why = "bad_fact_choice"
                elif not TH.search(qth): why = "no_thai"
            if why: report[why] += 1; continue
            hints = []
            for k in (1, 2, 3):
                hth, hen = norm(r[f"Hint_{k}_TH"]), norm(r[f"Hint_{k}_EN"])
                if not hth or not hen: continue
                if n == 3 and REN: hen, hth = ren(hen, "en"), ren(hth, "th")
                if (len(a_en) >= 4 and a_en in hen.lower()) or (len(a_th) >= 4 and a_th in hth.lower()): report["hint_removed"] += 1; continue
                if (ch[ci][1] in renamed or ch[ci][0] in renamed) and re.search(r"begins with|starts with|เริ่มด้วย|ขึ้นต้นด้วย", hen + hth): continue   # ชื่อเปลี่ยนแล้ว อักษรตัวแรกในคำใบ้อาจผิด
                hints.append([hth, hen])
            canon = str(r.get("Canon_Status") or ""); filler = str(r.get("Anime_Filler_Flag")) == "Yes"; movie = str(r.get("Movie_Flag")) == "Yes" or "Movie" in canon or "Film" in canon
            md = 1 if filler else 2 if movie else 0
            if g in FIX_MD: md = FIX_MD[g]
            lab = norm(r.get("Spoiler_Label_EN"))
            if n == 1:
                a = norm(r["Arc_EN"])
                if a not in arc_idx: arc_idx[a] = len(ARCS); ARCS.append([norm(r["Arc_TH"]), a, ARC_CP[len(ARCS)]])
                arc = arc_idx[a]; cp = ARCS[arc][2]; cat = "story"
            else:
                arc = -1; cp = LABEL_CP.get(lab)
                if cp is None: report["no_cp:" + lab] += 1; cp = 6
                cat = "filler" if md == 1 else "movie" if md == 2 else KC.get(norm(r.get("Knowledge_Category_EN")), "world")
            ty = TY[t]
            gk = f"{n}:{g}"
            if gk not in groups: groups[gk] = len(groups)
            num = int(re.sub(r"\D", "", qid))
            out.append([num, n, groups[gk], ty, int(r["Difficulty_Level"]), cp, md, arc, CATS.index(cat), [qth, qen], ch, ci, hints,
                        [ren(norm(r["Explanation_TH"]), "th") if n == 3 else norm(r["Explanation_TH"]), ren(norm(r["Explanation_EN"]), "en") if n == 3 else norm(r["Explanation_EN"])]])
    out.sort(key=lambda x: x[0])
    data = {"arcs": ARCS, "cats": CATS, "q": out}
    ver = hashlib.sha1(json.dumps(data, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:8]
    data = {"ver": ver, **data}
    json.dump(data, open(os.path.join(D, "nj_data.json"), "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    cnt = collections.Counter(q[8] for q in out); arcn = collections.Counter(q[7] for q in out if q[7] >= 0)
    meta = {"ver": ver, "n": len(out), "cats": {CATS[k]: v for k, v in sorted(cnt.items())}, "arcs": [[a[0], a[1], a[2], arcn[i]] for i, a in enumerate(ARCS)],
            "cp": {str(c): sum(1 for q in out if q[5] <= c and q[6] == 0) for c in range(1, 7)}, "md": dict(collections.Counter(q[6] for q in out))}
    # ตารางนับ cnt[หมวด][จุดสปอยล์-1][ระดับ-1][สื่อ] (หน้าเกมใช้บอกจำนวนคำถามก่อนเริ่ม) + รายการ id เรียงตามลำดับในคลัง (ใช้ทำบิตประวัติ)
    cn = [[[[0, 0, 0] for _ in range(4)] for _ in range(6)] for _ in CATS]
    for q in out: cn[q[8]][q[5] - 1][q[4] - 1][q[6]] += 1
    meta["cnt"] = cn; meta["ids"] = [q[0] for q in out]; meta["catn"] = CATS
    json.dump(meta, open(os.path.join(D, "nj_meta.json"), "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    print("kept", len(out), "dropped", dict(report), "ver", ver)
    print("cats", meta["cats"], "md", meta["md"], "cp", meta["cp"])
    print("arcs", [a[3] for a in meta["arcs"]])
    print("size", os.path.getsize(os.path.join(D, "nj_data.json")))

if __name__ == "__main__":
    main()
