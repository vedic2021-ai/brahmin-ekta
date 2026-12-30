/* BRAHMIN EKTA v4.0.0 Service Worker — True PWA Offline Shell & Caching (Zero-Cost Static Assets) */
const CACHE_NAME = "brahmin-ekta-v4.0.0";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/styles.css",
  "./js/config.js",
  "./js/firebase-config.js",
  "./js/app.js",
  "./js/data/india-locations.js",
  "./js/data/seed.js",
  "./js/utils/crypto.js",
  "./js/utils/qr.js",
  "./js/utils/docs.js",
  "./js/utils/media.js",
  "./js/services/store.js",
  "./js/services/firebase-adapter.js",
  "./js/components/icons.js",
  "./js/components/ui.js",
  "./js/components/charts.js",
  "./js/screens/auth.js",
  "./js/screens/home.js",
  "./js/screens/profile.js",
  "./js/screens/cards.js",
  "./js/screens/leaders.js",
  "./js/screens/reports.js",
  "./js/admin/admin.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon.png",
  "./assets/emblem-round.png",
  "./assets/banner-hero.jpg",
  "./assets/banner-education.jpg",
  "./assets/banner-unity.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL).catch(() => Promise.resolve()))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put("./index.html", clone));
          return res;
        })
        .catch(() => caches.match("./index.html") || caches.match("./"))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const net = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || net;
    })
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
