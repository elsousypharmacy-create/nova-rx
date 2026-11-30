// NOVA Delivery service worker: the app shell opens without network; /api is always live (never cached).
const CACHE = 'nova-delivery-v3';
const SHELL = ['/delivery/', '/delivery/index.html', '/delivery/app.js', '/delivery/app.css', '/delivery/manifest.webmanifest', '/delivery/logo-mark.png', '/delivery/favicon-32.png', '/fonts/cairo.woff'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('nova-delivery-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !(u.pathname.startsWith('/delivery/') || u.pathname === '/fonts/cairo.woff')) return;
  // shell: network first (fresh code when online), cache when offline
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request).then((r) => r || caches.match('/delivery/index.html'))));
});
// Web Push (RFC 8030): the server sends generic text only (no customer data); a tap opens the right tab.
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { /* generic notification below */ }
  e.waitUntil(self.registration.showNotification(d.title || 'NOVA Delivery', { body: d.body || '', tag: d.tag || 'dlv', renotify: true, lang: 'ar', dir: 'rtl',
    icon: '/delivery/icon-192.png', badge: '/delivery/favicon-32.png', data: { url: typeof d.url === 'string' && d.url.startsWith('/delivery/') ? d.url : '/delivery/' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/delivery/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.includes('/delivery/') && 'focus' in c) { c.postMessage({ type: 'dlv-open', url }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
