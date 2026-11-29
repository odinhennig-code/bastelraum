/* Bastelraum OS – funktioniert auch ohne Internet (z. B. auf dem Weihnachtsmarkt).
   Seiten: erst Netz, sonst gespeicherte Kopie. Bilder/Schriften: gespeicherte Kopie zuerst. */
const CACHE = 'bastelraum-v2';
const CORE = ['./', './index.html', './luigi.webp', './luigi.json', './icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('bastelraum-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$|(commons|upload)\.wikimedia\.org$/.test(url.hostname);
  if (!same && !font) return;                       // Radio, ntfy, KI usw. nie anfassen
  if (same && /version\.json$|app\.json$/.test(url.pathname)) return;   // Update-Prüfung immer live
  const isPage = req.mode === 'navigate' || /\.html$|\/$/.test(url.pathname);
  if (isPage) {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(url.pathname.endsWith('/') ? './' : url.pathname, cp)); } return r; })
      .catch(() => caches.match(url.pathname, { ignoreSearch: true }).then((m) => m || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((m) => m || fetch(req).then((r) => { if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return r; })));
});
