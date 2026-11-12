"""ตรวจก่อน deploy (build.py เรียกอัตโนมัติหลัง build prod · ไม่ผ่าน = build ล้ม ห้าม deploy)
1) CSP อยู่ในเวิร์กเกอร์จริง และสคริปต์ inline ทุกหน้า HTML มี sha256 อยู่ใน CSP (ไม่งั้นหน้าพัง)
2) _headers ไม่มีบรรทัดยาวเกิน 2,000 ตัวอักษร (Cloudflare Pages ทิ้งเงียบ ๆ)
3) ไม่มีความลับหลุดในไฟล์ที่ deploy (API key, private key, รหัสแอดมินจาก env BB_ADMIN_PW)
4) ไฟล์ระบบไม่หลุดเป็น static (.assetsignore) · หน้าแอดมิน noindex
รันเอง: python tools/predeploy_check.py"""
import os, re, sys, json, hashlib, base64

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
PROD = os.path.join(ROOT, "prod", "beepbloom")
SECRET_RE = [
    (r"\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}", "Resend API key"),
    (r"GOCSPX-[A-Za-z0-9_-]{20,}", "Google OAuth client secret"),
    (r"-----BEGIN [A-Z ]*PRIVATE KEY-----", "private key"),
    (r"\bAKIA[0-9A-Z]{16}\b", "AWS key"),
    (r"\bsk_live_[0-9A-Za-z]{16,}", "Stripe live key"),
    (r"\b0x4AAAAAAA[A-Za-z0-9_-]{25,}", "Turnstile secret key"),
]


def inline_hashes(doc):
    out = []
    for m in re.finditer(r"<script(?![^>]*\bsrc=)([^>]*)>(.*?)</script>", doc, re.S | re.I):
        attrs, body = m.group(1), m.group(2)
        t = re.search(r'type="([^"]+)"', attrs)
        if t and not re.search(r"javascript|module", t.group(1)):
            continue
        out.append(base64.b64encode(hashlib.sha256(body.encode("utf8")).digest()).decode())
    return out


def main():
    bad = []
    w = open(os.path.join(PROD, "_worker.js"), encoding="utf8").read()
    m = re.search(r'const CSP = ("(?:[^"\\]|\\.)*");', w)
    csp = json.loads(m.group(1)) if m else ""
    if not csp.startswith("default-src"):
        bad.append("เวิร์กเกอร์ไม่มี CSP จริง (ยังเป็น placeholder)")
    allowed = set(re.findall(r"'sha256-([^']+)'", csp))
    n_pages = 0
    for dp, _, fs in os.walk(PROD):
        for f in fs:
            if not f.endswith(".html"):
                continue
            p = os.path.join(dp, f); n_pages += 1
            miss = [h for h in inline_hashes(open(p, encoding="utf8").read()) if h not in allowed]
            if miss:
                bad.append(f"{os.path.relpath(p, PROD)}: สคริปต์ inline {len(miss)} ชิ้นไม่อยู่ใน CSP (จะโดนบล็อก)")
    for i, line in enumerate(open(os.path.join(PROD, "_headers"), encoding="utf8"), 1):
        if len(line.rstrip("\n")) > 2000:
            bad.append(f"_headers บรรทัด {i} ยาว {len(line)} ตัวอักษร (เกิน 2,000 Cloudflare จะทิ้ง)")
    pw = os.environ.get("BB_ADMIN_PW") or ""
    for dp, _, fs in os.walk(PROD):
        for f in fs:
            p = os.path.join(dp, f)
            if os.path.getsize(p) > 20e6 or not re.search(r"\.(html|js|json|txt|xml|css|map|webmanifest)$|^_", f):
                continue
            t = open(p, encoding="utf8", errors="ignore").read()
            for rx, what in SECRET_RE:
                if re.search(rx, t):
                    bad.append(f"{os.path.relpath(p, PROD)}: พบ {what}")
            if len(pw) >= 6 and pw in t:
                bad.append(f"{os.path.relpath(p, PROD)}: พบรหัสผ่านแอดมิน")
    ign = open(os.path.join(PROD, ".assetsignore"), encoding="utf8").read()
    if "_worker.js" not in ign:
        bad.append(".assetsignore ไม่มี _worker.js (ซอร์สเวิร์กเกอร์ที่มีเฉลยจะเปิดดูได้)")
    if 'x-robots-tag", "noindex, nofollow"' not in w:
        bad.append("หน้าแอดมินไม่ได้ตั้ง noindex")
    if bad:
        print("❌ ตรวจก่อน deploy ไม่ผ่าน:")
        for b in bad:
            print("   -", b)
        sys.exit(1)
    print(f"✅ ตรวจก่อน deploy ผ่าน: CSP {len(allowed)} hash · {n_pages} หน้า · ไม่พบความลับ")


if __name__ == "__main__":
    main()
