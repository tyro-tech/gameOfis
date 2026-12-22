import type { EntranceArt } from '../art/entrance-art';
import { vsFrame, type Pt, type Rect, type VsIn, type VsLayout } from './vs-layout';

/** Boss giriş sahnesinin yerleşimi (ui/boss-entrance.ts). Saf: Vitest entrance-layout.test.ts. */

/** VS yarısında figürün merkezi: 64×72 büst kutusunun sol üstü `boss`, büst pikseli `sc`. */
export function entranceSeat(a: EntranceArt, boss: Pt, sc: number): Pt {
  return {
    x: Math.round(boss.x + (a.w / 2 - a.vs.at[0]) * sc),
    y: Math.round(boss.y + (a.h / 2 - a.vs.at[1]) * sc),
  };
}

/** Karedeki kutu (x, y, w, h) VS yarısında ekranın neresinde. */
export const seatRect = (
  a: EntranceArt,
  L: Pick<VsLayout, 'boss' | 'sc'>,
  [x, y, w, h]: readonly [number, number, number, number],
): Rect => ({
  x: L.boss.x + (x - a.vs.at[0]) * L.sc,
  y: L.boss.y + (y - a.vs.at[1]) * L.sc,
  w: w * L.sc,
  h: h * L.sc,
});

/** Kare pikselinde (rim payı `pad` dışarıda) figürün büst kutusuna göre sınırları: yan aksesuar ekrandan taşmasın. */
export function figureReach(a: EntranceArt, px: ArrayLike<number>, w: number, h: number, pad = 0) {
  let x0 = w,
    x1 = 0,
    y0 = h;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (px[(y * w + x) * 4 + 3]) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        y0 = Math.min(y0, y);
      }
  // boş kare: büst kutusu
  if (x1 <= x0) return { x0: 0, x1: 64, y0: 0 };
  return { x0: x0 - pad - a.vs.at[0], x1: x1 - pad - a.vs.at[0], y0: y0 - pad - a.vs.at[1] };
}

/**
 * VS damgasının yeri: figürün aksesuarına (`vs.keep`) biniyorsa en kısa yoldan (sola ya da aşağı) kaçar; `keep` yoksa
 * ya da çakışmıyorsa olduğu yerde kalır. Aşağıda kahramanın ad plakasına değecekse (dar ekran) araya sığacak kadar küçülür.
 */
export function clearStamp(
  a: EntranceArt,
  L: Pick<VsLayout, 'boss' | 'sc' | 'vs' | 'heroCol'>,
): VsLayout['vs'] {
  if (!a.vs.keep) return L.vs;
  const [x, y, w, h] = a.vs.keep,
    x0 = L.boss.x + (x - a.vs.at[0]) * L.sc,
    y0 = L.boss.y + (y - a.vs.at[1]) * L.sc,
    { size } = L.vs,
    // eğik damganın kutusu (yazı + kalın kontur)
    hw = size * 0.75,
    hh = size * 0.55,
    left = L.vs.x + hw - x0,
    down = y0 + h * L.sc - (L.vs.y - hh);
  if (left <= 0 || down <= 0 || L.vs.x - hw >= x0 + w * L.sc || L.vs.y + hh <= y0) return L.vs;
  if (left <= down) return { ...L.vs, x: Math.floor(L.vs.x - left) };
  const top = y0 + h * L.sc,
    fit = Math.min(size, Math.floor((L.heroCol.y - 4 - top) / 1.1)),
    // aralık okunmayacak kadar darsa punto korunur (eski davranış)
    s = fit >= size * 0.7 ? fit : size;
  return { ...L.vs, size: s, y: Math.ceil(top + s * 0.55) };
}

/** Sahnedeki figürün yeri: ekrana sığan en büyük tam sayı ölçek, ayak tabanı. Saf (test). */
export function stageFit(a: EntranceArt, inp: VsIn) {
  const phone = inp.W <= inp.H,
    fits = (k: number) => {
      const sc = vsFrame(inp, k).sc;
      return a.core * sc <= inp.W * 1.02 && a.foot * sc <= inp.H * (phone ? 0.74 : 0.92);
    };
  let k = 2;
  while (k < 14 && fits(k + 1)) k++;
  const sc = vsFrame(inp, k).sc,
    foot = Math.round(inp.H * (phone ? 0.79 : 0.965)),
    x = Math.round(inp.W * (phone ? 0.5 : 0.64));
  return { k, sc, x, foot, y: Math.round(foot - (a.foot - a.h / 2) * sc), up: vsFrame(inp, k + 1).sc };
}

/**
 * Vuruş anının yakınlaşması (ilk 70 ms): ayak yerinde, `main` kutusu ekranda kalan en büyük ölçek (cihaz pikselinde tam
 * sayı, en çok bir basamak); sığması için figür yana kayabilir. Hiçbiri sığmıyorsa normal ölçek.
 */
export function punchFit(a: EntranceArt, inp: VsIn, F: ReturnType<typeof stageFit>, x: number) {
  const step = 1 / ((inp.dpr > 0 ? inp.dpr : 1) * (inp.s > 0 ? inp.s : 1)),
    [mx, my, mw] = a.main,
    M = 4;
  for (let i = Math.round((F.up - F.sc) / step); i > 0; i--) {
    const sc = F.sc + i * step,
      x0 = x + (mx - a.w / 2) * sc,
      x1 = x0 + mw * sc;
    if (x1 - x0 > inp.W - 2 * M || F.foot - (a.foot - my) * sc < 0) continue;
    const dx = x0 < M ? M - x0 : x1 > inp.W - M ? inp.W - M - x1 : 0;
    return { sc, x: Math.round(x + dx), y: Math.round(F.foot - (a.foot - a.h / 2) * sc) };
  }
  return { sc: F.sc, x, y: F.y };
}

/** Kutu (merkez, boy; ekran) donan pozun `main` kutusuna biniyor mu. */
export function hidesMain(
  a: EntranceArt,
  F: { x: number; y: number; sc: number },
  c: Pt,
  w: number,
  h: number,
) {
  const x0 = F.x + (a.main[0] - a.w / 2) * F.sc,
    y0 = F.y + (a.main[1] - a.h / 2) * F.sc;
  return (
    c.x + w / 2 > x0 &&
    c.x - w / 2 < x0 + a.main[2] * F.sc &&
    c.y + h / 2 > y0 &&
    c.y - h / 2 < y0 + a.main[3] * F.sc
  );
}
