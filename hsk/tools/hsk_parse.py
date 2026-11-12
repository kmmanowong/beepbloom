# แยกคำศัพท์จาก PDF (pdftotext -layout) → hsk/data/hsk_raw.json
# แถวที่คำแปลอังกฤษยาวจะถูกตัดเป็นหลายบรรทัด "รอบ" บรรทัดหลัก (บน/ล่าง) → แบ่งด้วยบรรทัดว่าง หรือความสมมาตรบน-ล่าง
import re, json, os, unicodedata
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
LV = {"L1": 1, "L2": 2, "L3": 3, "L4": 4, "L5": 5, "L6": 6, "L7-9": 7}
HAN = re.compile(r"[㐀-鿿豈-﫿]")
ROW = re.compile(r"^\s*(\d+)\s+(.+?)\s{2,}(.+?)(?:\s{2,}(.+))?$")
out = []
for f, lv in LV.items():
    s = unicodedata.normalize("NFKC", open(os.path.join(D, "pdf", f + ".txt"), encoding="utf8").read())
    items = []   # ("row", match) | ("txt", str) | ("blank",)
    for l in s.split("\n"):
        if not l.strip(): items.append(("blank",)); continue
        if re.match(r"^\s*No\s+Chinese", l) or re.match(r"^\s*\d+\s*$", l) or "HSK" in l or "\f" in l and not l.strip("\f").strip():
            items.append(("blank",)); continue
        l = l.replace("\f", "")
        m = ROW.match(l)
        if m and HAN.search(m.group(2)): items.append(("row", m))
        else: items.append(("txt", l.strip()))
    rows = []; pend = []   # บรรทัดก่อนแถวแรก/ถัดไป
    idx = [i for i, it in enumerate(items) if it[0] == "row"]
    for k, i in enumerate(idx):
        m = items[i][1]
        prev_end = idx[k - 1] if k else -1
        gap = items[prev_end + 1:i]
        rows.append({"lv": lv, "no": int(m.group(1)), "zh": m.group(2).strip(), "py": m.group(3).strip(), "inl": (m.group(4) or "").strip(), "pre": [], "post": [], "_gap": gap})
    for k, r in enumerate(rows):
        gap = r.pop("_gap")
        if k == 0: r["pre"] = [g[1] for g in gap if g[0] == "txt"]; continue
        A = rows[k - 1]
        segs = []; cur = []
        for g in gap:
            if g[0] == "blank":
                if cur: segs.append(cur); cur = []
            else: cur.append(g[1])
        if cur: segs.append(cur)
        if len(segs) >= 2:
            A["post"] += segs[0]; r["pre"] += sum(segs[1:], [])
        elif len(segs) == 1:
            seg = segs[0]
            # ไม่มีบรรทัดว่างคั่น: ให้แถว A ได้บรรทัดล่างเท่าจำนวนบรรทัดบน (กึ่งกลาง) ที่เหลือเป็นของ B
            # ถ้ามีบรรทัดว่างก่อน seg (gap[0] ว่าง) แปลว่า seg อยู่ติด B
            first_blank = gap and gap[0][0] == "blank"; last_blank = gap and gap[-1][0] == "blank"
            if first_blank and not last_blank: r["pre"] += seg
            elif last_blank and not first_blank: A["post"] += seg
            else:
                na = min(len(seg), len(A["pre"]) if not A["inl"] or A["pre"] else 0)
                A["post"] += seg[:na]; r["pre"] += seg[na:]
    # หางสุดท้าย
    if rows:
        tail = []
        for it in items[idx[-1] + 1:]:
            if it[0] == "txt": tail.append(it[1])
        rows[-1]["post"] += tail
    for r in rows:   # แถวที่ PDF จัดวางผิดรูปแบบ (แก้ด้วยมือ)
        if lv == 1 and r["no"] == 444: r["py"], r["inl"] = "yǒu shí hòu | yǒu shí", "sometimes"
    if lv == 1 and not any(r["no"] == 241 for r in rows):
        rows.append({"lv": 1, "no": 241, "zh": "们(朋友们)", "py": "men (péngyǒu men)", "inl": "plural marker for pronouns and a few animate nouns (friends)", "pre": [], "post": []}); rows.sort(key=lambda r: r["no"])
    for r in rows:
        r["en"] = re.sub(r"\s+", " ", " ".join(r["pre"] + ([r["inl"]] if r["inl"] else []) + r["post"])).strip()
        del r["pre"], r["post"], r["inl"]
    nos = [r["no"] for r in rows]
    miss = sorted(set(range(1, max(nos) + 1)) - set(nos)); dup = len(nos) - len(set(nos))
    print(f, len(rows), "max", max(nos), "missing", miss[:10], "dup", dup, "noen", sum(1 for r in rows if not r["en"]))
    out += rows
json.dump(out, open(os.path.join(D, "hsk_raw.json"), "w", encoding="utf8"), ensure_ascii=False, indent=0)
print(len(out))
