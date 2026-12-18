const CACHE_NAME = "azhar-exams-pwa-2027-loading-screen-v2";
const CORE_ASSETS = [
  "./assets/loading-screen.js",
  "./",
  "./index.html",
  "./exams.html",
  "./exams/runner.html",
  "./certificate.html",
  "./assets/certificate-upgrade.js",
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
  "./privacy.html",
  "./manifest.webmanifest",
  "./exam-specs-2027.json",
  "./database/grades/grades-index.json",
  "./assets/style.css",
  "./assets/modern-enhancements.css",
  "./assets/grade-hub.css",
  "./assets/app.js",
  "./assets/modern-core.js",
  "./assets/exams-data.js",
  "./assets/lazy-db-loader.js",
  "./assets/schedule-data.js",
  "./assets/extra-data.js",
  "./assets/extra.js",
  "./assets/grade-hub.js",
  "./assets/grade-lock.js",
  "./assets/grade-axis-nav.js",
  "./assets/labs.js",
  "./assets/stats.js",
  "./assets/suggestions.js",
  "./assets/logo.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png"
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
