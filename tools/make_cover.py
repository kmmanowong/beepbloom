"""ทำปกเกมจากภาพต้นฉบับ → assets/covers/<key>-{480,800,1280}.webp + assets/og-<og>.jpg (1200×630)
รัน: python tools/make_cover.py <ภาพต้นฉบับ> <key> [og]   เช่น  python tools/make_cover.py jp/cover/jp-cover-src.webp jlpt jlpt"""
import os, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
src_path, key = sys.argv[1], sys.argv[2]
og_key = sys.argv[3] if len(sys.argv) > 3 else key
src = Image.open(os.path.join(ROOT, src_path)).convert("RGB")
def crop(im, ratio):   # ตัดกึ่งกลางให้ได้สัดส่วนที่ต้องการ
    w, h = im.size
    if w / h > ratio: nw = round(h * ratio); return im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    nh = round(w / ratio); return im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
c169 = crop(src, 16 / 9)
for w in (480, 800, 1280):
    out = os.path.join(ROOT, "assets", "covers", f"{key}-{w}.webp")
    c169.resize((w, round(w * 9 / 16)), Image.LANCZOS).save(out, "WEBP", quality=82, method=6)
    print(os.path.relpath(out, ROOT), os.path.getsize(out))
og = os.path.join(ROOT, "assets", f"og-{og_key}.jpg")
crop(src, 1200 / 630).resize((1200, 630), Image.LANCZOS).save(og, "JPEG", quality=86, optimize=True, progressive=True)
print(os.path.relpath(og, ROOT), os.path.getsize(og))
