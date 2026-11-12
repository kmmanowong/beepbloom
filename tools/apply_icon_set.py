"""แทนที่ไอคอนทั้งชุดจากแผ่นไอคอนใหม่ + icon-map.csv (ชื่อไฟล์ตรงกับของเดิม, มีพิกัดครอปของแต่ละช่อง)
→ assets/icons/<ชื่อ>.webp (96 px) + <ชื่อ>-64.webp · ของเดิมสำรองไว้ที่ assets/icons/_old-<วันที่>/
ลบจุดเศษเล็กๆ ในช่อง (เก็บเฉพาะก้อนภาพที่ใหญ่พอ) · ครอปชิดภาพ · ด้านยาวเต็มกรอบ จัดกลาง
รัน: python tools/apply_icon_set.py <โฟลเดอร์ชุดไอคอน (มี icon-map.csv + sheets/)>"""
import os, sys, csv, shutil, datetime
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
IC = os.path.join(ROOT, "assets", "icons")
src_dir = sys.argv[1]
rows = list(csv.DictReader(open(os.path.join(src_dir, "icon-map.csv"), encoding="utf-8-sig")))
bak = os.path.join(IC, "_old-" + datetime.date.today().isoformat())
if not os.path.isdir(bak):
    os.makedirs(bak)
    for r in rows:
        for f in (r["original_filename"], r["original_filename"].replace(".webp", "-64.webp")):
            if os.path.exists(os.path.join(IC, f)): shutil.copy2(os.path.join(IC, f), bak)
sheets = {}
for r in rows:
    sh = sheets.get(r["sheet"]) or sheets.setdefault(r["sheet"], Image.open(os.path.join(src_dir, "sheets", r["sheet"])).convert("RGBA"))
    cell = np.array(sh.crop(tuple(int(r[k]) for k in ("left", "top", "right", "bottom"))))
    mask = cell[:, :, 3] > 24
    lab, n = ndimage.label(mask)
    if n == 0: sys.exit("ช่องว่าง: " + r["original_filename"])
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}   # เศษจากช่องข้างๆ ที่ล้นเข้ามา
    keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes)
                         if s >= max(60, sizes.max() * (0.2 if i + 1 in edge else 0.02))])
    keep = ndimage.binary_dilation(keep, iterations=3)          # เก็บขอบนุ่มรอบภาพ
    cell[:, :, 3] = np.where(keep, cell[:, :, 3], 0)
    img = Image.fromarray(cell); img = img.crop(img.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())
    name = r["original_filename"][:-5]
    for size, suf in ((96, ""), (64, "-64")):
        k = size / max(img.size); rs = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
        c = Image.new("RGBA", (size, size), (0, 0, 0, 0)); c.alpha_composite(rs, ((size - rs.width) // 2, (size - rs.height) // 2))
        c.save(os.path.join(IC, f"{name}{suf}.webp"), "WEBP", quality=90, method=6)
print(len(rows), "icons written; backup:", os.path.relpath(bak, ROOT))
