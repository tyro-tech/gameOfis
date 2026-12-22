import { Cel, type Node, type Pt } from './cel';
import {
  STIFF,
  foeFrames,
  once,
  pick,
  ramp,
  rimmed,
  type EnemyFrame,
  type Foe,
  type FoePose,
  type Joints,
} from './enemy-art';

/**
 * Düşman v2, ofis böcekleri ve Ofis Şahmeranı (huylar docs/design/office-bugs.md, görünüm docs/art/office-bugs.md).
 * İnsansı olanlar zombi iskeletini (`foeFigure`) paylaşır, ötekiler kendi gövdesiyle çizilir. ÖNİZLEME, bağlı değil.
 *  hamam      kabuk kafa, dört kol, altın kart   çömelir, sıçrar, konar      sırtüstü; bacaklar havada mesaiye devam
 *  fitne      üç uçlu taç, kuyruğunda telefon    S çizer, eli ağzında        çöreklenir; telefon hâlâ açık
 *  kene       kırmızı top, sırtında ticket       altı bacak takır takır      sönen balon; ticket'a tik atılır
 *  salyangoz  klasörden kabuk, gözlük, mühür     uzanır, kabuğunu çeker      kabuğa girer; mühür üstüne basılır
 *  sinek      gözlük, kanat, elinde zarf         zikzak çırpar               ters döner; zarf üstüne konar
 *  sahmeran   lavanta kuyruk, ucunda kurşun kalem  kalemi sallayarak kayar   kuyruğu kendine düğüm olur
 * Şahmeran ofis yaratığı: folklor motifi yok (koordinatör 2026-12-22). Taç yalnız Fitne'de (Cenk 2026-12-01).
 * Kare adı, boyu ve kare sayısı (yürüyüş 4) bugünkü gibi + 1 vurulma + en çok 4 ölüm.
 */
type Set = Record<string, () => EnemyFrame>;
const cel = (w: number, h: number, draw: (c: Cel) => void) =>
  once(() => {
    const c = new Cel(w, h);
    draw(c);
    return rimmed(c);
  });
/** Yatan gövde zemine gömülür: son satırda yalnız dış çizgi kalır. */
const floored = (set: Set): Set =>
  Object.fromEntries(
    Object.entries(set).map(([n, f]) => [
      n,
      once((): EnemyFrame => {
        const { w, h } = f(),
          d = f().pixels().slice();
        for (let x = 0; x < w; x++) {
          const k = ((h - 1) * w + x) * 4,
            up = k - w * 4;
          if (!d[k + 3]) continue;
          if (d[up + 3]) d.set([0x15, 0x17, 0x1c, 255], k);
          else d.fill(0, k, k + 4);
        }
        return { w, h, pixels: () => d };
      }),
    ]),
  );
const INK = '#1a171f',
  WHITE = '#efecdf';
const four = (f: (i: number) => FoePose) => Array.from({ length: 4 }, (_, i) => f(i));
const dust = (c: Cel, x: number, y: number, r: number) => {
  for (const [dx, dy] of [
    [-1, 0],
    [-0.7, -2],
    [1, 0],
    [0.75, -2],
  ])
    c.box('#8f8a94', Math.round(x + dx * r), y + dy, 2, 1);
};

// ---------- kadrolu hamamböceği ----------
const SHELL = ramp('#a35a28'),
  CHIT = ramp('#6e3f20');
type At = (x: number, y: number) => Pt;
/** kanat kabuğu ve arkadaki orta kol; `k` salınım, `r` kalınlık */
const carapace = (c: Cel, at: At, k = 0, r = 1) => {
  c.limb(CHIT, [
    [...at(-4, -10.6), 0.9],
    [...at(-8.4, -9.4 + k), 0.9],
    [...at(-10, -6 + k), 0.7],
  ]);
  c.limb(SHELL, [
    [...at(-2.6, -16), 2.6 * r],
    [...at(-4.2, -10), 3.4 * r],
    [...at(-4.4, -5), 1.8 * r],
  ]);
};
/** önde ikinci çift kol: boşta, işaret eder */
const spare = (c: Cel, at: At, k = 0) =>
  c.limb(CHIT, [
    [...at(2.6, -9.6), 0.9],
    [...at(6.6, -8.2 + k), 0.9],
    [...at(8.8, -5.4 + k * 1.5), 0.7],
  ]);
/** iki uzun anten: başın tepesinden biri geriye, biri öne kavis */
const feelers = (c: Cel, hat: Joints['hat'], k = 0) => {
  const L = '#94622f';
  c.line(L, [hat(6, 1), hat(4.4, -1), hat(1, -2), hat(-2, -0.4 + k), hat(-3.4, 2 + k)]);
  c.line(L, [hat(9, 1), hat(10.6, -1), hat(14, -2), hat(16.4, -0.4 - k), hat(17.4, 2 - k)]);
};
const goldCard = (c: Cel, at: At) => {
  const [x, y] = at(-1.4, -12.6).map(Math.round);
  c.box('#dfae38', x, y, 3, 3)
    .px('#fff0b0', x, y)
    .px('#8a6416', x + 1, y + 1);
};
const HAMAM: Foe = {
  id: 'hamam',
  top: 'polo',
  col: ['#d6dbe4', '#aab2c0'],
  tie: '#a3232f',
  leg: ['#4a4358', '#352f42'],
  hair: 'short',
  hairC: '#b8622a',
  flesh: '#7c4824',
  hairMap: [
    '',
    '....hhhhhh',
    '...hHHHhhhhh',
    '..hHHHhhhhhhh',
    '..hHHhhhhhhhh',
    '.hhHhhhhhhhhnn',
    '.hhHhhnnnnnnn',
    '.hhhhn',
    '..hhhn',
    '..hhn',
    '...nn',
  ],
  face: (f, o) => {
    const K = { k: INK, w: WHITE, m: '#d8a868', d: '#3a1f10' };
    if (o.eyes === 'wide') f(['www.wwww', 'wkw.wkkw', 'wkw.wkkw', 'www.wwww'], 6, 6, K);
    else if (o.eyes === 'shut') f(['kkk.kkkk'], 6, 8, K);
    else f(['kkk.kkkk', 'kwk.kwwk', 'kkk.kwkk', '.k...kk.'], 6, 6, K);
    f(o.mouth === 'open' ? ['mddm', 'mddm'] : ['m..m', '.mm.'], 9, 11, K); // kıskaç
  },
  prop: (c, x, y, o) => {
    // koltuğunun altında sicil dosyası
    if (o.v === 9) return;
    c.stamp(
      Math.round(x) - 2,
      Math.round(y) - 3,
      ['LLL...', 'LYYYYY', 'LYYYYd', 'LYddYd', 'LYYYYd', 'dddddd'],
      { L: '#e0ba78', Y: '#c99c54', d: '#94703a' },
    );
  },
};
const roach = (o: FoePose, k = 0): FoePose => ({
  ...o,
  under: (c, at) => carapace(c, at, k),
  after: (c, j) => {
    spare(c, j.at, k);
    feelers(c, j.hat, k);
    goldCard(c, j.at);
    o.after?.(c, j);
  },
});
/** sırtüstü böcek: kollar ve bacaklar havada, sırayla çalışır */
const upturned = (i: number, o: Partial<FoePose> = {}): FoePose => ({
  ...STIFF,
  rot: -Math.PI / 2,
  x: 15,
  y: -5.6,
  head: [0.6, 0],
  feet:
    i % 2
      ? [
          [3, 1],
          [7.6, 3],
        ]
      : [
          [7, 3],
          [2.6, 1],
        ],
  near: i % 2 ? [8.6, 1] : [6, 3],
  far: i % 2 ? [3.6, 3.4] : [6.4, 0],
  v: 9,
  under: (c, at) => carapace(c, at, 0, 0.7),
  after: (c, j) => {
    c.limb(CHIT, [
      [...j.at(3.4, -9.4), 0.8],
      [...j.at(7, i % 2 ? -10.4 : -8.6), 0.8],
      [...j.at(9.6, i % 2 ? -9 : -10.6), 0.7],
    ]);
    feelers(c, j.hat, i % 2 ? 1 : 0);
    goldCard(c, j.at);
  },
  ...o,
});
const HAMAM_FRAMES = () =>
  floored(
    foeFrames(HAMAM, {
      // çömelir, fırlar, havada, konar
      hamam_walk: four((i) =>
        roach(
          {
            feet: pick<[Pt, Pt]>(
              i,
              [
                [0, 0],
                [3, 0],
              ],
              [
                [-4.4, 0.4],
                [-1.4, 0],
              ],
              [
                [-3.4, 4],
                [2.4, 4.4],
              ],
              [
                [2, 0],
                [5, 0],
              ],
            ),
            x: -1,
            y: pick(i, 3, 1, 0, 2),
            lean: pick(i, 3.4, 3.4, 2.4, 1.4),
            head: pick<Pt>(i, [0, 1], [0, 0], [0, 0], [0.4, 1]),
            near: pick<Pt>(i, [-3.6, 4.4], [-2.4, 6], [-4.4, 1.4], [-4, 2.6]),
            far: [3.6, 4.6],
          },
          pick(i, 1, 0, -2, -1),
        ),
      ),
      hamam_hit: [
        roach(
          {
            feet: [
              [-2.6, 0],
              [3, 0.8],
            ],
            x: 1,
            y: 1,
            lean: -3,
            head: [-1.4, 0.4],
            eyes: 'wide',
            mouth: 'open',
            near: [-4.6, 2],
            far: [5, 1],
          },
          -2,
        ),
      ],
      hamam_death: [
        roach({
          ...STIFF,
          rot: -0.5,
          x: 7,
          y: 0.6,
          eyes: 'wide',
          mouth: 'open',
          near: [-4, 1],
          far: [6, -2],
          v: 9,
        }),
        upturned(0, { y: -7, eyes: 'wide', mouth: 'open', dust: 15 }),
        upturned(1),
        upturned(0),
      ],
    }),
  );

// ---------- yılan gövde ----------
const wave = (i: number, k: number) => Math.sin((i * Math.PI) / 2 + k);

// ---------- fitne fücur ----------
const SCALE = ramp('#3f9a63'),
  BELLY = '#dcb850',
  SPOT = '#2a6e46',
  PHONE = { p: '#e2578c', q: '#ffb3cf', d: '#9c3560', s: '#8fe0f0' };
const handset = (c: Cel, x: number, y: number, lit = true) =>
  c.stamp(Math.round(x) - 2, Math.round(y) - 3, ['qpp', 'pss', 'pss', 'pss', 'pss', 'ppd', '.dd'], {
    ...PHONE,
    s: lit ? PHONE.s : '#4a3a4c',
  });
/** çöreklenmiş alt gövde + S çizip kulağa telefon tutan kuyruk */
const serpent = (i: number) => (c: Cel) => {
  const a = wave(i, 0),
    b = wave(i, 1.6);
  const tail: Node[] = [
    [17, 29.6, 2.8],
    [11.4 + a * 0.6, 30, 2.6],
    [6.4 + b * 0.8, 27.4, 2.3],
    [4.6 + a * 0.8, 22.4, 2],
    [7.4 + b * 0.6, 17.6, 1.7],
    [8.4, 13.6, 1.4],
  ];
  handset(c, 8.4, 9.4);
  c.limb(SCALE, tail);
  for (const [x, y] of [
    [12 + a * 0.6, 28],
    [7 + b * 0.8, 26],
    [5 + a * 0.8, 22],
    [8 + b * 0.6, 17],
  ])
    c.px(SPOT, x, y).px(SPOT, x + 1, y + 1);
  // yer halkası: karın şeridi önde
  c.limb(SCALE, [
    [15.4 + a * 0.5, 29.8, 2.8],
    [25.4 + b * 0.8, 29.8, 2.8],
  ]);
  for (let x = 16; x < 28; x += 2) c.box(BELLY, x + Math.round(a * 0.5), 31, 1, 1);
  c.limb(SCALE, [
    [21.6, 27.6, 3],
    [19.6, 24, 3.4],
  ]);
};
/** küçük, üç uçlu altın taç (Cenk 2026-12-01: "Şahmeran gibi"); ölürken (`v` 9) arkaya kayar */
const CROWN: NonNullable<Foe['deco']> = (f, o) => {
  const K = { g: '#e9b83a', y: '#ffe28c', d: '#94641c', r: '#d23c4c' };
  if (o.v === 9)
    f(['....y...', '...gg...', 'y.ggg..y', 'gggrg.gg', '.ggggggg', '..ddgggg', '....dddd'], 1, -2, K);
  else f(['....y....', 'y..ggg..y', 'gg.ggg.gg', 'ggggrgggg', '.ddddddd.'], 4, -3, K);
};
const FITNE: Foe = {
  id: 'fitne',
  top: 'cardigan',
  body: 'slim',
  legless: true,
  col: ['#8a55d6', '#623aa0'],
  shirt: '#f0e6f6',
  leg: ['#3a3f4a', '#2c3038'],
  hair: 'long',
  hairC: '#231d2e',
  flesh: '#e0aa84',
  deco: CROWN,
  face: (f, o) => {
    const K = { k: INK, w: WHITE, l: '#7a4aa8', m: '#b04668', d: '#4a2328' };
    if (o.eyes === 'wide') f(['ww..www', 'wk..wkw', 'ww..www'], 7, 7, K);
    else if (o.eyes === 'shut') f(['kk..kkk'], 7, 9, K);
    else f(['ll..lll', 'wk..wwk'], 7, 8, K);
    f(o.mouth === 'open' ? ['ddd', 'ddd'] : ['m..m', '.mm.'], 9, o.mouth === 'open' ? 11 : 11, K);
  },
  prop: () => {},
};
const badge = (c: Cel, at: At) => {
  const [x, y] = at(-1.6, -12.6).map(Math.round);
  c.box('#d8dbe2', x, y, 3, 3).px('#5b8cff', x + 1, y + 1);
};
const psst: Pick<FoePose, 'near' | 'elbow'> = {
  near: [10.8, -2.4],
  elbow: [
    [-0.4, 3],
    [1, 1],
  ],
};
const FITNE_FRAMES = () =>
  floored(
    foeFrames(FITNE, {
      fitne_walk: four((i) => ({
        feet: STIFF.feet,
        x: 1.4,
        y: 1.6 + wave(i, 0) * 0.5, // taç üst kenara değmesin
        lean: 1.6 + wave(i, 0) * 1.6,
        head: [wave(i, 1.6) * 0.6, 0],
        ...psst,
        far: [5, 4 + wave(i, 1.6)],
        under: serpent(i),
        after: (c, j) => badge(c, j.at),
      })),
      fitne_hit: [
        {
          feet: STIFF.feet,
          x: 0.4,
          y: 1.6,
          lean: -3.4,
          head: [-1.2, 0.4],
          eyes: 'wide',
          mouth: 'open',
          near: [-4.4, 2],
          far: [6, -1.4],
          under: serpent(1),
          after: (c, j) => badge(c, j.at),
        },
      ],
      fitne_death: [
        // çözülür, sallanır
        {
          feet: STIFF.feet,
          x: 1,
          y: 4,
          lean: 4,
          head: [0.6, 1],
          eyes: 'wide',
          mouth: 'open',
          v: 9,
          near: [-3, 5],
          far: [5, 1],
          under: serpent(2),
          after: (c, j) => badge(c, j.at),
        },
        ...[0, 1, 2].map((i): FoePose => ({
          // kendi halkasının içine çöker; telefon açık kalır
          feet: STIFF.feet,
          x: 0,
          y: pick(i, 8, 9.6, 9.6),
          lean: pick(i, 3, 2, 2),
          head: [0.4, 1.4],
          eyes: i ? 'shut' : 'wide',
          mouth: i ? undefined : 'open',
          v: 9,
          near: [2, 5],
          far: [4, 5],
          dust: i ? undefined : 16,
          under: (c) => {
            c.limb(SCALE, [
              [8, 27, 2.6],
              [28, 27, 2.6],
            ]);
          },
          after: (c) => {
            c.limb(SCALE, [
              [6.4, 30, 2.6],
              [31, 30, 2.6],
            ]);
            for (let x = 7; x < 31; x += 2) c.px(BELLY, x, 31);
            for (const x of [10, 16, 22, 28]) c.px(SPOT, x, 28).px(SPOT, x + 1, 29);
            // kuyruk ucu telefonu bırakmaz
            const y = pick(i, 16, 19, 18);
            handset(c, 34, y - 3);
            c.limb(SCALE, [
              [31, 29.6, 2.2],
              [35, 26, 1.8],
              [34, y + 2.6, 1.3],
            ]);
          },
        })),
      ],
    }),
  );

// ---------- ofis şahmeranı (İK maiyeti) ----------
const LAV = ramp('#a583e6'),
  LAVB = '#ddcdf6',
  LAVD = '#7452b8';
/** kuyruk ucu kurşun kalem: silgi kuyrukta, uç havada */
const pencil = (c: Cel, a: Pt, b: Pt) => {
  c.limb(ramp('#e0a93a'), [
    [...a, 1.1],
    [...b, 1.1],
  ]);
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ux = (b[0] - a[0]) / d,
    uy = (b[1] - a[1]) / d;
  c.px('#e8c9a0', b[0] + ux, b[1] + uy).px(INK, b[0] + ux * 2, b[1] + uy * 2);
  c.px('#e58aa0', a[0], a[1]);
};
const lavTail = (i: number) => (c: Cel) => {
  const a = wave(i, 0),
    b = wave(i, 1.6);
  pencil(c, [10 + b, 17.4], [8.6 + b * 2, 11.6]);
  c.limb(LAV, [
    [18, 30, 2.5],
    [12.4 + a * 0.6, 30, 2.3],
    [8.2 + b * 0.7, 27, 2],
    [8.4 + a * 0.6, 22.6, 1.7],
    [9.6 + b, 18.8, 1.3],
  ]);
  c.px(LAVD, 13 + a * 0.6, 28.6)
    .px(LAVD, 9 + b * 0.7, 26)
    .px(LAVD, 9 + a * 0.6, 22);
  c.limb(LAV, [
    [15.6 + a * 0.5, 30.2, 2.4],
    [24.6 + b * 0.8, 30.2, 2.4],
  ]);
  for (let x = 16; x < 27; x += 2) c.px(LAVB, x + Math.round(a * 0.5), 31);
  c.limb(LAV, [
    [21, 28.6, 2.6],
    [19.4, 26, 3],
  ]);
};
/** değerlendirme formu: kutucuklar, bir tik, bir çarpı (yazı yok) */
const form = (c: Cel, x: number, y: number) =>
  c.stamp(
    Math.round(x) - 1,
    Math.round(y) - 4,
    ['.gkkg.', 'bwwwwb', 'brwssb', 'bwwwwb', 'brwssb', 'bwwwwb', 'bbbbbb'],
    { b: '#8a5f3a', g: '#8a5f3a', k: '#aab0bc', w: '#d9d6cc', s: '#8d8d9a', r: '#c4434e' },
  );
const SAHM: Foe = {
  id: 'sahmeran',
  top: 'vest',
  body: 'slim',
  legless: true,
  col: ['#5f4a9c', '#46367a'],
  shirt: '#e6e2f0',
  tie: '#c9485a',
  leg: ['#3a3f4a', '#2c3038'],
  hair: 'side',
  hairC: '#3a2b3a',
  flesh: '#dca17c',
  face: (f, o) => {
    const K = { g: '#7d79a6', w: WHITE, k: INK, m: '#8e4a44', d: '#4a2328' };
    if (o.eyes === 'shut') f(['ggg.ggg', 'kkg.gkk'], 7, 7, K);
    else if (o.eyes === 'wide') f(['ggg.ggg', 'wwg.www', 'wkg.wkw', 'ww..www'], 7, 6, K);
    else f(['ggg.ggg', 'wkg.wwk', 'ww..www'], 7, 7, K);
    f(o.mouth === 'open' ? ['ddd', 'ddd'] : ['mmm'], 9, 11, K);
  },
  prop: (c, x, y, o) => (o.v === 9 ? undefined : form(c, x, y)),
};
/** 40×34 iskelet karesinden 32×28 pencere (ayak ortası ve taban çizgisi eski karedeki yerinde) */
const SAHM_W = 32,
  SAHM_H = 28;
const cropped =
  (f: () => EnemyFrame): (() => EnemyFrame) =>
  () => {
    const s = f().pixels(),
      d = new Uint8ClampedArray(SAHM_W * SAHM_H * 4);
    for (let y = 0; y < SAHM_H; y++)
      d.set(s.subarray(((y + 6) * 40 + 4) * 4, ((y + 6) * 40 + 4 + SAHM_W) * 4), y * SAHM_W * 4);
    return { w: SAHM_W, h: SAHM_H, pixels: () => d };
  };
const knot = (i: number, eyes: FoePose['eyes']): FoePose => ({
  feet: STIFF.feet,
  x: 1,
  y: pick(i, 6, 8, 8),
  lean: 1.4,
  head: [0, 1.4],
  eyes,
  mouth: i ? undefined : 'open',
  near: [3, 4],
  far: [4, 4],
  v: 9,
  dust: i === 1 ? 13 : undefined,
  after: (c) => {
    // iki ilmek ve ortada düğüm: kurdele gibi
    const o = pick(i, 1, 0, 0);
    // sağ ilmek yukarıda, sol ilmek yerde: iki eş halka gözlük gibi okunur
    for (const [s, u] of [
      [-1, 1.4],
      [1, -1.6],
    ])
      c.limb(LAV, [
        [20, 28, 1.7],
        [20 + s * 6.4, 25.4 - o + u, 1.9],
        [20 + s * 10.6, 27.4 + u, 1.9],
        [20 + s * 6.4, 29.4 + u * 0.8, 1.9],
        [20, 29.4, 1.7],
      ]);
    c.limb(LAV, [
      [20, 28, 2.4],
      [17, 31, 1.6],
      [11, 31, 1.2],
    ]);
    c.ball(LAV, 20, 28.4, 3, 2.8);
    c.px(LAVB, 19, 27);
    c.box('#33234f', 12, 28 - o, 3, 1).box('#33234f', 26, 25 - o, 3, 1); // ilmek delikleri
    pencil(c, [29, 24 - o], [31.4, 18 - o]);
  },
});
const SAHM_FRAMES = () =>
  Object.fromEntries(
    Object.entries(
      foeFrames(SAHM, {
        sahmeran_walk: four((i) => ({
          feet: STIFF.feet,
          x: 0.6,
          y: 4 + wave(i, 0) * 0.5,
          lean: 1 + wave(i, 0) * 1.2,
          head: [0, 0.6],
          near: [2, 6],
          far: [5, 4.4],
          under: lavTail(i),
        })),
        sahmeran_hit: [
          {
            feet: STIFF.feet,
            x: 0,
            y: 4,
            lean: -3,
            head: [-1, 0.6],
            eyes: 'wide',
            mouth: 'open',
            near: [-3.4, 2],
            far: [5, 1.4],
            under: lavTail(1),
          },
        ],
        sahmeran_death: [knot(0, 'wide'), knot(1, 'wide'), knot(2, 'shut')],
      }),
    ).map(([n, f]) => [n, once(cropped(f))]),
  );

// ---------- ticket kenesi ----------
const TICK = ramp('#c23a40'),
  TICKH = ramp('#7a2430'),
  LEG = '#4a1a24',
  KW = 28,
  KH = 23;
const TICKET = { w: '#e2dccb', s: '#a9a292', k: '#4a4450', y: '#d9a53a', g: '#3f9a63' };
const ticket = (c: Cel, x: number, y: number, done = false) =>
  c.stamp(
    x,
    y,
    done
      ? ['wwwwwwwwws', 'wwwwwwwgws', '.wgwwwgww.', 'wwwgwgwwws', 'wwwwgwwwws', 'ssssssssss']
      : ['yyyyyyy', 'wwwwwws', '.wkkkw.', 'wwwwwws', 'wkkwwws', 'sssssss'],
    TICKET,
  );
/** ayaklar üçlü takımla: biri basar, öbürü kalkar */
const tick = (i: number, o: { y?: number; eye?: 'wide'; fat?: number } = {}) =>
  cel(KW, KH, (c) => {
    const a = i % 2,
      y = 11.6 + (o.y ?? 0) - a * 0.6,
      f = o.fat ?? 0,
      up = (k: number) => ((k + i) % 2 ? 1.6 : 0),
      sw = pick(i, 1.4, 0, -1.4, 0);
    // arka bacaklar
    for (const [k, x] of [
      [0, 6],
      [1, 11],
      [0, 16],
    ])
      c.line(LEG, [
        [x, y + 4],
        [x - 1.6 - sw, y + 7],
        [x - 2 - sw, 21 - up(k)],
      ]);
    c.ball(TICK, 11, y, 7.6 + f, 7.2 - f);
    c.px('#f0a0a0', 7, y - 4)
      .px('#f0a0a0', 8, y - 5)
      .px('#f0a0a0', 6, y - 3);
    // ön bacaklar + öne uzanan yapışma kolları
    for (const [k, x] of [
      [1, 8],
      [0, 14],
    ])
      c.line(LEG, [
        [x, y + 5],
        [x + 1.4 + sw, y + 7],
        [x + 1.6 + sw, 21 - up(k)],
      ]);
    c.line(LEG, [
      [17, y + 3],
      [21, y + 4 - a],
      [24, y + 2 - a],
    ]);
    c.line(LEG, [
      [17, y + 1],
      [22, y - 6 + a],
      [25, y - 5 + a],
    ]);
    // kafa: tek iri göz, iki diş, kulaklıklı mikrofon
    const hy = y + 0.4;
    c.ball(TICKH, 19.4, hy, 4, 3.8);
    if (o.eye) c.box(WHITE, 18, hy - 3, 4, 4).box(INK, 19, hy - 2, 2, 2);
    else c.box(WHITE, 19, hy - 2, 3, 3).box(INK, 20, hy - 1, 2, 2);
    c.px(WHITE, 21, hy + 3).px(WHITE, 19, hy + 3);
    c.line('#8f95a6', [
      [15, hy - 1],
      [16, hy - 4],
      [19, hy - 5],
    ]);
    c.box('#454b5e', 15, hy - 1, 2, 3);
    c.line('#8f95a6', [
      [16, hy + 2],
      [18, hy + 4],
    ]).px('#5fd39a', 19, hy + 4);
    ticket(c, 5, Math.round(y - 2));
  });
const KENE: Set = {
  kene_walk_0: tick(0),
  kene_walk_1: tick(1),
  kene_walk_2: tick(2),
  kene_walk_3: tick(3),
  kene_hit_0: tick(1, { eye: 'wide', fat: 0.6 }),
  // söner: yamyassı, ticket havada
  kene_death_0: cel(KW, KH, (c) => {
    for (const x of [4, 8, 18, 22])
      c.line(LEG, [
        [x, 19],
        [x + (x < 12 ? -2 : 2), 21],
      ]);
    c.ball(TICK, 13, 18, 9.4, 3);
    c.ball(TICKH, 21, 18.6, 3.2, 2.4);
    c.box(WHITE, 21, 17, 2, 2).px(INK, 22, 18);
    ticket(c, 9, 5);
  }),
  // ticket üstüne konar, tik atılır
  kene_death_1: cel(KW, KH, (c) => {
    c.ball(TICK, 13, 20, 10.4, 1.9);
    c.ball(TICKH, 22, 19.6, 2.8, 2);
    c.box(INK, 21, 19, 3, 1);
    ticket(c, 8, 13, true);
  }),
};

// ---------- onay salyangozu ----------
const SLIME = ramp('#84a56f'),
  SHIRT = ramp('#6d93bd'),
  FOLDERS = ['#bd9350', '#4f7db3', '#c4a066', '#b04e50', '#b98d45'].map((h) => ramp(h)),
  SW = 40,
  SH = 34;
/** klasör yığını kabuk: (x, y) alt orta; `w` ip */
const pile = (c: Cel, x: number, y: number, o: { seal?: boolean; sq?: number } = {}) => {
  const h = 3.4 - (o.sq ?? 0);
  c.box('#c2beb4', Math.round(x) - 6, Math.round(y - h * 5) - 1, 11, 2);
  FOLDERS.forEach((R, i) => {
    const dx = [0, -1, 1, 0, -1][i],
      w = [18, 17, 17, 16, 14][i],
      t = Math.round(y - h * (i + 1)),
      b = Math.round(y - h * i);
    c.rect(R, x - w / 2 + dx, t, w, b - t, (_, v) => (v < t + 1 ? 5 : 3));
    c.box('#c2beb4', Math.round(x + w / 2 + dx) - 1, t + 1, 2, 1); // taşan evrak
  });
  for (let v = Math.round(y - h * 5) - 1; v < y; v++) c.px('#b83a45', Math.round(x) - 3, v);
  c.px('#d8646b', Math.round(x) - 4, Math.round(y - h * 5) - 2).px(
    '#d8646b',
    Math.round(x) - 2,
    Math.round(y - h * 5) - 2,
  );
  if (o.seal)
    c.stamp(
      Math.round(x) - 2,
      Math.round(y - h * 3) - 3,
      [
        'wwwwwwwww',
        'wwRRRRRww',
        'wRwwwwwRw',
        'wRwwwRwRw',
        'wRwRRwwRw',
        'wRwRwwwRw',
        'wwRRRRRww',
        'wwwwwwwww',
      ],
      { w: '#dcd8cc', R: '#c4303c' },
    );
};
/** ıslak imza mührü: ahşap sap, kırmızı taban; (x, y) taban ortası */
const stamper = (c: Cel, x: number, y: number) =>
  c.stamp(
    Math.round(x) - 3,
    Math.round(y) - 7,
    ['..aa..', '.aAAa.', '.aAAa.', '..aa..', '..aa..', 'rRRRRR', 'RRRRRR'],
    {
      a: '#7a5230',
      A: '#a87848',
      r: '#d8646b',
      R: '#b83a45',
    },
  );
interface Snail {
  /** öne uzama */
  st: number;
  /** kabuğun gecikmesi */
  lag: number;
  hy?: number;
  hx?: number;
  hand: Pt;
  wide?: boolean;
}
const snail = (o: Snail) =>
  cel(SW, SH, (c) => {
    const f = 31 + o.st,
      hx = 27 + (o.hx ?? 0) + o.st * 0.5,
      hy = 12 + (o.hy ?? 0);
    // taban: ıslak, öne uzar
    c.poly(
      SLIME,
      [
        [2 + o.lag, 32],
        [8 + o.lag, 28.6],
        [22, 27.6],
        [f - 2, 28.4],
        [f + 1, 31],
        [f, 33],
        [3 + o.lag, 33],
      ],
      (_, y) => (y < 30 ? 5 : y > 31.6 ? 2 : 3),
    );
    pile(c, 12 + o.lag, 29);
    // boyun + gömlek + kravat
    c.limb(SLIME, [
      [25, 29, 3.6],
      [hx - 0.6, hy + 4, 3],
    ]);
    c.limb(SHIRT, [
      [25.2, 27.4, 4.1],
      [hx - 1, hy + 7.4, 3.7],
    ]);
    c.line('#2b3a66', [
      [hx + 0.6, hy + 6],
      [27, 26],
    ]);
    c.px(WHITE, hx - 1, hy + 5).px(WHITE, hx + 2, hy + 5);
    // göz antenleri
    const e1: Pt = [hx - 2.6, hy - 8.4],
      e2: Pt = [hx + 3.6, hy - 8.4 + (o.wide ? 0 : 0.6)];
    c.limb(SLIME, [
      [hx - 1.6, hy - 1, 1],
      [...e1, 0.9],
    ]);
    c.limb(SLIME, [
      [hx + 2, hy - 1, 1],
      [...e2, 0.9],
    ]);
    c.ball(SLIME, hx, hy, 4.6, 3.9);
    // okuma gözlüğü iki antene birden takılı
    for (const [x, y] of [e1, e2]) {
      const X = Math.round(x) - 2,
        Y = Math.round(y) - 2;
      c.box('#3f4256', X - 1, Y - 1, 6, 5).box(WHITE, X, Y, 4, 3);
      c.box(INK, X + (o.wide ? 1 : 2), Y + (o.wide ? 1 : 1), 2, o.wide ? 1 : 2);
      if (!o.wide) c.box('#a9c094', X, Y, 4, 1); // ağır kapak
    }
    if (o.wide) c.box('#4a2328', hx, hy + 1, 3, 2);
    else
      c.line('#4c6040', [
        [hx, hy + 2],
        [hx + 3, hy + 2],
      ]);
    // mühür
    stamper(c, o.hand[0] + 1, o.hand[1] + 5);
    c.limb(SLIME, [
      [hx - 0.6, hy + 9, 1.3],
      [...o.hand, 1.2],
    ]);
  });
const SALYANGOZ: Set = {
  salyangoz_walk_0: snail({ st: 0, lag: 1, hand: [34, 18] }),
  salyangoz_walk_1: snail({ st: 3, lag: 0, hy: 1, hx: 0.6, hand: [35, 17] }),
  salyangoz_walk_2: snail({ st: 4, lag: 1, hy: 1.6, hx: 1, hand: [35, 26] }), // mühürler
  salyangoz_walk_3: snail({ st: 1, lag: 2, hy: 0, hand: [34, 21] }),
  salyangoz_hit_0: snail({ st: -1, lag: 0, hy: 0.4, hx: -2, hand: [33, 14], wide: true }),
  // başını kabuğa çeker
  salyangoz_death_0: cel(SW, SH, (c) => {
    stamper(c, 33, 13);
    c.poly(
      SLIME,
      [
        [4, 32],
        [8, 28],
        [28, 28],
        [31, 31],
        [30, 33],
        [4, 33],
      ],
      (_, y) => (y < 30 ? 5 : 3),
    );
    c.ball(SLIME, 26, 26, 4.4, 3.6);
    for (const x of [24, 30])
      c.box('#3f4256', x - 1, 18, 6, 5)
        .box(WHITE, x, 19, 4, 3)
        .box(INK, x + 1, 20, 2, 1);
    c.line('#6f8a5c', [
      [25, 23],
      [25, 24],
    ]).line('#6f8a5c', [
      [31, 23],
      [28, 25],
    ]);
    pile(c, 15, 30);
  }),
  salyangoz_death_1: cel(SW, SH, (c) => {
    pile(c, 18, 33);
    stamper(c, 21, 9);
    c.box('#3f4256', 28, 29, 5, 4).box('#a9c2cf', 29, 30, 3, 2);
    c.box('#3f4256', 33, 29, 5, 4).box('#a9c2cf', 34, 30, 3, 2);
  }),
  // mühür tepesine iner
  salyangoz_death_2: cel(SW, SH, (c) => {
    dust(c, 19, 31, 15);
    pile(c, 18, 33, { sq: 0.7 });
    stamper(c, 19, 19);
    c.box('#3f4256', 28, 29, 5, 4).box('#a9c2cf', 29, 30, 3, 2);
    c.box('#3f4256', 33, 29, 5, 4).box('#a9c2cf', 34, 30, 3, 2);
  }),
  // onaylandı: kabukta mühür izi
  salyangoz_death_3: cel(SW, SH, (c) => {
    pile(c, 18, 33, { seal: true });
    stamper(c, 34, 32);
  }),
};

// ---------- tümüne yanıtla sivrisineği ----------
const GNAT = ramp('#7383a2'),
  WINGS = ramp('#7ea9bc'),
  VEST = ramp('#a7afc0');
const letter = (c: Cel, x: number, y: number) =>
  c.stamp(Math.round(x), Math.round(y), ['wwwwwwww', 'sswwwwss', 'wwssssww', 'wwwrrwww', 'ssssssss'], {
    w: '#b9b6bf',
    s: '#7f7d90',
    r: '#b83a45',
  });
/** `flap` 1 yukarı … −1 aşağı; dy süzülme */
const gnat = (flap: number, dy: number, wide = false, tilt = 0) =>
  cel(KW, KH, (c) => {
    const y = 11 + dy,
      wing = (dx: number, k: number) =>
        c.poly(
          WINGS,
          [
            [12 + dx, y - 1],
            [9 + dx, y - 1 - flap * 6 * k - 1.5],
            [3 + dx, y - flap * 9 * k - 1],
            [2 + dx, y - flap * 7 * k + 2],
            [7 + dx, y + 1.6],
          ],
          (px) => (px < 6 + dx ? 5 : 3),
          {},
          true,
        );
    wing(3, 0.8);
    // sarkan ince bacaklar
    for (const [x, k] of [
      [10, -1],
      [13, 0],
    ])
      c.line('#343b4e', [
        [x, y + 3],
        [x + k - 1, y + 6],
        [x + k, y + 9],
      ]);
    // çizgili karın
    c.limb(GNAT, [
      [12, y + 2, 2.6],
      [6.4, y + 5 + tilt, 1.7],
      [3.4, y + 6.4 + tilt, 0.9],
    ]);
    c.line('#434c62', [
      [9, y + 1.6],
      [9, y + 5],
    ]).line('#434c62', [
      [6, y + 3],
      [6, y + 6],
    ]);
    c.ball(VEST, 13.6, y + 0.6, 3.6, 3.5);
    c.px('#b83a45', 15, y)
      .px('#b83a45', 15, y + 1)
      .px('#b83a45', 15, y + 2);
    wing(0, 1);
    // hortum
    c.line('#343b4e', [
      [20, y - 1],
      [23, y],
      [26, y + 1.4],
    ]);
    c.ball(GNAT, 18, y - 3, 3.6, 3.4);
    // iki ayrı yuvarlak cam, kırmızı çerçeve
    const g = Math.round(y - 5);
    for (const x of [15, 20]) {
      c.stamp(x, g - 1, ['.rrr.', 'rwwwr', 'rwwwr', 'rwwwr', '.rrr.'], { r: '#c9474f', w: WHITE });
      c.box(INK, x + (wide ? 2 : 3), g + 1, 1, wide ? 1 : 2);
      if (!wide) c.box('#aab6c9', x + 1, g, 3, 1);
    }
    // yana kıvrık ince anten
    c.line('#5a6580', [
      [16, g - 2],
      [14, g - 3],
      [12, g - 2],
    ]);
    if (!wide) letter(c, 15, y + 4);
  });
const SINEK: Set = {
  sinek_walk_0: gnat(0.9, 0),
  sinek_walk_1: gnat(0.2, -0.6, false, 0.6),
  sinek_walk_2: gnat(-0.7, -1, false, 1),
  sinek_walk_3: gnat(0.2, 0, false, 0.4),
  sinek_hit_0: gnat(1, 0, true, -2),
  // ters döner, zarf havada
  sinek_death_0: cel(KW, KH, (c) => {
    letter(c, 9, 3);
    c.poly(
      WINGS,
      [
        [3, 20],
        [8, 17],
        [14, 19],
        [9, 21.8],
      ],
      () => 4,
      {},
      true,
    );
    c.limb(GNAT, [
      [12, 18, 2.4],
      [6, 17, 1.5],
      [3.4, 15, 0.8],
    ]);
    c.ball(VEST, 14, 18, 3.4, 2.9);
    for (const x of [10, 13, 15])
      c.line('#343b4e', [
        [x, 16],
        [x - 1, 13],
        [x + 1, 11],
      ]);
    c.ball(GNAT, 19, 18.4, 3.3, 3);
    c.box('#c9474f', 17, 17, 8, 4).box(WHITE, 18, 18, 2, 2).box(WHITE, 22, 18, 2, 2);
    c.px(INK, 19, 18).px(INK, 23, 18);
  }),
  // zarf üstüne konar; bir bacak hâlâ "yanıtla"da
  sinek_death_1: cel(KW, KH, (c) => {
    c.poly(
      WINGS,
      [
        [2, 21],
        [7, 18],
        [14, 20],
        [9, 21.9],
      ],
      () => 4,
      {},
      true,
    );
    c.limb(GNAT, [
      [12, 19.4, 2],
      [6, 19.6, 1.4],
      [3.4, 18.4, 0.8],
    ]);
    c.ball(VEST, 14, 19.4, 3.4, 2.4);
    c.ball(GNAT, 20, 19.2, 3.2, 2.6);
    c.box('#c9474f', 18, 18, 8, 3).box(WHITE, 19, 19, 2, 1).box(WHITE, 23, 19, 2, 1);
    letter(c, 8, 13);
    c.line('#343b4e', [
      [16, 17],
      [18, 14],
      [17, 11],
    ]);
  }),
};

export const BUG_FRAMES: Set = {
  ...HAMAM_FRAMES(),
  ...FITNE_FRAMES(),
  ...KENE,
  ...SALYANGOZ,
  ...SINEK,
  ...SAHM_FRAMES(),
};
