const CACHE_NAME = "azhar-exams-pwa-2027-v2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./exams.html",
  "./exams/runner.html",
  "./game.html",
  "./mistakes.html",
  "./review.html",
  "./schedule.html",
  "./resources.html",
  "./prep3-social-2027.html",
  "./404.html",
  "./manifest.webmanifest",
  "./exam-specs-2027.json",
  "./assets/style.css",
  "./assets/modern-enhancements.css",
  "./assets/grade-hub.css",
  "./assets/app.js",
  "./assets/modern-core.js",
  "./assets/exams-data.js",
  "./assets/extra-data.js",
  "./assets/extra.js",
  "./assets/grade-hub.js",
  "./assets/labs.js",
  "./assets/stats.js",
  "./assets/suggestions.js",
  "./assets/og-banner-v2.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // إبقاء طلبات Google Apps Script (عداد الزوار والمقترحات) حية عبر الشبكة دائماً
  if (url.hostname.includes("script.google.com") || url.hostname.includes("googleusercontent.com")) {
    return;
  }

  // استراتيجية Stale-While-Revalidate للأصول وبنوك الأسئلة لتسريع الفتح والعمل دون إنترنت
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
