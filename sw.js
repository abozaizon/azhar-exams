const CACHE_NAME = "azhar-exams-pwa-2027-unified-9a313776fea5";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./exams.html",
  "./review.html",
  "./schedule.html",
  "./resources.html",
  "./game.html",
  "./mistakes.html",
  "./exams/runner.html",
  "./database/db-manifest.json",
  "./assets/style.css",
  "./assets/modern-enhancements.css",
  "./assets/app.js",
  "./assets/exams-data.js",
  "./assets/azhar-relational-db.js?v=9a313776fea5",
  "./assets/stats.js",
  "./assets/suggestions.js",
  "./assets/modern-core.js",
  "./manifest.webmanifest"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url)))
    )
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
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
