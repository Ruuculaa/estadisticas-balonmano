// Service worker minimo: cachea los archivos de la app (HTML/CSS/JS/iconos) para que cargue
// mas rapido y de forma mas fiable. Nunca cachea Firestore ni ninguna llamada a una API:
// solo se activa para peticiones al propio dominio de la app.
const CACHE_NAME = 'balonmano-stats-multiclub-v11';
const APP_SHELL = [
  '/',
  '/index.html',
  '/css/style.css',
  '/css/extras.css',
  '/js/app-core.js',
  '/js/app-stats.js',
  '/js/app-clock.js',
  '/js/app-views.js',
  '/js/app-auth.js',
  '/assets/favicon.png',
  '/assets/apple-touch-icon.png',
  '/manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Estrategia "primero la red": siempre se intenta descargar la versión más reciente de la app.
// Solo si no hay conexión (o tarda más de 4 s) se usa la copia guardada. Así nadie se queda
// con una versión antigua mezclada con la nueva.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await Promise.race([
        fetch(event.request, { cache: 'no-cache' }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 4000)),
      ]);
      if (response && response.status === 200) {
        cache.put(event.request, response.clone());
      }
      return response;
    } catch (e) {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      throw e;
    }
  })());
});
