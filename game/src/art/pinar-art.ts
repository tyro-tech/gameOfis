import { Cel, tones, toneOf, type Pt } from './cel';
import type { HeroLook } from './hero-look';

/**
 * Ice Latte Pınar v2 (Cenk 2026-12-22: "ana karakter pınara da el atabilir miyiz"): oyuna `art/hero-look.ts` kaydıyla bağlı (`PINAR_LOOK`).
 * Kimlik: siyah uzun saç + topuz, önü açık açık mavi çizgili bol gömlek, beyaz tişört, koyu kot, kürklü kahverengi bot,
 * çapraz mini çanta, pembe telefon, elinde ice latte. Sahada kulaklık yok; büyük figürde pembe kulaklık ve oje.
 *
 * Saha seti 64×60, sağa bakan 3/4 önden; adlar atlasla aynı (`pinar_idle_0`…). Boy çizgisiyle 37 px; ilk denemeye göre
 * bacak uzun, gövde ve kol ince (Cenk: "daha fit, bir tık uzun bacak", irileşmeden). Gövde, saç, kol ve bacak
 * `art/cel.ts` hacmiyle, yüz ve bardak elle piksel haritasıyla çizilir. Poz = iskelet (`PinarPose`); saç, topuz, etek
 * ve bardak gövdeyi geriden izler. Taban çizgisi y=46, çapa `PINAR_ANCHOR` eski atlasla aynı dünya noktası.
 *
 * Büyük figür 120×92 (`pinarf_0..4`): bekleyiş, yudum, gerilme, latteyi fırlatma, story. ×4'te yüzü eski büstün
 * (64×72, ×5) yüzü kadar. Yüz kapak görselinden: ağır kapak, iri koyu iris, düz kaş, allık.
 */

export const HAIR = tones('#100e17', '#171520', '#1f1c2b', '#2b283b', '#423e61', '#6a689c');
export const SHIRT = tones('#5b80b8', '#83a8d8', '#a3c5ea', '#c6dff7', '#e6f2fe', '#ffffff');
export const TEE = tones('#787c96', '#a9adc4', '#d3d6e4', '#f7f5f1', '#ffffff', '#ffffff');
export const JEANS = tones('#10152a', '#1a2342', '#273660', '#3a4f8a', '#5a74b4', '#8ca6dc');
export const JEANS_FAR = tones('#0e1224', '#151c36', '#1e2a4d', '#2b3c6c', '#3f558f', '#5a74b4');
export const BOOT = tones('#2a130c', '#472414', '#6c3b20', '#955a32', '#bd7d4a', '#e8b27c');
export const FUR = tones('#7a5a40', '#ac8a66', '#d8bc95', '#f4e3c4', '#fff7e4', '#ffffff');
export const SKIN = tones('#8a4a3c', '#b56b50', '#d98f69', '#f0b88e', '#ffd9b2', '#ffeed4');
export const BAG = tones('#2a140c', '#472514', '#6b3b20', '#925730', '#ba7a46', '#e2a86c');
const STRAP = '#6b3b20',
  GOLD = '#f2c14e';

/** harf → renk (baş, topuz, bardak, telefon haritaları) */
export const KEY: Record<string, string> = {
  k: '#171520',
  n: '#1f1c2b',
  h: '#2b283b',
  H: '#423e61',
  s: '#6a689c',
  L: '#fdd2a6',
  S: '#eeb287',
  d: '#d08a63',
  D: '#a85f49',
  B: '#2a1d2a',
  l: '#1a1019',
  w: '#fffdf6',
  W: '#d9cfd0',
  e: '#24110d',
  i: '#74401f',
  b: '#f08a88',
  m: '#9c3a48',
  r: '#e58a90',
  t: '#ffffff',
  // bardak
  '0': '#ffffff',
  '1': '#e4eaf4',
  '2': '#a9b4cc',
  '3': '#4a2616',
  '4': '#74401f',
  '5': '#b97b46',
  '6': '#dca86e',
  '7': '#f3ddb8',
  '8': '#d9f0fb',
  '9': '#c9a27a',
  g: '#37c07a',
  p: '#ff6fa6',
  q: '#ffb7d3',
  P: '#c43574',
};

export type Eyes = 'half' | 'blink' | 'open' | 'grit' | 'shout' | 'out';
/** Baş 13×12: v2'nin başı (yüz aynı); bacağa giden pay için tepeden bir satır, sağdan bir sütun dar. */
export const HEAD = [
  '.hhHHHhhnhhh.',
  'hhHsHhhnLnhhn',
  'hHsHhhnLLSnhn',
  'hHHhhnLLLSSnn',
  'hHhhnLLLLSSSn',
  'hhhnLLLLLSSSn',
  'hhhnLLLLLSSSn',
  'hhhnLLLLLSSSn',
  'hhnnbbLLdSbbn',
  'hnnnLLLSSSSSn',
  'hnn.dSSSSSd.n',
  '.n...dddd...n',
];
/** köşe, çene altı ortasına göre */
const HEAD_AT: Pt = [-7, -11];
/** topuz: v2'nin yuvarlağı, bir satır kısa; altında lastik gölgesi (taca biner) */
export const BUN = ['.hHh.', 'hsHhn', 'hHhnn', '.kkk.'];
const BUN_AT: Pt = [-5, -14];
/** kaş, kapak, göz, ağız; köşe baş haritasında (4, 3) */
export const EYES: Record<Eyes, string[]> = {
  half: ['BBB..BB', '.......', 'llll.lll', 'wee..we', 'wei..wi', '.......', '.......', '..mm...'],
  blink: ['BBB..BB', '.......', '.......', 'llll.lll', '.dd...d', '.......', '.......', '..mm...'],
  open: ['BBB..BB', '.......', 'llll.lll', 'wee..we', 'wei..wi', 'wee..we', '.......', '..mm...'],
  grit: ['.......', 'BB....BB', '.BBBBBB.', 'wee..we', 'wei..wi', '.......', '.mmmmm.', '.wwwww.'],
  shout: ['BB...BB', '.......', 'llll.lll', 'wee..we', 'wee..we', '.......', '..mmm..', '..mrm..'],
  out: ['BBB..BB', '.......', '.......', 'l.l..l.l', '.l....l.', 'l.l..l.l', '.......', '..mmm..'],
};
const EYES_AT: Pt = [4, 3];
const CUP = [
  '..gp.....',
  '....g....',
  '....p....',
  '.0001112.',
  '000011122',
  '.8333343.',
  '.8088334.',
  '.8088334.',
  '.8444454.',
  '.8555565.',
  '.8666676.',
  '..77777..',
  '..77777..',
];
/** elin (avuç ortası) bardak haritasındaki yeri */
const CUP_AT: Pt = [3, 10];

interface Arm {
  el: Pt;
  ha: Pt;
}
export interface PinarPose {
  x?: number;
  y?: number;
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  hair?: Pt;
  bun?: Pt;
  hem?: Pt;
  near: Arm;
  far: Arm;
  phone?: boolean;
  /** eldeki bardak: dik, geri yatık, boş el */
  cup?: 'up' | 'slosh' | 'none';
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

export const PINAR_W = 64,
  PINAR_H = 60,
  PINAR_FOOT = 45;
/** Atlas çapası: eski karede 31/34 (taban çizgisinin 3 px üstü); yeni karede aynı dünya noktası */
export const PINAR_ANCHOR = { x: 0.5, y: 44 / PINAR_H };
const CX = 31.5,
  /** kalça ve çene altı yüksekliği (tabandan): v2'den 3 px uzun bacak, aynı toplam boy */
  HIP = -12.4,
  NECK = -21;

/** İki kemikli bacak: diz öne kırılır; ince uzun kot, kısa bot. */
function leg(c: Cel, far: boolean, hip: Pt, foot: Pt) {
  const fx = CX + foot[0],
    y = PINAR_FOOT + 1 - foot[1],
    ax = fx - 0.3,
    ay = y - 3.4,
    dx = ax - hip[0],
    dy = ay - hip[1],
    d = Math.hypot(dx, dy) || 1,
    B = 0.75 * Math.sqrt(Math.max(0, 4.5 * 4.5 - (d * d) / 4)),
    kn: Pt = [(hip[0] + ax) / 2 + (dy / d) * B, (hip[1] + ay) / 2 - (dx / d) * B];
  c.limb(far ? JEANS_FAR : JEANS, [
    [hip[0], hip[1], 2.35],
    [kn[0], kn[1], 1.95],
    [ax, ay, 1.75],
  ]);
  const id = c.fill(BOOT, [fx - 4, y - 4, fx + 5, y - 1], (px, py) => {
    const nx = (px - fx - 0.5) / 3,
      ny = (py - y + 0.2) / 3.2;
    return nx * nx + ny * ny <= 1 && py < y ? toneOf(nx * 0.8, ny * 0.85) : 0;
  });
  c.line(
    '#2a130c',
    [
      [fx - 4, Math.round(y) - 1],
      [fx + 5, Math.round(y) - 1],
    ],
    id,
  );
  c.limb(
    FUR,
    [
      [fx - 1.4, y - 3.6, 0.9],
      [fx + 1.1, y - 3.6, 0.9],
    ],
    { edge: 'none' },
  );
}

function stampAt(c: Cel, rows: string[], x: number, y: number) {
  c.stamp(Math.round(x), Math.round(y), rows, KEY);
}

/** yürürken buz ve pipet oynar: ikinci bardak haritası */
const SLOSH = CUP.map((q, i) =>
  i < 1
    ? `.${q.slice(0, -1)}`
    : /[8]0|088|883/.test(q)
      ? q.replace(/^\.(.)(.+)(.)\.$/, (_, a, b, z) => `.${a}${[...b].reverse().join('')}${z}.`)
      : q,
);
/** haritayı 90° çevir: `ccw` sırtüstü (yüz yukarı), `cw` öne savrulan bardak */
const ccw = (m: string[]) => {
  const w = Math.max(...m.map((q) => q.length));
  return Array.from({ length: w }, (_, r) => m.map((q) => q[w - 1 - r] ?? '.').join(''));
};
const cw = (m: string[]) => {
  const w = Math.max(...m.map((q) => q.length));
  return Array.from({ length: w }, (_, r) => m.map((_q, i) => m[m.length - 1 - i][r] ?? '.').join(''));
};

function arm(c: Cel, s: Pt, a: Arm, far: boolean) {
  const el: Pt = [s[0] + a.el[0], s[1] + a.el[1]],
    ha: Pt = [s[0] + a.ha[0], s[1] + a.ha[1]],
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    w: Pt = [ha[0] - ((ha[0] - el[0]) / d) * 1.4, ha[1] - ((ha[1] - el[1]) / d) * 1.4],
    r = far ? 1.7 : 1.85;
  c.ball(SKIN, ha[0], ha[1], 1.5, 1.5);
  c.limb(
    SHIRT,
    [
      [s[0], s[1], r],
      [el[0], el[1], r],
      [w[0], w[1], r],
    ],
    { cast: far ? undefined : [1, 0] },
  );
  return ha;
}

export function pinarFigure(o: PinarPose): Cel {
  const c = new Cel(PINAR_W, PINAR_H),
    X = CX + (o.x ?? 0),
    Y = PINAR_FOOT + 1 + (o.y ?? 0),
    ln = o.lean ?? 0,
    // gövde yerel → kare: kalçada sıfır, omuzda `lean` kadar öne
    T = (x: number, y: number): Pt => [X + x + (ln * (HIP - y)) / 9, Y + y];
  o.under?.(c);
  const hd = T((o.head?.[0] ?? 0) + 0.6, NECK + (o.head?.[1] ?? 0)),
    [sx, sy] = o.hair ?? [0, 0];
  // arka saç: sırt boyunca iner, uçları gövdeyi geriden izler
  {
    const a = (u: number, v: number): Pt => [hd[0] + u, hd[1] + v],
      id = c.poly(
        HAIR,
        [
          a(-6, -8),
          a(-7, -2),
          a(-7.8 + sx * 0.3, 3 + sy * 0.2),
          a(-8 + sx * 0.7, 7 + sy * 0.6),
          a(-7 + sx, 10.8 + sy),
          a(-5.8 + sx * 0.9, 9.4 + sy),
          a(-4.6 + sx * 0.8, 11 + sy * 0.8),
          a(-2.2 + sx * 0.4, 8.6),
          a(2, 2),
          a(2, -8),
        ],
        (x, y) => toneOf((x - hd[0] + 4.2 - sx * (y - hd[1]) * 0.07) / 5.2, (y - hd[1] - 1) / 22),
      );
    c.crease(id, 1, [a(-6, 0), a(-6.4 + sx * 0.4, 5), a(-6.4 + sx * 0.8, 8.4 + sy)]);
    c.crease(id, -1, [a(-4.6, 2), a(-4.6 + sx * 0.4, 6), a(-4.6 + sx * 0.8, 9.4 + sy)]);
  }
  leg(c, true, T(1.6, HIP), o.feet[1]);
  leg(c, false, T(-1.2, HIP), o.feet[0]);
  const fs = T(3.2, NECK + 2.4),
    ns = T(-3.4, NECK + 2.6);
  const fh = arm(c, fs, o.far, true);
  // gövde: beyaz tişört, üstünde önü açık bol gömlek (iki kanat), etek savrulur
  const [hx, hy] = o.hem ?? [0, 0],
    HEM = HIP - 0.4;
  c.poly(TEE, [T(-2, NECK), T(3, NECK), T(3, HEM), T(-1.8, HEM)], (x, y) =>
    toneOf((x - T(0.6, 0)[0]) / 4.6, (y - Y - HEM + 6) / 16),
  );
  const light = (x: number, y: number) => toneOf((x - X + 0.3) / 8, (y - Y + 17) / 15);
  const L = c.poly(
      SHIRT,
      [
        T(-1.2, NECK),
        T(-3.4, NECK + 0.4),
        T(-4.6, NECK + 2.2),
        T(-4.5 + hx * 0.5, NECK + 5.2),
        T(-5 + hx, HEM + 0.3 + hy),
        T(-2.6 + hx * 0.7, HEM + 0.6 + hy * 0.6),
        T(-1.2 + hx * 0.3, HEM + 0.1),
        T(-0.8, NECK + 6),
        T(-0.1, NECK + 2),
      ],
      light,
      { cast: [1, 0] },
    ),
    R = c.poly(
      SHIRT,
      [
        T(2.4, NECK),
        T(3.8, NECK + 0.4),
        T(4.5, NECK + 2.2),
        T(4.4, NECK + 5.2),
        T(4.8 + hx * 0.5, HEM + 0.1 + hy * 0.6),
        T(3 + hx * 0.3, HEM + 0.2),
        T(2.7, NECK + 6),
        T(2.4, NECK + 2),
      ],
      light,
    );
  c.crease(L, -1, [T(-2.6, NECK), T(-2.8, NECK + 5), T(-3 + hx * 0.8, HEM + 3)]);
  c.crease(R, -1, [T(3.7, NECK), T(3.7, NECK + 5), T(4 + hx * 0.3, HEM + 3)]);
  // çapraz kayış + mini çanta (uzak kalçada)
  c.line(STRAP, [T(-2, NECK), T(0.9, NECK + 4.4), T(3.4, HEM - 1)]);
  c.poly(BAG, [T(2.1, HEM - 1.4), T(5.9, HEM - 1.4), T(5.9, HEM + 1.9), T(2.2, HEM + 1.9)], (_, y) =>
    y < T(0, HEM)[1] ? 4 : 3,
  );
  c.px(GOLD, ...T(3.8, HEM + 0.4));
  // baş
  c.limb(SKIN, [
    [hd[0], hd[1] - 1, 1.7],
    [T(0.6, NECK)[0], T(0, NECK + 0.8)[1], 1.7],
  ]);
  const hxr = Math.round(hd[0]),
    hyr = Math.round(hd[1]);
  const [bx, by] = o.bun ?? [0, 0];
  stampAt(c, HEAD, hxr + HEAD_AT[0], hyr + HEAD_AT[1]);
  stampAt(c, BUN, hxr + BUN_AT[0] + bx, hyr + BUN_AT[1] + by);
  stampAt(c, EYES[o.eyes ?? 'half'], hxr + HEAD_AT[0] + EYES_AT[0], hyr + HEAD_AT[1] + EYES_AT[1]);
  // uzak yanda göğse inen ön tutam
  c.limb(
    HAIR,
    [
      [hxr + 5, hyr - 2, 1],
      [hxr + 5 + sx * 0.2, hyr + 1, 1],
      [hxr + 4.4 + sx * 0.5, hyr + 3.8 + sy * 0.5, 0.75],
    ],
    { edge: 'none' },
  );
  // bardak + saran parmaklar
  const fx = Math.round(fh[0]),
    fy = Math.round(fh[1]);
  if (o.cup !== 'none') {
    stampAt(c, o.cup === 'slosh' ? SLOSH : CUP, fx - CUP_AT[0], fy - CUP_AT[1]);
    c.box(KEY.S, fx - 2, fy - 1, 3, 1)
      .box(KEY.d, fx - 2, fy, 3, 1)
      .box(KEY.S, fx - 2, fy + 1, 2, 1);
  }
  const nh = arm(c, ns, o.near, false);
  if (o.phone !== false) {
    const px = Math.round(nh[0]) - 2,
      py = Math.round(nh[1]) - 1;
    c.box(KEY.p, px, py, 4, 5)
      .box(KEY.q, px, py, 1, 4)
      .box(KEY.P, px + 3, py + 1, 1, 4);
    c.px('#5a1636', px + 1, py + 1);
    c.box(KEY.S, px + 2, py + 2, 2, 1).px(KEY.d, px + 3, py + 3);
  }

  o.after?.(c);
  return c;
}

// ---------- pozlar ----------
const NEAR: Arm = { el: [-1.8, 3.2], ha: [-1.4, 6.4] },
  FAR: Arm = { el: [1.6, 4], ha: [6, 3.2] };
const pick = <T>(i: number, ...v: T[]): T => v[i % v.length];

function idleF(i: number) {
  return pinarFigure({
    feet: [
      [-2.4, 0],
      [2.4, 0],
    ],
    y: pick(i, 0, 0, 1, 1),
    bun: pick<Pt>(i, [0, 0], [0, 0], [0, -1], [0, 0]),
    near: NEAR,
    far: { el: FAR.el, ha: [6, pick(i, 3.2, 3.2, 2.6, 3.2)] },
    hair: pick<Pt>(i, [0, 0], [-0.6, 0.4], [-0.8, -1], [-0.2, -0.4]),
    hem: pick<Pt>(i, [0, 0], [0, 0.2], [-0.4, -0.6], [-0.2, 0]),
  });
}

/** Yürüyüş: temas, iniş, geçiş × 2; saç, topuz, etek ve bardak gövdeyi bir kare geriden izler. */
function walkF(i: number) {
  const foot = (j: number): Pt =>
      pick<Pt>(j, [4.2, 0], [1.4, 0], [-1.8, 0], [-4.2, 0.6], [-1.6, 3], [2.4, 2.2]),
    y = (j: number) => pick(j, 1, 0, -1),
    lag = y(i + 5) - y(i);
  return pinarFigure({
    feet: [foot(i), foot(i + 3)],
    y: y(i),
    lean: 1,
    bun: [i % 3 === 2 ? 0 : -1, lag > 0 ? 1 : 0],
    hair: [pick(i, -1, -2, -1.4, -0.4, -1.6, -2), lag * 0.9],
    hem: [pick(i, -1.6, -1, -0.4, -1.2, -1.6, -0.6), lag * 0.5],
    near: {
      el: pick<Pt>(i, [-3, 2.6], [-2.4, 3], [-1.4, 3.2], [-0.6, 3.4], [-1.2, 3.2], [-2.4, 3]),
      ha: pick<Pt>(i, [-4.6, 5.2], [-3, 6.2], [-0.6, 6.6], [1.6, 6], [0.2, 6.6], [-3, 6.2]),
    },
    far: { el: [1.6, 4], ha: [6, 3.2 + lag * 0.5] },
    cup: i % 3 === 1 ? 'slosh' : 'up',
  });
}

const COFFEE = '#8a4f28',
  CREAM = '#f3ddb8',
  CARAMEL = '#c98a50';
const drop = (c: Cel, x: number, y: number, r: number) =>
  c.ball(tones('#3a1c10', '#5a3018', '#8a4f28', '#b97b46', '#f3ddb8', '#ffffff'), x, y, r, r);
const ice = (c: Cel, x: number, y: number) =>
  c
    .box('#d9f0fb', x, y, 2, 2)
    .px('#ffffff', x, y)
    .px('#9fc4dc', x + 1, y + 1);

/** Latte fırlatma: bardak başın yanına gerilir, tüm gövdeyle öne savrulur (kahve yayı), sonra yenisi gelir. */
function attackF(i: number) {
  const P: PinarPose[] = [
    {
      feet: [
        [-3, 0],
        [3, 0],
      ],
      y: 1,
      lean: -1,
      eyes: 'grit',
      hair: [0.4, -0.4],
      near: { el: [-0.6, 3.4], ha: [2.4, 5] },
      far: { el: [3, 1.6], ha: [6.4, -2] },
    },
    {
      feet: [
        [-3.6, 0],
        [4.4, 1.4],
      ],
      x: -1,
      lean: -3,
      eyes: 'grit',
      hair: [2, 0.6],
      bun: [-1, 0],
      hem: [0.6, 0],
      near: { el: [1.4, 2.8], ha: [5.4, 2.4] },
      far: { el: [4, -1.6], ha: [6.6, -6.6] },
    },
    {
      feet: [
        [-6, 0.4],
        [6, 0],
      ],
      x: 1,
      y: 1,
      lean: 4,
      eyes: 'shout',
      hair: [-5, -3],
      bun: [-1, 0],
      hem: [-2.6, -1],
      near: { el: [-3.4, 1.4], ha: [-6.4, 3.2] },
      far: { el: [4.4, 0.4], ha: [9.4, 0.8] },
      cup: 'none',
      under: (c) => arc(c, 0),
      after: (c) => {
        stampAt(c, cw(CUP), 48, 22);
        drop(c, 57, 16, 1.5);
        drop(c, 52, 13, 1.1);
      },
    },
    {
      feet: [
        [-6, 0.6],
        [6, 0],
      ],
      x: 1,
      y: 1,
      lean: 4.4,
      eyes: 'shout',
      hair: [-1.4, -1.6],
      hem: [-1, -0.4],
      near: { el: [-3, 2], ha: [-5.4, 4.6] },
      far: { el: [4, 1.6], ha: [8.4, 3.4] },
      cup: 'none',
      under: (c) => arc(c, 1),
      after: (c) => {
        drop(c, 57, 21, 1.8);
        drop(c, 53, 34, 1.3);
        drop(c, 60, 32, 1.1);
        ice(c, 58, 26);
        ice(c, 53, 17);
      },
    },
    {
      feet: [
        [-5, 0],
        [5, 0],
      ],
      y: 1,
      lean: 2.6,
      eyes: 'half',
      hair: [1.4, 0.4],
      hem: [0.8, 0],
      near: { el: [-2.4, 2.8], ha: [-3.4, 6] },
      far: { el: [2.8, 3], ha: [6.4, 5] },
      cup: 'none',
    },
    {
      feet: [
        [-3.4, 0],
        [3.4, 0],
      ],
      lean: 0.6,
      eyes: 'blink',
      hair: [0.6, 0.6],
      near: NEAR,
      far: { el: [1.4, 4], ha: [3.6, 5.4] },
      cup: 'none',
    },
    {
      feet: [
        [-2.4, 0],
        [2.4, 0],
      ],
      y: -1,
      eyes: 'half',
      hair: [-0.4, 0.8],
      bun: [0, 1],
      near: NEAR,
      far: { el: [1.8, 3], ha: [6, 1.4] },
      cup: 'slosh',
    },
  ];
  return pinarFigure(P[i]);
}

/** Fırlatma izi: başın üstünden ele inen kahve yayı (0 dolu, 1 sönen kırıntı). */
function arc(c: Cel, k: 0 | 1) {
  const cx = 35,
    cy = 31;
  c.light((x, y) => {
    const dx = x - cx,
      dy = y - cy,
      d = Math.hypot(dx * 0.94, dy),
      u = (Math.atan2(dy, dx) + 1.75) / (k ? 1.85 : 1.55); // 0 arka üst → 1 el
    if (u < 0 || u > 1) return null;
    const w = k ? 2 * u : 0.6 + 4.2 * u,
      e = Math.abs(d - 19);
    if (e > w || (k && (u < 0.3 || Math.floor(u * 11 + (d > 19 ? 0.5 : 0)) & 1))) return null;
    return e < w * 0.35 ? '#fff6e4' : e < w * 0.62 ? CREAM : e < w * 0.84 ? CARAMEL : COFFEE;
  });
}

export interface PinarFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
/** Vuruş anı beyaz silueti (eski setin `hit_0` kuralı). */
const flash = (c: Cel): PinarFrame => ({
  w: c.w,
  h: c.h,
  pixels: () => {
    const d = c.pixels();
    for (let i = 0; i < d.length; i += 4)
      if (d[i + 3]) {
        const ink = d[i] === 0x15 && d[i + 1] === 0x17 && d[i + 2] === 0x1c;
        d[i] = ink ? 0xec : 255;
        d[i + 1] = ink ? 0xe4 : 255;
        d[i + 2] = ink ? 0xf8 : 255;
      }
    return d;
  },
});

function hitF(i: number): PinarFrame {
  const recoil = (k: number, o: Partial<PinarPose> = {}) =>
    pinarFigure({
      feet: [
        [-2.4 - k, 0],
        [2.4 + k * 0.4, k > 2 ? 1 : 0],
      ],
      x: -k * 0.5,
      lean: -k,
      eyes: k > 1 ? 'grit' : 'half',
      hair: [k, -k * 0.6],
      hem: [k * 0.4, -k * 0.2],
      bun: [k > 1 ? 1 : 0, 0],
      near: { el: [-1.4 + k * 0.4, 3], ha: [-1.4 + k * 1.4, 6 - k * 0.8] },
      far: { el: [1.8, 3.6], ha: [6, 3.2 - k * 0.8] },
      cup: 'slosh',
      ...o,
    });
  if (i === 0) return flash(recoil(3));
  if (i === 1)
    return recoil(3, {
      after: (c) => {
        drop(c, 47, 13, 1.3);
        drop(c, 51, 17, 1.6);
      },
    });
  return recoil(1);
}

/** Sırtüstü yatış: baş solda, yüz yukarı; `phone`: kolu dimdik, hâlâ çekiyor. */
function lying(o: {
  y?: number;
  eyes: Eyes;
  phone?: number;
  knee?: number;
  hair?: number;
  after?: (c: Cel) => void;
  under?: (c: Cel) => void;
}) {
  const c = new Cel(PINAR_W, PINAR_H),
    G = PINAR_FOOT + 1 - (o.y ?? 0),
    h = o.hair ?? 0;
  o.under?.(c);
  // yere yayılan saç
  c.poly(
    HAIR,
    [
      [14, G - 7],
      [9 - h, G - 5],
      [6 - h, G - 1 - h * 0.5],
      [10, G],
      [26, G],
      [31, G - 1.5],
      [30, G - 5],
      [24, G - 8],
    ],
    (_, y) => (y < G - 3 ? 3 : 2),
  );
  // uzak bacak düz, yakın bacak dizden kırık
  const boot = (x: number, y: number) => {
    c.limb(
      FUR,
      [
        [x - 1.6, y - 1.6, 1.2],
        [x - 1.6, y + 1.4, 1.2],
      ],
      { edge: 'shade' },
    );
    c.fill(BOOT, [x - 1, y - 6, x + 4, y + 3], (px, py) => {
      const nx = (px - x - 0.6) / 2.8,
        ny = (py - y + 1.2) / 3.9;
      return nx * nx + ny * ny <= 1 ? toneOf(nx * 0.8, ny * 0.8) : 0;
    });
  };
  c.limb(JEANS_FAR, [
    [39, G - 3.8, 2.1],
    [46, G - 3.2, 1.9],
    [51, G - 3.2, 1.8],
  ]);
  boot(53.4, G - 3.2);
  const k = o.knee ?? 0;
  c.limb(JEANS, [
    [38, G - 2.8, 2.4],
    [44.4, G - 3.4 - k, 2.1],
    [49, G - 2.4, 1.85],
  ]);
  boot(51, G - 2.2);
  // tişört (yüzü yukarıda), altında yere serilen gömlek
  c.poly(
    SHIRT,
    [
      [28, G - 7],
      [33, G - 8.4],
      [40, G - 7.6],
      [42.6, G - 3],
      [43, G],
      [28, G],
      [27, G - 3],
    ],
    (x, y) => toneOf((x - 36) / 12, (y - G + 3) / 8),
  );
  c.poly(
    TEE,
    [
      [29, G - 7.4],
      [34, G - 8.6],
      [40, G - 7.4],
      [40.6, G - 5],
      [30, G - 5],
    ],
    (_x, y) => (y < G - 6.6 ? 4 : 3),
    { edge: 'shade' },
  );
  c.line(STRAP, [
    [31, G - 8],
    [38, G - 4],
  ]);
  c.poly(
    BAG,
    [
      [37, G - 5],
      [41, G - 5],
      [41, G - 1],
      [37, G - 1],
    ],
    () => 3,
  );
  c.px(GOLD, 39, G - 4);
  stampAt(c, ccw(BUN), 12, G - 8);
  stampAt(c, ccw(HEAD), 15, G - 13);
  // göz haritası başla birlikte döner (köşe: baş haritasında sütun 4, satır 4)
  const e = ccw(EYES[o.eyes].map((q) => q.padEnd(8, '.')));
  stampAt(c, e, 18, G - 14 + (14 - 4 - 8));
  if (o.phone) {
    const y = G - 8 - o.phone;
    c.limb(SHIRT, [
      [31.5, G - 5, 2.1],
      [32, G - 8, 2.1],
      [32.6, y + 3.4, 1.9],
    ]);
    c.ball(SKIN, 32.8, y + 1, 1.7, 1.7);
    c.box('#c43574', 30, y - 4, 6, 4)
      .box('#ff6fa6', 30, y - 4, 6, 3)
      .box('#ffb7d3', 30, y - 4, 5, 1);
  } else
    c.limb(SHIRT, [
      [31, G - 4, 2.1],
      [35, G - 2.6, 2.1],
      [38, G - 2, 1.9],
    ]);
  o.after?.(c);
  return c;
}

/** Yığılma: bardak elden fırlar, dizler çözülür, sırtüstü; latte dimdik göbeğine konar (dökülmez), kol telefonla kalkar. */
function deathF(i: number): PinarFrame {
  const cup = (m: string[], x: number, y: number) => (c: Cel) => stampAt(c, m, x, y);
  if (i === 0)
    return pinarFigure({
      feet: [
        [-3, 0],
        [3, 0],
      ],
      x: -1,
      lean: -2.4,
      eyes: 'shout',
      hair: [2.4, -1],
      near: { el: [-2.6, 1.6], ha: [-5, 0] },
      far: { el: [2.6, 2], ha: [6.4, -1.6] },
      cup: 'slosh',
    });
  if (i === 1)
    return pinarFigure({
      feet: [
        [-2, 0],
        [5, 1.6],
      ],
      x: -3,
      y: 1,
      lean: -4.4,
      eyes: 'shout',
      hair: [3, -3],
      bun: [1, -1],
      hem: [1, -1],
      near: { el: [-2.8, 0], ha: [-5, -3.4] },
      far: { el: [3.4, 0], ha: [6.6, -3.4] },
      cup: 'none',
      after: cup(CUP, 42, 6),
    });
  if (i === 2)
    return pinarFigure({
      feet: [
        [2, 0],
        [8, 2.4],
      ],
      x: -5,
      y: 5,
      lean: -5.4,
      eyes: 'out',
      hair: [2, -7],
      bun: [1, -1],
      hem: [1, -2.4],
      near: { el: [-2.4, -1.6], ha: [-4, -5.4] },
      far: { el: [3, -1.6], ha: [5, -5.4] },
      cup: 'none',
      after: cup(CUP, 40, 1),
    });
  if (i === 3) return lying({ y: 3, eyes: 'out', knee: 5, hair: -2, after: cup(CUP, 35, 9) });
  if (i === 4)
    return lying({
      eyes: 'out',
      knee: 4,
      hair: 2,
      after: (c) => {
        stampAt(c, SLOSH, 35, 28);
        drop(c, 34, 25, 1.2);
        drop(c, 46, 24, 1.4);
      },
    });
  return lying({
    eyes: i === 5 ? 'blink' : 'half',
    knee: 3,
    phone: i === 5 ? 3 : 8,
    after: cup(CUP, 35, 27),
  });
}

export const PINAR_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => PinarFrame }
> = {
  pinar_idle: { n: 4, fps: 6, repeat: -1, f: idleF },
  pinar_walk: { n: 6, fps: 10, repeat: -1, f: walkF },
  pinar_attack: { n: 7, fps: 16, repeat: 0, f: attackF },
  pinar_hit: { n: 3, fps: 12, repeat: 0, f: hitF },
  pinar_death: { n: 7, fps: 12, repeat: 0, f: deathF },
};
/** Kare adı → çizim (saf; adlar atlas adlarıyla aynı). */
export const PINAR_FRAMES: Record<string, () => PinarFrame> = Object.fromEntries(
  Object.entries(PINAR_ANIMS).flatMap(([k, d]) =>
    Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
  ),
);

// ---------- büyük figür (kahraman girişi, boss girişi) ----------
export const F_SKIN = tones('#8c4a3a', '#b5694c', '#d58d64', '#ecb083', '#fbd0a3', '#ffe8c8');
export const F_PINK = tones('#6e1f42', '#a83a66', '#d95f90', '#ff8db5', '#ffb9d2', '#ffe6ef');
export const F_CUSH = tones('#3a1226', '#541a36', '#7a2850', '#a83a66', '#c9557f', '#ff8db5');
export const F_HAND = tones('#b5694c', '#c97c58', '#dc956c', '#efb488', '#fbd0a3', '#ffe8c8');
const F_LID = tones('#76809c', '#9aa5bf', '#c3ccde', '#e9eef6', '#ffffff', '#ffffff');
/** bardağın içi: ton = katman (kahve, kahve-süt, karamel, krema, plastik parıltısı) */
const F_DRINK = tones('#7d8fae', '#43200f', '#6e3b1d', '#b97b46', '#f1dcb8', '#e8f6fd');
const F_STRAW = tones('#145c38', '#1c7a4a', '#2a9d60', '#3fc47c', '#7be0a6', '#d2f8e0');
const F_ICE = tones('#8fb6d0', '#a9cfe4', '#c4e3f2', '#dff3fc', '#ffffff', '#ffffff');
const F_COFFEE = tones('#2e150a', '#4a2412', '#74401f', '#a9683a', '#e9c998', '#fff6e4');
/** çizim tuvali; giriş karesi `CROP` ile daraltılır */
const DRAW_W = 164,
  DRAW_H = 116;
export const FIGURE_W = 120,
  FIGURE_H = 92;

export const EYE_KEY: Record<string, string> = {
  l: '#1a0f1c',
  c: '#c47a58',
  v: '#e09f76',
  w: '#fffaf0',
  W: '#dccfd2',
  E: '#1d0d0b',
  I: '#5a2d17',
  i: '#94552b',
  g: '#ffffff',
  u: '#b5694c',
};
type FEyes = 'half' | 'side' | 'closed' | 'fierce' | 'smug';
/** [yakın göz 13 px, uzak göz 11 px]; satır 0 kapak kıvrımı */
const F_EYES: Record<FEyes, [string[], string[]]> = {
  half: [
    [
      '..ccccccccc..',
      '.cvvvvvvvvvc.',
      'l.vvvvvvvvvv.',
      '.lllllllllll.',
      '..lWEEEEEwwl.',
      '..wWEgEEIwwv.',
      '..wwEgEIIwwv.',
      '..vwEEIiIwv..',
      '...wwIiiwv...',
      '....uuuuuu...',
    ],
    [
      '..ccccccc..',
      '.cvvvvvvvc.',
      '.vvvvvvvv.l',
      '.lllllllll.',
      '.lWEEEEEwl.',
      '.wWEgEEIwv.',
      '.wwEgEIIwv.',
      '.vwEEIiIwv.',
      '..wwIiiwv..',
      '...uuuuu...',
    ],
  ],
  side: [
    [
      '..ccccccccc..',
      '.cvvvvvvvvvc.',
      'l.vvvvvvvvvv.',
      '.lllllllllll.',
      '..lWwwwEEEEE.',
      '..wWwwwEgEEI.',
      '..wwwwwEgEII.',
      '..vwwwwEEIiv.',
      '...wwwwwIiv..',
      '....uuuuuu...',
    ],
    [
      '..ccccccc..',
      '.cvvvvvvvc.',
      '.vvvvvvvv.l',
      '.lllllllll.',
      '.lWwwEEEEE.',
      '.wWwwEgEEI.',
      '.wwwwEgEII.',
      '.vwwwEEIiv.',
      '..wwwwIiv..',
      '...uuuuu...',
    ],
  ],
  closed: [
    [
      '.............',
      '..ccccccccc..',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      '.vvvvvvvvvvv.',
      'll.........l.',
      '.lllllllllll.',
      '..l.uuuuuu...',
      '.............',
    ],
    [
      '...........',
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.l.......ll',
      '.lllllllll.',
      '...uuuuu.l.',
      '...........',
    ],
  ],
  fierce: [
    [
      '.............',
      '.............',
      'll...........',
      '.lllll.......',
      '..lllllllll..',
      '..lWEEEEElll.',
      '..wwEgEEIwwl.',
      '..vwEEIiIwv..',
      '...wwIiiwv...',
      '....uuuuuu...',
    ],
    [
      '...........',
      '...........',
      '.........ll',
      '......llll.',
      '..llllllll.',
      '.llEEEEEwl.',
      '.lwEgEEIwv.',
      '..wEEIiIwv.',
      '..wwIiiwv..',
      '...uuuuu...',
    ],
  ],
  smug: [
    [
      '..ccccccccc..',
      '.cvvvvvvvvvc.',
      '.vvvvvvvvvvv.',
      'l.vvvvvvvvvv.',
      '.lllllllllll.',
      '..lWwwEEEEEl.',
      '..wwwwEgEEIv.',
      '..vwwwEEIiv..',
      '...wwwwIiv...',
      '....uuuuuu...',
    ],
    [
      '..ccccccc..',
      '.cvvvvvvvc.',
      '.vvvvvvvvv.',
      '.vvvvvvvv.l',
      '.lllllllll.',
      '.lWwEEEEEl.',
      '.wwwEgEEIv.',
      '.vwwEEIiv..',
      '..wwwIiv...',
      '...uuuuu...',
    ],
  ],
};
type FMouth = 'flat' | 'smirk' | 'sip' | 'grit' | 'shout';
const F_MOUTH: Record<FMouth, string[]> = {
  flat: ['.........', 'ddddddddd', '.rrpprrr.', '...uuu...'],
  smirk: ['........d', 'ddddddddd', '.rrpprr..', '..uuu....'],
  sip: ['..dddd...', '.drrrrd..', '..dddd...', '...uu....'],
  grit: ['ddddddddd', 'dwwwwwwwd', '.ddddddd.', '...uuu...'],
  shout: ['ddddddddd', 'dwwwwwwwd', 'dmmmmmmmd', 'dmmtttmmd', '.dmtttmd.', '..ddddd..'],
};
export const MOUTH_KEY = {
  d: '#7a2a38',
  r: '#cf6d76',
  p: '#f2a0a4',
  u: '#d58d64',
  w: '#fffaf0',
  m: '#6a1420',
  t: '#d8606a',
};

interface FigArm {
  s: Pt;
  el: Pt;
  ha: Pt;
}
interface FigPose {
  /** baş (52, 40)'a göre; gövde omuzdan kayar */
  head?: Pt;
  lean?: number;
  y?: number;
  eyes?: FEyes;
  mouth?: FMouth;
  /** kaş: iç/dış uç yüksekliği (yakın, uzak) */
  brows?: [Pt, Pt];
  hair?: Pt;
  far: FigArm;
  near: FigArm;
  /** bardak: orta, ölçek, açı (rad); `front`: el bardağın arkasında, her şeyin önünde */
  /** `level` içecek (0–1), `open`: kapak uçtu */
  cup: { at: Pt; k?: number; a?: number; straw?: Pt[]; level?: number; open?: boolean };
  phone: { at: Pt; a?: number };
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

const turn = (o: Pt, a: number, k = 1) => {
  const ca = Math.cos(a) * k,
    sa = Math.sin(a) * k;
  return (x: number, y: number): Pt => [o[0] + x * ca - y * sa, o[1] + x * sa + y * ca];
};
const back = (o: Pt, a: number, k = 1) => {
  const ca = Math.cos(a) / k,
    sa = Math.sin(a) / k;
  return (x: number, y: number): Pt => [
    (x - o[0]) * ca + (y - o[1]) * sa,
    -(x - o[0]) * sa + (y - o[1]) * ca,
  ];
};

/** Büyük ice latte: kapak, buz, dört katman, yeşil-pembe pipet (açı ve ölçekle). */
export function bigCup(c: Cel, { at, k = 1, a = 0, straw, level = 1, open }: FigPose['cup']) {
  const T = turn(at, a, k),
    B = back(at, a, k);
  // pipet: kapaktan çıkar, tepede kırılır
  const st: Pt[] = straw ?? [T(2, -15), T(4.4, -25), T(-1.4, -28.4)];
  if (open) c.poly(F_LID, [T(-10.4, -12.6), T(0, -15), T(10.4, -12.6), T(0, -9)], () => 2, undefined, true);
  else {
    const id = c.limb(
      F_STRAW,
      st.map(([x, y]) => [x, y, 1.35 * k]),
    );
    let run = 0;
    for (let i = 0; i < st.length - 1; i++) {
      const [p, q] = [st[i], st[i + 1]],
        n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 2);
      for (let j = 0; j < n; j++, run += 0.5) {
        if (Math.floor(run / (1.8 * k)) % 2) continue;
        const x = p[0] + ((q[0] - p[0]) * j) / n,
          y = p[1] + ((q[1] - p[1]) * j) / n;
        for (const [u, col] of [
          [-1, KEY.q],
          [0, KEY.p],
          [1, KEY.p],
        ] as [number, string][])
          c.px(col, x - 0.5 + u, y - 0.5, id);
      }
    }
  }
  c.poly(F_DRINK, [T(-10, -11), T(10, -11), T(8, 15), T(6.6, 16.6), T(-6.6, 16.6), T(-8, 15)], (x, y) => {
    const [u, v] = B(x, y),
      hw = 10 - ((v + 11) * 2) / 26;
    if (u < -hw + 1.7) return 5;
    if (u > hw - 1.4) return v < 2 ? 1 : 3;
    const w = v + Math.sin(u * 0.55) * 0.9;
    if (v < -11 + (1 - level) * 26) return 5;
    return w < -1 ? 1 : w < 3 ? 2 : w < 8 ? 3 : 4;
  });
  for (const [x, y, r] of [
    [-4.4, -6, 0.3],
    [2.6, -7, -0.35],
    [-0.4, -1.4, 0.7],
  ].map(([x, y, q]) => [x, y + (1 - level) * 14, q]))
    c.poly(
      F_ICE,
      [
        [-2.6, -2.6],
        [2.6, -2.6],
        [2.6, 2.6],
        [-2.6, 2.6],
      ].map(([p, q]) => T(x + p * Math.cos(r) - q * Math.sin(r), y + p * Math.sin(r) + q * Math.cos(r))),
      (px, py) => {
        const [u, v] = B(px, py);
        return u - x + v - y < -0.6 ? 4 : 2;
      },
    );
  if (open) return;
  c.poly(F_LID, [T(-11.4, -13), T(11.4, -13), T(11.4, -10), T(-11.4, -10)], (x, y) =>
    B(x, y)[0] > 6 ? 2 : B(x, y)[1] > -11.2 ? 3 : 4,
  );
  c.poly(F_LID, [T(-9.6, -16), T(9.6, -16), T(10.4, -13), T(-10.4, -13)], (x, y) => (B(x, y)[0] > 4 ? 3 : 4));
}

/** Bardağı sağdan saran el: dört ince parmak öne, uçlarda pembe oje; soldan katmanlar görünür kalır. */
function bigGrip(c: Cel, at: Pt, a: number, k: number, wrist: Pt) {
  const T = turn(at, a, k);
  c.limb(F_SKIN, [
    [...wrist, 3.4 * k],
    [...T(9.6, 8), 3.6 * k],
  ]);
  for (const [v, tip] of [
    [1.4, 1.2],
    [4.6, -0.4],
    [7.8, 0],
    [10.8, 1.8],
  ]) {
    c.limb(F_HAND, [
      [...T(9.8, v + 0.8), 1.8 * k],
      [...T(tip, v), 1.5 * k],
    ]);
    c.limb(
      F_PINK,
      [
        [...T(tip - 1, v), 0.9 * k],
        [...T(tip + 0.4, v), 0.9 * k],
      ],
      { edge: 'none' },
    );
  }
}

/** Figür tuvalde 16 px sağda durur (iki yanda kola ve savrulan latteye yer): pozlar 112 px'lik gövde ızgarasında yazılır. */
const OX = 16;
const slide = (o: FigPose): FigPose => {
  const m = ([x, y]: Pt): Pt => [x + OX, y],
    arm = (a: FigArm): FigArm => ({ s: m(a.s), el: m(a.el), ha: m(a.ha) });
  return {
    ...o,
    far: arm(o.far),
    near: arm(o.near),
    cup: { ...o.cup, at: m(o.cup.at), straw: o.cup.straw?.map(m) },
    phone: { ...o.phone, at: m(o.phone.at) },
  };
};

function pinarBig(pose: FigPose): Cel {
  const o = slide(pose);
  const c = new Cel(DRAW_W, DRAW_H),
    ln = o.lean ?? 0,
    Y = o.y ?? 0,
    hx = 52 + OX + ln + (o.head?.[0] ?? 0),
    hy = 41 + Y + (o.head?.[1] ?? 0),
    [sx, sy] = o.hair ?? [0, 0],
    H = (u: number, v: number): Pt => [hx + u, hy + v],
    // gövde: omuzda tam kayma, altta sıfır
    T = (x: number, y: number): Pt => [x + OX + ln * Math.max(0, Math.min(1, (116 - y) / 46)), y + Y];
  o.under?.(c);
  const strand = (x: number, y: number, cx: number, rx: number) =>
    toneOf(((x - cx) / rx) * 0.95, (y - hy) / 70 - 0.25);
  // arka saç
  {
    const id = c.poly(
      HAIR,
      [
        H(-14.6, -8),
        H(-16.6, 10),
        H(-17.4 + sx * 0.3, 30),
        H(-18 + sx * 0.7, 46 + sy * 0.5),
        H(-16.4 + sx, 60 + sy),
        H(-12 + sx, 56 + sy),
        H(-10 + sx * 0.6, 70 + sy),
        H(4, 60),
        H(10 + sx * 0.4, 56 + sy),
        H(15.4 + sx * 0.5, 40 + sy * 0.4),
        H(16.4, 20),
        H(15.4, -8),
      ],
      (x, y) => (x < hx - 8 ? strand(x, y, hx - 17, 9) : 2),
    );
    c.crease(id, 1, [H(-15.6, 14), H(-16 + sx * 0.3, 32), H(-16 + sx * 0.8, 50 + sy)]);
  }
  // topuz: küçük, basık, kendi üstüne sarılmış; solda kaçan tek kısa uç
  c.poly(HAIR, [H(-2.6, -28.6), H(-6.4, -28.6), H(-8.8, -26.6), H(-6.2, -25), H(-3.4, -23.8)], () => 3);
  {
    const id = c.ball(HAIR, ...H(0, -25), 6.2, 4.7);
    // sarım: dıştan içe dönen tutam
    c.crease(id, -1, [H(-5.2, -22.8), H(-2, -26.6), H(2.6, -27), H(4.6, -24.8), H(2.6, -23), H(0, -23.8)]);
    c.crease(id, 1, [H(-5, -24.8), H(-2, -28.2), H(2.2, -28.6)]).crease(id, 1, [H(0, -25.2), H(2.2, -25.8)]);
  }
  c.ball(HAIR, ...H(0, -3.2), 16.8, 16.8);
  // uzak kol gövdenin arkasında
  const sleeve = (A: FigArm, r: number) => {
    const d = Math.hypot(A.ha[0] - A.el[0], A.ha[1] - A.el[1]) || 1,
      w: Pt = [A.ha[0] - ((A.ha[0] - A.el[0]) / d) * 6, A.ha[1] - ((A.ha[1] - A.el[1]) / d) * 6];
    c.limb(F_SKIN, [
      [...A.el, r * 0.55],
      [...A.ha, r * 0.42],
    ]);
    const id = c.limb(
      SHIRT,
      [
        [...A.s, r],
        [...A.el, r * 0.95],
        [...w, r * 0.86],
      ],
      { cast: [1, 2] },
    );
    // çizgiler kol boyunca, sıvama kenarı
    const nx = -(A.el[1] - A.s[1]),
      ny = A.el[0] - A.s[0],
      nl = Math.hypot(nx, ny) || 1,
      mx = -(w[1] - A.el[1]),
      my = w[0] - A.el[0],
      ml = Math.hypot(mx, my) || 1;
    for (const q of [-0.62, -0.2, 0.22, 0.64])
      c.crease(id, -1, [
        [A.s[0] + (nx / nl) * r * q, A.s[1] + (ny / nl) * r * q],
        [A.el[0] + (nx / nl) * r * q, A.el[1] + (ny / nl) * r * q],
        [A.el[0] + (mx / ml) * r * q, A.el[1] + (my / ml) * r * q],
        [w[0] + (mx / ml) * r * q, w[1] + (my / ml) * r * q],
      ]);
    return w;
  };
  const fw = sleeve(o.far, 7.6);
  // tişört + gömlek kanatları
  c.poly(TEE, [T(44, 66), T(62, 66), T(64, 116), T(40, 116)], (x, y) =>
    x > T(58, y)[0] ? 2 : x < T(45, y)[0] ? 2 : y < T(0, 72)[1] ? 3 : 4,
  );
  const body = (x: number, y: number) => toneOf((x - T(50, y)[0]) / 34, (y - 84 - Y) / 60);
  const L = c.poly(
      SHIRT,
      [T(46, 64), T(36, 67), T(29, 72), T(25, 84), T(23, 117), T(43, 117), T(45, 96), T(47, 78), T(49, 68)],
      body,
      { cast: [2, 1] },
    ),
    R = c.poly(
      SHIRT,
      [T(58, 65), T(66, 67), T(72, 72), T(75, 84), T(78, 117), T(62, 117), T(61, 96), T(60, 78)],
      body,
    );
  for (const q of [26, 30, 34, 38, 42]) c.crease(L, -1, [T(q + 6, 64), T(q + 2, 84), T(q, 117)]);
  for (const q of [65, 69, 73, 77]) c.crease(R, -1, [T(q - 3, 64), T(q - 1, 84), T(q, 117)]);
  c.crease(L, -1, [T(30, 96), T(36, 100), T(41, 100)]);
  for (const y of [80, 92, 104])
    c.px('#ffffff', ...T(62.4, y)).px('#5b80b8', T(62.4, y)[0] + 1, T(0, y)[1] + 1);
  // boyun + yaka
  {
    const id = c.poly(
      F_SKIN,
      [H(-5, 14), H(8, 14), [T(59, 0)[0] + 0, 68 + Y], T(53, 71.5), [T(47, 0)[0], 68 + Y]],
      () => 3,
      { edge: 'none' },
    );
    for (let k = 0; k < 6; k++) c.crease(id, -1, [H(-6, 15 + k), H(9, 15 + k)]);
    c.line('#c3c7da', [T(46.4, 68), T(50, 71.6), T(56, 71.8), T(60, 68)]);
  }
  c.poly(SHIRT, [T(45.5, 62), T(41, 66), T(41.5, 77), T(50, 71)], (x) => (x < T(45, 70)[0] ? 4 : 3), {
    cast: [1, 2],
  });
  c.poly(SHIRT, [T(60, 62.5), T(64.4, 66), T(65.6, 76), T(57.4, 71)], () => 3, { cast: [0, 2] });
  // çapraz kayış: dikişli
  c.limb(
    BAG,
    [
      [...T(38, 67), 2.1],
      [...T(50, 80), 2.1],
      [...T(66, 92), 2.1],
    ],
    { cast: [1, 2] },
  );
  c.poly(
    BAG,
    [T(58, 88), T(74, 88), T(75.4, 103), T(57.4, 103)],
    (x, y) => (y < 90 + Y ? 4 : x > T(71, y)[0] ? 2 : 3),
    { cast: [-1, 1] },
  );
  const clasp = Math.round(T(65, 95)[0]);
  c.box(GOLD, clasp, 94 + Y, 3, 3).px('#fff0b0', clasp, 94 + Y);
  for (let k = 1; k < 8; k++) c.px('#e2a86c', ...T(38 + k * 3, 67 + k * 3));
  // yüz
  const face = c.poly(
    F_SKIN,
    [
      H(-14.6, -6),
      H(-15, 3),
      H(-13.8, 10),
      H(-9.4, 15.6),
      H(-2.6, 19.2),
      H(3.6, 19.4),
      H(9.4, 15.8),
      H(13.8, 10),
      H(15.2, 3),
      H(14.8, -6),
      H(9, -15),
      H(0, -17),
      H(-9, -15),
    ],
    (x, y) => {
      const u = x - hx,
        v = y - hy;
      return u > 12.6 - Math.max(0, v - 6) * 0.7 || v > 17.4 || (v > 13 && u > 7)
        ? 2
        : ((u + 5) / 8) ** 2 + ((v + 6.5) / 4) ** 2 < 1 || ((u + 8) / 4.6) ** 2 + ((v - 8) / 3) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 3] },
    true,
  );
  // perçem: ortadan ayrık iki perde, şakaktan iner
  const cu = (p: Pt[], dark: boolean) =>
    c.poly(
      HAIR,
      p,
      (x, y) => {
        const t = toneOf(((x - hx) / 20) * 0.95, (y - hy + 1) / 24);
        return Math.min(dark ? 3 : 4, t);
      },
      { cast: [dark ? -1 : 1, 2] },
    );
  const A = cu(
      [
        H(3, -19.4),
        H(-6.6, -19),
        H(-13.4, -13.8),
        H(-16.6, -3),
        H(-17, 12),
        H(-15.8, 22),
        H(-14, 14),
        H(-14.4, 3),
        H(-11.4, -5),
        H(-4.6, -11),
        H(3, -15.4),
      ],
      false,
    ),
    Bg = cu(
      [
        H(3, -19.4),
        H(10, -18.4),
        H(15.4, -11.4),
        H(16.8, 1),
        H(16.8, 13),
        H(15.6, 21),
        H(14.6, 13),
        H(14.8, 3),
        H(13, -5),
        H(8.4, -11),
        H(3, -15.4),
      ],
      true,
    );
  c.crease(A, 1, [H(-3, -18), H(-10, -13), H(-15, -4)]).crease(A, 1, [H(-6, -14), H(-11, -9)]);
  c.crease(A, -1, [H(1, -17), H(-7, -12), H(-13, -3), H(-16, 8)]).crease(Bg, 1, [H(7, -17), H(13, -11)]);
  c.crease(Bg, -1, [H(5, -17), H(11, -10), H(15, -1), H(16.6, 12)]);
  // göz, kaş, burun, ağız, allık
  const X = Math.round(hx),
    Q = Math.round(hy);
  const [en, ef] = F_EYES[o.eyes ?? 'half'];
  c.stamp(X - 14, Q - 2, en, EYE_KEY).stamp(X + 4, Q - 2, ef, EYE_KEY);
  const [bn, bf] = o.brows ?? [
    [0, 0],
    [0, -1],
  ];
  for (const d of [0, 1]) {
    c.line(
      d ? '#2b1c26' : '#1a121c',
      [
        [X - 12, Q - 6 + bn[0] + d],
        [X - 3, Q - 6 + bn[1] + d],
      ],
      face,
    );
    c.line(
      d ? '#2b1c26' : '#1a121c',
      [
        [X + 5, Q - 6 + bf[1] + d],
        [X + 12, Q - 6 + bf[0] + d],
      ],
      face,
    );
  }
  c.line('#d58d64', [
    [X + 3, Q + 6],
    [X + 4, Q + 9],
  ]).line('#ffe8c8', [
    [X + 1, Q + 7],
    [X + 1, Q + 8],
  ]);
  c.px('#8c4a3a', X, Q + 10)
    .px('#b5694c', X + 1, Q + 10)
    .px('#8c4a3a', X + 3, Q + 10)
    .px('#b5694c', X + 2, Q + 10);
  for (const [bx, w] of [
    [X - 13, 6],
    [X + 8, 6],
  ]) {
    c.line(
      '#f09a86',
      [
        [bx, Q + 9],
        [bx + w - 1, Q + 9],
      ],
      face,
    ).line(
      '#f09a86',
      [
        [bx, Q + 10],
        [bx + w - 1, Q + 10],
      ],
      face,
    );
    c.line(
      '#f09a86',
      [
        [bx + 1, Q + 11],
        [bx + w - 2, Q + 11],
      ],
      face,
    );
    c.line(
      '#e06f70',
      [
        [bx + 1, Q + 11],
        [bx + 3, Q + 9],
      ],
      face,
    ).line(
      '#e06f70',
      [
        [bx + 4, Q + 11],
        [bx + 6, Q + 9],
      ],
      face,
    );
  }
  c.stamp(X - 3, Q + 13, F_MOUTH[o.mouth ?? 'smirk'], MOUTH_KEY);
  // kulaklık bandı + yakın kulaklık
  c.limb(F_PINK, [
    [...H(-16.6, 1), 1.6],
    [...H(-17.2, -6), 1.7],
    [...H(-13.6, -15), 1.8],
    [...H(-6, -19.8), 1.9],
    [...H(1.4, -20.8), 1.9],
    [...H(9, -19), 1.8],
    [...H(14.8, -13), 1.7],
    [...H(17.8, -5), 1.6],
    [...H(18, 0), 1.5],
  ]);
  c.ball(F_CUSH, ...H(15.2, 5.4), 2.2, 7);
  c.ball(F_PINK, ...H(17.8, 5.4), 3.6, 7.6);
  c.ball(F_CUSH, ...H(-14.6, 5.4), 3.2, 7.6);
  c.ball(F_PINK, ...H(-17.4, 5.4), 4.2, 8);
  // öne düşen iki uzun tutam
  const lock = (p: Pt[], cx: number) => {
    const id = c.poly(HAIR, p, (x, y) => strand(x, y, cx, 5), { cast: [2, 1] });
    return id;
  };
  const l2 = lock(
    [
      H(14, 13),
      H(17.2, 12),
      H(17.8 + sx * 0.3, 26),
      H(16.6 + sx * 0.7, 38 + sy),
      H(15 + sx * 0.6, 33 + sy),
      H(14, 24),
    ],
    hx + 16,
  );
  c.crease(l2, 1, [H(15.4, 16), H(15.8 + sx * 0.4, 30)]);
  // yakın kol + telefon
  const phone = () => {
    const P = turn(o.phone.at, o.phone.a ?? 0);
    c.poly(
      F_PINK,
      [P(-6, -10), P(6, -10), P(6, 10), P(-6, 10)],
      (x, y) => (back(o.phone.at, o.phone.a ?? 0)(x, y)[0] < -4 ? 4 : 3),
      { cast: [2, 2] },
    );
    c.poly(F_CUSH, [P(-4.4, -8.4), P(0.4, -8.4), P(0.4, -2.6), P(-4.4, -2.6)], () => 2, { edge: 'none' });
    c.ball(F_ICE, ...P(-2, -6.8), 1.1, 1.1, { edge: 'none' });
    c.ball(F_ICE, ...P(-2, -4), 1.1, 1.1, { edge: 'none' });
    for (const [v, u] of [
      [-0.4, 0.4],
      [3, 1.2],
      [6.4, 0.6],
    ]) {
      c.limb(F_HAND, [
        [...P(-7, v + 1), 1.8],
        [...P(-u, v), 1.5],
      ]);
      c.limb(
        F_PINK,
        [
          [...P(-u - 0.2, v), 0.95],
          [...P(-u + 0.8, v), 0.95],
        ],
        { edge: 'none' },
      );
    }
  };
  const front = () => {
    const l1 = lock(
      [
        H(-18, 13),
        H(-13.6, 14),
        H(-13.8 + sx * 0.3, 24),
        H(-13.2 + sx * 0.5, 32 + sy * 0.3),
        H(-14.8 + sx * 0.8, 41 + sy * 0.6),
        H(-16.8 + sx, 47 + sy),
        H(-17.2 + sx * 0.7, 40 + sy * 0.6),
        H(-18.8 + sx * 0.4, 27),
      ],
      hx - 16,
    );
    c.crease(l1, 1, [H(-16.8, 17), H(-17.4 + sx * 0.4, 28), H(-16.6 + sx * 0.8, 40 + sy)]);
    c.crease(l1, -1, [H(-14.8, 18), H(-15.2 + sx * 0.4, 29), H(-15 + sx * 0.8, 39 + sy)]);
  };
  if (o.near.ha[1] < o.near.s[1]) front();
  sleeve(o.near, 7.6);
  if (o.near.ha[1] >= o.near.s[1]) front();
  phone();
  const { at, k = 1, a = 0 } = o.cup;
  bigCup(c, o.cup);
  bigGrip(c, at, a, k, fw);
  o.after?.(c);
  return c;
}

/** sağ kenarda pembe kenar ışığı (persona rengi; kapak görseliyle aynı dil) */
const rim = (c: PinarFrame): PinarFrame => ({
  w: c.w,
  h: c.h,
  pixels: () => {
    const d = c.pixels(),
      s = new Uint8ClampedArray(d),
      ink = (i: number) => s[i] === 0x15 && s[i + 1] === 0x17 && s[i + 2] === 0x1c;
    for (let y = 0; y < c.h; y++)
      for (let x = 0; x < c.w - 2; x++) {
        const i = (y * c.w + x) * 4;
        // çizgi olmayan son piksel: sağında dış çizgi, onun sağında boşluk
        if (!s[i + 3] || ink(i) || !s[i + 7] || !ink(i + 4) || s[i + 11]) continue;
        const dark = s[i] + s[i + 1] + s[i + 2] < 330;
        [0xff, 0x7f, 0xa8].forEach((v, q) => (d[i + q] = dark ? v : (s[i + q] * 2 + v) / 3));
      }
    return d;
  },
});

/**
 * Savrulan latte: bardağın ağzından çıkan tek kalın dalga öne kıvrılır (kıvrık kapsül zinciri, ucu yuvarlak);
 * krema ve kahve şeritleri akış boyunca gider, kopan damlalar ayrı uçar.
 */
function splash(c: Cel, [x, y]: Pt) {
  const arms: [number, number, number][][] = [
    [
      [-5, 5, 8],
      [2, -6, 9],
      [11, -15, 8.6],
      [19, -16, 6.6],
      [23.4, -9, 4.6],
      [23, -3, 3.2],
    ],
  ];
  /** [uzaklık, akışa dik yer (−1 üst … 1 alt)] */
  const at = (a: number, b: number): Pt => {
    let f = 99,
      side = 0;
    for (const P of arms)
      for (let i = 0; i < P.length - 1; i++) {
        const [px, py, pr] = P[i],
          [qx, qy, qr] = P[i + 1],
          ex = qx - px,
          ey = qy - py,
          L = Math.hypot(ex, ey),
          u = a - x - px,
          v = b - y - py,
          k = Math.max(0, Math.min(1, (u * ex + v * ey) / (L * L))),
          R = pr + (qr - pr) * k,
          g = Math.hypot(u - ex * k, v - ey * k) - R,
          h = Math.max(0, 1 - Math.abs(f - g) / 3);
        if (g < f) side = (v * ex - u * ey) / L / R;
        f = Math.min(f, g) - (f < 90 ? h * h * 0.75 : 0);
      }
    return [f, side];
  };
  c.fill(F_COFFEE, [x - 14, y - 34, x + 36, y + 16], (a, b) => {
    const [f, q0] = at(a, b);
    if (f > 0) return 0;
    if (f > -1.6) return q0 < 0.1 ? 5 : 2;
    const q = q0 + 0.14 * Math.sin((a + b) * 0.35);
    return q < -0.45 ? 4 : q < -0.1 ? 3 : q < 0.08 ? 4 : q < 0.6 ? 2 : 1;
  });
  for (const [u, v, q] of [
    [2, -28, 2.4],
    [13, -33, 1.6],
    [27, -29, 2],
    [21, 6, 2.6],
    [28, 11, 1.4],
    [13, 1, 1.6],
  ])
    c.ball(F_COFFEE, x + u, y + v, q, q);
  for (const [u, v, a] of [
    [20, -33, 0.5],
    [12, -7, 0.9],
  ]) {
    const T = turn([x + u, y + v], a),
      B = back([x + u, y + v], a);
    c.poly(F_ICE, [T(-3, -3), T(3, -3), T(3, 3), T(-3, 3)], (px, py) =>
      B(px, py)[0] + B(px, py)[1] < -0.8 ? 4 : 2,
    );
  }
}
/** Hız izi: bardağın geldiği yay (figürün arkasında). */
const sweep = (c: Cel, o: Pt, R: number, a0: number, a1: number, w: number) =>
  c.light((x, y) => {
    const d = Math.hypot(x - o[0], y - o[1]),
      u = (Math.atan2(y - o[1], x - o[0]) - a0) / (a1 - a0);
    if (u < 0 || u > 1) return null;
    const e = Math.abs(d - R) / (w * (0.15 + 0.85 * u));
    return e > 1 ? null : e < 0.35 ? '#fff6e4' : e < 0.7 ? CREAM : CARAMEL;
  });

/** Kadraj: çizim tuvalinden giriş karesi. Boş kenar kesilir, yüz ×4'te eski büstün (×5) yüzü kadar olur. */
const CROP: Pt = [13, 6];
const frame = (o: FigPose) => {
  const c = rim(pinarBig(o));
  return {
    w: FIGURE_W,
    h: FIGURE_H,
    pixels: () => {
      const s = c.pixels(),
        d = new Uint8ClampedArray(FIGURE_W * FIGURE_H * 4);
      for (let y = 0; y < FIGURE_H; y++) {
        const i = ((y + CROP[1]) * c.w + CROP[0]) * 4;
        d.set(s.subarray(i, i + FIGURE_W * 4), y * FIGURE_W * 4);
      }
      return d;
    },
  } as PinarFrame;
};

/** Bekleyiş + imza hareketi "son yudum": yudumlar, gerilir, latteyi fırlatır, sonra story'sini çeker. */
const FIG_POSES: FigPose[] = [
  {
    far: { s: [70, 74], el: [90, 100], ha: [92, 83] },
    near: { s: [32, 76], el: [21, 97], ha: [28, 92] },
    cup: { at: [84, 74], a: 0.05, k: 1.04 },
    phone: { at: [35, 87], a: -0.18 },
  },
  {
    head: [1, 1],
    eyes: 'side',
    mouth: 'sip',
    brows: [
      [0, 0],
      [-2, -2],
    ],
    hair: [0.6, 0],
    far: { s: [70, 74], el: [92, 102], ha: [85, 88] },
    near: { s: [32, 76], el: [21, 98], ha: [28, 94] },
    cup: {
      at: [76, 80],
      a: -0.1,
      k: 1.04,
      level: 0.82,
      straw: [
        [75, 64],
        [72.4, 58],
        [58, 56.6],
      ],
    },
    phone: { at: [35, 89], a: -0.24 },
  },
  {
    lean: -7,
    y: 2,
    head: [-1, 1],
    eyes: 'fierce',
    mouth: 'grit',
    brows: [
      [-1, 2],
      [-1, 2],
    ],
    hair: [4, -1],
    far: { s: [64, 78], el: [88, 88], ha: [94, 64] },
    near: { s: [25, 79], el: [18, 98], ha: [40, 94] },
    cup: { at: [87, 50], a: -0.3, k: 1.04, level: 0.82 },
    phone: { at: [46, 88], a: 0.3 },
  },
  {
    lean: 4,
    y: 3,
    head: [0, 1],
    eyes: 'fierce',
    mouth: 'shout',
    brows: [
      [-1, 1],
      [-2, 1],
    ],
    hair: [-7, -8],
    far: { s: [73, 79], el: [90, 100], ha: [82, 90] },
    near: { s: [34, 80], el: [18, 94], ha: [14, 76] },
    cup: { at: [77, 82], a: 0.62, k: 1.16, level: 0.9, open: true },
    phone: { at: [16, 68], a: -0.4 },
    under: (c) => sweep(c, [86, 72], 42, -2.5, -0.5, 7),
    after: (c) => splash(c, [103, 68]),
  },
  {
    lean: -2,
    eyes: 'smug',
    mouth: 'smirk',
    brows: [
      [0, 0],
      [-2, -1],
    ],
    hair: [1.4, 0],
    far: { s: [69, 74], el: [90, 101], ha: [91, 86] },
    near: { s: [31, 77], el: [16, 98], ha: [13, 76] },
    cup: { at: [83, 78], a: 0.12, k: 1.04, level: 0.35 },
    phone: { at: [18, 66], a: 0.12 },
    after: (c) => {
      for (const [x, y, q] of [
        [47, 53, 4],
        [53, 45, 2],
      ])
        c.line('#ffffff', [
          [x - q, y],
          [x + q, y],
        ]).line('#ffffff', [
          [x, y - q],
          [x, y + q],
        ]);
    },
  },
];
export const PINAR_FIGURE_FRAMES: Record<string, () => PinarFrame> = Object.fromEntries(
  FIG_POSES.map((o, i) => [`pinarf_${i}`, () => frame(o)]),
);
/** Yüz merkezi (kare pikseli): giriş sahneleri figürü buradan oturtur. */
export const PINAR_FIGURE_FACE: Pt[] = FIG_POSES.map((o) => [
  52 + OX + (o.lean ?? 0) + (o.head?.[0] ?? 0) - CROP[0],
  42 + (o.y ?? 0) + (o.head?.[1] ?? 0) - CROP[1],
]);

/** Kahraman kaydı (art/hero-look.ts). */
export const PINAR_LOOK: HeroLook = {
  field: {
    w: PINAR_W,
    h: PINAR_H,
    anchor: PINAR_ANCHOR,
    anims: PINAR_ANIMS,
    frames: PINAR_FRAMES,
    hit: 2,
  },
  figure: {
    w: FIGURE_W,
    h: FIGURE_H,
    frames: Object.values(PINAR_FIGURE_FRAMES),
    face: PINAR_FIGURE_FACE[0],
    body: [16, 107],
    wide: [9, 107],
    top: 4,
    burst: [90, 62],
  },
};
