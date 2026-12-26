const CACHE_NAME = 'ultima-cepa-v1';
const ARCHIVOS_CACHE = [
  './',
  './index.html',
  './dashboard.html',
  './ventas.html',
  './mermas.html',
  './clientes.html',
  './reportes.html',
  './app.js',
  './manifest.json'
];

// Instalar y cachear archivos estáticos
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ARCHIVOS_CACHE))
  );
  self.skipWaiting();
});

// Limpiar cachés viejos si actualizás la versión
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Estrategia: primero red, si falla usar caché (evita ver datos viejos cuando hay internet)
self.addEventListener('fetch', event => {
  // No cachear peticiones a Supabase
  if (event.request.url.includes('supabase.co')) return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});