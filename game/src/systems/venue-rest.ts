/**
 * Mola alanı, saf kurallar (survivor-mode.md §5 Çatı; `survivor.json venues.<id>.rest`): mola zemini nerede, içeride
 * kalan düşman hangi kenardan çıkar, dışarıdaki nerede durur, hak ve ara. Sahne `systems/venue-rest-fx.ts`. Phaser ve
 * RNG yok.
 */
import type { VenueRest } from '../data';
import { blockOf, planCached, type PlanRect } from './floor-plan';

/** Noktanın üstünde durduğu mola zemini (`pad` işareti, deck), yoksa null. Zemin bloğunun dışına taşmaz. */
export function deckAt(
  x: number,
  y: number,
  seed: number,
  map: string | null | undefined,
  pad: string,
): PlanRect | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const l = planCached(blockOf(x), blockOf(y), seed, map).pads;
  return l.find((r) => r.style === pad && depthIn(r, x, y) > 0) ?? null;
}

/** Noktanın zemin içindeki derinliği: en yakın kenara uzaklık; dışarıda ≤ 0, bozuk girdide NaN. */
export const depthIn = (r: PlanRect, x: number, y: number) =>
  Math.min(x - r.x, r.x + r.w - x, y - r.y, r.y + r.h - y);

/** Dört kenar, yakından uzağa: çıkış yönü ve kenara uzaklık. */
const edges = (r: PlanRect, x: number, y: number) =>
  (
    [
      { ux: -1, uy: 0, d: x - r.x },
      { ux: 1, uy: 0, d: r.x + r.w - x },
      { ux: 0, uy: -1, d: y - r.y },
      { ux: 0, uy: 1, d: r.y + r.h - y },
    ] as const
  )
    .slice()
    .sort((a, b) => a.d - b.d);

/** Dışarı itilen gövde: yeri buradan okunur (kendi yürüyüşü itmeyi bozmasın). */
export interface RestOut {
  x: number;
  y: number;
  ux: -1 | 0 | 1;
  uy: -1 | 0 | 1;
}
/** çıkış yolunun yoklama adımı (birim; düşman kutusundan kısa) */
const PROBE = 4;

/**
 * İçeride kalanın çıkışı: önü boş (`hit` yok: şemsiye, bank) en yakın kenar. Zaten eşyanın içindeki gövde ilk boş
 * noktadan sonra yoklanır; hiçbir yön boş değilse en yakın kenar (itme duvara kayarak ilerler, içinden geçmez).
 */
export function restOut(r: PlanRect, x: number, y: number, hit: (x: number, y: number) => boolean): RestOut {
  const l = edges(r, x, y),
    clear = l.find(({ ux, uy, d }) => {
      let free = false;
      for (let k = 0; k <= d + PROBE; k += PROBE) {
        const h = hit(x + ux * k, y + uy * k);
        if (h && free) return false;
        free ||= !h;
      }
      return free;
    }),
    { ux, uy } = clear ?? l[0];
  return { x, y, ux, uy };
}

/** Kenardan yeni giren gövdeyi en yakın kenara geri koyar. */
export function toEdge(r: PlanRect, b: { x: number; y: number }) {
  const { ux, uy, d } = edges(r, b.x, b.y)[0];
  b.x += ux * d;
  b.y += uy * d;
}

/**
 * Yeni mola başlayabilir mi: günün hakkı (`max`) ve son molanın bitişinden beri `gap` gerçek sn. `log` mola başlangıç
 * oyun saatleri, `t` şimdi, `scale` oyun sn / gerçek sn (devam eden run'da da geçerli).
 */
export const restReady = (
  R: Pick<VenueRest, 'max' | 'sec' | 'gap'>,
  log: number[],
  t: number,
  scale: number,
) => log.length < R.max && (!log.length || (t - log[log.length - 1]) / scale >= R.sec + R.gap);
