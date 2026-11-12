"""เหรียญประทับ (daub) 3 สี จากแอตลาสอุปกรณ์บิงโก (แถวล่างซ้าย: ไลม์ · ฟ้า · ม่วง) → pr/games/bn/art/chips.webp
สไปรต์แนวนอน 3 ช่อง ช่องละ 160 px (0 = ไลม์ · 1 = ฟ้า · 2 = ม่วง) · ความโปร่งแสงกำหนดใน CSS
รัน: python pr/games/bn/tools/bn_chips.py "<แอตลาสอุปกรณ์บิงโกนีออน.png>" """
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "art", "chips.webp")
im = Image.open(sys.argv[1]).convert("RGBA"); W, H = im.size
reg = im.crop((0, int(H * 0.78), int(W * 0.36), H)); a = np.array(reg)[:, :, 3] > 40
lab, n = ndimage.label(a); sz = ndimage.sum(a, lab, range(1, n + 1)); sl = ndimage.find_objects(lab)
big = sorted(sorted(range(n), key=lambda i: -sz[i])[:3], key=lambda i: sl[i][1].start)   # 3 ก้อนใหญ่สุด เรียงซ้าย→ขวา
S = 160; sheet = Image.new("RGBA", (S * 3, S), (0, 0, 0, 0))
for k, i in enumerate(big):
    ys, xs = sl[i]; chip = reg.crop((xs.start, ys.start, xs.stop, ys.stop))
    m = Image.fromarray(((lab[ys, xs] == i + 1) * 255).astype(np.uint8)); chip.putalpha(Image.fromarray(np.minimum(np.array(chip.getchannel("A")), np.array(m))))
    f = S / max(chip.size); chip = chip.resize((round(chip.width * f), round(chip.height * f)), Image.LANCZOS)
    sheet.alpha_composite(chip, (k * S + (S - chip.width) // 2, (S - chip.height) // 2))
sheet.save(OUT, "WEBP", quality=90, method=6); print(OUT, len(big), "chips", os.path.getsize(OUT) // 1024, "KB")
