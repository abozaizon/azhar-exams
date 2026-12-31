const CACHE_NAME = "azhar-exams-pwa-2027-qur-f43f44560dc5-db-4c4aa2-tidy-db-821c19-ux1-ux2-ux3-ux4-ux5-db-6193a6-ux6-db-29f73c-contact1-ux7-seo1-pred1-db-db56ba-db-82806d-db-6a46a1-db-47296f-db-bf4636-db-42e20b-db-c337cf-db-d9e5d2-db-51ff85-db-80d6f9-db-8b7bfd-map1-db-27b460-db-1b39b5-db-ae1517-db-c7381c-db-ba1e21-db-dda04b-db-a449f6-qb2-fb1-social2-db-c782e8-db-777f92-db-a96aa8-db-246368-db-1b6062-db-f4a19e-db-a1e723-db-c976c0-db-c69e4c-db-ee3af8-db-aba4d7-db-b9d849-db-5672fe-db-5d8cf3";
const CORE_ASSETS = [
  "./database/expected-exams-2027.json",
  "./predicted-exams.html",
  "./assets/loading-screen.js",
  "./",
  "./index.html",
  "./exams.html",
  "./exams/runner.html",
  "./certificate.html",
  "./assets/certificate-upgrade.js",
  "./game.html",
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
  "./assets/azhar-official-duration.js",
  "./assets/app.js",
  "./assets/modern-core.js",
  "./assets/exams-data.js",
  "./assets/lazy-db-loader.js",
  "./assets/schedule-data.js",
  "./database/azhar-schedules-2027.json",
  "./database/azhar-schedules-missing-grades-template-2027.json",
  "./assets/schedule-detailed.css",
  "./assets/schedule-detailed.js",
  "./assets/extra-data.js",
  "./assets/extra.js",
  "./assets/grade-hub.js",
  "./assets/grade-lock.js",
  "./assets/grade-axis-nav.js",
  "./assets/labs.js",
  "./assets/stats.js",
  "./assets/suggestions.js",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/expected-runner.js",
];

async function toCleanCacheResponse(res) {
  if (!res || !res.redirected) return res;
  const headers = new Headers(res.headers);
  headers.delete("content-encoding");
  headers.delete("content-length");
  const body = await res.blob();
  return new Response(body, {
    status: res.status,
    statusText: res.statusText,
    headers
  });
}

async function cacheCoreAsset(cache, rawUrl) {
  try {
    const res = await fetch(rawUrl, { cache: "no-cache" });
    if (!res || res.status !== 200 || res.type !== "basic") return;
    if (res.redirected && res.url && new URL(res.url).origin !== self.location.origin) return;
    const cleanRes = await toCleanCacheResponse(res);
    const targetUrl = res.redirected && res.url ? res.url : rawUrl;
    if (targetUrl !== rawUrl) {
      await cache.put(targetUrl, cleanRes.clone());
      await cache.put(rawUrl, cleanRes);
    } else {
      await cache.put(rawUrl, cleanRes);
    }
  } catch (e) {}
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((url) => cacheCoreAsset(cache, url))))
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
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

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
        if (
          res &&
          res.status === 200 &&
          !res.redirected &&
          res.type === "basic" &&
          url.origin === self.location.origin
        ) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(async () => {
        const exact = await caches.match(req);
        if (exact) return exact;
        if (req.mode === "navigate" && url.origin === self.location.origin) {
          const byPath = await caches.match(url.pathname, { ignoreSearch: true });
          if (byPath) return byPath;
          const cleanPath = url.pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
          if (cleanPath && cleanPath !== url.pathname) {
            const byClean = await caches.match(cleanPath, { ignoreSearch: true });
            if (byClean) return byClean;
          }
          const home = await caches.match("./");
          if (home) return home;
        }
        return Response.error();
      })
  );
});
