import type { Rect } from './layout';

/**
 * F6I bilgi balonunun saf kısmı (birim testli `tip-place.test.ts`): kutunun yeri (`tipPlace`, ekranda kalır) ve
 * tetik (`tipMode`: fareli cihazda üstüne gelince, dokunmada basılı tutunca). Bileşen: `hover-tip.ts`.
 */
export interface TipText {
  title: string;
  body?: string;
}
export type TipSide = 'below' | 'right' | 'above';

/** balon genişliği, fare bekleme, basılı tutma süresi, kendiliğinden kapanma, basılı tutarken kayma toleransı (px) */
export const TIP_W = 260,
  TIP_DELAY_MS = 220,
  TIP_HOLD_MS = 400,
  TIP_LIFE_MS = 6000,
  TIP_SLOP = 10,
  TIP_GAP = 6,
  /** mola paneli (30) dahil her katmanın üstünde */
  TIP_DEPTH = 40;

/** Balonun sol üst köşesi: istenen tarafta; ekrana sığmazsa karşı tarafa, yatayda/dikeyde ekranda kalır. */
export function tipPlace(
  a: Rect,
  w: number,
  h: number,
  W: number,
  H: number,
  side: TipSide = 'below',
  gap = TIP_GAP,
): { x: number; y: number } {
  const clampX = (x: number) => Math.max(4, Math.min(Math.max(4, W - w - 4), Math.round(x))),
    clampY = (y: number) => Math.max(4, Math.min(Math.max(4, H - h - 4), Math.round(y)));
  if (side === 'right') {
    const x = a.x + a.w + gap;
    if (x + w <= W - 4) return { x: clampX(x), y: clampY(a.y) };
    side = 'below';
  }
  const cx = clampX(a.x + a.w / 2 - w / 2),
    below = a.y + a.h + gap,
    above = a.y - gap - h;
  if (side === 'above') return { x: cx, y: clampY(above >= 4 ? above : below) };
  return { x: cx, y: clampY(below + h <= H - 4 ? below : above) };
}

/**
 * Tetik: fareli (hover olan) cihazda üstüne gelince, dokunmada basılı tutunca. `hover`: `(hover: hover)` medyası;
 * dokunmatik girdi kipinde fare olayı (tarayıcının taklit ettiği) hover sayılmaz.
 */
export function tipMode(input: string, wasTouch: boolean, hover: boolean): 'hover' | 'hold' | null {
  if (wasTouch) return 'hold';
  return hover && input !== 'touch' ? 'hover' : null;
}
