#!/usr/bin/env python3
"""รวมคลังข้อสอบไวยากรณ์/ประโยค + ผลรีวิว → data/en_qbank.json  {ver, q:[[id, lv(1–6), topic, kind, q, [choices; ตัวแรกถูก], exp]], topics:{lv:[[id, ชื่อไทย]]}}"""
import json, os, glob, hashlib, collections
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(H, "data")
LV = {"A1": 1, "A2": 2, "B1": 3, "B2": 4, "C1": 5, "C2": 6}
items = {}
for f in sorted(glob.glob(os.path.join(D, "qbank", "*.jsonl"))):
    for l in open(f, encoding="utf8"):
        if l.strip(): x = json.loads(l); items[x["id"]] = x
st = collections.Counter()
for f in sorted(glob.glob(os.path.join(D, "qreview", "*.jsonl"))):
    for l in open(f, encoding="utf8"):
        if not l.strip(): continue
        x = json.loads(l); a = x.get("_action", "FIX").upper()
        if x["id"] not in items: st["unknown"] += 1; continue
        if a == "DROP": items.pop(x["id"]); st["drop"] += 1
        else: items[x["id"]] = {k: v for k, v in x.items() if not k.startswith("_")}; st["fix"] += 1
syl = json.load(open(os.path.join(D, "grammar_syllabus.json"), encoding="utf8"))["levels"]
rows, bad = [], []
for x in items.values():
    c = x["choices"]
    if len(c) != 4 or len(set(c)) != 4 or (x["kind"] == "g" and x["q"].count("___") != 1): bad.append(x["id"]); continue
    rows.append([x["id"], LV[x["lv"]], x["topic"], x["kind"], x["q"], c, x["exp"]])
rows.sort(key=lambda r: (r[1], r[0]))
body = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
ver = hashlib.sha1(body.encode()).hexdigest()[:8]
topics = {str(LV[L]): [[t[0], t[1]] for t in ts] for L, ts in syl.items()}
json.dump({"ver": ver, "q": rows, "topics": topics}, open(os.path.join(D, "en_qbank.json"), "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print("ver", ver, "items", len(rows), dict(st), "bad", bad[:5], dict(collections.Counter(r[1] for r in rows)))
