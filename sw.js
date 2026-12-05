// App shell cache; weather data always goes to the network (handled in app.js).
const CACHE = 'laste-v2';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'parse.js', 'manifest.webmanifest',
  'vendor/uPlot.iife.min.js', 'vendor/uPlot.min.css', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Network-first for same-origin files (so updates arrive), falling back to cache offline.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }) // revalidate, bypass GitHub Pages max-age=600
      .then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
