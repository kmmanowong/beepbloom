"""ตัดแผ่นไอคอน (พื้นหลังโปร่งใส) เป็นไฟล์ไอคอนเดี่ยว → assets/icons/<ชื่อ>.webp (96 px) + <ชื่อ>-64.webp
แยกแถว/คอลัมน์จากช่องว่างโปร่งใส · ครอปชิดภาพ · ด้านยาวเต็มกรอบ จัดกลาง (แบบเดียวกับไอคอนเดิม)
รัน: python tools/slice_icons.py <แผ่นไอคอน.png> ชื่อ1,ชื่อ2,...   (ชื่อเรียงซ้าย→ขวา บน→ล่าง)"""
import os, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
src, names = sys.argv[1], sys.argv[2].split(",")
im = Image.open(src).convert("RGBA"); W, H = im.size; A = im.getchannel("A"); px = A.load()
def runs(flags):   # ช่วงที่มีภาพติดกัน
    out, i = [], 0
    while i < len(flags):
        if flags[i]:
            s = i
            while i < len(flags) and flags[i]: i += 1
            out.append((s, i))
        else: i += 1
    return out
cells = []
for (y0, y1) in runs([any(px[x, y] > 20 for x in range(0, W, 2)) for y in range(H)]):
    for (x0, x1) in runs([any(px[x, y] > 20 for y in range(y0, y1, 2)) for x in range(W)]):
        box = im.crop((x0, y0, x1, y1)); bb = box.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
        cells.append(box.crop(bb))
if len(cells) != len(names): sys.exit(f"พบ {len(cells)} ไอคอน แต่ให้ชื่อมา {len(names)} ชื่อ")
for img, name in zip(cells, names):
    for size, suf in ((96, ""), (64, "-64")):
        k = size / max(img.size); r = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
        c = Image.new("RGBA", (size, size), (0, 0, 0, 0)); c.alpha_composite(r, ((size - r.width) // 2, (size - r.height) // 2))
        out = os.path.join(ROOT, "assets", "icons", f"{name}{suf}.webp"); c.save(out, "WEBP", quality=90, method=6)
    print(name, img.size, os.path.getsize(os.path.join(ROOT, "assets", "icons", name + ".webp")))
