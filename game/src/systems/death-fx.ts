/**
 * T3 zombi ölümü (Cenk 2026-12-13: "zombi ölümünde bazıları da pixel olarak ölsün, mevcudun upgrade edilmiş hali"):
 * PixelLab `death_poof` (puf + kâğıt) ve `death_pixels` (2×2 piksel bloklara dağılır) varyantları. Saf seçici,
 * Phaser yok; çizim `GameScene.drawVfx` havuzunda (en çok `DEATH_FX.cap` eşzamanlı).
 *
 * Sayılar görsel/performans bütçesi (denge değil): tek ölümde ~%40 pixels, aynı adımda ≥ 4 ölüm ya da sahnede
 * > 60 düşman → ucuz `poof`; havuz doluysa eski 8 piksellik `pop` (+ parçalanma). Seçim RNG çekmez: devirme
 * sayacının karmasından (aynı tohum aynı run; `this.rng` kaymaz).
 */
export type DeathKind = 'pixels' | 'poof' | 'pop';

export const DEATH_FX = {
  /** eşzamanlı ölüm efekti üst sınırı (iPhone: havuzlu Image) */
  cap: 12,
  /** aynı simülasyon adımında bu kadar ölümden sonra ucuz yol */
  burst: 4,
  /** sahnede bundan fazla düşman varken ucuz yol */
  crowd: 60,
  /** tek ölümde pixels payı (%) */
  pixels: 40,
} as const;

/** 32 bit tam sayı karması (kozmetik seçim; dağılım düzgün). */
export function mix32(n: number): number {
  let h = (n | 0) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export interface DeathCtx {
  /** şu an oynayan ölüm efekti sayısı */
  live: number;
  /** bu adımdaki kaçıncı ölüm (1'den) */
  burst: number;
  /** sahnedeki düşman sayısı */
  crowd: number;
  /** devirme sayacı (seçim tohumu) */
  seq: number;
}

/** Ölüm efekti: havuz dolu → `pop` (eski yol); kalabalık/toplu → `poof`; değilse karmaya göre %40 `pixels`. */
export function pickDeath(c: DeathCtx): DeathKind {
  if (!(c.live < DEATH_FX.cap)) return 'pop';
  if (c.burst >= DEATH_FX.burst || c.crowd > DEATH_FX.crowd) return 'poof';
  return mix32(c.seq) % 100 < DEATH_FX.pixels ? 'pixels' : 'poof';
}
