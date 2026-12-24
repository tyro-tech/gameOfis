import { Pad, star } from './brush-fx';
import { BRUSH } from './brush-table';
import type { Pt } from './cel';
import { limb, loc, slab, type Loc } from './ibo-ink-figure';
import { any, INK_PAL as P, inPoly, lee, MID, type InkFrame, type InkPad } from './pinar-ink';
import { STRAW } from './pinar-ink-figure';
import { CANVAS } from './stage-kit';
import { drop, dress, lay, move, orbit, pour, type Fx, type Pour } from './stage-move-kit';
import { pinarPose, type PinarPose } from './stage-pinar';

/**
 * Pınar'ın imza hareketi (karakter seçimi): bardağı geriden savurur, latte tek dalga olup çevresini dolanır, bardak
 * dönüp dalgayı alır, havada bekleyen kapak yerine oturur; tek damla dökülmez, yüzü de değişmez. Malzeme silahınınki
 * (`brush-table.ts latte`: aynı rampa, buz). Poz = `PinarPose`, dalga `stage-move-kit.ts pour`.
 */
const { ramp, accent: ICE = ramp } = BRUSH.latte!,
  /** ortası figürün belinde, bütün tuvali kapsar */
  AT: Pt = [150, 210],
  wave = (paths: [Pt[], Pour][], more?: (p: Pad) => void): Fx => {
    const p = new Pad(148);
    for (const [q, o] of paths)
      pour(
        p,
        q.map(([x, y]): Pt => [x - AT[0], y - AT[1]]),
        o,
      );
    more?.(p);
    return { p, at: AT, ramp };
  },
  /** tuval pikseli → kaynak birimi (kapak ve buz `InkPad` ile çizilir) */
  un = (x: number, y: number): Pt => [(x - CANVAS.at[0]) / CANVAS.k, (y - CANVAS.at[1]) / CANVAS.k + 44];

/** kapak ve pipet havada: (x, y) tuval pikseli, `a` dönüş */
function lid(pad: InkPad, x: number, y: number, a: number) {
  const f: Loc = { o: un(x, y), a },
    tube = (p: Pt[]) =>
      loc(f, any(...p.slice(1).map((b, i) => (u: number, v: number) => limb(16, p[i], b)(u + MID, v)))),
    straw = tube(STRAW);
  pad.shape(straw, P.green, [[P.pink, loc(f, (u, v) => (((u + v * 1.4) % 58) + 58) % 58 < 27)]]);
  const m = loc(
    f,
    inPoly([
      [-153, -48],
      [-129, -60],
      [131, -60],
      [153, -48],
      [153, -12],
      [137, 0],
      [-133, 0],
      [-153, -12],
    ]),
  );
  pad.shape(m, P.tee, [[P.teeSh, loc(f, (_, v) => v > -26)]]);
}
/** buz küpü: silahın buzuyla aynı üç ton */
function ice(pad: InkPad, x: number, y: number, a: number, r = 32) {
  const m = loc({ o: un(x, y), a }, slab(-r, -r, r, r, 8));
  pad.shape(m, ICE[0], [
    [ICE[1], lee(m, 24, 14)],
    [ICE[2], lee(m, 10, 8)],
  ]);
}
const drops =
    (...q: [number, number, number][]) =>
    (p: Pad) => {
      for (const [x, y, r] of q) drop(p, x - AT[0], y - AT[1], r);
    },
  flash = (x: number, y: number, len: number, gap: number, hot: number, seed = 5): Fx => {
    const p = new Pad(len + 2);
    star(p, len, 11, -0.6, seed, gap, hot);
    return { p, at: [x, y], ramp };
  };

const PI = Math.PI;
/** Pozlar (sıra: iki hazırlık, vuruş, üç savrulma, iki oturma) */
export const POSES: PinarPose[] = [
  // 0 bardak yana iner, gövde ona yaslanır
  {
    dip: 2,
    lean: -20,
    knee: 14,
    hair: 30,
    face: { look: -3, mouth: 'smirk' },
    cup: { f: { o: [-488, 1310], a: -0.2 }, elbow: [-584, 1900], look: { straw: STRAW } },
    phone: { f: { o: [430, 1560], a: -0.1 }, elbow: [660, 1920] },
  },
  // 1 en çekik an: diz kırık, bardak geride
  {
    dip: 5,
    lean: -46,
    knee: 30,
    hair: 70,
    face: {
      look: -4,
      mouth: 'smirk',
      brow: [
        ['mad', 2],
        ['mad', 2],
      ],
    },
    cup: { f: { o: [-490, 1450], a: -0.44 }, elbow: [-600, 1930], look: { straw: STRAW } },
    phone: { f: { o: [470, 1700], a: 0.02 }, elbow: [650, 1960] },
  },
  // 2 VURUŞ: kol önden sağa kırbaç gibi, latte bardağın yolunda tek hilal
  {
    dip: -2,
    lean: 70,
    hair: -240,
    lift: 0.62,
    face: {
      look: 4,
      mouth: 'talk',
      brow: [
        ['mad', 2],
        ['mad', 2],
      ],
    },
    cup: { f: { o: [560, 1120], a: 1 }, elbow: [-40, 1700], look: { open: true, level: 0.3 } },
    phone: { f: { o: [720, 2480], a: 2.89 }, elbow: [600, 1800] },
    under(pad) {
      const [dx, dy] = pad.shift;
      pad.shift = [0, 0];
      lay(
        pad,
        wave([
          [
            // bardağın yolu: belin önünden geçip ağzına kıvrılır
            [...orbit([150, 146], 86, 122, PI * 0.9, 0.02, { n: 40 }), [235, 138], [228, 133], [219, 140]],
            {
              seed: 3,
              w: 40,
              heat: 0.24,
              fingers: 5,
              reach: 15,
              side: -1,
              form: (t) => Math.min(1, 0.1 + t * 1.3) * Math.min(1, 0.36 + (1 - t) * 2.4),
            },
          ],
        ]),
        true,
      );
      pad.shift = [dx, dy];
    },
    over(pad) {
      lid(pad, 86, 150, -0.7);
      ice(pad, 246, 92, 0.4);
    },
  },
  // 3 dalga arkaya dolanır, halka kapanır
  {
    dip: -1,
    lean: 84,
    hair: -330,
    lift: 0.66,
    face: {
      look: 4,
      mouth: 'smirk',
      brow: [
        ['rest', 0],
        ['up', -2],
      ],
    },
    cup: { f: { o: [660, 1070], a: 1.2 }, elbow: [20, 1600], look: { open: true, level: 0.9 } },
    phone: { f: { o: [740, 2480], a: 2.8 }, elbow: [620, 1800] },
    behind(pad) {
      lay(
        pad,
        wave([
          [
            orbit([155, 222], 95, 47, 0.1, -PI * 0.96, { rot: -0.14 }),
            { seed: 9, w: 24, fingers: 5, reach: 15, side: -1, heat: 0.1 },
          ],
        ]),
        true,
      );
    },
    over(pad) {
      lay(
        pad,
        wave(
          [
            [
              orbit([155, 222], 95, 47, PI * 0.99, -0.06, { rot: -0.14 }),
              {
                seed: 5,
                w: 30,
                fingers: 7,
                reach: 17,
                heat: 0.08,
                form: (t) => Math.min(1, 0.2 + t * 1.3) * Math.min(1, 0.7 + (1 - t) * 2),
              },
            ],
          ],
          drops([250, 118, 3], [212, 92, 2], [66, 262, 2.4]),
        ),
        true,
      );
      lid(pad, 81, 104, -2.4);
      ice(pad, 247, 66, 1.1);
      ice(pad, 226, 78, 0.2, 26);
    },
  },
  // 4 bardak önden geri döner, dalganın başı içine kıvrılır
  {
    dip: 2,
    lean: 20,
    hair: 90,
    lift: 0.5,
    face: {
      look: -2,
      mouth: 'smirk',
      brow: [
        ['rest', 0],
        ['up', -2],
      ],
    },
    cup: { f: { o: [60, 1500], a: 0.3 }, elbow: [-480, 1820], look: { open: true, level: 1 } },
    phone: { f: { o: [690, 1500], a: 0.4 }, elbow: [600, 1960] },
    behind(pad) {
      lay(
        pad,
        wave([
          [
            [...orbit([152, 190], 90, 34, 0.35, -PI * 0.86, { n: 30 }), [65, 188]],
            { seed: 14, w: 19, fingers: 4, reach: 11, side: -1, form: (t) => 0.25 + 0.75 * t },
          ],
        ]),
        true,
      );
    },
    over(pad) {
      lay(
        pad,
        wave(
          [
            [
              [
                [65, 188],
                [64, 171],
                [70, 153],
                [84, 139],
                [103, 133],
                [125, 137],
                [142, 151],
                [151, 173],
                [154, 196],
              ],
              { seed: 21, w: 22, fingers: 4, reach: 9, form: (t) => 0.9 - 0.42 * t },
            ],
          ],
          drops([60, 214, 2], [128, 122, 1.8]),
        ),
        true,
      );
      lid(pad, 74, 84, -4.3);
      ice(pad, 124, 112, 0.7, 28);
    },
  },
  // 5 bardak yerinde, son akış ve buz içine düşer
  {
    dip: 3,
    lean: -14,
    hair: 120,
    lift: 0.48,
    face: {
      look: -4,
      mouth: 'smirk',
      brow: [
        ['rest', 0],
        ['up', -2],
      ],
    },
    cup: { f: { o: [-500, 1290], a: -0.16 }, elbow: [-600, 1880], look: { open: true, level: 0.35 } },
    phone: { f: { o: [470, 1500], a: 0.04 }, elbow: [650, 1900] },
    over(pad) {
      lay(
        pad,
        wave(
          [
            [
              [
                [126, 150],
                [112, 141],
                [98, 141],
                [87, 150],
                [83, 168],
              ],
              { seed: 30, w: 14, form: (t) => 0.2 + 0.7 * t },
            ],
          ],
          drops([136, 160, 2.6], [144, 176, 1.8], [118, 160, 1.6]),
        ),
        true,
      );
      lid(pad, 80, 128, -0.3);
    },
  },
  // 6 kapak oturur: gövde basar, telefon yerine döner
  {
    dip: 3,
    lean: -6,
    hair: -36,
    face: { lids: true, mouth: 'smirk' },
    cup: { f: { o: [-474, 1206], a: -0.05 }, elbow: [-592, 1866], look: { straw: STRAW } },
    phone: { f: { o: [386, 1448], a: -0.2 }, elbow: [650, 1880] },
    over(pad) {
      lay(pad, wave([], drops([62, 146, 1.6], [106, 142, 2])), true);
    },
  },
  // 7 neredeyse poz
  {
    dip: 1,
    hair: 10,
    face: { mouth: 'smirk' },
    cup: { f: { o: [-474, 1166], a: -0.03 }, elbow: [-590, 1850], look: { straw: STRAW } },
  },
];
/** parlama: vuruşta figürün arkasında dolu, sonra yalnız ışın uçları; kapak oturunca küçük bir "tık" */
const GLOW: Record<number, () => [arka: Fx[], on?: Fx[]]> = {
  2: () => [[flash(232, 120, 48, 0, 0.75)]],
  3: () => [[flash(236, 116, 44, 0.6, 0.35)]],
  6: () => [[], [flash(103, 151, 13, 0, 0.9, 11)]],
};
export const pinarMove = (i: number): InkFrame => {
  const f = pinarPose(POSES[i]);
  return GLOW[i] ? dress(f, ...GLOW[i]()) : f;
};
export const PINAR_MOVE = move(
  ['wind', 100, () => pinarMove(0)],
  ['wind', 150, () => pinarMove(1)],
  ['hit', 50, () => pinarMove(2)],
  ['swing', 80, () => pinarMove(3)],
  ['swing', 110, () => pinarMove(4)],
  ['swing', 120, () => pinarMove(5)],
  ['settle', 160, () => pinarMove(6)],
  ['settle', 170, () => pinarMove(7)],
);
