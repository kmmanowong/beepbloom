# ทำความสะอาดคำ: แก้ตัวอักษรที่ฟอนต์ PDF ถอดผิด · แยกคำหลัก/คำแปรรูป/ชนิดคำ/เลขกำกับความหมาย → data/hsk_words.json
import json, os, re
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
R = json.load(open(os.path.join(D, "hsk_raw.json"), encoding="utf8"))
POS = set("动名量形副介连数代助叹")
out = []
for r in R:
    z = r["zh"]
    if r["lv"] == 7: z = z.replace("n", "名").replace("v", "动")      # ฟอนต์ใน PDF ระดับ 7–9 ถอด 名/动 เป็น n/v
    z = z.replace(".", "").strip() if not z.startswith("...") else z
    tag = None; note = None
    m = re.search(r"\(([^)]*)\)", z)
    if m:
        inner = m.group(1)
        if all(c in POS or c == "、" for c in inner): tag = inner
        else: note = inner
        z = (z[:m.start()] + z[m.end():]).strip()
    sense = None
    m2 = re.match(r"^(.*?)([12])$", z)
    if m2: z, sense = m2.group(1), int(m2.group(2))
    forms = [x.strip() for x in z.split("|") if x.strip()]
    py = re.sub(r"\(\s*[^)]*\)", " ", r["py"].replace("//", "")).strip()
    py = re.sub(r"\s*[12]$", "", py)
    pys = [re.sub(r"\s+", "", x) if r["lv"] < 7 else re.sub(r"\s+", " ", x.strip()) for x in py.split("|")]   # ระดับ 1–6 ใน PDF เว้นวรรคทุกพยางค์ → รวมเป็นคำเดียวแบบมาตรฐาน
    out.append({"id": r["lv"] * 10000 + r["no"], "lv": r["lv"], "w": forms[0], "alt": forms[1:], "py": pys[0], "pyalt": pys[1:], "tag": tag, "note": note, "sense": sense, "en": r["en"]})
# ---- แก้ข้อผิดพลาดจากการดึงข้อความ PDF (ฟอนต์แมปอักษรผิด / พินอินขาดท้ายบรรทัด) ----
import unicodedata as _ud
def _kou_fix(o):   # PDF แสดง 口 เป็น 又 ทุกที่ → คืนเป็น 口 เมื่อพยางค์ตรงกันอ่านว่า kǒu
    if "又" not in o["w"] or o["py"] == "yòu": return
    o["w"] = o["w"].replace("又", "口"); o["alt"] = [a.replace("又", "口") for a in o["alt"]]
for o in out: _kou_fix(o)
WFIX = {73507: "撒", 71852: "机动"}
PYFIX = {50935: "yuándàn", 60236: "duānwǔjié", 70450: "chéngqiān-shàngwàn", 73868: "shuǐzhǎng-chuángāo", 75429: "zhòngzhì-chéngchéng",
         70303: "bùzhī-bùjué", 74941: "yìtiān-dàowǎn", 74974: "yìxiàng", 30017: "bǎo'ān", 40319: "hēi'àn", 40779: "xǐ'ài", 60332: "gū'ér", 60719: "shào'ér", 61136: "zuì'è", 73161: "pò'àn", 73779: "shǒuhòu", 74043: "tèlì", 74241: "wàiyuán", 74446: "xiáyì", 75436: "zhòngzhōngzhīzhòng"}
for o in out:
    if o["id"] in WFIX: o["w"] = WFIX[o["id"]]
    if o["id"] in PYFIX: o["py"] = PYFIX[o["id"]]
json.dump(out, open(os.path.join(D, "hsk_words.json"), "w", encoding="utf8"), ensure_ascii=False, indent=0)
print(len(out)); print([o for o in out if o["note"]][:6])
