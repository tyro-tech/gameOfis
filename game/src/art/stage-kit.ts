import type { Pt } from './cel';
import { at } from './ibo-ink-figure';
import { InkPad, inPoly, lee, MID, smooth, type InkFrame, type Mask } from './pinar-ink';

/**
 * Sahneli karakter seçimi (TASLAK, 2026-12-23; oyuna bağlı değil): boydan figürlerin ortak parçaları. Onaylı büyük
 * figürle aynı ölçek (0,1286 px/birim) ve aynı mürekkep dili; yüz, saç ve omuz oradan gelir, burada yalnız gövdenin
 * devamı ve ayaklar çizilir. Gövde koordinatı: u = x − yüz ortası, y aşağı.
 */
export const STAGE = {
  k: 0.1286,
  w: 292,
  h: 592,
  /** yüz ortası ve y = 44 satırının tuvaldeki yeri */
  at: [146, 6] as Pt,
};
/** y (kaynak birimi) → tuval satırı */
export const rowOf = (y: number) => Math.round((y - 44) * STAGE.k + STAGE.at[1]);
export const stagePad = () => new InkPad(STAGE.w, STAGE.h, STAGE.k, [MID, 44], STAGE.at, 2, 3);
/** yumuşak kapalı eğri */
export const curve = (...p: Pt[]): Mask => inPoly(at(smooth(p, 6)));
/** kontur 1 px; sahnede sert gölge yerde durur, figürün yanında değil */
export const stageFrame = (pad: InkPad): InkFrame => pad.frame(1, [0, 0]);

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
