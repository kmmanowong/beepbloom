"""BEEPBLOOM BINGO · เตรียมภาพจากชุดภาพบิงโก → pr/games/bn/art/
- tiles.webp : แผ่นเลข 1–75 (ช่องละ 112 px · 15 คอลัมน์ × 5 แถว · เลข n อยู่ช่อง n-1)
- balls.webp : ลูกบอล 1–75 (ช่องละ 128 px · ตำแหน่งเดียวกัน)
- spin.webp  : เครื่องหมุน 24 เฟรม (เฟรมละ 200 px · 6×4)
- cage.webp  : เครื่องหมุนนิ่ง · bingo-bg-landscape.webp / bingo-bg-portrait.webp : ฉากหลังแนวนอน/แนวตั้ง (จาก art-src/*.png)
รัน: python pr/games/bn/tools/bn_art.py "<โฟลเดอร์ชุดภาพบิงโก>" """
import os, sys, glob
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "art"); os.makedirs(OUT, exist_ok=True)
def find(pat): return glob.glob(os.path.join(SRC, pat))[0]
def blobs(im, k):
    """ก้อนภาพใหญ่สุด k ก้อน เรียงบน→ล่าง ซ้าย→ขวา (ตามแถว)"""
    a = np.array(im)[:, :, 3] > 40; lab, n = ndimage.label(a)
    sl = ndimage.find_objects(lab); sz = ndimage.sum(a, lab, range(1, n + 1))
    big = sorted(range(n), key=lambda i: -sz[i])[:k]; boxes = [sl[i] for i in big]
    h = np.median([b[0].stop - b[0].start for b in boxes])
    boxes.sort(key=lambda b: (round(b[0].start / h), b[1].start))
    return [im.crop((b[1].start, b[0].start, b[1].stop, b[0].stop)) for b in boxes]
def fit(img, size):
    k = size / max(img.size); r = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
    c = Image.new("RGBA", (size, size), (0, 0, 0, 0)); c.alpha_composite(r, ((size - r.width) // 2, (size - r.height) // 2)); return c
def save(im, name, q=86):
    p = os.path.join(OUT, name); im.save(p, "WEBP", quality=q, method=6); print(name, im.size, os.path.getsize(p) // 1024, "KB")

T = 112; tiles = Image.new("RGBA", (15 * T, 5 * T), (0, 0, 0, 0))
for n in range(1, 76):
    tiles.alpha_composite(fit(Image.open(os.path.join(SRC, f"number_{n:02d}.png")).convert("RGBA"), T), (((n - 1) % 15) * T, ((n - 1) // 15) * T))
save(tiles, "tiles.webp")

B = 128; balls = Image.new("RGBA", (15 * B, 5 * B), (0, 0, 0, 0))
for start, pat in ((1, "ลูกบอลบิงโกเงาวาว*"), (26, "แผ่นสไปรต์ลูกบิงโก*"), (51, "ลูกบิงโกหมายเลข*")):
    for k, b in enumerate(blobs(Image.open(find(pat)).convert("RGBA"), 25)):
        n = start + k; balls.alpha_composite(fit(b, B), (((n - 1) % 15) * B, ((n - 1) // 15) * B))
save(balls, "balls.webp")

F = 200; fr = blobs(Image.open(find("สไปรต์ชีตเครื่องบิงโกหมุน*")).convert("RGBA"), 24)
mx = max(max(f.size) for f in fr); spin = Image.new("RGBA", (6 * F, 4 * F), (0, 0, 0, 0))
for k, f in enumerate(fr):   # ทุกเฟรมใช้สเกลเดียวกัน วางชิดล่างกลาง (ไม่ให้เครื่องเด้งขนาด)
    s = F / mx; r = f.resize((max(1, round(f.width * s)), max(1, round(f.height * s))), Image.LANCZOS)
    spin.alpha_composite(r, ((k % 6) * F + (F - r.width) // 2, (k // 6) * F + F - r.height))
save(spin, "spin.webp")

cg = Image.open(find("เครื่องหมุนลูกบอลบิงโกพาสเทล*")).convert("RGBA"); cg = cg.crop(cg.getchannel("A").point(lambda v: 255 if v > 16 else 0).getbbox())
cg.thumbnail((420, 420), Image.LANCZOS); save(cg, "cage.webp")
# ฉากหลัง: ต้นฉบับ pr/games/bn/art-src/bingo-bg-{landscape,portrait}.png (1672×941 / 941×1672) → webp ขนาดเดิม (ไม่ขยาย)
SRCBG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "art-src")
for name in ("bingo-bg-landscape", "bingo-bg-portrait"):
    save(Image.open(os.path.join(SRCBG, name + ".png")).convert("RGB"), name + ".webp", 82)
