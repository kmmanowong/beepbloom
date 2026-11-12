"""ไพ่เคยไม่เคย: รวม pc/nh_parts/<หมวด>.json → DECKS.nh ท้าย pc/pc_decks_data.js (ระหว่างเครื่องหมาย // NH-BEGIN / // NH-END · รันซ้ำได้)
รัน: python pc/tools/nh_merge.py"""
import io, json, os, re, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CATS = ["funny", "friends", "school", "couple", "adult"]   # ไม่มี touch (เคยไม่เคยไม่ใช่เกมแตะตัว)
data = {"th": {}, "en": {}}
for c in CATS:
    # <หมวด>.json + ชุดเพิ่ม <หมวด>_2.json, _3.json … (ต่อท้ายตามลำดับ · ตำแหน่งเดิมไม่เปลี่ยน)
    fs = [os.path.join(ROOT, "nh_parts", c + ".json")] + sorted(f for f in (os.path.join(ROOT, "nh_parts", x) for x in os.listdir(os.path.join(ROOT, "nh_parts"))) if re.search(r"[\\/]" + c + r"_\d+\.json$", f))
    if not os.path.exists(fs[0]): sys.exit("ไม่มี " + fs[0])
    th, en = [], []
    for f in fs:
        j = json.load(io.open(f, encoding="utf8")); assert len(j["th"]) == len(j["en"]), f; th += j["th"]; en += j["en"]
    assert len(th) == len(en) and len(th) >= 30, (c, len(th), len(en))
    for s in th + en:
        assert isinstance(s, str) and s.strip() == s and s, (c, s)
        assert not re.match(r"^(ไม่เคย|never)", s, re.I), (c, s)
    dup = [x for x in set(th) if th.count(x) > 1] + [x for x in set(s.lower() for s in en) if [s.lower() for s in en].count(x) > 1]
    assert not dup, ("ซ้ำ", c, dup[:5])
    data["th"][c], data["en"][c] = th, en
P = os.path.join(ROOT, "pc_decks_data.js")
s = io.open(P, encoding="utf8").read()
s = re.sub(r"\n// NH-BEGIN.*?// NH-END\n", "\n", s, flags=re.S)
block = "\n// NH-BEGIN · ไพ่เคยไม่เคย (สร้างจาก pc/nh_parts ด้วย pc/tools/nh_merge.py · ข้อความ = ต่อท้าย \"ฉันไม่เคย…\")\nDECKS.nh=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n// NH-END\n"
s = s.rstrip("\n") + "\n" + block
io.open(P, "w", encoding="utf8", newline="").write(s)
print("ok", {c: len(data["th"][c]) for c in CATS})
