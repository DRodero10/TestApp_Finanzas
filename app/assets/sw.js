'use strict';
// Lets the iPhone version open without connection. Network first, so a new version arrives as soon as there is
// connection; the cached copy is used when offline. The data is not here: it lives in the phone's localStorage.
const CACHE = 'finanzas-v16';
const FILES = ['./', './index.html', './style.css?v=3.4', './app.js?v=3.4', './logos.js?v=3.4', './rapido.js?v=3.4', './manifest.webmanifest', './icon-bloques-180.png', './icon-bloques-192.png', './icon-bloques-512.png', './icon-bloques-maskable-512.png'];

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser cache (GitHub Pages: max-age=600), so no file of an older version is stored.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(url => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    // no-cache: always ask the server whether there is a newer version, instead of trusting the browser cache.
    fetch(new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }))
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      // Only this version's cache: an older one must never answer.
      .catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || c.match('./index.html'))))
  );
});
