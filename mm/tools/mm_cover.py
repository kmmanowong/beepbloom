"""[เลิกใช้แล้ว 2026-11-11] ปกประกอบชั่วคราวจากภาพที่เว็บมีอยู่ · ปกจริงคือภาพจากผู้ใช้: mm/art-src/user-2026-11-11/cover.webp
ทำปก/ภาพแชร์จากภาพจริง:  python tools/make_cover.py mm/art-src/user-2026-11-11/cover.webp memory memory
สคริปต์นี้เขียนแค่ mm/cover/legacy-composite.png (ไม่แตะ assets/covers หรือ og-memory.jpg) เก็บไว้ดูเป็นตัวอย่างเท่านั้น"""
import os, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
P = lambda *a: os.path.join(ROOT, *a)
W, H = 1920, 1080
LIME, BLUE, LAV, PINK = (212, 255, 46), (42, 69, 255), (185, 166, 255), (255, 143, 184)
random.seed(7)

def glow(im, xy, r, col, a):
    g = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    d.ellipse((xy[0] - r, xy[1] - r, xy[0] + r, xy[1] + r), fill=col + (a,))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(r * .45)))

def card(path, w, angle, frame=(255, 255, 255)):
    im = Image.open(P(*path)).convert("RGBA"); h = round(w * 1.4)
    im = im.resize((w, h), Image.LANCZOS)
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), radius=w // 9, fill=255)
    c = Image.new("RGBA", (w + 16, h + 16), (0, 0, 0, 0)); ImageDraw.Draw(c).rounded_rectangle((0, 0, w + 15, h + 15), radius=w // 9 + 8, fill=frame + (255,))
    im.putalpha(m); c.alpha_composite(im, (8, 8))
    return c.rotate(angle, resample=Image.BICUBIC, expand=True)

def shadow_paste(base, im, xy, blur=18, off=(0, 18), a=150):
    s = Image.new("RGBA", im.size, (0, 0, 0, 0)); s.putalpha(im.getchannel("A").point(lambda v: v * a // 255))
    s = s.filter(ImageFilter.GaussianBlur(blur)); base.alpha_composite(s, (xy[0] + off[0], xy[1] + off[1])); base.alpha_composite(im, xy)

bg = Image.new("RGBA", (W, H), (7, 8, 15, 255)); d = ImageDraw.Draw(bg)
for y in range(H):   # ไล่สีน้ำเงินเข้มด้านล่าง
    t = y / H; d.line((0, y, W, y), fill=(int(7 + 10 * t), int(8 + 12 * t), int(15 + 60 * t), 255))
glow(bg, (260, 120), 520, LIME, 70); glow(bg, (1600, 700), 700, BLUE, 150); glow(bg, (1150, 120), 380, LAV, 70)
sp = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sp)   # ประกายเล็ก ๆ
for _ in range(70):
    x, y, r = random.randint(0, W), random.randint(0, H), random.choice([2, 3, 3, 4, 6]); col = random.choice([LIME, LAV, (255, 255, 255)])
    ds.ellipse((x - r, y - r, x + r, y + r), fill=col + (random.randint(90, 220),))
bg.alpha_composite(sp.filter(ImageFilter.GaussianBlur(.6)))

# ตารางการ์ด (ขวา): หลังการ์ด + ภาพที่เปิดจับคู่ได้
FP = ("pr", "games", "fp", "art")
grid = [((*FP, "sk-back.webp"), -8), ((*FP, "sk-t9.webp"), 6), ((*FP, "wat-back.webp"), -4),
        ((*FP, "wat-t12.webp"), 7), ((*FP, "sk-back.webp"), -6), ((*FP, "sk-t9.webp"), 5)]
for i, (pth, ang) in enumerate(grid):
    c = card(pth, 200, ang, LIME if "t9" in pth[-1] else (255, 255, 255))
    x, y = 1080 + (i % 3) * 250 + (30 if i // 3 else 0), 120 + (i // 3) * 330
    if "t9" in pth[-1]: glow(bg, (x + c.width // 2, y + c.height // 2), 200, LIME, 70)
    shadow_paste(bg, c, (x, y))

# มาสคอตต้นกล้าถือถ้วย (หน้าตารางการ์ด)
m = Image.open(P("pc", "art", "m10.webp")).convert("RGBA"); mh = 620; m = m.resize((round(m.width * mh / m.height), mh), Image.LANCZOS)
glow(bg, (1400, 760), 300, (255, 255, 255), 50); shadow_paste(bg, m, (1210, 440), blur=24, off=(0, 26), a=170)

# ปุ่ม 4 สี (โหมดจำลำดับ) ซ้ายล่าง
for i, col in enumerate([LIME, BLUE, LAV, PINK]):
    x, y, s = 120 + (i % 2) * 150, 700 + (i // 2) * 150, 132
    if i == 0: glow(bg, (x + s // 2, y + s // 2), 150, LIME, 120)
    pad = Image.new("RGBA", (s, s), (0, 0, 0, 0)); ImageDraw.Draw(pad).rounded_rectangle((0, 0, s - 1, s - 1), radius=30, fill=col + (255 if i == 0 else 200,))
    ImageDraw.Draw(pad).rounded_rectangle((0, s - 18, s - 1, s - 1), radius=30, fill=(0, 0, 0, 50))
    shadow_paste(bg, pad, (x, y), blur=10, off=(0, 10), a=140)

# ตัวหนังสือ
F = lambda f, s: ImageFont.truetype(P("gl", "fonts", f), s)
d = ImageDraw.Draw(bg)
d.regular_polygon((150, 108, 22), 4, rotation=45, fill=LIME + (255,)); d.text((186, 108), "Beepbloom", font=F("fredoka-700.woff", 50), fill=(255, 255, 255), anchor="lm")
def big(text, xy, font, fill, stroke):
    t = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dt = ImageDraw.Draw(t)
    dt.text((xy[0], xy[1] + 14), text, font=font, fill=(10, 14, 60, 255), stroke_width=stroke + 4, stroke_fill=(10, 14, 60, 255))
    bg.alpha_composite(t.filter(ImageFilter.GaussianBlur(6)))
    ImageDraw.Draw(bg).text(xy, text, font=font, fill=fill, stroke_width=stroke, stroke_fill=BLUE + (255,))
big("MEMORY", (120, 200), F("fredoka-700.woff", 205), (255, 255, 255), 14)
big("จำให้แม่น", (130, 450), F("mitr-600.woff", 150), LIME, 10)
os.makedirs(P("mm", "cover"), exist_ok=True)
out = P("mm", "cover", "legacy-composite.png"); bg.convert("RGB").save(out, optimize=True); print(out)
