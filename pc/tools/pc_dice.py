"""ลูกเต๋า 3D ของ ROUND PAW PARTY (ลูกเต๋าวงเหล้า) → pc/art/dice-roll.webp (24 เฟรมกลิ้ง) + pc/art/dice-faces.webp (หน้า 1–6)
รัน (จากโฟลเดอร์ source/arcade): python pc/tools/pc_dice.py
- pc/art/src/dice-roll-src.webp: 6×4 = 24 เฟรม เรียงซ้าย→ขวา บน→ล่าง (ลำดับการกลิ้ง) · pc/art/src/dice-faces-src.webp: 3×2 = หน้า 1..6
- หาวัตถุจาก alpha แล้ววางกลางช่องสี่เหลี่ยม CELL px · ทั้งสองแผ่นย่อให้ขนาดลูกเต๋าเท่ากัน (เทียบกับแถวสุดท้ายของแผ่นกลิ้งที่หันหน้าตรงเหมือนแผ่นหน้าเต๋า)"""
import os
from statistics import median
from PIL import Image, ImageFilter
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "art")
CELL = 220

def blobs(im, f=4):
    w, h = im.size; sw, sh = w // f, h // f
    m = im.split()[-1].resize((sw, sh), Image.BOX).point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MaxFilter(5))
    px = m.load(); seen = bytearray(sw * sh); out = []
    for y in range(sh):
        for x in range(sw):
            if seen[y * sw + x] or not px[x, y]: continue
            st = [(x, y)]; seen[y * sw + x] = 1; x0 = x1 = x; y0 = y1 = y; n = 0
            while st:
                cx, cy = st.pop(); n += 1
                x0, x1, y0, y1 = min(x0, cx), max(x1, cx), min(y0, cy), max(y1, cy)
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < sw and 0 <= ny < sh and not seen[ny * sw + nx] and px[nx, ny]:
                        seen[ny * sw + nx] = 1; st.append((nx, ny))
            if n > 300: out.append((max(0, (x0 - 1) * f), max(0, (y0 - 1) * f), min(w, (x1 + 2) * f), min(h, (y1 + 2) * f)))
    a = im.split()[-1].point(lambda v: 255 if v > 40 else 0)
    out = [(b[0] + bb[0], b[1] + bb[1], b[0] + bb[2], b[1] + bb[3]) for b in out for bb in [a.crop(b).getbbox()]]
    out.sort(key=lambda b: (b[1] + b[3]) / 2); rows = []
    for b in out:
        if rows and abs((b[1] + b[3]) / 2 - (rows[-1][0][1] + rows[-1][0][3]) / 2) < h / 8: rows[-1].append(b)
        else: rows.append([b])
    return [b for r in rows for b in sorted(r, key=lambda b: b[0])]

def clean(o):
    """ขอบลูกเต๋าสะอาด (12 พ.ย. 2569): ต้นฉบับมีคราบโปร่งแสงรอบลูก + เนื้อลูกโปร่งไม่สนิท (alpha ~200) → บนพื้นเขียวเห็นขอบเป็นฝ้าด่าง
    ทำ mask ใหม่จากส่วนที่ทึบจริง หดเข้า 1px ตัดคราบ แล้วเบลอนิดเดียวให้ขอบลื่น · เนื้อลูกทึบ 255 · สีขอบใช้สีลูกเต๋าที่ขยายออกมา (ไม่ใช่สีคราบ)"""
    r, g, bl, al = o.split()
    m = al.point(lambda v: 255 if v > 150 else 0).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(3))
    rgb = Image.merge("RGB", (r, g, bl))
    fill = rgb.filter(ImageFilter.MaxFilter(5))   # เติมสีขอบด้วยสีเนื้อลูก (ขาว) กันขอบดำ/เขียวตอนเบลอ
    rgb = Image.composite(rgb, fill, m)
    a = m.filter(ImageFilter.GaussianBlur(1.1)).point(lambda v: 0 if v < 8 else min(255, int(v * 1.08)))
    return Image.merge("RGBA", (*rgb.split(), a))

def strip(im, boxes, s, out):
    S = Image.new("RGBA", (CELL * len(boxes), CELL), (0, 0, 0, 0))
    for i, b in enumerate(boxes):
        P = 8   # กรอบจาก blobs ชิดเกิน (ตัดที่ alpha>40) → ขอบลูกเต๋าโดนตัดเป็นเส้นตรง: เผื่อขอบ (ลูกห่างกัน ~90px ในต้นฉบับ)
        o = clean(im.crop((max(0, b[0] - P), max(0, b[1] - P), min(im.width, b[2] + P), min(im.height, b[3] + P))))
        o = o.resize((max(1, round(o.width * s)), max(1, round(o.height * s))), Image.LANCZOS)
        S.alpha_composite(o, (i * CELL + (CELL - o.width) // 2, (CELL - o.height) // 2))
    S.save(os.path.join(A, out), "WEBP", quality=88, method=6)
    print(out, S.size, os.path.getsize(os.path.join(A, out)))

roll = Image.open(os.path.join(A, "src", "dice-roll-src.webp")).convert("RGBA")
face = Image.open(os.path.join(A, "src", "dice-faces-src.webp")).convert("RGBA")
rb, fb = blobs(roll), blobs(face)
assert len(rb) == 24 and len(fb) == 6, (len(rb), len(fb))
s1 = (CELL - 12) / max(max(b[2] - b[0], b[3] - b[1]) for b in rb)
s2 = s1 * median(b[2] - b[0] for b in rb[18:]) / median(b[2] - b[0] for b in fb)
strip(roll, rb, s1, "dice-roll.webp")
strip(face, fb, s2, "dice-faces.webp")
