// Service Worker: macht die App offline nutzbar und zeigt Push-Erinnerungen an.
importScripts('push-config.js');
const VERSION = 'lernbox-v29';
const SHELL = [
  './', 'index.html', 'style.css', 'manifest.webmanifest', 'push-config.js',
  'js/app.js', 'js/store.js', 'js/srs.js', 'js/mathgen.js', 'js/ocr.js', 'js/tabelle.js', 'js/sprache.js', 'js/konto.js', 'js/lehrplan.js', 'js/plan.js', 'js/pad.js', 'js/faecher.js', 'js/erklaerung.js', 'js/speech.js', 'js/wiki.js', 'js/sync.js', 'js/konjugation.js', 'js/zeitstrahl.js', 'js/challenges.js', 'js/pet.js', 'js/sound.js', 'js/advent.js', 'js/beschriften.js', 'js/unterlagen.js', 'js/uebungen.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== 'lernbox-cdn').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // Online: immer die neueste Version holen. Offline: aus dem Speicher.
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
  } else if (url.hostname === 'cdn.jsdelivr.net') {
    // Texterkennung: einmal laden, dann aus dem Speicher
    e.respondWith(caches.open('lernbox-cdn').then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
  }
});

// ---------- Push-Erinnerungen ----------
async function deviceId(endpoint) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
}
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let m = { title: '📚 Lernbox', body: 'Zeit für ein paar Minuten Lernen!', url: '#/' };
    try {
      const sub = await self.registration.pushManager.getSubscription(), cfg = self.LERNBOX_PUSH || {};
      if (sub && cfg.url) {
        const r = await fetch(`${cfg.url}/last?id=${await deviceId(sub.endpoint)}`, { cache: 'no-store' });
        if (r.ok) { const j = await r.json(); if (j.title) m = { ...m, ...j }; }
      }
    } catch (err) { /* dann eben die allgemeine Erinnerung */ }
    await self.registration.showNotification(m.title, { body: m.body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'lernbox', data: { url: m.url } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL('./' + (e.notification.data?.url || '#/'), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) { c.navigate?.(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
