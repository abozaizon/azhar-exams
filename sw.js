const CACHE_NAME = "azhar-exams-pwa-2027-pro-v18";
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
  "./database/db-manifest.json",
  "./assets/style.css?v=2027pro12",
  "./assets/grade-hub.css?v=2027pro12",
  "./assets/modern-enhancements.css?v=2027pro12",
  "./assets/app.js",
  "./assets/modern-core.js",
  "./assets/exams-data.js",
  "./assets/azhar-relational-db.js?v=69ac0716fde2",
  "./assets/extra-data.js",
  "./assets/extra.js",
  "./assets/grade-hub.js",
  "./assets/labs.js",
  "./assets/schedule-data.js",
  "./assets/stats.js",
  "./assets/suggestions.js"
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
