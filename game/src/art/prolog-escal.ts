/**
 * Yürüyen merdiven (Cenk 2026-12-22; kayıt `prolog-scenes.ts`): dibinden yukarı. Sağda kıpırdamayan sırtlar, solda tek
 * boş şerit, kişi arada, yüzü bize dönük. Sabah ARIZALI: basamaklar durur, tabela göz kırpar. Akşam ÇALIŞIYOR: basamaklar
 * ve herkes yukarı akar, o aşağı inmeye çalışır; hep aynı yerdedir.
 */
import type { PersonaId } from '../data';
import { tones, type Cel, type Pt, type Tones } from './cel';
import { ptext, type SceneOpts } from './cutscenes.js';
import { castOf } from './prolog-cast';
import { COATS } from './prolog-crowd';
import {
  BOT,
  INK,
  PH,
  SIDE,
  SW,
  Stage,
  TOP,
  celInk,
  cel,
  hx,
  inked,
  lazy,
  relight,
  store,
  type Light,
  type PrologScene,
} from './prolog-kit';

const HAIR: readonly Tones[] = [
    tones('#0e0d14', '#1a1924', '#262534', '#353449', '#4c4b66', '#6e6c8c'),
    tones('#24150e', '#3b241a', '#513325', '#6b4632', '#8a6047', '#ad8262'),
    tones('#3a3d46', '#5d616d', '#7c818e', '#9da2ae', '#bfc3cc', '#dfe2e8'),
  ],
  SKIN = tones('#6e4638', '#c78d6e', '#dfae8b', '#efc39e', '#fbdcbc', '#fff0dc');
/** kaçış noktası ve basamak kenarları: sol tırabzan, şerit çizgisi, sağ tırabzan (taban y = 162) */
const VP: Pt = [128, 6],
  BASE = PH,
  LANE = [6, 262] as const;
const px = (x: number, y: number) => VP[0] + ((x - VP[0]) * (y - VP[1])) / (BASE - VP[1]);

const hall = (ev: boolean) => {
  const s = new Stage(),
    wall = ev ? ['#2a2140', '#3a2e54', '#4d3f6c'] : ['#28324e', '#364364', '#4a5a80'];
  // tünel: tavan, iki yan duvar (fayans derzleri kaçış noktasına)
  s.rect(hx(wall[0]), -SIDE, -TOP, SW, TOP + PH + BOT);
  const Q = (x: number, y: number, k: number): Pt => [VP[0] + (x - VP[0]) * k, VP[1] + (y - VP[1]) * k];
  const C: Pt[] = [
    [-60, -110],
    [330, -110],
    [330, 250],
    [-60, 250],
  ];
  s.poly(hx(wall[1]), [C[0], C[3], Q(...C[3], 0.16), Q(...C[0], 0.16)]);
  s.poly(hx(wall[1]), [C[1], C[2], Q(...C[2], 0.16), Q(...C[1], 0.16)]);
  s.poly(hx(wall[0]), [C[0], C[1], Q(...C[1], 0.16), Q(...C[0], 0.16)]);
  for (let i = 0; i < 9; i++) {
    const k = 0.18 * 1.27 ** i,
      a = Q(...C[0], k),
      b = Q(...C[3], k),
      c = Q(...C[1], k),
      d = Q(...C[2], k);
    s.line(hx(wall[0]), a, b)
      .line(hx(wall[0]), c, d)
      .line(hx(ev ? '#1c1630' : '#1c2540'), a, c);
  }
  for (const y of [-60, -20, 20, 60, 100, 140, 190])
    s.line(hx(wall[0]), [-60, y], Q(-60, y, 0.16)).line(hx(wall[0]), [330, y], Q(330, y, 0.16));
  // tavanda iki sıra floresan, kaçışa doğru incelir
  for (const [a, b] of [
    [70, 104],
    [152, 186],
  ])
    for (const [n, f] of [
      [0.98, 0.72],
      [0.64, 0.46],
      [0.41, 0.3],
      [0.27, 0.2],
    ])
      s.poly(hx(ev ? '#ffdcb0' : '#eef6ff'), [Q(a, -110, n), Q(b, -110, n), Q(b, -110, f), Q(a, -110, f)]);
  // üst çıkışın ışığı: tek parlak yer
  const E = [Q(-60, -110, 0.17), Q(330, -110, 0.17), Q(330, 250, 0.17), Q(-60, 250, 0.17)];
  s.poly(hx(ev ? '#ff9a5c' : '#fff0c8'), E);
  s.glow(hx(ev ? '#ff9a5c' : '#fff0c8'), VP[0], VP[1] + 8, 74, 50, 0.45, 4);
  // yan duvarlarda çerçeveli panolar (yazısız: dağ, güneş, gülen dişler yok)
  for (const [x, k0, k1, c1, c2] of [
    [-60, 0.52, 0.72, '#c46a5a', '#f0c070'],
    [-60, 0.86, 1.24, '#4a86a8', '#a8dcd0'],
    [330, 0.4, 0.54, '#6a8a5a', '#d8e0a0'],
  ] as const) {
    const p = (y: number, k: number) => Q(x, y, k);
    s.poly(INK, [p(-34, k0), p(-34, k1), p(64, k1), p(64, k0)]);
    s.poly(hx(c1), [p(-28, k0 + 0.015), p(-28, k1 - 0.02), p(58, k1 - 0.02), p(58, k0 + 0.015)]);
    s.poly(hx(c2), [
      p(30, k0 + 0.015),
      p(6, (k0 + k1) / 2),
      p(30, k1 - 0.02),
      p(58, k1 - 0.02),
      p(58, k0 + 0.015),
    ]);
  }
  return s.bmp();
};
/** Tırabzanlar ve yan paneller (basamakların iki yanı) */
const rails = (ev: boolean) => {
  const s = new Stage();
  s.px.fill(-1);
  const bot = PH + BOT;
  for (const [x, d] of [
    [LANE[0], -1],
    [LANE[1], 1],
  ]) {
    const Y0 = 24,
      P = (o: number, y: number): Pt => [
        px(x + o * d, y),
        y - (o > 4 ? 46 * ((y - VP[1]) / (BASE - VP[1])) : 0),
      ];
    s.poly(hx(ev ? '#54406e' : '#5a6c92'), [P(0, Y0), P(0, bot), P(26, bot + 60), P(26, Y0)]);
    s.poly(hx(ev ? '#6e5688' : '#7e92ba'), [P(3, Y0), P(3, bot), P(8, bot + 60), P(8, Y0)]);
    // siyah kauçuk bant
    s.poly(INK, [P(18, Y0), P(18, bot + 60), P(36, bot + 60), P(36, Y0)]);
    s.poly(hx(ev ? '#3a3050' : '#38425e'), [P(20, Y0), P(20, bot + 60), P(27, bot + 60), P(27, Y0)]);
  }
  return s.bmp();
};
/** Arkadan yolcu: `k` boy; saç, kulaklar, palto, çanta askısı. */
export const back = (k: number, hair: number, coat: keyof typeof COATS, kind: 0 | 1 | 2) => (c: Cel) => {
  const q = (n: number) => n * k,
    T = COATS[coat],
    H = HAIR[hair];
  const b = c.poly(
    T,
    (
      [
        [2, 200],
        [4, 76],
        [12, 60],
        [32, 52],
        [60, 52],
        [80, 60],
        [88, 76],
        [90, 200],
      ] as Pt[]
    ).map(([x, y]): Pt => [q(x), q(y)]),
    (x) => (x < q(14) ? 4 : x > q(76) ? 1 : x > q(60) ? 2 : 3),
    {},
    true,
  );
  c.crease(b, -1, [
    [q(46), q(66)],
    [q(47), q(120)],
    [q(46), q(196)],
  ])
    .crease(b, -1, [
      [q(18), q(80)],
      [q(22), q(130)],
    ])
    .crease(b, -1, [
      [q(74), q(80)],
      [q(70), q(130)],
    ]);
  c.limb(SKIN, [
    [q(46), q(44), q(9)],
    [q(46), q(56), q(11)],
  ]);
  // yaka
  c.poly(
    T,
    (
      [
        [28, 50],
        [64, 50],
        [68, 62],
        [24, 62],
      ] as Pt[]
    ).map(([x, y]): Pt => [q(x), q(y)]),
    (_, y) => (y < q(53) ? 5 : 4),
    {},
    true,
  );
  if (kind !== 1) for (const x of [25, 67]) c.ball(SKIN, q(x), q(30), q(4), q(6));
  c.ball(H, q(46), q(26), q(21), q(24));
  if (kind === 1)
    c.poly(
      H,
      (
        [
          [25, 24],
          [67, 24],
          [72, 60],
          [64, 72],
          [28, 72],
          [20, 60],
        ] as Pt[]
      ).map(([x, y]): Pt => [q(x), q(y)]),
      (x) => (x < q(34) ? 4 : x > q(58) ? 1 : 2),
      {},
      true,
    );
  if (kind === 2) {
    // sırt çantası
    const g = c.poly(
      COATS[coat === 'black' ? 'olive' : 'black'],
      (
        [
          [22, 74],
          [70, 74],
          [74, 150],
          [18, 150],
        ] as Pt[]
      ).map(([x, y]): Pt => [q(x), q(y)]),
      (x, y) => (y < q(79) ? 5 : x > q(64) ? 2 : 3),
      {},
      true,
    );
    c.crease(g, -1, [
      [q(24), q(108)],
      [q(46), q(112)],
      [q(68), q(108)],
    ]);
  }
};
/** sağ şeritte duranlar, arkadan öne: [boy, saç, palto, tip, x, taban y (baş üstü)] */
const RIGHT: readonly (readonly [number, number, keyof typeof COATS, 0 | 1 | 2, number, number])[] = [
  [0.3, 0, 'grey', 0, 134, 22],
  [0.42, 1, 'camel', 1, 140, 28],
  [0.62, 2, 'navy', 0, 151, 34],
  [0.9, 0, 'wine', 2, 172, 50],
  [1.35, 1, 'black', 0, 196, 92],
];
const SIGN = { x: 82, y: 1, w: 92, h: 20 };

export function escalScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    [fx] = who.face,
    get = store(),
    bg = (ev: boolean) => get(`bg${ev}`, () => hall(ev)),
    side = (ev: boolean) => get(`r${ev}`, () => rails(ev)),
    L = (ev: boolean): Light => ({
      amb: ev ? [0.86, 0.72, 0.88] : [0.84, 0.88, 1.02],
      rim: { dx: 0, dy: -1, col: ev ? '#ffb27a' : '#fff2cc', k: 0.8, n: 2 },
      back: ev ? '#ff9a5c' : '#fff0c8',
    }),
    man = (p: 'idle' | 'guard', ev: boolean) => get(`h${p}${ev}`, () => who.light(who.figure(p), L(ev))),
    row = (i: number, ev: boolean) =>
      get(`b${i}${ev}`, () => {
        const [k, h, c, kind] = RIGHT[i],
          far = Math.min(1, 0.55 + k * 0.42);
        return inked(
          relight((k > 0.8 ? celInk : cel)(Math.ceil(92 * k), Math.ceil(200 * k), back(k, h, c, kind)), {
            amb: (ev ? [0.86, 0.7, 0.86] : [0.82, 0.88, 1.04]).map((v) => v * far) as [
              number,
              number,
              number,
            ],
            rim: { dx: -1, dy: -1, col: ev ? '#ffb27a' : '#dcecff', k: 0.6, n: k > 0.6 ? 2 : 1 },
          }),
          1,
          k > 0.8 ? 2 : 1,
          k > 0.8 ? 2 : 1,
        );
      }),
    plate = lazy(() => {
      const s = new Stage();
      s.px.fill(-1);
      const { x, y, w, h } = SIGN;
      for (const X of [x + 10, x + w - 13])
        s.rect(INK, X, -TOP, 3, y + TOP).rect(hx('#5a6684'), X, -TOP, 1, y + TOP);
      s.rect(INK, x - 2, y - 2, w + 4, h + 5)
        .rect(hx('#c99a1c'), x, y, w, h + 1)
        .rect(hx('#ffd84d'), x, y, w, h - 2);
      s.rect(hx('#fff0a0'), x, y, w, 2);
      return s.bmp();
    });
  const word = (s: Stage, w: string) => {
    const g = {
      fillStyle: '',
      fillRect: (a: number, b: number, c: number, d: number) => void s.rect(hx('#1b1724'), a, b, c, d),
    } as unknown as CanvasRenderingContext2D;
    ptext(g, w, SIGN.x + (w.length === 7 ? 18 : 10), SIGN.y + 5, '#1b1724', 2);
  };
  return {
    first: () => who.warm.length + 4 + RIGHT.length,
    warm: [
      ...who.warm,
      (o) => bg(!!o.ev),
      (o) => side(!!o.ev),
      () => plate(),
      (o) => man('idle', !!o.ev),
      ...RIGHT.map((_, i) => (o: SceneOpts) => row(i, !!o.ev)),
      (o) => man('guard', !!o.ev),
    ],
    draw(s, t, o) {
      const ev = !!o.ev,
        run = ev && !o.calm,
        c = ev ? ['#c0a6cc', '#8a7098', '#3a2c4c', '#241a34'] : ['#d4deee', '#94a4c0', '#3c4a68', '#222c44'];
      s.copy(bg(ev).px);
      // basamaklar: yukarı doğru sıkışır; akşam yukarı akar
      const ph = run ? (t * 0.9) % 1 : 0;
      for (let i = 0; i < 26; i++) {
        const y = VP[1] + 16 * 1.155 ** (i - ph),
          y2 = VP[1] + 16 * 1.155 ** (i + 1 - ph);
        if (y > PH + BOT || y2 < 26) continue;
        const a = px(LANE[0], y),
          b = px(LANE[1], y),
          a2 = px(LANE[0], y2),
          b2 = px(LANE[1], y2),
          m = y + (y2 - y) * 0.42;
        s.poly(hx(c[2]), [
          [a, y],
          [b, y],
          [b2, y2],
          [a2, y2],
        ]);
        s.poly(hx(c[1]), [
          [a, y],
          [b, y],
          [px(LANE[1], m), m],
          [px(LANE[0], m), m],
        ]);
        s.rect(hx(c[0]), a, y, b - a, Math.max(1, (y2 - y) * 0.12));
        // basamağın dişleri
        if (y2 - y > 5)
          for (let k = 1; k < 24; k++) {
            const X = LANE[0] + ((LANE[1] - LANE[0]) * k) / 24;
            s.line(hx(c[3]), [px(X, m + 1), m + 1], [px(X, y2 - 1), y2 - 1]);
          }
      }
      s.blit(side(ev), 0, 0);
      // sağdakiler: kıpırdamadan dururlar, yalnız merdivenin titremesi
      const jig = run ? Math.round(Math.sin(t * 13) * 0.6) : 0;
      for (let i = 0; i < 4; i++) {
        const [, , , , x, y] = RIGHT[i];
        s.blit(row(i, ev), x, y + (i % 2 ? jig : 0));
      }
      // tabela: arızalıyken göz kırpar
      s.blit(plate(), 0, 0);
      word(s, ev ? 'ÇALIŞIYOR' : 'ARIZALI');
      if (!ev && !o.calm && Math.floor(t * 1.4) % 4 === 3)
        s.rect(INK, SIGN.x, SIGN.y, SIGN.w, SIGN.h - 2, 0.55);
      // kişi: sabah durur ve bir oflar; akşam üç basamak iner, merdiven onu geri çıkarır
      const q = t % 2.4,
        off = run
          ? q < 1.5
            ? -7 + (q / 1.5) * 13 + Math.abs(Math.sin(q * 6.3)) * -3
            : 6 - ((q - 1.5) / 0.9) * 13
          : 0,
        sigh = ev ? 0 : Math.sin(t * 1.5) * 1.2 - (t % 4.6 > 3.2 && t % 4.6 < 3.8 ? 2 : 0);
      s.blit(
        man(!ev && t % 4.6 > 2.6 ? 'guard' : 'idle', ev),
        98 - fx,
        26 - who.top + Math.round(off + sigh),
      );
      // en öndeki sırt: kadrajın sağ altını kapatır
      const [, , , , X, Y] = RIGHT[4];
      s.blit(row(4, ev), X, Y + jig);
      s.vignette(hx(ev ? '#0c0616' : '#0a1024'), 0.5);
    },
  };
}
