/* =========================================================================
   Service Worker - Buku Tamu Digital
   Menyimpan "kerangka aplikasi" (HTML/CSS/JS/ikon) agar aplikasi bisa
   dibuka saat offline. Permintaan data ke Google Apps Script TIDAK
   di-cache di sini (ditangani cache lokal di dalam aplikasi).
   ========================================================================= */

var CACHE_NAME = 'bukutamu-v1';
var APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(APP_SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE_NAME ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;

  // Hanya tangani permintaan GET dari domain sendiri.
  // Permintaan ke Google Apps Script (domain lain) dibiarkan lewat begitu saja.
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Strategi: jaringan dulu, bila gagal pakai cache (offline).
  event.respondWith(
    fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        return cached || caches.match('./index.html');
      });
    })
  );
});
