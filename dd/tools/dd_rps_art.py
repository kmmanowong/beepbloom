# ตัดภาพเกมเป่ายิ้งฉุบ (DESK DUEL) จากแผ่นที่ผู้ใช้ส่งมา (พื้นโปร่งใสจริง) → dd/art/rps/<ชื่อ>.webp
# กรอบหยาบตามตำแหน่งในแผ่น 1536×1024 แล้วครอปชิดภาพตามช่องโปร่งใส
# รัน: python dd/tools/dd_rps_art.py
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, "..", "art")
OUT = os.path.join(D, "rps"); os.makedirs(OUT, exist_ok=True)
BOX = {   # ชื่อ: (x0, y0, x1, y1)
    "btn-rock": (950, 15, 1200, 255), "btn-paper": (1220, 15, 1480, 262), "btn-scissors": (955, 258, 1200, 492),
    "chip-rock": (25, 474, 143, 590), "chip-paper": (142, 474, 260, 590), "chip-scissors": (262, 474, 382, 590),
    "hand-rock": (40, 20, 205, 165), "hand-paper": (40, 165, 200, 305), "hand-scissors": (40, 310, 200, 465),
    "vs": (430, 470, 722, 692), "win": (742, 480, 1005, 678), "lose": (1020, 484, 1258, 678), "draw": (1272, 494, 1516, 684),
    "burst-gold": (12, 795, 196, 912), "burst-blue": (204, 795, 370, 912), "burst-fire": (380, 795, 560, 912),
}
sh = Image.open(os.path.join(D, "src", "rps-sheet.webp")).convert("RGBA")
for name, box in BOX.items():
    im = sh.crop(box); bb = im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    im = im.crop(bb); im.thumbnail((360, 360), Image.LANCZOS)
    im.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=90, method=6)
print("ตัดภาพ", len(BOX), "ชิ้น →", OUT)
