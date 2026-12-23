/**
 * Service Worker для офлайн-работы мультисправочника ГОСТ.
 * Использует относительные пути для совместимости с GitHub Pages (/locksmit/) и localhost (/).
 */
const CACHE_NAME = "gost-handbook-v2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./css/base.css",
  "./css/calculator.css",
  "./css/table.css",
  "./css/legend.css",
  "./css/roughness.css",
  "./css/grades.css",
  "./css/responsive.css",
  "./js/data.js",
  "./js/calc.js",
  "./js/state.js",
  "./js/svg.js",
  "./js/ui-calc.js",
  "./js/ui-table.js",
  "./js/modules/roughness.js",
  "./js/modules/ui-roughness.js",
  "./js/modules/grades.js",
  "./js/modules/ui-grades.js",
  "./js/modules/ui-fullscreen.js",
  "./js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // HTML / навигация: сначала сеть (чтобы обновления приходили сразу), при офлайне — кэш
  if (req.mode === "navigate" || req.destination === "document") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
    );
    return;
  }

  // Статика (CSS, JS, иконки, манифест): stale-while-revalidate
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.ok) {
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
