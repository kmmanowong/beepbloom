#!/usr/bin/env python3
"""รวมคำแปลไทย (data/th/bNN.tsv + data/th_fix.tsv) เข้ากับ data/hsk_words.json
→ data/hsk_data.json  {ver, w:[[id, lv, คำ, พินอิน, ไทย, อังกฤษ, [รูปอื่น], ชนิดคำ|0]]}
→ data/hsk_meta.json  {ver, n:{lv:จำนวน}, ids:{lv:[id ต่ำสุด, id สูงสุด]}}
--allow-missing : ใช้อังกฤษแทนชั่วคราวถ้ายังไม่มีคำแปลไทย (ไว้ทดสอบเท่านั้น)"""
import json, os, sys, glob, hashlib
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(H, "data")
words = json.load(open(os.path.join(D, "hsk_words.json"), encoding="utf8"))
th = {}
def load(p):
    for ln in open(p, encoding="utf8"):
        ln = ln.rstrip("\n")
        if not ln.strip() or ln.startswith("#") or ln.startswith("id\t"): continue
        a = ln.split("\t")
        if len(a) < 2 or not a[0].strip().isdigit(): continue
        th[int(a[0])] = a[1].strip()
for p in sorted(glob.glob(os.path.join(D, "th", "b*.tsv"))): load(p)
for p in sorted(glob.glob(os.path.join(D, "review", "b*.tsv"))): load(p)   # คำแก้จากรีวิวไขว้
fix = os.path.join(D, "th_fix.tsv")
if os.path.exists(fix): load(fix)   # ไฟล์แก้ไขจากการรีวิว ทับค่าเดิม
allow = "--allow-missing" in sys.argv
miss = [x["id"] for x in words if not th.get(x["id"])]
if miss and not allow:
    sys.exit(f"ยังไม่มีคำแปลไทย {len(miss)} คำ เช่น {miss[:10]}")
rows = []
for x in words:
    t = th.get(x["id"]) or x["en"]
    en = x["en"]
    rows.append([x["id"], x["lv"], x["w"], x["py"], t, en, x.get("alt") or [], x.get("tag") or 0])
body = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
ver = hashlib.sha1(body.encode()).hexdigest()[:8]
json.dump({"ver": ver, "w": rows}, open(os.path.join(D, "hsk_data.json"), "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
n, ids = {}, {}
for r in rows:
    k = str(r[1]); n[k] = n.get(k, 0) + 1
    lo, hi = ids.get(k, [r[0], r[0]]); ids[k] = [min(lo, r[0]), max(hi, r[0])]
json.dump({"ver": ver, "n": n, "ids": ids}, open(os.path.join(D, "hsk_meta.json"), "w", encoding="utf8"), separators=(",", ":"))
print("ver", ver, "rows", len(rows), "missing-th", len(miss), n)
