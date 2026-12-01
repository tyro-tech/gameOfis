/**
 * Yükleme ekranı (index.html #boot) dolgusu: Hale'nin kahraman karesindeki tezgâh yuvası (`BOOT_BAR`, sanat pikseli),
 * gerçek ilerlemeye bağlı ama en az `BOOT_MIN_MS` sürer (çubuk ani zıplamasın, logo "OF!" → "OF!İŞ" görünsün).
 * Gösterilen = min(gerçek, geçen / en az); dolgu tam sanat pikseli adımlarla büyür. index.html'deki küçük betik
 * modül gelene kadar süreyle ilk dilimi doldurur; sonrasını bu modül sürer (BootScene `bootDone` bekler).
 */
export const BOOT_MIN_MS = 1200;
/** ui/openingArt.ts BOOT_BAR.w ile aynı (DOM'da sanatı yüklemeden) */
export const BOOT_BAR_W = 100;

export function bootShown(real: number, elapsedMs: number, minMs = BOOT_MIN_MS): number {
  const r = Number.isFinite(real) ? real : 0,
    t = minMs > 0 ? elapsedMs / minMs : 1;
  return Math.max(0, Math.min(1, r, t));
}
/** dolgu genişliği (sanat pikseli, tam sayı) */
export const bootFill = (shown: number, w = BOOT_BAR_W) => Math.floor(Math.max(0, Math.min(1, shown)) * w);

type BootWin = Window & { __bootReal?: number; __bootTook?: boolean };
let real = 0.3,
  raf: ReturnType<typeof setTimeout> | 0 = 0,
  waiters: (() => void)[] = [];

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
  const box = document.getElementById('boot'),
    fill = document.getElementById('boot-fill');
  const shown = bootShown(real, performance.now());
  if (fill && box) {
    const s = Number(getComputedStyle(box).getPropertyValue('--s')) || 1;
    fill.style.width = `${bootFill(shown) * s}px`;
  }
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
