"""หลังไพ่ ROUND PAW PARTY (ชุด 6 พ.ย. 2569 โทนแบรนด์ใหม่) → pc/art/cards/back.webp (400×560) + pc/art/card-back.webp (500×685)
ต้นฉบับ: pc/art/src/card-back-src.webp (พื้นดำนอกขอบลาเวนเดอร์) · ทำนอกขอบให้โปร่งใส (เติมจากขอบภาพ หยุดที่เส้นขอบไพ่) · ชุดเก่า: pc/art/src/card-back.png
รัน: python pc/tools/pc_back.py"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "art")
im = Image.open(os.path.join(P, "src", "card-back-src.webp")).convert("RGB")
a = np.asarray(im).astype(np.int16)
dark = a.max(axis=2) < 40
lab, _ = ndimage.label(dark)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
out_mask = np.isin(lab, list(edge))
alpha = Image.fromarray(np.where(out_mask, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))
card = im.convert("RGBA"); card.putalpha(alpha)
card = card.crop(card.getchannel("A").point(lambda v: 255 if v > 10 else 0).getbbox())
for w, h, f in ((400, 560, os.path.join(P, "cards", "back.webp")), (500, 685, os.path.join(P, "card-back.webp"))):
    c = card.copy(); c.thumbnail((w, h), Image.LANCZOS)
    cv = Image.new("RGBA", (w, h), (0, 0, 0, 0)); cv.alpha_composite(c, ((w - c.width) // 2, (h - c.height) // 2))
    cv.save(f, "WEBP", quality=90, method=6); print(os.path.relpath(f, P), cv.size, os.path.getsize(f))
