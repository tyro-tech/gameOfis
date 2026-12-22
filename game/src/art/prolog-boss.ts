/**
 * Boss'ların sahneye girişi (Cenk 2026-12-22 ikinci tur); figürler giriş sahnesindekinin aynısı (`prolog-set.ts bossFig`).
 * `bedoArr`: tek spot BEDO'nun üstünde, takvim yaprakları uçup herkesin alnına yapışır. `gmElev`: ışığı asansör aralığı
 * verir, sıradaki başlar tek tek ekran arkasına iner. `gmRev`: kapılar açılır, CEO önce gölge, sonra ışıkta; iki yanda
 * alkış. `perf`: çan eğrisi projeksiyondan kahramanın yüzüne düşer; İK ışığı kapatınca yalnız kırmızı kalem kalır.
 */
import type { PersonaId } from '../data';
import { tones, type Cel, type Pt } from './cel';
import { castOf } from './prolog-cast';
import { back } from './prolog-escal';
import type { Commuter } from './prolog-crowd';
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
  crop,
  ease,
  fullInk,
  hx,
  inked,
  lazy,
  mix,
  relight,
  span,
  store,
  taller,
  type Bitmap,
  type Light,
  type PrologScene,
} from './prolog-kit';
import { board, bossFig, monitorBack, person, sign } from './prolog-set';

const STEEL = tones('#1c2234', '#3a4460', '#525e80', '#6c7aa0', '#94a4c8', '#c8d6f0'),
  LAMINATE = tones('#141826', '#2a3148', '#38425e', '#4c5878', '#6c7aa0', '#9cacd0'),
  SKIN = tones('#6e4638', '#c78d6e', '#dfae8b', '#efc39e', '#fbdcbc', '#fff0dc');
const TEAM: readonly Commuter[] = [
  { hair: 'black', cut: 'side', coat: 'navy', tie: '#7a2a3a', tilt: 0.05 },
  { hair: 'grey', cut: 'balding', coat: 'grey', tie: '#4a5f94', glasses: true, tilt: -0.04 },
  { hair: 'brown', cut: 'bob', coat: 'wine', tilt: 0.05, mouth: 'open' },
  { hair: 'black', cut: 'bun', coat: 'olive', tilt: -0.05 },
  { hair: 'brown', cut: 'side', coat: 'camel', tie: '#3a4a6e', beard: true, tilt: 0.04 },
];
/** Loş açık ofis: tavan, dip duvar, kolonlar */
const floor24 = (c: readonly [string, string, string, string]) => {
  const s = new Stage();
  s.rect(hx(c[0]), -SIDE, -TOP, SW, PH + TOP + BOT);
  for (let j = 0, y = -TOP; j < 7; j++) {
    s.rect(hx(c[1]), -SIDE, y, SW, 1);
    y += 13 - j * 1.4;
  }
  for (let i = -6; i <= 6; i++) s.line(hx(c[1]), [144 + i * 46, -TOP], [144 + i * 26, -8]);
  s.rect(hx(c[2]), -SIDE, -8, SW, 108).rect(hx(c[1]), -SIDE, -9, SW, 2);
  for (const x of [-6, 62, 212, 280]) s.rect(hx(c[1]), x, -8, 10, 108).rect(hx(c[0]), x + 10, -8, 3, 108);
  s.rect(hx(c[3]), -SIDE, 100, SW, 150).rect(hx(c[1]), -SIDE, 100, SW, 1);
  for (const y of [108, 119, 134, 156, 186]) s.rect(hx(c[1]), -SIDE, y, SW, 1);
  return s.bmp();
};
const deskFront = (y: number) =>
  fullInk((c) => {
    c.poly(
      LAMINATE,
      [
        [-24, y],
        [312, y],
        [312, y + 12],
        [-24, y + 12],
      ],
      (_, v) => (v < y + 3 ? 5 : 3),
    );
    c.poly(
      LAMINATE,
      [
        [-24, y + 11],
        [312, y + 11],
        [312, 250],
        [-24, 250],
      ],
      (_, v) => (v < y + 15 ? 1 : 2),
      { edge: 'none' },
    );
  });

// ================================================================ bedoArr
/** Takvim yaprağı: kırmızı başlık, kareler, tek dolu gün */
const page = (c: Cel) => {
  c.poly(
    tones('#5b6579', '#b4bace', '#d4d9e6', '#f4f6fb', '#ffffff', '#ffffff'),
    [
      [3, 3],
      [28, 3],
      [28, 30],
      [3, 30],
    ],
    (x, y) => (x > 25 || y > 27 ? 2 : 3),
  );
  c.poly(
    tones('#4c0a1a', '#a01f36', '#c42e44', '#ea4257', '#ff7b81', '#ffd0c8'),
    [
      [3, 3],
      [28, 3],
      [28, 10],
      [3, 10],
    ],
    (_, y) => (y < 5 ? 4 : 3),
  );
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4; i++)
      c.box(i === 2 && j === 1 ? '#2fa8e0' : '#b4bace', 6 + i * 5, 13 + j * 5, 3, 3);
};
const COPS: readonly Pt[] = [
  [18, 112],
  [66, 126],
  [262, 118],
];
export function bedoArrScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    [fx, fy] = who.face,
    get = store(),
    wall = lazy(() => floor24(['#10152a', '#1a2140', '#141a34', '#0e1226'])),
    LAMP: Light = {
      amb: [0.72, 0.78, 0.98],
      key: { x: 110, y: 20, r: 170, col: [1.02, 1.1, 1.18], k: 0.75 },
      rim: { dx: 0, dy: -1, col: '#d8f6ff', k: 1, n: 2 },
      back: '#d8f6ff',
    },
    bedo = (f: string) => get(f, () => bossFig('bedo', f, LAMP)),
    guy = (i: number) =>
      get(`g${i}`, () =>
        person(TEAM[i], {
          amb: [0.42, 0.46, 0.74],
          rim: { dx: i < 2 ? 1 : -1, dy: 0, col: '#a8e4ff', k: 0.9, n: 1 },
        }),
      ),
    card = lazy(() => relight(celInk(32, 34, page), { amb: [0.9, 0.98, 1.08] })),
    desk = lazy(() => relight(deskFront(178), { amb: [0.44, 0.5, 0.8] })),
    mon = lazy(() => relight(monitorBack(42, 26, false), { amb: [0.5, 0.54, 0.82] })),
    me = (g: boolean) =>
      get(`h${g}`, () =>
        who.light(who.figure(g ? 'guard' : 'idle'), {
          amb: [0.58, 0.56, 0.8],
          key: { x: fx - 110, y: fy - 20, r: 150, col: [1.02, 1.07, 1.14], k: 0.8 },
          rim: { dx: -1, dy: 0, col: '#c8f2ff', k: 1, n: 2 },
          back: '#c8f2ff',
        }),
      );
  return {
    first: () => who.lead.length + 9,
    warm: [
      ...who.lead,
      () => wall(),
      () => bedo('vs0'),
      () => me(false),
      () => desk() && mon(),
      () => card(),
      () => guy(0),
      () => guy(1),
      () => guy(2),
      () => bedo('vs1'),
      () => bedo('vs2'),
      ...who.rest,
      () => me(true),
    ],
    draw(s, t, o) {
      s.copy(wall().px);
      // spot: tek koni
      s.poly(
        hx('#223058'),
        [
          [88, -TOP],
          [140, -TOP],
          [214, 152],
          [14, 152],
        ],
        0.8,
      );
      s.poly(
        hx('#34487c'),
        [
          [96, -TOP],
          [132, -TOP],
          [190, 152],
          [38, 152],
        ],
        0.8,
      );
      s.poly(
        hx('#4c68a4'),
        [
          [104, -TOP],
          [124, -TOP],
          [168, 152],
          [60, 152],
        ],
        0.7,
      );
      for (let i = 0; i < 9; i++) s.rect(hx('#7a96cc'), 114 - 92 + i, 146 + i, 184 - i * 2, 1, 0.5);
      const talk = t % 4 < 2.4;
      s.blit(
        bedo(talk ? ['vs1', 'vs2'][Math.floor(t * 5) % 2] : 'vs0'),
        110 - 120,
        -30 + (Math.sin(t * 1.6) > 0 ? 1 : 0),
      );
      const C = 6.4,
        q = t % C;
      // yaprak: BEDO'nun elinden kalkar, döner, alına yapışır
      const fly = (i: number, to: Pt): Pt | null => {
        const u = clamp((q - 0.7 - i * 0.42) / 0.7);
        if (u <= 0) return null;
        const e = ease(u),
          off = ease(clamp((q - C + 0.7) / 0.5)) * 60;
        return [92 + (to[0] - 92) * e, 122 + (to[1] - 122) * e - Math.sin(u * Math.PI) * 58 + off];
      };
      for (let i = 0; i < 3; i++) {
        const [x, y] = COPS[i],
          p = fly(i, [x, y - 4]);
        s.blit(guy(i), x - 68, y - 41 + (Math.sin(t * 1.6 + i) > 0.3 ? 1 : 0));
        if (p) s.blit(card(), p[0] - 16, p[1] - 14);
      }
      s.blit(me(q > 2.3 && q < 5.6 && who.can('guard')), 214 - fx, 78 - fy + (Math.sin(t * 1.7) > 0 ? 1 : 0));
      s.blit(desk(), 0, 0);
      for (const x of [-4, 48]) s.blit(mon(), x, 146);
      const h = fly(3, [214, 78 - 27]);
      if (h) s.blit(card(), h[0] - 16, h[1] - 14);
      if (!o.calm) s.glow(hx('#bfe8ff'), 114, 20, 60, 90, 0.12, 3);
      s.vignette(hx('#03051a'), 0.6);
    },
  };
}

// ================================================================ gmElev + gmRev
const EL = { x0: 84, x1: 204, y0: 2, y1: 146 };
/** Asansör duvarı: taş kaplama, çelik kasa; kapılar ayrı */
const lobby = () => {
  const s = new Stage();
  s.rect(hx('#1a1e34'), -SIDE, -TOP, SW, PH + TOP + BOT);
  for (let y = -TOP; y < 146; y += 36)
    for (let x = -SIDE - (((y + TOP) / 36) % 2) * 30; x < 306; x += 60) {
      s.rect(hx('#222844'), x + 1, y + 1, 58, 34)
        .rect(hx('#2e3658'), x + 1, y + 1, 58, 1)
        .rect(hx('#2e3658'), x + 1, y + 1, 1, 34);
    }
  s.rect(hx('#121528'), -SIDE, 146, SW, 104).rect(hx('#363f64'), -SIDE, 146, SW, 1);
  for (const y of [153, 164, 181, 206]) s.rect(hx('#1c2140'), -SIDE, y, SW, 1);
  return s.bmp();
};
const frame = () =>
  fullInk((c) => {
    c.poly(
      STEEL,
      [
        [EL.x0 - 12, EL.y0 - 12],
        [EL.x1 + 12, EL.y0 - 12],
        [EL.x1 + 12, EL.y1],
        [EL.x1, EL.y1],
        [EL.x1, EL.y0],
        [EL.x0, EL.y0],
        [EL.x0, EL.y1],
        [EL.x0 - 12, EL.y1],
      ],
      (x, y) => (y < EL.y0 - 8 ? 5 : x < EL.x0 - 8 ? 4 : x > EL.x1 + 7 ? 1 : 3),
    );
    c.poly(
      STEEL,
      [
        [EL.x1 + 22, 64],
        [EL.x1 + 36, 64],
        [EL.x1 + 36, 92],
        [EL.x1 + 22, 92],
      ],
      (x) => (x < EL.x1 + 25 ? 5 : 2),
    );
    c.ball(tones('#4a1a0a', '#a03a18', '#d85a24', '#ff8a4a', '#ffc08a', '#ffffff'), EL.x1 + 29, 72, 3, 3);
    c.ball(STEEL, EL.x1 + 29, 84, 3, 3);
  });
/** Kapı kanadı (sol; sağ aynalanır): fırçalanmış çelik */
const leaf = (c: Cel) => {
  const d = c.poly(
    STEEL,
    [
      [2, 2],
      [62, 2],
      [62, 146],
      [2, 146],
    ],
    (x, y) => ((x + y * 0.4) % 38 < 9 ? 4 : x > 57 ? 5 : 3),
  );
  c.crease(d, -1, [
    [52, 6],
    [52, 140],
  ]);
};
/** `gap` 0–1: kapılar; arkasında `inside` çizilir */
const elevator = (s: Stage, gap: number, doorL: Bitmap, doorR: Bitmap, inside: () => void, light: number) => {
  const w = Math.round(gap * 58),
    mid = (EL.x0 + EL.x1) / 2;
  s.rect(light, EL.x0, EL.y0, EL.x1 - EL.x0, EL.y1 - EL.y0);
  inside();
  // kanat kasanın içine kayar: dışarıda kalan sütunlar kırpılır
  const put = (b: Bitmap, x: number, a: number, z: number) => {
    const l = Math.max(a, x),
      q = Math.min(z, x + b.w);
    if (q > l) s.blit(crop(b, l - x, 2, q - l, b.h - 4), l, EL.y0);
  };
  put(doorL, mid - 63 - w, EL.x0, mid - w);
  put(doorR, mid - 1 + w, mid + w, EL.x1);
};
export function gmElevScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    [fx, fy] = who.face,
    get = store(),
    wall = lazy(lobby),
    fr = lazy(() => relight(frame(), { amb: [0.62, 0.64, 0.9] })),
    dl = lazy(() =>
      relight(celInk(66, 150, leaf), {
        amb: [0.6, 0.62, 0.86],
        rim: { dx: 1, dy: 0, col: '#fff0c8', k: 1, n: 2 },
      }),
    ),
    dr = lazy(() =>
      relight(
        celInk(66, 150, (c) => leaf(c)),
        { amb: [0.56, 0.58, 0.84], rim: { dx: -1, dy: 0, col: '#fff0c8', k: 1, n: 2 } },
      ),
    ),
    duo = (k: 'bedo' | 'can') =>
      get(k, () =>
        bossFig(k, 'vs0', {
          amb: [0.62, 0.62, 0.82],
          rim: { dx: -1, dy: 0, col: '#ffe8b8', k: 1, n: 2 },
          back: '#ffe8b8',
        }),
      ),
    guy = (i: number) =>
      get(`g${i}`, () =>
        person(TEAM[i], {
          amb: [0.44, 0.46, 0.7],
          key: { x: 68, y: 70, r: 44, col: [0.88, 1, 1.12], k: 0.6 },
          rim: { dx: 0, dy: -1, col: '#ffe0a8', k: 0.8, n: 1 },
        }),
      ),
    mon = lazy(() =>
      relight(monitorBack(48, 32, false), {
        amb: [0.62, 0.66, 0.94],
        rim: { dx: 0, dy: -1, col: '#ffe0a8', k: 0.5, n: 1 },
      }),
    ),
    desk = lazy(() => relight(deskFront(168), { amb: [0.56, 0.6, 0.88] })),
    me = (g: boolean) =>
      get(`h${g}`, () =>
        who.light(who.figure(g ? 'guard' : 'idle'), {
          amb: [0.56, 0.56, 0.8],
          key: { x: fx - 90, y: fy + 40, r: 130, col: [1.06, 1.02, 0.96], k: 0.8 },
          rim: { dx: -1, dy: 0, col: '#ffe8b8', k: 1, n: 2 },
          back: '#ffe8b8',
        }),
      ),
    big = lazy(() =>
      inked(
        relight(monitorBack(84, 56), {
          amb: [0.6, 0.64, 0.92],
          rim: { dx: -1, dy: 0, col: '#ffe0a8', k: 0.6, n: 2 },
        }),
      ),
    );
  const X = [12, 62, 112, 162];
  return {
    first: () => who.lead.length + 10,
    warm: [
      ...who.lead,
      () => wall(),
      () => fr(),
      () => dl(),
      () => dr(),
      () => mon() && desk(),
      () => big(),
      () => me(false),
      ...X.map((_, i) => () => guy(i)),
      ...who.rest,
      () => me(true),
      (o) => o.clk === '17:45' && duo('bedo'),
      (o) => o.clk === '17:45' && duo('can'),
    ],
    draw(s, t, o) {
      const f = !o.calm && ((t > 0.7 && t < 0.8) || (t > 0.95 && t < 1.15) || t % 3.7 < 0.08),
        // 17:45 (final): kapı açılır, CEO değil BEDO iner, arkasında İK
        down = o.clk === '17:45',
        gap = down
          ? 0.04 + ease(clamp((t - 0.4) / 1.4)) * 0.96
          : 0.04 + (o.calm ? 0 : Math.sin(t * 3) * 0.012);
      s.copy(wall().px);
      s.glow(hx('#ffe0a0'), 144, 90, 120, 90, 0.26, 4);
      elevator(
        s,
        gap,
        dl(),
        dr(),
        () => {
          if (!down) return;
          const box = (b: Bitmap, x: number, y: number) =>
            s.blit(crop(b, EL.x0 - x, EL.y0 - y, EL.x1 - EL.x0, EL.y1 - EL.y0), EL.x0, EL.y0);
          for (const x of [96, 120, 168, 192]) s.rect(hx('#e8d4a4'), x, EL.y0, 1, 144);
          box(duo('can'), 0, -28);
          box(duo('bedo'), 38, -26 + (Math.sin(t * 1.6) > 0 ? 1 : 0));
        },
        hx('#fff4d4'),
      );
      s.blit(fr(), 0, 0);
      // kat göstergesi: 24'te durdu
      board(s, 122, -36, 44, 22);
      s.poly(hx('#ff8a4a'), [
        [128, -20],
        [133, -30],
        [138, -20],
      ]);
      clockText(s, '24', 144, -32, 7, 14, 2, hx('#ff8a4a'));
      board(s, 14, -34, 50, 20);
      clockText(s, o.clk ?? '15:59', 20, -31, 7, 13, 2, hx('#8fe4ff'));
      // başlar soldan sağa tek tek ekran arkasına iner; kahraman en son
      const duck = (i: number) => {
        const q = t % 6.4;
        return ease(clamp((q - 1.1 - i * 0.18) / 0.28)) * (1 - ease(clamp((q - 5.4 - i * 0.12) / 0.5)));
      };
      X.forEach((x, i) => s.blit(guy(i), x - 68, 106 - 41 + Math.round(duck(i) * 32) - (i % 2) * 3));
      s.blit(me(duck(4) > 0.4 && who.can('guard')), 238 - fx, 72 - fy + Math.round(duck(4) * 20));
      s.blit(desk(), 0, 0);
      for (const x of X) {
        s.glow(hx('#8fe0ff'), x, 142, 30, 22, 0.28, 3);
        s.blit(mon(), x - 28, 128);
      }
      s.blit(big(), 190, 116);
      if (f) s.rect(hx('#02030c'), -SIDE, -TOP, SW, PH + TOP + BOT, 0.6);
      s.vignette(hx('#03040f'), 0.6);
    },
  };
}
/** Alkışlayan eller (önde, iki yanda): `o` 1 = açık, 0 = kapandı */
const clap = (open: boolean) => (c: Cel) => {
  const T = tones('#141a30', '#1f2947', '#2a375e', '#374876', '#4a5f94', '#6f86ba'),
    g = open ? 13 : 0;
  c.limb(T, [
    [10 - g * 0.4, 118, 13],
    [22 - g * 0.6, 80, 10],
  ]);
  c.limb(T, [
    [96 + g * 0.4, 118, 13],
    [82 + g * 0.6, 82, 10],
  ]);
  for (const m of [0, 1]) {
    const x = (v: number) => (m ? 104 - v : v),
      y = m ? 4 : 0;
    c.limb(SKIN, [
      [x(30 - g * 0.7), 72 + y, 7.4],
      [x(42 - g * 0.8), 52 + y, 9],
    ]);
    for (let i = 0; i < 4; i++)
      c.limb(SKIN, [
        [x(38 - g * 0.8 + i * 3.6), 48 + y - i, 3.2],
        [x(42 - g * 0.9 + i * 3.4), 26 + y - (i === 1 || i === 2 ? 5 : 0), 2.6],
      ]);
  }
};
export function gmRevScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    [fx, fy] = who.face,
    get = store(),
    wall = lazy(lobby),
    fr = lazy(() =>
      relight(frame(), {
        amb: [0.6, 0.5, 0.6],
        key: { x: 144, y: 80, r: 120, col: [1.2, 0.86, 0.66], k: 0.5 },
      }),
    ),
    dl = lazy(() =>
      relight(celInk(66, 150, leaf), {
        amb: [0.6, 0.54, 0.7],
        rim: { dx: 1, dy: 0, col: '#ffe0b0', k: 1, n: 2 },
      }),
    ),
    dr = lazy(() =>
      relight(
        celInk(66, 150, (c) => leaf(c)),
        { amb: [0.56, 0.5, 0.68], rim: { dx: -1, dy: 0, col: '#ffe0b0', k: 1, n: 2 } },
      ),
    ),
    shade: Light = {
      amb: [0.1, 0.06, 0.1],
      rim: { dx: -1, dy: 0, col: '#ff8a5a', k: 1, n: 2 },
      back: '#ff8a5a',
    },
    lit: Light = {
      amb: [0.94, 0.88, 0.9],
      key: { x: 120, y: 30, r: 160, col: [1.1, 1, 0.88], k: 0.6 },
      rim: { dx: -1, dy: 0, col: '#ffd0a0', k: 0.9, n: 2 },
      back: '#ffd0a0',
    },
    ceo = (f: string, d: boolean) => get(f + d, () => bossFig('gm', f, d ? shade : lit)),
    hands = (a: boolean) =>
      get(`c${a}`, () =>
        inked(
          relight(taller(celInk(108, 124, clap(a)), 40), {
            amb: [0.5, 0.4, 0.54],
            rim: { dx: 0, dy: -1, col: '#ffb070', k: 1, n: 2 },
          }),
        ),
      ),
    fan = lazy(() =>
      inked(
        relight(celInk(112, 220, back(1.1, 0, 'black', 0)), {
          amb: [0.3, 0.24, 0.36],
          rim: { dx: 0, dy: -1, col: '#ffb070', k: 1, n: 2 },
        }),
      ),
    ),
    small = (g: boolean) =>
      get(`h${g}`, () =>
        who.light(who.figure(g ? 'guard' : 'idle'), {
          amb: [0.5, 0.4, 0.54],
          key: { x: fx - 90, y: fy + 10, r: 130, col: [1.26, 0.92, 0.68], k: 0.8 },
          rim: { dx: -1, dy: 0, col: '#ffc080', k: 1, n: 2 },
          back: '#ffc080',
        }),
      );
  return {
    first: () => who.lead.length + 8,
    warm: [
      ...who.lead,
      () => small(false),
      () => fan(),
      () => wall(),
      () => fr(),
      () => dl(),
      () => dr(),
      () => ceo('vs0', true),
      () => hands(true),
      () => hands(false),
      () => ceo('vs0', false),
      () => ceo('vs1', false),
      () => ceo('vs2', false),
      ...who.rest,
      () => small(true),
    ],
    draw(s, t, o) {
      const gap = 0.04 + ease(clamp((t - 0.4) / 1.6)) * 0.96,
        on = t > 2.6;
      s.copy(wall().px);
      // ışık: asansörün içi, zemine ve duvara taşar
      s.poly(hx('#5a2c2c'), [
        [144 - gap * 60, 146],
        [144 + gap * 60, 146],
        [144 + gap * 190, 250],
        [144 - gap * 190, 250],
      ]);
      s.poly(hx('#b0583a'), [
        [144 - gap * 44, 146],
        [144 + gap * 44, 146],
        [144 + gap * 130, 250],
        [144 - gap * 130, 250],
      ]);
      s.glow(hx('#ff9a5c'), 144, 80, 100 + gap * 60, 120, 0.2 + gap * 0.22, 5);
      elevator(
        s,
        gap,
        dl(),
        dr(),
        () => {
          for (let i = 0; i < 6; i++)
            s.rect(mix(hx('#ffe8b8'), hx('#ff9a5c'), i / 5), EL.x0, EL.y0 + i * 24, EL.x1 - EL.x0, 24);
          for (const x of [96, 120, 168, 192]) s.rect(hx('#ffc890'), x, EL.y0, 1, 144);
        },
        hx('#ffd8a0'),
      );
      s.blit(fr(), 0, 0);
      board(s, 122, -36, 44, 22);
      clockText(s, '24', 135, -32, 7, 14, 2, hx('#ff8a4a'));
      board(s, 14, -34, 50, 20);
      clockText(s, o.clk ?? '16:00', 20, -31, 7, 13, 2, hx(t % 1 < 0.5 || o.calm ? '#ff7a5a' : '#c0402a'));
      if (gap > 0.5) {
        // CEO bir adım öne çıkar: önce gölge, sonra ışık
        const st = span(t, 1.2, 2.4),
          f = on && t % 4 < 2.2 ? ['vs1', 'vs2'][Math.floor(t * 5) % 2] : 'vs0';
        s.blit(
          ceo(on ? f : 'vs0', !on),
          144 - 112,
          -30 - Math.round((1 - st) * 26) + (Math.sin(t * 1.6) > 0 ? 1 : 0),
        );
      }
      if (on && t < 2.75 && !o.calm) s.rect(hx('#fff0d0'), -SIDE, -TOP, SW, PH + TOP + BOT, 0.5);
      // yalakalar: iki yanda alkış
      if (on) {
        const u = Math.round((1 - span(t, 2.6, 3)) * 80),
          a = Math.floor(t * 5) % 2 === 0;
        s.blit(hands(o.calm ? true : a), -30, 92 + u);
        s.blit(hands(o.calm ? true : !a), 60, 146 + u);
      }
      // kahraman kapının ışığında: kadrajın altından bakar
      s.blit(
        small(t > 1.4 && t % 6 < 4 && who.can('guard')),
        254 - fx,
        124 - fy + (Math.sin(t * 1.7) > 0 ? 1 : 0),
      );
      s.blit(fan(), 150, 186);
      s.vignette(hx('#0a0308'), 0.6);
    },
  };
}

// ================================================================ perf
const SC = { x0: 4, x1: 184, y0: -46, y1: 84 };
/** Çan eğrisi noktası: perde pikselinde */
const bell = (x: number) => SC.y1 - 16 - 62 * Math.exp(-(((x - 94) / 34) ** 2) / 2);
const chart = () => {
  const s = new Stage();
  s.px.fill(-1);
  s.rect(hx('#f4f6ff'), SC.x0, SC.y0, SC.x1 - SC.x0, SC.y1 - SC.y0);
  for (let y = SC.y0 + 14; y < SC.y1 - 16; y += 14)
    s.rect(hx('#d8def0'), SC.x0 + 8, y, SC.x1 - SC.x0 - 16, 1);
  for (let x = SC.x0 + 10; x < SC.x1 - 10; x++) {
    const y = bell(x),
      c = x < 58 ? '#ea4257' : x < 142 ? '#7a8cc8' : '#3ac46c';
    s.rect(hx(c), x, y, 1, SC.y1 - 16 - y, 0.75).rect(hx('#2a3258'), x, y - 1, 1, 3);
  }
  for (const x of [58, 142]) s.rect(hx('#2a3258'), x, SC.y0 + 30, 1, SC.y1 - 16 - SC.y0 - 30);
  s.rect(hx('#2a3258'), SC.x0 + 8, SC.y1 - 16, SC.x1 - SC.x0 - 16, 2);
  sign(s, '%20', 20, SC.y1 - 12, '#c02a42', 2);
  sign(s, '%70', 88, SC.y1 - 12, '#3a4a8a', 2);
  sign(s, '%10', 144, SC.y1 - 12, '#1a8a44', 2);
  return s.bmp();
};
export function perfScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    [fx, fy] = who.face,
    get = store(),
    wall = lazy(() => floor24(['#14142a', '#20203e', '#1a1a34', '#101024'])),
    slide = lazy(chart),
    ik = (f: string, on: boolean) =>
      get(f + on, () =>
        bossFig(
          'can',
          f,
          on
            ? {
                amb: [0.8, 0.8, 0.98],
                key: { x: 40, y: 60, r: 150, col: [1.06, 1.06, 1.14], k: 0.7 },
                rim: { dx: -1, dy: 0, col: '#eaf0ff', k: 1, n: 2 },
                back: '#eaf0ff',
              }
            : {
                amb: [0.5, 0.4, 0.62],
                key: { x: 176, y: 50, r: 90, col: [1.3, 0.66, 0.66], k: 0.9 },
                rim: { dx: 1, dy: 0, col: '#ff6a7a', k: 1, n: 2 },
                back: '#ff6a7a',
              },
        ),
      ),
    me = (g: boolean, on: boolean) =>
      get(`h${g}${on}`, () =>
        who.light(
          who.figure(g ? 'guard' : 'idle'),
          on
            ? {
                amb: [0.5, 0.5, 0.8],
                key: { x: fx - 80, y: fy - 40, r: 140, col: [1.1, 1.1, 1.18], k: 0.85 },
                rim: { dx: -1, dy: 0, col: '#eef2ff', k: 1, n: 2 },
                back: '#eef2ff',
              }
            : {
                amb: [0.36, 0.34, 0.58],
                key: { x: fx - 100, y: fy - 10, r: 130, col: [1.2, 0.6, 0.64], k: 0.7 },
                rim: { dx: -1, dy: 0, col: '#ff7a86', k: 1, n: 2 },
                back: '#ff7a86',
              },
        ),
      ),
    row = (i: number, on: boolean) =>
      get(`r${i}${on}`, () =>
        person(TEAM[i], {
          amb: on ? [0.4, 0.4, 0.66] : [0.24, 0.22, 0.42],
          rim: { dx: 0, dy: -1, col: on ? '#dce4ff' : '#a83a4a', k: 0.9, n: 1 },
        }),
      ),
    table = (on: boolean) =>
      get(`t${on}`, () => relight(deskFront(172), { amb: on ? [0.62, 0.62, 0.92] : [0.4, 0.34, 0.56] })),
    kit = lazy(() =>
      relight(
        celInk(56, 30, (c) => {
          c.poly(
            STEEL,
            [
              [4, 8],
              [50, 8],
              [52, 24],
              [2, 24],
            ],
            (_, y) => (y < 11 ? 5 : y > 20 ? 1 : 3),
          );
          c.ball(tones('#1a2a4a', '#5a7ab0', '#a8c4f0', '#e8f4ff', '#ffffff', '#ffffff'), 14, 15, 6, 6);
        }),
        { amb: [0.8, 0.8, 1] },
      ),
    ),
    walk = (o: { walk?: number | boolean }) => !!o.walk;
  return {
    first: () => who.lead.length + 7,
    warm: [
      ...who.lead,
      () => wall(),
      (o) => (walk(o) ? ik('vs0', false) : slide()),
      (o) => me(false, !walk(o)),
      (o) => table(!walk(o)),
      () => kit(),
      (o) => row(0, !walk(o)),
      (o) => row(2, !walk(o)),
      (o) => (walk(o) ? ik('vs1', false) : ik('vs0', true)),
      (o) => (walk(o) ? ik('prep', false) : ik('vs1', true)),
      ...who.rest,
      (o) => me(true, !walk(o)),
      (o) => walk(o) && slide(),
    ],
    draw(s, t, o) {
      const w = walk(o),
        // yürüyüşlü panelde perde ilk anda söner
        off = w && t > 0.45,
        on = !w;
      s.copy(wall().px);
      // perde
      s.rect(INK, SC.x0 - 5, SC.y0 - 9, SC.x1 - SC.x0 + 10, 8).rect(
        hx('#5a6286'),
        SC.x0 - 4,
        SC.y0 - 8,
        SC.x1 - SC.x0 + 8,
        5,
      );
      s.rect(INK, SC.x0 - 2, SC.y0 - 2, SC.x1 - SC.x0 + 4, SC.y1 - SC.y0 + 6);
      if (!off) {
        s.blit(slide(), 0, 0);
        s.glow(hx('#dfe6ff'), 110, 14, 170, 110, 0.18, 4);
        // projeksiyon ışını, içinde toz
        s.poly(
          hx('#e4eaff'),
          [
            [SC.x0, SC.y0],
            [SC.x1, SC.y0],
            [SC.x1, SC.y1],
            [166, 176],
            [158, 176],
            [SC.x0, SC.y1],
          ],
          0.07,
        );
      } else {
        s.rect(hx('#2a2a48'), SC.x0, SC.y0, SC.x1 - SC.x0, SC.y1 - SC.y0);
        const h = Math.max(0, 1 - (t - 0.45) * 5);
        if (h > 0) s.rect(0xffffff, SC.x0, 14 - h * 8, SC.x1 - SC.x0, h * 16 + 1);
      }
      // önde oturanların başları
      for (const [x, i] of [
        [22, 0],
        [70, 2],
      ] as const)
        if (!w) s.blit(row(i, true), x - 68, 118 - 41 + (Math.sin(t * 1.4 + i) > 0.4 ? 1 : 0));
      if (w) {
        // İK karanlıktan gelir; ışık yalnız kırmızı kalem
        const u = span(t, 0.7, 1.7),
          f = u < 1 ? 'prep' : t % 4 < 2 ? 'vs1' : 'vs0',
          X = -236 + u * 216;
        s.blit(ik(f, false), X, -34 + Math.round(Math.abs(Math.sin(t * 7)) * (u < 1 ? 3 : 0)));
        if (u >= 1)
          s.glow(hx('#ff4a5e'), X + 160, 26, 44, 64, o.calm ? 0.3 : 0.26 + Math.sin(t * 3) * 0.05, 4);
      }
      s.blit(
        me((w ? t % 6 > 2.4 && t % 6 < 4.8 : t % 7 > 3.2 && t % 7 < 6.6) && who.can('guard'), !w || !off),
        224 - fx,
        72 - fy + (Math.sin(t * 1.7) > 0 ? 1 : 0),
      );
      if (on) {
        // kırmızı lazer noktası eğride gezer, sonra kahramanın alnında karar kılar
        const q = t % 7,
          u = clamp(q / 2.6),
          v = ease(clamp((q - 2.9) / 0.35)) * (1 - ease(clamp((q - 6.5) / 0.4))),
          ex = 24 + ease(u) * 136,
          x = Math.round(ex + (224 - ex) * v + (o.calm ? 0 : Math.sin(t * 11) * 0.8)),
          y = Math.round(bell(ex) + (46 - bell(ex)) * v + (o.calm ? 0 : Math.cos(t * 8) * 0.8));
        s.glow(hx('#ff3048'), x, y, 9, 9, 0.55, 3);
        s.rect(hx('#ff3048'), x - 2, y - 1, 5, 3);
        s.rect(hx('#ff3048'), x - 1, y - 2, 3, 5).rect(hx('#ffe0e0'), x - 1, y - 1, 2, 2);
      }
      s.blit(table(on), 0, 0);
      s.blit(kit(), 134, 150);
      if (!off) s.glow(0xffffff, 148, 164, 20, 12, 0.6, 3);
      s.vignette(hx('#04040f'), 0.6);
    },
  };
}
