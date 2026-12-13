/**
 * Kahraman tarafı his (juice) kuralları (T7, docs/generated/juice/report.md madde 2–3). Saf: Phaser yok, RNG yok,
 * simülasyonu değiştirmez; GameScene yalnız çizimde sorar. Zaman gerçek ms (`scene.time.now`), kare sayacı çizim karesi.
 *
 * - Hasar FILL: hasar alınca kahraman 2 çizim karesi kırmızı dolgu. Temas hasarı her adımda gelir; yeni flaş en erken
 *   `HURT_GAP_MS` sonra (sürekli kırmızı yanıp sönme yok, WCAG 2.3.1: saniyede ≤ 3 flaş).
 * - Kalkan emişi: kalkan darbeyi yuttuysa mavi halka, aynı kapıyla seyreltilir.
 * - Gem pop: toplanan gem `GEM_POP_MS` boyunca tam sayı ölçekte büyür ve söner; aynı anda en çok `POP_MAX`.
 * - Toplama perdesi: art arda toplamada perde basamak basamak yükselir, `PICK_CHAIN_MS` ara verince baştan.
 */

/** hasar dolgusu kaç çizim karesi */
export const HURT_FLASH_FRAMES = 2;
/** iki hasar flaşı arası en az (ms): saniyede ≤ 3 flaş */
export const HURT_GAP_MS = 340;
/** kalkan emiş halkası arası en az (ms) */
export const SHIELD_GAP_MS = 400;
/** hasar dolgusu rengi: HUD can çubuğunun kırmızısı (palet) */
export const HURT_RED = 0xff4d5e;

/** Seyreltilmiş tetik: `fire(now)` kapı açıksa true döner ve kapıyı `gap` ms kapatır. */
export class Gate {
  private at = -Infinity;
  constructor(readonly gap: number) {}
  fire(now: number) {
    if (!Number.isFinite(now) || now - this.at < this.gap) return false;
    this.at = now;
    return true;
  }
}

/** Hasar flaşı: `hit(now)` yeni flaş başlatır (kapı açıksa), `frame()` her çizim karesinde bir kez: bu kare kırmızı mı. */
export class HurtFlash {
  private left = 0;
  private gate = new Gate(HURT_GAP_MS);
  hit(now: number) {
    if (this.gate.fire(now)) this.left = HURT_FLASH_FRAMES;
  }
  frame() {
    if (this.left <= 0) return false;
    this.left--;
    return true;
  }
}

/** gem pop süresi (ms) */
export const GEM_POP_MS = 80;
/** aynı anda en çok kaç pop (Fazla Mesai mıknatısında yüzlerce gem tek karede toplanabilir) */
export const POP_MAX = 24;

/**
 * Pop karesi: ilk yarı ×2 tam alfa, ikinci yarı ×1 yarı saydam; bitince null (yok et). Ölçek hep tam sayı
 * (pixel art kuralı); NaN ya da negatif süre ilk kare sayılır.
 */
export function gemPop(ms: number): { scale: number; alpha: number } | null {
  const t = Number.isFinite(ms) && ms > 0 ? ms : 0;
  if (t >= GEM_POP_MS) return null;
  return t < GEM_POP_MS / 2 ? { scale: 2, alpha: 1 } : { scale: 1, alpha: 0.5 };
}

/** art arda toplama penceresi (ms): bundan uzun ara verince perde baştan */
export const PICK_CHAIN_MS = 450;
/** perde basamağı tavanı (basamak × 70 cent; 13 → ~9 yarım ton) */
export const PICK_STEP_MAX = 13;

/** Sonraki toplama perdesi basamağı: zincirde bir yükselir (tavanda kalır), ara verince 0. */
export function pickStep(prev: number, gapMs: number) {
  if (!Number.isFinite(gapMs) || gapMs < 0 || gapMs > PICK_CHAIN_MS) return 0;
  return Math.min(PICK_STEP_MAX, Math.max(0, prev | 0) + 1);
}

/** Pop'lanan nesne (Phaser imajı; testte sahte): yalnız bu yüzey kullanılır. */
export interface PopObj {
  active: boolean;
  setScale(s: number): unknown;
  setAlpha(a: number): unknown;
  destroy(): void;
}

/**
 * Sahne tarafı his durumu (GameScene `feel`): hasar flaşı, kalkan halkası kapısı, gem pop listesi. Zaman gerçek ms.
 * Pop'lar `G.gems`'ten ayrı tutulur (gem sayımı ve testler değişmez); tavan dolunca en eskisi hemen silinir.
 */
export class HeroFeel {
  readonly hurt = new HurtFlash();
  readonly shield = new Gate(SHIELD_GAP_MS);
  private pops: { o: PopObj; t0: number }[] = [];
  pop(o: PopObj, now: number) {
    if (!o.active) return;
    while (this.pops.length >= POP_MAX) this.pops.shift()!.o.destroy();
    this.pops.push({ o, t0: now });
    o.setScale(2);
  }
  /** her çizim karesinde: pop karelerini uygula, bitenleri yok et */
  tickPops(now: number) {
    if (!this.pops.length) return;
    this.pops = this.pops.filter((p) => {
      if (!p.o.active) return false;
      const f = gemPop(now - p.t0);
      if (!f) {
        p.o.destroy();
        return false;
      }
      p.o.setScale(f.scale);
      p.o.setAlpha(f.alpha);
      return true;
    });
  }
  get popCount() {
    return this.pops.length;
  }
}
