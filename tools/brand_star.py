"""มาสคอตดาว Beepbloom (ชุด 6 พ.ย. 2569): ตัดดาวออกจากพื้นหลัง → assets/brand/star-cut.png (โปร่งใส)
ต้นฉบับ: assets/brand/star-src.webp (ดาวสีมุกบนพื้นดำ มีโค้งเขียวมะนาว/น้ำเงินที่มุม)
วิธี: ดาวสว่างและสีอ่อน (พาสเทล) ส่วนพื้นมืด/เขียวมะนาวอิ่มตัว/น้ำเงินอิ่มตัว → เลือกก้อนใหญ่สุด + อุดรู (ตา/ปาก) + ขอบนุ่ม
รัน: python tools/brand_star.py"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

B = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "brand")
im = Image.open(os.path.join(B, "star-src.webp")).convert("RGB")
a = np.asarray(im).astype(np.int16); r, g, b = a[..., 0], a[..., 1], a[..., 2]
mx, mn = a.max(axis=2), a.min(axis=2); sat = (mx - mn) / np.maximum(mx, 1)
lum = 0.3 * r + 0.59 * g + 0.11 * b
lime = (g > 170) & (r > 150) & (b < 120)
blue = (b > 150) & (r < 90) & (g < 110)
body = (lum > 120) & (sat < 0.55) & ~lime & ~blue
lab, n = ndimage.label(body)
sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
star = lab == (int(np.argmax(sizes)) + 1)
star = ndimage.binary_fill_holes(star)                     # ตา ปาก แก้ม อยู่ข้างใน
star = ndimage.binary_opening(star, iterations=2)           # ตัดเศษเส้นบาง ๆ ที่ขอบ
star = ndimage.binary_fill_holes(ndimage.binary_closing(star, iterations=3))
alpha = Image.fromarray((star * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
out = im.convert("RGBA"); out.putalpha(alpha)
out = out.crop(out.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
out.save(os.path.join(B, "star-cut.png"))
print("star-cut.png", out.size)
