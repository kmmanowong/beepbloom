#!/usr/bin/env python3
"""รวมคำแปลไทย (data/th/*.tsv) เข้ากับ words_clean.json -> data/words.json + data/n{1..5}.json
- ใช้คอลัมน์ fix: "-" = ตัดทิ้ง, "word|reading" = แก้คันจิ/คำอ่านที่ผิดจากต้นฉบับ
- ตรวจว่าทุก id มีคำแปลไทย; ตัดคำซ้ำ (เก็บระดับที่ง่ายกว่า)
"""
import json, re, glob, sys, os
from collections import Counter
D = os.path.join(os.path.dirname(__file__), "..", "data")
HASKANJI = re.compile(r"[㐀-鿿々]")
KANA = re.compile(r"^[぀-ヿー・ー]+$")

words = json.load(open(os.path.join(D, "words_clean.json"), encoding="utf-8"))
th = {}
for f in sorted(glob.glob(os.path.join(D, "th", "b*.tsv"))):
    for ln, line in enumerate(open(f, encoding="utf-8"), 1):
        line = line.rstrip("\n")
        if not line.strip():
            continue
        p = line.split("\t")
        if len(p) < 3:
            sys.exit(f"bad line {f}:{ln}: {line!r}")
        i = int(p[0])
        if i in th:
            sys.exit(f"dup id {i} in {f}")
        th[i] = (p[1].strip(), p[2].strip(), p[3].strip() if len(p) > 3 else "")

missing = [w["id"] for w in words if w["id"] not in th]
if missing:
    sys.exit(f"missing thai for {len(missing)} ids, e.g. {missing[:10]}")

# เนื้อหาไม่เหมาะกับผู้เล่นทุกวัย: ตัดคำ/ประโยคตัวอย่างออก
NO_WORD = {4761}
NO_EX = {3739, 2555, 6661}
out, seen, dropped, fixed, dups = [], {}, 0, 0, 0
for w in words:
    t, en, fx = th[w["id"]]
    if w["id"] in NO_WORD:
        fx = "-"
    if w["id"] in NO_EX:
        w = dict(w, ex=None)
    if fx == "-":
        dropped += 1
        continue
    if not t or not en:
        sys.exit(f"empty translation id {w['id']}")
    word, rd, disp, uk = w["w"], w["r"], w["disp"], w["uk"]
    ex = w.get("ex") or []
    if fx:
        word, rd = fx.split("|")
        uk = False
        disp = word
        fixed += 1
    kanji = bool(HASKANJI.search(disp))
    # ประโยคตัวอย่างใช้ได้เฉพาะเมื่อมีคำนั้นอยู่ในประโยคจริง (ใช้ทำโจทย์เติมคำ)
    exw = ""
    if ex and ex[0]:
        for cand in (disp, word, rd):
            if cand and cand in ex[0]:
                exw = cand
                break
    key = (disp, rd)
    if key in seen or (disp in seen and not kanji):
        dups += 1
        continue
    seen[key] = 1
    seen[disp] = 1
    out.append({
        "id": w["id"], "lv": w["lv"], "w": disp, "r": rd, "k": 1 if kanji else 0,
        "g": w["g"], "th": t, "en": en, "c": 1 if w.get("common") else 0,
        "ex": [ex[0], ex[1], exw] if exw else None,
    })

lv = Counter(x["lv"] for x in out)
print(f"in {len(words)} -> out {len(out)} | dropped {dropped} fixed {fixed} dups {dups}")
print("levels", dict(sorted(lv.items())), "groups", dict(Counter(x["g"] for x in out)))
print("with example", sum(1 for x in out if x["ex"]), "kanji", sum(x["k"] for x in out))
bad = [x for x in out if re.search(r"[A-Za-z]", x["th"]) and not re.search(r"(DNA|TV|UN|BTU)", x["th"])]
if bad:
    print("WARN latin in thai:", [(x["id"], x["th"]) for x in bad[:10]])
json.dump(out, open(os.path.join(D, "words.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
for L in range(1, 6):
    json.dump([x for x in out if x["lv"] == L], open(os.path.join(D, f"n{L}.json"), "w", encoding="utf-8"),
              ensure_ascii=False, separators=(",", ":"))

# ---- ข้อมูลเกม (ใช้ทั้งเวิร์กเกอร์และหน้าเกม) ----
import hashlib
G = {"n": 0, "v": 1, "adj": 2, "adv": 3, "x": 4}
rows = [[x["id"], x["lv"], x["w"], x["r"], x["k"], G[x["g"]], x["th"], x["en"], x["ex"] or 0, x["c"]] for x in out]
blob = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
ver = hashlib.sha1(blob.encode()).hexdigest()[:8]
open(os.path.join(D, "jp_data.json"), "w", encoding="utf-8").write('{"ver":"%s","w":%s}' % (ver, blob))
# metadata สำหรับหน้าเว็บจริง: จำนวนคำต่อระดับ (คลังคำโหลดแยกไฟล์ทีละระดับ)
rng = {L: [min(x["id"] for x in out if x["lv"] == L), max(x["id"] for x in out if x["lv"] == L)] for L in range(1, 6)}
json.dump({"ver": ver, "n": {L: lv[L] for L in range(1, 6)}, "ids": rng}, open(os.path.join(D, "jp_meta.json"), "w"), separators=(",", ":"))
print("ver", ver, "data bytes", len(blob))
