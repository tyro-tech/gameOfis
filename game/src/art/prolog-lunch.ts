/**
 * Öğle sahneleri (Cenk 2026-12-22 ikinci tur). `yemek`: kapalı kapının aralığından sızan ışık tek kaynak; kuyruk
 * şeritle kıvrıldığı için kahraman kapıya bir adım, sıraya kırk kişi uzakta. Müdür telefonuyla önden geçer, sıra bir
 * adım geriler. `yemek2`: mutfağın sıcak ışığı Hayro Şef'in arkasından vurur; o kepçeyi kaldırınca öndeki tepsiler kalkar.
 */
import type { PersonaId } from '../data';
import { tones, type Cel, type Pt } from './cel';
import { castOf } from './prolog-cast';
import type { Commuter } from './prolog-crowd';
import { back } from './prolog-escal';
import {
  BOT,
  INK,
  PH,
  SIDE,
  SW,
  Stage,
  TOP,
  celInk,
  clamp,
  clockText,
  ease,
  fullInk,
  hx,
  inked,
  lazy,
  mirror,
  relight,
  store,
  type Light,
  type PrologScene,
} from './prolog-kit';
import { board, bossFig, person, sign, wisp } from './prolog-set';

const STEEL = tones('#2a3040', '#5b6579', '#8590a6', '#b0bace', '#dbe2ee', '#ffffff'),
  ROPE = tones('#2c0a14', '#6a1a2c', '#8f263c', '#b43850', '#d8607a', '#f4a0b0'),
  LEAK = '#ffd48a';
// ================================================================ yemek
/** Koridor: kapı solda, duvar sağa kaçar; zemin karoları kapının ışığını tutar */
const hall = () => {
  const s = new Stage();
  s.rect(hx('#2a3048'), -SIDE, -TOP, SW, PH + TOP + BOT);
  s.rect(hx('#1e2338'), -SIDE, -TOP, SW, 40);
  for (let x = -SIDE; x < 306; x += 54) s.rect(hx('#323a56'), x, -30, 1, 150);
  s.rect(hx('#3a4262'), -SIDE, -30, SW, 2)
    .rect(hx('#222840'), -SIDE, 84, SW, 36)
    .rect(hx('#424c70'), -SIDE, 83, SW, 1);
  // zemin
  s.rect(hx('#1a1f32'), -SIDE, 120, SW, 130);
  for (let i = -8; i < 14; i++) s.line(hx('#262d46'), [70 + i * 24, 120], [70 + i * 92, 250]);
  for (const y of [126, 135, 148, 166, 192, 226]) s.rect(hx('#262d46'), -SIDE, y, SW, 1);
  // kapının ışığı zemine düşer
  s.poly(hx('#5a4a50'), [
    [24, 121],
    [116, 121],
    [176, 250],
    [-60, 250],
  ]);
  s.poly(hx('#a07a58'), [
    [62, 121],
    [80, 121],
    [104, 250],
    [38, 250],
  ]);
  s.poly(hx('#e0b070'), [
    [68, 121],
    [74, 121],
    [82, 250],
    [60, 250],
  ]);
  return s.bmp();
};
const doors = () =>
  fullInk((c) => {
    const D = tones('#1c1418', '#4a3038', '#643e44', '#7e5052', '#a06c66', '#c89888');
    c.poly(
      STEEL,
      [
        [14, -4],
        [128, -4],
        [128, 122],
        [14, 122],
      ],
      (x, y) => (y < 0 ? 5 : x < 19 ? 4 : 2),
    );
    for (const [a, b] of [
      [22, 69],
      [73, 120],
    ]) {
      const d = c.poly(
        D,
        [
          [a, 4],
          [b, 4],
          [b, 121],
          [a, 121],
        ],
        (x) => (a < 40 ? (x > b - 4 ? 5 : x < a + 4 ? 1 : 3) : x < a + 4 ? 5 : x > b - 5 ? 1 : 3),
      );
      c.crease(d, -1, [
        [a + 7, 72],
        [b - 7, 72],
        [b - 7, 114],
        [a + 7, 114],
        [a + 7, 72],
      ]);
      // lombar: içerisi aydınlık
      c.ball(STEEL, (a + b) / 2, 38, 14, 14);
      c.ball(
        tones('#7a4a1e', '#c0813a', '#e8a850', '#ffd48a', '#ffeab8', '#ffffff'),
        (a + b) / 2,
        38,
        10.6,
        10.6,
      );
    }
    c.limb(STEEL, [
      [64, 62, 2.4],
      [64, 88, 2.4],
    ]);
    c.limb(STEEL, [
      [79, 62, 2.4],
      [79, 88, 2.4],
    ]);
  });
const LINE: readonly Commuter[] = [
  { hair: 'black', cut: 'side', coat: 'navy', tie: '#7a2a3a', tilt: -0.08 },
  { hair: 'brown', cut: 'bob', coat: 'camel', tilt: 0.06 },
  { hair: 'grey', cut: 'balding', coat: 'grey', tie: '#4a5f94', glasses: true, tilt: -0.04 },
  { hair: 'black', cut: 'bun', coat: 'wine', tilt: 0.05, mouth: 'open' },
  { hair: 'brown', cut: 'side', coat: 'olive', tie: '#8a6a2a', beard: true, tilt: -0.06 },
];
const BOSSY: Commuter = {
  hair: 'grey',
  cut: 'side',
  coat: 'black',
  tie: '#c49a3a',
  tilt: -0.1,
  eyes: 'half',
};
/** Şeritli bariyer: direkler ve sarkan şerit */
const ropes = (c: Cel) => {
  const post = (x: number, y: number, h: number, k: number) => {
    c.ball(STEEL, x, y, 10 * k, 3.4 * k);
    c.limb(STEEL, [
      [x, y - 2, 2.2 * k],
      [x, y - h, 2.2 * k],
    ]);
    c.ball(STEEL, x, y - h - 2 * k, 3.8 * k, 3.8 * k);
  };
  const rope = (a: Pt, b: Pt, d: number, r: number) =>
    c.limb(ROPE, [
      [a[0], a[1], r],
      [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25 + d * 0.75, r],
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + d, r],
      [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75 + d * 0.75, r],
      [b[0], b[1], r],
    ]);
  rope([22, 142], [140, 142], 17, 3.4);
  rope([140, 142], [300, 156], 20, 3.6);
  post(22, 196, 54, 1.3);
  post(140, 200, 58, 1.4);
};
export function yemekScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    [fx, fy] = who.face,
    get = store(),
    wall = lazy(hall),
    door = lazy(() =>
      relight(doors(), {
        amb: [0.6, 0.6, 0.82],
        key: { x: 71, y: 70, r: 60, col: [1.16, 0.98, 0.74], k: 0.7 },
      }),
    ),
    warmL = (k: number): Light => ({
      amb: [0.46 + k * 0.1, 0.46 + k * 0.08, 0.68],
      key: { x: -10, y: 60, r: 120, col: [1.2, 0.98, 0.7], k: 0.55 + k * 0.3 },
      rim: { dx: -1, dy: 0, col: LEAK, k: 0.7, n: 1 },
    }),
    guy = (i: number) => get(`g${i}`, () => person(LINE[i], warmL(1 - i * 0.16))),
    BACKS = [
      [1.08, 1, 'grey', 0],
      [1.16, 0, 'black', 2],
      [1.02, 2, 'camel', 0],
    ] as const,
    behind = (i: number) =>
      get(`b${i}`, () =>
        inked(
          relight(celInk(112, 220, back(BACKS[i][0], BACKS[i][1], BACKS[i][2], BACKS[i][3])), {
            amb: [0.34, 0.34, 0.54],
            rim: { dx: -1, dy: 0, col: LEAK, k: 0.8, n: 2 },
          }),
        ),
      ),
    chief = lazy(() => person(BOSSY, { ...warmL(1), rim: { dx: 1, dy: 0, col: LEAK, k: 0.8, n: 1 } })),
    me = (g: boolean) =>
      get(`h${g}`, () =>
        who.light(who.figure(g ? 'guard' : 'idle'), {
          amb: [0.66, 0.64, 0.86],
          key: { x: fx - 90, y: fy + 10, r: 140, col: [1.2, 1, 0.76], k: 0.8 },
          rim: { dx: -1, dy: 0, col: LEAK, k: 0.9, n: 2 },
          back: LEAK,
        }),
      ),
    rail = lazy(() =>
      inked(
        relight(fullInk(ropes), {
          amb: [0.74, 0.7, 0.86],
          key: { x: 70, y: 150, r: 110, col: [1.2, 1.02, 0.8], k: 0.8 },
        }),
      ),
    );
  return {
    first: () => who.lead.length + 12,
    warm: [
      ...who.lead,
      () => wall(),
      () => door(),
      () => me(false),
      () => rail(),
      () => behind(0),
      () => behind(1),
      () => behind(2),
      ...LINE.map((_, i) => () => guy(i)),
      () => chief(),
      ...who.rest,
      () => me(true),
    ],
    draw(s, t, o) {
      const q = t % 7,
        // müdür 1,6–4,2 sn arası önden geçer, sıra bir adım geriler
        shove = ease(clamp((q - 2.2) / 0.5)) * (1 - ease(clamp((q - 6) / 0.8)));
      s.copy(wall().px);
      s.blit(door(), 0, 0);
      // kapı aralığı: tek ışık
      s.rect(hx('#fff4d0'), 70, 4, 3, 117);
      s.glow(hx(LEAK), 71, 62, 64, 92, o.calm || t % 4.3 > 0.1 ? 0.34 : 0.22, 4);
      board(s, 20, -26, 104, 16, '#1c2338');
      sign(s, 'YEMEKHANE · KURU FASULYE', 25, -21, '#ffd98a');
      board(s, 148, -30, 52, 22);
      clockText(s, o.clk ?? '11:58', 155, -26, 7, 14, 2, hx(t % 1 < 0.5 || o.calm ? '#ff7a5a' : '#e0583a'));
      // geri kıvrılan sıra: arkada, sağdan kapıya
      for (let i = 6; i >= 0; i--) {
        const x = 116 + i * 29 + shove * (13 - i * 1.6),
          bob = Math.sin(t * 1.5 + i * 1.7) > 0.4 ? 1 : 0;
        s.blit(guy(i % 5), x - 68, 76 - 41 - (i % 2) * 4 + bob);
      }
      const g = ease(clamp((q - 1.2) / 1.2)),
        out = ease(clamp((q - 5.2) / 1));
      if (q > 1.2 && out < 1)
        s.blit(
          chief(),
          -70 + g * 100 - 68 + 26 + out * 0,
          74 - 41 + Math.round(Math.abs(Math.sin(t * 6)) * (g < 1 ? 2 : 0)) + Math.round(out * 0),
        );
      s.rect(hx('#1a1f32'), -SIDE, 150, SW, PH + BOT - 150, 0.35);
      s.blit(me(q > 2.4 && q < 5.6 && who.can('guard')), 222 - fx, 66 - fy + (Math.sin(t * 1.7) > 0 ? 1 : 0));
      s.blit(rail(), 0, 0);
      // sıra önümüzden de geçer: kuyruk kahramanı sarar
      for (const [x, y, i] of [
        [250, 164, 2],
        [134, 162, 0],
        [-58, 150, 1],
      ] as const)
        s.blit(behind(i), x, y + (Math.sin(t * 1.3 + i * 2) > 0.3 ? 1 : 0));
      s.vignette(hx('#05060f'), 0.55);
    },
  };
}

// ================================================================ yemek2
/** Mutfak: davlumbaz, ışıklı fırın ağzı, buhar perdesi, benmari tezgâhı */
const kitchen = () => {
  const s = new Stage();
  s.rect(hx('#3a2018'), -SIDE, -TOP, SW, PH + TOP + BOT);
  s.bands(
    [
      [-TOP, '#2a1614'],
      [-10, '#7a3a20'],
      [60, '#d8803a'],
      [130, '#ffc068'],
    ],
    7,
  );
  // davlumbaz
  s.poly(INK, [
    [20, -TOP],
    [268, -TOP],
    [306, -14],
    [306, -4],
    [-18, -4],
    [-18, -14],
  ]);
  s.poly(hx('#5a5260'), [
    [24, -TOP],
    [264, -TOP],
    [306, -16],
    [-18, -16],
  ]);
  s.poly(hx('#7a7080'), [
    [24, -TOP],
    [60, -TOP],
    [30, -16],
    [-18, -16],
  ]);
  s.rect(hx('#a89aa4'), -SIDE, -15, SW, 3).rect(hx('#3a3440'), -SIDE, -12, SW, 7);
  // askıda kepçeler, tavalar
  for (const [x, h, r] of [
    [14, 24, 9],
    [40, 18, 7],
    [252, 20, 8],
    [280, 26, 10],
  ]) {
    s.rect(INK, x - 1, -4, 3, h);
    for (let v = -r; v <= r; v++) {
      const w = Math.round(Math.sqrt(r * r - v * v));
      s.rect(v < -r + 2 ? INK : hx('#4a2c24'), x - w, h - 4 + r + v, w * 2, 1);
    }
  }
  return s.bmp();
};
const bar = () =>
  fullInk((c) => {
    c.poly(
      STEEL,
      [
        [-24, 142],
        [312, 142],
        [312, 154],
        [-24, 154],
      ],
      (_, y) => (y < 145 ? 5 : y < 149 ? 4 : 2),
    );
    c.poly(
      tones('#1a1420', '#3a3040', '#4e4252', '#665868', '#8a7a88', '#c0b0bc'),
      [
        [-24, 153],
        [312, 153],
        [312, 250],
        [-24, 250],
      ],
      (_, y) => (y < 158 ? 1 : 3),
      { edge: 'none' },
    );
    // benmari kapları: fasulye, pilav
    for (const [x, w, a, b] of [
      [6, 62, '#a8431e', '#e07a3a'],
      [226, 62, '#d8ccb0', '#fbf4e0'],
    ] as const) {
      c.poly(
        STEEL,
        [
          [x, 130],
          [x + w, 130],
          [x + w - 3, 144],
          [x + 3, 144],
        ],
        (_, y) => (y < 133 ? 5 : 2),
      );
      c.poly(
        tones('#4a1a0c', a, a, b, '#ffe0b0', '#ffffff'),
        [
          [x + 4, 131],
          [x + 14, 125],
          [x + w / 2, 122],
          [x + w - 14, 125],
          [x + w - 4, 131],
        ],
        (X, y) => (y < 126 ? 4 : (X * 7 + y * 5) % 11 < 4 ? 2 : 3),
        {},
        true,
      );
    }
  });
/** Tepsiyi havaya kaldıran iki el (arkadan) */
const trayUp = (coat: 0 | 1 | 2) => (c: Cel) => {
  const T = [
      tones('#141a30', '#1f2947', '#2a375e', '#374876', '#4a5f94', '#6f86ba'),
      tones('#23262f', '#3a3f4c', '#4d5464', '#646d80', '#828c9f', '#a5afc0'),
      tones('#33101c', '#571e30', '#742a40', '#913a52', '#b0546b', '#cf7d90'),
    ][coat],
    S = tones('#6e4638', '#c78d6e', '#dfae8b', '#efc39e', '#fbdcbc', '#fff0dc');
  for (const m of [0, 1]) {
    const x = (v: number) => (m ? 96 - v : v);
    c.limb(T, [
      [x(22), 118, 11],
      [x(17), 74, 9],
      [x(18), 44, 7.4],
    ]);
    c.limb(S, [
      [x(18), 38, 5.4],
      [x(20), 26, 5.8],
    ]);
  }
  c.poly(
    STEEL,
    [
      [8, 6],
      [88, 6],
      [92, 26],
      [4, 26],
    ],
    (_, y) => (y < 9 ? 5 : y > 22 ? 1 : 3),
  );
  for (const m of [0, 1]) {
    const x = (v: number) => (m ? 96 - v : v);
    for (let i = 0; i < 4; i++)
      c.limb(S, [
        [x(14 + i * 4.6), 27, 2.5],
        [x(14 + i * 4.6), 20 + (i % 3 ? 0 : 1), 2.3],
      ]);
  }
};
export function yemek2Scene(id: PersonaId): PrologScene {
  const who = castOf(id),
    [fx, fy] = who.face,
    get = store(),
    wall = lazy(kitchen),
    LAMP: Light = {
      amb: [0.92, 0.84, 0.86],
      key: { x: 120, y: 60, r: 150, col: [1.12, 1, 0.84], k: 0.6 },
      rim: { dx: -1, dy: 0, col: '#ffdc94', k: 0.9, n: 2 },
      back: '#ffdc94',
    },
    chef = (f: string) => get(f, () => mirror(bossFig('kuyruk', f, LAMP))),
    counter = lazy(() =>
      inked(
        relight(bar(), {
          amb: [0.86, 0.78, 0.8],
          key: { x: 144, y: 140, r: 160, col: [1.14, 1, 0.8], k: 0.6 },
        }),
      ),
    ),
    dark: Light = { amb: [0.36, 0.28, 0.42], rim: { dx: 0, dy: -1, col: '#ffc070', k: 1, n: 2 } },
    tray = (i: 0 | 1 | 2) =>
      get(`t${i}`, () => inked(relight(celInk(100, 124, trayUp(i)), { ...dark, amb: [0.72, 0.6, 0.68] }))),
    HEADS = [
      [1.1, 0, 'navy', 0],
      [1.0, 1, 'grey', 1],
      [1.16, 2, 'wine', 0],
    ] as const,
    head = (i: number) =>
      get(`b${i}`, () =>
        inked(relight(celInk(110, 220, back(HEADS[i][0], HEADS[i][1], HEADS[i][2], HEADS[i][3])), dark)),
      ),
    me = (g: boolean) =>
      get(`h${g}`, () =>
        who.light(who.figure(g ? 'guard' : 'idle'), {
          amb: [0.74, 0.6, 0.68],
          key: { x: fx - 110, y: fy - 10, r: 150, col: [1.24, 0.98, 0.7], k: 0.85 },
          rim: { dx: -1, dy: 0, col: '#ffd890', k: 1, n: 2 },
          back: '#ffd890',
        }),
      );
  return {
    first: () => who.lead.length + 10,
    warm: [
      ...who.lead,
      () => wall(),
      () => chef('vs0'),
      () => counter(),
      () => me(false),
      () => head(0),
      () => head(1),
      () => head(2),
      () => tray(0),
      () => tray(1),
      () => tray(2),
      () => chef('vs1'),
      () => chef('vs2'),
      ...who.rest,
      () => me(true),
    ],
    draw(s, t, o) {
      const q = t % 6,
        up = ease(clamp((q - 1.2) / 0.35)) * (1 - ease(clamp((q - 4.8) / 0.6))),
        roar = q > 1.2 && q < 4.6;
      s.copy(wall().px);
      s.glow(hx('#ffe8b0'), 104, 70, 130, 90, 0.4, 5);
      for (const [x, d] of [
        [24, 0],
        [56, 2],
        [196, 1],
        [262, 3],
      ])
        wisp(s, x, 128, 104, t * 0.9 + d, 0xfff2dc, 0.34, 9);
      const f = roar ? ['vs1', 'vs2'][Math.floor(t * 6) % 2] : 'vs0';
      s.blit(chef(f), 104 - 144 + 4, -32 - Math.round(up * 6) + (Math.sin(t * 2) > 0 ? 1 : 0));
      s.blit(counter(), 0, 0);
      for (const [x, d] of [
        [36, 0],
        [258, 1],
      ])
        wisp(s, x, 126, 60, t * 1.1 + d, 0xffffff, 0.5, 6);
      // kuyruk canlandı: tepsiler aynı anda kalkar
      const lift = (i: number) =>
        Math.round(
          ease(clamp((q - 1.3 - i * 0.09) / 0.3)) * (1 - ease(clamp((q - 4.9 - i * 0.08) / 0.5))) * 74 +
            (roar && !o.calm ? Math.sin(t * 16 + i * 2) * 2 : 0),
        );
      s.blit(tray(1), 92, 190 - lift(1) * 0.9);
      s.blit(me(roar && who.can('guard')), 226 - fx, 70 - fy + (Math.sin(t * 1.7) > 0 ? 1 : 0));
      s.blit(tray(0), 10, 196 - lift(0) * 1.1);
      s.blit(head(0), -30, 132 + (Math.sin(t * 2.2) > 0 ? 1 : 0));
      s.blit(head(1), 70, 150 + (Math.sin(t * 2.2 + 2) > 0 ? 1 : 0));
      s.blit(tray(2), 146, 206 - lift(2) * 0.8);
      s.blit(head(2), 142, 172 + (Math.sin(t * 2.2 + 4) > 0 ? 1 : 0));
      s.vignette(hx('#1a0806'), 0.5);
    },
  };
}
