// Red primero y copia local de respaldo: se actualiza sola y abre sin internet.
self.addEventListener('install', e => e.waitUntil(caches.open('percha').then(c => c.addAll(['./', 'index.html', 'app.js', 'logic.js', 'manifest.webmanifest', 'icon.png?v=3']))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open('percha').then(c => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request)));
});
