// Newest copy if there's a signal, last copy if there isn't.
const C = 'smallhours';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const kept = () => caches.match(e.request, { ignoreSearch: true });
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request.url.split('?')[0], k))); } return r; }, async err => { const r = await kept(); if (r) return r; throw err; }));
});
