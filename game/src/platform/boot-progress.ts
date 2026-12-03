/**
 * Yükleme ekranı (index.html #boot, boyalı kapak; kart FO2) çubuğu: `--p` yüzdesi, gerçek ilerlemeye bağlı ama en az
 * `bootMinFor(...)` sürer. Gösterilen = min(gerçek, geçen / en az); yüzde tam sayı adımlarla.
 * index.html'deki küçük betik modül gelene kadar aynı hızla ilk dilimi doldurur (aynı kural, `window.__bootMin`);
 * sonrasını bu modül sürer (BootScene `bootDone` bekler).
 *
 * İlk açılış (kayıtta `seenOpening` yok) en az `BOOT_FIRST_MS` sürer ve dokunuş beklemeden parka geçer (kart FO4,
 * Cenk 2026-12-03: "5 saniye sürsün minimum", "sonra otomatik devam etsin"). Sonraki açılışlar eskisi gibi: en az
 * `BOOT_MIN_MS`, sonra "Devam için dokun".
 */
export const BOOT_MIN_MS = 1200;
/** ilk açılışta yükleme ekranının en kısa süresi (oyun daha hızlı yüklense de) */
export const BOOT_FIRST_MS = 5000;
/** yükleme ekranının en kısa süresi: açılışı görmüş oyuncu kısa, ilk açılış uzun (index.html betiği aynı kuralı izler) */
export const bootMinFor = (seenOpening: boolean) => (seenOpening ? BOOT_MIN_MS : BOOT_FIRST_MS);
/** ilk açılışta yükleme bitince dokunuş beklenmez, kendiliğinden geçer */
export const bootAutoFor = (seenOpening: boolean) => !seenOpening;
/** çubuk adımı: yüzde (CSS `--p`) */
export const BOOT_BAR_W = 100;

export function bootShown(real: number, elapsedMs: number, minMs = BOOT_MIN_MS): number {
  const r = Number.isFinite(real) ? real : 0,
    t = minMs > 0 ? elapsedMs / minMs : 1;
  return Math.max(0, Math.min(1, r, t));
}
/** dolgu yüzdesi (tam sayı, 0..100) */
export const bootFill = (shown: number, w = BOOT_BAR_W) => Math.floor(Math.max(0, Math.min(1, shown)) * w);

type BootWin = Window & { __bootReal?: number; __bootTook?: boolean; __bootMin?: number };
let real = 0.3,
  minMs = BOOT_MIN_MS,
  raf: ReturnType<typeof setTimeout> | 0 = 0,
  waiters: (() => void)[] = [];

/** en kısa süreyi ayarla (main.ts, kayıttan: `bootMinFor`); index.html betiğine de bildirilir */
export function setBootMin(ms: number) {
  minMs = Number.isFinite(ms) && ms >= 0 ? ms : BOOT_MIN_MS;
  if (typeof window !== 'undefined') (window as BootWin).__bootMin = minMs;
}
/** gerçek ilerleme (0..1): main.ts modül yüklendi, BootScene atlas/yazı tipleri. Geri gitmez. */
export function bootProgress(p: number) {
  real = Math.max(real, p);
  if (typeof document === 'undefined') return;
  const w = window as BootWin;
  w.__bootTook = true;
  if (!raf) raf = setTimeout(tick, 16);
}
function tick() {
  raf = 0;
  const box = document.getElementById('boot');
  const shown = bootShown(real, performance.now(), minMs);
  box?.style.setProperty('--p', `${bootFill(shown)}%`);
  if (shown >= 1) {
    const ws = waiters;
    waiters = [];
    ws.forEach((f) => f());
    return;
  }
  raf = setTimeout(tick, 16); // setTimeout: arka plan sekmesinde rAF durur, zamanlayıcı yavaşlar ama işler
}
/** gösterilen dolgu tamamlanınca (gerçek 1 ve en az süre geçti) */
export function bootDone(): Promise<void> {
  return new Promise((res) => {
    waiters.push(res);
    if (!raf && typeof document !== 'undefined') raf = setTimeout(tick, 16);
  });
}

/**
 * Yükleme bitti, #boot oyuncuyu bekler (Cenk 2026-12-02: açılışta kendiliğinden geçiş yok; systems/opening-flow.ts
 * `AUTO_ADVANCE`). Alt satır nötr etikete döner ("Devam için dokun"), #boot dokunuşa açılır (`.ready`); dokunuş/tıklama
 * ya da Enter/Space ile çözülür. #boot yoksa hemen çözülür (donma olmasın).
 */
export function bootWaitTap(label: string): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  const box = document.getElementById('boot');
  if (!box) return Promise.resolve();
  return new Promise((res) => {
    const small = box.querySelector('small');
    if (small) small.textContent = label;
    box.classList.add('ready');
    box.setAttribute('role', 'button');
    box.setAttribute('aria-label', label);
    const done = () => {
      box.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKey);
      box.classList.remove('ready');
      res();
    };
    const onUp = () => done();
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      done();
    };
    box.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKey);
  });
}
