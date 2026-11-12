#!/usr/bin/env python3
"""ตรวจคำแปลไทย + ประโยคตัวอย่างอัตโนมัติ → data/qa_report.tsv"""
import json, os, glob, re, collections
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(H, "data")
words = {x["id"]: x for x in json.load(open(os.path.join(D, "en_words.json"), encoding="utf8"))}
vv = json.load(open(os.path.join(D, "en_vocab.json"), encoding="utf8"))["w"]
th = {r[0]: r[4] for r in vv}; ex = {r[0]: r[5] for r in vv}
for r in vv: words[r[0]]["w"] = r[2]
issues = []
def add(i, why): x = words.get(i, {}); issues.append((i, why, x.get("w", "?"), x.get("pos", ""), th.get(i, ""), ex.get(i, "")))
for i in th:
    if i not in words: add(i, "unknown-id")
def stems(w):
    w = w.lower(); s = {w}
    for suf in ("s", "es", "ed", "d", "ing", "er", "est", "ly", "ies", "ied"): s.add(w + suf)
    if w.endswith("e"): s |= {w[:-1] + "ing", w[:-1] + "ed"}
    if w.endswith("y"): s |= {w[:-1] + "ies", w[:-1] + "ied", w[:-1] + "ier", w[:-1] + "iest", w[:-1] + "ily"}
    if len(w) > 2 and w[-1] not in "aeiouwxy": s |= {w + w[-1] + "ing", w + w[-1] + "ed", w + w[-1] + "er", w + w[-1] + "est"}
    return s
for i, x in words.items():
    if i not in th: continue
    t, e = th[i], ex.get(i, "")
    if re.search(r"[A-Za-z]{2,}", re.sub(r"\b(DNA|CEO|TV|CD|DVD|PC|IT|ATM|AI|UFO|OK|USB|GPS|SMS|ID|HIV|AIDS|UN|EU|IQ|PR|HR|MP3|CV|GDP|VIP|PIN|LED|LCD|BC|AD|AM|PM|am|pm|ok)\b", "", t)): add(i, "th-has-latin")
    if not re.search(r"[฀-๿]", t): add(i, "th-no-thai")
    if len(t) > 60: add(i, "th-too-long")
    if not e: add(i, "no-example"); continue
    if re.search(r"[฀-๿]", e): add(i, "ex-has-thai")
    toks = set(re.findall(r"[a-z']+", e.lower().replace("’", "'")))
    forms = set()
    for f in [x["w"]] + x["alt"]:
        for part in re.findall(r"[a-z']+", f.lower()): forms |= stems(part)
    if x["pos"] not in ("be-verb", "do-verb", "have-verb", "modal auxiliary") and not (toks & forms) and x["w"].lower() not in e.lower(): add(i, "ex-missing-word")
    if len(e.split()) > 16: add(i, "ex-too-long")
by = collections.defaultdict(list)
for i, t in th.items():
    if i in words: by[(words[i]["lv"], t)].append(i)
dup = [v for v in by.values() if len(v) > 1 and len({words[i]["w"].lower() for i in v}) > 1]
for v in dup:
    for i in v: add(i, "dup-th-in-level")
with open(os.path.join(D, "qa_report.tsv"), "w", encoding="utf8") as f:
    for r in sorted(issues): f.write("\t".join(map(str, r)) + "\n")
print("translated", len(th), "/", len(words), "examples", len(ex), "| issues", dict(collections.Counter(r[1] for r in issues)))
