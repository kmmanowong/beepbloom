"""รูปมาสคอตหน้าแรก (hero) จากภาพพื้นโปร่งใส → assets/home/hero-1200.webp + hero-720.webp (3:2 · เติมขอบโปร่งใสให้ได้สัดส่วน ไม่ตัดภาพ)
รัน: python tools/make_hero.py <ภาพ png/webp พื้นโปร่งใส>   · รูปเดิมย้ายไป assets/home/_old-<วันที่>/"""
import os, sys, shutil, datetime
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); D = os.path.join(ROOT, "assets", "home")
im = Image.open(sys.argv[1]).convert("RGBA"); im = im.crop(im.getchannel("A").getbbox())
w, h = im.size; W, H = (w, round(w / 1.5)) if w / h >= 1.5 else (round(h * 1.5), h)
pad = 0.04; W, H = round(W * (1 + pad)), round(H * (1 + pad))
can = Image.new("RGBA", (W, H), (0, 0, 0, 0)); can.paste(im, ((W - w) // 2, (H - h) // 2), im)
old = os.path.join(D, "_old-" + datetime.date.today().isoformat()); os.makedirs(old, exist_ok=True)
for n in ("hero-1200.webp", "hero-720.webp"):
    p = os.path.join(D, n)
    if os.path.exists(p) and not os.path.exists(os.path.join(old, n)): shutil.copy2(p, os.path.join(old, n))
for wd in (1200, 720):
    out = os.path.join(D, f"hero-{wd}.webp"); can.resize((wd, wd * 2 // 3), Image.LANCZOS).save(out, "WEBP", quality=88, method=6)
    print(out, os.path.getsize(out))
