"""SPIN THE WHEEL (วงล้อสุ่ม · wh/) · ตัดชิ้นส่วนจากภาพต้นฉบับ → wh/art/*.webp + ปก (assets/covers/spinwheel-*.webp + assets/og-spinwheel.jpg)
ต้นฉบับ (F:\\Download): แผ่น 4×4 "ชุดไอคอนเกมหมุนวงล้อสีสันสดใส.png" · แผ่น 5×4 "ชุดไอคอน UI เกมสีสด 20 ชิ้น.png" · ขอบวงล้อ 3 สี · ปก "หมุนวงล้อกับแก๊งสปราวต์.png"
ขอบวงล้อแต่ละสี: พิมพ์ค่า rin = รัศมีด้านในของขอบ ÷ รัศมีภาพ (ใช้วางช่อง SVG ใต้ขอบ)
รัน: python wh/tools/wh_art.py "F:\\Download" """
import os, sys, json, subprocess, math
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "art"); os.makedirs(OUT, exist_ok=True)
ROOT = os.path.join(HERE, "..", "..")
def blobs(path, cols):
    """ก้อนภาพทั้งหมด เรียงบน→ล่าง ซ้าย→ขวา (ตามแถวของกริด)"""
    im = Image.open(path).convert("RGBA"); a = np.array(im); m = a[:, :, 3] > 40
    lab, n = ndimage.label(m); sz = ndimage.sum(m, lab, range(1, n + 1)); sl = ndimage.find_objects(lab)
    keep = [i for i in range(n) if sz[i] > 3000]; H = im.height
    rows = {}
    for i in keep: rows.setdefault(int(((sl[i][0].start + sl[i][0].stop) / 2) / (H / (len(keep) // cols))), []).append(i)
    out = []
    for r in sorted(rows):
        for i in sorted(rows[r], key=lambda i: sl[i][1].start):
            ys, xs = sl[i]; c = a[ys, xs].copy(); c[:, :, 3] = np.where(lab[ys, xs] == i + 1, c[:, :, 3], 0); out.append(Image.fromarray(c))
    return out
def save(img, name, box):
    img = img.copy(); img.thumbnail((box, box), Image.LANCZOS); p = os.path.join(OUT, name + ".webp"); img.save(p, "WEBP", quality=90, method=6); return img.size
def rim_ratio(img):
    """รัศมีด้านในของขอบ: จากจุดกลางเดินออกตาม 360 ทิศจนเจอพิกเซลทึบ · ใช้เปอร์เซ็นไทล์ 98 (ช่องขอบบางสีเป็นวงรีนิด ๆ กว้างกว่าสูง ~2%:
    เดิมใช้มัธยฐาน → ช่องวงล้อกลมเล็กกว่าช่องด้านซ้าย/ขวา เห็นขอบดำ · 12 พ.ย. 2569)"""
    a = np.array(img)[:, :, 3]; h, w = a.shape; cx, cy, R = w / 2, h / 2, min(w, h) / 2; rs = []
    for th in np.linspace(0, 2 * math.pi, 360, endpoint=False):
        for r in range(int(R * .3), int(R)):
            x, y = int(cx + r * math.cos(th)), int(cy + r * math.sin(th))
            if a[y, x] > 60: rs.append(r); break
    return round(float(np.percentile(rs, 98)) / R, 4)
A5 = blobs(os.path.join(SRC, "ชุดไอคอนเกมหมุนวงล้อสีสันสดใส.png"), 4)
A7 = blobs(os.path.join(SRC, "ชุดไอคอน UI เกมสีสด 20 ชิ้น.png"), 5)
assert len(A5) == 16 and len(A7) == 20, (len(A5), len(A7))
meta = {"rin": {}}
# ขอบวงล้อ 4 สี (ธีม): น้ำเงิน = แผ่น 4×4 ช่องแรก · เขียว/ม่วง/แดง = ภาพเดี่ยว
rims = {"blue": A5[0], "lime": Image.open(os.path.join(SRC, "วงแหวนล้อสีเขียวมะนาว-2.png")).convert("RGBA"),
        "purple": Image.open(os.path.join(SRC, "วงแหวนล้อม่วงลาเวนเดอร์ประกายเงา-3.png")).convert("RGBA"), "red": Image.open(os.path.join(SRC, "วงแหวนล้อสีแดงพร้อมหลอดไฟสีขาว-1.png")).convert("RGBA")}
for k, img in rims.items():
    bb = img.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox(); img = img.crop(bb); s = max(img.size)
    sq = Image.new("RGBA", (s, s), (0, 0, 0, 0)); sq.alpha_composite(img, ((s - img.width) // 2, (s - img.height) // 2))
    meta["rin"][k] = rim_ratio(sq); save(sq, "rim-" + k, 720)
# ลูกศร 4 สี · ฐานตั้ง · ปุ่มดาวกลาง
for name, img in (("ptr-blue", A5[5]), ("ptr-lime", A7[0]), ("ptr-red", A7[1]), ("ptr-purple", A7[2])): save(img, name, 180)
save(A5[3], "stand", 520); save(A5[7], "hub", 220)
# ปุ่มไอคอน (แผ่น 5×4)
# ใช้เฉพาะปุ่มที่หน้าเกมใช้จริง (เสียงอยู่แถบบนสุด · ไม่มีดาวน์โหลด/ลบคน/หยุด/ของขวัญ)
USE = {"play", "undo", "addp", "gear", "full", "share", "check", "x"}
for k, name in enumerate(["play", "stop", "redo", "undo", "download", "addp", "rmp", "gear", "sound", "mute", "full", "share", "check", "x", "gift"]):
    if name in USE: save(A7[5 + k], "b-" + name, 140)
json.dump(meta, open(os.path.join(OUT, "meta.json"), "w"), indent=1); print(meta)
# ปก + ภาพแชร์
subprocess.run([sys.executable, os.path.join(ROOT, "tools", "make_cover.py"), os.path.join(SRC, "หมุนวงล้อกับแก๊งสปราวต์.png"), "spinwheel"], check=True)
