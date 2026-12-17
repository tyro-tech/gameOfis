/**
 * HUD his kuralları (T7, docs/generated/juice/report.md madde 1–3). Saf: Phaser yok; zaman gerçek ms. Çizim
 * `ui/hud-juice-view.ts`'te. Simülasyonu ve puan/eşik hesabını değiştirmez: yalnız gösterilen değeri yumuşatır.
 *
 * - Terfi anı: kart açılmadan `LVL_MOMENT_MS` kahramanda halka + XP çubuğu nabzı, sonra kart katmanı `LVL_FADE_MS`
 *   alfa girişi. Elle adımlı kipte (headless test, bot) anı yok: kart eskisi gibi hemen.
 * - XP çubuğu: gösterilen oran hedefe ~`XP_EASE_MS`'de yaklaşır; artışta uçta `TICK_MS` parlama; düşüşte
 *   (terfi sonrası sıfırlanma) hemen iner.
 * - Can kayıp şeridi: can düşünce eski boy `HP_TRAIL_MS`'de yeni boya iner (son darbeden sayılır); iyileşmede hemen.
 * - Az can kenarı: can < `LOW_HP` iken kırmızı kenar nabzı (alfa ≤ `EDGE_MAX`); hareketi azalt açıksa sabit kenar.
 */

/** terfi anı (ms): halka + XP çubuğu nabzı, dünya donuk, kart henüz yok */
export const LVL_MOMENT_MS = 180;
/** kart katmanının alfa girişi (ms) */
export const LVL_FADE_MS = 120;

/**
 * Terfi kartı açılışı: `live` = gerçek oyun (elle adımlı değil), `fresh` = ekranda kart yokken ilk açılış
 * (yeniden çekim, Danışman'ın ikinci seçimi, Kapsam Dışı yenilemesi anı tekrar oynatmaz: kartlar zincir yapmaz).
 */
export function lvlPlan(live: boolean, fresh: boolean) {
  return live && fresh ? { wait: LVL_MOMENT_MS, fade: LVL_FADE_MS } : { wait: 0, fade: 0 };
}

const clamp01 = (x: number) => (x > 0 ? (x < 1 ? x : 1) : 0);
const ms0 = (t: number) => (Number.isFinite(t) && t > 0 ? t : 0);
/**
 * Anın başından geçen süre: +∞ "an hiç başlamadı" (`momentAt = -∞`) demek, sona ermiş sayılır. T20: eskiden `ms0`
 * +∞'u 0'a çeviriyordu; ilk terfiye dek halka (0, 0)'da, ekranın sol üst köşesinde (çentik payında) sürekli çiziliyordu.
 */
const since = (t: number) => (t === Infinity ? Infinity : ms0(t));

/**
 * Terfi anı halkası: yarıçap `r0`'dan `r1`'e ease-out büyür (tam sayı), alfa 1 → 0. Bitince null.
 */
export function lvlRing(ms: number, r0 = 10, r1 = 34): { r: number; alpha: number } | null {
  const t = since(ms);
  if (t >= LVL_MOMENT_MS) return null;
  const u = t / LVL_MOMENT_MS,
    e = 1 - (1 - u) * (1 - u);
  return { r: Math.round(r0 + (r1 - r0) * e), alpha: 1 - u * 0.85 };
}

/** Terfi anında XP çubuğu nabzı (0–1): hızlı yüksel, yavaş in. Anın dışında 0. */
export function lvlPulse(ms: number) {
  const t = since(ms);
  if (t >= LVL_MOMENT_MS) return 0;
  const u = t / LVL_MOMENT_MS;
  return u < 0.25 ? u / 0.25 : 1 - (u - 0.25) / 0.75;
}

/** XP çubuğu yaklaşma sabiti (ms): farkın ~%98'i bu sürede kapanır, kalan yarım pikselde oturur */
export const XP_EASE_MS = 100;
/** XP artışında uç parlaması (ms) */
export const TICK_MS = 120;

/**
 * Gösterilen oranı hedefe yaklaştır. Hedef düştüyse (terfi sonrası yeni eşik) hemen iner; yeterince yakınsa oturur.
 * NaN hedef 0 sayılır, oran [0, 1].
 */
export function approach(cur: number, target: number, dtMs: number, tau = XP_EASE_MS) {
  const to = clamp01(Number.isFinite(target) ? target : 0),
    from = clamp01(Number.isFinite(cur) ? cur : 0);
  if (to <= from) return to;
  const k = 1 - Math.exp((-4 * ms0(dtMs)) / tau),
    v = from + (to - from) * k;
  return to - v < 0.005 ? to : v;
}

/** Uç parlaması alfası: artıştan bu yana geçen ms. */
export function tickAlpha(sinceMs: number) {
  const t = Number.isFinite(sinceMs) ? sinceMs : Infinity;
  return t < 0 || t >= TICK_MS ? 0 : 1 - t / TICK_MS;
}

/** can kayıp şeridi (ms) */
export const HP_TRAIL_MS = 300;
/** Kayıp şeridi durumu: `v` gösterilen şerit oranı, `hp` son can oranı, `left` inişin kalan süresi. */
export interface Trail {
  v: number;
  hp: number;
  left: number;
}
export const newTrail = (hp: number): Trail => ({ v: clamp01(hp), hp: clamp01(hp), left: 0 });

/** Bir kare: yeni kayıp süreyi baştan kurar; şerit son darbeden `HP_TRAIL_MS` sonra cana oturur (doğrusal). */
export function trailStep(s: Trail, hpRatio: number, dtMs: number): number {
  const hp = clamp01(Number.isFinite(hpRatio) ? hpRatio : 0),
    dt = ms0(dtMs);
  if (hp < s.hp - 1e-6) s.left = HP_TRAIL_MS;
  s.hp = hp;
  if (hp >= s.v || s.left <= 0) {
    s.v = hp;
    s.left = 0;
    return s.v;
  }
  s.v += (hp - s.v) * Math.min(1, dt / s.left);
  s.left -= dt;
  if (s.left <= 0) s.v = hp;
  return s.v;
}

/** az can eşiği (oran) */
export const LOW_HP = 0.25;
/** kenar alfası tavanı */
export const EDGE_MAX = 0.35;
/** sabit kenar alfası (hareketi azalt) */
export const EDGE_CALM = 0.22;
/** nabız periyodu (ms): saniyede ~1,1 yumuşak dalga, flaş değil */
export const EDGE_PERIOD = 900;

/** Kırmızı kenar alfası: can ≥ eşik ya da 0 → 0; `calm` → sabit; yoksa 0,12…`EDGE_MAX` sinüs. */
export function lowEdge(hpRatio: number, nowMs: number, calm: boolean) {
  if (!Number.isFinite(hpRatio) || hpRatio <= 0 || hpRatio >= LOW_HP) return 0;
  if (calm) return EDGE_CALM;
  const ph = (2 * Math.PI * ms0(nowMs)) / EDGE_PERIOD,
    lo = 0.12;
  return lo + (EDGE_MAX - lo) * (0.5 + 0.5 * Math.sin(ph));
}
