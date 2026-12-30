/* Intelligent Microapps · service worker: permite instalar el sitio y abrirlo rápido.
   Las páginas se piden siempre a internet primero, así los cambios se ven enseguida;
   si no hay conexión se usa la última copia guardada. */
const CACHE = 'im-v1';
const BASE = ['./', 'index.html', 'styles.css', 'app.js', 'config.js', 'assets/icono.png', 'assets/cubo.png', 'video/portada.jpg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.url.endsWith('.mp4')) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); } return res; }).catch(() => caches.match(r, {ignoreSearch: true}).then(m => m || caches.match('./'))));
});
