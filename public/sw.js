/* QuoraLite service worker — offline support for the static app shell.
 *
 * Strategy:
 *  - Navigations: network-first (fresh HTML after each deploy), falling
 *    back to the cached shell when offline.
 *  - Same-origin static assets (hashed JS/CSS, icons, manifest):
 *    cache-first with runtime caching, so the app works offline after
 *    the first visit.
 *  - Versioned cache name: bump CACHE_VERSION on breaking changes; old
 *    caches are deleted on activate. skipWaiting + clients.claim make
 *    updates take over promptly without trapping users on a stale build,
 *    while network-first navigations guarantee fresh HTML when online.
 * All paths are relative to the service worker scope, so this works from
 * the GitHub Pages subpath (/qa-community-website/) and any static host.
 */
const CACHE_VERSION = 'quoralite-v2';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // never cache cross-origin

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put('./index.html', copy));
          return response;
        })
        .catch(() =>
          caches.match('./index.html').then(
            (cached) =>
              cached ||
              new Response(
                '<!doctype html><title>QuoraLite offline</title><p>You are offline and QuoraLite has not been cached yet. Reconnect once to enable offline use.</p>',
                { headers: { 'Content-Type': 'text/html' } },
              ),
          ),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
