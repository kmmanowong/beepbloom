"""ไอคอนดาวช่องฟรี (กลางการ์ด) จากภาพพื้นทึบ → pr/games/bn/art/free-star.webp (256 px โปร่งใส)
ตัดเฉพาะก้อนภาพที่อยู่กลางภาพ (ดาว + วงโคจร) ออกจากพื้นดำ · ทิ้งวงกลมม่วง/ประกายที่แยกเป็นก้อนอื่น · ขอบนุ่มตามความต่างจากสีพื้น
รัน: python pr/games/bn/tools/bn_free_star.py "<ดาวมุกวิ้งค์กับวงโคจรสีฟ้า-2.png>" """
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "art", "free-star.webp")
im = np.array(Image.open(sys.argv[1]).convert("RGB")).astype(np.float32); H, W = im.shape[:2]
bg = np.median(np.concatenate([im[-8:, :, :].reshape(-1, 3), im[:, -8:, :].reshape(-1, 3)]), axis=0)   # สีพื้น (ขอบล่าง/ขวา)
d = np.sqrt(((im - bg) ** 2).sum(axis=2))
mask = d > 28
lab, n = ndimage.label(mask)
c = lab[H // 2, W // 2]
if c == 0: sys.exit("กลางภาพไม่ใช่ตัวดาว")
keep = lab == c
# อุดรูเฉพาะที่ไม่ใช่สีพื้นล้วน (เช่น ตาดำมีประกาย) · ช่องพื้นดำที่วงโคจรล้อมไว้ให้โปร่งใส
holes, hn = ndimage.label(ndimage.binary_fill_holes(keep) & ~keep)
for h in range(1, hn + 1):
    if d[holes == h].mean() > 22: keep |= holes == h
soft = ndimage.binary_dilation(keep, iterations=3)
alpha = np.clip((d - 10) / 40, 0, 1) * 255
alpha = np.where(keep, 255, np.where(soft, alpha, 0)).astype(np.uint8)
rgba = np.dstack([im.astype(np.uint8), alpha]); img = Image.fromarray(rgba, "RGBA")
img = img.crop(img.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox())
S = 256; k = S / max(img.size); img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
cv = Image.new("RGBA", (S, S), (0, 0, 0, 0)); cv.alpha_composite(img, ((S - img.width) // 2, (S - img.height) // 2))
cv.save(OUT, "WEBP", quality=90, method=6); print(OUT, os.path.getsize(OUT) // 1024, "KB")
