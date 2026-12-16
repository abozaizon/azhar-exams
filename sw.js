const CACHE_NAME = "azhar-exams-pwa-2027-ui-v6";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./exams.html",
  "./exams/runner.html",
  "./review.html",
  "./mistakes.html",
  "./game.html",
  "./schedule.html",
  "./resources.html",
  "./prep3-social-2027.html",
  "./404.html",
  "./manifest.webmanifest",
  "./assets/style.css",
  "./assets/grade-hub.css",
  "./assets/modern-enhancements.css",
  "./assets/app.js",
  "./assets/modern-core.js",
  "./assets/exams-data.js",
  "./assets/extra-data.js",
  "./assets/extra.js",
  "./assets/grade-hub.js",
  "./assets/labs.js",
  "./assets/stats.js",
  "./assets/suggestions.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((u) => cache.add(u))))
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
  if (url.hostname.includes("script.google.com") || url.hostname.includes("googleusercontent.com")) return;

  // Network-First: يجلب التحديثات الجديدة فوراً ويعود للكاش عند انقطاع الإنترنت
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || Response.error()))
  );
});
