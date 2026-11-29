// OF!İŞ service worker: çevrimdışı oynanabilsin.
// Sayfa (index.html) önce ağdan (güncelleme gelsin), yoksa önbellekten; diğer her şey (adı hash'li JS, atlas, font)
// önce önbellekten. Önbellek adı değişince eski önbellek silinir.
const CACHE = 'ofis-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
const put = (req, res) => {
  if (res.ok) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
};
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => put(req, res))
        .catch(() => caches.match(req).then((m) => m || caches.match('./'))),
    );
    return;
  }
  e.respondWith(caches.match(req).then((m) => m || fetch(req).then((res) => put(req, res))));
});
