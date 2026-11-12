"""SPIN THE WHEEL · หาตำแหน่งหลอดไฟบนขอบวงล้อแต่ละสี (wh/art/rim-*.webp) → meta.json "bulbs"
หลอดไฟ = ก้อนพิกเซลสว่างเกือบขาวในแถบขอบ · เก็บเป็นพิกัด % ของภาพ [x, y, ขนาด] ไว้วางไฟกะพริบตอนได้ผล
รัน: python wh/tools/wh_bulbs.py (รันใหม่ทุกครั้งที่ตัดขอบวงล้อใหม่ด้วย wh_art.py)"""
import os, json, math
import numpy as np
from PIL import Image
from scipy import ndimage

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "art")
meta = json.load(open(os.path.join(ART, "meta.json"), encoding="utf8")); meta["bulbs"] = {}
for k in ("blue", "lime", "purple", "red"):
    a = np.array(Image.open(os.path.join(ART, "rim-" + k + ".webp")).convert("RGBA")).astype(int); h, w = a.shape[:2]
    lum = a[:, :, :3].min(axis=2); m = (lum > 215) & (a[:, :, 3] > 200)
    yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot(xx - w / 2, yy - h / 2) / (w / 2)
    m &= (r > meta["rin"][k] - .02) & (r < .99)
    lab, n = ndimage.label(m); sz = ndimage.sum(m, lab, range(1, n + 1)); com = ndimage.center_of_mass(m, lab, range(1, n + 1))
    big = [i for i in range(n) if sz[i] > w * w * 0.0004]
    out = []
    for i in big:
        cy, cx = com[i]; out.append([round(cx / w * 100, 2), round(cy / h * 100, 2), round(math.sqrt(sz[i]) / w * 100 * 1.6, 2)])
    # หลอดเดียวที่ถูกแสงสะท้อนแบ่งเป็น 2 ก้อน → รวมเป็นก้อนใหญ่สุด
    out.sort(key=lambda p: -p[2]); keep = []
    for p in out:
        if all(math.hypot(p[0] - q[0], p[1] - q[1]) > q[2] * .9 for q in keep): keep.append(p)
    out = sorted(keep, key=lambda p: math.atan2(p[1] - 50, p[0] - 50))
    meta["bulbs"][k] = out; print(k, len(out), "sizes", sorted(round(p[2], 1) for p in out)[:3], "...")
json.dump(meta, open(os.path.join(ART, "meta.json"), "w"), indent=1)
