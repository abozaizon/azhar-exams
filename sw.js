// Service Worker — بوابة اختبارات الأزهر
// ملاحظة: غيّر رقم CACHE_NAME عند أي تعديل على الملفات حتى يحصل الزوار على النسخة الجديدة.
const CACHE_NAME = "azhar-exams-pwa-v2027-4-western-v2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./exams.html",
  "./exams/runner.html",
  "./exam.html",
  "./game.html",
  "./games-and-mistakes.html",
  "./mistakes.html",
  "./review.html",
  "./schedule.html",
  "./resources.html",
  "./preparatory.html",
  "./second-secondary-science.html",
  "./second-secondary-literary.html",
  "./languages-track.html",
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
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/og-banner-v2.png"
];

// التثبيت: نخزّن كل ملف على حدة، فلا يُفشل ملف واحد مفقود تثبيتَ بقية الملفات.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url))))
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

  // لا نتدخل في طلبات خدمات Google (المقترحات وعداد الزيارات)
  if (
    url.hostname.includes("script.google.com") ||
    url.hostname.includes("googleusercontent.com") ||
    url.hostname.includes("docs.google.com")
  ) {
    return;
  }

  // من الكاش أولاً مع تحديث الكاش في الخلفية (stale-while-revalidate)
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
        .catch(() => cached || Response.error());
      return cached || networkFetch;
    })
  );
});
