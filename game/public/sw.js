// OF!İŞ service worker: çevrimdışı oynanabilsin.
// Adı hash'li dosyalar (Vite çıktısı: index-AbC123xy.js, hit-4fZDZDwS.wav, font) değişmez → önce önbellekten.
// Adı sabit olanlar (sayfa, sprite atlası, ikonlar, ses) önce ağdan, ağ yoksa önbellekten: yeni çizim/ikon
// telefona hemen gelsin (2026-11-30: atlas önce önbellekten geliyordu, eski Pınar görünüyordu).
// Önbellek adı değişince eski önbellek silinir.
const CACHE = 'ofis-v3';
const HASHED = /-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/;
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
  if (HASHED.test(new URL(req.url).pathname)) {
    e.respondWith(caches.match(req).then((m) => m || fetch(req).then((res) => put(req, res))));
    return;
  }
  e.respondWith(
    fetch(req)
      .then((res) => put(req, res))
      .catch(() =>
        caches.match(req).then((m) => m || (req.mode === 'navigate' ? caches.match('./') : Response.error())),
      ),
  );
});
