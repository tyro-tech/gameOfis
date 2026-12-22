import { Cel, tones, toneOf, type Pt } from './cel';

/**
 * EYT Mahmut v2 (Cenk 2026-12-22: "diğer ana karakterleri de böyle detaylandıralım"): ÖNİZLEME, oyuna bağlı değil.
 * Kimlik: siyah, geriye taranmış saç (saç çizgisi önde), bıyıksız kirli sakal, uzun kollu kum rengi gömlek (ceket ve
 * yelek yok), cepte mavi kalem, gri pantolon, kahverengi loafer, gazete, kehribar tespih. Kilolu ve göbekli, dik ve bakımlı;
 * yaşlı görünmez. Gazete yalnız görünüm, silahı Faks Makinesi: saldırıda gazete koltuk altına girer, tuşa basar.
 *
 * Saha seti `art/pinar-art.ts` ile aynı ölçü ve ad düzeni: 64×60, sağa bakan 3/4 önden, taban çizgisi y=46, çapa
 * `MAHMUT_ANCHOR` eski atlasla aynı dünya noktası, bekleyiş 38 px. Yığılmada gazete yüzüne iner: öğle uykusu.
 * Büyük figür 120×92 (`mahmutf_0..5`, `MAHMUT_FIGURE_SEQ`): bekleyiş, gazetenin üstünden bakış (dinler), gazeteyi
 * katlama (perdeler iner), havaya kalkan parmak, basış, lafını söyleyiş. Basarken fakse bakmaz: gözü karşıda.
 */

const HAIR = tones('#0b0a12', '#14121b', '#1d1a26', '#2a2636', '#46405a', '#716b8f');
const SHIRT = tones('#7d6a48', '#a08c63', '#c2ae82', '#dccda6', '#efe4c6', '#fffaea');
/** uzak kol: göbekten ayrılsın diye bir ton koyu */
const SLEEVE_FAR = tones('#6d5c3e', '#8a7750', '#a8946a', '#c4b187', '#d8c9a3', '#e8dcbc');
const COLLAR = tones('#a89a78', '#cdbf9c', '#e6dcc0', '#f8f1de', '#ffffff', '#ffffff');
const PANTS = tones('#191b25', '#2a2e3b', '#3d4353', '#565e70', '#78819a', '#a9b2c6');
const PANTS_FAR = tones('#14161f', '#20232e', '#2f3442', '#434a5a', '#5b6478', '#78819a');
const SHOE = tones('#2a130c', '#42200f', '#6b3a1c', '#96592c', '#c2824a', '#efbd84');
const SKIN = tones('#874837', '#b46a4e', '#d9936b', '#f1bc92', '#ffdbb6', '#ffeed6');
const FAX = tones('#3f4660', '#626d8c', '#8d99b6', '#b9c4d8', '#dde5f0', '#ffffff');
const RUB = tones('#07070c', '#15151e', '#242430', '#383848', '#57576c', '#8c8ca6');
/** gazete ve faks kâğıdı: ton = [kenar, manşet, satır, gölge, kâğıt, ışık] */
const SHEET = tones('#8a8270', '#45434e', '#a8a29c', '#d3c8ae', '#efe8d6', '#fffcf2');
const BEAD = '#e08a1e',
  BEAD_HI = '#ffbf5a',
  AMBER = '#e6a23c';

/** harf → renk (baş, gazete, faks haritaları) */
const KEY: Record<string, string> = {
  k: '#14121b',
  n: '#1d1a26',
  h: '#2a2636',
  H: '#46405a',
  s: '#716b8f',
  L: '#ffd9b2',
  M: '#f1bc92',
  S: '#dc9a72',
  d: '#c47d5a',
  D: '#96553f',
  // kirli sakal: açık yan, gölge yan
  x: '#c78f73',
  z: '#9d6f5d',
  B: '#1a1620',
  l: '#1a1019',
  w: '#fffdf6',
  e: '#24110d',
  v: '#e0a27a',
  m: '#8c3d3a',
  r: '#6a1c20',
  t: '#ffffff',
  // gazete
  P: '#fffcf2',
  p: '#efe8d6',
  q: '#cfc4a8',
  Q: '#8a8270',
  K: '#45434e',
  G: '#a8a29c',
  A: AMBER,
  // faks
  '1': '#ffffff',
  '2': '#dde5f0',
  '3': '#b9c4d8',
  '4': '#8d99b6',
  '5': '#626d8c',
  '6': '#383848',
  '7': '#15151e',
  '8': '#57576c',
  g: '#37e08a',
  R: '#e8483c',
  O: '#ff9a82',
  o: '#8e1f24',
};

type Eyes = 'half' | 'open' | 'grit' | 'shut' | 'calm' | 'out';
/**
 * Baş 13×14: büyük figürle aynı saç: yassı tepe, alından geriye taranmış tutamlar (ışık tarama yönünde), saç çizgisi
 * önde, yan kısa, favori sakala karışır; dolgun yanak, bıyık yok.
 */
const HEAD = [
  '.............',
  '...hHHHHhhn..',
  '..HssssHHhhn.',
  '.hhnnnHssHhn.',
  '.hHHHhnnnHhn.',
  '.hnLLLLLLLMn.',
  '.hnLLLLLLMMn.',
  '.hnLLLLLLMMS.',
  'DdMLLLLLLMMS.',
  'dSnLLLLLLMMS.',
  '.dxLLLLLSdMz.',
  '.xxzLLLLMMxz.',
  '.zzxzxxxzxzz.',
  '..zzxzxzzzz..',
];
const HEAD_AT: Pt = [-6, -12];
/** kaş, kapak, göz, ağız; köşe baş haritasında (4, 6) */
const EYES: Record<Eyes, string[]> = {
  half: ['BBB....', '....BBB', 'vvv.vvv', 'lll.lll', 'wee.wee', '.......', '..mmm..'],
  calm: ['.......', 'BBB.BBB', 'vvv.vvv', 'lll.lll', 'vee.vee', '.......', '...mmm.'],
  open: ['BBB.BBB', '.......', 'lll.lll', 'wee.wee', 'wee.wee', '.......', '..mmm..'],
  grit: ['B......', 'BBB.BBB', '.BB.BB.', 'wee.wee', 'vvv.vvv', '.......', '.tttt..'],
  shut: ['BBB....', '....BBB', 'vvv.vvv', 'vvv.vvv', 'lll.lll', '.......', '..mmm..'],
  out: ['BBB.BBB', '.......', 'l.l.l.l', '.l...l.', 'l.l.l.l', '.......', '..rrr..'],
};
const EYES_AT: Pt = [4, 5];
/** Katlı gazete 10×12: kehribar bant, manşet, fotoğraf, sütun; yazı yok, yalnız çizgi. */
const NEWS = [
  '..PPPPPPPPq',
  '..PAAAAAApQ',
  '..PppppppqQ',
  '.PKKKKKKpqQ',
  '.PpppppppQ.',
  '.PGGGpKKKQ.',
  '.PppppKGKQ.',
  'PGGGppKKKQ.',
  'PppppppppQ.',
  'PGGGGGGGqQ.',
  'ppppppppQ..',
  '.qqqqqqqQ..',
];
/** rüzgârda kalkan üst köşe */
const NEWS_FLAP = NEWS.map((r, i) => (i === 0 ? '..PPPPPP.qq' : i === 1 ? '..PAAAAAqqQ' : r));
/** elin gazete haritasındaki yeri */
const NEWS_AT: Pt = [2, 8];
/** Faks 15×11: ahize sağda, kırmızı tuş solda, yeşil ışık, arkada kâğıt yuvası. */
const FAXM = [
  '......5555.777.',
  '.oRRo.4664.787.',
  'oRORRo22222777.',
  '122222223334787',
  '122222222333777',
  '233663636334665',
  '233333333334445',
  '236636363gg4445',
  '333333333344455',
  '344444444444555',
  '.5555555555555.',
];
const FAX_AT: Pt = [7, 9];

interface Arm {
  el: Pt;
  ha: Pt;
}
export interface MahmutPose {
  x?: number;
  y?: number;
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  /** gömlek eteği/göbek gövdeyi geriden izler */
  sag?: number;
  near: Arm;
  far: Arm;
  /** gazete: elde, köşesi kalkık, koltuk altında, yok */
  news?: 'up' | 'flap' | 'tuck' | 'none';
  /** faks uzak elde; sayı = tuş basılınca aşağı kayma */
  fax?: number;
  beads?: Pt;
  /** havadaki elin işaret parmağı */
  point?: boolean;
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

export const MAHMUT_W = 64,
  MAHMUT_H = 60,
  MAHMUT_FOOT = 45;
/** Atlas çapası: eski karede 31/34 (taban çizgisinin 3 px üstü); yeni karede aynı dünya noktası */
export const MAHMUT_ANCHOR = { x: 0.5, y: 44 / MAHMUT_H };
const CX = 31,
  HIP = -13,
  NECK = -23.4;

/** İki kemikli bacak: ütülü gri pantolon, loafer. */
function leg(c: Cel, far: boolean, hip: Pt, foot: Pt) {
  const fx = CX + foot[0],
    y = MAHMUT_FOOT + 1 - foot[1],
    ax = fx - 0.4,
    ay = y - 3,
    dx = ax - hip[0],
    dy = ay - hip[1],
    d = Math.hypot(dx, dy) || 1,
    B = 0.75 * Math.sqrt(Math.max(0, 4.9 * 4.9 - (d * d) / 4)),
    kn: Pt = [(hip[0] + ax) / 2 + (dy / d) * B, (hip[1] + ay) / 2 - (dx / d) * B];
  c.limb(far ? PANTS_FAR : PANTS, [
    [hip[0], hip[1], 3],
    [kn[0], kn[1], 2.5],
    [ax, ay, 2.1],
  ]);
  const id = c.fill(SHOE, [fx - 4, y - 4, fx + 5, y - 1], (px, py) => {
    const nx = (px - fx - 0.8) / 3.5,
      ny = (py - y + 0.2) / 2.8;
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
}

function stampAt(c: Cel, rows: string[], x: number, y: number) {
  c.stamp(Math.round(x), Math.round(y), rows, KEY);
}
/** haritayı 90° çevir: sırtüstü (yüz yukarı, baş solda) */
const ccw = (m: string[]) => {
  const w = Math.max(...m.map((q) => q.length));
  return Array.from({ length: w }, (_, r) => m.map((q) => q[w - 1 - r] ?? '.').join(''));
};

function arm(c: Cel, s: Pt, a: Arm, far: boolean) {
  const el: Pt = [s[0] + a.el[0], s[1] + a.el[1]],
    ha: Pt = [s[0] + a.ha[0], s[1] + a.ha[1]],
    d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
    w: Pt = [ha[0] - ((ha[0] - el[0]) / d) * 1.8, ha[1] - ((ha[1] - el[1]) / d) * 1.8],
    r = far ? 2 : 2.3;
  c.ball(SKIN, ha[0], ha[1], 1.8, 1.8);
  c.limb(
    far ? SLEEVE_FAR : SHIRT,
    [
      [s[0], s[1], r + 0.2],
      [el[0], el[1], r],
      [w[0], w[1], r - 0.2],
    ],
    { cast: far ? undefined : [1, 0] },
  );
  return ha;
}

export function mahmutFigure(o: MahmutPose): Cel {
  const c = new Cel(MAHMUT_W, MAHMUT_H),
    X = CX + (o.x ?? 0),
    Y = MAHMUT_FOOT + 1 + (o.y ?? 0),
    ln = o.lean ?? 0,
    sg = o.sag ?? 0,
    // gövde yerel → kare: kalçada sıfır, omuzda `lean` kadar öne
    T = (x: number, y: number): Pt => [X + x + (ln * (HIP - y)) / 10, Y + y];
  o.under?.(c);
  const hd = T((o.head?.[0] ?? 0) + 0.4, NECK + (o.head?.[1] ?? 0));
  leg(c, true, T(2.6, HIP), o.feet[1]);
  leg(c, false, T(-2.4, HIP), o.feet[0]);
  const fs = T(4.2, NECK + 3.2),
    ns = T(-4.8, NECK + 3.4),
    news = o.news ?? 'up';
  const fh = arm(c, fs, o.far, true);
  // kemer, toka: göbeğin hafif altında kalır, önde bir piksel iner
  c.poly(
    RUB,
    [T(-5.6, HIP - 0.4), T(6.4, HIP), T(6.2, HIP + 2.4), T(-5.4, HIP + 1.6)],
    (x) => (x < X ? 3 : 2),
    { edge: 'none' },
  );
  // gövde: dik sırt, geniş omuz; önde yumuşak göbek, en dolgun yeri kemerin üç piksel üstü
  const body = c.poly(
    SHIRT,
    [
      T(-1.6, NECK),
      T(-4.8, NECK + 0.8),
      T(-6.4, NECK + 3),
      T(-6.4, NECK + 7),
      T(-6, HIP + 0.4),
      T(6.6, HIP + 0.8 + sg * 0.4),
      T(9.4, HIP + 0.2 + sg),
      T(11, HIP - 2 + sg),
      T(10.8, HIP - 4.4 + sg * 0.6),
      T(8, NECK + 4.4),
      T(5.6, NECK + 1.4),
      T(2.6, NECK),
    ],
    (x, y) => {
      const [bx, by] = T(4.6, HIP - 2.8 + sg * 0.6),
        u = (x - bx) / 8.4,
        v = (y - by) / 5.2,
        chest = toneOf((x - X - ln * 0.6 - 0.6) / 9.4, (y - Y - NECK - 4) / 9);
      return u * u + v * v < 1 ? toneOf(u * 0.8, v * 0.86) : chest;
    },
  );
  // göbeğin altında kemere inen kıvrım
  c.crease(body, -1, [T(-3.6, HIP - 0.8), T(1, HIP - 0.4)]);
  c.px('#e9c46a', ...T(3.6, HIP + 1.4)).px('#a8842e', ...T(4.6, HIP + 1.4));
  // düğmeler göbeğin eğrisini izler; cep, mavi kalem
  for (const [u, v] of [
    [2.6, 2.6],
    [5, 4.6],
    [6.8, 6.6],
    [7, 8.6],
  ])
    c.px('#8a7650', ...T(u, NECK + v + sg * 0.4));
  const pk = T(-2.4, NECK + 5.4);
  c.line('#a08c63', [pk, [pk[0] + 2, pk[1]]]);
  c.px('#6ea2e0', pk[0] + 1, pk[1] - 1).px('#3a6fb0', pk[0] + 1, pk[1]);
  // boyun, yaka
  c.limb(SKIN, [
    [hd[0] + 0.4, hd[1] - 1, 2.3],
    [T(0.8, NECK)[0], T(0, NECK + 0.8)[1], 2.2],
  ]);
  c.line('#ffffff', [T(-2, NECK + 0.4), T(-0.4, NECK + 1.8)]).line('#efe4c6', [
    T(3.6, NECK + 0.6),
    T(2.4, NECK + 1.8),
  ]);
  if (news === 'tuck') {
    // koltuk altında: kat yeri önde, ucu arkaya taşar
    const a = T(-9.6, NECK + 7.4),
      b = T(-2.4, NECK + 6);
    c.poly(
      SHEET,
      [
        [a[0], a[1] - 1.8],
        [b[0], b[1] - 1.8],
        [b[0] + 0.6, b[1] + 1.4],
        [a[0] + 0.4, a[1] + 2],
      ],
      (x, y) => (Math.floor(y - a[1] + (x - a[0]) * 0.18 + 6) % 2 ? 4 : x % 4 < 1 ? 4 : 2),
    );
    c.px(AMBER, a[0] + 1, a[1] - 1).px(AMBER, a[0] + 2, a[1] - 1);
  }
  // baş
  const hxr = Math.round(hd[0]),
    hyr = Math.round(hd[1]);
  stampAt(c, HEAD, hxr + HEAD_AT[0], hyr + HEAD_AT[1]);
  stampAt(c, EYES[o.eyes ?? 'half'], hxr + HEAD_AT[0] + EYES_AT[0], hyr + HEAD_AT[1] + EYES_AT[1]);
  const fx = Math.round(fh[0]),
    fy = Math.round(fh[1]);
  if (o.fax !== undefined) {
    stampAt(
      c,
      o.fax ? FAXM.slice(0, 1).concat(FAXM.slice(2)) : FAXM,
      fx - FAX_AT[0],
      fy - FAX_AT[1] + (o.fax ? 1 : 0),
    );
    c.box(KEY.M, fx - 1, fy + 1, 4, 1).box(KEY.S, fx - 1, fy + 2, 4, 1);
  } else if (news === 'up' || news === 'flap') {
    stampAt(c, news === 'flap' ? NEWS_FLAP : NEWS, fx - NEWS_AT[0], fy - NEWS_AT[1]);
    c.box(KEY.L, fx - 1, fy - 1, 3, 1)
      .box(KEY.S, fx - 1, fy, 3, 1)
      .box(KEY.M, fx - 1, fy + 1, 2, 1);
  }
  const nh = arm(c, ns, o.near, false);
  // tespih: elden sarkan üç boncuk
  if (o.beads) {
    const [bx, by] = o.beads,
      x = Math.round(nh[0]),
      y = Math.round(nh[1]);
    c.px(BEAD_HI, x, y + 2)
      .px(BEAD, x + Math.round(bx / 2), y + 3)
      .px(BEAD_HI, x + bx, y + 4 + by)
      .px('#a85f12', x + bx, y + 5 + by);
  }
  if (o.point)
    c.box(KEY.L, Math.round(nh[0]), Math.round(nh[1]) - 4, 1, 3).px(
      KEY.S,
      Math.round(nh[0]) + 1,
      Math.round(nh[1]) - 2,
    );
  o.after?.(c);
  return c;
}

// ---------- pozlar ----------
const NEAR: Arm = { el: [-1.9, 4], ha: [-1.3, 8] },
  FAR: Arm = { el: [3.6, 2.4], ha: [8, -0.4] };
const pick = <T>(i: number, ...v: T[]): T => v[i % v.length];

function idleF(i: number) {
  return mahmutFigure({
    feet: [
      [-3, 0],
      [3, 0],
    ],
    y: pick(i, 0, 0, 1, 1),
    head: pick<Pt>(i, [0, 0], [0, 0], [0, -1], [0, 0]),
    near: { el: NEAR.el, ha: [-1.3, pick(i, 8, 8, 7.4, 7.6)] },
    far: { el: FAR.el, ha: [8, pick(i, -0.4, -0.4, -1.4, -1)] },
    news: pick(i, 'up', 'up', 'up', 'flap'),
    beads: pick<Pt>(i, [0, 0], [0, 0], [1, 0], [0, 0]),
  });
}

/** Yürüyüş: ağır ama dik; gazete önde sabit durur, yakın kol ve tespih sallanır. */
function walkF(i: number) {
  const foot = (j: number): Pt =>
      pick<Pt>(j, [4.4, 0], [1.4, 0], [-2, 0], [-4.4, 0.6], [-1.8, 2.8], [2.4, 2]),
    y = (j: number) => pick(j, 1, 0, -1),
    lag = y(i + 5) - y(i);
  return mahmutFigure({
    feet: [foot(i), foot(i + 3)],
    y: y(i),
    lean: 0.8,
    sag: lag * 0.5,
    near: {
      el: pick<Pt>(i, [-3.2, 3], [-2.6, 3.6], [-1.6, 4], [-0.6, 4.2], [-1.2, 4], [-2.6, 3.6]),
      ha: pick<Pt>(i, [-5, 6], [-3.4, 7.2], [-0.8, 8], [2, 7.4], [0.4, 8], [-3.2, 7.2]),
    },
    far: { el: FAR.el, ha: [8, -0.4 + lag * 0.5] },
    news: i % 3 === 1 ? 'flap' : 'up',
    beads: pick<Pt>(i, [1, 0], [1, 0], [0, 0], [-1, 0], [-1, 0], [0, 0]),
  });
}

/**
 * Faks kâğıdı: `path` boyunca akan şerit; enine baskı satırları, kıvrımda ters yüz gölgeli. `w` yarı genişlik
 * (başta, sonda), `gap` satır aralığı.
 */
function ribbon(c: Cel, path: Pt[], w: [number, number], gap = 4, print = true) {
  const P = path.flatMap((b, i) => {
      if (i === path.length - 1) return [b];
      const a = path[Math.max(0, i - 1)],
        q = path[i + 1],
        d = path[Math.min(path.length - 1, i + 2)];
      return Array.from({ length: 6 }, (_, k) => {
        const t = k / 6,
          f = (n: 0 | 1) =>
            0.5 *
            (2 * b[n] +
              (q[n] - a[n]) * t +
              (2 * a[n] - 5 * b[n] + 4 * q[n] - d[n]) * t * t +
              (3 * b[n] - a[n] - 3 * q[n] + d[n]) * t ** 3);
        return [f(0), f(1)] as Pt;
      });
    }),
    len = [0];
  for (let i = 1; i < P.length; i++)
    len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = len[len.length - 1],
    R = Math.max(...w),
    xs = P.map((p) => p[0]),
    ys = P.map((p) => p[1]),
    // uçlar düz kesik: uç noktasının ötesindeki yarım düzlem kâğıt değil
    cut = (x: number, y: number, a: number, b: number) => {
      const dx = P[a][0] - P[b][0],
        dy = P[a][1] - P[b][1],
        u = x - P[a][0],
        v = y - P[a][1];
      return u * dx + v * dy > 0 && Math.hypot(u, v) < R * 1.5;
    };
  return c.fill(
    SHEET,
    [Math.min(...xs) - R, Math.min(...ys) - R, Math.max(...xs) + R, Math.max(...ys) + R],
    (x, y) => {
      let best = 99,
        s = 0,
        side = 0,
        up = 0;
      for (let i = 0; i < P.length - 1; i++) {
        const ex = P[i + 1][0] - P[i][0],
          ey = P[i + 1][1] - P[i][1],
          l = Math.hypot(ex, ey) || 1,
          k = ((x - P[i][0]) * ex + (y - P[i][1]) * ey) / (l * l);
        const t = Math.max(0, Math.min(1, k)),
          g = Math.hypot(x - P[i][0] - ex * t, y - P[i][1] - ey * t);
        if (g < best) {
          best = g;
          s = len[i] + l * t;
          side = ((x - P[i][0]) * ey - (y - P[i][1]) * ex) / l;
          up = (ex * 0.55 - ey * 0.6) / l;
        }
      }
      const hw = w[0] + (w[1] - w[0]) * (s / L);
      if (best > hw || cut(x, y, 0, 1) || cut(x, y, P.length - 1, P.length - 2)) return 0;
      const base = up > 0.3 ? 5 : up > -0.3 ? 4 : 3,
        q = side / hw;
      if (print && Math.abs(q) < 0.62 && Math.floor(s) % gap === 0 && s > gap && s < L - 2)
        return q > 0.1 && Math.floor(s / gap) % 3 === 1 ? base : 2;
      return base;
    },
  );
}
/** kopan kâğıt parçası: düz, yan yatmış, eğik */
const SCRAPS = [
  ['PPPPq', 'PGGpq', 'pppqq'],
  ['PPP..', 'PGGPq', '..pqq'],
  ['..PPq', '.PGpq', 'PGpq.', 'pq...'],
];
const scrap = (c: Cel, x: number, y: number, k = 0) => stampAt(c, SCRAPS[k], x - 2, y - 1);
/** elin indiği yay */
const slam = (c: Cel) =>
  c.light((x, y) => {
    const dx = x - 27,
      dy = y - 26,
      u = (Math.atan2(dy, dx) + 2.2) / 2;
    if (u < 0 || u > 1) return null;
    const e = Math.abs(Math.hypot(dx, dy) - 17.5) / (0.4 + 2.2 * u);
    return e > 1 ? null : e < 0.5 ? '#fffcf2' : '#e8d8a8';
  });

/** Faks: gazete koltuk altına, faks öne, parmak havada; tuşa iner, kâğıt şerit öne savrulur ve kopar. */
function attackF(i: number) {
  const tuck: Pick<MahmutPose, 'news'> = { news: 'tuck' };
  const P: MahmutPose[] = [
    {
      feet: [
        [-3.2, 0],
        [3.2, 0],
      ],
      y: 1,
      lean: -0.6,
      eyes: 'calm',
      near: { el: [-1, 4], ha: [2, 6.4] },
      far: { el: [3, 4.2], ha: [7.8, 4.2] },
      fax: 0,
      ...tuck,
    },
    {
      feet: [
        [-3.8, 0],
        [4.2, 0.8],
      ],
      x: -1,
      lean: -2.4,
      eyes: 'calm',
      near: { el: [-4.4, -2.4], ha: [-4.6, -8] },
      point: true,
      far: { el: [3.2, 4], ha: [8.6, 3.4] },
      fax: 0,
      ...tuck,
    },
    {
      feet: [
        [-3.8, 0],
        [4.4, 1.6],
      ],
      x: -1,
      y: -1,
      lean: -3,
      eyes: 'calm',
      near: { el: [-4.8, -4], ha: [-4, -10.4] },
      point: true,
      far: { el: [3.4, 3.8], ha: [9, 2.8] },
      fax: 0,
      ...tuck,
    },
    {
      feet: [
        [-5.4, 0],
        [5.4, 0],
      ],
      x: 1,
      y: 1,
      lean: 3,
      eyes: 'calm',
      sag: 0.6,
      near: { el: [4.6, 3], ha: [12.4, -1.8] },
      far: { el: [3.4, 4.2], ha: [8.6, 4.6] },
      fax: 1,
      ...tuck,
      under: (c) => {
        slam(c);
        ribbon(
          c,
          [
            [49, 25],
            [49, 19],
            [52, 15],
            [58, 15],
          ],
          [2.8, 3.4],
        );
      },
    },
    {
      feet: [
        [-5.4, 0],
        [5.4, 0],
      ],
      x: 1,
      y: 1,
      lean: 2.6,
      eyes: 'half',
      near: { el: [4.6, 3.2], ha: [12.2, -1.4] },
      far: { el: [3.4, 4.2], ha: [8.6, 4.6] },
      fax: 1,
      ...tuck,
      under: (c) => {
        ribbon(
          c,
          [
            [49, 26],
            [48, 17],
            [49.6, 10],
            [54, 8],
            [57, 13],
            [58.6, 20],
          ],
          [2.8, 3.6],
        );
      },
    },
    {
      feet: [
        [-4.4, 0],
        [4.4, 0],
      ],
      lean: 1.2,
      eyes: 'half',
      near: { el: [1.4, 3.6], ha: [5.6, 1] },
      far: { el: [3.2, 4.2], ha: [9, 4.2] },
      fax: 0,
      ...tuck,
      under: (c) => {
        ribbon(
          c,
          [
            [48, 9],
            [53, 9],
            [56.6, 14],
            [57, 22],
          ],
          [3.2, 3.4],
        );
        scrap(c, 46, 18, 1);
      },
    },
    {
      feet: [
        [-3.4, 0],
        [3.4, 0],
      ],
      y: 1,
      eyes: 'calm',
      near: { el: [-1.4, 4], ha: [1, 7] },
      far: { el: [3.8, 4.2], ha: [8.6, 7] },
      news: 'tuck',
      under: (c) => {
        scrap(c, 57, 27, 0);
        scrap(c, 50, 22, 0);
      },
    },
    {
      feet: [
        [-3, 0],
        [3, 0],
      ],
      y: 0,
      near: NEAR,
      far: { el: [3.6, 2.2], ha: [8, -1] },
      news: 'flap',
      beads: [-1, 0],
      under: (c) => scrap(c, 57, 37, 1),
    },
  ];
  return mahmutFigure(P[i]);
}

export interface MahmutFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
/** Vuruş anı beyaz silueti (eski setin `hit_0` kuralı). */
const flash = (c: Cel): MahmutFrame => ({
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

function hitF(i: number): MahmutFrame {
  const recoil = (k: number, o: Partial<MahmutPose> = {}) =>
    mahmutFigure({
      feet: [
        [-3 - k, 0],
        [3 + k * 0.4, k > 2 ? 1 : 0],
      ],
      x: -k * 0.4,
      lean: -k,
      head: [k * 0.3, 0],
      eyes: k > 1 ? 'grit' : 'half',
      sag: -k * 0.2,
      near: { el: [-1.6 - k * 0.4, 3.4], ha: [-2 - k, 7 - k] },
      far: { el: [3.4, 2.4], ha: [8, -0.4 - k * 0.4] },
      news: 'flap',
      beads: [k > 1 ? -2 : -1, k > 1 ? -1 : 0],
      ...o,
    });
  if (i === 0) return flash(recoil(3));
  if (i === 1)
    return recoil(3, {
      after: (c) => {
        scrap(c, 48, 12, 0);
        scrap(c, 54, 18, 0);
      },
    });
  return recoil(1);
}

/** Sırtüstü yatış: baş solda; `cover`: gazete yüzünde (öğle uykusu), eller göğsün üstünde, bilekler çapraz. */
function lying(o: { y?: number; eyes: Eyes; cover?: number; knee?: number; after?: (c: Cel) => void }) {
  const c = new Cel(MAHMUT_W, MAHMUT_H),
    G = MAHMUT_FOOT + 1 - (o.y ?? 0),
    k = o.knee ?? 0;
  const shoe = (x: number, y: number) =>
    c.fill(SHOE, [x - 3, y - 6, x + 4, y + 3], (px, py) => {
      const nx = (px - x) / 2.5,
        ny = (py - y + 1.4) / 4;
      return nx * nx + ny * ny <= 1 ? toneOf(nx * 0.8, ny * 0.8) : 0;
    });
  c.limb(PANTS_FAR, [
    [39, G - 4, 2.6],
    [47, G - 3 - k * 0.4, 2.3],
    [53, G - 2.8, 2],
  ]);
  shoe(55.6, G - 2.6);
  c.limb(PANTS, [
    [38, G - 3.4, 3],
    [45, G - 3.8 - k, 2.5],
    [51, G - 3.6, 2.1],
  ]);
  shoe(53.2, G - 3.4);
  // gövde
  const id = c.poly(
    SHIRT,
    [
      [22, G - 6.6],
      [26.6, G - 8.4],
      [30, G - 10.8],
      [34, G - 11.8],
      [37.8, G - 10.4],
      [40.2, G - 6.4],
      [39.6, G - 1],
      [37, G],
      [31, G],
      [25, G],
      [21.4, G - 3],
    ],
    (x, y) => toneOf((x - 32.6) / 12, (y - G + 5) / 8.4),
    undefined,
    true,
  );
  c.crease(id, -1, [
    [24, G - 2],
    [36, G - 2],
  ]);
  c.poly(
    RUB,
    [
      [38.8, G - 7.4],
      [40.4, G - 6.4],
      [40.6, G - 1],
      [38.8, G - 1],
    ],
    () => 2,
    { edge: 'none' },
  );
  c.px('#e9c46a', 40, G - 5);
  c.line('#ffffff', [
    [22, G - 7],
    [23, G - 6],
  ]);
  stampAt(c, ccw(HEAD), 9, G - 13);
  stampAt(c, ccw(EYES[o.eyes].map((q) => q.padEnd(7, '.'))), 9 + EYES_AT[1], G - 13 + (13 - EYES_AT[0] - 7));
  // kol: el göğsün üstünde
  c.ball(SKIN, 32, G - 9.4, 1.9, 1.6);
  c.limb(
    SHIRT,
    [
      [24.6, G - 4.4, 2.4],
      [28.6, G - 4.6, 2.3],
      [30.6, G - 7.8, 2],
    ],
    { cast: [1, 1] },
  );
  if (o.cover !== undefined) {
    // açık gazete yüzün üstünde: sırtı yukarıda, iki sayfa yana düşer
    const y = G - 15 - o.cover,
      f = o.cover > 2 ? 3 : 0;
    c.poly(
      SHEET,
      [
        [16, y],
        [7, y + 3.6 - f],
        [8.4, y + 10.6 - f * 2],
        [16.6, y + 7.4],
      ],
      (x, v) => ((Math.floor(v - y + (x - 16) * 0.4) + 9) % 3 === 0 && x > 9.6 && v > y + 2 ? 2 : 5),
    );
    c.poly(
      SHEET,
      [
        [16, y],
        [25.4, y + 3.4 - f],
        [25, y + 10.4 - f * 2],
        [16.6, y + 7.4],
      ],
      (x, v) => ((Math.floor(v - y - (x - 16) * 0.36) + 9) % 3 === 0 && x < 23.6 && v > y + 2 ? 2 : 4),
    );
    c.line(AMBER, [
      [10, y + 4 - f],
      [14, y + 2],
    ]);
  }
  o.after?.(c);
  return c;
}

/** Yığılma: gazete havaya uçar, sırtüstü iner; gazete açılıp yüzüne konar, mesele kapanır (öğle uykusu). */
function deathF(i: number): MahmutFrame {
  const paper =
    (x: number, y: number, m = NEWS_FLAP) =>
    (c: Cel) =>
      stampAt(c, m, x, y);
  if (i === 0)
    return mahmutFigure({
      feet: [
        [-3.6, 0],
        [3.4, 0],
      ],
      x: -1,
      lean: -2.4,
      eyes: 'grit',
      near: { el: [-3, 2.4], ha: [-6, 1] },
      far: { el: [3, 2.4], ha: [7.4, -1.4] },
      news: 'flap',
    });
  if (i === 1)
    return mahmutFigure({
      feet: [
        [-2.4, 0],
        [5.4, 1.4],
      ],
      x: -3,
      y: 1,
      lean: -4.4,
      eyes: 'open',
      sag: -0.6,
      near: { el: [-3.2, 0.6], ha: [-5.6, -3] },
      far: { el: [3.4, 0.4], ha: [6.6, -3] },
      news: 'none',
      after: paper(41, 5),
    });
  if (i === 2)
    return mahmutFigure({
      feet: [
        [2, 0],
        [8.4, 2.4],
      ],
      x: -5,
      y: 5,
      lean: -5.6,
      eyes: 'out',
      sag: -1,
      near: { el: [-2.8, -1.4], ha: [-4.4, -5.4] },
      far: { el: [3, -1.4], ha: [5, -5.4] },
      news: 'none',
      after: paper(36, 1, NEWS),
    });
  if (i === 3)
    return lying({
      y: 3,
      eyes: 'out',
      knee: 5,
      after: (c) => {
        stampAt(c, ccw(NEWS), 22, 9);
      },
    });
  if (i === 4)
    return lying({
      eyes: 'shut',
      knee: 3,
      cover: 9,
    });
  return lying({ eyes: 'shut', knee: i === 5 ? 2.4 : 1.6, cover: i === 5 ? -1 : 0 });
}

export const MAHMUT_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => MahmutFrame }
> = {
  mahmut_idle: { n: 4, fps: 6, repeat: -1, f: idleF },
  mahmut_walk: { n: 6, fps: 10, repeat: -1, f: walkF },
  mahmut_attack: { n: 8, fps: 16, repeat: 0, f: attackF },
  mahmut_hit: { n: 3, fps: 12, repeat: 0, f: hitF },
  mahmut_death: { n: 7, fps: 12, repeat: 0, f: deathF },
};
/** Kare adı → çizim (saf; adlar atlas adlarıyla aynı). */
export const MAHMUT_FRAMES: Record<string, () => MahmutFrame> = Object.fromEntries(
  Object.entries(MAHMUT_ANIMS).flatMap(([k, d]) =>
    Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
  ),
);

// ---------- büyük figür (kahraman girişi, boss girişi) ----------
const F_SKIN = tones('#85473a', '#b0684e', '#d58f69', '#eeb68c', '#fcd6ac', '#ffebcf');
const F_HAND = tones('#a8614a', '#c67c5c', '#dc9a72', '#f0ba90', '#fcd6ac', '#ffebcf');
const F_NEWS = tones('#7d7566', '#45434e', '#a8a29c', '#d6ccb4', '#f0e9d8', '#fffcf2');
const F_RED = tones('#5a1015', '#8e1f24', '#bf3230', '#e8483c', '#ff8a72', '#ffd0c0');
/** çizim tuvali; giriş karesi `CROP` ile daraltılır */
const DRAW_W = 164,
  DRAW_H = 116;
export const MAHMUT_FIGURE_W = 120,
  MAHMUT_FIGURE_H = 92;

const EYE_KEY: Record<string, string> = {
  l: '#1a0f16',
  c: '#b0684e',
  v: '#dfa078',
  V: '#c98560',
  w: '#fffaf0',
  W: '#d8ccca',
  E: '#160c0a',
  I: '#3d2213',
  i: '#6b4022',
  g: '#ffffff',
  u: '#c98560',
};
type FEyes = 'half' | 'side' | 'shut' | 'dead' | 'talk';
/** [yakın göz 12 px, uzak göz 10 px]; ağır kapak hep üstte, satır 0 kapak kıvrımı */
const F_EYES: Record<FEyes, [string[], string[]]> = {
  half: [
    [
      '..ccccccc...',
      '.vvvvvvvvvv.',
      '.vvvvvvvvvv.',
      '.VVVVVVVVVV.',
      'llllllllllll',
      '.wWEgEEIwww.',
      '.wwEEIIiww..',
      '..wwIiiww...',
      '...uuuuu....',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.VVVVVVVV.',
      'llllllllll',
      '.wWEgEEIw.',
      '.wwEEIIiw.',
      '..wwIiiw..',
      '...uuuu...',
    ],
  ],
  side: [
    [
      '..ccccccc...',
      '.vvvvvvvvvv.',
      '.vvvvvvvvvv.',
      'llllllllllll',
      '.wWwwwEEEEI.',
      '.wwwwwEgEEI.',
      '.wwwwwEEIIi.',
      '..wwwwwIii..',
      '...uuuuuu...',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      'llllllllll',
      '.wWwwEEEE.',
      '.wwwwEgEE.',
      '.wwwwEEIi.',
      '..wwwwIi..',
      '...uuuu...',
    ],
  ],
  // perdeler indi
  shut: [
    [
      '............',
      '..ccccccc...',
      '.vvvvvvvvvv.',
      '.vvvvvvvvvv.',
      '.vvvvvvvvvv.',
      '.VVVVVVVVVV.',
      'llllllllllll',
      '.l.uuuuuu.l.',
      '............',
    ],
    [
      '..........',
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.VVVVVVVV.',
      'llllllllll',
      '.l.uuuu.l.',
      '..........',
    ],
  ],
  // yarı inik kapak, göz karşıda: tuşa bakmadan basar
  dead: [
    [
      '..ccccccc...',
      '.vvvvvvvvvv.',
      '.vvvvvvvvvv.',
      '.vvvvvvvvvv.',
      '.VVVVVVVVVV.',
      'llllllllllll',
      '.wWwwwEgEEI.',
      '..wwwwEEIi..',
      '...uuuuuu...',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.VVVVVVVV.',
      'llllllllll',
      '.wWwwEgEE.',
      '..wwwEEI..',
      '...uuuu...',
    ],
  ],
  talk: [
    [
      '..ccccccc...',
      '.vvvvvvvvvv.',
      '.VVVVVVVVVV.',
      'llllllllllll',
      '.wWwwEEEEIw.',
      '.wwwwEgEEIw.',
      '.wwwwEEIIi..',
      '..wwwwIii...',
      '...uuuuuu...',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.VVVVVVVV.',
      'llllllllll',
      '.wWwEEEEI.',
      '.wwwEgEEI.',
      '.wwwEEIIi.',
      '..wwwIii..',
      '...uuuu...',
    ],
  ],
};
type FMouth = 'flat' | 'smirk' | 'purse' | 'talk';
const F_MOUTH: Record<FMouth, string[]> = {
  flat: ['...........', 'ddddddddddd', '..rrrprrr..', '...uuuuu...'],
  smirk: ['.........dd', 'dddddddddd.', '..rrrprrr..', '...uuuuu...'],
  purse: ['...........', '..ddddddd..', '..rrpprrr..', '....uuu....'],
  talk: ['.ddddddddd.', 'dwwwwwwwwwd', 'dmmmmmmmmmd', 'dmmmtttttmd', '.dmtttttmd.', '..ddddddd..'],
};
const MOUTH_KEY = {
  d: '#6e2c2c',
  r: '#c0705f',
  p: '#dd9080',
  u: '#b57c62',
  w: '#fffaf0',
  m: '#5a1418',
  t: '#cf625c',
};

interface FigArm {
  s: Pt;
  el: Pt;
  ha: Pt;
}
interface FigPose {
  head?: Pt;
  lean?: number;
  y?: number;
  eyes?: FEyes;
  mouth?: FMouth | 'none';
  /** kaş: dış/iç uç yüksekliği (yakın, uzak) */
  brows?: [Pt, Pt];
  /** faksın üflediği perçem */
  puff?: number;
  far?: FigArm;
  near?: FigArm;
  /** gövde ile kollar arasında (koltuk altı gazetesi) */
  mid?: (c: Cel) => void;
  /** uzak kol gövdenin önünde (işaret eden el) */
  farFront?: boolean;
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

/** Baskı düzeni (yazı yok): kehribar bant, manşet, fotoğraf, sütun satırları. (u, v) sayfa pikseli → ton ya da −1 bant. */
function print(u: number, v: number, w: number, h: number, base: number, alt = false): number {
  const x = Math.floor(alt ? w - u : u),
    y = Math.floor(v);
  // iç sayfa: bant yok, fotoğraf aşağıda
  if (alt && y >= 2 && y < 5) return x > 2 && x < w - 12 ? 1 : base;
  if (alt && y >= 5)
    return y < 14
      ? x > 2 && x < w - 3 && y % 3 === 0 && (y !== 12 || x < w * 0.7)
        ? 2
        : base
      : print(u, v - 7, w, h - 7, base);
  if (x < 2 || x > w - 3 || y < 2 || y > h - 3) return base;
  if (y < 5) return -1;
  if (y === 7 || y === 8) return x < w - 6 ? 1 : base;
  if (y === 10) return x < w * 0.6 ? 1 : base;
  if (y < 13) return base;
  const px = Math.floor(w * 0.5);
  if (x >= px && x <= w - 4 && y >= 13 && y <= 24) {
    // fotoğraf: çerçeve içinde düşen çubuklar
    if (x === px || x === w - 4 || y === 13 || y === 24) return 1;
    const bar = Math.floor((x - px - 1) / 3),
      top = 15 + bar * 2;
    return (x - px - 1) % 3 < 2 && y >= top ? 1 : 3;
  }
  const col = x < px - 1 || y > 26;
  return col && y % 3 === 0 && (y % 9 !== 6 || x % (px || 9) < px * 0.55) ? 2 : base;
}
/** Tek sayfa / katlı gazete: `at` sol üst köşe, `w`×`h` sayfa pikseli, `a` açı, `skew` alt kenar kayması. */
function page(c: Cel, at: Pt, w: number, h: number, a: number, base = 4, cast?: Pt, alt = false) {
  const T = turn(at, a),
    B = back(at, a),
    band: Pt[] = [],
    id = c.poly(
      F_NEWS,
      [T(0, 0), T(w, 0), T(w, h), T(0, h)],
      (x, y) => {
        const [u, v] = B(x, y),
          t = print(u, v, w, h, u < 1.4 ? 5 : u > w - 2 ? base - 1 : base, alt);
        if (t < 0) band.push([Math.floor(x), Math.floor(y)]);
        return t < 0 ? 4 : t;
      },
      { cast },
    );
  for (const [x, y] of band) c.px(AMBER, x, y, id);
  return id;
}
/** Kenarı kavrayan el: dört parmak öne (dir +1: sağa uzanır), bilek kola bağlı. */
function grip(c: Cel, at: Pt, a: number, dir: 1 | -1, len = 9) {
  const T = turn(at, a);
  for (const [v, d] of [
    [-5.4, -1.2],
    [-1.8, 0],
    [1.8, -0.2],
    [5.2, -1.6],
  ])
    c.limb(F_HAND, [
      [...T(-dir * 2.4, v + 0.4), 2.1],
      [...T(dir * (len + d - 3), v), 1.8],
    ]);
}
/** İşaret eden el: `a` parmağın yönü (rad). Parmak uzun, kalan üçü avuca kıvrık, başparmak yanda. */
function point(c: Cel, at: Pt, a: number, flip = 1) {
  const T = turn(at, a);
  c.ball(F_HAND, at[0], at[1], 6, 5.6);
  c.limb(F_HAND, [
    [...T(2, -3 * flip), 2.4],
    [...T(9, -3.4 * flip), 2.2],
    [...T(15.6, -3 * flip), 1.8],
  ]);
  for (const [u, v] of [
    [4.6, 0.8],
    [4, 3.8],
    [2.6, 6.2],
  ])
    c.limb(F_HAND, [
      [...T(-0.6, v * flip), 1.9],
      [...T(u, v * flip), 2],
    ]);
  c.limb(F_HAND, [
    [...T(-2.6, -4.4 * flip), 2],
    [...T(3.4, -0.6 * flip), 1.8],
  ]);
}

/** Büyük faks: eğimli güverte, solda kırmızı tuş, tuş takımı, yeşil gösterge, sağda ahize ve kıvrık kordon. */
function bigFax(c: Cel, at: Pt, press: number) {
  const [x, y] = [at[0], at[1] + press],
    P = (u: number, v: number): Pt => [x + u, y + v];
  // arka kâğıt yuvası
  c.poly(FAX, [P(-10, -19), P(12, -19), P(13, -10), P(-11, -10)], (_, py) => (py < y - 16 ? 3 : 1));
  // gövde: ön yüz, güverte
  c.poly(FAX, [P(-28, -3), P(28, -3), P(28, 13), P(-28, 13)], (px, py) =>
    px < x - 25 ? 4 : py > y + 9 ? 1 : px > x + 22 ? 1 : 2,
  );
  const deck = c.poly(FAX, [P(-24, -12.6), P(24, -12.6), P(29, -1), P(-29, -1)], (px, py) =>
    px - x < -14 - (py - y) ? 5 : px - x > 12 ? 3 : 4,
  );
  c.crease(deck, -1, [P(-28, -2), P(28, -2)]);
  // ahize: sağda, iki ucu topuz
  c.limb(
    RUB,
    [
      [...P(15.6, -13.6), 4.2],
      [...P(17.4, -11), 2.8],
      [...P(20.6, -6.4), 2.8],
      [...P(23, -3.6), 4.4],
    ],
    { cast: [-1, 1] },
  );
  // gösterge + tuş takımı
  const [gx, gy] = [Math.round(x) - 9, Math.round(y) - 9];
  c.box('#1c3a2c', gx, gy, 18, 5).box('#2f8f5c', gx + 1, gy + 1, 16, 3);
  c.box('#7bf0b0', gx + 2, gy + 2, press ? 14 : 5, 1);
  for (let r = 0; r < 2; r++)
    for (let k = 0; k < 7; k++) {
      const kx = Math.round(x) - 17 + k * 5,
        ky = Math.round(y) + 2 + r * 4;
      c.box('#3f4660', kx, ky, 3, 2).box('#dde5f0', kx, ky, 3, 1);
    }
  c.box(press ? '#8fffc0' : '#37e08a', Math.round(x) + 21, Math.round(y) + 3, 2, 2);
  // kırmızı tuş: yuva + kubbe (basılınca iner)
  c.ball(RUB, ...P(-17, -5.4), 7, 3.2);
  c.ball(F_RED, x - 17, y - 7.2 + (press ? 1.6 : 0), 5.6, press ? 2.2 : 3.6);
}

const OX = 16;
function mahmutBig(o: FigPose): Cel {
  const c = new Cel(DRAW_W, DRAW_H),
    ln = o.lean ?? 0,
    Y = o.y ?? 0,
    hx = 52 + OX + ln + (o.head?.[0] ?? 0),
    hy = 41 + Y + (o.head?.[1] ?? 0),
    pf = o.puff ?? 0,
    H = (u: number, v: number): Pt => [hx + u, hy + v],
    // gövde: omuzda tam kayma, altta sıfır
    T = (x: number, y: number): Pt => [x + OX + ln * Math.max(0, Math.min(1, (116 - y) / 46)), y + Y],
    A = (p: Pt): Pt => [p[0] + OX, p[1]];
  o.under?.(c);
  /** kol: bol gömlek, düğmeli manşet; döner: bilek yönü */
  const sleeve = (a: FigArm, r: number) => {
    const s = A(a.s),
      el = A(a.el),
      ha = A(a.ha),
      d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1,
      n: Pt = [(ha[0] - el[0]) / d, (ha[1] - el[1]) / d],
      w: Pt = [ha[0] - n[0] * 10, ha[1] - n[1] * 10];
    c.limb(F_SKIN, [
      [...w, r * 0.5],
      [...ha, r * 0.48],
    ]);
    const id = c.limb(
      SHIRT,
      [
        [...s, r],
        [...el, r * 0.92],
        [...w, r * 0.74],
      ],
      { cast: [1, 2] },
    );
    // dirsek kırışıkları
    c.crease(id, -1, [
      [el[0] - r * 0.5, el[1] - r * 0.2],
      [el[0] + r * 0.3, el[1] - r * 0.5],
    ]).crease(id, -1, [
      [el[0] - r * 0.4, el[1] + r * 0.3],
      [el[0] + r * 0.5, el[1]],
    ]);
    // manşet: kola dik düz bant, tek düğme
    const q = r * 0.76,
      at = (u: number, v: number): Pt => [w[0] + n[0] * u - n[1] * v, w[1] + n[1] * u + n[0] * v];
    c.poly(COLLAR, [at(-1, -q), at(4.6, -q * 0.94), at(4.6, q * 0.94), at(-1, q)], (x, y) =>
      toneOf(((x - w[0]) / q) * 0.8, ((y - w[1]) / q) * 0.8),
    );
    c.px('#7d6a48', ...at(2, 0));
  };
  if (o.far && !o.farFront) sleeve(o.far, 9.4);
  // gövde: geniş omuz, dik göğüs, altta yuvarlanan göbek
  const light = (x: number, y: number) => {
      // göbek: göğsün altında öne gelen yumuşak kubbe
      const u = (x - T(55, y)[0]) / 36,
        v = (y - 107 - Y) / 22;
      return u * u + v * v < 1
        ? Math.min(4, toneOf(u * 0.86, v * 0.86))
        : toneOf((x - T(50, y)[0]) / 43, (y - 90 - Y) / 40);
    },
    body = c.poly(
      SHIRT,
      [
        T(42, 61),
        T(32, 66),
        T(23, 70.4),
        T(17.8, 78),
        T(15.4, 91),
        T(13.4, 117),
        T(94, 117),
        T(92, 96),
        T(87.4, 80),
        T(81.4, 70.8),
        T(72, 66),
        T(62, 61),
      ],
      light,
    );
  // düğme bandı göbekte hafif öne kavislenir; omuzdan inen kumaş kırışıkları
  const band: Pt[] = [T(53, 70), T(54.2, 79), T(57, 87), T(59.6, 97), T(60, 117)];
  c.crease(
    body,
    -1,
    band.map(([x, y]) => [x + 4, y] as Pt),
  );
  c.crease(
    body,
    1,
    band.map(([x, y]) => [x - 3, y] as Pt),
  );
  c.crease(body, -1, [T(27, 78), T(33, 84), T(35, 92)]).crease(body, -1, [T(80, 78), T(76, 86), T(75, 90)]);
  c.crease(body, -1, [T(30, 91), T(37, 87.4), T(46, 86)]).crease(body, -1, [T(66, 86.6), T(76, 90)]);
  for (const [x, y] of [
    [53.6, 77.4],
    [57, 87.4],
    [59.4, 97],
  ]) {
    const [a, b] = T(x, y).map(Math.round) as Pt;
    c.box('#a89a78', a, b, 3, 3)
      .box('#fffaea', a, b, 2, 2)
      .px('#7d6a48', a + 1, b + 1);
  }
  // cep + mavi kalem
  {
    const id = c.poly(SHIRT, [T(65, 79), T(79, 79), T(79, 91), T(72, 94), T(65, 91)], (x, y) =>
      y < T(0, 81.6)[1] ? 4 : x > T(76, 0)[0] ? 2 : 3,
    );
    c.crease(id, -1, [T(66, 82), T(79, 82)]);
    const [a, b] = T(68, 75).map(Math.round) as Pt;
    c.box('#1f3f78', a, b, 3, 6)
      .box('#3a6fb0', a, b, 2, 6)
      .box('#8fc0f4', a, b, 1, 5)
      .px('#e9c46a', a + 1, b + 5);
  }
  // boyun + açık yaka
  {
    const id = c.poly(F_SKIN, [H(-9.4, 12), H(10.4, 12), T(62, 66), T(53, 75), T(43, 66)], () => 3, {
      edge: 'none',
    });
    for (let k = 0; k < 7; k++) c.crease(id, -1, [H(-10, 15 + k), H(11, 15 + k)]);
    c.crease(id, -1, [T(52, 66), T(53, 72)]);
  }
  c.poly(
    COLLAR,
    [T(42.6, 58.4), T(35, 65), T(41, 76.4), T(52.4, 73)],
    (x, y) => (x + y < T(41, 68)[0] + T(0, 68)[1] ? 4 : 3),
    {
      cast: [1, 2],
    },
  );
  c.poly(COLLAR, [T(62, 58.4), T(68.4, 65), T(64, 76.4), T(53.6, 73)], (x) => (x > T(65, 0)[0] ? 2 : 3), {
    cast: [0, 2],
  });
  o.mid?.(c);
  // kulaklar
  for (const [u, rx] of [
    [-16.2, 3.4],
    [16.6, 2.8],
  ]) {
    c.ball(F_SKIN, ...H(u, 4.6), rx, 5.4);
    c.line('#b0684e', [H(u - 0.4, 2.6), H(u - 0.8, 6)]);
  }
  // yüz: dolgun yanak, köşeli çene
  const face = c.poly(
    F_SKIN,
    [
      H(-15.6, -8),
      H(-16.2, 3),
      H(-17, 9.8),
      H(-14.4, 16.8),
      H(-6.4, 21),
      H(6.6, 21.2),
      H(14.6, 17),
      H(17.2, 9.8),
      H(16.4, 3),
      H(15.8, -8),
      H(9, -15),
      H(0, -17),
      H(-9, -15),
    ],
    (x, y) => {
      const u = x - hx,
        v = y - hy;
      return u > 14 - Math.max(0, v - 6) * 0.5 || v > 19
        ? 2
        : ((u + 5) / 8) ** 2 + ((v + 6.5) / 3.4) ** 2 < 1 || ((u + 9) / 5) ** 2 + ((v - 8) / 3.4) ** 2 < 1
          ? 4
          : 3;
    },
    { cast: [0, 3] },
    true,
  );
  const X = Math.round(hx),
    Q = Math.round(hy);
  // kirli sakal: yanaktan çeneye gölge + seyrek kıl; dudak üstü temiz (bıyık yok)
  for (let v = 6; v <= 21; v++)
    for (let u = -17; u <= 17; u++) {
      const side = Math.abs(u - 0.5),
        jaw = side > 13.6 - Math.max(0, v - 8) * 0.5 || v > 17;
      if (!jaw || (v < 8 && side < 14.4)) continue;
      const edge = side < 14.4 - Math.max(0, v - 8) * 0.5 && v < 18,
        hair = (u * 5 + v * 3) % 7 === 0 || (u * 3 + v * 5) % 11 === 0;
      if (edge && (u + v) % 2) continue;
      c.px(hair ? '#83594c' : u > 9 ? '#ab745d' : '#c48d73', X + u, Q + v, face);
    }
  // saç: önde alçak hat, geriye taranmış; favori sakala iner
  {
    const id = c.poly(
      HAIR,
      [
        H(-16.8, 5.6),
        H(-18, -4),
        H(-17.6, -12),
        H(-13.6, -19.4),
        H(-6, -24 - pf * 0.3),
        H(1, -25.4 - pf),
        H(6, -25.4 - pf),
        H(11, -23.6 - pf),
        H(16.6, -17.6 - pf * 0.4),
        H(18.4, -9),
        H(17.8, 0),
        H(17, 5),
        H(15.4, 2),
        H(15, -5),
        H(13.4, -9.4),
        H(8.6, -11.6),
        H(5, -10.4),
        H(0, -11.8),
        H(-6.6, -11),
        H(-11.6, -9.4),
        H(-14, -5),
        H(-14.4, 3),
      ],
      (x, y) => Math.min(4, toneOf(((x - hx) / 21) * 0.95, (y - hy + 7) / 19)),
      { cast: [0, 2] },
    );
    // tarak izleri: alından geriye
    for (const [d, p] of [
      [1, [H(4, -13), H(1, -19), H(-5, -22 - pf * 0.3)]],
      [1, [H(-3, -13), H(-8, -17), H(-13, -17)]],
      [1, [H(9, -14), H(8, -20), H(3, -23.6 - pf)]],
      [-1, [H(6.4, -12), H(4.6, -19), H(-1, -23 - pf * 0.6)]],
      [-1, [H(0, -13), H(-4, -18.6), H(-10, -20)]],
      [-1, [H(-7, -12), H(-12, -14), H(-16, -11)]],
      [-1, [H(12, -13), H(12, -19), H(8, -23 - pf)]],
      [-1, [H(-15.4, -2), H(-15.4, 4)]],
    ] as [number, Pt[]][])
      c.crease(id, d, p);
  }
  // göz, kaş, burun, ağız
  const [en, ef] = F_EYES[o.eyes ?? 'half'];
  c.stamp(X - 13, Q - 2, en, EYE_KEY).stamp(X + 4, Q - 2, ef, EYE_KEY);
  const [bn, bf] = o.brows ?? [
    [0, 0],
    [-2, -2],
  ];
  for (const d of [0, 1, 2]) {
    const col = d === 2 ? '#2a2636' : '#14121b';
    c.line(
      col,
      [
        [X - 13 + (d === 2 ? 2 : 0), Q - 6 + bn[0] + d],
        [X - 3, Q - 6 + bn[1] + d],
      ],
      face,
    ).line(
      col,
      [
        [X + 4, Q - 6 + bf[1] + d],
        [X + 13 - (d === 2 ? 2 : 0), Q - 6 + bf[0] + d],
      ],
      face,
    );
  }
  // burun: dolgun uç, ışık solda
  c.line('#d58f69', [
    [X + 3, Q + 3],
    [X + 4, Q + 8],
  ]).line('#ffebcf', [
    [X, Q + 5],
    [X, Q + 8],
  ]);
  c.box('#fcd6ac', X - 1, Q + 7, 3, 2)
    .line('#b0684e', [
      [X - 2, Q + 10],
      [X + 4, Q + 10],
    ])
    .px('#85473a', X - 1, Q + 10)
    .px('#85473a', X + 3, Q + 10)
    .px('#c98560', X + 5, Q + 9)
    .px('#d58f69', X - 3, Q + 9);
  if (o.mouth !== 'none') c.stamp(X - 4, Q + 13, F_MOUTH[o.mouth ?? 'flat'], MOUTH_KEY);
  if (o.near) sleeve(o.near, 9.8);
  if (o.far && o.farFront) sleeve(o.far, 9.4);
  o.after?.(c);
  return c;
}

/** sağ kenarda kehribar kenar ışığı (persona rengi; Pınar'ın pembesiyle aynı dil) */
const rim = (c: MahmutFrame): MahmutFrame => ({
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
        [0xff, 0xb4, 0x4a].forEach((v, q) => (d[i + q] = dark ? v : (s[i + q] * 2 + v) / 3));
      }
    return d;
  },
});

/** Kadraj: çizim tuvalinden giriş karesi (Pınar'ınkiyle aynı köşe ve boy). */
const CROP: Pt = [13, 6];
const frame = (o: FigPose): MahmutFrame => {
  const c = rim(mahmutBig(o));
  return {
    w: MAHMUT_FIGURE_W,
    h: MAHMUT_FIGURE_H,
    pixels: () => {
      const s = c.pixels(),
        d = new Uint8ClampedArray(MAHMUT_FIGURE_W * MAHMUT_FIGURE_H * 4);
      for (let y = 0; y < MAHMUT_FIGURE_H; y++) {
        const i = ((y + CROP[1]) * c.w + CROP[0]) * 4;
        d.set(s.subarray(i, i + MAHMUT_FIGURE_W * 4), y * MAHMUT_FIGURE_W * 4);
      }
      return d;
    },
  };
};

/** bilekteki kehribar tespih */
const beads = (c: Cel, pts: Pt[]) =>
  pts.forEach(([x, y], i) =>
    c.ball(
      tones('#7a430c', '#a85f12', BEAD, '#f09a2c', BEAD_HI, '#fff0c0'),
      x + OX,
      y,
      i === pts.length - 1 ? 1.3 : 1.9,
      i === pts.length - 1 ? 2.4 : 1.9,
    ),
  );
/** faksın altına serilen gazete */
const desk = (c: Cel) =>
  c.poly(
    F_NEWS,
    [
      [OX + 42, 93],
      [OX + 110, 93],
      [OX + 113, 108],
      [OX + 39, 108],
    ],
    (x, y) => (y < 95 ? 5 : Math.floor(y) % 3 === 0 && x % 23 < 17 ? 2 : 4),
  );
/** koltuk altında katlı gazete: ucu göğsün önünde, kat yeri yuvarlak */
const tucked = (c: Cel) => {
  const T = turn([OX + 22, 88], -0.2),
    B = back([OX + 22, 88], -0.2);
  c.poly(
    F_NEWS,
    [T(0, -7), T(27, -7), T(29.4, -4), T(29.4, 5), T(27, 8), T(0, 8)],
    (x, y) => {
      const [u, v] = B(x, y);
      return v < -5 || u > 28 ? 5 : v > 6 ? 3 : Math.floor(v + 9) % 4 === 0 && u < 26 ? 2 : 4;
    },
    { cast: [1, 2] },
  );
  c.line(AMBER, [T(12, -4), T(25, -4)]).line(AMBER, [T(12, -3), T(25, -3)]);
};

/**
 * Kareler: 0 bekleyiş (gazete elde, el belde), 1 dinler (açık gazetenin üstünden bakar), 2 katlar (perdeler iner),
 * 3 parmak havada, 4 basar (gözü karşıda, kâğıt fışkırır), 5 lafını söyler (kopan faks elinde).
 */
export const MAHMUT_FIGURE_SEQ = { idle: 0, listen: 1, sign: [2, 3, 4], say: 5 } as const;
const FIG_POSES: FigPose[] = [
  {
    eyes: 'half',
    mouth: 'smirk',
    far: { s: [80, 79], el: [97, 101], ha: [90, 86] },
    near: { s: [24, 80], el: [15, 103], ha: [37, 86] },
    after: (c) => {
      beads(c, [
        [33, 88],
        [31.6, 91.4],
        [32, 95],
        [34.4, 97.6],
        [42, 97.4],
        [44, 94],
        [43.6, 90.4],
      ]);
      grip(c, [OX + 34, 86], -0.35, 1, 10);
      page(c, [OX + 79, 51], 26, 38, 0.12, 4, [-1, 2]);
      grip(c, [OX + 78, 82], 0.12, 1, 11);
    },
  },
  {
    head: [0, 1],
    eyes: 'side',
    mouth: 'none',
    brows: [
      [0, 0],
      [-3, -3],
    ],
    after: (c) => {
      // açık gazete: ortada kat yeri, üst kenar burnun hizasında
      page(c, [OX + 7, 54], 46, 50, -0.05, 4, undefined, true);
      page(c, [OX + 53, 52], 46, 50, 0.05, 3);
      grip(c, [OX + 9, 80], -0.05, 1, 10);
      grip(c, [OX + 98, 82], 0.05, -1, 10);
    },
  },
  {
    head: [-1, -1],
    lean: -1,
    eyes: 'shut',
    mouth: 'purse',
    brows: [
      [-2, -2],
      [-3, -3],
    ],
    near: { s: [24, 80], el: [16, 104], ha: [36, 90] },
    far: { s: [80, 79], el: [94, 104], ha: [76, 90] },
    farFront: true,
    after: (c) => {
      // ikiye katlanan gazete: arka kapak kapanıyor
      c.poly(
        F_NEWS,
        [
          [OX + 57, 74],
          [OX + 74, 68],
          [OX + 75, 100],
          [OX + 57, 104],
        ],
        (x, y) => (Math.floor(y + (x - 57) * 0.35) % 3 === 0 && x > OX + 60 && x < OX + 72 ? 2 : 3),
      );
      page(c, [OX + 35, 73], 23, 34, 0.02, 4);
      grip(c, [OX + 35, 91], 0, 1, 9);
      grip(c, [OX + 76, 90], 0, -1, 9);
    },
  },
  {
    head: [1, 0],
    lean: 1,
    eyes: 'dead',
    mouth: 'flat',
    brows: [
      [1, 1],
      [-1, -1],
    ],
    far: { s: [80, 79], el: [96, 92], ha: [102, 100] },
    near: { s: [24, 80], el: [7, 92], ha: [17, 60] },
    after: (c) => {
      desk(c);
      bigFax(c, [OX + 79, 82], 0);
      point(c, [OX + 18, 55], -1.35);
    },
  },
  {
    head: [1, 1],
    y: 1,
    eyes: 'dead',
    mouth: 'smirk',
    brows: [
      [1, 1],
      [-2, -1],
    ],
    puff: 2,
    far: { s: [80, 79], el: [96, 92], ha: [102, 100] },
    near: { s: [24, 80], el: [20, 105], ha: [45, 75] },
    after: (c) => {
      desk(c);
      ribbon(
        c,
        [
          [OX + 81, 72],
          [OX + 81, 54],
          [OX + 84, 34],
          [OX + 93, 19.6],
          [OX + 104, 22],
          [OX + 105, 41],
          [OX + 100, 55],
        ],
        [9, 10],
        5,
      );
      bigFax(c, [OX + 79, 82], 2);
      point(c, [OX + 45, 72.4], 0.38);
    },
  },
  {
    head: [0, -1],
    eyes: 'talk',
    mouth: 'talk',
    brows: [
      [-1, 0],
      [-4, -3],
    ],
    far: { s: [80, 79], el: [98, 100], ha: [89, 74] },
    farFront: true,
    near: { s: [24, 80], el: [14, 101], ha: [22, 116] },
    mid: tucked,
    after: (c) => {
      // delil: kopan faks kâğıdı, ucu kıvrık
      ribbon(
        c,
        [
          [OX + 87, 80],
          [OX + 88, 62],
          [OX + 90, 44],
          [OX + 94, 28],
        ],
        [9.4, 9.4],
        5,
      );
      grip(c, [OX + 80, 72], 0.1, 1, 11);
    },
  },
];
export const MAHMUT_FIGURE_FRAMES: Record<string, () => MahmutFrame> = Object.fromEntries(
  FIG_POSES.map((o, i) => [`mahmutf_${i}`, () => frame(o)]),
);
/** Yüz merkezi (kare pikseli): giriş sahneleri figürü buradan oturtur. */
export const MAHMUT_FIGURE_FACE: Pt[] = FIG_POSES.map((o) => [
  52 + OX + (o.lean ?? 0) + (o.head?.[0] ?? 0) - CROP[0],
  42 + (o.y ?? 0) + (o.head?.[1] ?? 0) - CROP[1],
]);
