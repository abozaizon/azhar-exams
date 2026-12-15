// Service Worker — بوابة اختبارات الأزهر الشريف 2026/2027
const CACHE_NAME = "azhar-portal-v2027-fix2";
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
  "./assets/grade-hub.css",
  "./assets/modern-enhancements.css",
  "./assets/app.js",
  "./assets/modern-core.js",
  "./assets/exams-data.js",
  "./assets/azhar-portal-v2027-fix2.js",
  "./assets/schedule-data.js",
  "./assets/extra-data.js",
  "./assets/extra.js",
  "./assets/grade-hub.js",
  "./assets/labs.js",
  "./assets/stats.js",
  "./assets/suggestions.js",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/og-banner-v2.png",
  "./assets/bank/prim1.js",
  "./assets/bank/prim2.js",
  "./assets/bank/prim3.js",
  "./assets/bank/prim4.js",
  "./assets/bank/prim5.js",
  "./assets/bank/prim6.js",
  "./assets/bank/prep1.js",
  "./assets/bank/prep2.js",
  "./assets/bank/prep3.js",
  "./assets/bank/sec1.js",
  "./assets/bank/sec2_sci.js",
  "./assets/bank/sec2_art.js",
  "./assets/bank/sec3_sci.js",
  "./assets/bank/sec3_art.js"
];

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

  if (
    url.hostname.includes("script.google.com") ||
    url.hostname.includes("googleusercontent.com") ||
    url.hostname.includes("docs.google.com")
  ) {
    return;
  }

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
