/* index.html/manifest/Navigationen network-first mit no-store, Icons cache-first.
   Bei JEDER Auslieferung CACHE_NAME hochzählen. */
const CACHE_NAME = 'indienreise-v8';
/* PDF-Betrachter (pdf.js) in eigenem Cache: bleibt bei App-Updates erhalten, nur bei neuer pdf.js-Version neu laden */
const LIB_CACHE = 'indienreise-lib-pdfjs-6.5.438';
const LIB_CORE = ['./lib/pdfjs/pdf.min.mjs', './lib/pdfjs/pdf.worker.min.mjs'];
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(Promise.all([
    caches.open(CACHE_NAME).then(c => c.addAll(CORE)).catch(() => {}),
    caches.open(LIB_CACHE).then(c => Promise.all(LIB_CORE.map(u => c.match(u).then(hit => hit || c.add(u))))).catch(() => {})
  ]));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME && k !== LIB_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
/* Navigationen per URL holen; Safari verweigert umgeleitete Antworten: neu verpacken. */
function freshFetch(url) {
  return fetch(url, { cache: 'no-store', credentials: 'same-origin' }).then(res =>
    res.redirected ? res.blob().then(b => new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers })) : res);
}
function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/lib/') >= 0) {
    e.respondWith(caches.open(LIB_CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) c.put(req, res.clone());
      return res;
    }))));
    return;
  }
  if (/\.png$/i.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(CACHE_NAME).then(c => c.put(req, cp)); }
      return res;
    })));
    return;
  }
  e.respondWith(
    Promise.race([freshFetch(url.href), timeout(4000)])
      .then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(CACHE_NAME).then(c => c.put(req, cp)); } return res; })
      .catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate'
          ? caches.match('./index.html').then(r => r || caches.match('./')) : Response.error()))
        .then(r => r || Response.error()))
  );
});
