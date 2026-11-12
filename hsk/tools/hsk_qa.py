#!/usr/bin/env python3
"""ตรวจคำแปลไทยอัตโนมัติ → data/qa_report.tsv (id, ปัญหา, คำ, พินอิน, อังกฤษ, ไทย)"""
import json, os, glob, re, collections
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(H, "data")
words = {x["id"]: x for x in json.load(open(os.path.join(D, "hsk_words.json"), encoding="utf8"))}
th, src = {}, {}
for p in sorted(glob.glob(os.path.join(D, "th", "b*.tsv"))) + sorted(glob.glob(os.path.join(D, "review", "b*.tsv"))) + ([os.path.join(D, "th_fix.tsv")] if os.path.exists(os.path.join(D, "th_fix.tsv")) else []):
    for n, ln in enumerate(open(p, encoding="utf8"), 1):
        a = ln.rstrip("\n").split("\t")
        if not a[0].strip().isdigit():
            if ln.strip() and not ln.startswith(("#", "id\t")): print("BADLINE", os.path.basename(p), n, ln[:60])
            continue
        th[int(a[0])] = a[1].strip() if len(a) > 1 else ""; src[int(a[0])] = os.path.basename(p)
issues = []
def add(i, why): x = words.get(i, {}); issues.append((i, why, x.get("w", "?"), x.get("py", ""), x.get("en", ""), th.get(i, "")))
for i in th:
    if i not in words: add(i, "unknown-id")
batches = {os.path.basename(p) for p in glob.glob(os.path.join(D, "th", "b*.tsv"))}
for i, x in words.items():
    t = th.get(i)
    if t is None:
        continue  # ยังไม่แปล (ชุดที่ยังไม่เสร็จ)
    if not t: add(i, "empty"); continue
    if re.search(r"[㐀-鿿]", t): add(i, "has-chinese")
    lat = re.findall(r"[A-Za-z]{2,}", t)
    if lat and not all(w.isupper() or w in ("WiFi", "Wi", "Fi", "pH") for w in lat): add(i, "has-latin")
    if len(t) > 70: add(i, "too-long")
    if not re.search(r"[฀-๿]", t): add(i, "no-thai")
    if re.search(r"\?\?|TODO|ไม่ทราบ|ไม่แน่ใจ", t): add(i, "uncertain")
    if t.count("(") != t.count(")"): add(i, "paren")
# คำแปลซ้ำกันในระดับเดียวกัน (ตัวหลอกอาจกำกวม)
by = collections.defaultdict(list)
for i, t in th.items():
    if i in words: by[(words[i]["lv"], t)].append(i)
dup = [v for v in by.values() if len(v) > 1 and len({words[i]["w"] for i in v}) > 1]
for v in dup:
    for i in v: add(i, "dup-th-in-level")
with open(os.path.join(D, "qa_report.tsv"), "w", encoding="utf8") as f:
    for r in sorted(issues): f.write("\t".join(map(str, r)) + "\n")
c = collections.Counter(r[1] for r in issues)
print("translated", len(th), "/", len(words), "| issues", dict(c), "| dup groups", len(dup))
