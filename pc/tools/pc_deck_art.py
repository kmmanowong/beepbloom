"""ROUND PAW PARTY · ตัดภาพไพ่ปาร์ตี้ 3 ชุด (หลังไพ่ + หน้าไพ่) จากแผ่นภาพพื้นขาว → pc/art/dk-<เกม>-back.webp / dk-<เกม>-front.webp
หน้าไพ่: ลบรอยเบลอในกรอบขาว (เติมกรอบขาวให้เรียบทั้งช่อง) · บันทึกตำแหน่งกรอบขาวเป็น % → pc/pc_decks_meta.js (วางข้อความบนกรอบ)
รัน: python pc/tools/pc_deck_art.py act=<ภาพ> chal=<ภาพ> tod=<ภาพ>"""
import os, sys, json
import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__)); PC = os.path.join(HERE, ".."); ART = os.path.join(PC, "art")
H_OUT = 640   # ความสูงไพ่ที่บันทึก (กว้าง ~ 0.72×)

def alpha_from_white(a):
    rgb = a[:, :, :3].astype(int); white = rgb.min(axis=2); sat = rgb.max(axis=2) - rgb.min(axis=2)
    bgish = (white > 232) & (sat < 20)
    lab, _ = ndimage.label(bgish)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    # ขอบนุ่มรอบมุมมน
    ring = ndimage.binary_dilation(bg, iterations=2) & ~bg
    al = np.where(bg, 0, 255).astype(float)
    al[ring] = np.clip((255 - white[ring]) / 40.0, 0, 1) * 255
    return al

# เก็บค่าของชุดที่ไม่ได้ส่งมาไว้ (ทำทีละชุดได้ · เดิมเขียนทับทั้งไฟล์)
meta = {}
_mf = os.path.join(PC, "pc_decks_meta.js")
if os.path.exists(_mf):
    _t = open(_mf, encoding="utf8").read(); _i = _t.find("{")
    if _i >= 0: meta = json.loads(_t[_i:_t.rindex("}") + 1])
for arg in sys.argv[1:]:
    key, path = arg.split("=", 1)
    src = np.array(Image.open(path).convert("RGBA")); im = src[:, :, :3].copy()
    al = src[:, :, 3].astype(float) if src[:, :, 3].min() < 250 else alpha_from_white(src)   # ภาพโปร่งใสอยู่แล้ว: ใช้ alpha เดิม
    lab, n = ndimage.label(al > 128); sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    big = sorted(np.argsort(sizes)[-2:] + 1, key=lambda i: ndimage.find_objects(lab)[i - 1][1].start)   # 2 ชิ้นใหญ่สุด เรียงซ้าย→ขวา
    for side, li in zip(("back", "front"), big):
        sl = ndimage.find_objects(lab)[li - 1]; ys, xs = sl
        rgb = im[ys, xs].copy(); a = al[ys, xs].copy(); a[ndimage.binary_fill_holes(lab[ys, xs] == li) == 0] = 0
        info = None
        if side == "front":
            # กรอบขาวด้านใน: ก้อนพิกเซลขาว/เทาอ่อนก้อนใหญ่สุดที่ไม่ติดขอบภาพ → เติมรู (รอยเบลอ) แล้วทาขาวทั้งช่อง
            w = rgb.astype(int).min(axis=2); s = rgb.astype(int).max(axis=2) - w
            cand = ((w > 150) & (s < 40)) | (a < 250)   # รอยเบลอในภาพต้นฉบับเป็นทั้งสีเทาและรูโปร่งใส
            l2, n2 = ndimage.label(cand); sz = ndimage.sum(np.ones_like(l2), l2, range(1, n2 + 1))
            for e in set(np.unique(np.concatenate([l2[0], l2[-1], l2[:, 0], l2[:, -1]]))) - {0}: sz[e - 1] = 0   # ตัดส่วนที่ติดขอบภาพ (มุมนอกไพ่)
            k = int(np.argmax(sz)) + 1; panel = ndimage.binary_fill_holes(l2 == k)
            panel = ndimage.binary_opening(panel, iterations=3)
            rgb[panel] = (250, 250, 252); a[panel] = 255
            py, px = np.where(panel); hh, ww = panel.shape
            info = {"l": round(100 * px.min() / ww, 2), "t": round(100 * py.min() / hh, 2), "r": round(100 * (ww - 1 - px.max()) / ww, 2), "b": round(100 * (hh - 1 - py.max()) / hh, 2)}
        img = Image.fromarray(np.dstack([rgb, a.clip(0, 255).astype(np.uint8)]).astype(np.uint8), "RGBA")
        bb = img.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox(); img = img.crop(bb)
        if info:   # ตำแหน่งกรอบเทียบกับภาพที่ครอปแล้ว
            ox, oy, W0, H0 = bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1]; fw, fh = xs.stop - xs.start, ys.stop - ys.start
            L_ = info["l"] / 100 * fw - ox; T_ = info["t"] / 100 * fh - oy; R_ = fw - info["r"] / 100 * fw - ox; B_ = fh - info["b"] / 100 * fh - oy
            info = {"l": round(100 * L_ / W0, 2), "t": round(100 * T_ / H0, 2), "r": round(100 * (W0 - R_) / W0, 2), "b": round(100 * (H0 - B_) / H0, 2)}
        k2 = H_OUT / img.height; img = img.resize((round(img.width * k2), H_OUT), Image.LANCZOS)
        img.save(os.path.join(ART, f"dk-{key}-{side}.webp"), "WEBP", quality=90, method=6)
        meta.setdefault(key, {})["ar"] = round(img.width / img.height, 4)
        if info: meta[key]["panel"] = info
        print(key, side, img.size, info or "")
with open(os.path.join(PC, "pc_decks_meta.js"), "w", encoding="utf8") as f:
    f.write("// สร้างโดย pc/tools/pc_deck_art.py · สัดส่วนไพ่ (ar = กว้าง/สูง) และกรอบขาวบนหน้าไพ่ (% จากขอบ) สำหรับวางข้อความ\nconst DECK_ART=" + json.dumps(meta, separators=(",", ":")) + ";\n")
