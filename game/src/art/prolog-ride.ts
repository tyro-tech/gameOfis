/**
 * Prolog sahneleri: işe gidiş araçları (Cenk 2026-12-22; kayıt `prolog-scenes.ts`, metinler `data/commute.json`).
 * `bus` dışarıdan buğulu cama: kişi camda açtığı temiz daireden bakar. `dolmus` önden arkaya: para elden ele gider.
 * `servis` herkes uyur; tek okuma lambası, tek uyanık. `traffic` ön camın dışından: fren lambaları yüzü boyar, kaputta
 * bir güvercin trafiği geçer; Nuri aynı sırada scooter'la bekler.
 */
import type { PersonaId } from '../data';
import { tones, type Cel, type Pt, type Tones } from './cel';
import { fine } from './cel-fine';
import { ptext, seeded, type SceneOpts } from './cutscenes.js';
import { castOf, type Cast } from './prolog-cast';
import { COATS, commuter, type Commuter } from './prolog-crowd';
import {
  BOT,
  INK,
  PH,
  PW,
  SIDE,
  SW,
  Stage,
  TOP,
  celInk,
  clamp,
  ease,
  full,
  fullInk,
  hx,
  inked,
  lazy,
  mirror,
  mix,
  rainOn,
  relight,
  store,
  type Light,
  type PrologScene,
} from './prolog-kit';
import { loop, skyline } from './prolog-metro';

const DARK = tones('#0b0d16', '#161926', '#222738', '#30374c', '#475069', '#6e7994'),
  STEEL = tones('#2a3040', '#5b6579', '#7f8aa0', '#aab4c8', '#d3dae6', '#ffffff'),
  SKIN = tones('#6e4638', '#c78d6e', '#dfae8b', '#efc39e', '#fbdcbc', '#fff0dc');
type Mood = 'dawn' | 'sun' | 'rain' | 'ev';
const moodOf = (o: SceneOpts): Mood =>
  o.ev ? 'ev' : o.wx === 'rain' ? 'rain' : o.wx === 'sun' ? 'sun' : 'dawn';
const SKY: Record<Mood, readonly (readonly [number, string])[]> = {
  dawn: [
    [-TOP, '#1c2456'],
    [20, '#3a4488'],
    [80, '#b0688a'],
    [120, '#f0a27a'],
  ],
  sun: [
    [-TOP, '#4a86c8'],
    [20, '#8fc0e2'],
    [80, '#ffe0b0'],
    [120, '#ffc988'],
  ],
  rain: [
    [-TOP, '#20283c'],
    [20, '#3a465e'],
    [80, '#5a6a82'],
    [120, '#74859a'],
  ],
  ev: [
    [-TOP, '#0e0a24'],
    [20, '#2a1746'],
    [80, '#8a3a58'],
    [120, '#d0654a'],
  ],
};
/** aracın içindeki kişinin ışığı */
const IN: Record<Mood, Light> = {
  dawn: { amb: [0.86, 0.88, 1.02], rim: { dx: 1, dy: -1, col: '#ffb38a', k: 0.8, n: 2 }, back: '#ffb38a' },
  sun: { amb: [1.04, 1, 0.94], rim: { dx: 1, dy: -1, col: '#fff0c0', k: 0.9, n: 2 }, back: '#ffe08a' },
  rain: { amb: [0.76, 0.82, 0.98], rim: { dx: 1, dy: -1, col: '#b8cbee', k: 0.8, n: 2 }, back: '#8fb0ff' },
  ev: { amb: [0.82, 0.7, 0.9], rim: { dx: 1, dy: -1, col: '#ff9a5c', k: 0.85, n: 2 }, back: '#ff9a5c' },
};
const skyOf = (m: Mood) => {
  const s = new Stage();
  s.bands([...SKY[m], [PH + BOT, SKY[m][3][1]]], 8);
  return s.bmp();
};
/** Kayan şehir: uzak + yakın katman (metrobüsle aynı çizim) */
const cityOf = (ev: boolean) => [
  lazy(() => skyline(420, 7, false, ev)),
  lazy(() => skyline(354, 11, true, ev)),
];
const sign = (s: Stage, w: string, x: number, y: number, c: string, k = 1) => {
  const g = {
    fillStyle: '',
    fillRect: (a: number, b: number, d: number, e: number) => void s.rect(hx(c), a, b, d, e),
  } as unknown as CanvasRenderingContext2D;
  ptext(g, w, x, y, c, k);
};
/** kutu dışını boşalt (camın içindeki figür) */
const seat = (T: Tones, cloth: string) => (c: Cel) => {
  c.poly(
    T,
    [
      [6, 150],
      [4, 40],
      [12, 22],
      [28, 14],
      [92, 14],
      [108, 22],
      [116, 40],
      [114, 150],
    ],
    (x, y) => (y < 22 ? 5 : x < 14 ? 4 : x > 104 ? 1 : 2),
    {},
    true,
  );
  // baş örtüsü ve dikiş
  c.poly(
    tones('#5a6076', '#a8aec4', '#c6ccde', '#e0e4f0', '#f6f8ff', '#ffffff'),
    [
      [26, 12],
      [94, 12],
      [96, 44],
      [90, 48],
      [30, 48],
      [24, 44],
    ],
    (x, y) => (y < 17 ? 4 : x > 86 ? 2 : 3),
    {},
    true,
  );
  c.line(cloth, [
    [28, 40],
    [92, 40],
  ]);
  for (const x of [34, 60, 86])
    c.line('#0f1322', [
      [x, 52],
      [x, 148],
    ]);
};

// ================================================================ bus
const PANE = { x: 62, y: 20, w: 166, h: 104 };
const PANES = [
  [-40, 92],
  [PANE.x, PANE.w],
  [240, 90],
] as const;
const busBody = (ev: boolean) => {
  const s = new Stage();
  s.px.fill(-1);
  const b = hx(ev ? '#2f5a9c' : '#3e78c9'),
    l = hx(ev ? '#5a86c4' : '#7fb0f0'),
    d = hx(ev ? '#1e3c70' : '#2a5596');
  // tavan kenarı, tabela, pencere kuşağı, alt gövde
  s.rect(INK, -SIDE, -30, SW, 2)
    .rect(l, -SIDE, -28, SW, 3)
    .rect(b, -SIDE, -25, SW, 45)
    .rect(d, -SIDE, 12, SW, 8);
  s.rect(hx(ev ? '#1a2440' : '#243352'), -SIDE, 14, SW, 116);
  const r = 7;
  for (const [x, w] of PANES)
    for (let y = PANE.y; y < PANE.y + PANE.h; y++)
      for (let u = Math.max(-SIDE, x); u < Math.min(PW + SIDE, x + w); u++) {
        const e = Math.min(y - PANE.y, PANE.y + PANE.h - 1 - y),
          q = Math.min(u - x, x + w - 1 - u);
        if (e + q >= r) s.px[Stage.at(u, y)] = -1;
      }
  // pencere fitili: üstte ışık
  for (const [x, w] of PANES)
    s.rect(hx('#5b6a8c'), x + r, PANE.y - 2, w - r * 2, 1).rect(INK, x + r, PANE.y + PANE.h, w - r * 2, 1);
  s.rect(b, -SIDE, 130, SW, 48).rect(l, -SIDE, 130, SW, 2).rect(INK, -SIDE, 129, SW, 1);
  s.rect(hx(ev ? '#c8a23a' : '#ffd84d'), -SIDE, 144, SW, 6).rect(hx('#fff0a0'), -SIDE, 144, SW, 1);
  s.rect(d, -SIDE, 160, SW, 30).rect(INK, -SIDE, 159, SW, 1);
  for (const x of [58, 232]) s.rect(d, x, 131, 1, 58);
  for (let x = 4; x < 292; x += 14)
    s.rect(hx(ev ? '#5a86c4' : '#8fbaf4'), x, 136, 1, 1).rect(d, x, 155, 1, 1);
  // tabela: turuncu ledli
  s.rect(INK, 100, 1, 88, 18).rect(hx('#12141f'), 102, 3, 84, 14).rect(hx('#2c3350'), 102, 3, 84, 1);
  sign(s, 'PLAZA', 116, 5, '#ffb02e', 2);
  // çamurluk
  for (const X of [22, 252])
    for (let v = -44; v <= 0; v++)
      for (let u = -44; u <= 44; u++) {
        const q = Math.hypot(u, v);
        if (q < 44) s.rect(q > 40 ? INK : hx('#10131f'), X + u, 196 + v, 1, 1);
      }
  s.rect(INK, -SIDE, 190, SW, 3);
  return s.bmp();
};
const WHEEL = lazy(() =>
  celInk(74, 74, (c) => {
    c.ball(DARK, 37, 37, 34, 34);
    c.ball(STEEL, 37, 37, 20, 20);
    c.ball(DARK, 37, 37, 7, 7);
    for (let i = 0; i < 6; i++)
      c.box('#2a3040', 36 + Math.cos(i * 1.047) * 13, 36 + Math.sin(i * 1.047) * 13, 3, 3);
  }),
);
const busy: readonly Commuter[] = [
  { hair: 'grey', cut: 'balding', coat: 'olive', tilt: 0.24, mouth: 'open', glasses: true },
  { hair: 'brown', cut: 'bob', coat: 'wine', scarf: 'camel', tilt: -0.22, eyes: 'shut' },
];
/** Camın buğusu: elle silinmiş temiz daire (sabit harita); silineğin altından damlalar süzülür. */
const FOG_C: Pt = [144, 64];
const fogMap = lazy(() => {
  const m = new Float32Array(SW * PANE.h),
    [cx, cy] = FOG_C;
  for (let v = 0, n = 0; v < PANE.h; v++)
    for (let u = 0; u < SW; u++, n++) {
      const x = u - SIDE,
        y = v + PANE.y,
        a = Math.atan2(y - cy, x - cx),
        k = 1 + 0.06 * Math.sin(a * 4 + 0.6) + 0.04 * Math.sin(a * 7),
        d = Math.hypot((x - cx) / (56 * k), (y - cy) / (46 * k));
      m[n] = d < 1 ? 0 : d < 1.14 ? 0.62 : 0.36 + (y > 84 ? 0.08 : 0);
    }
  return m;
});
const DRIPS = [
  [-34, 9],
  [22, 13],
  [40, 7],
] as const;
export function busScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    [fx, fy] = who.face,
    get = store(),
    sky = (m: Mood) => get(`s${m}`, () => skyOf(m)),
    body = (ev: boolean) => get(`b${ev}`, () => busBody(ev)),
    man = (g: boolean, m: Mood) => get(`h${g}${m}`, () => who.light(who.figure(g ? 'guard' : 'idle'), IN[m])),
    pal = (i: number, m: Mood) =>
      get(`p${i}${m}`, () =>
        relight(
          fine(() => commuter(busy[i]), { ink: 1 }),
          { amb: IN[m].amb.map((v) => v * 0.7) as [number, number, number] },
        ),
      );
  return {
    first: () => who.warm.length + 5,
    warm: [
      ...who.warm,
      (o) => sky(moodOf(o)),
      (o) => body(!!o.ev) && WHEEL(),
      (o) => man(false, moodOf(o)),
      (o) => pal(0, moodOf(o)),
      (o) => pal(1, moodOf(o)),
      (o) => man(true, moodOf(o)),
    ],
    draw(s, t, o) {
      const m = moodOf(o),
        ev = m === 'ev',
        bob = o.calm ? 0 : Math.round(Math.sin(t * 9) * 0.6 + Math.sin(t * 2.3) * 0.6),
        inC = hx(ev ? '#4a3850' : '#4a5a80');
      s.copy(sky(m).px);
      // içerisi: tavan ışığı, karşı pencereler
      s.rect(inC, -SIDE, 14, SW, 116).rect(hx(ev ? '#ffd8a8' : '#dfeaff'), -SIDE, 18, SW, 6);
      for (let i = -1; i < 5; i++) {
        const x = i * 74 + 4;
        s.rect(hx(SKY[m][2][1]), x, 34, 58, 40).rect(hx(SKY[m][1][1]), x, 34, 58, 12);
        const lx = x + 58 - ((t * 60 + i * 19) % 74);
        if (lx > x && lx < x + 55) s.rect(hx(ev ? '#ffb070' : '#ffe0a0'), lx, 48 + ((i * 7) % 12), 3, 2);
      }
      s.blit(pal(0, m), -22 - 68 + 26, 8 + bob).blit(pal(1, m), 276 - 68, 6 + bob);
      // kişi: alnı cama yaklaşır; gözü yolda, ara sıra içeri bakar
      const g = t % 5.4 > 3.6,
        nod = o.calm ? 0 : Math.round(ease(clamp(Math.sin(t * 1.1))) * 3);
      s.blit(man(g, m), 144 - fx, 66 - fy + bob + nod);
      // cam: buğu, akan ışıklar, yansıma
      const map = fogMap(),
        fog = hx(ev ? '#c8a8b8' : m === 'rain' ? '#a8b6cc' : '#c4cfe6'),
        band = 330 - ((t * 120) % 470),
        lamp = hx(ev ? '#ffb070' : '#ffe6b0');
      s.each(
        (c, x, y) => {
          const drip =
              y > FOG_C[1] + 26 &&
              DRIPS.some(([d, v]) => Math.abs(x - FOG_C[0] - d) < 1 && y < FOG_C[1] + 26 + ((t * v) % 60)),
            k = drip ? 0 : map[(y - PANE.y) * SW + x + SIDE];
          let v = k ? mix(c, fog, k) : c;
          const j = x - band + (y - 60) * 0.5;
          if (j > 0 && j < 26) v = mix(v, lamp, j < 5 || j > 20 ? 0.12 : 0.26);
          return v;
        },
        [-SIDE, PANE.y, PW + SIDE, PANE.y + PANE.h],
      );
      if (m === 'rain')
        for (let i = 0; i < 40; i++) {
          const x = -10 + ((i * 61) % 310),
            y = PANE.y + 6 + ((i * 37 + t * (6 + (i % 5) * 5)) % (PANE.h - 14));
          s.rect(hx('#dfe8f8'), x, y, 1, 3 + (i % 3), 0.7);
        }
      // gövde, tekerlek, yol
      s.blit(body(ev), 0, bob);
      if (o.calm || Math.floor(t * 8) % 9) s.glow(hx('#ffb02e'), 144, 10 + bob, 58, 18, 0.14, 2);
      s.rect(hx(ev ? '#1c1626' : '#2c3448'), -SIDE, 192, SW, BOT)
        .rect(INK, -SIDE, 191, SW, 2)
        .rect(hx(ev ? '#120e1c' : '#1c2232'), -SIDE, 193, SW, 12);
      for (let i = -1; i < 5; i++)
        s.rect(hx(ev ? '#6a5a70' : '#8a98b4'), i * 90 + 90 - ((t * 210) % 90), 228, 46, 4);
      for (const x of [22, 252]) s.blit(WHEEL(), x - 37, 160);
      // önden geçen direk: hız
      const px = 420 - ((t * 330) % 900);
      if (!o.calm && px > -40)
        s.rect(INK, px, -TOP, 12, SW, 0.85).rect(hx(ev ? '#3a2c48' : '#3c4a6c'), px + 2, -TOP, 3, SW, 0.85);
      if (m === 'rain') rainOn(s, t);
      s.vignette(hx('#080a18'), 0.45);
    },
  };
}

// ================================================================ dolmus + servis: iç mekân
const cabinOf = (kind: 'dolmus' | 'servis', ev: boolean) => {
  const s = new Stage();
  s.px.fill(-1);
  const y0 = kind === 'dolmus',
    wall = hx(y0 ? (ev ? '#8a6420' : '#c89a28') : ev ? '#2c2844' : '#2a3454'),
    lite = hx(y0 ? (ev ? '#c89a3a' : '#ffd860') : ev ? '#4c4668' : '#4a5a86'),
    dark = hx(y0 ? (ev ? '#5a3f18' : '#8a6418') : ev ? '#1c1a30' : '#1a2240');
  s.rect(wall, -SIDE, -TOP, SW, TOP + 24).rect(wall, -SIDE, 96, SW, PH + BOT - 96);
  // tavan: kaçışa giden kaburgalar
  for (let i = 0; i < 6; i++) {
    const y = -TOP + 6 + i * i * 2.6;
    s.rect(dark, -SIDE, y, SW, 2).rect(lite, -SIDE, y + 2, SW, 1);
  }
  for (const [a, b] of [
    [-10, 62],
    [70, 104],
    [216, 184],
    [300, 226],
  ])
    s.line(dark, [a, -TOP], [b, 14]).line(dark, [a + 1, -TOP], [b + 1, 14]);
  if (y0) {
    // tavan lambası: tek, yuvarlak
    s.glow(hx('#fff0c0'), 144, -34, 40, 14, 0.8, 3).rect(hx('#fffbe8'), 130, -38, 28, 6);
  } else {
    // bagaj rafları: iki yandan
    for (const d of [0, 1]) {
      const X = (x: number) => (d ? 288 - x : x);
      s.poly(dark, [
        [X(-SIDE), -30],
        [X(86), 6],
        [X(86), 14],
        [X(-SIDE), -10],
      ]).poly(lite, [
        [X(-SIDE), -12],
        [X(86), 13],
        [X(86), 16],
        [X(-SIDE), -7],
      ]);
      for (const [x, w, c] of [
        [6, 26, '#5a3a4c'],
        [40, 20, '#3a5a5c'],
      ] as const)
        s.rect(INK, X(x + (d ? w : 0)) - 1, -34 + x * 0.4, w + 2, 17).rect(
          hx(c),
          X(x + (d ? w : 0)),
          -33 + x * 0.4,
          w,
          15,
        );
    }
  }
  // pencereler: iki yanda ve arkada
  s.rect(dark, -SIDE, 22, SW, 78);
  for (const [a, b] of [
    [-SIDE - 8, 60],
    [70, 218],
    [228, PW + SIDE + 8],
  ]) {
    s.rect(INK, a - 1, 25, b - a + 2, 71);
    for (let y = 27; y < 94; y++)
      for (let x = Math.max(-SIDE, a + 1); x < Math.min(PW + SIDE, b - 1); x++)
        if (Math.min(y - 27, 93 - y) + Math.min(x - a - 1, b - 2 - x) >= 5) s.px[Stage.at(x, y)] = -1;
  }
  s.rect(lite, -SIDE, 21, SW, 1);
  return s.bmp();
};
const SLEEP: readonly Commuter[] = [
  { hair: 'black', cut: 'beanie', coat: 'camel', scarf: 'olive', tilt: -0.24, mouth: 'open', beard: true },
  { hair: 'blond', cut: 'bun', coat: 'wine', tilt: 0.24, mouth: 'drool' },
  { hair: 'grey', cut: 'side', coat: 'grey', tie: '#4a5f94', tilt: 0.18, glasses: true },
  { hair: 'brown', cut: 'bob', coat: 'olive', tilt: -0.14 },
];
/** Uzanan el: avuç yukarı, üstünde bozukluk; sağdan gelir (aynası şoföre gider) */
const payHand = (sleeve: Tones, coins: boolean) =>
  celInk(240, 110, (c) => {
    const id = c.limb(sleeve, [
      [246, 88, 27],
      [160, 62, 21],
      [112, 44, 16],
      [80, 36, 12.5],
    ]);
    c.crease(id, -1, [
      [92, 28],
      [88, 46],
    ]).crease(id, -1, [
      [122, 36],
      [114, 58],
    ]);
    c.limb(SKIN, [
      [72, 34, 8],
      [60, 32, 8.4],
    ]);
    c.ball(SKIN, 50, 32, 13, 8.6, { edge: 'shade' });
    for (const [y, L] of [
      [27, 22],
      [31.5, 17],
      [36, 20],
    ])
      c.limb(SKIN, [
        [46, y + 1, 3.4],
        [32, y + 2, 3],
        [L, y, 2.2],
      ]);
    c.limb(SKIN, [
      [54, 25, 3.8],
      [44, 18, 3.1],
      [37, 17, 2.4],
    ]);
    if (coins) {
      const G = tones('#7a5a12', '#b8861c', '#e0ac34', '#ffd45c', '#ffe9a0', '#ffffff');
      c.ball(G, 38, 26, 5.4, 3);
      c.ball(STEEL, 47, 25, 5, 2.8);
      c.ball(G, 42, 22, 5.2, 2.9);
      // iki kez katlanmış banknot
      c.poly(
        tones('#2a4a3a', '#4a7a5c', '#62946f', '#80b088', '#a4ccaa', '#d0ecd2'),
        [
          [26, 25],
          [38, 20],
          [41, 25],
          [29, 30],
        ],
        () => 3,
      );
    }
  });
/** Öndeki koltuğun sırtı: figürün altını kapatır (uzun kadrajın altı). */
const seatBack = (T: Tones, top: number, net: boolean) =>
  fullInk((c) => {
    const b = c.poly(
      T,
      [
        [34, 252],
        [36, top + 16],
        [46, top + 4],
        [64, top],
        [224, top],
        [242, top + 4],
        [252, top + 16],
        [254, 252],
      ],
      (x, y) => (y < top + 5 ? 5 : x < 46 ? 4 : x > 240 ? 1 : 3),
      {},
      true,
    );
    c.crease(b, -1, [
      [48, top + 16],
      [144, top + 18],
      [240, top + 16],
    ]).crease(b, 1, [
      [48, top + 18],
      [144, top + 20],
      [240, top + 18],
    ]);
    for (const x of [96, 144, 192])
      c.crease(b, -1, [
        [x, top + 20],
        [x, 250],
      ]);
    if (net) {
      // file cep: içinde katlı bir dergi
      c.poly(
        tones('#2a3656', '#4a5a86', '#6478a8', '#8296c4', '#a8bae0', '#ffffff'),
        [
          [110, top + 24],
          [172, top + 21],
          [174, 250],
          [112, 250],
        ],
        () => 3,
        {},
        true,
      );
      for (let k = 0; k < 9; k++)
        c.line('#0f1322', [
          [92 + k * 13, top + 34],
          [92 + k * 13, 250],
        ]);
      c.limb(DARK, [
        [90, top + 34, 1.6],
        [198, top + 34, 1.6],
      ]);
    }
  });
/** Tavandan sarkan püsküller (dolmuş süsü) */
const tassel = (s: Stage, x: number, k: number, c: string) => {
  const X = x + k * 3;
  s.line(hx('#e8d8a0'), [x, 14], [X, 24]);
  s.rect(INK, X - 4, 23, 9, 19)
    .rect(hx(c), X - 3, 24, 7, 5)
    .rect(mix(hx(c), 0xffffff, 0.3), X - 3, 24, 7, 1);
  for (let i = 0; i < 4; i++)
    s.rect(mix(hx(c), INK, (i % 2) * 0.3), X - 3 + i * 2 + Math.round(k), 29, 1, 12);
};
/** kişi + yanlar + pencere akışı: dolmuş ve servisin ortak gövdesi */
function insideOf(who: Cast, id: PersonaId) {
  const get = store(),
    [fx] = who.face,
    city = [cityOf(false), cityOf(true)];
  return {
    get,
    fx,
    top: who.top,
    still: id === 'timur',
    sky: (m: Mood) => get(`s${m}`, () => skyOf(m)),
    out(s: Stage, t: number, m: Mood, v: number) {
      const ev = m === 'ev' ? 1 : 0;
      s.copy(get(`s${m}`, () => skyOf(m)).px);
      loop(s, city[ev][0](), t * 20 * v, 16);
      loop(s, city[ev][1](), t * 120 * v, 24);
      if (m === 'rain')
        for (let i = 0; i < 40; i++) {
          const y = 26 + ((i * 29 + t * 150) % 66),
            x = ((((i * 53 - t * 60) % SW) + SW) % SW) - SIDE;
          s.line(hx('#a9bde8'), [x, y], [x - 2, y + 5], 0.5);
        }
    },
    warmCity: (ev: boolean) => city[ev ? 1 : 0].map((f) => f()),
  };
}
export function dolmusScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    I = insideOf(who, id),
    { get, fx } = I,
    cab = (ev: boolean) => get(`c${ev}`, () => cabinOf('dolmus', ev)),
    man = (g: boolean, m: Mood) => get(`h${g}${m}`, () => who.light(who.figure(g ? 'guard' : 'idle'), IN[m])),
    side = (i: number, m: Mood) =>
      get(`n${i}${m}`, () =>
        relight(
          fine(() => commuter({ ...SLEEP[i ? 2 : 3], eyes: 'half', tilt: i ? 0.08 : -0.06 }), { ink: 1 }),
          { amb: IN[m].amb.map((v) => v * 0.78) as [number, number, number] },
        ),
      ),
    hand = (coins: boolean, m: Mood) =>
      get(`p${coins}${m}`, () =>
        inked(
          relight(payHand(COATS.camel, coins), {
            ...IN[m],
            rim: { dx: 0, dy: -1, col: '#ffe0a0', k: 0.7, n: 1 },
          }),
        ),
      ),
    back = lazy(() =>
      inked(
        relight(
          seatBack(tones('#1a120c', '#3a2418', '#5a3824', '#7a4e32', '#9a6a48', '#c89a70'), 192, false),
          { amb: [0.8, 0.76, 0.86] },
        ),
      ),
    ),
    drv = (coins: boolean, m: Mood) =>
      get(`d${coins}${m}`, () =>
        inked(
          relight(mirror(payHand(COATS.navy, coins)), {
            amb: IN[m].amb.map((v) => v * 0.72) as [number, number, number],
            rim: { dx: 1, dy: -1, col: '#ffd890', k: 0.6, n: 2 },
          }),
        ),
      );
  return {
    first: () => who.warm.length + 9,
    warm: [
      ...who.warm,
      (o) => I.sky(moodOf(o)),
      (o) => I.warmCity(!!o.ev),
      (o) => cab(!!o.ev),
      (o) => man(false, moodOf(o)),
      (o) => side(0, moodOf(o)),
      (o) => side(1, moodOf(o)),
      (o) => hand(true, moodOf(o)),
      (o) => drv(false, moodOf(o)),
      () => back(),
      (o) => hand(false, moodOf(o)),
      (o) => drv(true, moodOf(o)),
      (o) => man(true, moodOf(o)),
    ],
    draw(s, t, o) {
      const m = moodOf(o),
        ev = m === 'ev',
        jig = o.calm ? 0 : Math.round(Math.sin(t * 12) * 0.6 + (t % 2.7 < 0.12 ? 2 : 0)),
        sway = o.calm ? 0 : Math.sin(t * 2.2);
      I.out(s, t, m, 1);
      s.blit(cab(ev), 0, jig);
      s.blit(side(0, m), 34 - 68 * 1 + Math.round(sway), 34 + jig).blit(
        side(1, m),
        254 - 68 + Math.round(sway),
        30 + jig,
      );
      // para: arkadan öne gider (boş el döner, sonra para üstü)
      const T = 5.2,
        q = t % T,
        go = q < 1.6 ? ease(q / 1.4) : q < 2.4 ? 1 : 1 - ease((q - 2.4) / 1.2),
        coins = q < 2 || q > 3.9;
      s.blit(man(q > 0.5 && q < 3, m), 146 - fx + (I.still ? 0 : Math.round(sway * 0.8)), 14 - I.top + jig);
      s.blit(back(), 0, jig);
      // şoförün avucu soldan uzanır, parayı alınca çekilir
      const got = q > 2 && q < 3.9,
        d = q < 0.8 ? ease(q / 0.8) : q < 2.3 ? 1 : q < 3.1 ? 1 - ease((q - 2.3) / 0.8) : 0;
      s.blit(drv(got, m), -236 + d * 104, 132 + jig);
      s.blit(hand(coins, m), 270 - go * 176, 98 + Math.round(go * 22) + jig);
      if (q > 1.85 && q < 2.1) s.glow(hx('#ffe9a0'), 112, 150, 26, 20, 0.6, 3);
      for (const [x, c] of [
        [84, '#c8324a'],
        [112, '#2f8a5a'],
        [144, '#c8324a'],
        [176, '#2f8a5a'],
        [204, '#c8324a'],
      ] as const)
        if (Math.abs(x - 144) > 40) tassel(s, x, Math.sin(t * 3 + x) * (o.calm ? 0.2 : 1), c);
      s.vignette(hx('#140c08'), 0.45);
    },
  };
}

export function servisScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    I = insideOf(who, id),
    { get, fx } = I,
    // koltuklar karanlıkta; yalnız okuma lambasının altındaki aydınlık
    lampL: Light = {
      amb: [0.4, 0.44, 0.7],
      key: { x: fx + 2, y: 34, r: 150, col: [1.12, 1.02, 0.84], k: 0.95 },
      rim: { dx: 0, dy: -1, col: '#fff0c0', k: 0.8, n: 2 },
      back: '#fff0c0',
    },
    cab = (ev: boolean) => get(`c${ev}`, () => cabinOf('servis', ev)),
    man = (g: boolean) => get(`h${g}`, () => who.light(who.figure(g ? 'guard' : 'idle'), lampL)),
    back = lazy(() =>
      inked(
        relight(
          seatBack(tones('#0e1428', '#1a2648', '#263862', '#324a80', '#4a66a4', '#7a98d0'), 190, true),
          {
            ...lampL,
            amb: [0.5, 0.54, 0.8],
            key: { x: 144, y: 176, r: 90, col: [1.05, 0.98, 0.84], k: 0.7 },
          },
        ),
      ),
    ),
    dim = (k: number, ev: boolean): Light => ({
      amb: (ev ? [0.7, 0.58, 0.82] : [0.6, 0.66, 0.96]).map((v) => v * k) as [number, number, number],
    }),
    chair = (k: number, ev: boolean) =>
      get(`k${k}${ev}`, () =>
        inked(
          relight(
            celInk(
              120,
              152,
              seat(tones('#141a34', '#22305a', '#2f4478', '#3e5a98', '#5878b8', '#86a4da'), '#ff9a4a'),
            ),
            k ? { ...lampL, key: { ...lampL.key!, x: 60, y: 20, r: 90 } } : dim(0.8, ev),
          ),
        ),
      ),
    nap = (i: number, ev: boolean) =>
      get(`n${i}${ev}`, () =>
        relight(
          fine(() => commuter(SLEEP[i]), { ink: i < 2 ? 2 : 1 }),
          i < 2
            ? { ...dim(0.9, ev), rim: { dx: i ? -1 : 1, dy: -1, col: '#e8d8b0', k: 0.5, n: 1 } }
            : dim(0.62, ev),
        ),
      );
  return {
    first: () => who.warm.length + 11,
    warm: [
      ...who.warm,
      (o) => I.sky(moodOf(o)),
      (o) => I.warmCity(!!o.ev),
      (o) => cab(!!o.ev),
      (o) => chair(0, !!o.ev),
      (o) => chair(1, !!o.ev),
      ...[0, 1, 2, 3].map((i) => (o: SceneOpts) => nap(i, !!o.ev)),
      () => man(false),
      () => back(),
      () => man(true),
    ],
    draw(s, t, o) {
      const m = moodOf(o),
        ev = m === 'ev',
        jig = o.calm ? 0 : Math.round(Math.sin(t * 10) * 0.55),
        // komşunun başı yavaşça omuza kayar, omuz silkince geri sıçrar
        q = t % 5.6,
        slide = o.calm ? 0.3 : q < 3.8 ? ease(q / 3.6) : q < 4 ? 1.1 : 1 - ease((q - 4) / 0.3),
        shrug = !o.calm && q > 3.7 && q < 4.1 ? -4 : 0;
      I.out(s, t, m, 0.8);
      s.blit(cab(ev), 0, jig);
      // arka sıra
      for (const [x, i] of [
        [34, 2],
        [214, 3],
      ])
        s.blit(chair(0, ev), x - 40, 28 + jig).blit(nap(i, ev), x - 48, jig + (Math.floor(t * 1.1 + i) % 2));
      // önde: kendi koltuğu
      s.blit(chair(1, ev), 84, 24 + jig);
      // lamba konisi
      s.poly(
        hx('#fff0c0'),
        [
          [134, -40],
          [154, -40],
          [214, 170],
          [74, 170],
        ],
        0.16,
      ).poly(
        hx('#fff6d8'),
        [
          [139, -40],
          [149, -40],
          [184, 170],
          [104, 170],
        ],
        0.13,
      );
      s.rect(INK, 128, -50, 32, 11).rect(hx('#5a6a92'), 129, -49, 30, 8).rect(hx('#fffbe8'), 134, -42, 20, 3);
      s.glow(hx('#fff4d0'), 144, -38, 26, 12, 0.6, 3);
      s.blit(man(q > 3.4 && q < 5), 144 - fx, 12 - I.top + jig + (shrug ? -2 : 0));
      // iki yandan yaslanan komşular (en önde)
      for (const [x, i] of [
        [-28, 0],
        [218, 1],
      ])
        s.blit(chair(0, ev), i ? 228 : -46, 74 + jig).blit(
          nap(i, ev),
          x - 22 + (i ? -slide * 8 : slide * 14),
          54 + jig + Math.round(slide * 6) + (i ? 0 : shrug),
        );
      s.blit(back(), 0, jig);
      s.vignette(hx('#060818'), 0.62);
    },
  };
}

// ================================================================ traffic
const CAR: Partial<Record<PersonaId, [string, string, string]>> = {
  mehmet: ['#10131e', '#242a3c', '#56617e'],
  timur: ['#1a2a24', '#2c463c', '#6a9684'],
  huseyin: ['#7a8294', '#a4acbe', '#e0e6f0'],
};
/** Ön camın çevresi: tavan, direkler, kaput, farlar; camın içi boş. */
const carBody = ([d, b, l]: [string, string, string]) =>
  fullInk((c) => {
    const T = tones('#0c0e18', d, b, b, l, '#ffffff');
    // kaput
    const h = c.poly(
      T,
      [
        [-24, 134],
        [312, 134],
        [312, 214],
        [-24, 214],
      ],
      (_, y) => (y < 139 ? 4 : y < 176 ? 3 : 1),
      { edge: 'none' },
    );
    for (const x of [58, 230])
      c.crease(h, x < 100 ? -1 : 1, [
        [x + (x < 100 ? 18 : -18), 136],
        [x, 210],
      ]);
    // ızgara + farlar + plaka yeri
    c.poly(
      DARK,
      [
        [78, 206],
        [210, 206],
        [204, 236],
        [84, 236],
      ],
      (_, y) => (y < 209 ? 4 : 2),
      {},
      true,
    );
    for (const y of [213, 220, 227]) c.box('#5b6579', 86, y, 116, 1);
    for (const x of [28, 260]) {
      c.ball(STEEL, x, 212, 36, 18);
      c.ball(tones('#8a7a4a', '#d8c080', '#f4e0a0', '#fff4c8', '#fffbe8', '#ffffff'), x, 212, 27, 12);
    }
    c.poly(
      T,
      [
        [-24, 232],
        [312, 232],
        [312, 256],
        [-24, 256],
      ],
      (_, y) => (y < 235 ? 4 : 2),
      {},
      true,
    );
  });
const carFrame = ([d, b, l]: [string, string, string]) => {
  const s = new Stage();
  s.px.fill(-1);
  const G: Pt[] = [
      [34, 6],
      [254, 6],
      [286, 124],
      [2, 124],
    ],
    out: Pt[] = [
      [30, -12],
      [258, -12],
      [306, 134],
      [-18, 134],
    ];
  s.poly(INK, [
    [28, -14],
    [260, -14],
    [309, 136],
    [-21, 136],
  ]);
  s.poly(hx(b), out)
    .poly(hx(l), [
      [31, -12],
      [257, -12],
      [258, -9],
      [30, -9],
    ])
    .poly(hx(d), [
      [40, -4],
      [248, -4],
      [256, 6],
      [32, 6],
    ]);
  s.poly(INK, [
    [32, 4],
    [256, 4],
    [289, 127],
    [-1, 127],
  ]);
  const hole = new Stage();
  hole.px.fill(0);
  hole.poly(1, G);
  s.each((c, x, y) => (hole.px[Stage.at(x, y)] ? -1 : c));
  // dikiz aynası
  s.rect(INK, 212, 4, 4, 6)
    .rect(INK, 194, 9, 42, 13)
    .rect(hx('#2c3448'), 195, 10, 40, 11)
    .rect(hx('#56648a'), 195, 10, 40, 2);
  // yan aynalar
  for (const x of [-18, 284])
    s.rect(INK, x, 92, 24, 20)
      .rect(hx(b), x + 1, 93, 22, 18)
      .rect(hx(l), x + 1, 93, 22, 2);
  return s.bmp();
};
const steering = lazy(() =>
  fullInk((c) => {
    const W: [number, number, number][] = [];
    for (let a = -3; a < -0.1; a += 0.18) W.push([172 + Math.cos(a) * 56, 146 + Math.sin(a) * 40, 4.6]);
    c.limb(DARK, W);
    c.limb(DARK, [
      [172, 146, 10],
      [172, 124, 8],
    ]);
  }),
);
/** Scooter: gidon, aynalar, ön siper, tek far */
const scooter = lazy(() =>
  fullInk((c) => {
    const P = tones('#4a1420', '#8a2434', '#b8344a', '#d84c60', '#f08090', '#ffd0d6');
    for (const d of [-1, 1]) {
      c.limb(STEEL, [
        [144 + d * 66, 158, 2.2],
        [144 + d * 82, 120, 2.2],
      ]);
      c.ball(DARK, 144 + d * 84, 112, 16, 11);
      c.ball(
        tones('#4a6a8a', '#7a9cc0', '#a0c0dc', '#c4dcf0', '#e4f2ff', '#ffffff'),
        144 + d * 84,
        112,
        12.5,
        8,
      );
      c.limb(DARK, [
        [144 + d * 56, 164, 6],
        [144 + d * 86, 170, 6],
      ]);
    }
    c.limb(STEEL, [
      [84, 166, 3.6],
      [144, 158, 4.4],
      [204, 166, 3.6],
    ]);
    const b = c.poly(
      P,
      [
        [112, 156],
        [176, 156],
        [192, 186],
        [196, 250],
        [92, 250],
        [96, 186],
      ],
      (x, y) => (y < 162 ? 5 : x < 108 ? 4 : x > 178 ? 1 : 3),
      {},
      true,
    );
    c.crease(b, -1, [
      [144, 214],
      [144, 248],
    ]);
    c.ball(STEEL, 144, 190, 23, 21);
    c.ball(tones('#8a7a4a', '#d8c080', '#f4e0a0', '#fff4c8', '#fffbe8', '#ffffff'), 144, 190, 18, 16);
  }),
);
/** arkada sıkışan arabalar: bize bakan farlar, boş yüzlü ön camlar */
const jam = (ev: boolean) =>
  relight(
    full((c) => {
      const row = (y: number, k: number, list: [number, string, string, string][]) => {
        for (const [x, d, b, l] of list) {
          const T = tones('#0f111c', d, b, b, l, '#ffffff'),
            q = (u: number, v: number): Pt => [x + u * k, y + v * k];
          c.poly(
            T,
            [q(-34, 0), q(-22, -26), q(22, -26), q(34, 0), q(38, 26), q(-38, 26)],
            (_, Y) => (Y < y - 22 * k ? 4 : Y > y + 14 * k ? 1 : 3),
            {},
            true,
          );
          c.poly(
            tones('#141a2c', '#25304c', '#33415f', '#4a5c82', '#7088b0', '#a8c0e0'),
            [q(-27, -2), q(-18, -22), q(18, -22), q(27, -2)],
            (X, Y) => (X - x - (Y - y) > 8 * k ? 4 : 2),
          );
          for (const e of [-1, 1])
            c.ball(
              tones('#8a7a4a', '#ffe08a', '#fff0b0', '#fffbe0', '#ffffff', '#ffffff'),
              x + e * 27 * k,
              y + 9 * k,
              6.4 * k,
              4.4 * k,
            );
        }
      };
      row(26, 0.62, [
        [30, '#3a4a6a', '#54688e', '#8ea4c8'],
        [92, '#5a2a34', '#7e3c4a', '#b87480'],
        [196, '#3a5a4a', '#527a66', '#8cb4a0'],
        [258, '#5a5240', '#7e745c', '#b8ac8c'],
      ]);
      row(66, 1.15, [
        [-6, '#4a4a5c', '#6a6a80', '#a4a4bc'],
        [294, '#2c4a74', '#40689e', '#7ea6d8'],
      ]);
    }),
    { amb: ev ? [0.66, 0.5, 0.72] : [0.82, 0.86, 1] },
  );
const pigeon = (step: 0 | 1) => (c: Cel) => {
  const G = tones('#20263a', '#4a5470', '#667292', '#8894b4', '#b0bad4', '#e0e6f4');
  for (const [x, d] of [
    [22, step ? 3 : -2],
    [27, step ? -2 : 3],
  ])
    c.line('#e0704a', [
      [x, 29],
      [x + d, 35],
    ]).line('#e0704a', [
      [x + d, 35],
      [x + d - 4, 35],
    ]);
  c.poly(
    G,
    [
      [8, 18],
      [22, 13],
      [36, 18],
      [46, 22],
      [45, 25],
      [32, 30],
      [18, 30],
      [9, 25],
    ],
    (x, y) => (y > 26 ? 2 : x > 34 ? 2 : 3),
    {},
    true,
  );
  c.limb(tones('#16402e', '#2a6a4c', '#3f8a68', '#64ac86', '#94d0ac', '#d0f0dc'), [
    [12, 20, 6],
    [step ? 8 : 10, 11, 4.4],
  ]);
  c.ball(G, step ? 7 : 10, 8, 5, 4.6);
  c.box('#ff9a4a', step ? 6 : 9, 7, 2, 2);
  c.line('#d8dcec', [
    [step ? 1 : 4, 9],
    [step ? 3 : 6, 9],
  ]);
  c.line('#20263a', [
    [26, 19],
    [40, 23],
  ]);
};
const WIPE: Pt[] = [
  [196, 128],
  [92, 128],
];
export function trafficScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    [fx, fy] = who.face,
    get = store(),
    moto = id === 'nuri',
    paint = CAR[id] ?? ['#3a4a6e', '#5470a4', '#9ab8e8'],
    red = (on: boolean, m: Mood): Light => ({
      amb: IN[m].amb.map((v) => v * (on ? 0.88 : 0.9)) as [number, number, number],
      key: on ? { x: fx, y: 190, r: 150, col: [1.2, 0.7, 0.66], k: 0.7 } : undefined,
      rim: { dx: 0, dy: -1, col: IN[m].back!, k: 0.6, n: 2 },
      back: on ? '#ff6a5c' : IN[m].back,
    }),
    man = (g: boolean, on: boolean, m: Mood) =>
      get(`h${g}${on}${m}`, () => who.light(who.figure(g ? 'guard' : 'idle'), red(on, m))),
    sky = (m: Mood) =>
      get(`s${m}`, () => {
        const s = new Stage();
        s.bands(
          SKY[m].map(([y, c]) => [y < 0 ? y : y * 0.42, c] as const),
          6,
        );
        s.rect(hx(m === 'ev' ? '#2a2036' : '#48546e'), -SIDE, 48, SW, PH + BOT - 48);
        const r = seeded(3);
        for (let x = -SIDE; x < PW + SIDE;) {
          const w = 14 + Math.floor(r() * 22),
            h = 14 + Math.floor(r() * 40);
          s.rect(hx(m === 'ev' ? '#2c1c40' : m === 'rain' ? '#36425a' : '#4a4a7c'), x, 12 - h, w, h + 4);
          for (let v = 16 - h; v < 8; v += 6)
            for (let u = x + 3; u < x + w - 3; u += 5) if (r() < 0.24) s.rect(hx('#ffd684'), u, v, 2, 2);
          x += w + 2;
        }
        // köprü/üst geçit: kadrajın üstünü kapatır
        s.rect(INK, -SIDE, -40, SW, 18)
          .rect(hx(m === 'ev' ? '#3a2c4c' : '#5a6684'), -SIDE, -39, SW, 14)
          .rect(hx(m === 'ev' ? '#6a5480' : '#94a2c0'), -SIDE, -39, SW, 2);
        for (const x of [-4, 268])
          s.rect(INK, x, -24, 18, 40).rect(hx(m === 'ev' ? '#33264a' : '#4e5a78'), x + 1, -24, 16, 40);
        return s.bmp();
      }),
    cars = (ev: boolean) => get(`j${ev}`, () => jam(ev)),
    L = (m: Mood): Light => ({
      amb: IN[m].amb,
      key: { x: 144, y: 250, r: 210, col: [1.16, 0.6, 0.62], k: 0.5 },
    }),
    front = (m: Mood) =>
      get(`f${m}`, () =>
        moto ? inked(relight(scooter(), L(m))) : relight(carBody(paint as [string, string, string]), L(m)),
      ),
    frame = (m: Mood) =>
      get(`w${m}`, () =>
        moto
          ? { w: 1, h: 1, px: new Int32Array([-1]) }
          : relight(carFrame(paint as [string, string, string]), { amb: IN[m].amb }),
      ),
    wheel = (m: Mood) => get(`t${m}`, () => inked(relight(steering(), L(m)))),
    bird = (k: 0 | 1, m: Mood) =>
      get(`g${k}${m}`, () =>
        inked(
          relight(celInk(50, 38, pigeon(k)), {
            amb: IN[m].amb,
            rim: { dx: 0, dy: -1, col: '#ffe0c0', k: 0.6, n: 1 },
          }),
        ),
      );
  return {
    first: () => who.warm.length + 7,
    warm: [
      ...who.warm,
      (o) => sky(moodOf(o)),
      (o) => cars(!!o.ev),
      (o) => front(moodOf(o)),
      (o) => frame(moodOf(o)),
      (o) => wheel(moodOf(o)),
      (o) => man(false, true, moodOf(o)),
      (o) => bird(0, moodOf(o)) && bird(1, moodOf(o)),
      (o) => man(false, false, moodOf(o)),
      (o) => man(true, true, moodOf(o)),
    ],
    draw(s, t, o) {
      const m: Mood = moodOf(o),
        q = t % 6.4,
        // öndeki araç fren yapar: kırmızı yanar; bir an söner (yürüyecek gibi), yine yanar
        on = o.calm || !(q > 3.4 && q < 4.3),
        creep = o.calm ? 0 : Math.round(ease(clamp((q - 3.4) / 0.5)) * 3 - ease(clamp((q - 4.3) / 0.2)) * 3),
        idle = o.calm ? 0 : Math.round(Math.sin(t * 16) * 0.5);
      s.copy(sky(m).px);
      s.blit(cars(!!o.ev), 0, creep);
      for (const [x, y] of [
        [16, 78],
        [272, 78],
      ])
        s.glow(hx('#fff0c0'), x, y, 26, 18, 0.35, 3);
      if (!moto) {
        // içerisi: koltuk başı, gölge
        s.poly(hx(m === 'ev' ? '#1c1528' : '#1e2740'), [
          [34, 6],
          [254, 6],
          [288, 126],
          [0, 126],
        ]);
        s.poly(hx(m === 'ev' ? '#33284a' : '#33415f'), [
          [96, 40],
          [192, 40],
          [204, 126],
          [84, 126],
        ]);
        s.poly(hx(SKY[m][2][1]), [
          [58, 18],
          [230, 18],
          [240, 52],
          [48, 52],
        ]);
      }
      const g = q > 4.4 && q < 6;
      s.blit(man(g, on || g, m), 144 - fx, (moto ? 10 - who.top : 70 - fy) + creep + idle);
      if (!moto) {
        s.blit(wheel(m), 0, creep + idle);
        // cam: gökyüzü yansıması, kırmızı bokeh, silecek
        s.poly(
          0xffffff,
          [
            [72, 6],
            [104, 6],
            [52, 124],
            [14, 124],
          ],
          0.1,
        ).poly(
          0xffffff,
          [
            [112, 6],
            [120, 6],
            [72, 124],
            [62, 124],
          ],
          0.08,
        );
        if (on)
          for (const [x, y, r] of [
            [42, 108, 13],
            [76, 114, 9],
            [214, 114, 9],
            [250, 108, 13],
          ])
            s.glow(hx('#ff3a3a'), x, y, r * 1.5, r, 0.55, 2);
        if (m === 'rain')
          for (let i = 0; i < 60; i++) {
            const y = 10 + ((i * 41) % 112),
              x = 30 - (y - 6) * 0.26 + ((i * 67) % 210) + 10;
            if ((t * 1.1 + i * 0.13) % 1 < 0.7) s.rect(hx('#dfe8f8'), x, y, 2, 2, 0.6);
          }
        const a =
          m === 'rain' && !o.calm
            ? (1 - Math.cos((t * 2 * Math.PI) / 1.5)) / 2
            : t % 6.4 > 5.2 && !o.calm
              ? Math.sin(((t % 6.4) - 5.2) * 2.6)
              : 0;
        for (const [X, Y] of WIPE) {
          const th = Math.PI + 0.1 + a * 1.9,
            E: Pt = [X + Math.cos(th) * 84, Y + Math.sin(th) * 84];
          for (const k of [-1, 0, 1]) s.line(k ? INK : hx('#3a4460'), [X, Y + k], [E[0], E[1] + k]);
        }
        s.blit(frame(m), 0, creep + idle);
      }
      s.blit(front(m), 0, creep + idle);
      if (on) s.glow(hx('#ff3a3a'), 144, 236, 190, 70, 0.24, 4);
      // güvercin: kaputta (scooter'da kaldırımda) yürür, trafiği geçer
      const bx = 320 - ((t * 24 + 60) % 420);
      if (!o.calm && !moto) s.blit(bird((Math.floor(t * 5) % 2) as 0 | 1, m), bx, 112 + creep);
      if (m === 'rain') rainOn(s, t);
      s.vignette(hx('#0a0812'), 0.45);
    },
  };
}
