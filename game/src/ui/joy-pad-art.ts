import { KIT, num } from './kit-ink';

/**
 * Joystick çizimi, mürekkep dili (Cenk 2026-12-22: "mobilde joystick ve ulti butonuna birşey yaptın mı"): ulti yüzüyle
 * (`ui/ulti-face.ts`) aynı aile: kalın mürekkep kontur, halka, ikinci kontur, koyu mor disk, sağ alta sert gölge; topuz
 * hazır ulti gibi krem kâğıt. Parçalar:
 * - `base` dururken: saydam disk, soluk krem halka, dört yön oku (düşmanı örtmez).
 * - `lit` basılıyken: aynı ölçü, dolu kontur, parlak krem halka.
 * - `aimPixels(i)`: topuzun yönü (16 yönden biri): halkada sarı yay + halkanın dışına taşan sarı ok. Topuz tam kayınca
 *   halkayı ±18° örter; yay ±60° olduğu için iki yanından, ok da parmağın önünden görünür.
 * Saf: RGBA dizisi döner (birim testli); dokuyu `ui/joy-pad.ts` kurar. Ölçü sanat pikseli (`PAD.art` mantıksal px).
 */
export const PAD_ART = {
  /** taban ve topuz çapı */
  base: 64,
  knob: 28,
  /** tabanın çevresindeki pay: yön oku ve sert gölge */
  rim: 8,
  /** topuzun çevresindeki pay: sert gölge */
  drop: 2,
  /** yön sayısı (0 = sağ, saat yönünde) */
  dirs: 16,
} as const;
export type PadArtKind = 'base' | 'lit' | 'knob';

export interface PadPixels {
  w: number;
  h: number;
  /** RGBA, satır satır */
  px: Uint8ClampedArray;
}

const INK = num(KIT.ink),
  DISC = 0x241f3a,
  DISC_HI = 0x352d5a;

type Put = (col: number, a?: number) => void;
/** (dx, dy): piksel ortasının merkeze göre yeri */
function paint(size: number, f: (dx: number, dy: number, put: Put) => void): PadPixels {
  const px = new Uint8ClampedArray(size * size * 4),
    c = size / 2;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      f(x + 0.5 - c, y + 0.5 - c, (col, a = 1) =>
        px.set([(col >> 16) & 255, (col >> 8) & 255, col & 255, Math.round(a * 255)], (y * size + x) * 4),
      );
  return { w: size, h: size, px };
}

/** ucu `tip`te, tabanı `root`ta duran üçgenin içi (u: yön boyunca, v: yana) */
const inTip = (u: number, v: number, root: number, tip: number, half: number) =>
  u >= root && u <= tip && Math.abs(v) <= ((tip - u) / (tip - root)) * half;

export function padPixels(kind: PadArtKind): PadPixels {
  if (kind === 'knob') {
    const R = PAD_ART.knob / 2;
    return paint(PAD_ART.knob + 2 * PAD_ART.drop, (dx, dy, put) => {
      const d = Math.hypot(dx, dy);
      if (d > R) {
        if (Math.hypot(dx - 2, dy - 2) <= R) put(INK, 0.85);
        return;
      }
      if (d > R - 1.5) return put(INK);
      // tutma halkası: iki oyuk arasında kabarık başlık, ışık sol üstten
      const lo = dx + dy > R * 0.72;
      if (d > 6.2 && d <= 7.6) return put(num(dx + dy > 0 ? KIT.paperHi : KIT.line));
      if (d <= 6.2) return put(num(dx + dy < -4.5 ? KIT.paperHi : dx + dy > 4.5 ? KIT.line : KIT.paperSh));
      put(num(lo ? KIT.paperSh : dx + dy < -R * 0.72 ? KIT.paperHi : KIT.paper));
    });
  }
  const lit = kind === 'lit',
    R = PAD_ART.base / 2;
  return paint(PAD_ART.base + 2 * PAD_ART.rim, (dx, dy, put) => {
    const d = Math.hypot(dx, dy);
    if (d > R) {
      if (Math.hypot(dx - 2, dy - 2) <= R) put(INK, lit ? 0.7 : 0.35);
    } else if (d > R - 1) put(INK, lit ? 1 : 0.7);
    else if (d > R - 4)
      put(num(d > R - 2 && dx + dy < 0 ? KIT.paperHi : lit ? KIT.paper : KIT.paperSh), lit ? 0.95 : 0.5);
    else if (d > R - 5) put(INK, lit ? 1 : 0.6);
    else {
      // dört yön oku: dönmeden, simetrik
      const ax = Math.abs(dx),
        ay = Math.abs(dy),
        u = Math.max(ax, ay),
        v = Math.min(ax, ay);
      if (inTip(u, v, 19, 25, 6)) put(num(KIT.paper), lit ? 0.9 : 0.5);
      else put(dx + dy < -R * 0.72 ? DISC_HI : DISC, lit ? 0.42 : 0.3);
    }
  });
}

/** Topuzun yönü (rad, ekran: aşağı +) → 0..15 */
export const aimIndex = (x: number, y: number) =>
  (Math.round((Math.atan2(y, x) / (Math.PI * 2)) * PAD_ART.dirs) + PAD_ART.dirs) % PAD_ART.dirs;

/** `i` yönündeki vurgu: halkada sarı yay + dışarı taşan mürekkep konturlu ok. */
export function aimPixels(i: number): PadPixels {
  const R = PAD_ART.base / 2,
    a = (i / PAD_ART.dirs) * Math.PI * 2,
    cos = Math.cos(a),
    sin = Math.sin(a);
  return paint(PAD_ART.base + 2 * PAD_ART.rim, (dx, dy, put) => {
    const u = dx * cos + dy * sin,
      v = dy * cos - dx * sin,
      d = Math.hypot(dx, dy),
      off = Math.abs(Math.atan2(v, u)) * (180 / Math.PI);
    if (inTip(u, v, R - 4, R + 6, 6.6)) put(num(v * cos + u * sin < R * sin ? KIT.yellowHi : KIT.yellow));
    else if (inTip(u, v, R - 4, R + 8, 9)) put(INK);
    else if (d <= R - 1 && d > R - 4 && off < 63)
      put(off > 60 ? INK : num(d > R - 2 && dx + dy < 0 ? KIT.yellowHi : KIT.yellow));
  });
}
