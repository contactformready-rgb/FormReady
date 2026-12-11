// FormReady offline support.
// The page itself: try the network first so weekly fact updates show up, fall back to the saved copy offline.
// Everything else (icons, pdf.js, fonts): use the saved copy if there is one.
const CACHE = 'formready-v3';
const CORE = ['/', '/manifest.webmanifest', '/icon-192.png', '/favicon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  const isPage = req.mode === 'navigate' || (same && (url.pathname === '/' || url.pathname.endsWith('.html') || url.pathname.endsWith('.css')));
  if (isPage) {
    // The app is saved as '/'; each guide page is saved under its own address, so one never replaces the other.
    // cache: 'no-cache' makes the browser re-check with the server, so updates show at once.
    const isApp = same && (url.pathname === '/' || url.pathname === '/index.html');
    const key = isApp ? '/' : url.origin + url.pathname;
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => {
      if (r.ok && same) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
      return r;
    }).catch(() => caches.match(key).then(hit => hit || caches.match('/'))));
    return;
  }
  const cacheable = url.origin === location.origin || url.hostname === 'cdnjs.cloudflare.com' ||
    url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!cacheable) return;
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});
