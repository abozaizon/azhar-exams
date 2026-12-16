const CACHE_NAME = "azhar-exams-pwa-2027-lazydb-v26";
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
  "./manifest.webmanifest",
  "./assets/style.css",
  "./assets/modern-enhancements.css",
  "./assets/grade-hub.css",
  "./assets/lazy-db-loader.js",
  "./database/grades/grades-index.json",
  "./assets/app.js",
  "./assets/labs.js",
  "./assets/modern-core.js",
  "./assets/grade-hub.js",
  "./assets/grade-lock.js",
  "./assets/exams-data.js",
  "./assets/stats.js",
  "./assets/suggestions.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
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

  // Network-First للملفات البرمجية والصفحات لضمان وصول التحديثات فوراً مع دعم العمل دون إنترنت
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
