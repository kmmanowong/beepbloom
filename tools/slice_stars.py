"""ตัดแผ่นดาว 5×4 (พื้นโปร่งใส มีเศษฝุ่นรอบๆ) → assets/stars/<prefix>-NN.webp (160 px)
เก็บเฉพาะก้อนภาพหลักของแต่ละช่อง (+ ชิ้นประกอบที่ใหญ่พอ) · ตัดเศษจุด/ฝ้าขาวรอบดาวทิ้ง
รัน: python tools/slice_stars.py <แผ่นดาว.png> <prefix>"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "stars"); os.makedirs(OUT, exist_ok=True)
src, prefix = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert("RGBA")); H, W = im.shape[:2]; COLS, ROWS = 5, 4
k = 0
for r in range(ROWS):
    for c in range(COLS):
        x0, x1, y0, y1 = round(c * W / COLS), round((c + 1) * W / COLS), round(r * H / ROWS), round((r + 1) * H / ROWS)
        cell = im[y0:y1, x0:x1].copy(); a = cell[:, :, 3]
        core = a > 150                                   # ตัวดาว/ของประกอบทึบ (ฝุ่นรอบๆ ส่วนใหญ่โปร่ง)
        core = ndimage.binary_opening(core, iterations=2)
        lab, n = ndimage.label(core); sz = ndimage.sum(core, lab, range(1, n + 1))
        keep = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s >= sz.max() * 0.01])
        keep = ndimage.binary_fill_holes(keep)
        soft = ndimage.binary_dilation(keep, iterations=4)  # ขอบนุ่ม/แสงรอบตัวบางๆ
        cell[:, :, 3] = np.where(keep, a, np.where(soft, (a * 0.6).astype(np.uint8), 0))
        img = Image.fromarray(cell); bb = img.getchannel("A").point(lambda v: 255 if v > 30 else 0).getbbox(); img = img.crop(bb)
        S = 160; s = S / max(img.size); img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
        cv = Image.new("RGBA", (S, S), (0, 0, 0, 0)); cv.alpha_composite(img, ((S - img.width) // 2, (S - img.height) // 2))
        k += 1; cv.save(os.path.join(OUT, f"{prefix}-{k:02d}.webp"), "WEBP", quality=88, method=6)
print(k, "stars →", os.path.relpath(OUT, ROOT))
