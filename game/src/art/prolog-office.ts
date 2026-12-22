/**
 * Ofis masası sahneleri (Cenk 2026-12-22 ikinci tur). `office`: karanlık katta tek ışık ekranlar; kimse kıpırdamadığı
 * için hareket sensörü tavan lambasını söndürür, biri isteksizce kol sallar, lamba geri gelir. `inbox`: yüzü yalnız
 * ekran boyar; zarflar monitörden uçup gelen kutusu kulesine konar, sayaç artar. `bedoMail`: bu kez ekrandan BEDO'nun
 * kolu çıkar, zarfları tek tek o alır; konfeti yağar.
 */
import type { PersonaId } from '../data';
import { tones, type Cel, type Pt } from './cel';
import { seeded } from './cutscenes.js';
import { castOf } from './prolog-cast';
import type { Commuter } from './prolog-crowd';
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
  clamp,
  ease,
  fullInk,
  hx,
  inked,
  lazy,
  relight,
  store,
  type Light,
  type PrologScene,
} from './prolog-kit';
import { board, envelope, monitorBack, person, sign } from './prolog-set';

const SCREEN = '#8fe0ff',
  LAMINATE = tones('#141826', '#2a3148', '#38425e', '#4c5878', '#6c7aa0', '#9cacd0');
/** Gece/sabah penceresi: şehir, aşağıda kalan ışıklar (24. kat) */
const windows = (ev: boolean) => {
  const s = new Stage(),
    r = seeded(9);
  s.rect(hx(ev ? '#141428' : '#1c2440'), -SIDE, -TOP, SW, PH + TOP + BOT);
  // asma tavan: karolar kaçışa daralır
  for (let j = 0, y = -TOP; j < 7; j++) {
    s.rect(hx(ev ? '#1e1f38' : '#28335a'), -SIDE, y, SW, 1);
    y += 13 - j * 1.4;
  }
  for (let i = -6; i <= 6; i++)
    s.line(hx(ev ? '#1e1f38' : '#28335a'), [144 + i * 46, -TOP], [144 + i * 26, -8]);
  s.bands(
    ev
      ? [
          [-6, '#1a1440'],
          [30, '#40245c'],
          [66, '#8a3e62'],
        ]
      : [
          [-6, '#2c3c78'],
          [30, '#7a70a8'],
          [66, '#f0a888'],
        ],
    6,
  );
  const list: [number, number, number][] = [];
  for (let x = -SIDE; x < PW + SIDE;) {
    const w = 16 + Math.floor(r() * 22);
    list.push([x, w, 22 + Math.floor(r() * 30)]);
    x += w + 1;
  }
  blocks(s, list, 66, {
    body: ev ? '#241a3e' : '#4a4a7c',
    side: ev ? '#3a2850' : '#6e68a0',
    lit: ['#ffd684', '#ffe9b0'],
    dark: ev ? '#1a1430' : '#3c3c6a',
    k: ev ? 0.34 : 0.2,
    r,
  });
  for (const x of [-10, 60, 130, 200, 270])
    s.rect(INK, x, -8, 5, 76).rect(hx(ev ? '#2c2c4c' : '#3c4874'), x + 1, -8, 3, 76);
  s.rect(INK, -SIDE, -9, SW, 3).rect(INK, -SIDE, 66, SW, 2);
  s.rect(hx(ev ? '#1c1c34' : '#263050'), -SIDE, 68, SW, PH + BOT - 68);
  return s.bmp();
};
const cold = (k: number, up = 60): Light => ({
  amb: [0.3 + k * 0.42, 0.34 + k * 0.42, 0.56 + k * 0.4],
  key: { x: 68, y: up, r: 46, col: [0.72, 1.02, 1.2], k: 0.85 },
  rim: { dx: 0, dy: 1, col: SCREEN, k: 0.55, n: 1 },
});
/** Masa başındakiler: aynı yüz, aynı ekran (saç ve ceket değişir) */
const ZOMBIES: readonly Commuter[] = [
  { hair: 'black', cut: 'side', coat: 'navy', tie: '#7a2a3a', tilt: 0.06 },
  { hair: 'grey', cut: 'balding', coat: 'grey', tie: '#4a5f94', glasses: true, tilt: -0.05 },
  { hair: 'brown', cut: 'bob', coat: 'wine', tilt: 0.05, mouth: 'open' },
  { hair: 'black', cut: 'bun', coat: 'olive', tilt: -0.08 },
  { hair: 'brown', cut: 'side', coat: 'camel', tie: '#3a4a6e', tilt: 0.1, mouth: 'drool', eyes: 'shut' },
];
const ROW: readonly (readonly [number, number])[] = [
  [22, 0],
  [76, 1],
  [130, 2],
  [184, 3],
  [238, 4],
];
const tube = (s: Stage, on: boolean) => {
  for (const x of [58, 172]) {
    s.poly(INK, [
      [x - 3, -33],
      [x + 59, -33],
      [x + 54, -17],
      [x + 3, -17],
    ]);
    s.poly(hx(on ? '#f4fbff' : '#2c3450'), [
      [x, -31],
      [x + 56, -31],
      [x + 52, -19],
      [x + 5, -19],
    ]);
    if (on) s.glow(hx('#cfe6ff'), x + 28, -22, 70, 46, 0.35, 4);
  }
};
export function officeScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    [fx, fy] = who.face,
    get = store(),
    wall = (ev: boolean) => get(`w${ev}`, () => windows(ev)),
    zom = (i: number, lit: boolean, up = false) =>
      get(`z${i}${lit}${up}`, () => person(up ? { ...ZOMBIES[i], arm: 1 } : ZOMBIES[i], cold(lit ? 0.8 : 0))),
    me = (g: boolean, lit: boolean, ev: boolean) =>
      get(`h${g}${lit}${ev}`, () =>
        who.light(who.figure(g ? 'guard' : 'idle'), {
          amb: lit ? (ev ? [0.72, 0.74, 0.92] : [0.88, 0.88, 0.98]) : [0.46, 0.5, 0.76],
          key: { x: fx - 80, y: fy + 40, r: 128, col: [0.78, 1.02, 1.14], k: 0.75 },
          rim: { dx: -1, dy: 0, col: SCREEN, k: 0.85, n: 2 },
          back: SCREEN,
        }),
      ),
    mon = lazy(() => monitorBack(38, 24, false)),
    big = lazy(() => inked(relight(monitorBack(92, 58), { amb: [0.62, 0.66, 0.9] }))),
    desk = lazy(() =>
      relight(
        fullInk((c) => {
          c.poly(
            LAMINATE,
            [
              [-24, 176],
              [312, 176],
              [312, 188],
              [-24, 188],
            ],
            (_, y) => (y < 179 ? 5 : 3),
          );
          c.poly(
            LAMINATE,
            [
              [-24, 187],
              [312, 187],
              [312, 250],
              [-24, 250],
            ],
            (_, y) => (y < 191 ? 1 : 2),
            { edge: 'none' },
          );
          for (const x of [70, 196]) c.box('#141826', x, 190, 2, 60);
        }),
        { amb: [0.62, 0.66, 0.92] },
      ),
    );
  return {
    first: () => who.lead.length + 9,
    warm: [
      ...who.lead,
      (o) => wall(!!o.ev),
      ...ROW.map(
        ([, i]) =>
          () =>
            zom(i, true),
      ),
      (o) => me(false, true, !!o.ev),
      () => mon() && big(),
      () => desk(),
      ...ROW.map(
        ([, i]) =>
          () =>
            zom(i, false),
      ),
      () => zom(1, false, true),
      (o) => me(false, false, !!o.ev),
      ...who.rest,
      (o) => me(true, false, !!o.ev),
      (o) => me(true, true, !!o.ev),
    ],
    draw(s, t, o) {
      const ev = !!o.ev,
        // hareket yok → sensör söndürür; kol kalkınca yanar
        q = t % 8,
        dark = !o.calm && q > 3.2 && q < 6,
        arm = !o.calm && q > 5.2 && q < 6.9,
        lift = arm ? ease(clamp((q - 5.2) / 0.5)) * (1 - ease(clamp((q - 6.4) / 0.5))) : 0;
      s.copy(wall(ev).px);
      if (dark) s.rect(hx('#06081a'), -SIDE, -TOP, SW, PH + TOP + BOT, 0.5);
      tube(s, !dark);
      for (const [x, i] of ROW) {
        const wave = i === 1 && arm;
        s.blit(
          zom(i, !dark, wave),
          x - 68,
          74 - 41 + (wave ? Math.round((1 - lift) * 5) : 0) + (i % 2 ? 2 : 0),
        );
      }
      // ekranlar: masadaki tek ışık, hepsi aynı anda titrer
      const f = Math.floor(t * 3) % 5 ? 0.5 : 0.42;
      for (const [x, i] of ROW) {
        s.glow(hx(SCREEN), x, 100, 34, 22, f, 3);
        s.blit(mon(), x - 23, 96 + (i % 2 ? 2 : 0));
      }
      s.rect(INK, -SIDE, 121, SW, 2)
        .rect(hx(dark ? '#20263e' : '#3a4566'), -SIDE, 123, SW, 6)
        .rect(hx(dark ? '#151a2c' : '#242c46'), -SIDE, 129, SW, 48);
      const g = q > 3.5 && q < 5.4;
      s.blit(me(g && who.can('guard'), !dark, ev), 214 - fx, 70 - fy + (Math.sin(t * 1.7) > 0 ? 1 : 0));
      s.blit(desk(), 0, 0);
      s.glow(hx(SCREEN), 84, 176, 96, 26, 0.4, 3);
      s.blit(big(), 26, 106);
      s.vignette(hx('#04061a'), 0.6);
    },
  };
}

// ================================================================ inbox + bedoMail
/** BEDO'nun kolu: lacivert kol, beyaz manşet, eklemli metal el (parmak uçları sağda) */
const METAL = tones('#2a3040', '#5b6579', '#8a94a8', '#b8c2d2', '#e2e8f2', '#ffffff'),
  NAVY = tones('#0c142c', '#16254c', '#1f3468', '#2a4688', '#4468b0', '#7a9cdc');
const robotArm = (grip: boolean) => (c: Cel) => {
  const a = c.limb(NAVY, [
    [-6, 62, 21],
    [70, 48, 18],
    [122, 40, 15],
  ]);
  c.crease(a, -1, [
    [58, 34],
    [66, 62],
  ]).crease(a, -1, [
    [96, 30],
    [100, 54],
  ]);
  c.poly(
    tones('#5a6a8a', '#a8b4cc', '#ccd4e4', '#eef2f8', '#ffffff', '#ffffff'),
    [
      [122, 24],
      [136, 23],
      [138, 53],
      [124, 55],
    ],
    (x) => (x < 126 ? 5 : 3),
  );
  c.box('#2fd0ff', 128, 47, 3, 3);
  c.ball(METAL, 147, 38, 12, 11);
  const F: [number, number, number, number][] = grip
    ? [
        [153, 29, 172, 31],
        [156, 36, 175, 38],
        [154, 43, 172, 44],
      ]
    : [
        [153, 28, 176, 20],
        [157, 36, 182, 34],
        [154, 44, 176, 48],
      ];
  for (const [x, y, X, Y] of F) {
    c.limb(METAL, [
      [x, y, 4.6],
      [(x + X) / 2, (y + Y) / 2 - (grip ? 3 : 0), 4],
    ]);
    c.limb(METAL, [
      [(x + X) / 2 + 1, (y + Y) / 2 - (grip ? 3 : 0), 3.7],
      [X, Y, 3],
    ]);
    c.ball(
      tones('#0a3a5a', '#1a7ab0', '#2fa8e0', '#5bd0ff', '#b0ecff', '#ffffff'),
      (x + X) / 2,
      (y + Y) / 2 - (grip ? 3 : 0),
      2,
      2,
    );
  }
  c.limb(METAL, [
    [146, 47, 4.6],
    [156, 55, 4],
    [grip ? 168 : 172, grip ? 49 : 60, 3],
  ]);
};
/** Zarf kulesi: hafif kaymış yığın; k. zarfın yeri */
const slot = (k: number): Pt => [244 + ((k * 37) % 9) - 4, 150 - k * 8];
const FULL = 13;
export function mailScene(id: PersonaId, bedo: boolean): PrologScene {
  const who = castOf(id),
    [fx, fy] = who.face,
    get = store(),
    wall = (ev: boolean) => get(`w${ev}`, () => windows(ev)),
    light = (hot: boolean, ev: boolean): Light => ({
      amb: ev ? [0.42, 0.42, 0.7] : [0.56, 0.58, 0.84],
      key: {
        x: fx - 70,
        y: fy + 48,
        r: 150,
        col: bedo ? [0.96, 1.03, 1.14] : hot ? [1.14, 0.84, 0.86] : [0.84, 1, 1.12],
        k: 0.9,
      },
      rim: { dx: -1, dy: 0, col: hot && !bedo ? '#ff9aa4' : SCREEN, k: 0.9, n: 2 },
      back: SCREEN,
    }),
    me = (g: boolean, hot: boolean, ev: boolean) =>
      get(`h${g}${hot}${ev}`, () => who.light(who.figure(g ? 'guard' : 'idle'), light(hot, ev))),
    env = [0, 1, 2].map((n) => lazy(() => relight(envelope(n as 0 | 1 | 2), { amb: [0.76, 0.84, 1] }))),
    mon = lazy(() =>
      inked(
        relight(monitorBack(112, 74), {
          amb: [0.6, 0.64, 0.92],
          rim: { dx: 1, dy: 0, col: SCREEN, k: 0.9, n: 2 },
        }),
      ),
    ),
    arm = [false, true].map((g) =>
      lazy(() =>
        inked(
          relight(celInk(190, 90, robotArm(g)), {
            amb: [0.86, 0.94, 1.1],
            rim: { dx: 0, dy: -1, col: SCREEN, k: 0.6, n: 2 },
          }),
        ),
      ),
    ),
    desk = lazy(() =>
      relight(
        fullInk((c) => {
          c.poly(
            LAMINATE,
            [
              [-24, 164],
              [312, 164],
              [312, 178],
              [-24, 178],
            ],
            (_, y) => (y < 167 ? 5 : 3),
          );
          c.poly(
            LAMINATE,
            [
              [-24, 177],
              [312, 177],
              [312, 250],
              [-24, 250],
            ],
            (_, y) => (y < 182 ? 1 : 2),
            { edge: 'none' },
          );
          c.box('#141826', 190, 180, 2, 70);
          for (const y of [204, 228]) c.box('#141826', 190, y, 120, 2);
          for (const y of [192, 216, 240]) c.box('#6c7aa0', 244, y, 14, 3);
          // tel gelen kutusu tepsisi
          const W = tones('#0b0d16', '#2a3148', '#4a5678', '#6c7aa0', '#a0b0d4', '#ffffff');
          c.limb(W, [
            [214, 150, 2],
            [218, 166, 2.4],
            [272, 166, 2.4],
            [277, 150, 2],
          ]);
        }),
        { amb: [0.62, 0.68, 0.96] },
      ),
    );
  return {
    first: () => who.lead.length + 6,
    warm: [
      ...who.lead,
      (o) => wall(!!o.ev),
      (o) => me(false, false, !!o.ev),
      () => env.map((f) => f()),
      () => mon(),
      () => desk(),
      () => bedo && arm[0](),
      () => bedo && arm[1](),
      ...who.rest,
      (o) => me(true, false, !!o.ev),
      (o) => !bedo && me(false, true, !!o.ev),
      (o) => !bedo && me(true, true, !!o.ev),
    ],
    draw(s, t, o) {
      const ev = !!o.ev,
        T = bedo ? 2.6 : 1.7,
        n = Math.floor(t / T),
        q = (t % T) / T,
        // kule: gelen kutusunda büyür (dolunca silkelenip baştan), Bedo'da küçülür
        base = bedo ? 5 - (n % 5) : 5 + (n % (FULL - 5)),
        hot = !bedo && n % 3 === 2;
      s.copy(wall(ev).px);
      s.rect(hx('#080a1e'), -SIDE, -TOP, SW, PH + TOP + BOT, ev ? 0.45 : 0.25);
      s.glow(hx(bedo ? '#3fd0ff' : hot && q > 0.4 ? '#ff7a86' : SCREEN), 118, 112, 150, 100, 0.42, 5);
      const g = bedo ? q > 0.3 && q < 0.8 : q < 0.62,
        red = hot && q > 0.35;
      s.blit(
        me(g && who.can('guard'), red, ev),
        158 - fx,
        (bedo ? 56 : 64) - fy + (Math.sin(t * 1.7) > 0 ? 1 : 0),
      );
      s.blit(desk(), 0, 0);
      s.glow(hx(SCREEN), 92, 172, 120, 24, 0.45, 3);
      // kule
      const land = !bedo && q > 0.72 && q < 0.86 && !o.calm ? 1 : 0;
      for (let k = 0; k < base; k++) {
        const [x, y] = slot(k),
          lean = Math.round(Math.sin(t * 1.4) * (o.calm ? 0 : k * 0.12));
        s.blit(env[k % 5 === 3 ? 1 : 0](), x - 22 + lean, y - 14 + (k > base - 4 ? land : 0));
      }
      const [tx, ty] = slot(base);
      if (bedo) {
        // kol ekrandan uzanır, en üstteki zarfı çimdikler, ekrana çeker
        const u = q < 0.42 ? ease(q / 0.42) : q < 0.52 ? 1 : 1 - ease((q - 0.52) / 0.48),
          got = q >= 0.46,
          X = 30 + u * 32 + (o.calm ? 0 : Math.round(Math.sin(t * 20) * 0.4)),
          Y = 66 + (ty - 104) * u;
        if (!got) s.blit(env[0](), tx - 22, ty - 14);
        else s.blit(env[0](), X + 156, Y + 20);
        s.blit(arm[got ? 1 : 0](), X - 4, Y);
      } else {
        // zarf ekrandan fırlar, yay çizer, kuleye konar
        const u = clamp((q - 0.12) / 0.6);
        if (u > 0)
          s.blit(env[hot ? 1 : 0](), 74 + (tx - 96) * u, 96 + (ty - 110) * u - Math.sin(u * Math.PI) * 58);
      }
      s.blit(mon(), 2, 92);
      // sayaç: kırmızı baloncuk
      const N =
          (bedo ? 1312 : ev ? 1308 : 1245) +
          // başlıktaki sayıda durur (1.311)
          (bedo ? -Math.min(n + (q > 0.95 ? 1 : 0), 11) : Math.min(n + (q > 0.72 ? 1 : 0), 3)),
        lab = `1.${String(N).slice(1)}`,
        pop = !bedo && q > 0.72 && q < 0.82 && !o.calm ? 1 : 0;
      board(s, 78, 84 - pop, 42, 15, bedo ? '#1a6a9a' : '#d43a50');
      sign(s, lab, 84, 87 - pop, '#ffffff', 2);
      if (bedo) {
        const r = seeded(4);
        for (let i = 0; i < 54; i++) {
          const v = 0.6 + r(),
            x = r() * SW - SIDE + Math.sin(t * 2 + i) * 4,
            y = ((r() * 320 + (o.calm ? 0 : t) * 34 * v) % 320) - TOP - 4,
            w = (Math.floor(t * 5 + i) % 2) + 2;
          s.rect(hx(['#ffd84d', '#ff5d8f', '#5be0a3', '#2fd0ff'][i % 4]), x, y, w, 5 - w);
        }
      }
      s.vignette(hx('#04061a'), 0.6);
    },
  };
}
export const inboxScene = (id: PersonaId) => mailScene(id, false);
export const bedoMailScene = (id: PersonaId) => mailScene(id, true);
