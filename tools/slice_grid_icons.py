"""ตัดแผ่นไอคอนแบบตาราง (พื้นหลังขาวหรือโปร่งใส) → assets/icons/<ชื่อ>.webp (96 px) + <ชื่อ>-64.webp
ต่างจาก slice_icons.py: แบ่งช่องตามตาราง cols×rows (ไอคอนที่มีประกายลอยแยกชิ้นยังอยู่ช่องเดียวกัน)
พื้นขาว: ลบเฉพาะสีขาวที่ต่อเนื่องจากขอบช่อง (flood fill) → สีขาวในตัวไอคอน (กากบาท ตา ชิป) ยังอยู่ · ขอบนุ่มด้วยค่าความขาว
รัน: python tools/slice_grid_icons.py <แผ่น> <cols>x<rows> ชื่อ1,ชื่อ2,...   (ชื่อเรียงซ้าย→ขวา บน→ล่าง)"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
src, grid, names = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
C, R = map(int, grid.lower().split("x")); assert len(names) == C * R, f"ต้องมี {C*R} ชื่อ ได้ {len(names)}"
im = np.array(Image.open(src).convert("RGBA")).astype(np.float32); H, W = im.shape[:2]

def cut(cell):
    rgb, a = cell[:, :, :3], cell[:, :, 3]
    if a.min() < 250:   # โปร่งใสอยู่แล้ว
        alpha = a
    else:
        white = rgb.min(axis=2)                       # ความขาว (ช่องสีต่ำสุด)
        sat = rgb.max(axis=2) - rgb.min(axis=2)
        bgish = (white > 225) & (sat < 22)            # พิกเซลที่เป็นพื้นขาวได้
        lab, _ = ndimage.label(bgish)
        edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        bg = np.isin(lab, list(edge))
        bg = ndimage.binary_dilation(bg, iterations=1) & (white > 200) | bg   # กินขอบสีจาง ๆ รอบพื้นขาวอีก 1 พิกเซล
        alpha = np.where(bg, 0, 255).astype(np.float32)
        # ขอบนุ่ม: พิกเซลติดพื้นหลังที่ยังขาวอมเทา → โปร่งตามความขาว
        ring = ndimage.binary_dilation(bg, iterations=2) & ~bg
        soft = np.clip((255 - white) / 55.0, 0, 1) * 255
        alpha = np.where(ring, np.minimum(alpha, np.maximum(soft, 0)), alpha)
        alpha = ndimage.gaussian_filter(alpha, 0.6)
    out = np.dstack([rgb, alpha]).clip(0, 255).astype(np.uint8)
    img = Image.fromarray(out, "RGBA"); bb = img.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    return img.crop(bb) if bb else img

k = 0
for r in range(R):
    for c in range(C):
        y0, y1, x0, x1 = round(r * H / R), round((r + 1) * H / R), round(c * W / C), round((c + 1) * W / C)
        img, name = cut(im[y0:y1, x0:x1].copy()), names[k]; k += 1
        if name in ("-", "_"): continue
        for size, suf in ((96, ""), (64, "-64")):
            s = size / max(img.size); r2 = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
            cv = Image.new("RGBA", (size, size), (0, 0, 0, 0)); cv.alpha_composite(r2, ((size - r2.width) // 2, (size - r2.height) // 2))
            cv.save(os.path.join(ROOT, "assets", "icons", f"{name}{suf}.webp"), "WEBP", quality=92, method=6)
        print(name, img.size)
