/* AM OS — trabajador de servicio: deja la app instalable y disponible sin conexión.
   Red primero para tener siempre la última versión; si no hay red, usa la copia guardada. */
const CACHE = 'am-os-v20';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)); return res; }).catch(() => caches.match(r).then((m) => m || caches.match('./index.html'))));
});

/* Avisos: muestra la notificación que manda el servidor y abre la app en la pantalla indicada al tocarla. */
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch (x) { d = { title: 'AM OS', body: e.data ? e.data.text() : '' }; }
  const jobs = [self.registration.showNotification(d.title || 'AM OS', { body: d.body || '', icon: 'icons/icon-192.png', tag: d.tag || 'am-os', data: { url: d.url || './' } })];
  if (d.badge && navigator.setAppBadge) jobs.push(navigator.setAppBadge(d.badge).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const u = (e.notification.data || {}).url || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { for (const c of cs) { if ('focus' in c) { if (c.navigate) c.navigate(u).catch(() => {}); return c.focus(); } } return self.clients.openWindow(u); }));
});
