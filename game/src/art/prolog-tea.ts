/**
 * Çay ocağı (`cay`; Cenk 2026-12-22 ikinci tur): tek ampul, Murat Bey yukarıdan ince ip gibi çay koyar, bardağı uzatır;
 * rafta aynı bardaktan bir ordu bekler. Murat Bey'in çizimi `murat-ink-figure.ts`. Twist `murat`: yerinde kahve otomatı
 * durur, önlüğü üstüne asılı kalmıştır, tek ışık makinenin soğuk camıdır.
 */
import type { PersonaId } from '../data';
import { tones, type Cel, type Pt } from './cel';
import { seeded, type SceneOpts } from './cutscenes.js';
import { MURAT_INK_FACE, MURAT_INK_FIGURE } from './murat-ink-figure';
import { castOf, chunked } from './prolog-cast';
import {
  BOT,
  INK,
  PH,
  PW,
  SIDE,
  SW,
  Stage,
  TOP,
  clamp,
  ease,
  fullInk,
  hx,
  inked,
  relight,
  store,
  taller,
  type Light,
  type PrologScene,
} from './prolog-kit';
import { wisp } from './prolog-set';

const STEEL = tones('#2a3040', '#5b6579', '#8590a6', '#b0bace', '#dbe2ee', '#ffffff'),
  RED = tones('#4a1014', '#8f2014', '#b83a24', '#d9481f', '#ff7a4a', '#ffd0a0'),
  GLASS = tones('#5a7088', '#8fa9bd', '#b4cad8', '#d9e8f1', '#f4fbff', '#ffffff'),
  WOOD = tones('#1f130e', '#3e2619', '#573723', '#6f4a2f', '#92663f', '#c08e5c'),
  BULB: Pt = [150, -18];
/** İnce belli bardak, tabağıyla (küçük, rafta ve tezgâhta) */
const glass = (c: Cel, x: number, y: number, k: number, tea: boolean) => {
  const q = (u: number, v: number): Pt => [x + u * k, y + v * k];
  c.ball(tones('#5a6076', '#b4bace', '#d4d9e6', '#f3f5fa', '#ffffff', '#ffffff'), x, y, 9 * k, 2.6 * k);
  const body: Pt[] = [
    q(-5.4, -21),
    q(5.4, -21),
    q(4, -13),
    q(5.4, -5),
    q(3.6, -1),
    q(-3.6, -1),
    q(-5.4, -5),
    q(-4, -13),
  ];
  c.poly(GLASS, body, (X) => (X < x - 2.6 * k ? 5 : X > x + 3 * k ? 1 : 3), {}, true);
  if (tea)
    c.poly(
      RED,
      [
        q(-4.6, -17),
        q(4.6, -17),
        q(3.2, -12.6),
        q(4.4, -5),
        q(3, -2),
        q(-3, -2),
        q(-4.4, -5),
        q(-3.2, -12.6),
      ],
      (X) => (X < x - 2 * k ? 4 : X > x + 2 * k ? 1 : 3),
      { edge: 'none' },
      true,
    );
};
const room = (ev: boolean, cold: boolean) => {
  const s = new Stage(),
    r = seeded(5),
    base = cold ? '#1a2234' : ev ? '#3a2430' : '#4a2f2c',
    lite = cold ? '#26304a' : ev ? '#553440' : '#6b463a',
    dark = cold ? '#121828' : ev ? '#241624' : '#2e1c20';
  s.rect(hx(dark), -SIDE, -TOP, SW, 34 + TOP).rect(hx(base), -SIDE, 34, SW, PH + BOT);
  // fayans: ince derz, tek tük sırlı parıltı
  for (let y = 34, j = 0; y < 170; y += 15, j++)
    for (let x = -SIDE - (j % 2) * 12; x < PW + SIDE; x += 24) {
      const v = r();
      s.rect(hx(v > 0.8 ? lite : base), x + 1, y + 1, 22, 13);
      s.rect(hx(lite), x + 1, y + 1, 22, 1);
      s.rect(hx(dark), x, y, 1, 15).rect(hx(dark), x, y + 14, 24, 1);
    }
  // üst duvarda bacası, borusu
  s.rect(hx(lite), -SIDE, -TOP + 14, SW, 5).rect(hx(dark), -SIDE, -TOP + 19, SW, 2);
  for (const x of [30, 118, 214, 270])
    s.rect(hx(lite), x, -TOP + 10, 6, 13).rect(INK, x + 6, -TOP + 10, 1, 13);
  return s.bmp();
};
/** Raflar: aynı bardaktan bir ordu, kutular, kancada süzgeç */
const shelves = () =>
  fullInk((c) => {
    for (const y of [-14, 22]) {
      c.poly(
        WOOD,
        [
          [-20, y],
          [308, y],
          [308, y + 6],
          [-20, y + 6],
        ],
        (_, v) => (v < y + 2 ? 5 : 3),
      );
      for (let x = -10; x < 306; x += 17) if (y < 0 || x < 60 || x > 128) glass(c, x, y - 1, 0.86, false);
    }
    // çay kutuları (yazısız)
    for (const [x, a, b] of [
      [70, '#7a2a24', '#c04a34'],
      [92, '#2a5a48', '#4a8a6a'],
      [113, '#8a6420', '#d0a03a'],
    ] as const) {
      c.poly(
        tones('#15171c', a, a, b, b, '#ffe0a0'),
        [
          [x, 2],
          [x + 18, 2],
          [x + 18, 21],
          [x, 21],
        ],
        (X) => (X < x + 4 ? 5 : X > x + 14 ? 1 : 3),
      );
      c.poly(
        STEEL,
        [
          [x - 1, -1],
          [x + 19, -1],
          [x + 19, 4],
          [x - 1, 4],
        ],
        (_, v) => (v < 1 ? 5 : 3),
      );
    }
  });
/** Tezgâh: çaydanlık, dolu bardaklar, havlu, çekmeceler */
const counter = (cold: boolean) =>
  fullInk((c) => {
    c.poly(
      STEEL,
      [
        [-24, 164],
        [312, 164],
        [312, 178],
        [-24, 178],
      ],
      (_, y) => (y < 167 ? 5 : y < 173 ? 4 : 2),
    );
    c.poly(
      WOOD,
      [
        [-24, 177],
        [312, 177],
        [312, 250],
        [-24, 250],
      ],
      (_, y) => (y < 181 ? 1 : 3),
      { edge: 'none' },
    );
    for (const x of [12, 106, 200]) {
      const d = c.poly(
        WOOD,
        [
          [x, 188],
          [x + 82, 188],
          [x + 82, 236],
          [x, 236],
        ],
        (_, y) => (y < 191 ? 5 : y > 231 ? 1 : 3),
      );
      c.crease(d, -1, [
        [x + 6, 195],
        [x + 76, 195],
      ]);
      c.ball(STEEL, x + 41, 210, 9, 3.4);
    }
    // havlu
    c.poly(
      tones('#8a4a4a', '#c8b8b0', '#e0d4cc', '#f4ece4', '#ffffff', '#ffffff'),
      [
        [150, 172],
        [186, 172],
        [184, 224],
        [152, 226],
      ],
      (x, y) => (y > 206 && y < 212 ? 0 : x < 157 ? 5 : x > 178 ? 2 : 3),
      {},
      true,
    );
    if (cold) return glass(c, 244, 175, 1.6, false); // tek boş bardak, ocak sökülmüş
    // dolu bardaklar tepsiyi bekler
    for (const [x, k] of [
      [220, 1.5],
      [249, 1.5],
      [278, 1.5],
    ])
      glass(c, x, 174, k, true);
    // çaydanlık: altta su, üstte dem; küçük ocak
    c.poly(
      tones('#0b0d16', '#1a1e2e', '#262c40', '#343c55', '#4c5674', '#7a86a8'),
      [
        [32, 160],
        [-42, 160],
        [-46, 172],
        [36, 172],
      ],
      (_, y) => (y < 163 ? 5 : 2),
    );
    c.limb(STEEL, [
      [-34, 140, 5],
      [-48, 128, 4],
      [-54, 122, 4],
    ]);
    c.ball(STEEL, -4, 142, 36, 21);
    c.poly(
      STEEL,
      [
        [22, 122],
        [-30, 122],
        [-34, 128],
        [26, 128],
      ],
      (_, y) => (y < 125 ? 5 : 3),
    );
    c.limb(RED, [
      [20, 108, 4],
      [32, 100, 3.4],
      [37, 93, 3],
    ]);
    c.ball(RED, -4, 106, 25, 17);
    c.poly(
      STEEL,
      [
        [14, 90],
        [-22, 90],
        [-26, 95],
        [18, 95],
      ],
      (_, y) => (y < 92 ? 5 : 3),
    );
    c.ball(STEEL, -4, 87, 5, 4.4);
  });
/** Kahve otomatı: soğuk cam, tek düğme yanar; üstüne Murat Bey'in önlüğü asılı */
const machine = () =>
  fullInk((c) => {
    const B = tones('#0c1222', '#1c2a48', '#284066', '#365888', '#5a82b8', '#9cc4ec');
    c.poly(
      B,
      [
        [26, 8],
        [150, 8],
        [150, 176],
        [26, 176],
      ],
      (x, y) => (y < 12 ? 5 : x < 31 ? 4 : x > 143 ? 1 : 3),
    );
    c.poly(
      tones('#5aa8cc', '#88d4f0', '#a8e8ff', '#c8f4ff', '#ecfdff', '#ffffff'),
      [
        [40, 24],
        [136, 24],
        [136, 70],
        [40, 70],
      ],
      (x, y) => ((x + y) % 46 < 9 ? 5 : 3),
    );
    for (let i = 0; i < 4; i++) {
      c.poly(
        tones('#6a4a2a', '#8a5a34', '#a87444', '#c08e5c', '#e0b888', '#ffffff'),
        [
          [50 + i * 22, 40],
          [62 + i * 22, 40],
          [60 + i * 22, 60],
          [52 + i * 22, 60],
        ],
        (x) => (x < 54 + i * 22 ? 4 : 2),
      );
      c.ball(
        i === 1 ? tones('#1a5a34', '#2a9a54', '#3ac46c', '#5be08c', '#a8ffcc', '#ffffff') : STEEL,
        56 + i * 22,
        82,
        4,
        4,
      );
    }
    c.poly(
      tones('#04060c', '#0a0f1c', '#101828', '#182238', '#22304c', '#3a4c70'),
      [
        [60, 100],
        [116, 100],
        [116, 146],
        [60, 146],
      ],
      (_, y) => (y < 104 ? 1 : 2),
    );
    c.poly(
      PAPERCUP,
      [
        [79, 122],
        [97, 122],
        [94, 144],
        [82, 144],
      ],
      (x) => (x < 84 ? 5 : x > 92 ? 2 : 3),
    );
    // önlük: köşesine asılmış
    c.poly(
      tones('#5a5668', '#a49cae', '#c5bdb0', '#f3ede2', '#ffffff', '#ffffff'),
      [
        [128, 2],
        [158, 0],
        [168, 60],
        [172, 132],
        [150, 138],
        [122, 130],
        [126, 56],
      ],
      (x, y) => (x < 131 ? 5 : x > 160 ? 1 : (x + (y >> 4)) % 15 < 3 ? 2 : 3),
      {},
      true,
    );
    c.limb(tones('#5a5668', '#a49cae', '#c5bdb0', '#f3ede2', '#ffffff', '#ffffff'), [
      [134, 6, 2],
      [142, -8, 1.8],
      [152, 4, 2],
    ]);
    c.poly(
      tones('#96212a', '#96212a', '#b83a34', '#d8433a', '#ff8f7c', '#ffffff'),
      [
        [146, 64],
        [150, 64],
        [150, 80],
        [146, 80],
      ],
      () => 3,
    );
  });
const PAPERCUP = tones('#7a7088', '#b8b0c0', '#dcd6e0', '#f6f2f8', '#ffffff', '#ffffff');

/** Murat Bey: [0] koyar, [1] bardak doldu, [2] uzatır (+ akşam bekleyişi 0) */
const POSE = [1, 2, 5] as const;
/** bir kez üretilir, sonraki çay panellerinde hazır durur (~1 MB) */
const M = POSE.map((i) =>
  chunked(
    () => MURAT_INK_FIGURE[`muratf_${i}`](),
    (b) => taller(inked(b, 1, 2, 2), 40),
  ),
);
const CYCLE = 8.2;
export function cayScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    [fx, fy] = who.face,
    solo = id === 'murat',
    get = store(),
    [mx, my] = MURAT_INK_FACE[1],
    lamp = (cx: number, cy: number, ev: boolean, cold: boolean): Light =>
      cold
        ? {
            amb: [0.44, 0.52, 0.76],
            key: { x: cx - 110, y: cy + 20, r: 150, col: [0.8, 1.02, 1.16], k: 0.8 },
            rim: { dx: -1, dy: 0, col: '#a8ecff', k: 0.9, n: 2 },
            back: '#a8ecff',
          }
        : {
            amb: ev ? [0.62, 0.5, 0.64] : [0.76, 0.66, 0.7],
            key: { x: cx, y: cy - 70, r: 210, col: [1.12, 0.98, 0.78], k: 0.85 },
            rim: { dx: 0, dy: -1, col: '#ffd890', k: 0.8, n: 2 },
            back: '#ffc070',
          },
    cook1 = (i: number, ev: boolean) =>
      get(`m${i}${ev}`, () => relight(M[i].get(), lamp(mx + 70, my, ev, false))),
    me = (g: boolean, ev: boolean, cold: boolean) =>
      get(`h${g}${ev}${cold}`, () =>
        who.light(who.figure(g ? 'guard' : 'idle'), lamp(fx - (cold ? 0 : 60), fy, ev, cold)),
      ),
    wall = (ev: boolean, cold: boolean) => get(`w${ev}${cold}`, () => room(ev, cold)),
    shelf = (ev: boolean, cold: boolean) =>
      get(`s${ev}${cold}`, () =>
        relight(
          shelves(),
          cold
            ? { amb: [0.34, 0.4, 0.62] }
            : {
                amb: ev ? [0.5, 0.4, 0.54] : [0.62, 0.54, 0.6],
                key: { x: BULB[0], y: BULB[1], r: 130, col: [1.1, 0.96, 0.74], k: 0.9 },
              },
        ),
      ),
    desk = (ev: boolean, cold: boolean) =>
      get(`d${ev}${cold}`, () =>
        inked(
          relight(
            counter(cold),
            cold
              ? { amb: [0.42, 0.5, 0.74] }
              : {
                  amb: ev ? [0.66, 0.54, 0.66] : [0.84, 0.76, 0.76],
                  key: { x: 150, y: 120, r: 130, col: [1.1, 0.98, 0.82], k: 0.6 },
                },
          ),
        ),
      ),
    oto = () => get('oto', () => inked(relight(machine(), { amb: [0.86, 0.94, 1.08] }))),
    isCold = (o: { id?: string }) => o.id === 'murat',
    // Murat Bey oynanıyorsa ocakta tek kişidir; twist'te makinenin karşısında durur
    guest = (o: { id?: string }) => !solo || isCold(o);
  return {
    first: () => who.lead.length + 5,
    warm: [
      ...who.lead.map((f) => (o: SceneOpts) => guest(o) && f()),
      (o) => wall(!!o.ev, isCold(o)),
      (o) => shelf(!!o.ev, isCold(o)),
      (o) => desk(!!o.ev, isCold(o)),
      (o) => (isCold(o) ? void oto() : M[0].step() || void cook1(0, !!o.ev)),
      (o) => guest(o) && me(false, !!o.ev, isCold(o)),
      (o) => !isCold(o) && (M[1].step() || void cook1(1, !!o.ev)),
      (o) => !isCold(o) && (M[2].step() || void cook1(2, !!o.ev)),
      ...who.rest.map((f) => (o: SceneOpts) => guest(o) && f()),
      (o) => guest(o) && me(true, !!o.ev, isCold(o)),
    ],
    draw(s, t, o) {
      const ev = !!o.ev,
        cold = isCold(o),
        // 17:55 (hafta sonu öncesi son çay): ampul sönük, ocağın alevi yeter
        out = !cold && o.clk === '17:55',
        q = t % CYCLE,
        swing = o.calm ? 0 : Math.sin(t * 1.3) * 2;
      s.copy(wall(ev, cold).px);
      s.blit(shelf(ev, cold), 0, 0);
      // ampul ve konisi: tek ışık
      s.line(INK, [BULB[0], -TOP], [BULB[0] + swing, BULB[1] - 10]).line(
        INK,
        [BULB[0] + 1, -TOP],
        [BULB[0] + 1 + swing, BULB[1] - 10],
      );
      if (out)
        s.rect(hx('#0a0812'), -SIDE, -TOP, SW, PH + TOP + BOT, 0.55).glow(
          hx('#ff9a4a'),
          6,
          130,
          150,
          110,
          0.4,
          5,
        );
      if (!cold && !out) {
        s.glow(hx('#ffc060'), BULB[0] + swing, BULB[1] + 40, 170, 130, 0.3, 5);
        s.glow(hx('#fff0c0'), BULB[0] + swing, BULB[1], 30, 24, 0.7, 3);
      }
      s.rect(INK, BULB[0] - 5 + swing, BULB[1] - 12, 11, 8).rect(
        hx('#8a92aa'),
        BULB[0] - 4 + swing,
        BULB[1] - 11,
        9,
        5,
      );
      for (let v = -5; v <= 7; v++) {
        const w = Math.round(Math.sqrt(49 - v * v));
        s.rect(
          hx(cold ? '#3a4462' : out ? '#5a4a54' : '#fff8dc'),
          BULB[0] - w + swing,
          BULB[1] + v,
          w * 2 + 1,
          1,
        );
      }
      const breath = Math.sin(t * 1.8) > 0 ? 1 : 0;
      if (cold) {
        // yerinde makine var: camı titrek, kimse yok
        s.blit(oto(), 0, 0);
        s.glow(hx('#8fe4ff'), 88, 48, 110, 78, o.calm || t % 3.1 > 0.12 ? 0.3 : 0.1, 4);
        const d = (t * 1.4) % 1;
        if (t % 4 < 2.4) s.rect(hx('#8a5a34'), 87, 106 + d * 14, 2, 3);
        s.blit(me(t % 5 > 3 && who.can('guard'), ev, true), 226 - fx, 62 - fy + breath);
      } else {
        const want = q < 3.6 ? 0 : q < 4.6 ? 1 : 2,
          p = M[want].done() ? want : 0, // pozu hazır değilse çay akmaya devam eder
          X = solo ? 112 : 70;
        // bardağı uzatınca kahraman ona döner
        if (!solo)
          s.blit(me(want === 0 && q > 1.2 && who.can('guard'), ev, false), 228 - fx, 62 - fy + breath);
        const give =
          p === 2 ? Math.round(ease(clamp((q - 4.6) / 0.5)) * 5 - ease(clamp((q - 7.6) / 0.6)) * 5) : 0;
        s.blit(cook1(p, ev), X - mx + give, 60 - my + (p ? 1 - breath : 0));
        // bardaktan buhar kalkar
        const cup: Pt = p === 2 ? [X + 85 + give, 84] : [X + 49, 122];
        wisp(s, cup[0], cup[1], 40, t, 0xffffff, p === 0 ? 0.35 : 0.55);
      }
      s.blit(desk(ev, cold), 0, 0);
      if (!cold) {
        // ocak: mavi alev, demlikten buhar
        for (let i = 0; i < 8; i++)
          s.rect(hx(i % 2 ? '#6fc2ff' : '#3a8af0'), -24 + i * 6, 157 - ((Math.floor(t * 9) + i) % 3), 3, 4);
        for (const x of [220, 249, 278]) wisp(s, x, 140, 22, t + x, 0xffffff, 0.35, 2);
        wisp(s, 39, 90, 40, t * 1.2 + 2, 0xffffff, 0.6, 4);
      }
      s.vignette(hx(cold ? '#060a18' : '#140806'), 0.55);
    },
  };
}
