/**
 * Metrobüs (prolog, 06:20): kalabalığın içinden, omuz hizası. Tek fikir: oynanan kişi ortada, eşyasını kalabalıktan
 * koruyor. Fren (4,4 sn'de bir) herkesi aynı yöne yatırır; o anda eşyasına sarılır, kitap gibi okunmasa da olur.
 * Işık: tavan floresanı + camdan geçen sokak lambaları (sıcak bant herkesin yüzünden kayar). Akşam (`ev`): mor-turuncu,
 * cam ıslak. Hava (`wx`) camın dışındadır.
 */
import type { PersonaId } from '../data';
import { COATS, commuter, type Commuter } from './prolog-crowd';
import { fine } from './cel-fine';
import { castOf, type Pose } from './prolog-cast';
import {
  INK,
  PH,
  PW,
  Stage,
  bitmap,
  cel,
  crop,
  hx,
  lazy,
  mix,
  relight,
  type Bitmap,
  type Light,
  type PrologScene,
} from './prolog-kit';
import { seeded } from './cutscenes.js';
import type { SceneOpts } from './cutscenes';

/** yolculuk karesi ve fren anında eşyayı koruyan kare (figür sırası) */
const NEAR: readonly Commuter[] = [
    { hair: 'grey', cut: 'balding', coat: 'navy', tie: '#913a52', tilt: 0.2, mouth: 'open', glasses: true },
    {
      hair: 'black',
      cut: 'side',
      coat: 'grey',
      tie: '#4a5f94',
      tilt: -0.26,
      mouth: 'drool',
      beard: true,
      arm: 1,
    },
  ],
  FAR: readonly Commuter[] = [
    { hair: 'blond', cut: 'bun', coat: 'olive', tilt: 0.1 },
    { hair: 'black', cut: 'beanie', coat: 'black', scarf: 'olive', skin: 2, eyes: 'half', arm: -1 },
    { hair: 'brown', cut: 'bob', coat: 'camel', scarf: 'wine', eyes: 'half', tilt: -0.08 },
    { hair: 'brown', cut: 'side', coat: 'wine', tie: '#2a375e', tilt: 0.16, arm: 1 },
  ];
/** arka sıra: baş ortası x, y (1×) */
const FAR_AT = [
  [12, 66],
  [80, 70],
  [206, 68],
  [276, 64],
] as const;

type Mood = 'dawn' | 'sun' | 'rain' | 'ev';
const moodOf = (o: SceneOpts): Mood =>
  o.ev ? 'ev' : o.wx === 'sun' ? 'sun' : o.wx === 'rain' ? 'rain' : 'dawn';
const SKY: Record<Mood, readonly (readonly [number, string])[]> = {
  dawn: [
    [18, '#24307a'],
    [36, '#5a5aa6'],
    [52, '#c9788a'],
    [66, '#ff9f6b'],
    [108, '#ffd08a'],
  ],
  sun: [
    [18, '#5a9ad8'],
    [44, '#a9d2ea'],
    [64, '#ffe9b0'],
    [108, '#ffc46a'],
  ],
  rain: [
    [18, '#2c3852'],
    [50, '#4c5a78'],
    [108, '#74829e'],
  ],
  ev: [
    [18, '#1c1440'],
    [38, '#4a2a66'],
    [56, '#a8425e'],
    [70, '#e0703f'],
    [108, '#ff9a4a'],
  ],
};
const AMB: Record<Mood, { near: Light; far: Light; hero: Light; lamp: number }> = (() => {
  const mk = (
    hero: [number, number, number],
    rim: string,
    lamp: string,
    /** oynanan kişinin sağ kenarındaki arka ışık: camdaki göğün rengi */
    back: string,
  ): { near: Light; far: Light; hero: Light; lamp: number } => ({
    hero: { amb: hero, rim: { dx: 1, dy: 0, col: back, k: 0.9, n: 2 } },
    near: {
      amb: hero.map((v, i) => v * [0.7, 0.74, 0.86][i]) as [number, number, number],
      rim: { dx: 0, dy: -1, col: rim, k: 0.42, n: 2 },
    },
    far: { amb: hero.map((v, i) => v * [0.4, 0.45, 0.62][i]) as [number, number, number] },
    lamp: hx(lamp),
  });
  return {
    dawn: mk([0.92, 0.95, 1.06], '#cfe0ff', '#ffb35a', '#b39aff'),
    sun: mk([1.04, 1, 0.94], '#fff0c0', '#ffe08a', '#ffc46a'),
    rain: mk([0.82, 0.88, 1.02], '#b8cbee', '#a9c2f0', '#8fb0ff'),
    ev: mk([0.86, 0.78, 0.96], '#ffc09a', '#ff8a4a', '#ff9a5c'),
  };
})();

/** Camın önündeki gövde: tavan, ışık paneli, cam çerçeveleri, koltuk altı; camlar boş (-1). */
const cabin = (ev: boolean) => {
  const s = new Stage();
  s.px.fill(-1);
  const wall = hx(ev ? '#3a2f4a' : '#39415c'),
    dark = hx(ev ? '#241c33' : '#232941'),
    lite = hx(ev ? '#66557a' : '#6b7698');
  s.rect(dark, 0, 0, PW, 20).rect(wall, 0, 100, PW, PH - 100);
  // tavan: iki floresan panel (perspektifle açılır), ortada havalandırma
  s.bands(
    ev
      ? [
          [0, '#1d1629'],
          [18, '#4a3c5e'],
        ]
      : [
          [0, '#1d2238'],
          [18, '#4d5776'],
        ],
    3,
  );
  for (const [a, b, c, d] of [
    [20, 108, 34, 114],
    [180, 268, 174, 254],
  ]) {
    s.poly(hx(ev ? '#8a7aa6' : '#8fa0c8'), [
      [a - 3, 0],
      [b + 3, 0],
      [d + 2, 10],
      [c - 2, 10],
    ]);
    s.poly(hx(ev ? '#ffe9cf' : '#eef6ff'), [
      [a, 0],
      [b, 0],
      [d, 8],
      [c, 8],
    ]);
  }
  for (let x = 124; x < 168; x += 5) s.rect(dark, x, 2, 3, 6);
  s.rect(lite, 0, 18, PW, 1).rect(INK, 0, 19, PW, 1);
  // cam: üç pencere, yuvarlak köşe, kauçuk fitil
  const glass = [
    [-8, 92],
    [102, 186],
    [196, 296],
  ];
  s.rect(wall, 0, 20, PW, 84);
  for (const [a, b] of glass) {
    s.rect(INK, a - 2, 22, b - a + 4, 79);
    s.rect(lite, a - 2, 101, b - a + 4, 1);
    for (let y = 24; y < 99; y++)
      for (let x = Math.max(0, a); x < Math.min(PW, b); x++) {
        const e = Math.min(y - 24, 98 - y),
          q = Math.min(x - a, b - 1 - x);
        if (e + q >= 4) s.px[y * PW + x] = -1;
      }
  }
  // cam direkleri: ışık alan kenar
  for (const x of [94, 188]) s.rect(lite, x, 20, 1, 82).rect(dark, x + 5, 20, 2, 82);
  return { w: PW, h: PH, px: s.px } as Bitmap;
};

/** Kayan şehir: uzak silüet (pencereleri yanan bloklar) ve yakın karaltı (direk, ağaç, bariyer). */
function skyline(w: number, seed: number, near: boolean, ev: boolean) {
  const r = seeded(seed),
    b = bitmap(w, 80),
    put = (c: number, x: number, y: number, a: number, h: number) => {
      for (let v = Math.max(0, y); v < Math.min(80, y + h); v++)
        for (let u = x; u < x + a; u++) b.px[v * w + (((u % w) + w) % w)] = c;
    };
  if (near) {
    const k = hx(ev ? '#160f22' : '#12162c');
    put(k, 0, 68, w, 12);
    for (let x = 0; x < w; x += 8) put(hx(ev ? '#3a2438' : '#2a3150'), x, 66, 6, 2);
    for (let x = 30; x < w; x += 118) {
      put(k, x, 6, 3, 62);
      put(k, x, 4, 16, 3);
      put(hx(ev ? '#ffb070' : '#ffe0a0'), x + 9, 7, 7, 2);
    }
    return b;
  }
  const body = hx(ev ? '#2a1a3c' : '#262b56'),
    side = hx(ev ? '#3a2450' : '#343a70');
  for (let x = 0; x < w;) {
    const bw = 14 + Math.floor(r() * 20),
      h = 16 + Math.floor(r() * 42);
    put(body, x, 74 - h, bw, h + 6);
    put(side, x, 74 - h, 3, h + 6);
    if (r() < 0.4) put(body, x + Math.floor(bw / 2), 68 - h, 1, 6);
    for (let y = 78 - h; y < 68; y += 5)
      for (let u = x + 5; u < x + bw - 3; u += 4)
        if (r() < 0.34) put(hx(r() < 0.75 ? '#ffd684' : '#9fc6ff'), u, y, 2, 2);
    x += bw + Math.floor(r() * 5);
  }
  return b;
}
const loop = (s: Stage, b: Bitmap, off: number, y: number, k = 1) => {
  const o = ((Math.round(off) % b.w) + b.w) % b.w;
  s.blit(b, -o, y, k);
  if (b.w - o < PW) s.blit(b, b.w - o, y, k);
};

/** Öndeki karaltı: ışık almayan omuz ve tutamağa kalkan kol; kadrajı kapatır, derinlik verir. */
const front = () =>
  cel(PW + 24, PH, (c) => {
    const k = COATS.black.map((v) => mix(v, 0x0b0d1a, 0.62)) as unknown as (typeof COATS)['black'];
    const a = c.ball(k, 6, 172, 62, 44);
    c.crease(a, 1, [
      [20, 132],
      [44, 140],
      [58, 152],
    ]);
    const b = c.limb(k, [
      [316, 170, 26],
      [310, 116, 17],
      [292, 58, 11],
    ]);
    c.crease(b, -1, [
      [298, 104],
      [312, 112],
    ]);
  });

/** tutamak: kayış + halka; `d` alt ucun yatay kayması */
function strap(s: Stage, x: number, d: number, len: number, ev: boolean) {
  const L = hx(ev ? '#5a4a66' : '#5b6480'),
    y1 = 16 + len;
  for (let y = 16; y < y1; y++) {
    const X = x + (d * (y - 16)) / len;
    s.rect(INK, X - 2, y, 5, 1).rect(L, X - 1, y, 3, 1);
  }
  const X = Math.round(x + d),
    g = hx('#d9dfeb'),
    m = hx('#9aa4ba');
  for (let v = 0; v <= 12; v++) {
    const q = 2 + Math.round((v / 12) * 6);
    s.rect(INK, X - q - 1, y1 + v, 4, 1).rect(INK, X + q - 2, y1 + v, 4, 1);
    s.rect(g, X - q, y1 + v, 2, 1).rect(m, X + q - 1, y1 + v, 2, 1);
  }
  s.rect(INK, X - 9, y1 + 13, 19, 4).rect(g, X - 8, y1 + 13, 17, 2);
}

/** fren: 0..1 (yat, tut, geri gel) */
const brake = (t: number) => {
  const q = t % 4.4;
  return q < 1.7
    ? 0
    : q < 2
      ? (q - 1.7) / 0.3
      : q < 2.7
        ? 1 - Math.sin((q - 2) * 9) * 0.12
        : q < 3.3
          ? (3.3 - q) / 0.6
          : 0;
};
const guards = (t: number) => t % 4.4 >= 1.85 && t % 4.4 < 3.7;

export function metroScene(id: PersonaId): PrologScene {
  const who = castOf(id),
    [fx] = who.face,
    top = who.top,
    // çelik gibi duran biri var: fren ona işlemez
    still = id === 'timur',
    cab = [lazy(() => cabin(false)), lazy(() => cabin(true))],
    city = [false, true].map((ev) => [
      lazy(() => skyline(420, 7, false, ev)),
      lazy(() => skyline(354, 11, true, ev)),
    ]),
    cache = new Map<string, Bitmap>();
  const get = (k: string, f: () => Bitmap) => {
    let b = cache.get(k);
    if (!b) cache.set(k, (b = f()));
    return b;
  };
  const near = (i: number, m: Mood) =>
      get(`n${i}${m}`, () =>
        relight(
          fine(() => commuter(NEAR[i]), { ink: 1 }),
          AMB[m].near,
        ),
      ),
    far = (i: number, m: Mood) => get(`f${i}${m}`, () => relight(cel1(FAR[i]), AMB[m].far)),
    hero = (f: Pose, m: Mood) =>
      get(`h${f}${m}`, () => {
        const b = who.figure(f);
        return who.light(crop(b, 0, 0, b.w, Math.min(b.h, PH - 7 + top)), AMB[m].hero);
      }),
    fore = lazy(front);
  const sky = (m: Mood) =>
    get(`sky${m}`, () => {
      const s = new Stage();
      s.bands(SKY[m], 6);
      return { w: PW, h: PH, px: s.px };
    });
  return {
    warm: [
      ...who.warm,
      (o) => cab[o.ev ? 1 : 0](),
      (o) => city[o.ev ? 1 : 0].map((f) => f()),
      (o) => sky(moodOf(o)),
      ...FAR.map((_, i) => (o: SceneOpts) => far(i, moodOf(o))),
      ...NEAR.map((_, i) => (o: SceneOpts) => near(i, moodOf(o))),
      (o) => hero('idle', moodOf(o)),
      () => fore(),
      (o) => hero('guard', moodOf(o)),
    ],
    draw(s, t, o) {
      const m = moodOf(o),
        ev = m === 'ev',
        L = AMB[m],
        b = o.calm ? 0 : brake(t),
        roll = o.calm ? 0 : Math.sin(t * 1.9) * 1.4,
        jig = o.calm ? 0 : Math.round(Math.sin(t * 11) * 0.55),
        lean = (k: number) => Math.round((roll + b * 7) * k);
      // cam: gökyüzü, uzak şehir, yakın direkler (hız çizgisi), yağmur
      s.copy(sky(m).px);
      loop(s, city[ev ? 1 : 0][0](), t * 26, 16);
      loop(s, city[ev ? 1 : 0][1](), t * (150 - b * 60), 24);
      if (m === 'rain' || ev)
        for (let i = 0; i < 46; i++) {
          const y = 24 + ((i * 29 + t * 150) % 74),
            x = (i * 53 + t * -60) % PW;
          s.line(hx('#a9bde8'), [(x + PW) % PW, y], [((x + PW) % PW) - 2, y + 5], 0.5);
        }
      s.blit(cab[ev ? 1 : 0](), 0, jig);
      // cam yansıması: çapraz iki şerit
      s.poly(
        0xffffff,
        [
          [63, 24],
          [77, 24],
          [40, 99],
          [26, 99],
        ],
        0.07,
      ).poly(
        0xffffff,
        [
          [265, 24],
          [273, 24],
          [236, 99],
          [228, 99],
        ],
        0.07,
      );
      // boru + tutamaklar
      s.rect(INK, 0, 12 + jig, PW, 6)
        .rect(hx('#aab4ca'), 0, 13 + jig, PW, 4)
        .rect(hx('#eef3fb'), 0, 13 + jig, PW, 1);
      FAR_AT.forEach(([x, y], i) => s.blit(far(i, m), x - 68 + lean(0.5), y - 41 + jig + (i % 2)));
      [8, 92, 197, 283].forEach((x, i) =>
        strap(s, x, (roll * 1.6 + b * 13) * (0.8 + i * 0.08) + Math.sin(t * 5 + i) * 1.2, 20, ev),
      );
      // iki yandan uyuyan yolcular: frende oynanan kişiye yaslanırlar
      const br = Math.round(Math.sin(t * 1.6) * 0.8);
      s.blit(near(0, m), 40 - 136 + lean(1.2), br);
      s.blit(near(1, m), 250 - 136 + lean(0.8), 72 - 82 - br);
      const hxp = 144 - fx + (still ? 0 : lean(0.7)),
        hy = 9 - top + (still ? 0 : jig);
      s.blit(hero(guards(t) ? 'guard' : 'idle', m), hxp, hy);
      // camdan geçen lamba: sıcak bant yüzlerden kayar
      const q = ((t * 0.62) % 1.9) - 0.3;
      if (q < 1.1 && !o.calm) {
        const X = PW + 40 - q * (PW + 90);
        for (let y = 30; y < PH; y++)
          for (let j = 0; j < 46; j++) {
            const x = Math.round(X + j - (y - 30) * 0.22);
            if (x < 0 || x >= PW) continue;
            const i = y * PW + x,
              c = s.px[i];
            if (c !== INK) s.px[i] = mix(c, L.lamp, j < 8 || j > 37 ? 0.12 : 0.26);
          }
      }
      s.blit(fore(), -12 + lean(1.8), 4 + jig);
      s.vignette(hx('#0b0c18'), 0.45);
    },
  };
}
/** 1:1 yolcu (arka sıra) */
function cel1(p: Commuter): Bitmap {
  const c = commuter(p),
    d = c.pixels();
  return bitmap(c.w, c.h, (x, y) => {
    const i = (y * c.w + x) * 4;
    return d[i + 3] ? (d[i] << 16) | (d[i + 1] << 8) | d[i + 2] : -1;
  });
}
