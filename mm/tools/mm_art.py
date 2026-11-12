"""ภาพปุ่ม 4 สีของโหมดจำลำดับ (ภาพจากผู้ใช้ mm/art-src/user-2026-11-11/buttons-4.webp · 2×2 พื้นโปร่งใส)
→ mm/art/pad-0..3.webp (สี่เหลี่ยมจัตุรัส 360px โปร่งใส) · ลำดับตรงกับตรรกะเกม: 0 เขียวมะนาว ★ · 1 น้ำเงิน ● · 2 ลาเวนเดอร์ ▲ · 3 ชมพู ◆
รัน: python mm/tools/mm_art.py   (แล้ว build ใหม่ · build.py คัดลอก mm/art/*.webp ไป /games/mm/ พร้อม ?v=แฮช)"""
import os
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = os.path.join(ROOT, "art-src", "user-2026-11-11", "buttons-4.webp")
OUT = os.path.join(ROOT, "art"); os.makedirs(OUT, exist_ok=True)
SZ, A_MIN = 360, 24   # ขนาดไฟล์ปลายทาง · alpha ต่ำกว่านี้ถือว่าโปร่งใส (ตัดเงาจาง ๆ ตอนหาช่องว่าง)
im = Image.open(SRC).convert("RGBA"); W, H = im.size
a = im.getchannel("A").point(lambda v: 255 if v >= A_MIN else 0)
def gap(n, filled):   # หาแถว/คอลัมน์ว่างที่ใกล้กึ่งกลางที่สุด (เส้นแบ่งระหว่างปุ่ม)
    mid = n // 2; empty = [i for i in range(n) if not filled(i)]
    near = [i for i in empty if abs(i - mid) < n * .2]
    return min(near, key=lambda i: abs(i - mid)) if near else mid
col = lambda x: a.crop((x, 0, x + 1, H)).getbbox() is not None
row = lambda y: a.crop((0, y, W, y + 1)).getbbox() is not None
cx, cy = gap(W, col), gap(H, row)
for i, (x0, y0, x1, y1) in enumerate([(0, 0, cx, cy), (cx, 0, W, cy), (0, cy, cx, H), (cx, cy, W, H)]):
    part = im.crop((x0, y0, x1, y1)); bb = a.crop((x0, y0, x1, y1)).getbbox(); part = part.crop(bb)
    s = max(part.size); sq = Image.new("RGBA", (s, s), (0, 0, 0, 0)); sq.alpha_composite(part, ((s - part.width) // 2, (s - part.height) // 2))
    sq = sq.resize((SZ, SZ), Image.LANCZOS); p = os.path.join(OUT, f"pad-{i}.webp"); sq.save(p, "WEBP", quality=90, method=6)
    print(os.path.relpath(p, ROOT), bb, os.path.getsize(p))
