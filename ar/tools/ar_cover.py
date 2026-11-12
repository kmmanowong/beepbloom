"""ปก ARABIC QUIZ: ar/cover/ar-cover-src.png → assets/covers/arabic-{480,800,1280}.webp + assets/og-arabic.jpg (1200×630)
รัน: python ar/tools/ar_cover.py"""
import os
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
src = Image.open(os.path.join(ROOT, "ar", "cover", "ar-cover-src.png")).convert("RGB")
def crop(im, ratio):   # ตัดกึ่งกลางให้ได้สัดส่วนที่ต้องการ
    w, h = im.size
    if w / h > ratio: nw = round(h * ratio); return im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    nh = round(w / ratio); return im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
c169 = crop(src, 16 / 9)
for w in (480, 800, 1280):
    out = os.path.join(ROOT, "assets", "covers", f"arabic-{w}.webp")
    c169.resize((w, round(w * 9 / 16)), Image.LANCZOS).save(out, "WEBP", quality=82, method=6)
    print(out, os.path.getsize(out))
og = os.path.join(ROOT, "assets", "og-arabic.jpg")
crop(src, 1200 / 630).resize((1200, 630), Image.LANCZOS).save(og, "JPEG", quality=86, optimize=True, progressive=True)
print(og, os.path.getsize(og))
