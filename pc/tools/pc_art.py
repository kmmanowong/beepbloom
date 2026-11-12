"""ภาพเกมไพ่ปาร์ตี้: pc/art/src/*.png (จาก Figma AI) → pc/art/*.webp + ปก assets/covers/party-*
- ตัวละคร/ไอคอนดอกไพ่วาดบนพื้นม่วงแดง #FF00FF → ลบพื้น (chroma key + ล้างสีม่วงที่ขอบ) · ครอปชิด
- suits.png มี 4 ดอกในตาราง 2×2 → แยกเป็น suit-h/d/c/s
รัน: python pc/tools/pc_art.py"""
import os, subprocess, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
SRC, OUT = os.path.join(ROOT, "pc", "art", "src"), os.path.join(ROOT, "pc", "art")
os.makedirs(OUT, exist_ok=True)
KEY = (255, 0, 255)

def unkey(im, lo=70, hi=170):
    """ระยะสีจากม่วงแดง < lo = โปร่งใส · > hi = ทึบ · ระหว่างนั้นโปร่งบางส่วน แล้วถอดสีพื้นออกจากขอบ"""
    im = im.convert("RGBA"); px = im.load(); W, H = im.size
    for y in range(H):
        for x in range(W):
            r, g, b, _ = px[x, y]
            d = ((r - 255) ** 2 + g * g + (b - 255) ** 2) ** 0.5
            if d >= hi: continue
            a = 0.0 if d <= lo else (d - lo) / (hi - lo)
            if a <= 0: px[x, y] = (0, 0, 0, 0); continue
            un = lambda c, k: max(0, min(255, round((c - (1 - a) * k) / a)))
            px[x, y] = (un(r, 255), un(g, 0), un(b, 255), round(a * 255))
    return im

def tight(im, pad=6):
    bb = im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    im = im.crop(bb); c = Image.new("RGBA", (im.width + pad * 2, im.height + pad * 2), (0, 0, 0, 0)); c.alpha_composite(im, (pad, pad)); return c

def save(im, name, longest):
    k = longest / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    p = os.path.join(OUT, name + ".webp"); im.save(p, "WEBP", quality=88, method=6); print(name, im.size, os.path.getsize(p))

for n in ("mascot-nopoint", "king", "queen", "jack"):
    save(tight(unkey(Image.open(os.path.join(SRC, n + ".png")))), n, 512)

# ดอกไพ่: แยก 4 ช่องตามตาราง 2×2 แล้วครอปชิดแต่ละดอก
s = unkey(Image.open(os.path.join(SRC, "suits.png"))); W, H = s.size
for (name, cx, cy) in (("suit-h", 0, 0), ("suit-d", 1, 0), ("suit-c", 0, 1), ("suit-s", 1, 1)):
    save(tight(s.crop((cx * W // 2, cy * H // 2, (cx + 1) * W // 2, (cy + 1) * H // 2)), 2), name, 160)

# หลังไพ่: ครอปขอบขาว/พื้นรอบไพ่ออกตามสัดส่วน 5:7 แล้วย่อ
from PIL import ImageDraw
back = Image.open(os.path.join(SRC, "card-back.png")).convert("RGBA")
for xy in ((0, 0), (back.width - 1, 0), (0, back.height - 1), (back.width - 1, back.height - 1)):   # พื้นขาวรอบไพ่ (ติดขอบภาพ) → โปร่งใส
    ImageDraw.floodfill(back, xy, (0, 0, 0, 0), thresh=60)
back = tight(back, 0)
back.resize((500, round(500 * back.height / back.width)), Image.LANCZOS).save(os.path.join(OUT, "card-back.webp"), "WEBP", quality=86, method=6)
print("card-back", os.path.getsize(os.path.join(OUT, "card-back.webp")))

# ปกเกม → assets/covers/party-{480,800,1280}.webp + assets/og-party.jpg
subprocess.run([sys.executable, os.path.join(ROOT, "tools", "make_cover.py"), "pc/art/src/cover.png", "party", "party"], cwd=ROOT, check=True)
