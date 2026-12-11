importScripts('version.js');
/* Service worker StatObs Élèves – tout est mis en cache : l'app fonctionne sans réseau.
   Pour publier une mise à jour : changer VERSION ci-dessous. */
const VERSION = 'v'+APP_VERSION;
const CACHE = 'statobs-eleves-' + VERSION;

const CORE = ['version.js','footer.js','portail-barre.js','biblio-qr.js','nouveautes.js','nouveautes.json',
  './', 'index.html', 'panneau_saisie.html', 'statistiques.html',
  'statobs.css', 'statobs.js', 'eps-xlsx.js', 'statobs-bilan.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('statobs-eleves-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Cache d'abord, mise à jour en arrière-plan
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r && r.ok) cache.put(req, r.clone()); return r; }).catch(() => null);
    if (cached) { e.waitUntil(net); return cached; }
    const r = await net;
    if (r) return r;
    if (req.mode === 'navigate') { const fb = await cache.match('index.html'); if (fb) return fb; }
    return new Response('Hors ligne', { status: 503 });
  })());
});
