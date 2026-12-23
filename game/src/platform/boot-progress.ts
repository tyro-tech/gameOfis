/**
 * Yükleme ekranı (index.html #boot, "Asansör"; Cenk 2026-12-23 Y2) göstergesi: gerçek ilerleme kat 1 → 24. En hızlı
 * `LIFT_MS`'te 24'e varır; kapı açılır ve en az `BOOT_OPEN_MS` ekranda kalır (toplam en az `BOOT_MIN_MS`). index.html'deki
 * küçük betik modül gelene kadar aynı hızla ilk dilimi çıkar (`window.__lift`), sonrasını bu modül sürer (BootScene
 * `bootDone` bekler, sonra dokunuş beklemeden parka geçer).
 *
 * Her açılış aynı (kart FO8, Cenk 2026-12-03: "ya atlamasın kardeşim önbellekte var ise", "atlama hiçbirşeyi test
 * ediyom çünkü"): kayıt / önbellek / tekrar açılışa göre kısaltma yok. En az 5 sn (FO4: "5 saniye sürsün minimum"),
 * sonra kendiliğinden devam ("sonra otomatik devam etsin").
 */
export const BOOT_MIN_MS = 5000;
/** kapı açıldıktan sonra ekranda kalma (espri okunsun): yavaş bağlantıda da aynı */
export const BOOT_OPEN_MS = 1000;
/** 24. kata en erken varış (index.html betiğindeki 4000 ile aynı) */
export const LIFT_MS = BOOT_MIN_MS - BOOT_OPEN_MS;
export const BOOT_FLOORS = 24;
/** kat başına en az süre: gerçek ilerleme sıçrasa da gösterge katları sayarak çıkar (yavaş bağlantı) */
export const FLOOR_MS = 50;
/** yükleme ekranının duvar rengi (index.html #boot zemini): park buradan açılır (CoverScene perdesi) */
export const BOOT_WALL = 0x2a2f57;

/** gösterilen ilerleme (0..1): gerçek kadar, süre kadar, kat hızı kadar; geri gitmez */
export function bootLift(prev: number, real: number, elapsedMs: number, dtMs: number): number {
  const r = Number.isFinite(real) ? real : 0,
    step = Math.max(0, dtMs) / (FLOOR_MS * (BOOT_FLOORS - 1));
  return Math.max(prev, Math.min(1, r, elapsedMs / LIFT_MS, prev + step));
}
/** kat (1..24); 24 yalnız ilerleme tamken */
export const bootFloor = (k: number) =>
  1 + Math.floor(Math.max(0, Math.min(1, k)) * (BOOT_FLOORS - 1) + 1e-6);
/** parka geçiş: kapı `openAt` anında açıldı (null: henüz değil) */
export const bootLeaves = (openAt: number | null, now: number) =>
  openAt !== null && now >= Math.max(BOOT_MIN_MS, openAt + BOOT_OPEN_MS);

/** index.html'deki kat betiği */
type Lift = { k: number; took: boolean; show(k: number): void };
const lift = () => (window as Window & { __lift?: Lift }).__lift;
let real = 0.3,
  shown = 0,
  last = 0,
  openAt: number | null = null,
  timer: ReturnType<typeof setTimeout> | 0 = 0,
  waiters: (() => void)[] = [];

/** gerçek ilerleme (0..1): main.ts modül yüklendi, BootScene atlas/yazı tipleri. Geri gitmez. */
export function bootProgress(p: number) {
  real = Math.max(real, p);
  if (typeof document === 'undefined') return;
  const l = lift();
  if (l && !l.took) {
    l.took = true;
    shown = Math.max(shown, l.k);
    last = performance.now();
  }
  if (!timer) timer = setTimeout(tick, 16);
}
function tick() {
  const now = performance.now();
  shown = bootLift(shown, real, now, now - last);
  last = now;
  lift()?.show(shown);
  if (shown >= 1 && openAt === null) openAt = now;
  if (bootLeaves(openAt, now)) {
    timer = 0;
    const ws = waiters;
    waiters = [];
    ws.forEach((f) => f());
    return;
  }
  timer = setTimeout(tick, 16); // setTimeout: arka plan sekmesinde rAF durur, zamanlayıcı yavaşlar ama işler
}
/** kapı açıldı, espri göründü ve en az süre geçti */
export function bootDone(): Promise<void> {
  return new Promise((res) => {
    waiters.push(res);
    if (!timer && typeof document !== 'undefined') timer = setTimeout(tick, 16);
  });
}
