import type { EntranceArt } from '../art/entrance-art';
import { vsFrame, type Pt, type VsIn, type VsLayout } from './vs-layout';

/** Boss giriş sahnesinin yerleşimi (ui/boss-entrance.ts). Saf: Vitest entrance-layout.test.ts. */

/** VS yarısında figürün merkezi: 64×72 büst kutusunun sol üstü `boss`, büst pikseli `sc`. */
export function entranceSeat(a: EntranceArt, boss: Pt, sc: number): Pt {
  return {
    x: Math.round(boss.x + (a.w / 2 - a.vs.at[0]) * sc),
    y: Math.round(boss.y + (a.h / 2 - a.vs.at[1]) * sc),
  };
}

/**
 * VS damgasının yeri: figürün aksesuarına (`vs.keep`) biniyorsa en kısa yoldan (sola ya da aşağı) kaçar; `keep` yoksa
 * ya da çakışmıyorsa olduğu yerde kalır.
 */
export function clearStamp(a: EntranceArt, L: Pick<VsLayout, 'boss' | 'sc' | 'vs'>): VsLayout['vs'] {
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
  return left <= down ? { ...L.vs, x: Math.floor(L.vs.x - left) } : { ...L.vs, y: Math.ceil(L.vs.y + down) };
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
