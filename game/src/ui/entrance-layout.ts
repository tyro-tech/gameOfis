import type { EntranceArt } from '../art/entrance-art';
import { vsFrame, type Pt, type VsIn } from './vs-layout';

/** Boss giriş sahnesinin yerleşimi (ui/boss-entrance.ts). Saf: Vitest entrance-layout.test.ts. */

/** VS yarısında figürün merkezi: 64×72 büst kutusunun sol üstü `boss`, büst pikseli `sc`. */
export function entranceSeat(a: EntranceArt, boss: Pt, sc: number): Pt {
  return {
    x: Math.round(boss.x + (a.w / 2 - a.vs.at[0]) * sc),
    y: Math.round(boss.y + (a.h / 2 - a.vs.at[1]) * sc),
  };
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
