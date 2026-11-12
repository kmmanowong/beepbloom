// ===================== Beepbloom · Service Worker (PWA) =====================
// build.py สร้างเป็น /sw.js (scope "/") · เลขรุ่น = BUILD: deploy ใหม่ = แคชชุดใหม่ ลบชุดเก่าตอน activate
// - หน้า HTML: network-first (ต่อเน็ตได้ = หน้าใหม่ล่าสุดเสมอ) · ออฟไลน์ = หน้าที่เคยเปิด หรือหน้า /offline
// - ไฟล์ภาพ/ไอคอน/ปก/ข้อมูลเกม (/icons /covers /games/<เกม>/...): cache-first
// - /api/* /auth/* /admin: ไม่แตะเลย (ไม่แคช ไม่ respondWith)
// - เกมที่เล่นในเครื่องได้ (OFFLINE_PACKS): เปิดหน้าเกมครั้งแรก = เก็บไฟล์ของเกมทั้งชุดไว้เล่นออฟไลน์
const V = "__BUILD__";
const PAGES = "bb-pages-" + V, ASSETS = "bb-assets-" + V;
const PRECACHE = __PRECACHE__;
const OFFLINE_PACKS = __PACKS__;
const OFFLINE_URL = "/offline";

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(PAGES);
    await Promise.all(PRECACHE.map(async u => { try { const r = await fetch(u, { cache: "reload" }); if (r.ok) await c.put(u, await clean(r)); } catch (err) { } }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("bb-") && k !== PAGES && k !== ASSETS) await caches.delete(k);
    if (self.registration.navigationPreload) try { await self.registration.navigationPreload.enable(); } catch (err) { }
    await self.clients.claim();
  })());
});

// หน้าที่ได้จากการ redirect ใช้ตอบ navigation ไม่ได้ (Chrome ปฏิเสธ) → สร้าง Response ใหม่
async function clean(r) {
  if (!r.redirected) return r;
  return new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers });
}
// คีย์แคชหน้า: path (ไม่มี .html / ไม่มี / ท้าย) + ?lang= เท่านั้น (?room= ?source= ไม่ทำให้แคชแตก)
function pageKey(url) {
  let p = url.pathname.replace(/\.html$/, "").replace(/\/+$/, "") || "/";
  if (p === "/index") p = "/";
  const l = url.searchParams.get("lang");
  return p + (l === "en" || l === "th" ? "?lang=" + l : "");
}
const SKIP = /^\/(api|auth)\/|^\/admin(\.html)?\/?$|^\/sw\.js$|^\/_/;
const ASSET = /^\/(icons|covers|daily)\/|^\/games\/[^/]+\/.+|\.(png|jpe?g|webp|svg|ico|woff2?|webmanifest)$/i;

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || SKIP.test(url.pathname)) return;
  if (req.mode === "navigate") return e.respondWith(page(e, url));
  if (ASSET.test(url.pathname)) return e.respondWith(asset(req));
});

async function page(e, url) {
  const key = pageKey(url);
  try {
    const r = (await e.preloadResponse) || await fetch(e.request);
    const cc = r.headers.get("cache-control") || "";
    if (r.ok && r.type === "basic" && !/no-store/.test(cc) && /text\/html/.test(r.headers.get("content-type") || "")) {
      const copy = r.clone();
      e.waitUntil((async () => {
        await (await caches.open(PAGES)).put(key, await clean(copy));
        const pack = OFFLINE_PACKS[key.split("?")[0]];
        if (pack) await warm(pack);
      })());
    }
    return r;
  } catch (err) {
    const c = await caches.open(PAGES);
    return (await c.match(key)) || (await c.match(key.split("?")[0])) || (await c.match(OFFLINE_URL)) ||
      new Response("Offline", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
}
// ไฟล์ภาพ/ข้อมูล: ตรง URL (รวม ?v=) ก่อน → ไม่มีก็โหลดจากเน็ต → ออฟไลน์ค่อยใช้ไฟล์ชื่อเดียวกันที่ ?v ต่างกัน
// (11 พ.ย. 2569: เดิมจับคู่แบบไม่สน ?v ตั้งแต่แรก → ไพ่ชุดเก่าที่ค้างในแคชถูกส่งแทนชุดใหม่ แม้หน้าเกมขอ ?v ใหม่)
async function asset(req) {
  const c = await caches.open(ASSETS);
  const hit = await c.match(req);
  if (hit) return hit;
  try {
    const r = await fetch(req);
    if (r.ok && r.type === "basic") c.put(req, r.clone()).catch(() => { });
    return r;
  } catch (err) {
    const old = await c.match(req, { ignoreSearch: true });
    if (old) return old;
    throw err;
  }
}
// เก็บไฟล์ของเกมที่เล่นออฟไลน์ได้ (เฉพาะที่ยังไม่มีในแคช) · cache: "no-cache" = เช็กกับเซิร์ฟเวอร์ก่อน ไม่เอาไฟล์เก่าในแคชเบราว์เซอร์ (ไพ่ชุดเก่าค้าง 7 วัน)
async function warm(list) {
  const c = await caches.open(ASSETS);
  await Promise.all(list.map(async u => { try { if (!(await c.match(u))) { const r = await fetch(u, { cache: "no-cache" }); if (r.ok) await c.put(u, r); } } catch (err) { } }));
}
