import type { Pt } from './cel';
import {
  flip,
  headBack,
  headFront,
  INK,
  INK_PAL as P,
  InkPad,
  inLimb,
  inPoly,
  KEY,
  lee,
  MID,
  type InkFrame,
  type Mask,
} from './pinar-ink';

/**
 * Avatar karesi, mürekkep dili (Cenk 2026-12-22: "avatar karesinde yüzüne zoom yapılmış onu düzelt"): HUD, kadro şeridi,
 * Sicil ve terfi kartı için ayrı çizim; büyük figürden kesilmez. Tuval eski büstle aynı (64×72), böylece portre kuralı
 * (`ui/bust-face.ts portraitFrame`: kafanın tamamı + omuz, tam sayı ölçek) olduğu gibi çalışır.
 */
export const INK_AVATAR = {
  w: 64,
  h: 72,
  /** telefonda görünen pencere (390@3: 60×60 kaynak px, ×2; üstte 3 px pay): her şey bunun içinde okunur */
  safe: { x: 2, w: 60, bottom: 58 },
  /** ilk dolu satır (topuzun konturu), saçın tepesi, çene ve omuz başı (px satırı): on persona aynı çizgilere oturur */
  top: 0,
  crown: 11,
  chin: 46,
  shoulder: 54,
  /** yüz ortası */
  mid: 32,
} as const;

/** yüz 23 px eninde: göz 9, iris 4 */
const EYE = ['..ccccc..', '.vvvvvvvv', 'lllllllll', 'l.wEgEEw.', '..wIiiw..'],
  EYE_B = ['..ccccc..', 'vvvvvvvv.', 'lllllllll', '.wEgEEw.l', '..wIiiw..'],
  BROW = ['...bbbb', 'bbbbbb.'],
  NOSE = ['h.s', 'h.s', '.nn'],
  MOUTH = ['.RR.RR.', 'lllllll', '..rrr..', '.......', '..sss..'],
  BLUSH = ['.ppp.', 'ppppp'];

export function inkAvatar(): InkFrame {
  const { w, h, mid } = INK_AVATAR,
    k = 0.05,
    pad = new InkPad(w, h, k, [MID, 44], [mid, 1], 1),
    at = (p: Pt[]): Pt[] => p.map(([u, y]) => [u + MID, y]),
    poly = (...p: Pt[]) => inPoly(at(p)),
    /** 3 px'te bir 1 px çizgi (küçük boyda bant değil ince çizgi) */
    line: Mask = (x) => ((Math.floor((x - MID) * k + mid) % 3) + 3) % 3 === 0,
    SIDE: Pt[] = [
      [50, 1110],
      [144, 1005],
      [249, 1020],
      [399, 1085],
      [480, 1180],
      [524, 1300],
      [555, 1600],
      [84, 1600],
    ];
  pad.slim = true;
  headBack(pad, 20);
  pad.shape(poly([-88, 860], [88, 860], [88, 1040], [-88, 1040]), P.skinSh, [
    [P.skin, poly([-100, 860], [-36, 860], [-36, 1060], [-100, 1060])],
  ]);
  pad.shape(poly([-110, 1000], [-60, 1050], [60, 1050], [110, 1000], [110, 1600], [-110, 1600]), P.tee, [
    [P.teeSh, poly([40, 1000], [120, 1000], [120, 1600], [40, 1600])],
  ]);
  for (const s of [-1, 1]) {
    const m = poly(...SIDE.map(([u, y]): Pt => [u * s, y]));
    pad.shape(m, P.shirt, [
      [P.stripe, line],
      ...((s > 0
        ? [
            [P.shirtSh, (x: number) => x > MID + 400],
            [P.rim, (x: number, y: number) => lee(m, 24)(x, y) && x > MID + 380],
          ]
        : [[P.shirtSh, (x: number, y: number) => x < MID - 400 && y > 1220]]) as [string, Mask][]),
    ]);
    pad.shape(
      poly([s * 150, 1000], [s * 200, 1080], [s * 88, 1210], [s * 46, 1110]),
      s > 0 ? P.shirt : P.stripe,
    );
  }
  const strap = inLimb(
    at([
      [215, 1090],
      [-190, 1560],
    ]),
    44,
  );
  pad.shape(strap, P.strap, [[P.strapSh, lee(strap, 24, 24)]]);
  headFront(pad, 1, (X, row) => {
    const e = row(655) - 2;
    pad.stamp(X - 12, e, EYE, KEY).stamp(X + 3, e, EYE_B, KEY);
    pad.stamp(X - 11, row(556), BROW, KEY).stamp(X + 4, row(556), flip(BROW), KEY);
    pad.stamp(X - 11, row(772), BLUSH, KEY).stamp(X + 6, row(772), BLUSH, KEY);
    pad.stamp(X - 1, row(722), NOSE, KEY);
    pad.stamp(X - 3, row(826), MOUTH, KEY);
  });
  // kulaklık kabuğunun 1 px'lik sivri ucu bu boyda düğme gibi okunur
  for (const x of [12, 51]) for (const y of [32, 33, 34, 35]) pad.px(INK, x, y);
  return pad.frame(1, [1, 1]);
}
export const PINAR_INK_AVATAR: Record<string, () => InkFrame> = { pinar_avatar: inkAvatar };
