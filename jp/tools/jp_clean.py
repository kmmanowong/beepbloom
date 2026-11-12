# JLPT Vocab · ขั้นที่ 1: ทำความสะอาดข้อมูล CSV (N5–N1) → jp/data/words_clean.json
# - แยกคำที่มีหลายรูป (いい/よい) · ตัด ・ และ (=…) · ซ่อมตัวอักษรเพี้ยน · ตัดแถวที่เป็นตัวคันจิเดี่ยว/ไม่ใช่คำศัพท์
# - คำที่ JMdict ติดแท็ก uk (ปกติเขียนด้วยคานะ) แสดงคานะเป็นหลัก
# - รวมคำซ้ำ: ในระดับเดียวกันรวมเป็นแถวเดียว · ข้ามระดับเก็บระดับที่ง่ายกว่า (N5 ง่ายสุด)
# - จัดกลุ่มชนิดคำ (n / v / adj / adv / x) ไว้ใช้เลือกตัวลวงที่ชนิดเดียวกัน
import csv, json, os, re, sys

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
KANA = re.compile(r"^[぀-ヿーー〜～・]+$")
HASKANJI = re.compile(r"[一-鿿々〆ヶ]")
# แถวที่ข้อมูลต้นทางเสีย/ไม่มีคำอ่าน: แก้ด้วยมือ (คำ, คำอ่าน, ใช้คานะเป็นหลักไหม)
FIX = {
    "Ͼ立": ("対立", "たいりつ", False), "お八": ("お八つ", "おやつ", True), "不山戯る": ("不山戯る", "ふざける", True),
    "其れ共": ("其れとも", "それとも", True), "厭やらしい": ("嫌らしい", "いやらしい", True), "嫋か": ("嫋やか", "しなやか", True),
    "泌み泌み": ("沁み沁み", "しみじみ", True), "煌々と": ("煌々と", "こうこうと", False), "矢鱈に": ("矢鱈に", "やたらに", True),
    "藍褸": ("襤褸", "ぼろ", True), "一段と": ("一段と", "いちだんと", False), "お・金持ち": ("お金持ち", "おかねもち", False),
    "見る  観る": ("見る", "みる", False), "あげる (=やる)": ("あげる", "あげる", False), "堅/硬/固い": ("固い", "かたい", False),
    "伯父/叔父": ("伯父", "おじ", False), "何": ("何", "なに", False), "止める": ("止める", "とめる", False), "伯母さん/叔母さん": ("伯母さん", "おばさん", False), "丸い/円い": ("丸い", "まるい", False),
    "初め/始め": ("初め", "はじめ", False), "川/河": ("川", "かわ", False), "作る/造る": ("作る", "つくる", False),
}
DROP = {"より、ほう", "伊井", "伐", "佐", "依", "倣", "僅", "働"}
POSMAP = [  # (regex บน part_of_speech, กลุ่ม)
    (r"\b(v1|v5\w*|vk|vz|vs-s|vs-i|vi|vt|verb|godan verb|ichidan verb|transitive verb|intransitive verb|suru-verb)\b", "v"),
    (r"\b(adj-i|adj-na|adj-no|adj-t|adj-f|adj-pn|i-adjective|na-adjective|prenominal)\b", "adj"),
    (r"\b(adv|adv-to|adverb)\b", "adv"),
    (r"\b(n|noun|pn|pronoun|num|ctr|counter|n-suf|n-pref|proper noun)\b", "n"),
]

def group(pos, word, mean):
    p = pos or ""
    toks = [t.strip() for t in p.split(";") if t.strip()]
    first = toks[0] if toks else ""
    # ใช้ชนิดคำแรกเป็นหลัก (JMdict เรียงจากสำคัญสุด)
    for rx, g in POSMAP:
        if re.fullmatch(rx, first): return g
    if first in ("vs",): return "n"
    if first in ("exp", "int", "conj", "suf", "pref", "prt", "aux-v", "interjection", "expression", "suffix", "prefix", "particle", "honorific", "demonstrative"):
        return "x"
    if mean.lower().startswith("to "): return "v"
    return "n"

def ex_first(s):
    if not s: return None
    for part in s.split(" | "):
        if " — " in part:
            jp, en = part.split(" — ", 1); jp, en = jp.strip(), en.strip()
            if 4 <= len(jp) <= 48 and len(en) <= 110: return [jp, en]
    return None

rows, seen = [], {}
for lv in [5, 4, 3, 2, 1]:
    for r in csv.DictReader(open(os.path.join(D, f"jlpt-n{lv}.csv"), encoding="utf-8-sig")):
        w0 = r["word"].strip(); rd = r["reading"].strip(); alt = [a.strip() for a in r["alternate_readings"].split(";") if a.strip()]
        tags = [t.strip() for t in r["tags"].split(";") if t.strip()]
        if w0 in DROP: continue
        uk = "uk" in tags
        if w0 in FIX:
            w, rd, uk2 = FIX[w0]; uk = uk or uk2
        else:
            w = w0
            if "/" in w or "  " in w:
                parts = [x.strip() for x in re.split(r"/|\s{2,}", w) if x.strip()]
                w = parts[0]; alt += parts[1:]
                if "/" in rd: rd = rd.split("/")[0].strip()
            w = w.replace("・", ""); rd = rd.replace("・", "")
            if not rd or rd == w0: rd = w if KANA.match(w) else ""
        if not rd and KANA.match(w): rd = w
        if not rd:
            print("NO READING", lv, w, r["meanings"][:40], file=sys.stderr); continue
        if not KANA.match(rd.replace(" ", "")):
            print("BAD READING", lv, w, rd, file=sys.stderr); continue
        mean = r["meanings"].strip()
        if r["source"] != "jmdict": mean = mean.replace(",", "; ")
        mean = re.sub(r"\b\d+\.\s+", "", mean)
        key = (w, rd)
        if key in seen:   # ซ้ำ: ระดับเดียวกันรวมความหมาย · ข้ามระดับเก็บระดับแรก (ง่ายกว่า)
            continue
        seen[key] = len(rows)
        disp = rd if (uk and HASKANJI.search(w)) else w
        rows.append({
            "lv": lv, "w": w, "r": rd, "disp": disp, "uk": uk, "kanji": bool(HASKANJI.search(w)),
            "g": group(r["part_of_speech"], w, mean), "pos": r["part_of_speech"].strip(),
            "en": mean, "common": r["common"] == "true", "ai": "AI-generated" in tags,
            "ex": ex_first(r["examples"]), "alt": [a for a in alt if a != rd][:4],
        })

for i, r in enumerate(rows): r["id"] = i
json.dump(rows, open(os.path.join(D, "words_clean.json"), "w", encoding="utf8"), ensure_ascii=False, indent=0)
from collections import Counter
print("total", len(rows), Counter(r["lv"] for r in rows), Counter(r["g"] for r in rows), "ex", sum(1 for r in rows if r["ex"]), "uk", sum(1 for r in rows if r["uk"]))
