"""รัน build.py ทีละคน (หลาย session/agent build พร้อมกันแล้ว prod/ พัง: PermissionError / หน้า not found)
ล็อกด้วยไฟล์ tools/.build.lock (สร้างแบบ exclusive) · รอได้สูงสุด 15 นาที · ล็อกค้างเกิน 10 นาทีถือว่าตาย ลบทิ้ง
รัน: python tools/build_locked.py   (ส่งต่อ argument ให้ build.py ได้)"""
import os, sys, time, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, ".."); LOCK = os.path.join(HERE, ".build.lock")
t0 = time.time()
while True:
    try:
        fd = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY); os.write(fd, str(os.getpid()).encode()); os.close(fd); break
    except FileExistsError:
        try:
            if time.time() - os.path.getmtime(LOCK) > 600: os.remove(LOCK); continue
        except OSError: pass
        if time.time() - t0 > 900: sys.exit("รอล็อก build นานเกิน 15 นาที")
        time.sleep(3)
try:
    for k in range(3):   # ไฟล์ถูกเปิดค้าง (เช่น dev server) → ลองใหม่
        r = subprocess.run([sys.executable, os.path.join(ROOT, "build.py")] + sys.argv[1:], cwd=ROOT, capture_output=True, text=True, encoding="utf8", errors="replace")
        out = (r.stdout or "") + (r.stderr or "")
        if r.returncode == 0 or "PermissionError" not in out: break
        time.sleep(5)
    print("\n".join(out.strip().splitlines()[-4:])); sys.exit(r.returncode)
finally:
    try: os.remove(LOCK)
    except OSError: pass
