import type { Pt } from './cel';

/**
 * Ice Latte Pınar, MÜREKKEP DİLİ (Cenk 2026-12-22: "kapak resmindeki kıza benzet, mümkün olduğu kadar", "bunu işte pixel
 * olarak çiz"): ilk örnek, oyuna bağlı değil. Onaylı boyalı kapağın (`docs/art/2026-12-03-opening-v3/loading-phone-b2.jpg`)
 * piksel çevirisi: kalın mürekkep kontur, sağ alta kaymış sert gölge, her yüzeyde iki ton + tek parlama lekesi, sağ
 * kenarda pembe arka ışık. Ölçüler kapaktan okundu (koordinatlar kapağın baş kadrajında, yüz ortası x = 461); küçük
 * boyda göz, burun ve ağız elle piksel haritasıdır. Topuz kapaktakinden küçük (Cenk istemedi).
 *
 * `inkPortrait(1)`: 120×92 (bugünkü giriş figürünün tuvali) · `inkPortrait(2)`: 240×184. Saf (DOM yok).
 */
export interface InkFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
export type Mask = (x: number, y: number) => boolean;

export const INK = '#15171c';
/** iki ton + leke */
export const INK_PAL = {
  skin: '#e8b083',
  skinSh: '#c9815b',
  skinHi: '#f8d2a6',
  lid: '#d99a6d',
  blush: '#ec8f80',
  hair: '#1d1c29',
  hairLo: '#121119',
  hairMid: '#3d3a6b',
  hairHi: '#6259ac',
  pink: '#f58fb4',
  pinkSh: '#cf5a87',
  pinkHi: '#ffd3e1',
  cush: '#a63b67',
  cushHi: '#c95a84',
  rim: '#ff7fa8',
  metal: '#e6e8f0',
  metalSh: '#a7abc0',
  shirt: '#bcd5f1',
  shirtSh: '#8fadda',
  stripe: '#f7fbff',
  tee: '#fbf6ea',
  teeSh: '#c9c6d3',
  strap: '#74492a',
  strapSh: '#4c2e1b',
  stitch: '#cf9a5e',
  coffee: '#5e311c',
  latte: '#a5693f',
  cream: '#e3c190',
  ice: '#eef6fb',
  iceSh: '#b9cfdf',
  green: '#2ea565',
  nail: '#ff5f97',
  jeans: '#3f5a96',
  jeansSh: '#2a3d6c',
  jeansHi: '#6c88c4',
  boot: '#9a6236',
  bootSh: '#6b3f22',
  fur: '#fbeed2',
  furSh: '#d8bd90',
} as const;

/** sınır kutusu dışı hemen elenir (büyük portre 240×184: çizim süresi) */
const boxed = (p: Pt[], r: number, m: Mask): Mask => {
  const xs = p.map((q) => q[0]),
    ys = p.map((q) => q[1]),
    [x0, x1, y0, y1] = [Math.min(...xs) - r, Math.max(...xs) + r, Math.min(...ys) - r, Math.max(...ys) + r];
  return (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && m(x, y);
};
export const inPoly = (p: Pt[]): Mask =>
  boxed(p, 0, (x, y) => {
    let r = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, ay] = p[i],
        [bx, by] = p[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) r = !r;
    }
    return r;
  });
/** köşeleri yuvarlanmış kapalı eğri (Catmull-Rom) */
export const smooth = (p: Pt[], n = 6): Pt[] =>
  p.flatMap((b, i) => {
    const a = p[(i + p.length - 1) % p.length],
      c = p[(i + 1) % p.length],
      d = p[(i + 2) % p.length];
    return Array.from({ length: n }, (_, q): Pt => {
      const t = q / n,
        f = (k: 0 | 1) =>
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      return [f(0), f(1)];
    });
  });
export const inOval =
  (cx: number, cy: number, rx: number, ry: number): Mask =>
  (x, y) =>
    ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
/** kalınlıklı kırık çizgi */
export const inLimb = (p: Pt[], r: number): Mask =>
  boxed(p, r, (x, y) =>
    p.slice(1).some(([bx, by], i) => {
      const [ax, ay] = p[i],
        ex = bx - ax,
        ey = by - ay,
        t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)));
      return (x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2 <= r * r;
    }),
  );

/** Mürekkepli piksel tuvali: şekil koordinatları kaynak birimindedir, `to` ile piksele iner. */
export class InkPad {
  readonly d: (string | null)[];
  /** piksellerin ortası, kaynak biriminde: düz ve el titremeli (kenar uzun dalgayla hafif kırılır) */
  private readonly flat: Pt[];
  private readonly hand: Pt[];
  /** sonraki şekiller bu kadar piksel kayar (baş ya da gövde oynatmak için) */
  shift: Pt = [0, 0];
  /** ince saç: tepe, tutamlar ve kulaklık başa yaklaşır (saç başın eninden ~%25 taşar); kapağın kadrajında kapalı */
  slim = false;
  /** şekil koordinatının son bükümü (`slim` kullanır) */
  warp: ((x: number, y: number) => Pt) | null = null;
  constructor(
    readonly w: number,
    readonly h: number,
    /** kaynak birimi başına piksel */
    readonly k: number,
    /** kaynağın bu noktası tuvalin `at` pikseline düşer */
    readonly from: Pt,
    readonly at: Pt,
    /** iç ayrım kalınlığı (px) */
    readonly lw: number,
    /** el titremesi (kaynak birimi) */
    wob = 0,
  ) {
    this.d = new Array<string | null>(w * h).fill(null);
    const map = (q: number) =>
      Array.from({ length: w * h }, (_, i): Pt => {
        const a = ((i % w) + 0.5 - at[0]) / k + from[0],
          b = (Math.floor(i / w) + 0.5 - at[1]) / k + from[1];
        return q
          ? [a + q * Math.sin(b * 0.043 + a * 0.017), b + q * Math.sin(a * 0.051 - b * 0.013 + 1.7)]
          : [a, b];
      });
    this.flat = map(0);
    this.hand = wob ? map(wob) : this.flat;
  }
  /** Şekil: çevresine `lw` mürekkep, içine taban; sonra lekeler sırayla. */
  shape(m: Mask, base: string, spots: [string, Mask][] = [], lw = this.lw) {
    const on = new Uint8Array(this.w * this.h),
      [ox, oy] = this.shift.map((q) => q / this.k);
    const at = (p: Pt): Pt =>
      this.warp ? this.warp(p[0] - ox, p[1] - oy) : ox || oy ? [p[0] - ox, p[1] - oy] : p;
    this.hand.forEach((p, i) => m(...at(p)) && (on[i] = 1));
    if (lw)
      for (let i = 0; i < on.length; i++) {
        if (!on[i]) continue;
        const x = i % this.w,
          y = (i - x) / this.w;
        if (x && x < this.w - 1 && on[i - 1] && on[i + 1] && on[i - this.w] && on[i + this.w]) continue;
        for (let v = -lw; v <= lw; v++)
          for (let u = -lw; u <= lw; u++)
            if (u * u + v * v <= lw * lw + 0.3 && !on[(y + v) * this.w + x + u]) this.px(INK, x + u, y + v);
      }
    for (let i = 0; i < on.length; i++)
      if (on[i]) {
        const p = at(this.hand[i]);
        let c = base;
        for (const [q, f] of spots) if (f(...p)) c = q;
        this.d[i] = c;
      }
    return this;
  }
  /** Çizgisiz leke; `only`: yalnız bu renklerin üstüne. */
  spot(m: Mask, c: string, only?: string[]) {
    const [ox, oy] = this.shift.map((q) => q / this.k);
    this.flat.forEach(([x, y], i) => {
      const q = this.d[i];
      if (!q || (only && !only.includes(q))) return;
      const p: Pt = [x - ox, y - oy];
      if (m(...(this.warp ? this.warp(...p) : p))) this.d[i] = c;
    });
    return this;
  }
  px(c: string, x: number, y: number) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
    return this;
  }
  stamp(x: number, y: number, rows: string[], key: Record<string, string>) {
    rows.forEach((r, v) => [...r].forEach((q, u) => key[q] && this.px(key[q], x + u, y + v)));
    return this;
  }
  /** Dış kontur `out` px kalınlaşır, mürekkep gölge `[sx, sy]` px sağ alta kayar. */
  frame(out: number, [sx, sy]: Pt): InkFrame {
    const { w, h, d } = this,
      at = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[y * w + x] !== null,
      o = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let c = d[y * w + x];
        if (!c) {
          for (let v = -out; v <= out && !c; v++)
            for (let u = -out; u <= out && !c; u++)
              if (u * u + v * v <= out * out + 0.3 && (at(x + u, y + v) || at(x + u - sx, y + v - sy)))
                c = INK;
          if (!c) continue;
        }
        o.set([1, 3, 5].map((q) => parseInt(c.slice(q, q + 2), 16)).concat(255), (y * w + x) * 4);
      }
    return { w, h, pixels: () => o };
  }
}

const P = INK_PAL;
/** yüz ortası (kaynak birimi) */
export const MID = 461;
const mirror = (p: Pt[]): Pt[] => p.map(([x, y]) => [2 * MID - 2 - x, y]);

// ---------- yüz: küçük boyun piksel haritaları (yüz ortasına göre)
/** harita harfi → renk (saha boyunun harfleri ayrı: `FKEY`) */
export const KEY: Record<string, string> = {
  l: INK,
  c: '#bd7350',
  v: P.lid,
  w: '#fffaf0',
  W: '#d9cfd3',
  E: '#23110d',
  I: '#6b3519',
  i: '#a35c2e',
  g: '#ffffff',
  b: '#1c1419',
  n: '#7c3f2f',
  s: P.skinSh,
  h: P.skinHi,
  R: '#b9505f',
  r: '#d67783',
  p: P.blush,
};
export const EYE_L = [
    '...ccccccc.',
    '..vvvvvvvvv',
    'l.vvvvvvvvv',
    '.llllllllll',
    'l.wwEgEEEww',
    '..wwEEiIIw.',
    '...wwIiIw..',
  ],
  EYE_R = [
    '.ccccccc...',
    'vvvvvvvvv..',
    'vvvvvvvvv.l',
    'llllllllll.',
    'wwEgEEEww.l',
    '.wEEiIIww..',
    '..wIiIww...',
  ];

export const any =
    (...m: Mask[]): Mask =>
    (x, y) =>
      m.some((f) => f(x, y)),
  /** şeklin sağ kenarında hilal */
  lee =
    (m: Mask, dx: number, dy = 0): Mask =>
    (x, y) =>
      !m(x + dx, y + dy);

/** iki kat ayrıntılı boyun yüz haritaları */
export const EYE_L2 = [
    '.....cccccccccccccc....',
    '..cccvvvvvvvvvvvvvvcc..',
    '..vvvvvvvvvvvvvvvvvvvc.',
    'll.vvvvvvvvvvvvvvvvvvv.',
    '.llllllllllllllllllllll',
    '..lllllllllllllllllllll',
    'lll.WWWWEEEEEEEEWWWWWl.',
    '....wwwwEggEEEEEIwwww..',
    '....wwwwEggEEEEIIwwww..',
    '.....wwwEEEEEIIIIwww...',
    '......wwwIIIiiiIwww....',
    '........wwIiiiIww......',
  ],
  EYE_R2 = [
    '....cccccccccccccc.....',
    '..ccvvvvvvvvvvvvvvccc..',
    '.cvvvvvvvvvvvvvvvvvvv..',
    '.vvvvvvvvvvvvvvvvvvv.ll',
    'llllllllllllllllllllll.',
    'lllllllllllllllllllll..',
    '.lWWWWWEEEEEEEEWWWW.lll',
    '..wwwwEggEEEEEIwwww....',
    '..wwwwEggEEEEIIwwww....',
    '...wwwEEEEEIIIIwww.....',
    '....wwwIIIiiiIwww......',
    '......wwIiiiIww........',
  ],
  BROW_L2 = ['..........bbbbbbb', '..bbbbbbbbbbbbbbb', 'bbbbbbbbbbbbbbbbb', '.bbbbbbbbb.......'],
  MOUTH2 = [
    '.....RRR.RRR....',
    '..RRRRRRRRRRRlll',
    '.lllllllllllll..',
    'll.rrrrrrrrr....',
    '....rrrrrr......',
    '................',
    '....ssssssss....',
    '......ssss......',
  ],
  flip = (r: string[]) => r.map((q) => [...q].reverse().join(''));

/** parktaki boy (yüz 18 px) */
export const EYE_L0 = ['..cccc.', '.vvvvvv', 'lllllll', '.WEEEEw', '..wIiw.'],
  EYE_R0 = ['.cccc..', 'vvvvvv.', 'lllllll', 'wEEEEW.', '.wIiw..'],
  BROW_L0 = ['..bbbb', 'bbbbb.'],
  NOSE0 = ['.s', '.s', 'nn'],
  MOUTH0 = ['.RRRR.', 'llllll', '..rr..', '......', '..ss..'];
/** 120×92 boyunun kaş, burun, ağız, allık haritaları (sağ kaş = `flip`) */
export const BROW_L1 = ['...bbbbbb', 'bbbbbbbb.'],
  NOSE1 = ['.h.s', '.h.s', '.hss', '....', 'n..n', '.nn.'],
  MOUTH1 = ['.RRrRRR.', 'llllllll', '..rrrr..', '........', '..ssss..'],
  BLUSH1 = ['.ppppp.', 'ppppppp', '.ppppp.'];

/** İnce saç bükümleri: `x0` içi değişmez, dışı başa doğru sıkışır; tepe alçalır (topuz da küçülür). */
const squeeze =
    (x0: number, k: number) =>
    (x: number, y: number): Pt => {
      const u = x - MID,
        a = Math.abs(u);
      return [a <= x0 ? x : MID + Math.sign(u) * (x0 + (a - x0) * k), y < 388 ? 388 - (388 - y) * 1.12 : y];
    },
  slimCrown = squeeze(230, 1.42),
  slimLocks = squeeze(190, 1.85),
  slimSet = (x: number, y: number): Pt => {
    const u = x - MID;
    return [x + Math.sign(u) * 34 * Math.min(1, Math.abs(u) / 220), y < 388 ? 388 - (388 - y) * 1.12 : y];
  };

/** Baş iki katta: gövdeden önce arka saç ve topuz, gövdeden sonra tutamlar, yüz, perçem, kulaklık. */
/** `lift`: küçük boyda topuz banttan bu kadar yükselir (yoksa konturlar birleşip sivri okunur), tel de çizilmez */
export function headBack(pad: InkPad, lift = 0) {
  // ---- arka saç, topuz
  if (pad.slim) pad.warp = slimLocks;
  pad.shape(
    inPoly([
      [90, 560],
      [835, 560],
      [850, 860],
      [700, 1060],
      [230, 1060],
      [75, 860],
    ]),
    P.hairLo,
  );
  const bun = inOval(463, 122 - lift, lift ? 88 : 98, 76);
  pad.shape(bun, P.hair, [
    [
      P.hairMid,
      any(
        inLimb(
          [
            [398, 146],
            [470, 110],
            [530, 74],
          ],
          7,
        ),
        inLimb(
          [
            [420, 180],
            [490, 150],
            [545, 116],
          ],
          7,
        ),
      ),
    ],
    [
      P.hairHi,
      inPoly([
        [392, 102],
        [418, 68],
        [462, 58],
        [428, 92],
      ]),
    ],
    [P.rim, (x, y) => !bun(x + 17, y) && y > 76 && y < 176],
  ]);
  // iki yana kaçan kısa tel: yalnız mürekkep
  if (!lift)
    pad.shape(
      any(
        inPoly([
          [372, 104],
          [334, 138],
          [372, 134],
        ]),
        inPoly([
          [554, 104],
          [592, 138],
          [554, 134],
        ]),
      ),
      P.hair,
      [],
      0,
    );
  pad.warp = null;
}
/** `face`: hazır yüz haritaları yerine kendi yüzünü basar (X = yüz ortası, `row` = kaynak y → piksel satırı) */
export function headFront(
  pad: InkPad,
  size: 1 | 2 | 'sit',
  face?: (X: number, row: (y: number) => number) => void,
) {
  // ---- önde inen saç
  if (pad.slim) pad.warp = slimLocks;
  const hl = inPoly([
      [80, 780],
      [68, 1030],
      [92, 1140],
      [204, 1236],
      [246, 1130],
      [272, 1000],
      [262, 780],
    ]),
    hr = inPoly([
      [652, 780],
      [655, 1010],
      [688, 1130],
      [732, 1238],
      [758, 1128],
      [888, 1208],
      [864, 1050],
      [850, 780],
    ]);
  pad.shape(hl, P.hair, [
    [
      P.hairMid,
      inPoly([
        [118, 780],
        [152, 780],
        [148, 960],
        [126, 1090],
        [104, 1040],
      ]),
    ],
  ]);
  pad.shape(hr, P.hair, [
    [
      P.hairMid,
      inPoly([
        [690, 900],
        [704, 900],
        [716, 1080],
        [728, 1170],
        [704, 1090],
      ]),
    ],
    [
      P.rim,
      inPoly([
        [800, 780],
        [826, 780],
        [838, 1010],
        [868, 1180],
        [836, 1150],
        [812, 1010],
      ]),
    ],
  ]);

  // ---- yüz
  pad.warp = null;
  const HALF: Pt[] = [
      [461, 372],
      [530, 408],
      [604, 480],
      [654, 560],
      [684, 650],
      [690, 730],
      [672, 800],
      [628, 862],
      [555, 912],
      [461, 930],
    ],
    oval = inPoly(
      smooth([
        ...HALF,
        ...HALF.slice(1, -1)
          .reverse()
          .map(([x, y]): Pt => [2 * MID - x, y]),
      ]),
    );
  pad.shape(oval, P.skin, [
    [P.skinSh, lee(oval, 24, -14)],
    [
      P.skinHi,
      any(
        inPoly([
          [352, 474],
          [453, 446],
          [440, 514],
          [370, 526],
        ]),
        inPoly([
          [240, 672],
          [290, 716],
          [284, 752],
          [236, 752],
        ]),
      ),
    ],
  ]);
  const X = Math.round(pad.at[0] + pad.shift[0]),
    row = (y: number) => Math.round((y - 44) * pad.k + pad.at[1] + pad.shift[1]);
  if (face) face(X, row);
  else if (size === 'sit') {
    const e = row(655) - 2;
    pad.stamp(X - 9, e, EYE_L0, KEY).stamp(X + 2, e, EYE_R0, KEY);
    pad.stamp(X - 8, row(556), BROW_L0, KEY).stamp(X + 2, row(556), flip(BROW_L0), KEY);
    pad.stamp(X - 9, row(772), ['pppp', '.ppp'], KEY).stamp(X + 5, row(772), ['pppp', 'ppp.'], KEY);
    pad.stamp(X - 1, row(730), NOSE0, KEY);
    pad.stamp(X - 3, row(826), MOUTH0, KEY);
  } else if (size === 1) {
    const e = row(655) - 3;
    pad.stamp(X - 14, e, EYE_L, KEY).stamp(X + 3, e, EYE_R, KEY);
    pad.stamp(X - 12, row(556), BROW_L1, KEY).stamp(X + 3, row(556), flip(BROW_L1), KEY);
    pad.stamp(X - 13, row(765), BLUSH1, KEY).stamp(X + 7, row(765), BLUSH1, KEY);
    pad.stamp(X - 2, row(712), NOSE1, KEY);
    pad.stamp(X - 4, row(832), MOUTH1, KEY);
  } else {
    const e = row(645) - 4;
    pad.stamp(X - 28, e, EYE_L2, KEY).stamp(X + 5, e, EYE_R2, KEY);
    pad.stamp(X - 25, row(553), BROW_L2, KEY).stamp(X + 7, row(553), flip(BROW_L2), KEY);
    pad.spot(any(inOval(288, 780, 54, 26), inOval(626, 780, 52, 26)), P.blush, [P.skin, P.skinHi, P.skinSh]);
    pad.spot(
      inPoly([
        [446, 704],
        [458, 760],
        [442, 760],
      ]),
      P.skinHi,
    );
    pad.spot(
      inPoly([
        [474, 700],
        [498, 768],
        [478, 784],
        [470, 762],
      ]),
      P.skinSh,
    );
    pad.stamp(X - 4, row(780), ['ll.....ll', '..lllll..'], KEY);
    pad.stamp(X - 8, row(828), MOUTH2, KEY);
  }

  // ---- perçem: ortadan ayrık
  if (pad.slim) pad.warp = slimCrown;
  const fringe = inPoly([
    ...smooth(
      [
        [461, 236],
        [350, 240],
        [250, 292],
        [160, 400],
        [122, 560],
        [116, 740],
      ],
      1,
    ),
    [150, 900],
    [246, 900],
    [236, 800],
    [230, 720],
    [242, 630],
    [274, 552],
    [320, 486],
    [396, 422],
    [461, 388],
    [528, 422],
    [604, 486],
    [650, 556],
    [682, 636],
    [692, 720],
    [686, 800],
    [676, 900],
    [772, 900],
    [806, 740],
    [800, 560],
    [762, 400],
    [672, 292],
    [572, 240],
  ]);
  pad.shape(fringe, P.hair, [
    [
      P.hairMid,
      any(
        inPoly([
          [420, 258],
          [300, 296],
          [205, 400],
          [160, 520],
          [146, 640],
          [184, 610],
          [206, 500],
          [262, 396],
          [350, 318],
          [440, 282],
        ]),
        inPoly([
          [505, 262],
          [620, 296],
          [700, 390],
          [728, 470],
          [660, 372],
          [596, 316],
          [505, 284],
        ]),
      ),
    ],
    [
      P.hairHi,
      inPoly([
        [236, 492],
        [272, 410],
        [346, 356],
        [384, 360],
        [300, 436],
      ]),
    ],
    [
      P.rim,
      inPoly([
        [690, 322],
        [752, 392],
        [788, 480],
        [796, 580],
        [776, 575],
        [760, 480],
        [728, 400],
      ]),
    ],
    [
      P.hairLo,
      inPoly([
        [452, 236],
        [470, 236],
        [468, 392],
        [455, 392],
      ]),
    ],
  ]);

  pad.spot((x, y) => y > 840 && y < 960 && ((x > 84 && x < 226) || (x > 698 && x < 788)), P.hair, [INK]);

  // ---- kulaklık
  if (pad.slim) pad.warp = slimSet;
  const band = inLimb(
    [
      [104, 410],
      [150, 326],
      [226, 262],
      [330, 222],
      [461, 208],
      [592, 222],
      [696, 262],
      [772, 326],
      [818, 410],
    ],
    24,
  );
  pad.shape(band, P.pink, [
    [P.pinkSh, (x) => x > 461],
    [
      P.pinkHi,
      inLimb(
        [
          [132, 372],
          [176, 312],
          [250, 262],
          [340, 228],
          [400, 218],
        ],
        8,
      ),
    ],
    [
      P.rim,
      inLimb(
        [
          [520, 214],
          [600, 232],
          [690, 270],
          [762, 336],
          [806, 404],
        ],
        8,
      ),
    ],
  ]);
  const slide: Pt[] = [
    [103, 420],
    [88, 560],
  ];
  pad.shape(inLimb(slide, 17), P.metal, [[P.metalSh, (_, y) => y > 478 && y < 496]]);
  pad.shape(inLimb(mirror(slide), 17), P.metalSh, [[P.metal, (_, y) => y > 478 && y < 496]]);
  const shell: Pt[] = [
      [116, 562],
      [80, 566],
      [48, 606],
      [34, 690],
      [44, 780],
      [74, 830],
      [116, 836],
    ],
    cush: Pt[] = [
      [118, 576],
      [150, 584],
      [170, 618],
      [172, 780],
      [152, 812],
      [118, 818],
    ];
  const sl = inPoly(shell),
    sr = inPoly(mirror(shell));
  pad.shape(inPoly(cush), P.cush, [
    [
      P.cushHi,
      inPoly([
        [128, 590],
        [146, 594],
        [146, 720],
        [128, 720],
      ]),
    ],
  ]);
  pad.shape(inPoly(mirror(cush)), P.cush);
  pad.shape(sl, P.pink, [
    [P.pinkSh, (x, y) => y > 770 + (x - 40) * 0.05],
    [
      P.pinkHi,
      inPoly([
        [56, 610],
        [82, 582],
        [96, 590],
        [66, 632],
      ]),
    ],
  ]);
  pad.shape(sr, P.pinkSh, [
    [P.cush, (x, y) => y > 712 - (x - 800) * 0.1],
    [P.rim, (x, y) => !sr(x + 20, y) && y > 600],
  ]);
  pad.warp = null;
}

/** Kapak kadrajı: topuzdan göğse. `S` = 1 (120×92) ya da 2 (240×184). */
export function inkPortrait(S: 1 | 2): InkFrame {
  const k = 0.0643 * S,
    pad = new InkPad(120 * S, 92 * S, k, [MID, 44], [58 * S, 2 * S + 1], S, S > 1 ? 3 : 0),
    body = (p: Pt[]): Pt[] => p.map(([x, y]) => [x - 150, y + 790]);

  headBack(pad);

  // ---- boyun, tişört, gömlek
  const neck = inPoly([
    [368, 860],
    [545, 860],
    [545, 1010],
    [500, 1050],
    [415, 1050],
    [368, 1010],
  ]);
  pad.shape(neck, P.skinSh, [[P.skin, (x, y) => x < 396 + (y - 900) * 0.05]]);
  const R = inPoly(
      body([
        [655, 320],
        [755, 215],
        [860, 235],
        [1010, 312],
        [1085, 410],
        [1135, 520],
        [1170, 690],
        [695, 690],
      ]),
    ),
    Lp = inPoly(
      body([
        [452, 215],
        [330, 270],
        [240, 330],
        [215, 690],
        [520, 690],
        [555, 325],
      ]),
    ),
    stripes: Mask = (x) => (((x + 7) % 47) + 47) % 47 < 17;
  const tee = inPoly(
      body([
        [497, 172],
        [518, 172],
        [525, 235],
        [570, 262],
        [645, 262],
        [690, 235],
        [698, 172],
        [718, 172],
        [715, 690],
        [505, 690],
      ]),
    ),
    ring = inPoly(
      body([
        [490, 165],
        [725, 165],
        [712, 268],
        [655, 304],
        [560, 304],
        [508, 274],
      ]),
    );
  pad.shape(tee, P.tee, [
    [
      P.teeSh,
      inPoly(
        body([
          [655, 250],
          [720, 250],
          [720, 690],
          [650, 690],
        ]),
      ),
    ],
    [P.teeSh, ring],
    [
      P.tee,
      inPoly(
        body([
          [540, 276],
          [660, 276],
          [640, 290],
          [566, 290],
        ]),
      ),
    ],
  ]);
  pad.shape(Lp, P.shirt, [
    [P.stripe, stripes],
    [
      P.shirtSh,
      inPoly(
        body([
          [210, 300],
          [345, 300],
          [335, 690],
          [210, 690],
        ]),
      ),
    ],
  ]);
  pad.shape(R, P.shirt, [
    [P.stripe, stripes],
    [P.shirtSh, (x, y) => x > 862 && (!stripes(x, y) || x > 940)],
    [P.rim, (x, y) => !R(x + 24, y - 10) && x > 850],
  ]);
  pad.shape(
    inLimb(
      body([
        [1006, 350],
        [1012, 480],
        [1014, 690],
      ]),
      S > 1 ? 5 : 8,
    ),
    INK,
    [],
    0,
  );
  // düğmeler + cep: telefonun pembesi cepten çıkar
  pad.shape(
    inPoly(
      body([
        [868, 372],
        [946, 366],
        [952, 490],
        [874, 494],
      ]),
    ),
    P.pink,
    [
      [
        P.pinkSh,
        inPoly(
          body([
            [926, 360],
            [960, 360],
            [960, 500],
            [930, 500],
          ]),
        ),
      ],
    ],
  );
  pad.shape(
    inPoly(
      body([
        [842, 470],
        [968, 462],
        [974, 566],
        [912, 602],
        [848, 572],
      ]),
    ),
    P.shirt,
    [
      [P.stripe, stripes],
      [
        P.shirtSh,
        inPoly(
          body([
            [936, 455],
            [980, 455],
            [980, 610],
            [940, 610],
          ]),
        ),
      ],
    ],
  );
  // yaka
  pad.shape(
    inPoly(
      body([
        [445, 212],
        [420, 285],
        [532, 398],
        [556, 322],
      ]),
    ),
    P.stripe,
    [
      [
        P.shirt,
        inPoly(
          body([
            [420, 262],
            [440, 262],
            [548, 372],
            [530, 410],
          ]),
        ),
      ],
    ],
  );
  pad.shape(
    inPoly(
      body([
        [765, 212],
        [794, 285],
        [682, 390],
        [656, 322],
      ]),
    ),
    P.shirt,
    [
      [
        P.stripe,
        inLimb(
          body([
            [762, 250],
            [688, 335],
          ]),
          8,
        ),
      ],
    ],
  );
  // askı
  const strap = inPoly(
    body([
      [790, 268],
      [850, 340],
      [500, 690],
      [372, 690],
    ]),
  );
  pad.shape(strap, P.strap, [
    [P.strapSh, (x, y) => !strap(x + 26, y + 26)],
    [
      P.stitch,
      (x, y) => strap(x, y) && !strap(x - 22, y - 20) && strap(x - 12, y - 10) && (x - y + 4000) % 74 < 42,
    ],
  ]);
  for (const v of [512, 634]) pad.shape(inOval(715 - 150 + (v - 512) * 0.08, v + 790, 13, 13), P.tee, []);

  headFront(pad, S);

  // ---- latte
  const straw = inLimb(
    body([
      [62, 138],
      [142, 164],
      [184, 270],
    ]),
    16,
  );
  pad.shape(straw, P.green, [[P.pink, (x, y) => (y < 790 + 176 ? x + 150 - 56 : 130 + (y - 966)) % 52 < 24]]);
  const cup = inPoly(
    body([
      [62, 318],
      [316, 318],
      [294, 690],
      [92, 690],
    ]),
  );
  pad.shape(cup, P.coffee, [
    [P.iceSh, (_, y) => y < 790 + 362],
    [P.latte, (x, y) => y > 790 + 488 - Math.sin(x * 0.03) * 10],
    [P.cream, (x, y) => y > 790 + 566 - Math.sin(x * 0.025 + 1) * 10],
    [
      P.ice,
      inPoly(
        body([
          [62, 318],
          [92, 318],
          [112, 690],
          [92, 690],
        ]),
      ),
    ],
    [P.rim, (x, y) => !cup(x + 20, y) && x > 100],
  ]);
  pad.shape(
    any(
      inPoly(
        body([
          [102, 374],
          [166, 366],
          [174, 424],
          [110, 432],
        ]),
      ),
      inPoly(
        body([
          [202, 392],
          [270, 384],
          [276, 446],
          [212, 456],
        ]),
      ),
    ),
    P.ice,
    [
      [
        P.iceSh,
        any(
          inPoly(
            body([
              [146, 360],
              [185, 360],
              [185, 440],
              [154, 440],
            ]),
          ),
          inPoly(
            body([
              [250, 375],
              [285, 375],
              [285, 460],
              [256, 460],
            ]),
          ),
        ),
      ],
    ],
    S - 1,
  );
  pad.shape(
    inPoly(
      body([
        [36, 270],
        [60, 258],
        [320, 258],
        [342, 270],
        [342, 306],
        [326, 318],
        [56, 318],
        [36, 306],
      ]),
    ),
    P.tee,
    [[P.teeSh, (_, y) => y > 790 + 292]],
  );
  // el: kol manşeti, dört parmak, pembe oje
  pad.shape(
    inPoly(
      body([
        [14, 690],
        [30, 596],
        [112, 580],
        [128, 690],
      ]),
    ),
    P.shirt,
    [[P.stripe, (x) => (((x + 7) % 40) + 40) % 40 < 14]],
  );
  pad.shape(
    inPoly(
      body([
        [46, 430],
        [92, 424],
        [104, 590],
        [50, 594],
        [30, 520],
      ]),
    ),
    P.skin,
    [[P.skinSh, (_, y) => y > 790 + 560]],
  );
  for (const [y, x] of [
    [436, 156],
    [472, 172],
    [507, 164],
    [541, 146],
  ] as Pt[]) {
    pad.shape(
      inLimb(
        body([
          [60, y],
          [x - 10, y],
        ]),
        15,
      ),
      P.skin,
      [
        [P.skinSh, (_, v) => v > 790 + y + 6],
        [P.nail, (u) => u > x - 150 - 20],
      ],
    );
  }
  return pad.frame(1, [S, S]);
}

/** Parktaki boy: oturan figür, 72×128, ayak tabanı y = 126 (kaldırılan açılış parkının kadrajı ve duruşu; oyunda kullanılmıyor). */
export function inkSit(): InkFrame {
  const pad = new InkPad(72, 128, 0.04, [MID, 44], [32, 3], 1),
    /** piksel → kaynak birimi */
    q = (p: Pt[]): Pt[] => p.map(([x, y]) => [(x - pad.at[0]) / pad.k + MID, (y - pad.at[1]) / pad.k + 44]),
    r = (n: number) => n / pad.k,
    poly = (...p: Pt[]) => inPoly(q(p)),
    limb = (n: number, ...p: Pt[]) => inLimb(q(p), r(n)),
    line =
      (gap: number): Mask =>
      (x) =>
        ((((x - MID) * pad.k) % gap) + gap) % gap < 1;
  /** kürk: alt kenar tırtıklı, içinde iki kısa tel */
  const fur = (x: number, y: number, n: number) => {
    for (let u = 0; u < n; u++) pad.px(u % 3 === 1 ? INK : P.furSh, x + u, y);
    for (const [u, v] of [
      [3, -3],
      [7, -2],
      [9, -4],
    ])
      pad.px(P.furSh, x + u, y + v).px(P.furSh, x + u, y + v - 1);
  };
  headBack(pad, 32);
  // bacaklar: yerdeki, sonra üste atılan
  const shin = poly([45, 80], [53, 80], [53, 104], [45, 104]);
  pad.shape(shin, P.jeans, [[P.jeansSh, lee(shin, r(3))]]);
  const b1 = poly([43.5, 105], [54, 105], [54.5, 115], [59, 118], [60.5, 121], [60.5, 126], [43.5, 126]);
  pad.shape(b1, P.boot, [
    [P.bootSh, lee(b1, r(3))],
    ['#c98a55', poly([46, 108], [48.6, 108], [48.6, 115], [46, 116.6])],
    [INK, poly([40, 124], [64, 124], [64, 127], [40, 127])],
  ]);
  const f1 = poly([42.5, 100], [55, 100], [55, 106], [42.5, 106]);
  pad.shape(f1, P.fur, [[P.furSh, lee(f1, r(3))]]);
  fur(42, 105, 13);
  pad.shape(poly([22, 74], [52, 78], [53, 86], [28, 85], [21, 80]), P.jeansSh);
  const leg = poly(
    [20, 69],
    [56, 70],
    [60.6, 72],
    [62.8, 77],
    [62.8, 98],
    [54.8, 98],
    [54.4, 83],
    [40, 82.2],
    [22, 79.6],
    [19, 76],
  );
  pad.shape(leg, P.jeans, [
    [P.jeansSh, any(lee(leg, r(2.6)), poly([18, 77.6], [54.6, 80], [54.6, 90], [18, 90]))],
    [P.jeansHi, poly([48, 72.4], [57, 72.8], [59.4, 75], [48, 74.2])],
  ]);
  const b2 = poly([53.6, 101], [65, 101], [66.4, 111], [64, 114.6], [55, 114], [53.4, 109]);
  pad.shape(b2, P.boot, [
    [P.bootSh, lee(b2, r(3))],
    ['#c98a55', poly([56, 104], [58.6, 104], [58.6, 108.6], [56, 110])],
    [INK, poly([50, 113], [70, 113], [70, 118], [50, 118])],
  ]);
  const f2 = poly([52.6, 95.4], [65, 95.4], [65, 101.6], [52.6, 101.6]);
  pad.shape(f2, P.fur, [[P.furSh, lee(f2, r(3))]]);
  fur(52, 100, 13);
  // boyun, tişört, açık gömlek
  pad.shape(poly([28, 34], [36, 34], [36, 43], [28, 43]), P.skinSh, [
    [P.skin, poly([27, 34], [29.4, 34], [29.4, 44], [27, 44])],
  ]);
  pad.shape(
    poly([25, 41], [28.5, 40], [30, 42.4], [34, 42.4], [35.5, 40], [40, 41], [40, 73], [24, 73]),
    P.tee,
    [[P.teeSh, poly([36, 40], [42, 40], [42, 74], [36.4, 74])]],
  );
  const gl = poly([27.6, 40.6], [20, 41.6], [15, 45], [14, 74], [26, 74], [27, 56]),
    gr = poly([36.4, 40.6], [44, 41.6], [49, 45], [50.6, 74], [38.6, 74], [38, 56]);
  pad.shape(gl, P.shirt, [[P.stripe, line(3)]]);
  pad.shape(gr, P.shirt, [
    [P.stripe, line(3)],
    [P.shirtSh, poly([46, 40], [52, 40], [52, 75], [46, 75])],
  ]);
  const st = limb(1.6, [43, 42], [24, 72]);
  pad.shape(st, P.strap, [[P.strapSh, lee(st, r(1.2), r(1.2))]]);
  // serbest kol: el dizde
  const arm = limb(4.2, [47.6, 47.4], [48.6, 59], [42.6, 66.4]);
  pad.shape(limb(3, [41.4, 68], [40.6, 72.4]), P.skin, [
    [P.skinSh, poly([42, 60], [48, 60], [48, 80], [42.4, 80])],
    [P.nail, poly([34, 74.2], [46, 74.2], [46, 78], [34, 78])],
  ]);
  pad.px(INK, 39, 74).px(INK, 41, 74).px(INK, 39, 73).px(INK, 41, 73);
  pad.shape(arm, P.shirt, [
    [
      P.stripe,
      any(limb(0.5, [46, 47], [47, 58], [41, 65]), limb(0.5, [49.6, 47], [50.6, 59.6], [44.6, 67.6])),
    ],
    [P.shirtSh, lee(arm, r(2.2), r(1))],
    [P.rim, (x, y) => lee(arm, r(1))(x, y) && y < q([[0, 61]])[0][1] && x > q([[48, 0]])[0][0]],
  ]);
  headFront(pad, 'sit');
  // latte: yakın kol, bardak, parmaklar
  const near = limb(4.2, [16.8, 47.4], [14.4, 59], [19, 65]);
  pad.shape(near, P.shirt, [
    [P.stripe, any(limb(0.5, [15, 47], [12.6, 59], [17, 66]), limb(0.5, [18.6, 47], [16.2, 58], [20, 63]))],
    [P.shirtSh, lee(near, r(1.6), r(1.6))],
  ]);
  pad.shape(limb(1, [22.6, 44], [26.6, 45], [27, 51]), P.green);
  pad.stamp(21, 43, ['PP....', 'PPuuPP', '..uuPP', '....uu', '....PP', '....PP', '....uu'], {
    P: P.pink,
    u: P.green,
  });
  const cup = poly([19, 53], [32, 53], [30.8, 71.4], [20.2, 71.4]);
  pad.shape(cup, P.coffee, [
    [P.iceSh, poly([18, 52], [34, 52], [34, 55], [18, 55])],
    [P.latte, poly([18, 61.6], [34, 61.6], [34, 72], [18, 72])],
    [P.cream, poly([18, 65.6], [34, 65.6], [34, 72], [18, 72])],
    [
      P.ice,
      any(
        poly([18, 52], [20.6, 52], [21.8, 72], [18, 72]),
        poly([23, 56], [26, 56], [26, 59], [23, 59]),
        poly([27, 57.6], [29.6, 57.6], [29.6, 60.6], [27, 60.6]),
      ),
    ],
    [P.rim, lee(cup, r(1.2))],
  ]);
  const lid = poly([17.4, 50], [33.6, 50], [33.6, 54], [17.4, 54]);
  pad.shape(lid, P.tee, [[P.teeSh, poly([16, 52.6], [36, 52.6], [36, 56], [16, 56])]]);
  pad.shape(poly([15.6, 61], [19.4, 60.6], [20.4, 70.4], [17.4, 70.4], [15, 67]), P.skin, [
    [P.skinSh, poly([14, 68], [24, 68], [24, 72], [14, 72])],
  ]);
  for (const [y, x] of [
    [62, 27],
    [65, 27.6],
    [68, 26.6],
  ])
    pad.shape(limb(1, [18, y], [x, y]), P.skin, [
      [P.skinSh, poly([15, y + 0.4], [30, y + 0.4], [30, y + 3], [15, y + 3])],
      [P.nail, poly([x - 1, y - 2], [31, y - 2], [31, y + 2], [x - 1, y + 2])],
    ]);
  return pad.frame(1, [1, 1]);
}

// ---------- oyun içi: bugünkü tuval ve çapa (64×60, taban çizgisi y = 46), elle harita; kulaklık yok
export const FKEY: Record<string, string> = {
  k: INK,
  h: P.hair,
  m: P.hairMid,
  M: P.hairHi,
  p: P.rim,
  s: P.skin,
  S: P.skinSh,
  H: P.skinHi,
  w: '#fffaf0',
  E: '#23110d',
  i: '#8f4d28',
  R: P.nail,
  r: '#b9505f',
  q: P.blush,
  c: P.shirt,
  C: P.shirtSh,
  t: P.stripe,
  T: P.tee,
  G: P.teeSh,
  a: P.strap,
  A: P.strapSh,
  g: '#ffcf4a',
  j: P.jeans,
  J: P.jeansSh,
  f: P.fur,
  F: P.furSh,
  o: P.boot,
  O: P.bootSh,
  P: P.pink,
  Q: P.pinkSh,
  x: P.coffee,
  y: P.latte,
  z: P.cream,
  I: P.ice,
  u: P.green,
};
const FIELD = [
  '........hhhh..............',
  '.......hMmhhp.............',
  '.......hmhhhp.............',
  '.....hhkkkkkhh............',
  '....hhmmhkhhhhh...........',
  '...hhmMMhkhmmhhp..........',
  '...hmMMhhshhhmhp..........',
  '...hmMhhssshhhhp..........',
  '...hmhhsHssshhhp..........',
  '...hhhsHHsssshhh..........',
  '...hhskkkssskkhh....uu....',
  '...hhsssssssSShh...P..u...',
  '...hhkkkksskkkkh......P...',
  '...hhswEisswEihh......u...',
  '...hhsqqssSsqShh..TTTTTTTT',
  '...hhsssssssSShh..GTTTTGGG',
  '...hhhsssrrsShhh...IIxxxxp',
  '...hhhhssssShhhh...IxxIIxp',
  '..cchhhkSSSkhhhC...xxxIIyp',
  '.ctchhkGSSGkhhhtC..sRyyyyp',
  '.ctcthkTGGTkhactCCcssRyyyp',
  '.ctctckTTTGkaAtcCC.csRzzzp',
  '.ctctckTTGkaActCC..csRzzzp',
  '.cctctkTTkaAtctC....zzzzz.',
  '.cPPtckTkaATkcCC..........',
  '.sPQPckkaATGkcCC..........',
  '.sPPPckaAjjjkaakC.........',
  '..PPPckjjJkjagAk..........',
  '......jjjJkjaAA...........',
  '......jjjJkjjJ............',
  '......jjjJkjjJ............',
  '......jjjJkjjJ............',
  '.....fffFFkfffF...........',
  '.....FfFfFkFfFF...........',
  '.....oooOOkoooOO..........',
];
export function inkField(): InkFrame {
  return new InkPad(64, 60, 1, [0, 0], [0, 0], 1).stamp(22, 11, FIELD, FKEY).frame(1, [1, 1]);
}
