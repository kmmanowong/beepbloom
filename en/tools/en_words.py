#!/usr/bin/env python3
"""รวมรายการคำศัพท์ CEFR A1–C2 → data/en_words.json + data/batch/bNN.tsv (สำหรับแปลไทย)
แหล่ง: CEFR-J Vocabulary Profile 1.5 (A1–B2, Tono Lab TUFS) + Octanove Vocabulary Profile C1/C2 1.0 (CC BY-SA 4.0)"""
import csv, json, os, re, collections
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(H, "data"); S = os.path.join(D, "src", "olp-en-cefrj")
LV = {"A1": 1, "A2": 2, "B1": 3, "B2": 4, "C1": 5, "C2": 6}
POSFIX = {"vern": "verb", "": "noun"}
rows = []
for f in ("cefrj-vocabulary-profile-1.5.csv", "octanove-vocabulary-profile-c1c2-1.0.csv"):
    for x in csv.DictReader(open(os.path.join(S, f), encoding="utf-8-sig")):
        forms = [s.strip() for s in x["headword"].split("/") if s.strip()]
        pos = POSFIX.get(x["pos"].strip(), x["pos"].strip())
        rows.append({"lv": LV[x["CEFR"].strip()], "w": forms[0], "alt": [a for a in dict.fromkeys(forms[1:]) if a != forms[0]], "pos": pos, "note": (x.get("notes") or "").strip(), "src": "cefrj" if "cefrj" in f else "octanove"})
# ตัดรายการซ้ำ (คำ+ชนิดคำ+หมายเหตุ เหมือนกัน) เก็บระดับต่ำสุด
seen = {}
for r in rows:
    k = (r["w"].lower(), r["pos"], r["note"])
    if k not in seen or r["lv"] < seen[k]["lv"]: seen[k] = r
rows = sorted(seen.values(), key=lambda r: (r["lv"], r["w"].lower(), r["pos"], r["note"]))
n = collections.Counter(); out = []
for r in rows:
    n[r["lv"]] += 1; r["id"] = r["lv"] * 10000 + n[r["lv"]]; out.append(r)
json.dump(out, open(os.path.join(D, "en_words.json"), "w", encoding="utf8"), ensure_ascii=False, indent=0)
B = os.path.join(D, "batch"); os.makedirs(B, exist_ok=True)
for i in range(0, len(out), 450):
    with open(os.path.join(B, f"b{i // 450:02d}.tsv"), "w", encoding="utf8") as f:
        f.write("id\tlevel\tword\tpos\tnote\talt\n")
        for r in out[i:i + 450]: f.write(f'{r["id"]}\t{"_ABCC"[0] and ["","A1","A2","B1","B2","C1","C2"][r["lv"]]}\t{r["w"]}\t{r["pos"]}\t{r["note"]}\t{"/".join(r["alt"])}\n')
print(len(out), dict(sorted(n.items())), "batches", (len(out) + 449) // 450)
