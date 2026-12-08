/* Keboon Directory — service worker
   Scope-relative on purpose: the same file works at / , /app/ or a GitHub Pages
   project path, because every URL is resolved against registration.scope. */

const VERSION = 'keboon-v1';
const SHELL = [
  './',
  './index.html',
  './offline.html',
  './styles/main.css',
  './scripts/pwa.js',
  './manifest.webmanifest',
  './assets/images/logo.png',
  './assets/images/logo-writing.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
];

const abs = (p) => new URL(p, self.registration.scope).toString();
const isApi = (url) =>
  url.hostname === 'script.google.com' || url.hostname === 'script.googleusercontent.com';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      // one missing file must not fail the whole install
      .then((cache) => Promise.allSettled(SHELL.map((p) => cache.add(abs(p)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return; // POSTs to Apps Script are never cached
  const url = new URL(request.url);
  if (url.protocol !== 'https:' && url.origin !== self.location.origin) return;

  // Backend: always live. A stale grower list is worse than an honest error.
  if (isApi(url)) {
    event.respondWith(
      fetch(request).catch(() =>
        new Response(
          JSON.stringify({ ok: false, error: { message: 'You are offline. Reconnect to load live data.' } }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );
    return;
  }

  // Pages: network first so a deploy shows immediately, cache as the safety net.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(request, copy)).catch(() => {});
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match(abs('./offline.html')) || Response.error();
        })
    );
    return;
  }

  // Static assets: serve from cache, refresh in the background.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(request, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
  }
});
