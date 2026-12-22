import { tones, type Cel, type Pt } from './cel';
import {
  FLAT,
  STIFF,
  foeFrames,
  once,
  pick,
  ramp,
  type EnemyFrame,
  type Foe,
  type FoePose,
  type Joints,
} from './enemy-art';

/**
 * Düşman v2, birinci grup: zombi iskeletini (`foeFigure`) paylaşan sekiz ofis insanı. ÖNİZLEME, oyuna bağlı değil.
 * Her tipin bir silueti (baş ya da eşya), bir yürüyüş huyu ve bir ölüm şakası var; espri davranışa ve sisteme:
 *  yalaka   kalpli göz, alkış      eğilip doğrulur               sırtüstü yatarken de alkışlar
 *  dakika   sarı not, havada parmak  iki adım atar, durup parmak kaldırır  not yüzüne konar, parmak hâlâ havada
 *  torpilli kulağında altın telefon  göğsü önde salınır            devrilir, telefonu kapatmaz
 *  kidemli  sırtında makam koltuğu   ağır ağır, kupasını dökmeden   koltuğu yere iner, içine oturup uyur; kupa dik
 *  fikir    kablosu sarkan ampul     iri adım, gözü arkada          ampul yere düşer, söner
 *  hediye   para taşan zarf          çift tempo koşturur            yerde de zarfı uzatır, bozukluklar saçılır
 *  kseg     tepsi                    ayak sürür, sıranın önüne bakar  yere oturur, tepsisini kucağına alıp yer
 *  dasher   kırmızı dosya, turuncu kravat  telaşlı koşu; uyarı, atılış, yorgun ayrı  yerde kayar, dosyayı teslim eder
 *  guard    kasket, telsiz, anahtar   ağır devriye, telsizi ağzına götürür  (düşman değil, ölümü yok)
 * Kare 40×34, çapa ve adlar bugünkü gibi; hareket kareleri aynı sayıda + 1 vurulma + 4 ölüm.
 */
type Key = Record<string, string>;
/** harita, (gx, gy) tutma noktası (x, y)'ye gelir */
const put = (c: Cel, x: number, y: number, rows: string[], key: Key, gx: number, gy: number) =>
  c.stamp(Math.round(x) - gx, Math.round(y) - gy, rows, key);

const HAIR = {
  slick: [
    '',
    '......hhhhhh',
    '....hhHHHHhhh',
    '...hhHHhhhhhhh',
    '..hhHhhhhhhnn',
    '..hhhhhnn',
    '..hhhhn',
    '..hhhn',
    '..hhn',
    '..nn',
  ],
  wild: [
    '...h..hh...h',
    '..hh.hhh.hhh',
    '.hhhhhHhhhhhh',
    '..hhHHHhhhhhhh',
    'hhhHHhhhhhhhn',
    '.hhHhhhnhhnhn',
    '..hhhhn.n..n',
    '.hhhhn',
    '..hhn',
    '..hn',
    '..n',
  ],
  wind: [
    '',
    '...hhhhhhhh',
    '.hhhHHhhhhhh',
    'hhhHHhhhhhhhh',
    '..hhhhhhhhhn',
    'hhhhhhnn.nn',
    '.hhhhn',
    '..hhn',
    '.hhn',
    '..n',
  ],
};
const INK = '#1d1820',
  WHITE = '#f4f1e8',
  LIP = '#8e4a44';
/** insan yüzü: iki göz (öndeki iri), kaş, ağız. `look` bebek yeri, `shut` kapalı göz */
const human =
  (
    brow: string,
    mouth: Partial<Record<'rest' | 'hurt', string[]>> = {},
    look: 'fwd' | 'back' = 'fwd',
  ): NonNullable<Foe['face']> =>
  (f, o) => {
    const K = { w: WHITE, k: INK, b: brow, m: LIP, d: '#4a2328' };
    if (o.eyes === 'shut') f(['kk..kkk'], 7, 9, K);
    else if (o.eyes === 'wide') f(['ww..www', 'wk..wkw', 'ww..www'], 7, 7, K);
    else f(look === 'fwd' ? ['bb..bbb', 'wk..wwk', 'wk..wwk'] : ['bb..bbb', 'kw..kww', 'kw..kww'], 7, 7, K);
    f(o.mouth === 'open' ? (mouth.hurt ?? ['ddd', 'ddd']) : (mouth.rest ?? ['mmm']), 9, 11, K);
  };

// ---------- ortak pozlar ----------
/** sırtüstü yatış (kök) */
const BACK = { ...STIFF, rot: -Math.PI / 2, x: 15, y: -5, head: [0.6, 0] as Pt };
const HIT = (near: Pt, far: Pt, o: Partial<FoePose> = {}): FoePose => ({
  feet: [
    [-2.6, 0],
    [3, 0.8],
  ],
  x: -2,
  lean: -4,
  head: [-1.6, 0.4],
  eyes: 'wide',
  mouth: 'open',
  near,
  far,
  ...o,
});
/** temas, iniş, geçiş × 2; `s` adım boyu, `h` diz kalkışı */
const step = (i: number, s: number, h: number): [Pt, Pt] => {
  const f = (j: number): Pt =>
    pick<Pt>(j, [s, 0], [s * 0.35, 0], [-s * 0.45, 0], [-s, 0.5], [-s * 0.3, h], [s * 0.6, h * 0.7]);
  return [f(i), f(i + 3)];
};
const walk = (f: (i: number) => FoePose) => Array.from({ length: 6 }, (_, i) => f(i));

// ---------- yalaka ----------
const HEART: Key = { p: '#ec5585', q: '#ff9dbd', d: '#b23a63' };
const heart = (c: Cel, x: number, y: number, v = 0) => {
  if (v === 1)
    put(c, x, y, ['.pp..pp.', 'pqp.pppd', 'ppp..ppd', '.pp.ppd.', '..p.pd..', '....d...'], HEART, 4, 6);
  else if (v === 0)
    put(c, x, y, ['.pp.pp.', 'pqpppdp', 'pppppdp', '.pppdp.', '..pdp..', '...d...'], HEART, 3, 6);
  else put(c, x, y, ['.p.p.', 'pqppd', '.ppd.', '..d..'], HEART, 2, 4);
};
const YALAKA: Foe = {
  id: 'yalaka',
  top: 'suit',
  col: ['#7e45cc', '#5a2f98'],
  leg: ['#5f35a0', '#472878'],
  shirt: '#ffffff',
  tie: '#e6b422',
  hair: 'short',
  hairMap: HAIR.slick,
  hairC: '#1a1622',
  flesh: '#dca17c',
  face: (f, o) => {
    if (o.eyes === 'wide') f(['ww..www', 'wk..wkw', 'ww..www'], 7, 7, { w: WHITE, k: INK });
    else f(['h.h.h.h', 'hhh.hhh', '.h...h.'], 6, 7, { h: '#ee4a7c' });
    f(o.mouth === 'open' ? ['dddd', '.dd'] : ['wwww', '.ww'], 8, 11, { w: WHITE, d: '#4a2328' });
  },
  prop: (c, x, y, o) => {
    if (o.v !== 9) heart(c, o.item ? x : x + 3, o.item ? y : y - 3 - (o.v === 2 ? 1 : 0), o.v);
  },
};
/** eller göğüs önünde: açık ya da kapalı alkış */
const clap = (on: boolean): Pick<FoePose, 'near' | 'far'> =>
  on ? { near: [11, 3.4], far: [5, 2.8] } : { near: [8, 4.4], far: [6, 1.6] };
const yalakaWalk = walk((i) => ({
  feet: step(i, 2.8, 1.4),
  y: pick(i, 0, 1, 2, 1, 0, 0),
  lean: pick(i, 2, 4, 6, 5, 3, 1.4),
  head: pick<Pt>(i, [0, 0], [0.4, 1], [0.8, 2], [0.4, 1], [0, 0], [0, 0]),
  ...clap(i % 2 === 0),
  v: i % 2 ? 0 : 2,
}));
const yalakaIdle = Array.from({ length: 4 }, (_, i): FoePose => ({
  feet: STIFF.feet,
  y: pick(i, 0, 0, 1, 1),
  lean: pick(i, 1.6, 2.4, 3.4, 2.4),
  ...clap(i % 2 === 0),
  v: i % 2 ? 0 : 2,
}));

// ---------- bir dakikan var mı ----------
const NOTE: Key = { y: '#f0cb48', Y: '#fbe27e', s: '#bf9a2c', b: '#8a6d1c' };
const note = (c: Cel, x: number, y: number) =>
  put(
    c,
    x,
    y,
    ['YYYYYYYY', 'Yyyyyyyy', 'yybbbbyy', 'yyyyyyyy', 'yybbbyyy', 'yyyyyyys', 'yyyyyyss', 'yyyyyss.'],
    NOTE,
    1,
    5,
  );
/** havadaki işaret parmağı: elden `up` yönünde 3 px */
const finger = (c: Cel, h: Pt, dx = 0) =>
  c
    .box('#d99a72', Math.round(h[0] - 0.5) + dx, Math.round(h[1]) - 5, 2, 5)
    .box('#ecb592', Math.round(h[0] - 0.5) + dx, Math.round(h[1]) - 5, 1, 4);
const DAKIKA: Foe = {
  id: 'dakika',
  top: 'polo',
  col: ['#2f9c8c', '#227468'],
  leg: ['#3f4552', '#2e333d'],
  hair: 'side',
  hairC: '#7a4a2c',
  flesh: '#d99a72',
  face: human('#5a3420', { rest: ['.dd', '.dd'] }),
  prop: (c, x, y, o) =>
    o.item ? put(c, x, y, ['YYYYYYYY', 'yyyyyyys', 'ssssssss'], NOTE, 4, 3) : note(c, x, y),
};
const dakikaWalk = walk((i) => {
  const stop = i > 3;
  return {
    feet: stop
      ? [
          [-2, 0],
          [2.4, 0],
        ]
      : step(pick(i, 0, 1, 3, 4), 4, 1.8),
    y: stop ? (i === 4 ? 1 : 0) : 0,
    lean: stop ? 0.6 : 3.4,
    head: stop ? [0.8, 0] : [1, 0],
    near: stop ? [-2.8, -4.6 - (i - 4)] : [-2.6, -2.4],
    elbow: [
      [-2.4, 2.4],
      [0.2, 0.8],
    ],
    far: stop ? [6, 1.6] : [5.4, 3.4],
    after: (c, j) => finger(c, j.near),
  };
});

// ---------- torpilli ----------
const PHONE: Key = { g: '#e2b63a', G: '#a87f1e', k: '#2a2430', w: '#fff0b0' };
/** arkası dönük altın telefon: kulaktan ağza eğik levha, köşede kamera, üstünde parmaklar */
const phoneAtEar = (c: Cel, j: Joints) =>
  put(
    c,
    j.near[0],
    j.near[1],
    ['ggg...', 'gkgg..', 'gggG..', '.gggG.', 'fgggG.', '.ffggG', '..fggG', '...gGG'],
    { ...PHONE, f: '#cf8f68' },
    1,
    4,
  );
const TORPILLI: Foe = {
  id: 'torpilli',
  top: 'suit',
  col: ['#2b3f74', '#1f2e58'],
  leg: ['#24355f', '#1a2747'],
  shirt: '#ffffff',
  tie: '#e6b422',
  hair: 'side',
  hairC: '#4a2c1c',
  flesh: '#cf8f68',
  face: (f, o) => {
    f(['kkkkkkkk', 'kskk.skk', '.kk..kk.'], 6, 7, { k: '#14121a', s: '#8fa4d8' });
    f(o.mouth === 'open' ? ['ddd', 'ddd'] : ['..m', 'mm.'], 9, 11, { m: LIP, d: '#4a2328' });
  },
  prop: () => {},
};
const EAR: Pick<FoePose, 'near' | 'elbow'> = {
  near: [0.8, -6],
  elbow: [
    [-4.4, 2.6],
    [1.4, 1],
  ],
};
const torpilliWalk = walk((i) => ({
  feet: step(i, 4.6, 1.2),
  y: pick(i, 1, 0, -1, 1, 0, -1),
  lean: pick(i, -1.4, -1.8, -2.2, -1.8, -1.4, -1),
  head: pick<Pt>(i, [0, 0], [-0.4, 0], [-0.4, 0], [0, 0], [0.4, 0], [0.4, 0]),
  ...EAR,
  far: pick<Pt>(i, [5.4, 5], [6.6, 3], [7.4, 1], [7, 0.6], [6, 2.4], [5.2, 4.4]),
  after: phoneAtEar, // altın pırıltıyı oyun çizer (GameScene)
}));

// ---------- kıdemli ----------
const LEATHER = ramp('#8a4438'),
  STEEL = ramp('#7d8798');
/** sırtta taşınan makam koltuğu: yüksek arkalık, oturak, yıldız ayak */
const chair = (c: Cel, at: Joints['at']) => {
  c.limb(STEEL, [
    [...at(-10.4, -6), 0.9],
    [...at(-10.4, -2.6), 0.9],
  ]);
  c.limb(
    STEEL,
    [
      [...at(-14, -2.2), 0.95],
      [...at(-6.8, -2.2), 0.95],
    ],
    { edge: 'none' },
  );
  c.poly(LEATHER, [at(-15, -9.4), at(-6, -9.4), at(-6, -6), at(-14.6, -6)], () => 3);
  c.poly(
    LEATHER,
    [at(-8.6, -25), at(-4.6, -25), at(-3.6, -23), at(-3.6, -8), at(-9, -8), at(-9.6, -23)],
    (x) => (x < at(-7.6, -16)[0] ? 5 : 3),
    {},
    true,
  );
};
const MUG: Key = { w: '#e8e4da', s: '#b2aea8', r: '#c4433f', k: '#5a3626' };
const mug = (c: Cel, x: number, y: number, v = 0) => {
  put(c, x, y, ['wkkkw...', 'wwwwsss.', 'rrrrs..s', 'rrrrs..s', 'wwwwsss.', '.wwws...'], MUG, 0, 4);
  const up = Math.round(y) - 6;
  c.px('#d8dbe4', Math.round(x) + 1 + (v & 1), up).px('#b7bcc9', Math.round(x) + 2 - (v & 1), up - 2);
};
const KIDEMLI: Foe = {
  id: 'kidemli',
  top: 'cardigan',
  col: ['#8c5f38', '#684526'],
  shirt: '#e9e4d6',
  leg: ['#50535f', '#3c3f49'],
  hair: 'side',
  hairC: '#b9b9c2',
  skin: 'green',
  face: (f, o) => {
    const K = { g: '#5d6076', w: '#f1f4e2', k: INK, m: '#39222a', h: '#c9c9cf' };
    f(
      o.eyes === 'wide'
        ? ['gggggggg', 'gwwggwwwg', 'gwkggwkwg', '.gg..ggg']
        : o.eyes === 'shut'
          ? ['gggggggg', 'g..gg...g', 'gkkggkkkg', '.gg..ggg']
          : ['gggggggg', 'gwwggwwwg', 'gwkggwkkg', '.gg..ggg'],
      6,
      6,
      K,
    );
    f(o.mouth === 'open' ? ['hhhh', '.mm', '.mm'] : ['hhhhh', '.mm'], 8, 10, K);
  },
  prop: (c, x, y, o) => mug(c, x, y, o.v),
};
/** göğüste kıdem rozeti */
const rosette = (c: Cel, j: Joints) => {
  const [x, y] = j.at(-1.6, -13.4).map(Math.round);
  c.box('#e6b83c', x, y, 2, 2)
    .px('#fff0b0', x, y)
    .px('#b5443c', x, y + 2)
    .px('#b5443c', x + 1, y + 2);
};
/** koltuk yere iner: ayak ucu 12, oturak yüksekliği `y` */
const seat = (c: Cel, y = 25) => {
  c.limb(STEEL, [
    [15.5, y, 0.9],
    [15.5, 31, 0.9],
  ]);
  c.limb(
    STEEL,
    [
      [11, 31.4, 0.95],
      [20, 31.4, 0.95],
    ],
    { edge: 'none' },
  );
  c.poly(
    LEATHER,
    [
      [8, y - 16],
      [12, y - 16],
      [13, y - 14],
      [13, y],
      [8, y],
      [7, y - 14],
    ],
    (x) => (x < 9.4 ? 5 : 3),
    {},
    true,
  );
  c.poly(
    LEATHER,
    [
      [9, y - 1],
      [22, y - 1],
      [22.6, y + 2.4],
      [9, y + 2.4],
    ],
    (_, v) => (v < y + 0.4 ? 5 : 3),
  );
};
const kidemliWalk = walk((i) => ({
  feet: step(i, 2.6, 0.8),
  x: 2,
  y: pick(i, 1, 1, 0, 1, 1, 0),
  lean: pick(i, 2, 2.4, 2, 2, 2.4, 2),
  head: [0, pick(i, 0, 1, 1, 0, 1, 1)],
  near: [2.4, 1.4],
  far: [5, pick(i, 3.6, 3.2, 3.8, 3.6, 3.2, 3.8)],
  v: i >> 1,
  under: chair,
  after: rosette,
}));

/** koltuğa oturuş: dizler öne kırık, tabanlar yerde */
const KSIT: Omit<FoePose, 'far'> = {
  feet: [
    [8.6, 0],
    [10, 0],
  ],
  x: -3,
  knee: [2.8, -2.6],
  near: [3, 4],
  after: rosette,
};

// ---------- fikir hırsızı ----------
const bulb = (c: Cel, x: number, y: number, lit: boolean, rays = false) => {
  put(
    c,
    x,
    y,
    ['..yyy..', '.ywyyy.', 'ywwyyyY', 'ywyyyyY', 'yyyoyyY', '.yyoyY.', '..yoY..', '..ggG..', '..GGG..'],
    lit
      ? { y: '#f7d24a', w: '#fff6c8', Y: '#d79f2c', o: '#a8641c', g: '#a4adbc', G: '#6b7485' }
      : { y: '#6d6a78', w: '#98969f', Y: '#514e5c', o: '#3a3742', g: '#8a93a2', G: '#5c6475' },
    3,
    9,
  );
  if (rays)
    for (const [a, b] of [
      [-6, -6],
      [6, -6],
      [5, -10],
      [-5, -10],
    ])
      c.px('#ffe58a', Math.round(x) + a, Math.round(y) + b);
};
const FIKIR: Foe = {
  id: 'fikir',
  top: 'polo',
  col: ['#2f9a5c', '#217044'],
  leg: ['#3a4152', '#2b303d'],
  hair: 'short',
  hairMap: HAIR.wild,
  hairC: '#e0802c',
  flesh: '#e2aa84',
  face: human('#8a4a18', { rest: ['mmmm'] }, 'back'),
  prop: (c, x, y, o) => bulb(c, x, y + (o.item ? 0 : 1), o.v !== 9, o.v === 1),
};
/** sökülen ampulün sarkan kablosu */
const cable = (c: Cel, j: Joints, sway: number) => {
  const [x, y] = j.far;
  c.line('#3c4150', [
    [x + 1, y + 1],
    [x + 2 + sway * 0.4, y + 5],
    [x + 1 + sway, y + 9],
    [x + 2 + sway * 1.4, y + 11],
  ]).px('#c98a3c', x + 2 + sway * 1.4, y + 12);
};
const fikirWalk = walk((i) => ({
  feet: step(i, 5.4, 3.4),
  y: pick(i, 1, 0, -1, 1, 0, -1),
  lean: pick(i, 3, 3.4, 3, 3, 3.4, 3),
  head: [0, 0],
  near: pick<Pt>(i, [-3.4, 4.4], [-2.4, 5.6], [0.6, 6.4], [3, 5.4], [1, 6.2], [-2, 5.6]),
  far: [6.2, -4.6],
  elbow: [
    [-1.4, 1],
    [1.4, 1.6],
  ],
  v: i % 3 === 0 ? 1 : 0,
  after: (c, j) => cable(c, j, pick(i, -2, -3, -1, -2, -3, -1)),
}));

// ---------- hediye parası toplayan ----------
const envelope = (c: Cel, x: number, y: number) =>
  put(
    c,
    x,
    y,
    ['..gGg.gg.', '.gGGgGGg.', 'EeeeeeeeE', 'eEeeeeeEe', 'eeEhehEee', 'eeehhheee', 'eeeehieee', 'ssssssssi'],
    { g: '#7cc48a', G: '#4f9463', E: '#b69a62', e: '#ecdcb2', s: '#c4ab74', h: '#e0455a', i: '#c4ab74' },
    1,
    5,
  );
const HEDIYE: Foe = {
  id: 'hediye',
  top: 'cardigan',
  col: ['#ec7fb0', '#bd5a88'],
  shirt: '#fbe9ee',
  leg: ['#4a4056', '#372f42'],
  hair: 'bun',
  hairC: '#7a4630',
  flesh: '#e0a57f',
  face: human('#4c2c1c', { rest: ['wwww', '.mm'] }),
  prop: (c, x, y) => envelope(c, x, y),
};
const coins = (c: Cel, at: Pt[]) =>
  at.forEach(([x, y]) =>
    c
      .box('#f0c84a', x, y, 2, 2)
      .px('#fff0b0', x, y)
      .px('#a87f1e', x + 1, y + 1),
  );
/** çift tempo: üç karede bir tam adım */
const hediyeWalk = walk((i) => ({
  feet: pick<[Pt, Pt]>(
    i,
    [
      [4, 0],
      [-4, 1.4],
    ],
    [
      [0.4, 0],
      [0.6, 3],
    ],
    [
      [-3.6, 1.6],
      [3.8, 0],
    ],
  ),
  y: pick(i, 1, -1, 1),
  lean: 3.4,
  head: [0.4, 0],
  near: pick<Pt>(i, [-3.6, 4.2], [-1, 6], [3, 5]),
  far: pick<Pt>(i, [5.6, 3], [6.4, 0.6], [5.6, 3], [5.6, 3.4], [6.4, 1], [5.6, 3.4]),
}));

// ---------- kuyruktaki ----------
const tray = (c: Cel, x: number, y: number) =>
  put(
    c,
    x,
    y,
    ['...oo..www...', '.roooowwwwwg.', 'wwwwwwwwwwggg', 'BBBBBBBBBBBBB', '.bbbbbbbbbbb.'],
    { o: '#e09a48', r: '#c4543c', w: '#e6e2d8', g: '#6fae5c', B: '#b98a56', b: '#80592f' },
    3,
    3,
  );
const KSEG: Foe = {
  id: 'kseg',
  top: 'polo',
  col: ['#7fb0e4', '#5c88ba'],
  leg: ['#484d5a', '#363a45'],
  hair: 'side',
  hairC: '#4a2e1e',
  flesh: '#c98b64',
  face: human('#3a2418', { rest: ['.mm'] }),
  prop: (c, x, y, o) => (o.item ? tray(c, x - 3, y - 1) : tray(c, x, y + 1)),
};
const both: Pick<FoePose, 'near' | 'far'> = { near: [8.4, 5], far: [5, 4.4] };
const ksegWalk = walk((i) => ({
  feet: pick<[Pt, Pt]>(
    i,
    [
      [2, 0],
      [-1.8, 0],
    ],
    [
      [1.4, 0],
      [-1, 0],
    ],
    [
      [0, 0],
      [1.6, 0],
    ],
    [
      [-1.6, 0],
      [2.2, 0],
    ],
    [
      [-0.8, 0],
      [1.6, 0],
    ],
    [
      [1.4, 0],
      [0.6, 0],
    ],
  ),
  x: -1,
  lean: pick(i, 0, 0.4, 0.8, 1, 0.8, 0.4),
  // sıranın önüne bakar: boyun uzar
  head: pick<Pt>(i, [0, 0], [0.4, 0], [1.6, 0], [2.6, -1], [2.6, -1], [1, 0]),
  ...both,
}));
/** yere oturuş: bacaklar önde */
const SIT: Pick<FoePose, 'feet' | 'y' | 'x'> = {
  feet: [
    [8, 0],
    [9.6, 0],
  ],
  x: -4,
  y: 5.4,
};

// ---------- deadline koşucusu ----------
const FOLDER: Key = { r: '#e0404c', R: '#ff8078', d: '#a02634', w: '#f0ece2' };
const folder = (c: Cel, x: number, y: number, v = 0) =>
  v === 1
    ? put(c, x, y, ['wwwwwwwww', 'RRrrrrrrr', 'rrrrrrrrd', 'rrrrrrrrd', 'ddddddddd'], FOLDER, 1, 2)
    : put(
        c,
        x,
        y,
        ['RRrrrw', 'Rrrrrw', 'Rrrrdw', 'rrrrdw', 'rrrrdw', 'rrrrdw', 'rrrrdw', 'ddddd.'],
        FOLDER,
        1,
        5,
      );
const TIE = tones('#6a3010', '#a8511c', '#d96e26', '#ff8a3a', '#ff8a3a', '#ffb27a');
/** boyundan savrulan kravat: `(dx, dy)` uç */
const tie = (c: Cel, at: Joints['at'], dx: number, dy: number) => {
  const a = at(2.2, -15.2);
  c.limb(
    TIE,
    [
      [a[0], a[1], 0.9],
      [a[0] + dx * 0.5, a[1] + dy * 0.6, 1.1],
      [a[0] + dx, a[1] + dy, 1.3],
    ],
    { edge: 'none' },
  );
};
const drops = (c: Cel, at: Pt[]) => at.forEach(([x, y]) => c.box('#a8dcff', x, y, 1, 2));
const DASHER: Foe = {
  id: 'dasher',
  top: 'polo',
  col: ['#e4e8ee', '#b4c0ce'],
  leg: ['#4a5162', '#343a48'],
  hair: 'short',
  hairMap: HAIR.wind,
  hairC: '#7a4726',
  flesh: '#dfa27a',
  face: (f, o) => {
    const K = { w: WHITE, k: INK, b: '#4a2a16', d: '#4a2328' };
    if (o.eyes === 'shut') f(['kk..kkk'], 7, 9, K);
    else if (o.v === 1)
      f(['bb....b', '.bb.bb.', 'wk..wkk'], 7, 7, K); // hedefe kilitli
    else f(['bb..bbb', 'wk..wwk', 'wk..wwk'], 7, 7, K);
    f(o.mouth === 'open' ? ['ddd', 'ddd'] : ['www'], 9, 11, K);
  },
  prop: (c, x, y, o) => folder(c, x, y, o.v),
};
const dasherWalk = walk((i) => ({
  feet: step(i, 5, 3),
  y: pick(i, 1, 0, -1, 1, 0, -1),
  lean: 4,
  head: [0.6, 0],
  near: pick<Pt>(i, [-4, 3.6], [-2.6, 5], [1, 5.6], [3.6, 4], [1, 5.6], [-2.6, 5]),
  far: pick<Pt>(i, [4.6, 2], [4.8, 1.4], [5, 1], [4.6, 2], [4.8, 1.4], [5, 1]),
  mouth: 'open',
  after: (c, j) => {
    tie(c, j.at, pick(i, -1, -2, -3, -1, -2, -3), 6);
    drops(c, [[pick(i, 11, 10, 9, 11, 10, 9), pick(i, 8, 9, 11, 8, 9, 11)]]);
  },
}));
const dasherTele = [0, 1].map((i): FoePose => ({
  feet: [
    [-7, 0.4],
    [4.4, 0],
  ],
  x: -1,
  y: 3 + i,
  lean: 5,
  head: [0.6, 1],
  near: [-1, 6],
  far: [4.6, 3],
  v: 1,
  after: (c, j) => {
    tie(c, j.at, 0, 6);
    drops(c, [[pick(i, 14, 13), pick(i, 10, 12)]]);
  },
}));
/** yatay atılış: gövde öne serilir, arka bacak dümdüz geride, dosya önde, kravat arkada */
const dasherDash = [0, 1].map((i): FoePose => ({
  feet: pick<[Pt, Pt]>(
    i,
    [
      [-12.4, 6.4],
      [3.4, 0],
    ],
    [
      [-11.8, 8],
      [1, 0.4],
    ],
  ),
  x: -2,
  y: 2.4 + i,
  lean: 11,
  head: [1.6, 2],
  near: [-8, 0.6],
  far: [4.8, 1.8],
  v: 1,
  mouth: 'open',
  under: (c, at) => tie(c, at, -15, -3 + i),
}));
const dasherTired = [0, 1].map((i): FoePose => ({
  feet: [
    [-3, 0],
    [3.4, 0],
  ],
  x: -1,
  y: 2 + i,
  lean: 5,
  head: [0.6, 2],
  eyes: 'shut',
  mouth: 'open',
  near: [1.4, 6],
  far: [2.6, 6.4 - i],
  after: (c, j) => {
    tie(c, j.at, 1, 6);
    drops(
      c,
      pick<Pt[]>(
        i,
        [
          [33, 9],
          [14, 8],
        ],
        [
          [34, 12],
          [12, 6],
        ],
      ),
    );
  },
}));

// ---------- kapı görevlisi ----------
// Düşman değil (kovulma sahnesi, eğitim ve kapı): yalnız devriye yürüyüşü, vurulma ve ölüm karesi yok.
const RADIO: Key = { k: '#2b2f3c', K: '#4c5266', g: '#5fd39a' };
const GUARD: Foe = {
  id: 'guard',
  top: 'suit',
  col: ['#2f4c86', '#223a68'],
  shirt: '#b9d2ee',
  tie: '#1d2636',
  leg: ['#2a3f6c', '#1f3054'],
  hair: 'short',
  hairC: '#1b1a22',
  flesh: '#d39a74',
  // siperliğin altından her şeyi görmüş bakış
  face: (f) => {
    f(['ww..www', 'wk..wwk', 'wk..wwk'], 7, 7, { w: WHITE, k: INK });
    f(['mmm'], 9, 11, { m: LIP });
  },
  // kasket: siperlik önde, ortada düz altın kokart
  deco: (f) =>
    f(
      ['...cccccccc', '..cCCCccccccc', '..cCccccggccc', '..cccccccgccc', '..bbbbbbbbbbb', '.........vvvvv'],
      1,
      0,
      { c: '#3a5a9a', C: '#5577ba', g: '#e6b83c', b: '#1a2742', v: '#131a2b' },
    ),
  prop: (c, x, y) =>
    put(c, x, y, ['k....', 'k....', 'kKKk.', 'kkkk.', 'kgKk.', 'kkkk.', 'kkkk.'], RADIO, 1, 5),
};
/** ağır devriye: dört karede bir telsizi ağzına götürür */
const guardWalk = walk((i) => ({
  feet: step(i, 3.4, 1),
  y: pick(i, 1, 0, 0, 1, 0, 0),
  lean: pick(i, 0, 0.3, 0.6, 0.3, 0, -0.3),
  head: pick<Pt>(i, [0, 0], [0, 0], [0.4, 0], [0.4, 0], [0, 0], [0, 0]),
  near: pick<Pt>(i, [-1.6, 7.6], [-0.8, 7.8], [0.6, 7.8], [1.4, 7.4], [0.6, 7.8], [-0.8, 7.8]),
  far: pick<Pt>(i, [5, 5], [5.4, 3], [6, -0.6], [6, -1], [5.4, 2.6], [5, 5]),
  after: (c, j) => {
    const [x, y] = j.at(-2, -7.4).map(Math.round); // kemerde anahtarlar
    c.px('#e6c25a', x, y).px('#e6c25a', x + (i % 2), y + 1);
  },
}));

// ---------- kare tablosu ----------
const yalaka = once(() => ({
    yalaka_walk: yalakaWalk,
    yalaka_idle: yalakaIdle,
    yalaka_hit: [HIT([-4.6, 2], [6, -1], { v: 1, item: [31, 14] })],
    yalaka_death: [
      {
        ...STIFF,
        rot: -0.5,
        x: 6,
        y: -1.6,
        eyes: 'wide',
        mouth: 'open',
        near: [6, 0],
        far: [5, -2],
        v: 1,
        item: [30, 11],
      },
      { ...BACK, y: -7, eyes: 'wide', mouth: 'open', near: [6, 5], far: [4, -3], v: 9, dust: 15 },
      { ...BACK, near: [8, 4], far: [6, 0], v: 9 },
      { ...BACK, near: [10.6, 2.6], far: [4.6, 1.8], v: 2, item: [25, 13] },
    ] as FoePose[],
  })),
  dakika = once(() => {
    const up = (o: Partial<FoePose>): FoePose =>
      ({
        ...BACK,
        near: [10, 3],
        elbow: [
          [0, 0],
          [0, 0.8],
        ],
        after: (c: Cel, j: Joints) => finger(c, j.near),
        ...o,
      }) as FoePose;
    return {
      dakika: dakikaWalk,
      dakika_hit: [HIT([-3, -4], [6, 0.4], { after: (c, j) => finger(c, j.near) })],
      dakika_death: [
        up({
          ...STIFF,
          rot: -0.55,
          x: 6,
          y: -1.8,
          head: [0, 0],
          eyes: 'wide',
          mouth: 'open',
          near: [-2, -5],
          item: [30, 12],
        }),
        up({ y: -7, eyes: 'wide', mouth: 'open', item: [18, 7], dust: 15 }),
        up({ eyes: 'wide', item: [12, 14] }),
        up({ eyes: 'shut', item: [11, 21] }),
      ],
    };
  }),
  torpilli = once(() => {
    const talk = (o: Partial<FoePose>): FoePose =>
      ({
        ...BACK,
        y: -6.4,
        ...EAR,
        elbow: [
          [-1, -3],
          [1, 0],
        ],
        after: phoneAtEar,
        ...o,
      }) as FoePose;
    return {
      torpilli: torpilliWalk,
      torpilli_hit: [HIT(EAR.near, [6.4, -1], { elbow: EAR.elbow, after: phoneAtEar })],
      torpilli_death: [
        talk({ ...STIFF, ...EAR, rot: -0.5, x: 6, y: -1.8, head: [0, 0], mouth: 'open', far: [6, 1] }),
        talk({ y: -7, mouth: 'open', far: [5, 1], dust: 15 }),
        talk({
          far: [5, 3],
          feet: [
            [-1.6, 0],
            [3.4, 1],
          ],
        }),
        talk({
          far: [8, -1],
          feet: [
            [-1.6, 0],
            [4.4, 1.6],
          ],
        }),
      ],
    };
  }),
  kidemli = once(() => ({
    kidemli: kidemliWalk,
    kidemli_hit: [HIT([2.4, 1.4], [6, 1.6], { x: 1, lean: -2, under: chair, after: rosette })],
    kidemli_death: [
      {
        ...HIT([2, 2], [6.6, 0]),
        x: 1,
        lean: -3.6,
        feet: [
          [-1, 0],
          [4, 2],
        ],
        under: chair,
        after: rosette,
      },
      {
        ...KSIT,
        y: 0,
        lean: -3,
        eyes: 'wide',
        mouth: 'open',
        far: [6.6, -2],
        under: (c: Cel) => seat(c, 25),
      },
      { ...KSIT, y: 2.4, lean: 0, eyes: 'wide', far: [6, 1], dust: 13, under: (c: Cel) => seat(c, 27) },
      {
        ...KSIT,
        y: 1.4,
        lean: 1,
        eyes: 'shut',
        head: [0, 1],
        far: [6, 1.6],
        v: 1,
        under: (c: Cel) => seat(c, 26),
      },
    ] as FoePose[],
  })),
  fikir = once(() => ({
    fikir: fikirWalk,
    fikir_hit: [HIT([-4.6, 2.6], [6, -3.6])],
    fikir_death: [
      { ...STIFF, eyes: 'wide', mouth: 'open', rot: 0.42, x: -6, y: -1.8, item: [32, 14] },
      { ...STIFF, eyes: 'wide', mouth: 'open', rot: 1.05, x: -13, y: -4, item: [33, 20] },
      { ...FLAT, eyes: 'shut', x: -16, y: -6.4, dust: 13, item: [32, 32], v: 1 },
      { ...FLAT, eyes: 'shut', x: -16, item: [32, 32], v: 9 },
    ] as FoePose[],
  })),
  hediye = once(() => ({
    hediye: hediyeWalk,
    hediye_hit: [
      HIT([-4.4, 2.6], [6, -0.6], {
        after: (c) =>
          coins(c, [
            [30, 5],
            [35, 8],
          ]),
      }),
    ],
    hediye_death: [
      {
        ...STIFF,
        eyes: 'wide',
        mouth: 'open',
        rot: 0.42,
        x: -7,
        y: -1.8,
        far: [6, 0],
        after: (c: Cel) =>
          coins(c, [
            [31, 5],
            [36, 9],
            [27, 2],
          ]),
      },
      {
        ...STIFF,
        eyes: 'wide',
        mouth: 'open',
        rot: 1.05,
        x: -14,
        y: -4,
        far: [5, -4],
        after: (c: Cel) =>
          coins(c, [
            [30, 3],
            [36, 7],
            [24, 5],
            [20, 9],
          ]),
      },
      {
        ...FLAT,
        eyes: 'shut',
        x: -17,
        y: -6.4,
        far: [-1.4, -9.6],
        dust: 10,
        after: (c: Cel) =>
          coins(c, [
            [33, 12],
            [27, 8],
            [12, 10],
            [20, 13],
          ]),
      },
      {
        ...FLAT,
        eyes: 'wide',
        x: -17,
        far: [-1.4, -9.6],
        after: (c: Cel) =>
          coins(c, [
            [34, 21],
            [10, 18],
            [19, 16],
          ]),
      },
    ] as FoePose[],
  })),
  kseg = once(() => ({
    kseg: ksegWalk,
    kseg_hit: [HIT([6, 1], [5.6, 0], { x: -3 })],
    kseg_death: [
      {
        ...SIT,
        y: 1.6,
        feet: [
          [1, 0],
          [4, 0.6],
        ],
        lean: -2,
        eyes: 'wide',
        mouth: 'open',
        near: [4, -3],
        far: [5, -3],
        item: [27, 8],
      },
      {
        ...SIT,
        lean: -1.6,
        eyes: 'wide',
        mouth: 'open',
        near: [4, -4],
        far: [5, -4],
        item: [27, 9],
        dust: 14,
      },
      { ...SIT, lean: 0.6, near: [7, 4], far: [5, 3], item: [26, 25] },
      { ...SIT, lean: 1.6, eyes: 'shut', near: [7, 5], far: [3.4, -1.6], item: [26, 25] },
    ] as FoePose[],
  })),
  dasher = once(() => ({
    dasher_walk: dasherWalk,
    dasher_tele: dasherTele,
    dasher_dash: dasherDash,
    dasher_tired: dasherTired,
    dasher_hit: [HIT([-4.8, 2.6], [5.6, 0], { after: (c, j) => tie(c, j.at, 4, 3) })],
    dasher_death: [
      { ...STIFF, eyes: 'wide', mouth: 'open', rot: 0.6, x: -8, y: -2, near: [-5, 4], far: [5, -1], v: 1 },
      { ...FLAT, eyes: 'wide', mouth: 'open', x: -17, y: -12, near: [-3, 4], far: [1, -8], v: 1 },
      { ...FLAT, eyes: 'shut', x: -17, far: [-1.2, -8], v: 1, dust: 9 },
      { ...FLAT, eyes: 'shut', x: -16, far: [-11, -1] },
    ] as FoePose[],
  }));
export const CREW_FOES: Foe[] = [YALAKA, DAKIKA, TORPILLI, KIDEMLI, FIKIR, HEDIYE, KSEG, DASHER];
export const CREW_FRAMES: Record<string, () => EnemyFrame> = {
  ...foeFrames(YALAKA, yalaka()),
  ...foeFrames(DAKIKA, dakika()),
  ...foeFrames(TORPILLI, torpilli()),
  ...foeFrames(KIDEMLI, kidemli()),
  ...foeFrames(FIKIR, fikir()),
  ...foeFrames(HEDIYE, hediye()),
  ...foeFrames(KSEG, kseg()),
  ...foeFrames(DASHER, dasher()),
  ...foeFrames(GUARD, { guard: guardWalk }),
};
