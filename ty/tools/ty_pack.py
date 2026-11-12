#!/usr/bin/env python3
"""TYPING SPROUT: รวมคลังคำไทย/อังกฤษเป็น ty/data/ty_data.json (ใช้ทั้งหน้าเว็บและเวิร์กเกอร์)
- ไทย: ty/data/th_words.txt, th_sentences.txt, th_proverbs.txt (เขียนเอง/สาธารณสมบัติ)
- อังกฤษ: คำและประโยคตัวอย่างจากคลัง ENGLISH QUIZ (en/data/en_vocab.json) ระดับ A1–B2
"""
import json, os, re, hashlib
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data")
def lines(f):
    p = os.path.join(D, f)
    return [l.strip() for l in open(p, encoding="utf8") if l.strip()] if os.path.exists(p) else []
THOK = re.compile(r"^[ก-๎]+$")
thw = []
seen = set()
for w in lines("th_words.txt"):
    w = w.replace("ํา", "ำ")   # นิคหิต+สระอา → สระอำ (พิมพ์ด้วยปุ่มเดียว)
    if THOK.match(w) and "ๆ" not in w and "ฯ" not in w and 2 <= len(w) <= 14 and w not in seen:
        seen.add(w); thw.append(w)
ths = [s.replace("ํา", "ำ") for s in lines("th_sentences.txt") if re.match(r"^[ก-๎ ]{8,60}$", s)]
def split_lines(f, ok):
    out = []
    for l in lines(f):
        if "\t" not in l or "|" not in l: continue
        pv, m = l.split("\t", 1); a, b = pv.split("|", 1)
        if ok(a + b) and len(b.strip()) >= 2: out.append([a, b, m.strip()])
    return out
thp = split_lines("th_proverbs_split.txt", lambda x: re.match("^[\u0E01-\u0E4E ]{4,60}$", x))
enp = split_lines("en_idioms.txt", lambda x: re.match(r"^[A-Za-z ,'-]{4,60}$", x))
v = json.load(open(os.path.join(ROOT, "..", "en", "data", "en_vocab.json"), encoding="utf8"))["w"]
enw, es, seenw = [], [], set()
for r in v:
    lv, w, ex = r[1], r[2], r[5] or ""
    if lv <= 4 and re.match(r"^[a-z]{2,11}$", w) and w not in seenw:
        seenw.add(w); enw.append([w, lv])
    if lv <= 2 and re.match(r"^[A-Za-z ,.'?!-]{12,64}$", ex) and ex not in es:
        es.append(ex)
data = {"th": {"w": thw, "s": ths, "p": thp}, "en": {"w": enw, "s": es[:400], "p": enp}}
s = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
data["ver"] = hashlib.sha1(s.encode()).hexdigest()[:8]
json.dump(data, open(os.path.join(D, "ty_data.json"), "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print("th words", len(thw), "sentences", len(ths), "proverbs", len(thp), "idioms", len(enp), "| en words", len(enw), "sentences", len(es[:400]), "| ver", data["ver"],
      "| bytes", len(json.dumps(data, ensure_ascii=False).encode()))
