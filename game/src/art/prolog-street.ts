/**
 * Prolog sahneleri: sokak, plaza vadisi, karanlık (Cenk 2026-12-22; kayıt `prolog-scenes.ts`).
 * `street` yer hizası: su birikintisi sokak lambasını ve kişiyi yansıtır, önden geçen botlar görüntüyü bozar.
 * `levent` metro çıkışından yukarı: kuleler göğü kapatır, güneş iki bina arasında ince şerit; ışık çizgisi hep bir adım
 * önde kaçar. `black` siyah; alarmda yalnız telefon ışığının çizdiği yüz kenarı.
 */
import type { PersonaId } from '../data';
import { tones, type Cel, type Pt } from './cel';
import { seeded, type SceneOpts } from './cutscenes.js';
import { FOOT, castOf, fieldCount, fieldOf } from './prolog-cast';
import {
  BOT,
  INK,
  PH,
  PW,
  SIDE,
  SW,
  Stage,
  TOP,
  blocks,
  celInk,
  clockText,
  hx,
  inked,
  mix,
  rainOn,
  relight,
  span,
  store,
  taller,
  type Light,
  type PrologScene,
} from './prolog-kit';
import { tower } from './prolog-turnike';

const DARK = tones('#0b0d16', '#161926', '#222738', '#30374c', '#475069', '#6e7994'),
  LEATHER = tones('#140e12', '#2a1c20', '#40292a', '#5a3b34', '#7c5644', '#a87c5c'),
  DENIM = tones('#101528', '#1b2440', '#263257', '#344472', '#4b5f94', '#7488ba');

// ================================================================ street
const FLOOR = 100,
  /** kişinin durduğu yer */
  AT: Pt = [150, 126],
  /** birikinti: orta, yarı çaplar */
  POOL = { x: 138, y: 152, rx: 122, ry: 23 };
/** Birikintinin kıyısı: elips, kenarı düzensiz. */
const inPool = (x: number, y: number) => {
  const a = Math.atan2(y - POOL.y, x - POOL.x),
    k = 1 + 0.07 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 9);
  return ((x - POOL.x) / (POOL.rx * k)) ** 2 + ((y - POOL.y) / (POOL.ry * k)) ** 2;
};
const SHOP = { x: 6, w: 96 };
const avenue = (ev: boolean) => {
  const s = new Stage(),
    r = seeded(41);
  s.bands(
    ev
      ? [
          [-TOP, '#120c26'],
          [10, '#2a1a44'],
          [60, '#5a2f58'],
          [FLOOR, '#8a4658'],
        ]
      : [
          [-TOP, '#0a0f26'],
          [10, '#141c40'],
          [60, '#26305e'],
          [FLOOR, '#3a4478'],
        ],
    8,
  );
  const w = {
    lit: ['#ffd27a', '#ffb35a', '#9fc6ff'],
    r,
  } as const;
  blocks(
    s,
    [
      [-20, 46, -34],
      [60, 40, -20],
      [104, 34, 6],
      [140, 48, -44],
      [192, 40, -8],
      [236, 74, -30],
    ],
    FLOOR,
    {
      ...w,
      body: ev ? '#2c1c40' : '#1a2246',
      side: ev ? '#43295a' : '#28335e',
      dark: ev ? '#38244c' : '#222b54',
      k: 0.16,
    },
  );
  // soldaki dükkân: ışığı açık tek yer
  const { x, w: W } = SHOP;
  s.rect(INK, x - 3, 22, W + 6, 80).rect(hx(ev ? '#3a2438' : '#2a2c50'), x - 2, 23, W + 4, 79);
  s.rect(INK, x + 4, 46, W - 8, 50).rect(hx('#ffcf86'), x + 5, 47, W - 10, 48);
  s.rect(hx('#ffe8b8'), x + 5, 47, W - 10, 8).rect(hx('#e09a4c'), x + 5, 86, W - 10, 9);
  // vitrinde raf, bardaklar, tezgâhta sönük siluet
  for (const [y, n] of [
    [63, 7],
    [76, 6],
  ]) {
    s.rect(hx('#9a5c34'), x + 38, y, 48, 2);
    for (let i = 0; i < n; i++)
      s.rect(hx(['#c46a4a', '#6e8a5a', '#d8b890'][i % 3]), x + 40 + i * 7, y - 6 + (i % 2), 4, 6 - (i % 2));
  }
  s.poly(hx('#8a4e30'), [
    [x + 12, 95],
    [x + 12, 76],
    [x + 17, 72],
    [x + 26, 72],
    [x + 31, 76],
    [x + 31, 95],
  ]).rect(hx('#8a4e30'), x + 17, 61, 9, 10);
  s.rect(INK, x + 34, 47, 2, 48);
  // tente: çizgili, dişli
  for (let i = 0; i < 12; i++) {
    const c = hx(i % 2 ? (ev ? '#e8dcd8' : '#cfd4ea') : ev ? '#a03a4c' : '#8a3a5c');
    s.poly(c, [
      [x + 2 + i * 7.7, 32],
      [x + 2 + (i + 1) * 7.7, 32],
      [x - 6 + (i + 1) * 9, 45],
      [x - 6 + i * 9, 45],
    ]).rect(c, x - 6 + i * 9, 45, 9, 3 + (i % 2));
  }
  s.rect(INK, x - 1, 30, W + 2, 2);
  // sağda durak: cam bölme, bank, bekleyen küçük siluetler
  const g = hx(ev ? '#6a5a86' : '#5a6aa0'),
    d = hx(ev ? '#1a1228' : '#10152c');
  s.rect(d, 200, 44, 84, 5).rect(g, 200, 44, 84, 1);
  s.rect(hx(ev ? '#c49ab0' : '#a8c0f0'), 206, 49, 72, 49, 0.16);
  for (const X of [202, 240, 279]) s.rect(d, X, 48, 3, 53).rect(g, X, 48, 1, 52);
  s.rect(d, 210, 86, 62, 3).rect(d, 214, 89, 2, 11).rect(d, 266, 89, 2, 11);
  // zemin: parke, bordür (uzun kadrajda asfalt ve yaya geçidi)
  const fl = hx(ev ? '#3a2a48' : '#27305a'),
    fd = hx(ev ? '#2a1e38' : '#1b2246');
  s.rect(hx(ev ? '#5a4060' : '#3c4a80'), -SIDE, FLOOR, SW, 2).rect(fl, -SIDE, FLOOR + 2, SW, PH - FLOOR + 18);
  for (let i = 0, y = FLOOR + 5; y < PH + 18; i++, y += 3 + i * 1.6) {
    s.rect(fd, -SIDE, y, SW, 1);
    for (let k = -12; k < 13; k++) {
      const X = (q: number) => 144 + (k + (i % 2) * 0.5) * 34 * ((q - 70) / 60);
      s.line(fd, [X(y), y], [X(y + 3 + i * 1.6), y + 3 + i * 1.6]);
    }
  }
  s.rect(hx(ev ? '#6a5070' : '#5264a0'), -SIDE, PH + 18, SW, 3)
    .rect(hx(ev ? '#46324e' : '#36447a'), -SIDE, PH + 21, SW, 9)
    .rect(INK, -SIDE, PH + 30, SW, 2);
  s.rect(hx(ev ? '#1e1628' : '#141a36'), -SIDE, PH + 32, SW, BOT);
  for (let k = 0; k < 5; k++)
    s.poly(hx(ev ? '#8a7a94' : '#8c9ccc'), [
      [-10 + k * 70, PH + 40],
      [22 + k * 70, PH + 40],
      [16 + k * 74, PH + BOT],
      [-24 + k * 74, PH + BOT],
    ]);
  // ıslak zeminde dükkân ışığının uzayan lekesi
  s.glow(hx('#ffc27a'), x + W / 2, FLOOR + 14, 76, 22, 0.42, 4);
  return s.bmp();
};
/** Direk + lamba + kablo; kişinin tepesinde. */
const lampPost = (ev: boolean) =>
  inked(
    relight(
      (() => {
        const s = new Stage();
        s.px.fill(-1);
        const a = hx('#2f3854'),
          b = hx('#56648e');
        s.rect(a, 190, 12, 4, 96).rect(b, 190, 12, 1, 96).rect(a, 187, 100, 10, 9).rect(b, 187, 100, 10, 1);
        s.poly(a, [
          [190, 18],
          [194, 18],
          [186, 5],
          [158, 1],
          [158, 5],
          [183, 9],
        ]);
        s.poly(hx('#46527a'), [
          [140, 2],
          [160, 0],
          [162, 7],
          [138, 9],
        ]).rect(hx('#fff0c0'), 141, 9, 20, 3);
        return s.bmp();
      })(),
      { amb: ev ? [1, 0.86, 1] : [0.9, 0.95, 1.1] },
    ),
  );
const WAITERS: readonly (readonly [number, number, string, string])[] = [
  [218, 0, '#3a2a48', '#241a36'],
  [232, 1, '#30406a', '#1c2648'],
  [257, 2, '#4a3444', '#2c1e30'],
];
/** önden geçen bacak: kot ya da kumaş + bot; kadrajın tepesinden iner, taban y = `LEG` */
const LEG = 292;
const leg = (kind: 0 | 1) => (c: Cel) => {
  const l = c.poly(
    kind ? tones('#12101c', '#231f33', '#332d48', '#474060', '#61587e', '#8a80aa') : DENIM,
    [
      [22, -10],
      [62, -10],
      [54, 120],
      [52, LEG - 22],
      [27, LEG - 22],
      [26, 120],
    ],
    (x, y) => (x < 32 - (y > 120 ? 2 : 0) ? 4 : x > 48 ? 1 : 2),
    {},
    true,
  );
  for (const y of [96, 128, LEG - 44])
    c.crease(l, -1, [
      [30, y],
      [40, y + 5],
      [52, y],
    ]).crease(l, 1, [
      [30, y + 2],
      [40, y + 7],
      [52, y + 2],
    ]);
  c.poly(
    kind ? DARK : LEATHER,
    [
      [26, LEG - (kind ? 26 : 42)],
      [55, LEG - (kind ? 26 : 42)],
      [57, LEG - 12],
      [55, LEG - 3],
      [5, LEG - 3],
      [3, LEG - 11],
      [14, LEG - 17],
      [26, LEG - 22],
    ],
    (x, y) => (y > LEG - 8 ? 1 : x < 22 ? 4 : x > 48 ? 2 : 3),
    {},
    true,
  );
  if (!kind)
    for (const y of [36, 30, 24])
      c.line('#d8c8a8', [
        [27, LEG - y],
        [37, LEG - y + 2],
      ]);
};
export function streetScene(id: PersonaId): PrologScene {
  const get = store(),
    n = fieldCount(id, 'idle'),
    L = (ev: boolean): Light => ({
      amb: ev ? [0.78, 0.64, 0.82] : [0.64, 0.7, 0.98],
      key: { x: 66, y: 20, r: 104, col: [1.24, 1.04, 0.74], k: 0.8 },
      rim: { dx: -1, dy: 0, col: '#ffd9a0', k: 0.6, n: 1 },
    }),
    bg = (ev: boolean) => get(`bg${ev}`, () => avenue(ev)),
    post = (ev: boolean) => get(`p${ev}`, () => lampPost(ev)),
    man = (i: number, ev: boolean) => get(`m${i}${ev}`, () => inked(relight(fieldOf(id, 'idle', i), L(ev)))),
    boot = (k: 0 | 1, ev: boolean) =>
      get(`b${k}${ev}`, () =>
        inked(
          relight(celInk(68, LEG + 2, leg(k)), {
            amb: ev ? [0.72, 0.56, 0.74] : [0.6, 0.66, 0.92],
            rim: { dx: -1, dy: 0, col: ev ? '#ffb27a' : '#ffd9a0', k: 0.7, n: 2 },
          }),
          1,
          3,
          2,
        ),
      );
  return {
    first: () => 2 + n,
    warm: [
      (o) => bg(!!o.ev),
      (o) => post(!!o.ev),
      ...Array.from({ length: n }, (_, i) => (o: SceneOpts) => man(i, !!o.ev)),
      (o) => boot(0, !!o.ev),
      (o) => boot(1, !!o.ev),
    ],
    draw(s, t, o) {
      const ev = !!o.ev,
        rain = o.wx === 'rain';
      s.copy(bg(ev).px);
      // bekleyenler: biri telefonuna bakar, biri ağırlığını değiştirir
      for (const [x, k, c, d] of WAITERS) {
        const sway = k === 1 ? Math.round(Math.sin(t * 0.9)) : 0,
          y = 101;
        s.rect(INK, x - 5 + sway, y - 28, 11, 18).rect(hx(c), x - 4 + sway, y - 27, 9, 17);
        s.rect(INK, x - 4, y - 11, 9, 11)
          .rect(hx(d), x - 3, y - 11, 3, 10)
          .rect(hx(d), x + 1, y - 11, 3, 10);
        s.rect(INK, x - 3 + sway, y - 36, 8, 9)
          .rect(hx('#8a6a68'), x - 2 + sway, y - 35, 6, 7)
          .rect(hx(d), x - 2 + sway, y - 35, 6, 3);
        if (k === 0) {
          const on = Math.floor(t * 1.7) % 5 !== 0;
          s.rect(hx(on ? '#cfeaff' : '#6a86b0'), x - 7, y - 24, 3, 4);
          if (on) s.glow(hx('#9fd4ff'), x - 3, y - 29, 11, 11, 0.35, 2);
        }
      }
      // ışık konisi, yerdeki havuz; lamba ara sıra göz kırpar
      const q = t % 6.3,
        on = o.calm || !(q > 5.2 && q < 5.28) || q > 5.5 ? 1 : 0.35;
      s.poly(
        hx('#ffcf7a'),
        [
          [141, 12],
          [161, 12],
          [206, 126],
          [92, 126],
        ],
        0.17 * on,
      ).poly(
        hx('#ffe6a8'),
        [
          [145, 12],
          [157, 12],
          [180, 126],
          [118, 126],
        ],
        0.14 * on,
      );
      s.glow(hx('#ffd27a'), 150, 124, 74, 15, 0.45 * on, 4);
      s.blit(post(ev), 0, 0);
      if (on < 1) s.rect(hx('#8a7a5a'), 141, 9, 20, 3);
      else s.glow(hx('#ffeebb'), 151, 10, 22, 13, 0.5, 3);
      // gölge ve kişi
      s.glow(INK, AT[0] + 4, AT[1] - 1, 26, 4, 0.7, 1);
      s.blit(man(Math.floor(t * 3) % n, ev), AT[0] - FOOT[0], AT[1] - FOOT[1]);
      // önden geçen bacaklar: 6 sn'de bir, sağdan sola; bastığı an halka
      const T = 6.2,
        ph = (t + 4.4) % T,
        kind = (Math.floor((t + 4.4) / T) % 2) as 0 | 1,
        X = 350 - ph * 190,
        step = (u: number) => {
          const p = ph * 1.55 + u;
          return { up: Math.max(0, Math.sin(p * Math.PI * 2)) * 12, dx: Math.cos(p * Math.PI * 2) * 38 };
        },
        walking = !o.calm && X > -130;
      // birikinti: sahnenin gerçek yansıması (aynalanır, dalgalanır, koyulaşır)
      const tint = hx(ev ? '#3a2448' : '#1c2858'),
        hit = walking && X < 210 && X > 20 ? 1 : 0,
        rip = (x: number, y: number) => {
          const d = Math.hypot(x - X - 40, (y - 158) * 3.4);
          return hit ? Math.round(Math.sin(d * 0.24 - t * 13) * Math.max(0, 1 - d / 110) * 5) : 0;
        };
      s.each(
        (c, x, y) => {
          if (y < POOL.y - POOL.ry * 1.15 || y > POOL.y + POOL.ry * 1.15) return c;
          const e = inPool(x, y);
          if (e > 1) return c;
          if (e > 0.94) return mix(c, hx(ev ? '#d8a0a0' : '#9ab4f0'), y < POOL.y ? 0.25 : 0.6);
          const sy = Math.round(AT[1] - (y - AT[1]) * 1.75) - 1,
            sx = x + Math.round(Math.sin(y * 0.55 + t * 2.6) * (0.6 + (y - 128) * 0.03)) + rip(x, y),
            i = Stage.at(Math.max(-SIDE, Math.min(PW + SIDE - 1, sx)), Math.max(-TOP, sy));
          return mix(s.px[i], tint, 0.3);
        },
        [-SIDE, 124, PW + SIDE, 182],
      );
      if (rain)
        for (let i = 0; i < 9; i++) {
          const k = (t * 1.3 + i * 0.37) % 1,
            x = POOL.x - 90 + ((i * 53 + Math.floor(t * 1.3 + i * 0.37) * 31) % 180),
            y = POOL.y - 12 + ((i * 17) % 24);
          s.rect(hx('#c8d8ff'), x - k * 7, y, 3 + k * 2, 1, 1 - k).rect(
            hx('#c8d8ff'),
            x + k * 7 - 2,
            y,
            3 + k * 2,
            1,
            1 - k,
          );
        }
      if (walking)
        for (const u of [0.5, 0]) {
          const { up, dx } = step(u);
          s.blit(boot(kind, ev), X + dx + (u ? 10 : 0), 202 - LEG - up - (u ? 9 : 0));
        }
      if (rain) rainOn(s, t);
      s.vignette(hx(ev ? '#0c0616' : '#050818'), 0.55);
    },
  };
}

// ================================================================ levent
/** kaçış noktası: kadrajın tepesinin üstünde, ortada */
const VP: Pt = [146, -190];
const canyon = (ev: boolean) => {
  const s = new Stage();
  s.bands(
    ev
      ? [
          [-TOP, '#0e0a26'],
          [20, '#2a1746'],
          [90, '#6a3058'],
          [150, '#c05a50'],
        ]
      : [
          [-TOP, '#5a9ad8'],
          [20, '#8cc0ea'],
          [90, '#ffdca4'],
          [150, '#ffc070'],
        ],
    8,
  );
  const c = ev
      ? { a: '#2e2148', b: '#6a3a62', frame: '#1c1432', lit: '#ffcf78', litK: 0.42 }
      : { a: '#33527e', b: '#7ea8cc', frame: '#22395e', lit: '#cfe6f6', litK: 0.12 },
    sideC = ev ? '#18102a' : '#1c3254';
  // arka iki kule, aralarında ince şerit (güneş); öndekiler iki yandan kapatır
  tower(s, 92, 139, 146, -70, 4, { ...c, a: ev ? '#3a2a56' : '#4a6e9a', seed: 3, vp: VP });
  tower(s, 153, 200, 146, -40, 4, { ...c, a: ev ? '#3a2a56' : '#4a6e9a', seed: 8, vp: VP });
  tower(s, -70, 92, 156, -78, 8, { ...c, seed: 5, side: 16, sideC, vp: VP });
  tower(s, 206, 372, 156, -78, 8, {
    ...c,
    a: ev ? '#281c40' : '#2a466e',
    seed: 12,
    side: -18,
    sideC,
    vp: VP,
  });
  // giriş saçakları
  for (const [a, b, d] of [
    [-SIDE, 94, 1],
    [204, PW + SIDE, -1],
  ]) {
    s.rect(hx(ev ? '#1a1230' : '#1c2f50'), a, 118, b - a, 6).rect(
      hx(ev ? '#5a3c6a' : '#7ea2c8'),
      a,
      118,
      b - a,
      1,
    );
    s.rect(hx(ev ? '#ffc878' : '#dcecf8'), a + (d > 0 ? 0 : 8), 124, b - a - 8, 26);
    for (let x = a + 8; x < b - 4; x += 18) s.rect(hx(ev ? '#1a1230' : '#22395e'), x, 124, 2, 26);
  }
  // zemin
  s.bands(
    ev
      ? [
          [146, '#4a3048'],
          [PH + BOT, '#1c1226'],
        ]
      : [
          [146, '#6a86a8'],
          [PH + BOT, '#30486e'],
        ],
    6,
  );
  if (!ev) {
    // güneş: iki binanın arasında ince, kör edici bir şerit
    s.poly(hx('#ffe9a0'), [
      [139, 146],
      [153, 146],
      [150.4, -30],
      [142.6, -30],
    ]).poly(hx('#fffbe0'), [
      [142, 146],
      [150, 146],
      [148.4, 0],
      [144.6, 0],
    ]);
    s.glow(hx('#fff0b0'), 146, 92, 40, 62, 0.5, 4);
  }
  return s.bmp();
};
/** Metro çıkışı: basamaklar, tırabzan (uzun kadrajın altı) */
const stairs = (ev: boolean) => {
  const s = new Stage();
  s.px.fill(-1);
  const T = ev ? ['#6a4a5e', '#4a3348', '#2c1e32'] : ['#a8bcd2', '#7188a6', '#4a607e'];
  for (let i = 0, y = 166; y < PH + BOT; i++) {
    const h = 7 + i * 2.2;
    s.rect(hx(T[0]), -SIDE, y, SW, 3)
      .rect(hx(T[1]), -SIDE, y + 3, SW, h - 3)
      .rect(hx(T[2]), -SIDE, y + h - 1, SW, 1);
    y += h;
  }
  for (const [x, z] of [
    [58, -34],
    [230, 322],
  ]) {
    const w = (z - x) * 0.14;
    s.poly(INK, [
      [x - 3, 142],
      [x + 3, 142],
      [z + w + 6, PH + BOT],
      [z + w - 12, PH + BOT],
    ]).poly(hx(ev ? '#8a7296' : '#c8d6e6'), [
      [x - 1, 143],
      [x + 2, 143],
      [z + w + 3, PH + BOT],
      [z + w - 8, PH + BOT],
    ]);
  }
  return s.bmp();
};
/** merdivenden çıkan sırt (karaltı): baş + omuz + çanta */
const backHead = (k: number) => (c: Cel) => {
  const T = [
    tones('#0c1020', '#161c34', '#1f2848', '#2b375f', '#3e4e7e', '#6478ac'),
    tones('#140f1c', '#231a30', '#342746', '#46365e', '#5f4c7c', '#8a74a8'),
  ][k % 2];
  c.poly(
    T,
    [
      [2, 96],
      [6, 54],
      [22, 42],
      [54, 42],
      [70, 54],
      [74, 96],
    ],
    (x) => (x < 16 ? 4 : x > 58 ? 2 : 3),
    {},
    true,
  );
  c.limb(T, [
    [38, 40, 7],
    [38, 48, 9],
  ]);
  c.ball(k % 2 ? LEATHER : DARK, 38, 23, 17, 19);
  if (k === 2) c.ball(DARK, 38, 3, 7, 6);
  const b = c.poly(
    k % 2 ? DENIM : LEATHER,
    [
      [20, 58],
      [56, 58],
      [58, 98],
      [18, 98],
    ],
    (x, y) => (y < 63 ? 4 : x > 50 ? 2 : 3),
    {},
    true,
  );
  c.crease(b, -1, [
    [22, 76],
    [38, 79],
    [54, 76],
  ]);
};
export function leventScene(id: PersonaId): PrologScene {
  const get = store(),
    n = fieldCount(id, 'walk'),
    bg = (ev: boolean) => get(`bg${ev}`, () => canyon(ev)),
    st = (ev: boolean) => get(`st${ev}`, () => stairs(ev)),
    man = (i: number, ev: boolean) =>
      get(`m${i}${ev}`, () =>
        inked(
          relight(fieldOf(id, 'walk', i), {
            // plazanın gölgesinde: serin ve koyu; ışık şeridi yalnız yan kenarda
            amb: ev ? [0.76, 0.6, 0.82] : [0.66, 0.76, 0.96],
            rim: { dx: 1, dy: -1, col: ev ? '#ff9a6a' : '#fff0b0', k: 0.8, n: 1 },
          }),
        ),
      ),
    head = (k: number, ev: boolean) =>
      get(`h${k}${ev}`, () =>
        inked(
          relight(celInk(78, 98, backHead(k)), {
            amb: ev ? [0.8, 0.66, 0.86] : [0.78, 0.86, 1.05],
            rim: { dx: 0, dy: -1, col: ev ? '#ff9a6a' : '#cfe4ff', k: 0.6, n: 1 },
          }),
        ),
      );
  return {
    first: () => 2 + n + 3,
    warm: [
      (o) => bg(!!o.ev),
      (o) => st(!!o.ev),
      ...Array.from({ length: n }, (_, i) => (o: SceneOpts) => man(i, !!o.ev)),
      ...[0, 1, 2].map((k) => (o: SceneOpts) => head(k, !!o.ev)),
    ],
    draw(s, t, o) {
      const ev = !!o.ev,
        rain = o.wx === 'rain',
        X = 122,
        Y = 158;
      s.copy(bg(ev).px);
      // yer: karo derzleri yürüyüşle kayar
      const sl = hx(ev ? '#33203a' : '#4a6488');
      s.rect(sl, -SIDE, 150, SW, 1).rect(sl, -SIDE, 157, SW, 1);
      for (let k = -2; k < 12; k++) {
        const x = k * 34 - ((t * 26) % 34);
        s.line(sl, [x, 146], [x - (146 - x) * 0.16, 166]);
      }
      // ışık çizgisi: hep bir adım önde
      if (!ev && !rain) {
        const run = 34 + Math.sin(t * 1.3) * 3 + span(t % 5, 3.4, 3.8) * 10 - span(t % 5, 4.4, 5) * 10,
          x = X + run;
        s.poly(hx('#ffe08a'), [
          [x, 146],
          [x + 12, 146],
          [x + 20, 166],
          [x + 3, 166],
        ]).poly(hx('#fff6cc'), [
          [x + 4, 146],
          [x + 9, 146],
          [x + 15, 166],
          [x + 8, 166],
        ]);
        s.glow(hx('#ffe9a0'), x + 9, 154, 26, 12, 0.35, 3);
      }
      if (ev) {
        // tepe lambaları sırayla
        for (const [x, y, k] of [
          [118, -48, 0],
          [176, -34, 1],
        ])
          if (Math.floor(t * 1.2 + k) % 2)
            s.rect(hx('#ff5a5a'), x, y, 3, 3).glow(hx('#ff5a5a'), x + 1, y + 1, 12, 12, 0.4, 2);
      }
      // gökyüzünden geçen tek kuş sürüsü
      const bx = ((t * 16) % 380) - 40;
      for (let i = 0; i < 4; i++) {
        const f = Math.floor(t * 6 + i) % 2,
          x = bx - i * 9,
          y = -40 + i * 4 + Math.sin(t + i) * 2;
        s.rect(INK, x, y + f, 2, 1)
          .rect(INK, x + 2, y + 1, 2, 1)
          .rect(INK, x + 4, y + f, 2, 1);
      }
      s.glow(INK, X + 2, Y, 26, 4, 0.6, 1);
      s.blit(man(Math.floor(t * 7) % n, ev), X - FOOT[0], Y - FOOT[1]);
      s.blit(st(ev), 0, 0);
      // merdivenden çıkanlar: üç sırt, adım adım yükselir
      for (const [k, x, y, v] of [
        [0, 12, 150, 0.5],
        [1, 196, 158, 0.62],
        [2, 100, 182, 0.44],
      ]) {
        const p = t * v * 2.2 + k * 0.4,
          bob = Math.abs(Math.sin(p * Math.PI)) * 3;
        s.blit(head(k, ev), x + Math.sin(p * Math.PI) * 1.4, y - bob);
      }
      if (rain) rainOn(s, t);
      if (!ev && !rain) s.glow(hx('#fff4c8'), 146, 60, 60, 90, 0.12 + Math.sin(t * 1.7) * 0.03, 3);
      s.vignette(hx(ev ? '#0a0614' : '#10203c'), 0.45);
    },
  };
}

// ================================================================ black
export function blackScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    get = store(),
    [fx, fy] = who.face,
    face = (shut: boolean) =>
      get(`f${shut}`, () => {
        // yalnız telefon ışığı: alttan mavi, geri kalan karanlıkta
        const b = who.light(taller(who.bust(2, shut), 90), {
          amb: [0.03, 0.035, 0.07],
          key: { x: fx - 34, y: fy + 74, r: 96, col: [0.44, 0.66, 0.96], k: 1 },
          rim: { dx: -1, dy: 0, col: '#7fc4ff', k: 0.85, n: 2 },
          back: '#1c2c50',
        });
        return b;
      });
  return {
    warm: [
      ...who.warm.map((f) => (o: SceneOpts) => !!o.alarm && f()),
      (o) => !!o.alarm && face(true),
      (o) => !!o.alarm && face(false),
    ],
    draw(s, t, o) {
      s.each(() => 0x000000);
      if (!o.alarm || t < 1.2) return;
      const u = t - 1.2,
        on = o.calm || Math.floor(u * 4) % 2 === 0,
        open = u > 1.5;
      if (on)
        // telefonun altı karanlığa karışır (basamaklı)
        s.blit(face(!open), 144 - fx, 74 - fy).each(
          (c, _, y) => mix(c, 0, 1 - (1 - Math.min(8, ((y - 158) >> 3) + 1) / 8) ** 2),
          [-SIDE, 158, PW + SIDE, PH + BOT],
        );
      // telefon: önde, ekranı kameraya dönük
      const sh = o.calm ? 0 : Math.floor(t * 24) % 2,
        x = 96 + sh,
        y = 132;
      s.rect(INK, x - 3, y - 3, 90, 60).rect(hx('#1a2036'), x - 2, y - 2, 88, 58);
      s.rect(hx(on ? '#6fc2ff' : '#16243c'), x + 2, y + 2, 80, 50);
      if (on) s.rect(hx('#a8dcff'), x + 2, y + 2, 80, 3).glow(hx('#4a9ae8'), x + 42, y + 10, 96, 60, 0.2, 4);
      clockText(s, '05:40', x + 13, y + 9, 11, 16, 3, hx(on ? '#0b1a34' : '#27406a'));
    },
  };
}
