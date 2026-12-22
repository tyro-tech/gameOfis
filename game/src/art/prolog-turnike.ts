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
  PH,
  PW,
  Stage,
  cel,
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
const toward = (x: number, y: number, Y: number): number => x + ((VX - x) * (y - Y)) / (y - VY);
function tower(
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
  },
) {
  const r = seeded(o.seed),
    A = hx(o.a),
    B = hx(o.b),
    F = hx(o.frame);
  if (o.side) {
    const X = o.side > 0 ? x1 : x0,
      Z = X + o.side;
    s.poly(hx(o.sideC!), [
      [X, base],
      [Z, base - 4],
      [toward(Z, base - 4, top), top],
      [toward(X, base, top), top],
    ]);
  }
  s.poly(A, [
    [x0, base],
    [x1, base],
    [toward(x1, base, top), top],
    [toward(x0, base, top), top],
  ]);
  // katlar: gökyüzü yansıması yukarı doğru açılır
  let y = base,
    n = 0;
  while (y > top) {
    const h = Math.max(2.2, 11 * ((y - VY) / (base - VY)) ** 2),
      y2 = Math.max(top, y - h);
    for (let i = 0; i < cols; i++) {
      const u = (k: number, Y: number) => toward(x0 + ((x1 - x0) * k) / cols, base, Y),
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
    s.line(F, [toward(x0, base, y2), y2], [toward(x1, base, y2), y2]);
    y = y2;
    n++;
  }
  for (let i = 0; i <= cols; i++) {
    const X = x0 + ((x1 - x0) * i) / cols;
    s.line(F, [X, base], [toward(X, base, top), top]);
  }
}
const plaza = (ev: boolean) => {
  const s = new Stage();
  s.bands(
    ev
      ? [
          [0, '#1a1238'],
          [60, '#4a2658'],
          [104, '#b04a5a'],
          [162, '#e07a4a'],
        ]
      : [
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
  ])
    s.rect(cl, x, y, w, 2).rect(cl, x + 6, y - 2, w - 18, 2);
  const c = ev
    ? { a: '#3a2a56', b: '#8a4668', frame: '#231a3c', lit: '#ffd27a', litK: 0.4 }
    : { a: '#5a88b4', b: '#bfe0f4', frame: '#33567e', lit: '#fff2c8', litK: 0.1 };
  tower(s, 222, 300, 140, 26, 6, {
    ...c,
    a: ev ? '#2e2248' : '#6f94b4',
    seed: 9,
    side: -14,
    sideC: ev ? '#1e1634' : '#46688c',
  });
  // asıl bina: soldan yükselir, tepesi kadrajın dışında
  tower(s, -14, 122, 150, -4, 8, { ...c, seed: 4, side: 20, sideC: ev ? '#1c1430' : '#2f5078' });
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
    [-4, 78],
    [118, 88],
    [118, 98],
    [-4, 92],
  ]);
  s.poly(hx(ev ? '#3a2c56' : '#5d86ae'), [
    [-4, 78],
    [118, 88],
    [118, 90],
    [-4, 80],
  ]);
  s.rect(INK, 6, 70, 84, 18).rect(hx(ev ? '#ffe6b0' : '#f4efe0'), 7, 71, 82, 16);
  const g = {
    fillStyle: '',
    fillRect: (x: number, y: number, w: number, h: number) => void s.rect(hx('#1b2440'), x, y, w, h),
  } as unknown as CanvasRenderingContext2D;
  ptext(g, 'PLAZA A.Ş.', 13, 74, '#1b2440', 2);
  // giriş camı ve zemin
  s.rect(hx(ev ? '#ffcf8a' : '#d8ecf6'), 0, 114, 118, 20).rect(
    hx(ev ? '#2a2040' : '#3a5474'),
    0,
    113,
    118,
    2,
  );
  for (let x = 6; x < 118; x += 22) s.rect(hx(ev ? '#2a2040' : '#3a5474'), x, 114, 2, 22);
  s.bands(
    ev
      ? [
          [134, '#4a3452'],
          [162, '#2a2038'],
        ]
      : [
          [134, '#b9c2cc'],
          [162, '#8a97a8'],
        ],
    6,
  );
  return { w: PW, h: PH, px: s.px } as Bitmap;
};

/** Görevlinin kulübesi: camlı bölme, masa lambası; içinde görevli (telefonuna bakıyor). */
const booth = lazy(() =>
  cel(PW, PH, (c) => {
    c.poly(
      DARK,
      [
        [222, 34],
        [300, 24],
        [300, 36],
        [222, 43],
      ],
      (_, y) => (y < 35 ? 4 : 3),
    );
    c.rect(STEEL, 224, 41, 5, 100, (x) => (x < 226 ? 5 : 3));
  }),
);
const deskFront = lazy(() =>
  cel(PW, PH, (c) => {
    c.poly(
      DARK,
      [
        [218, 126],
        [300, 122],
        [300, 132],
        [218, 136],
      ],
      (_, y) => (y < 129 ? 5 : 3),
    );
    c.poly(
      DARK,
      [
        [222, 135],
        [300, 131],
        [300, 170],
        [222, 170],
      ],
      (x) => (x < 226 ? 3 : 2),
    );
  }),
);

/** Okuyucu kabini, çok yakın (sol ön): eğik üst yüz, halka ışık, işaret (kırmızı çarpı / yeşil tik) */
const cabinet = lazy(() =>
  celInk(PW, PH, (c) => {
    // sağdaki eş kabin (daha uzak)
    c.poly(
      STEEL,
      [
        [196, 142],
        [212, 138],
        [220, 144],
        [220, 172],
        [196, 172],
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
        [92, 174],
        [4, 174],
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
function cardHand(skin: Tones, sleeve: Tones, nail?: string): Bitmap {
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
      [66, 42, 9],
      [58, 38, 9.4],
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
    c.ball(skin, 54, 35, 11.6, 10.4, { edge: 'shade' });
    // üst parmaklar ve başparmak kartı kıstırır
    for (const [y, L] of [
      [27, 33],
      [34, 31],
      [41, 34],
    ])
      c.limb(skin, [
        [56, y + 2, 4.6],
        [46, y, 4.2],
        [L + 4, y + 1, 3.5],
      ]);
    if (nail)
      for (const [x, y] of [
        [35, 26],
        [33, 33],
        [36, 40],
        [38, 17],
      ])
        c.box(nail, x - 1, y, 3, 4);
    c.limb(skin, [
      [56, 26, 5],
      [47, 19, 4.4],
      [40, 19, 3.6],
    ]);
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
          crop(b, 0, 0, b.w, PH - HY, (x) => id === 'pinar' || x >= fx - 52),
          glow(led, ev, 50 - HX, 128 - HY),
        );
      }),
    hand = (led: Led, ev: boolean) =>
      get(`c${led}${ev}`, () =>
        inked(
          relight(cardHand(who.skin(), who.sleeve(), who.nail), {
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
    deskB = (ev: boolean) =>
      get(`d${ev}`, () => relight(deskFront(), { amb: ev ? [0.8, 0.7, 0.9] : [1, 1, 1] }));

  return {
    warm: [
      ...who.warm,
      (o) => bg(!!o.ev),
      (o) => hero('idle', !!o.ev),
      (o) => cab('idle', !!o.ev),
      (o) => hand('idle', !!o.ev),
      (o) => boothB(!!o.ev) && deskB(!!o.ev),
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
            [x0 + w, 162],
            [x0, 162],
          ],
          k,
        );
        s.rect(INK, x0, 130, w, 1)
          .rect(G, x0, 131, w, 2, 0.95)
          .rect(G, d ? x0 : x0 + w - 2, 131, 2, 32, 0.8);
        if (w > 20)
          s.poly(
            0xffffff,
            [
              [x0 + 18, 132],
              [x0 + 30, 132],
              [x0 + 14, 162],
              [x0 + 2, 162],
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
      if (Y < PH) s.blit(hand(led, ev), X, Y + br);
      s.vignette(hx(ev ? '#0c0818' : '#1c3050'), ev ? 0.4 : 0.2);
    },
  };
}
