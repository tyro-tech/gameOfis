import type { Pt } from './cel';
import { HUSEYIN_PAL as P, STICK } from './huseyin-ink-figure';
import { arm, flash, part, still, type SleeveTone } from './ibo-ink-field';
import { InkPad, inLimb, lee, type InkFrame } from './pinar-ink';

/**
 * Kurumsal Hüseyin saha seti, mürekkep dili (64×60, çapa (0.5, 44/60), taban y = 45, kontur y = 46; kare adları
 * bugünküyle aynı). Dimdik yürür: telefon yüz hizasında, ajanda yanda; beden iner çıkar, telefon kıpırdamaz. Saldırı
 * (Gruba Yaz): mesaj balonu nane yeşili zincirle telefondan çıkar, kopyaları peşinden; sonra kravat düzeltilir.
 * Vurulunca darbeyi ajandaya yazar. Yığılınca yatmaz, oturur; bilgilendirme yine de gider.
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
  b: P.hairLo,
  v: P.lid,
  w: '#fffaf0',
  E: '#22130c',
  u: P.stub,
  U: P.stubSh,
  r: P.lip,
  X: '#5a1a22',
  c: P.suit,
  C: P.suitSh,
  L: P.suitHi,
  i: P.shirt,
  I: P.shirtSh,
  T: P.wine,
  V: P.wineSh,
  H: P.wineHi,
  G: P.gold,
  B: P.blue,
  Q: P.page,
  q: P.pageSh,
  j: '#c6cedb',
  J: '#94a0b6',
  e: '#5b617c',
  f: '#20222e',
  o: '#454a5e',
  d: P.dark,
  D: P.darkHi,
  l: P.line,
  a: P.amber,
  A: P.amberSh,
  y: P.amberHi,
  n: '#5be0a3',
  N: '#c4ffe2',
  z: '#c4d2e2',
};
const HEAD = [
    '....hhhhhhh....',
    '..hhmMhmMhmhh..',
    '.hhmMhhmMhhmhp.',
    '.hmMhhhmhhmhhp.',
    'hhmhhhmmhhmhhhp',
    'hhhhhhmhhhmhhhp',
    '.hhthhmhshhhhp.',
    '.hstthhsssshSh.',
    '.gsbbbsssbbbSg.',
    '.gskkksstkkkSg.',
    '..swEwsSswEwS..',
    '..tssssSssssS..',
    '..ssUsssssUSS..',
    '..usskkkkksuU..',
    '...uuurrruuU...',
    '....uuuuuUU....',
  ],
  FACES: Record<string, Record<number, string>> = {
    rest: {},
    blink: { 9: '.gsvvvsstvvvSg.', 10: '..skkksSskkkS..' },
    oh: {
      7: '.hsbbbssbbbbSh.',
      8: '.gssssssssssSg.',
      9: '.gswwwsstwwwSg.',
      12: '..ssssXXXssSS..',
      13: '..ussuXXXsuuU..',
    },
    dizzy: {
      9: '.gsksksstkskSg.',
      10: '..sskssSssksS..',
      11: '..tksksSSkskS..',
      12: '..ssssssssSSS..',
      13: '..ussskkkssuU..',
    },
  },
  TORSO = [
    '...cLciTICcC...',
    '..cLLciTICccC..',
    '..cLcciTICGcC..',
    '..ccLciTVCGCC..',
    '..cccLiTVcBBC..',
    '..ccccLTVcQQC..',
    '..ccccLTVcQqC..',
    '..ccccLVVcCCC..',
  ],
  HEM = ['cccccccCC', 'cccc.ccCC'],
  SHOE = ['efff.', 'eefff', 'ooooo'],
  /** oturunca: topuk yerde, burun yukarı */
  TOES = ['.fe', 'ffe', 'ffo', 'ffo', 'ffo'],
  PHONE = ['dDDDD', 'dQQQd', 'dllQd', 'dQQQd', 'daaQd', 'dQQQd', 'ddddd'],
  SENT = ['dDDDD', 'dNNNd', 'dNNnd', 'dNnnd', 'dnnnd', 'dnnnd', 'ddddd'],
  BOOK = ['HTTTTTq', 'VTGGTTQ', 'VTTTTTq', 'VTTTTTQ', 'VTTTTTq', 'VVVVVVQ'],
  /** havada dönen ajanda */
  TOSS = ['..HT...', '.HTTT..', 'VTGTTTq', '.VTTTqQ', '..VTqQ.', '...VQ..'],
  OPEN = ['QQQlQQQQ', 'QllqQaaQ', 'QQQqQQQQ', 'TTTVTTTT'],
  /** çubuğun buharı: uzun ince kıvrım (kısa baklava biçimi yerdeki XP taşına benziyordu) */
  WISP = [
    ['.w', '.w', 'w.', 'w.', 'w.'],
    ['w.', 'w.', '.w', '.w', '.w'],
  ],
  FLAT = ['.QQQqQQQ.', 'TTTTVTTTT'],
  MSG = ['.wwwwww.', 'wllllwww', 'wwwwwwww', '.wwwwww.', '..w.....'],
  MINI = ['.www.', 'wllww', '.www.'],
  SEAL = ['..yyy..', '.yaaaw.', 'yaaawwA', 'ywawwaA', 'awwwaaA', '.awaAA.', '..AAA..'],
  ARMS: SleeveTone = { near: [P.suit, P.suitHi], far: [P.suitSh, P.suit], fold: '#5e6980' };

const put = (pad: InkPad, x: number, y: number, map: string[]) => part(pad, x, y, map, K);
interface Pose {
  body?: Pt;
  head?: Pt;
  face?: string;
  sway?: number;
  feet?: [Pt, Pt];
  knee?: Pt;
  /** ajandanın eli; `book` haritası, kayması ya da `null` */
  left?: Pt;
  lbend?: Pt;
  book?: Pt | null;
  /** telefon eli */
  right?: Pt;
  bend?: Pt;
  phone?: 'on' | 'sent' | null;
  /** ağızda çubuk (varsayılan var); buhar 1–2 */
  stick?: boolean;
  puff?: number;
  sit?: boolean;
  back?(pad: InkPad): void;
  over?(pad: InkPad): void;
}
const PHONE_AT: Pt = [44.6, 30.4],
  BOOK_AT: Pt = [21.6, 35];
const palm = (pad: InkPad, [x, y]: Pt) => put(pad, x - 1, y - 0.5, ['tss', 'sSS']);
function leg(pad: InkPad, hip: Pt, foot: Pt, knee: number, far: boolean, sit = false) {
  const m = inLimb(
    [hip, [(hip[0] + foot[0]) / 2 + (sit ? 0 : knee), (hip[1] + foot[1]) / 2 - (sit ? knee : 0)], foot],
    1.75,
  );
  pad.shape(m, far ? K.J : K.j, far ? [] : [[K.J, lee(m, 1.1)]]);
  if (sit) put(pad, foot[0] + 0.5, foot[1] - 2.5, TOES);
  else put(pad, foot[0] - 1.5, foot[1], SHOE);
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
    right = o.right ?? PHONE_AT,
    left = o.left ?? [BOOK_AT[0] + bx, BOOK_AT[1] + by];
  o.back?.(pad);
  leg(pad, [33.2 + bx, 34.5 + by], fr, kr, true, o.sit);
  leg(pad, [29.2 + bx, 34.5 + by], fl, kl, false, o.sit);
  put(pad, 27 + bx + (o.sway ?? 0), 35 + by, o.sit ? HEM.slice(0, 1) : HEM);
  put(pad, 24 + bx, 27 + by, TORSO);
  put(
    pad,
    24 + hx,
    11 + hy,
    HEAD.map((r, i) => FACES[o.face ?? 'rest'][i] ?? r),
  );
  if (STICK && o.stick !== false) {
    // çubuk: ağız köşesinden dışarı, dudakta kontursuz
    put(pad, 37 + hx, 23 + hy, ['Lz']);
    pad.stamp(34 + hx, 23 + hy, ['LLL'], K);
    if (o.puff) put(pad, 43 + hx, 13 + hy, WISP[o.puff - 1]);
  }
  arm(pad, [37.4 + bx, 29.8 + by], right, o.bend ?? [0.4, 2.6], true, ARMS);
  if (o.phone !== null) put(pad, right[0] - 2, right[1] - 8, o.phone === 'sent' ? SENT : PHONE);
  palm(pad, right);
  if (o.book === null) {
    arm(pad, [25.4 + bx, 29.8 + by], left, o.lbend ?? [-1.6, 0.6], false, ARMS);
    palm(pad, left);
  } else {
    const [qx, qy] = o.book ?? [0, 0];
    put(pad, left[0] - 4 + qx, left[1] - 1 + qy, BOOK);
    arm(pad, [25.4 + bx, 29.8 + by], left, o.lbend ?? [-1.6, 0.6], false, ARMS);
    palm(pad, left);
  }
  o.over?.(pad);
  return pad;
}
/** nane yeşili zincir */
const chain = (pad: InkPad, a: Pt, b: Pt) => pad.shape(inLimb([a, b], 0.75), K.n);

// ---------- yürüyüş: temas, iniş, geçiş; sonra öbür ayak. Telefon yere göre sabit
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
  ],
  SENDING: Pose = {
    body: [1, 1],
    head: [1, 0],
    feet: LUNGE,
    knee: [0.4, 1.4],
    left: [20.4, 34],
    right: [47, 31.4],
    bend: [0, 0.8],
    phone: 'sent',
  };
const ATTACK: Pose[] = [
  // telefona bakar → kaldırır → GÖNDERİR → kopyaları gider → kravatını düzeltir → bekleyiş
  { body: [0, 1], face: 'blink', right: [43, 32.4], knee: [-0.4, 0.4] },
  {
    body: [-1, 0],
    right: [43.6, 25.4],
    bend: [2.4, 2.4],
    left: [19.6, 34],
    feet: [
      [27, 42],
      [35, 42],
    ],
  },
  {
    ...SENDING,
    over(pad) {
      chain(pad, [50.6, 25], [54, 20.6]);
      put(pad, 52, 13, MSG);
    },
  },
  {
    ...SENDING,
    face: 'blink',
    over(pad) {
      chain(pad, [50.6, 27], [56, 24]);
      chain(pad, [58, 22], [56, 14]);
      chain(pad, [58, 26], [58.6, 32]);
      put(pad, 53, 21, MSG);
      put(pad, 52, 11, MINI);
      put(pad, 56, 32, MINI);
    },
  },
  { face: 'blink', head: [0, -1], phone: null, right: [32.4, 30.4], bend: [4, 2.6] },
  { puff: 1 },
];
const HIT: Pose[] = [
  {
    body: [-2, 0],
    face: 'oh',
    stick: false,
    left: [18.6, 34],
    feet: [
      [27, 42],
      [34, 41],
    ],
  },
  {
    body: [-2, 1],
    face: 'oh',
    stick: false,
    left: [18.6, 34],
    right: [43.6, 29.4],
    feet: [
      [27, 42],
      [34.6, 41],
    ],
    knee: [0, 1],
    over(pad) {
      if (STICK) put(pad, 44, 14, ['.L', 'z.']);
    },
  },
  {
    // tutanak: ajanda açık, turuncu kalem
    face: 'blink',
    stick: false,
    book: null,
    left: [28, 34],
    lbend: [-3.4, 1.4],
    phone: null,
    right: [37, 32.4],
    bend: [2.4, 2.4],
    over(pad) {
      put(pad, 28, 30, OPEN);
      put(pad, 36, 27, ['.a', 'a.', 'a.']);
      palm(pad, [36.4, 31]);
    },
  },
];
/** yerde oturur, bacaklar uzanmış, ajanda yanında açık */
const SEAT: Pose = {
  body: [-8, 9],
  sit: true,
  stick: false,
  book: null,
  face: 'blink',
  feet: [
    [40, 42.6],
    [43, 42.2],
  ],
  knee: [0.6, 1],
  left: [14, 42],
  lbend: [-1, 0.4],
  right: [35, 39],
  bend: [1.6, 1],
};
const DEATH: Pose[] = [
  { body: [-1, 0], face: 'dizzy', stick: false, left: [18, 31], lbend: [-1.4, 1.6] },
  {
    body: [-5, 2],
    head: [-2, 0],
    face: 'dizzy',
    stick: false,
    book: null,
    left: [15, 28],
    right: [39.6, 30],
    feet: [
      [28, 42],
      [36, 41],
    ],
    knee: [1.4, 2],
    over: (pad) => put(pad, 7, 13, TOSS),
  },
  {
    body: [-8, 6],
    head: [-2, 0],
    face: 'dizzy',
    stick: false,
    book: null,
    left: [11.6, 32],
    right: [37, 34],
    feet: [
      [33, 42],
      [38.5, 41],
    ],
    knee: [1, 1.4],
    over: (pad) => put(pad, 3, 16, TOSS),
  },
  { ...SEAT, face: 'dizzy', knee: [3, 4], over: (pad) => put(pad, 2, 28, TOSS) },
  { ...SEAT, back: (pad) => put(pad, 3, 43, FLAT) },
  {
    ...SEAT,
    back: (pad) => put(pad, 3, 43, FLAT),
    over(pad) {
      pad.stamp(41, 24, ['..a..', '.a.a.', 'a...a'], K);
    },
  },
  {
    ...SEAT,
    phone: 'sent',
    back: (pad) => put(pad, 3, 43, FLAT),
    over: (pad) => put(pad, 40, 18, SEAL),
  },
];
const IDLE: Pose[] = [
  { puff: 1 },
  { head: [0, 1], puff: 1 },
  { head: [0, 1], face: 'blink', puff: 2 },
  { puff: 2 },
];
const named = (a: string, list: (() => InkFrame)[]) =>
  list.map((f, i): [string, () => InkFrame] => [`huseyin_${a}_${i}`, f]);
const plain = (list: Pose[]) => list.map((o) => () => still(draw(o)));
/** Bugünkü `HUSEYIN_FRAMES` ile aynı 26 anahtar. */
export const HUSEYIN_INK_FIELD: Record<string, () => InkFrame> = Object.fromEntries([
  ...named('idle', plain(IDLE)),
  ...named('walk', plain(STEP.map((_, i) => walk(i)))),
  ...named('attack', plain(ATTACK)),
  ...named(
    'hit',
    HIT.map((o, i) => () => (i ? still(draw(o)) : flash(still(draw(o))))),
  ),
  ...named('death', plain(DEATH)),
]);
