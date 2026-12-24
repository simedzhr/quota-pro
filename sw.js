const CACHE_NAME = 'quota-pro-v2';
const FB = 'https://www.gstatic.com/firebasejs/12.19.0/';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  FB + 'firebase-app.js',
  FB + 'firebase-auth.js',
  FB + 'firebase-firestore.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

const keep = (request, response) => {
  if (response.ok) {
    const copy = response.clone();
    caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
  }
  return response;
};

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  // SDK files never change for a given version: cache first
  if (req.url.startsWith(FB)) {
    event.respondWith(caches.match(req).then((c) => c || fetch(req).then((r) => keep(req, r))));
    return;
  }
  // Never touch database / login traffic
  if (new URL(req.url).origin !== self.location.origin) return;
  // App files: network first so updates arrive, cache when offline
  event.respondWith(
    fetch(req).then((r) => keep(req, r))
      .catch(() => caches.match(req).then((c) => c || caches.match('./index.html')))
  );
});
