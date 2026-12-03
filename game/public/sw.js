// OF!İŞ service worker: çevrimdışı oynanabilsin.
// Adı hash'li dosyalar (Vite çıktısı: index-AbC123xy.js, hit-4fZDZDwS.wav, font) değişmez → önce önbellekten.
// Adı sabit olanlar (sayfa, sprite atlası, ikonlar, ses) önce ağdan, ağ yoksa önbellekten: yeni çizim/ikon
// telefona hemen gelsin (2026-11-30: atlas önce önbellekten geliyordu, eski Pınar görünüyordu).
// Önbellek adı değişince eski önbellek silinir.
// T21 (yeni sürüm bildirimi, platform/update.ts): adı sabit dosyalar ağdan `no-cache` ile istenir (tarayıcının HTTP
// önbelleği eski index.html'i 10 dk tutup yeni sürümü saklamasın; 304 ile ucuz). version.json hiç önbelleğe girmez.
// Sayfa "Yenile"de bekleyen worker'a SKIP_WAITING yollar.
const CACHE = 'ofis-v3';
const HASHED = /-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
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
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/version.json')) return; // tarayıcıya bırak (sayfa no-store ister)
  if (HASHED.test(url.pathname)) {
    e.respondWith(caches.match(req).then((m) => m || fetch(req).then((res) => put(req, res))));
    return;
  }
  // sayfa isteği (mode: navigate) init ile kopyalanamaz → adresle iste; yönlendirilmiş yanıt sayfaya verilemez
  // (redirect modu 'manual') → o durumda isteğin kendisiyle
  e.respondWith(
    fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then((res) => (res.redirected ? fetch(req) : res))
      .then((res) => put(req, res))
      .catch(() =>
        caches.match(req).then((m) => m || (req.mode === 'navigate' ? caches.match('./') : Response.error())),
      ),
  );
});
