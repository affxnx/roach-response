'use strict';
// Increment the app version here for every release, including static asset changes.
// Leave an active test on its original build until all tabs using it close.
const prefix = 'roach-response:' + self.registration.scope + ':';
const cacheName = prefix + '1.0.0';
const base = self.registration.scope;
const urls = ['index.html', 'style.css', 'app.js', 'protocol.js', 'specimen.svg',
  'mark.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest',
  'THIRD-PARTY-NOTICES.txt'].map(path => new URL(path, base).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(urls.map(url => new Request(url, { cache:'reload' })))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = url.hash = '';
  const href = url.href === base ? urls[0] : url.href;
  if (!urls.includes(href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(href)) || fetch(event.request);
  })());
});
