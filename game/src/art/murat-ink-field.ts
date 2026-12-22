import type { Pt } from './cel';
import { arm, flash, part, still, type SleeveTone } from './ibo-ink-field';
import { MURAT_PAL as P } from './murat-ink-figure';
import { InkPad, inLimb, lee, type InkFrame } from './pinar-ink';

/**
 * Murat Bey saha seti, mürekkep dili (64×60, çapa (0.5, 44/60), taban y = 45, kontur y = 46; kare adları bugünküyle
 * aynı). Baş, gövde, tepsi, bardak ve ayakkabı elle piksel haritası; kol ve bacak iskeletten, ikişer 3 px. Yakın el hep
 * arkada, tepsi uzak elin avucunda: gövde inip çıkar, tepsi inip çıkmaz, bir damla dökülmez.
 */
const K: Record<string, string> = {
  k: '#15171c',
  h: P.hair,
  m: P.hairMid,
  M: P.hairHi,
  g: P.gray,
  p: P.rim,
  s: P.skin,
  S: P.skinSh,
  t: P.skinHi,
  b: '#17151e',
  v: P.lid,
  w: '#fffaf0',
  E: '#1f100c',
  r: P.lip,
  c: P.navy,
  C: P.navySh,
  L: P.navyHi,
  a: P.apron,
  A: P.apronSh,
  W: P.apronHi,
  R: P.red,
  j: '#454d63',
  J: '#2a3042',
  e: '#5c6076',
  f: '#2c2e3c',
  o: '#8d93a6',
  l: P.steel,
  D: P.steelSh,
  q: P.glass,
  Q: P.glassSh,
  x: P.tea,
  X: P.teaSh,
  y: P.teaHi,
  z: P.steamSh,
};
const HEAD = [
    '....hhhhhhh....',
    '..hhhmmmMMhhh..',
    '..hmhmMMmmhhhp.',
    '.hhmhhhhhhmmhp.',
    '.hhmtshhhhhhhp.',
    '.hhtttsshhhhhp.',
    '.ggttssssshhgp.',
    '.sgbbbsssbbbgS.',
    '.sgsvvsssvvsgS.',
    '.SgkkksstkkkgS.',
    '..swEwsSswEwS..',
    '..stsssSSsssS..',
    '..sshhmmmhhsS..',
    '..shhhhhhhhhS..',
    '...sssrrrsSS...',
    '....ssssSSS....',
  ],
  /** yüz değişiklikleri: satır → o satırın yeni hali */
  FACES: Record<string, Record<number, string>> = {
    rest: {},
    blink: { 9: '.SgvvvsstvvvgS.', 10: '..skkksSskkkS..' },
    /** gözü güler */
    joy: { 8: '.sgvvvsssvvvgS.', 9: '.SgsksstssksgS.', 10: '..sksksSskskS..' },
    /** tek göz açık: tepsi yerinde mi? */
    peek: { 9: '.SgvvvsstkkkgS.', 10: '..skkksSswEwS..' },
  },
  TORSO = [
    '....cCcCcCC....',
    '..cLaccccCACC..',
    '..cLaccccCACC..',
    '..ccWaaaaaACC..',
    '..ccWaaaaRACC..',
    '..ccWaaaAAACC..',
    '..ccWaaaaaACC..',
    '...cWaaaaaAC...',
  ],
  HEM = ['WaaaaaA', 'aaaaaAA'],
  SHOE = ['efff.', 'eefff', 'ooooo'],
  /** ince belli bardak ve tepsi */
  GLASS = ['wqqqQ', 'qxxXQ', '.xxX.', 'qyxXQ', 'qyxXQ', '.qqQ.'],
  TRAY = ['WWllllllllllD', '.DDDDDDDDDDD.'],
  WISP = ['.w', 'w.', 'wz', '.z'],
  ARMS: SleeveTone = { near: [P.navy, P.navyHi], far: [P.navySh, P.navy], fold: '#121c3c' };

const put = (pad: InkPad, x: number, y: number, map: string[]) => part(pad, x, y, map, K);
/** Tepsi ve iki dolu bardak: (x, y) tepsinin sol üstü; `hop` bardakların havalanması. */
function serve(pad: InkPad, [x, y]: Pt, hop: Pt = [0, 0], puff = 0) {
  if (puff) put(pad, x + (puff > 1 ? 9 : 3), y - 11, WISP);
  put(pad, x + 1, y - 6 - hop[0], GLASS);
  put(pad, x + 7, y - 6 - hop[1], GLASS);
  put(pad, x, y, TRAY);
}

interface Pose {
  /** gövde ve başın kayması */
  body?: Pt;
  head?: Pt;
  face?: keyof typeof FACES | string;
  /** önlüğün ucu bu kadar geride kalır (px) */
  sway?: number;
  feet?: [Pt, Pt];
  knee?: Pt;
  /** sol el; verilmezse arkada */
  left?: Pt;
  /** tepsiyi taşıyan el ve dirseği; `null` = yanda */
  right?: Pt | null;
  bend?: Pt;
  /** tepsinin sol üstü; verilmezse elin üstünde, `null` = yok */
  tray?: Pt | null;
  hop?: Pt;
  puff?: number;
  /** tepsi parmakta: elde kalkık işaret parmağı */
  finger?: boolean;
  back?(pad: InkPad): void;
  over?(pad: InkPad): void;
}
const HAND: Pt = [45.4, 34.6];
const palm = (pad: InkPad, [x, y]: Pt) => put(pad, x - 1, y - 0.5, ['tss', 'sSS']);
function leg(pad: InkPad, hip: Pt, foot: Pt, knee: number, far: boolean) {
  const m = inLimb([hip, [(hip[0] + foot[0]) / 2 + knee, (hip[1] + foot[1]) / 2], foot], 1.75);
  pad.shape(m, far ? K.J : K.j, far ? [] : [[K.J, lee(m, 1.1)]]);
  put(pad, foot[0] - 1.5, foot[1], SHOE);
}
function draw(o: Pose): InkPad {
  const pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1),
    [bx, by] = [o.body?.[0] ?? 0, (o.body?.[1] ?? 0) - 1],
    [hx, hy] = [bx + (o.head?.[0] ?? 0), by + (o.head?.[1] ?? 0)],
    [fl, fr] = o.feet ?? [
      [28, 42],
      [34, 42],
    ],
    [kl, kr] = o.knee ?? [0, 0],
    right = o.right === undefined ? HAND : o.right;
  o.back?.(pad);
  // el arkada: dirsek dışarıda, el görünmez
  if (!o.left) arm(pad, [25.4 + bx, 29.8 + by], [26.4 + bx, 36 + by], [-3.4, 0.4], true, ARMS);
  leg(pad, [33.2 + bx, 34.5 + by], fr, kr, true);
  leg(pad, [29.2 + bx, 34.5 + by], fl, kl, false);
  put(pad, 28 + bx + (o.sway ?? 0), 35 + by, HEM);
  put(pad, 24 + bx, 27 + by, TORSO);
  if (o.left) {
    arm(pad, [25.2 + bx, 29.8 + by], o.left, [-1.2, 1.2], false, ARMS);
    palm(pad, o.left);
  }
  if (!right) {
    arm(pad, [37.4 + bx, 29.8 + by], [38 + bx, 35.4 + by], [1, 0], true, ARMS);
    palm(pad, [38.4 + bx, 36 + by]);
  }
  put(
    pad,
    24 + hx,
    11 + hy,
    HEAD.map((r, i) => FACES[o.face ?? 'rest'][i] ?? r),
  );
  if (right) {
    arm(pad, [37.2 + bx, 29.8 + by], right, o.bend ?? [0, 2.4], true, ARMS);
    if (o.finger) put(pad, right[0], right[1] - 4, ['t', 's', 's', 's']);
    palm(pad, right);
    if (o.tray !== null) serve(pad, o.tray ?? [right[0] - 6, right[1] - (o.finger ? 6 : 3)], o.hop, o.puff);
  }
  o.over?.(pad);
  return pad;
}
/** hız çizgisi: açık, uca incelen */
const dash = (pad: InkPad, x: number, y: number, n: number, c = 'w') => put(pad, x, y, [c.repeat(n)]);

// ---------- yürüyüş: temas, iniş, geçiş; sonra öbür ayak. Tepsi yere göre sabit
const STEP: [number, number, number][] = [
    [4.2, 0, 0.6],
    [2.3, 0, 0.9],
    [-0.5, 0, 0],
    [-3.8, 0, 0.6],
    [-3.3, -2.2, 1.6],
    [1.4, -2.4, 2],
  ],
  BOB = [0, 1, 0, 0, 1, 0];
const walk = (i: number): Pose => {
  const a = STEP[i],
    b = STEP[(i + 3) % 6];
  return {
    body: [0, BOB[i]],
    sway: i % 3 === 0 ? -1 : 0,
    feet: [
      [30 + a[0], 42 + a[1]],
      [32 + b[0], 42 + b[1]],
    ],
    knee: [a[2], b[2]],
    puff: i < 3 ? 1 : 2,
  };
};
const LUNGE: [Pt, Pt] = [
  [25, 42],
  [38, 42],
];
const ATTACK: Pose[] = [
  // tartar → parmağa alır → döner → geriye çeker → FIRLATIR → el havada → tepsi döner gelir → avuca oturur
  { body: [0, 1], right: [44, 36], knee: [-0.4, 0.4] },
  { right: [45, 24], bend: [2.4, 3.4], finger: true, face: 'joy' },
  {
    right: [45, 24],
    bend: [2.4, 3.4],
    finger: true,
    face: 'joy',
    hop: [1, 1],
    over(pad) {
      dash(pad, 54, 15, 3);
      dash(pad, 53, 20, 5);
    },
  },
  {
    body: [-2, 1],
    face: 'blink',
    right: [33, 36],
    bend: [5, 1.6],
    tray: [25, 33],
    feet: [
      [26, 42],
      [35, 41],
    ],
    knee: [0, 1.2],
  },
  {
    body: [2, 1],
    head: [1, 0],
    feet: LUNGE,
    knee: [0.4, 1.4],
    right: [48.4, 32.4],
    bend: [0, 0.4],
    tray: [48, 29],
    back(pad) {
      // savruluşun izi: alttan yukarı kıvrılan yay
      pad.shape(
        inLimb(
          [
            [42, 39],
            [49, 40],
            [55, 38],
            [59, 34.4],
          ],
          0.9,
        ),
        K.w,
        [[K.z, (_, y) => y > 39.4]],
      );
    },
  },
  {
    body: [2, 1],
    head: [1, 0],
    feet: LUNGE,
    knee: [0.4, 1.4],
    right: [48.4, 32],
    bend: [0, 0.4],
    tray: null,
    over(pad) {
      dash(pad, 55, 24, 6);
      dash(pad, 53, 29, 9);
      dash(pad, 56, 34, 5, 'z');
    },
  },
  {
    body: [1, 0],
    feet: [
      [27, 42],
      [36, 42],
    ],
    right: [46, 35],
    tray: [42, 24],
    hop: [2, 3],
    over(pad) {
      dash(pad, 57, 17, 4);
      dash(pad, 58, 21, 4, 'z');
    },
  },
  { body: [0, 1], face: 'joy', hop: [0, 1], knee: [-0.3, 0.3] },
];
const HIT: Pose[] = [
  {
    body: [-2, 0],
    face: 'blink',
    hop: [2, 3],
    feet: [
      [27, 42],
      [34, 41],
    ],
  },
  {
    body: [-2, 1],
    face: 'blink',
    hop: [2, 3],
    feet: [
      [27, 42],
      [34.6, 41],
    ],
    knee: [0, 1],
  },
  { body: [-1, 0], hop: [0, 1] },
];
/** yerde: dik poz sola yatırılır (90°), taban çizgisine oturur; tepsi (`at`) önce havada, sonra karnında */
function lying(face: string, at: Pt, hop: Pt = [0, 0], puff = 0): InkFrame {
  const s = draw({ face, right: null, left: [24.6, 35.6] }),
    pad = new InkPad(64, 60, 1, [0, 0], [0, 0], 1);
  for (let y = 8; y < 48; y++)
    for (let x = 20; x < 44; x++) {
      const c = s.d[y * 64 + x];
      if (c) pad.px(c, y + 6, 45 - (x - 23));
    }
  serve(pad, at, hop, puff);
  return still(pad);
}
const DEATH: (() => InkFrame)[] = [
  () => still(draw({ body: [-1, 0], hop: [1, 2] })),
  () =>
    still(
      draw({
        body: [-5, 3],
        head: [-2, 0],
        left: [17, 27],
        right: [41, 29],
        tray: [38, 24],
        feet: [
          [28, 42],
          [36, 41],
        ],
        knee: [1.4, 2],
      }),
    ),
  () =>
    still(
      draw({
        body: [-8, 7],
        head: [-3, 0],
        face: 'blink',
        left: [11.6, 31],
        right: [38, 33],
        tray: [38, 20],
        hop: [1, 1],
        feet: [
          [33, 42],
          [38.5, 41],
        ],
        knee: [1, 1.4],
      }),
    ),
  () => lying('blink', [32, 16], [1, 0]),
  () => lying('blink', [32, 23]),
  () => lying('peek', [32, 31], [1, 2]),
  () => lying('blink', [32, 31], [0, 0], 1),
];
const IDLE: Pose[] = [
  { puff: 1 },
  { head: [0, 1], puff: 1 },
  { head: [0, 1], face: 'blink', puff: 2 },
  { puff: 2 },
];
const named = (a: string, list: (() => InkFrame)[]) =>
  list.map((f, i): [string, () => InkFrame] => [`murat_${a}_${i}`, f]);
const plain = (list: Pose[]) => list.map((o) => () => still(draw(o)));
/** Bugünkü `MURAT_FRAMES` ile aynı 28 anahtar. */
export const MURAT_INK_FIELD: Record<string, () => InkFrame> = Object.fromEntries([
  ...named('idle', plain(IDLE)),
  ...named('walk', plain(STEP.map((_, i) => walk(i)))),
  ...named('attack', plain(ATTACK)),
  ...named(
    'hit',
    HIT.map((o, i) => () => (i ? still(draw(o)) : flash(still(draw(o))))),
  ),
  ...named('death', DEATH),
]);
