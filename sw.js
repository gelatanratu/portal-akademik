/* Service worker: aset statis cache-dulu + segarkan di latar; halaman jaringan-dulu dengan cadangan offline.
   Permintaan ke Google Apps Script (data) TIDAK PERNAH di-cache di sini. Naikkan VERSI setiap rilis. */
var VERSI = 'portal-akademik-v1.2.1';
var ASET = ['./', './index.html', './css/style.css?v=1.2.1', './js/config.js?v=1.2.1', './js/ikon.js?v=1.2.1', './js/inti.js?v=1.2.1',
  './js/halaman.js?v=1.2.1', './js/admin.js?v=1.2.1', './js/qr.js?v=1.2.1', './font/inter.woff2', './font/jakarta.woff2', './font/caveat.woff2', './manifest.json', './ikon/icon-192.png', './ikon/icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET).catch(function () { }); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) { return Promise.all(keys.map(function (k) { if (k !== VERSI) return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (/script\.google(usercontent)?\.com$/.test(url.hostname) || url.hostname.indexOf('googleapis.com') >= 0 || url.hostname === 'accounts.google.com') return;   // data & login: selalu jaringan
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put('./index.html', salin); }); return r; })
      .catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    var jaringan = fetch(req).then(function (r) { if (r && r.ok) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, salin); }); } return r; }).catch(function () { return hit; });
    return hit || jaringan;
  }));
});
