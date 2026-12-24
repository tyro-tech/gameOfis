import type { Pt } from './cel';
import { at } from './ibo-ink-figure';
import { INK, InkPad, inPoly, lee, MID, smooth, type InkFrame, type Mask } from './pinar-ink';

/**
 * Sahneli karakter seçimi: boydan figürlerin ortak parçaları (kayıt: `stage-look.ts`). Onaylı büyük
 * figürle aynı ölçek (0,1286 px/birim) ve aynı mürekkep dili; yüz, saç ve omuz oradan gelir, burada yalnız gövdenin
 * devamı ve ayaklar çizilir. Gövde koordinatı: u = x − yüz ortası, y aşağı.
 */
export const CANVAS = {
  k: 0.1286,
  w: 292,
  h: 592,
  /** yüz ortası ve y = 44 satırının tuvaldeki yeri */
  at: [146, 6] as Pt,
};
/** y (kaynak birimi) → tuval satırı */
export const rowOf = (y: number) => Math.round((y - 44) * CANVAS.k + CANVAS.at[1]);
export const stagePad = () => new InkPad(CANVAS.w, CANVAS.h, CANVAS.k, [MID, 44], CANVAS.at, 2, 3);
/** yumuşak kapalı eğri */
export const curve = (...p: Pt[]): Mask => inPoly(at(smooth(p, 6)));
/** mürekkebin içinde kalmış 1–3 piksellik kırıntı (üst üste binen kenarların arası) mürekkebe döner */
function clean({ w, d }: InkPad) {
  const seen = new Uint8Array(d.length),
    solid = (i: number) => d[i] !== null && d[i] !== INK;
  for (let i = 0; i < d.length; i++) {
    if (seen[i] || !solid(i)) continue;
    const part = [i];
    let open = false;
    seen[i] = 1;
    for (let q = 0; q < part.length; q++)
      for (const n of [part[q] - 1, part[q] + 1, part[q] - w, part[q] + w]) {
        if (d[n] == null) open = true;
        else if (solid(n) && !seen[n]) {
          seen[n] = 1;
          part.push(n);
        }
      }
    if (part.length <= 3 && !open) for (const p of part) d[p] = INK;
  }
}
/** kontur 1 px; sahnede sert gölge yerde durur, figürün yanında değil */
export const stageFrame = (pad: InkPad): InkFrame => {
  clean(pad);
  return pad.frame(1, [0, 0]);
};

export interface ClothTone {
  base: string;
  sh: string;
  hi: string;
  rim: string;
}
/** paça: iki kenarın noktaları yukarıdan aşağı; gölge sağ altta, solda tek uzun parlama, sağda arka ışık */
export function leg(
  pad: InkPad,
  left: Pt[],
  right: Pt[],
  c: ClothTone,
  extra: [string, Mask][] = [],
  rim = 1,
) {
  const m = curve(...left, ...[...right].reverse());
  pad.shape(m, c.base, [
    [c.sh, lee(m, 78, 10)],
    ...extra,
    ...(rim ? ([[c.rim, lee(m, 17 * rim, -10)]] as [string, Mask][]) : []),
  ]);
  return m;
}
