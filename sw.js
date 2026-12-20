// האפליקציה נפתחת גם בלי קליטה. עם קליטה, תמיד נטענת הגרסה החדשה.
const CACHE = 'workout-v1';
const FILES = ['./', 'manifest.webmanifest', 'apps-script.gs', 'icons/icon-192.png', 'icons/apple-touch-icon.png',
  ...['400', '500', '700'].flatMap(w => [`fonts/heebo-hebrew-${w}-normal.woff2`, `fonts/heebo-latin-${w}-normal.woff2`]),
  'fonts/karantina-hebrew-700-normal.woff2', 'fonts/karantina-latin-700-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(x => x.startsWith('workout-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(r, { ignoreSearch: true });
    const net = fetch(r).then(x => { if (x.ok) c.put(r, x.clone()); return x; });
    if (!hit) return net;
    net.catch(() => {});
    if (r.mode !== 'navigate') return hit;
    return Promise.race([net.catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 2500))]);
  })());
});
