/**
 * Plaza girişi, turnike (prolog, 08:52). Alçak açı: kamera okuyucunun hizasında, cam kule arkada göğe daralır, oynanan
 * kişi üstten okuyucuya bakar. Sabah kart önce kırmızı yakar; kapı görevlisi başını kaldırmadan düğmesine basar, yeşil
 * ışık yüze vurur, cam kanatlar açılır. Akşam (`ev`) ilk okutmada yeşil: sistem dışarı bırakırken güvenilir.
 */
import type { PersonaId } from '../data';
import { tones, type Pt, type Tones } from './cel';
import { fine } from './cel-fine';
import { ptext, seeded } from './cutscenes.js';
import type { SceneOpts } from './cutscenes';
import { castOf } from './prolog-cast';
import { guard } from './prolog-crowd';
import {
  INK,
  BOT,
  PH,
  SIDE,
  TOP,
  PW,
  Stage,
  full,
  fullInk,
  celInk,
  clamp,
  crop,
  hx,
  inked,
  lazy,
  mix,
  relight,
  span,
  type Bitmap,
  type Light,
  type PrologScene,
} from './prolog-kit';

/** okutma anları (sn): sabah kırmızı, görevlinin düğmesi, yeşil; akşam ilk seferde yeşil */
export const TURN_T = { tap: 0.7, press: 2.5, ok: 2.75, evOk: 0.85 } as const;

const STEEL = tones('#2a3040', '#5b6579', '#7f8aa0', '#aab4c8', '#d3dae6', '#ffffff'),
  DARK = tones('#0b0d16', '#161926', '#222738', '#30374c', '#475069', '#6e7994');

/** Kule: kaçış noktası (150, -120); katlar yukarı doğru sıkışır, cam gökyüzünü basamak basamak yansıtır. */
const VX = 172,
  VY = -150;
/** (x, y) noktasını kaçış noktasına çeken doğrunun `Y` satırındaki yeri */
const toward = (x: number, y: number, Y: number, vp: Pt = [VX, VY]): number =>
  x + ((vp[0] - x) * (y - Y)) / (y - vp[1]);
export function tower(
  s: Stage,
  x0: number,
  x1: number,
  base: number,
  top: number,
  cols: number,
  o: {
    a: string;
    b: string;
    frame: string;
    lit: string;
    litK: number;
    seed: number;
    side?: number;
    sideC?: string;
    vp?: Pt;
  },
) {
  const at = (x: number, y: number, Y: number) => toward(x, y, Y, o.vp),
    vy = o.vp?.[1] ?? VY,
    r = seeded(o.seed),
    A = hx(o.a),
    B = hx(o.b),
    F = hx(o.frame);
  if (o.side) {
    const X = o.side > 0 ? x1 : x0,
      Z = X + o.side;
    s.poly(hx(o.sideC!), [
      [X, base],
      [Z, base - 4],
      [at(Z, base - 4, top), top],
      [at(X, base, top), top],
    ]);
  }
  s.poly(A, [
    [x0, base],
    [x1, base],
    [at(x1, base, top), top],
    [at(x0, base, top), top],
  ]);
  // katlar: gökyüzü yansıması yukarı doğru açılır
  let y = base,
    n = 0;
  while (y > top) {
    const h = Math.max(2.2, 11 * ((y - vy) / (base - vy)) ** 2),
      y2 = Math.max(top, y - h);
    for (let i = 0; i < cols; i++) {
      const u = (k: number, Y: number) => at(x0 + ((x1 - x0) * k) / cols, base, Y),
        q = (base - y) / (base - top),
        tone = clamp(Math.floor((q + (((i * 7 + n * 3) % 5) - 2) * 0.05) * 6) / 6),
        on = r() < o.litK;
      s.poly(on ? hx(o.lit) : mix(A, B, tone), [
        [u(i + 0.1, y), y - 0.6],
        [u(i + 0.92, y), y - 0.6],
        [u(i + 0.92, y2), y2 + 0.8],
        [u(i + 0.1, y2), y2 + 0.8],
      ]);
    }
    s.line(F, [at(x0, base, y2), y2], [at(x1, base, y2), y2]);
    y = y2;
    n++;
  }
  for (let i = 0; i <= cols; i++) {
    const X = x0 + ((x1 - x0) * i) / cols;
    s.line(F, [X, base], [at(X, base, top), top]);
  }
}
const plaza = (ev: boolean) => {
  const s = new Stage();
  s.bands(
    ev
      ? [
          [-TOP, '#0e0a24'],
          [0, '#1a1238'],
          [60, '#4a2658'],
          [104, '#b04a5a'],
          [162, '#e07a4a'],
        ]
      : [
          [-TOP, '#2a5ca0'],
          [0, '#4a86c8'],
          [56, '#8fc0e2'],
          [100, '#ffe0b0'],
          [162, '#ffc988'],
        ],
    8,
  );
  // bulut şeritleri
  const cl = hx(ev ? '#6a3560' : '#c4e0f2');
  for (const [x, y, w] of [
    [4, 22, 46],
    [20, 26, 60],
    [214, 12, 60],
    [232, 16, 48],
    [196, 48, 40],
    [0, 60, 34],
    [206, -34, 70],
    [226, -29, 90],
    [-18, -52, 40],
    [168, -58, 44],
  ])
    s.rect(cl, x, y, w, 2).rect(cl, x + 6, y - 2, w - 18, 2);
  const c = ev
    ? { a: '#3a2a56', b: '#8a4668', frame: '#231a3c', lit: '#ffd27a', litK: 0.4 }
    : { a: '#5a88b4', b: '#bfe0f4', frame: '#33567e', lit: '#fff2c8', litK: 0.1 };
  tower(s, 222, 322, 140, 26, 8, {
    ...c,
    a: ev ? '#2e2248' : '#6f94b4',
    seed: 9,
    side: -14,
    sideC: ev ? '#1e1634' : '#46688c',
  });
  // asıl bina: soldan yükselir, tepesi kadrajın dışında
  tower(s, -34, 122, 150, -46, 9, { ...c, seed: 4, side: 20, sideC: ev ? '#1c1430' : '#2f5078' });
  // tepe: teknik kat, korkuluk, anten; en üst köşe camı: Kartal Yuvası'nın ışığı
  {
    const L = toward(-34, 150, -46),
      R = toward(122, 150, -46),
      d = hx(ev ? '#1c1430' : '#2a4668'),
      l = hx(ev ? '#4a3a6a' : '#8fb4d2');
    s.rect(d, L - 1, -50, R - L + 14, 4).rect(l, L - 1, -50, R - L + 2, 1);
    s.rect(d, L + 14, -58, 34, 8).rect(l, L + 14, -58, 34, 1);
    s.rect(d, R - 14, -68, 2, 18)
      .rect(d, R - 18, -62, 10, 1)
      .rect(hx('#ff5a5a'), R - 15, -70, 4, 3);
  }
  if (!ev) {
    // güneş camda patlar: tek sıcak leke
    s.glow(hx('#fff3c8'), 96, 34, 26, 20, 0.75, 4);
    for (const [a, b] of [
      [
        [96, 14],
        [96, 54],
      ],
      [
        [74, 34],
        [118, 34],
      ],
    ] as [Pt, Pt][])
      s.line(hx('#fffbe8'), a, b, 0.8);
  }
  // saçak + tabela
  s.poly(hx(ev ? '#1a1530' : '#28405e'), [
    [-20, 77],
    [118, 88],
    [118, 98],
    [-20, 91],
  ]);
  s.poly(hx(ev ? '#3a2c56' : '#5d86ae'), [
    [-20, 77],
    [118, 88],
    [118, 90],
    [-20, 79],
  ]);
  s.rect(INK, 6, 70, 84, 18).rect(hx(ev ? '#ffe6b0' : '#f4efe0'), 7, 71, 82, 16);
  const g = {
    fillStyle: '',
    fillRect: (x: number, y: number, w: number, h: number) => void s.rect(hx('#1b2440'), x, y, w, h),
  } as unknown as CanvasRenderingContext2D;
  ptext(g, 'PLAZA A.Ş.', 13, 74, '#1b2440', 2);
  // giriş camı ve zemin
  s.rect(hx(ev ? '#ffcf8a' : '#d8ecf6'), -SIDE, 114, 118 + SIDE, 20).rect(
    hx(ev ? '#2a2040' : '#3a5474'),
    -SIDE,
    113,
    118 + SIDE,
    2,
  );
  for (let x = -16; x < 118; x += 22) s.rect(hx(ev ? '#2a2040' : '#3a5474'), x, 114, 2, 22);
  s.bands(
    ev
      ? [
          [134, '#4a3452'],
          [162, '#2a2038'],
          [PH + BOT, '#1c1428'],
        ]
      : [
          [134, '#b9c2cc'],
          [162, '#8a97a8'],
          [PH + BOT, '#6d7a8c'],
        ],
    6,
  );
  return s.bmp();
};

/** Görevlinin kulübesi: camlı bölme, masa lambası; içinde görevli (telefonuna bakıyor). */
const booth = lazy(() =>
  full((c) => {
    c.poly(
      DARK,
      [
        [222, 34],
        [312, 23],
        [312, 34],
        [222, 43],
      ],
      (_, y) => (y < 35 ? 4 : 3),
    );
    c.rect(STEEL, 224, 41, 5, 120, (x) => (x < 226 ? 5 : 3));
  }),
);
const deskFront = lazy(() =>
  full((c) => {
    c.poly(
      DARK,
      [
        [218, 126],
        [312, 121],
        [312, 131],
        [218, 136],
      ],
      (_, y) => (y < 129 ? 5 : 3),
    );
    c.poly(
      DARK,
      [
        [222, 135],
        [312, 130],
        [312, 250],
        [222, 250],
      ],
      (x) => (x < 226 ? 3 : 2),
    );
    for (const x of [246, 276, 304])
      c.line('#10131e', [
        [x, 136],
        [x, 176],
      ]);
  }),
);

/** Okuyucu kabini, çok yakın (sol ön): eğik üst yüz, halka ışık, işaret (kırmızı çarpı / yeşil tik) */
const cabinet = lazy(() =>
  fullInk((c) => {
    // sağdaki eş kabin (daha uzak)
    c.poly(
      STEEL,
      [
        [196, 142],
        [212, 138],
        [220, 144],
        [220, 190],
        [196, 190],
      ],
      (x) => (x < 200 ? 5 : x > 211 ? 2 : 3),
    );
    // öndeki
    c.poly(
      STEEL,
      [
        [4, 128],
        [22, 116],
        [84, 116],
        [92, 126],
        [92, 200],
        [4, 200],
      ],
      (x, y) => (x > 82 ? 2 : y < 130 ? 5 : x < 10 ? 4 : 3),
      {},
      false,
    );
    c.poly(
      DARK,
      [
        [14, 128],
        [27, 118],
        [79, 118],
        [84, 128],
        [82, 154],
        [16, 154],
      ],
      (x, y) => (y < 121 ? 4 : x < 20 ? 3 : 2),
    );
    c.line('#5b6579', [
      [8, 160],
      [88, 160],
    ]);
    for (const x of [22, 30, 38]) c.box('#0b0d16', x, 164, 5, 1);
  }),
);
/**
 * Güvenlik bandı (uzun kadrajın altı): önde, boydan boya. Kauçuk bandın dişleri `t` ile akar, üstünde bir tepsi:
 * anahtar, bozukluk, gözlük kabı. Yatay ekranda görünmez.
 */
const BELT = 186;
const belt = lazy(() =>
  fullInk((c) => {
    c.poly(
      DARK,
      [
        [-24, BELT],
        [312, BELT],
        [312, BELT + 24],
        [-24, BELT + 24],
      ],
      (_, y) => (y < BELT + 3 ? 4 : 2),
    );
    c.poly(
      STEEL,
      [
        [-24, BELT + 24],
        [312, BELT + 24],
        [312, BELT + 34],
        [-24, BELT + 34],
      ],
      (_, y) => (y < BELT + 27 ? 5 : y < BELT + 31 ? 4 : 3),
    );
    c.poly(
      STEEL,
      [
        [-24, BELT + 35],
        [312, BELT + 35],
        [312, 252],
        [-24, 252],
      ],
      (_, y) => (y < BELT + 37 ? 1 : 2),
    );
    for (const x of [30, 122, 214, 300]) c.box('#2a3040', x, BELT + 36, 2, 40);
    for (const x of [34, 118, 126, 210, 218]) c.box('#d3dae6', x, BELT + 40, 2, 2);
  }),
);
const tray = lazy(() =>
  celInk(92, 40, (c) => {
    const G = tones('#2f3a52', '#4d5c7c', '#6b7da2', '#8b9ec4', '#b2c2e2', '#e8f0ff');
    c.poly(
      G,
      [
        [8, 8],
        [84, 8],
        [90, 22],
        [2, 22],
      ],
      (_, y) => (y < 12 ? 2 : 1),
    );
    // gözlük kabı, anahtarlık, bozukluklar
    c.ball(DARK, 30, 14, 14, 5);
    c.limb(tones('#7a5a12', '#b8861c', '#e0ac34', '#ffd45c', '#ffe9a0', '#ffffff'), [
      [54, 12, 1.4],
      [58, 9, 1.4],
      [62, 12, 1.4],
      [58, 15, 1.4],
      [54, 12, 1.4],
    ]);
    c.limb(STEEL, [
      [62, 14, 1.2],
      [72, 17, 1.2],
    ]);
    for (const [x, y] of [
      [50, 18],
      [76, 13],
    ])
      c.ball(tones('#7a5a12', '#b8861c', '#e0ac34', '#ffd45c', '#ffe9a0', '#ffffff'), x, y, 2.6, 1.8);
    c.poly(
      G,
      [
        [1, 21],
        [91, 21],
        [86, 36],
        [6, 36],
      ],
      (x, y) => (y < 24 ? 5 : x < 12 ? 4 : x > 80 ? 2 : 3),
    );
    c.rect(DARK, 36, 26, 20, 4, () => 1);
  }),
);

type Led = 'idle' | 'red' | 'green';
const LED: Record<Led, [string, string, string]> = {
  idle: ['#3a5f9a', '#6fa0e8', '#22365c'],
  red: ['#d62f48', '#ff6a7c', '#5a1524'],
  green: ['#22b573', '#7dffc0', '#0f4a34'],
};
function ring(s: Stage, led: Led, t: number) {
  const [a, b, d] = LED[led],
    X = 49,
    Y = 136;
  for (let y = -16; y <= 16; y++)
    for (let x = -24; x <= 24; x++) {
      const q = Math.hypot(x / 24, y / 16);
      if (q > 1) continue;
      s.rect(hx(q > 0.86 ? a : q > 0.72 ? b : d), X + x, Y + y, 1, 1);
    }
  const c = hx(b);
  if (led === 'red')
    for (let i = -5; i <= 5; i++)
      s.rect(c, X + i * 1.4 - 1, Y + i, 3, 1).rect(c, X - i * 1.4 - 1, Y + i, 3, 1);
  else if (led === 'green') {
    for (let i = 0; i <= 4; i++) s.rect(c, X - 9 + i, Y + i - 1, 3, 2);
    for (let i = 0; i <= 9; i++) s.rect(c, X - 5 + i * 1.4, Y + 4 - i, 3, 2);
  } else {
    // bekleme: üç dalga, sırayla yanar
    const k = Math.floor(t * 3) % 4;
    for (let i = 0; i < 3; i++)
      for (let v = -3 - i * 2; v <= 3 + i * 2; v++)
        s.rect(i < k ? c : hx(a), X - 6 + i * 6 + Math.round(3 - (v * v) / (6 + i * 5)), Y + v, 2, 1);
  }
}

/** Kartı uzatan kol: manşet + el + yaka kartı; (x, y) kartın ortası */
function cardHand(skin: Tones, sleeve: Tones, nail?: string, slim = false): Bitmap {
  return celInk(140, 110, (c) => {
    // kol omuzdan, sağ alttan gelir
    const id = c.limb(
      sleeve,
      [
        [124, 116, 24],
        [100, 80, 18],
        [72, 48, 13],
      ],
      { cast: [2, 2] },
    );
    for (const q of [
      [
        [84, 40],
        [78, 60],
      ],
      [
        [108, 66],
        [96, 90],
      ],
      [
        [114, 74],
        [100, 96],
      ],
    ] as Pt[][])
      c.crease(id, -1, q).crease(
        id,
        -1,
        q.map(([x, y]): Pt => [x + 1, y]),
      );
    c.crease(id, 1, [
      [80, 42],
      [104, 68],
    ]);
    c.limb(skin, [
      [66, 42, slim ? 6.8 : 9],
      [58, 38, slim ? 7.2 : 9.4],
    ]);
    // kart: öne eğik, fotoğraf + mavi şerit
    const k = c.poly(
      tones('#5c6478', '#b8c0d0', '#d8deea', '#f4f7fb', '#ffffff', '#ffffff'),
      [
        [6, 22],
        [42, 12],
        [50, 34],
        [14, 45],
      ],
      () => 3,
      { cast: [1, 2] },
    );
    c.poly(
      tones('#1f4ab8', '#2f6bff', '#2f6bff', '#2f6bff', '#5b8cff', '#ffffff'),
      [
        [6, 22],
        [42, 12],
        [44, 17],
        [8, 27],
      ],
      () => 3,
      { edge: 'none' },
    );
    c.poly(
      tones('#5c6270', '#8a93b0', '#9aa4c0', '#9aa4c0', '#b8c2d8', '#ffffff'),
      [
        [13, 29],
        [22, 26.6],
        [25, 36],
        [16, 38.6],
      ],
      () => 3,
      { edge: 'none' },
    );
    c.line(
      '#8a93b0',
      [
        [28, 26],
        [38, 23],
      ],
      k,
    ).line(
      '#8a93b0',
      [
        [29, 30],
        [40, 27],
      ],
      k,
    );
    c.ball(skin, 54, 34, slim ? 9 : 11.6, slim ? 8 : 10.4, { edge: 'shade' });
    // üst parmaklar ve başparmak kartı kıstırır; ince elde uca doğru incelir
    const F: [number, number][] = slim
      ? [
          [27.4, 32],
          [32, 29.5],
          [36.6, 31],
          [40.8, 35],
        ]
      : [
          [27, 33],
          [34, 31],
          [41, 34],
        ];
    for (const [y, L] of F)
      c.limb(skin, [
        [56, y + (slim ? 0.6 : 2), slim ? 2.7 : 4.6],
        [46, y, slim ? 2.4 : 4.2],
        [L + (slim ? 2 : 4), y + 1, slim ? 1.7 : 3.5],
      ]);
    c.limb(skin, [
      [56, 26, slim ? 3.4 : 5],
      [47, 19, slim ? 2.7 : 4.4],
      [40, 19, slim ? 2 : 3.6],
    ]);
    if (nail) {
      for (const [y, L] of F) c.box(nail, L - 1, y, 4, 2);
      c.box(nail, 37, 18, 3, 2);
    }
  });
}
export function turnikeScene(id: PersonaId): PrologScene {
  const cache = new Map<string, Bitmap>(),
    get = (k: string, f: () => Bitmap) => {
      let b = cache.get(k);
      if (!b) cache.set(k, (b = f()));
      return b;
    },
    who = castOf(id),
    [fx] = who.face,
    top = who.top,
    HX = 142 - fx,
    HY = 8 - top;
  // ışık okuyucudan (sol alt) gelir; figür pikseline göre kaynağın yeri
  const glow = (led: Led, ev: boolean, x: number, y: number, r = 132): Light => {
    const amb: [number, number, number] = ev ? [0.66, 0.55, 0.78] : [0.93, 0.92, 0.97];
    if (led === 'idle') return { amb, rim: { dx: 1, dy: -1, col: ev ? '#ffb27a' : '#fff2cc', k: 0.8, n: 2 } };
    const col: [number, number, number] = led === 'green' ? [0.74, 1.16, 0.9] : [1.18, 0.72, 0.72];
    return {
      amb: amb.map((v) => v * 0.92) as [number, number, number],
      key: { x, y, r, col, k: 0.85 },
      rim: { dx: -1, dy: 0, col: led === 'green' ? '#8dffc8' : '#ff8a94', k: 0.85, n: 2 },
      back: ev ? '#ffb27a' : '#fff2cc',
    };
  };
  const bg = (ev: boolean) => get(`bg${ev}`, () => plaza(ev)),
    hero = (led: Led, ev: boolean) =>
      get(`h${led}${ev}`, () => {
        const b = who.figure('card');
        return who.light(
          crop(b, 0, 0, b.w, b.h, (x) => id === 'pinar' || x >= fx - 52),
          glow(led, ev, 50 - HX, 128 - HY),
        );
      }),
    hand = (led: Led, ev: boolean) =>
      get(`c${led}${ev}`, () =>
        inked(
          relight(cardHand(who.skin(), who.sleeve(), who.nail, who.slim), {
            ...glow(led, ev, 20, 56, 70),
            rim: { dx: 1, dy: -1, col: ev ? '#ffb27a' : '#ffe9b0', k: 0.8, n: 2 },
          }),
        ),
      ),
    cab = (led: Led, ev: boolean) =>
      get(`k${led}${ev}`, () => inked(relight(cabinet(), { ...glow(led, ev, 49, 130, 80), rim: undefined }))),
    man = (p: 0 | 1 | 2, ev: boolean) =>
      get(`g${p}${ev}`, () =>
        relight(
          fine(() => guard(p), { k: 1, ink: 1 }),
          { amb: ev ? [0.7, 0.6, 0.78] : [0.78, 0.82, 0.92] },
        ),
      ),
    boothB = (ev: boolean) =>
      get(`b${ev}`, () => relight(booth(), { amb: ev ? [0.7, 0.62, 0.84] : [0.92, 0.95, 1] })),
    beltB = (ev: boolean) =>
      get(`belt${ev}`, () => inked(relight(belt(), { amb: ev ? [0.72, 0.62, 0.84] : [0.94, 0.95, 1] }))),
    trayB = (ev: boolean) =>
      get(`tray${ev}`, () => inked(relight(tray(), { amb: ev ? [0.8, 0.7, 0.9] : [1, 1, 1] }))),
    deskB = (ev: boolean) =>
      get(`d${ev}`, () => relight(deskFront(), { amb: ev ? [0.8, 0.7, 0.9] : [1, 1, 1] }));

  return {
    first: () => who.warm.length + 7,
    warm: [
      ...who.warm,
      (o) => bg(!!o.ev),
      (o) => hero('idle', !!o.ev),
      (o) => cab('idle', !!o.ev),
      (o) => hand('idle', !!o.ev),
      (o) => boothB(!!o.ev) && deskB(!!o.ev),
      (o) => beltB(!!o.ev) && trayB(!!o.ev),
      (o) => man(0, !!o.ev) && man(1, !!o.ev),
      (o: SceneOpts) => !o.ev && hero('red', false),
      (o: SceneOpts) => !o.ev && cab('red', false) && hand('red', false),
      (o) => hero('green', !!o.ev),
      (o) => cab('green', !!o.ev) && hand('green', !!o.ev),
      (o) => man(2, !!o.ev),
    ],
    draw(s, t, o) {
      const ev = !!o.ev,
        ok = ev ? TURN_T.evOk : TURN_T.ok,
        green = t >= ok,
        // kırmızı: iki kısa yanış, sonra ikinci deneme
        since = t - TURN_T.tap,
        red =
          !ev &&
          !green &&
          since >= 0 &&
          (o.calm
            ? since < 1.6
            : since < 0.26 || (since > 0.4 && since < 0.9) || (since > 1.2 && since < 1.62)),
        led: Led = green ? 'green' : red ? 'red' : 'idle',
        open = span(t, ok + 0.15, ok + 0.6),
        br = Math.round(Math.sin(t * 2) * 0.7);
      s.copy(bg(ev).px);
      // kulübe + görevli: başını kaldırmaz, eli düğmeye gider
      const press = !ev && t > TURN_T.press - 0.25 && t < TURN_T.press + 0.5;
      s.blit(
        man(press ? (t > TURN_T.press ? 2 : 1) : 0, ev),
        190,
        20 + (Math.floor(t * 1.2) % 3 === 0 ? 1 : 0),
      );
      s.blit(deskB(ev), 0, 0).blit(boothB(ev), 0, 0);
      // düğme: basılınca gömülür, kapıyla aynı renkte yanar
      const dn = press && t > TURN_T.press ? 1 : 0;
      s.rect(INK, 262, 122 + dn, 14, 5 - dn).rect(
        hx(green ? '#5be0a3' : '#d62f48'),
        263,
        123 + dn,
        12,
        3 - dn,
      );
      s.poly(
        0xffffff,
        [
          [262, 38],
          [274, 37],
          [250, 124],
          [238, 125],
        ],
        ev ? 0.07 : 0.16,
      );
      // kahraman: yeşilde bir nefes doğrulur
      const lift = green ? Math.round(span(t, ok, ok + 0.3) * 2) : red ? 1 : 0;
      s.blit(hero(led, ev), HX, HY + br - (green ? lift : -lift));
      // cam kanatlar: kapalıyken önünde, açılınca iki yana çekilir
      const w = Math.round(52 * (1 - open) + 7 * open),
        G = hx(green ? '#8dffc8' : red ? '#ff9aa4' : ev ? '#c8b8e8' : '#dff2ff');
      for (const d of [0, 1]) {
        const x0 = d ? 196 - w : 92,
          k = 0.3;
        s.poly(
          G,
          [
            [x0, 132],
            [x0 + w, 132],
            [x0 + w, 200],
            [x0, 200],
          ],
          k,
        );
        s.rect(INK, x0, 130, w, 1)
          .rect(G, x0, 131, w, 2, 0.95)
          .rect(G, d ? x0 : x0 + w - 2, 131, 2, 70, 0.8);
        if (w > 20)
          s.poly(
            0xffffff,
            [
              [x0 + 18, 132],
              [x0 + 30, 132],
              [x0 + 4, 200],
              [x0 - 2 < 92 ? x0 : x0 - 2, 200],
            ],
            0.3,
          );
      }
      s.blit(cab(led, ev), 0, 0);
      ring(s, led, t);
      if (led !== 'idle') s.glow(hx(LED[led][1]), 49, 132, 84, 62, 0.26, 4);
      // kart: yaklaşır, dokunur, geri çekilir, yeniden dener; yeşilde iner
      const tap = (a: number) => span(t, a - 0.28, a) * (1 - span(t, a + 0.34, a + 0.62)),
        n = ev ? tap(TURN_T.evOk) : Math.max(tap(TURN_T.tap), tap(TURN_T.tap + 1.2)),
        X = 27 + (1 - n) * 13,
        Y = 84 + (1 - n) * 9 + (green ? span(t, ok + 0.4, ok + 1) * 70 : 0);
      if (Y < 190) s.blit(hand(led, ev), X, Y + br);
      s.blit(beltB(ev), 0, 0);
      // bandın dişleri akar; tepsi görevlinin önünde durur, yeşilde yürür
      const go = Math.round((green ? (t - ok) * 34 : 0) + Math.min(t, TURN_T.tap) * 10),
        seam = hx(ev ? '#3a3050' : '#4a5468');
      for (let x = -SIDE + (go % 12); x < PW + SIDE; x += 12) s.rect(seam, x, BELT + 4, 2, 18);
      s.blit(trayB(ev), 86 + go, BELT - 18);
      if (led !== 'idle') s.glow(hx(LED[led][1]), 49, BELT, 90, 26, 0.3, 3);
      s.vignette(hx(ev ? '#0c0818' : '#1c3050'), ev ? 0.4 : 0.2);
    },
  };
}
