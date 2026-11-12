#!/usr/bin/env python3
"""รวมคำแปลไทย + ประโยคตัวอย่าง + ผลรีวิวไขว้ → data/en_vocab.json, data/en_meta.json
review/bNN.tsv: id<TAB>FIX|SPELL:<word>|EXCLUDE<TAB>thai<TAB>example<TAB>reason
th_fix.tsv (ถ้ามี): id<TAB>thai<TAB>example  (แก้มือ ทับทุกอย่าง)
แถวข้อมูล: [id, lv(1–6), word, pos, thai, example, [alt]]"""
import json, os, glob, hashlib, collections, sys
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(H, "data")
words = json.load(open(os.path.join(D, "en_words.json"), encoding="utf8"))
th, ex, spell, excl = {}, {}, {}, set()
for p in sorted(glob.glob(os.path.join(D, "th", "b*.tsv"))):
    for ln in open(p, encoding="utf8"):
        a = ln.rstrip("\n").split("\t")
        if a[0].isdigit(): th[int(a[0])] = a[1].strip(); ex[int(a[0])] = (a[2] if len(a) > 2 else "").strip()
stat = collections.Counter()
for p in sorted(glob.glob(os.path.join(D, "review", "b*.tsv"))):
    for ln in open(p, encoding="utf8"):
        a = ln.rstrip("\n").split("\t")
        if not a[0].strip().isdigit() or len(a) < 2: continue
        i, act = int(a[0]), a[1].strip()
        t = a[2].strip() if len(a) > 2 else ""; e = a[3].strip() if len(a) > 3 else ""
        if act.upper().startswith("EXCLUDE"): excl.add(i); stat["exclude"] += 1; continue
        if act.upper().startswith("SPELL:"): spell[i] = act.split(":", 1)[1].strip(); stat["spell"] += 1
        else: stat["fix"] += 1
        if t: th[i] = t
        if e: ex[i] = e
fx = os.path.join(D, "th_fix.tsv")
if os.path.exists(fx):
    for ln in open(fx, encoding="utf8"):
        a = ln.rstrip("\n").split("\t")
        if a[0].isdigit():
            if len(a) > 1 and a[1].strip() == "EXCLUDE": excl.add(int(a[0])); continue
            if len(a) > 1 and a[1].strip(): th[int(a[0])] = a[1].strip()
            if len(a) > 2 and a[2].strip(): ex[int(a[0])] = a[2].strip()
miss = [w["id"] for w in words if w["id"] not in excl and not th.get(w["id"])]
if miss: sys.exit(f"missing thai {len(miss)} {miss[:10]}")
rows = []
for w in words:
    if w["id"] in excl: continue
    rows.append([w["id"], w["lv"], spell.get(w["id"], w["w"]), w["pos"], th[w["id"]], ex.get(w["id"], ""), w["alt"]])
body = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
ver = hashlib.sha1(body.encode()).hexdigest()[:8]
json.dump({"ver": ver, "w": rows}, open(os.path.join(D, "en_vocab.json"), "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
n, ids = collections.Counter(), {}
for r in rows:
    k = str(r[1]); n[k] += 1; lo, hi = ids.get(k, [r[0], r[0]]); ids[k] = [min(lo, r[0]), max(hi, r[0])]
json.dump({"ver": ver, "n": dict(n), "ids": ids}, open(os.path.join(D, "en_vocab_meta.json"), "w"), separators=(",", ":"))
print("ver", ver, "rows", len(rows), "excluded", len(excl), dict(stat), dict(sorted(n.items())))
