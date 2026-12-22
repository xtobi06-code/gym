/* Hält die App-Dateien vor, damit sie im Studio auch ohne Netz startet.
   Gestartet wird immer sofort aus dem Vorrat. Eine neue Fassung (neue VORRAT-Nummer) lädt im Hintergrund
   komplett und löst die alte erst dann ab, damit nie Dateien aus zwei Fassungen gemischt werden. */
const VORRAT = 'gym-v54';
const BILDER = 'gym-bilder';
const DATEIEN = ['./', 'gym.css', 'manifest.json', 'daten/uebungen.json', 'icons/gym-180.png', 'icons/gym-512.png',
  'js/util.js', 'js/store.js', 'js/bibliothek.js', 'js/sync.js', 'js/blatt.js', 'js/satz.js', 'js/live.js', 'js/plan.js', 'js/studio.js', 'js/info.js', 'js/fortschritt.js', 'js/mehr.js', 'js/vorlage.js', 'js/sortier.js', 'js/wisch.js', 'js/main.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VORRAT).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('gym-') && k !== VORRAT && k !== BILDER).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  // Übungsbilder und Anleitungen: einmal geladen, danach aus dem Vorrat, auch ohne Netz
  if (e.request.method === 'GET' && (u.hostname === 'cdn.jsdelivr.net')) {
    e.respondWith(caches.open(BILDER).then(async (c) => (await c.match(e.request)) || fetch(e.request).then((r) => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; })));
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // GitHub-Abgleich geht immer direkt ins Netz
  e.respondWith((async () => {
    const c = await caches.open(VORRAT);
    const alt = await c.match(e.request, { ignoreSearch: true });
    if (alt) return alt;
    const r = await fetch(e.request, { cache: 'no-cache' });
    if (r.ok) c.put(e.request, r.clone());
    return r;
  })());
});
