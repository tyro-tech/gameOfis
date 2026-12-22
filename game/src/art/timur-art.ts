import { Cel, tones, toneOf, type Node, type Pt } from './cel';

/**
 * Sensei Timur v2 (Cenk 2026-12-22: "tüm karakterleri böyle çizelim"): ÖNİZLEME, oyuna bağlı değil.
 * Kimlik: geriye taranmış ak saç + tepede topuz, göğse inen bakımlı ak sakal, krem keten kruvaze ceket (ince kemer),
 * bol koyu pantolon, koyu klasik ayakkabı. "Sensei" yalnız lakabı: o bir plaza direktörü; kravat ve devrik yaka bu yüzden
 * açıkça takım elbise dilinde.
 *
 * Saha seti 64×60, `art/pinar-art.ts` ile aynı dil, çapa ve adlar (`timur_idle_0`…). Duruşu: eller arkada, sütun gibi.
 * Saldırı = Avuç İçi: ayaklar ve gövde yerinden oynamaz, yalnız avuç çıkar; kravat, sakal ve etek rüzgârla savrulur.
 * Beklerken ağırlaşır: ayak dibinde toz ağır ağır kalkar. Yığılmaz, kalas gibi devrilir; çalan telefonunu ters çevirir.
 *
 * Büyük figür 120×92 (`timurf_0..8`): bekleyiş, boss'u dinleme (gözü kapalı kahve, gelen maile bakış, telefonu ters
 * çevirip altlık yapma), imza (avuç toplanır, söz avuçta kalır, söz söner), söz (iki ağız karesi). Ekranda ve
 * balonda yazı yok.
 */

const LINEN = tones('#6f6349', '#9c9070', '#bfb390', '#e0d6b8', '#f5eedb', '#fffdf4');
const LINEN_FAR = tones('#6f6349', '#8d8263', '#a89d7c', '#c6bb9a', '#ddd3b6', '#f5eedb');
const PANTS = tones('#17151f', '#232030', '#322e42', '#48435c', '#625c7b', '#8a84a6');
const PANTS_FAR = tones('#131119', '#1b1925', '#272433', '#383448', '#4c4760', '#625c7b');
const SHOE = tones('#0f0c10', '#1a1416', '#2a1f22', '#40302f', '#5f4a46', '#8f7a70');
const WHITE = tones('#767f97', '#9aa3b8', '#c3cada', '#e9ecf3', '#ffffff', '#ffffff');
const SKIN = tones('#84452f', '#ad6748', '#d08f66', '#efb98f', '#ffd8b4', '#ffecd4');
const TIE = tones('#0f2a30', '#163c43', '#1f525a', '#2f7078', '#4b979c', '#8accca');
const SHIRT = tones('#6d7f9c', '#94a6c0', '#b9c8dc', '#dbe6f2', '#f4f8fc', '#ffffff');
const BELT = '#7a7058',
  GOLD = '#e6b422',
  AIR = ['#fffdf4', '#f5e9c0', '#e0c987'];

/** harf → renk (baş, yüz, el haritaları) */
const KEY: Record<string, string> = {
  a: '#ffffff',
  b: '#e9ecf3',
  c: '#c3cada',
  g: '#9aa3b8',
  G: '#767f97',
  L: '#f8c8a0',
  S: '#e2a47a',
  d: '#c17f5a',
  D: '#96573f',
  l: '#1a1416',
  e: '#24120e',
  i: '#6b3d22',
  w: '#fffdf8',
  m: '#7c3230',
  k: '#1b1925',
};

type Eyes = 'calm' | 'shut' | 'open' | 'squint';
/** Baş 13×12: geriye taranmış ak saç, açık alın, kulak; sakal ayrı parça. Köşe çene altı ortasına göre. */
const HEAD = [
  '...bbaabbc...',
  '..baabbbbccc.',
  '.baabbcbbbcc.',
  '.babcLLLLbcc.',
  '.bbcLLLLLLSc.',
  '.gcLLLLLLLSS.',
  '.gdLLLLLLSSS.',
  '.DSLLLLLLSSS.',
  '.dSLLLLLdSSS.',
  '..dbLLLLdSSc.',
  '..gbbLLLLSbc.',
  '..gbbbbbbbbc.',
];
const HEAD_AT: Pt = [-7, -11];
/** topuz: tepede, bağı koyu */
const BUN = ['.bbb.', 'baabc', 'babbc', '.kkk.'],
  BUN_AT: Pt = [-4, -15];
/** ak kaş + ağır kapak + göz: köşe baş haritasında (3, 4) */
const EYES: Record<Eyes, string[]> = {
  calm: ['aab..aab', '.cc...c.', 'lll..lll', 'wei...ei'],
  shut: ['aab..aab', '.cc...c.', '........', 'lll..lll'],
  open: ['aab..aab', '.cc...c.', 'lll..lll', 'wee...ee', '.ei...ei'],
  squint: ['........', 'aab..aab', 'lcll.lll', '.ll...ll'],
};
const EYES_AT: Pt = [3, 4];

interface Arm {
  el: Pt;
  ha: Pt;
}
export interface TimurPose {
  x?: number;
  y?: number;
  lean?: number;
  /** ayaklar: x, kalkma (yakın, uzak) */
  feet: [Pt, Pt];
  head?: Pt;
  eyes?: Eyes;
  talk?: boolean;
  bun?: Pt;
  /** sakal ucu kayması */
  beard?: Pt;
  /** kravat: verilmezse ceketin içinde; verilirse rüzgârda savrulan uç (yaka düğümünden) */
  tie?: Pt;
  /** ceket eteği savrulması */
  hem?: Pt;
  /** verilmezse eller arkada kavuşmuş */
  near?: Arm;
  far?: Arm;
  palm?: 'draw' | 'strike' | 'open';
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

export const TIMUR_W = 64,
  TIMUR_H = 60,
  TIMUR_FOOT = 45;
/** Atlas çapası: Pınar v2 ile aynı dünya noktası */
export const TIMUR_ANCHOR = { x: 0.5, y: 44 / TIMUR_H };
const CX = 31.5,
  /** kalça ve çene altı yüksekliği (tabandan) */
  HIP = -12.6,
  NECK = -21.4;

/** İki kemikli bacak: bol koyu pantolon, paça ayakkabıya düşer; klasik ayakkabı. */
function leg(c: Cel, far: boolean, hip: Pt, foot: Pt) {
  const fx = CX + foot[0],
    y = TIMUR_FOOT + 1 - foot[1],
    ax = fx - 0.4,
    ay = y - 3.2,
    dx = ax - hip[0],
    dy = ay - hip[1],
    d = Math.hypot(dx, dy) || 1,
    B = 0.6 * Math.sqrt(Math.max(0, 4.8 * 4.8 - (d * d) / 4)),
    kn: Pt = [(hip[0] + ax) / 2 + (dy / d) * B, (hip[1] + ay) / 2 - (dx / d) * B];
  const id = c.fill(SHOE, [fx - 3, y - 3, fx + 5, y - 1], (px, py) => {
    const nx = (px - fx - 0.9) / 3.3,
      ny = (py - y + 0.1) / 2.6;
    return nx * nx + ny * ny <= 1 && py < y ? toneOf(nx * 0.7, ny * 0.8) : 0;
  });
  c.line(
    '#1c1518',
    [
      [fx - 4, Math.round(y) - 1],
      [fx + 5, Math.round(y) - 1],
    ],
    id,
  );
  c.limb(far ? PANTS_FAR : PANTS, [
    [hip[0], hip[1], 2.6],
    [kn[0], kn[1], 2.2],
    [ax, ay, 2],
  ]);
}

function stampAt(c: Cel, rows: string[], x: number, y: number) {
  c.stamp(Math.round(x), Math.round(y), rows, KEY);
}

/** Avuç haritaları: çekilmiş (yan), açık, vuruş (iri); parmaklar yukarı, başparmak içeride. */
const PALMS = {
  draw: ['.LS.', 'LLSd', 'LLSd', '.Sd.'],
  open: ['.L.S..', '.LdLdS', '.LdLdS', 'LLLLSS', 'dLLLSd', '..SSd.'],
  strike: ['..L.L..', '.LLdLdS', '.LLdLdS', '.LLdLdS', 'LLLLLSS', 'LLLLLSS', 'dLLLLSd', '.dLLSd.', '..SSd..'],
};
const PALM_AT: Record<keyof typeof PALMS, Pt> = { draw: [2, 2], open: [2, 4], strike: [2, 6] };

const at2 = (o: Pt, a: Pt): Pt => [o[0] + a[0], o[1] + a[1]];

export function timurFigure(o: TimurPose): Cel {
  const c = new Cel(TIMUR_W, TIMUR_H),
    X = CX + (o.x ?? 0),
    Y = TIMUR_FOOT + 1 + (o.y ?? 0),
    ln = o.lean ?? 0,
    // gövde yerel → kare: kalçada sıfır, omuzda `lean` kadar
    T = (x: number, y: number): Pt => [X + x + (ln * (HIP - y)) / 9, Y + y];
  o.under?.(c);
  const hd = T((o.head?.[0] ?? 0) + 0.6, NECK + (o.head?.[1] ?? 0)),
    [hx, hy] = o.hem ?? [0, 0],
    [bx, by] = o.beard ?? [0, 0],
    HEM = HIP + 3.8;
  leg(c, true, T(1.9, HIP), o.feet[1]);
  leg(c, false, T(-1.5, HIP), o.feet[0]);
  const fs = T(4.6, NECK + 3),
    ns = T(-4.9, NECK + 3.1);
  // arkada kavuşan eller: ön kollar gövdenin ardında kalır
  const nEl = at2(ns, o.near?.el ?? [-1.7, 4.2]),
    fEl = at2(fs, o.far?.el ?? [1.3, 4]);
  if (!o.near) {
    c.ball(SKIN, ...T(-4.6, NECK + 9.4), 1.6, 1.5);
    c.limb(LINEN_FAR, [
      [...nEl, 1.9],
      [...T(-3.4, NECK + 9.2), 1.7],
    ]);
  }
  if (!o.far)
    c.limb(LINEN_FAR, [
      [...fs, 2],
      [...fEl, 1.8],
      [...T(2, NECK + 9.4), 1.7],
    ]);
  // gövde: tek parça kruvaze ceket, belden sonra etek
  const light = (x: number, y: number) => toneOf((x - X + 0.3) / 8.6, (y - Y + 18) / 16);
  const J = c.poly(
    LINEN,
    [
      T(-1.8, NECK),
      T(-4.8, NECK + 0.5),
      T(-6.3, NECK + 2.4),
      T(-5.2, NECK + 6),
      T(-4.6, HIP - 0.6),
      T(-5.2 + hx * 0.7, HIP + 1.4 + hy * 0.5),
      T(-5.6 + hx, HEM + hy),
      T(0 + hx * 0.4, HEM + 0.4 + hy * 0.2),
      T(5.2 + hx * 0.35, HEM + hy * 0.3),
      T(4.9, HIP + 0.4),
      T(4.8, HIP - 0.6),
      T(5.4, NECK + 6),
      T(6.3, NECK + 2.4),
      T(5, NECK + 0.5),
      T(2.6, NECK),
    ],
    light,
    { cast: [1, 0] },
  );
  // göğüs V'si: açık mavi gömlek + koyu petrol kravat, devrik yaka, iki sıra düğme
  c.poly(SHIRT, [T(-2.4, NECK), T(4, NECK), T(1.9, NECK + 8), T(0.4, NECK + 8)], () => 3, {
    edge: 'none',
  });
  if (!o.tie)
    c.poly(TIE, [T(0, NECK), T(2, NECK), T(2.3, NECK + 6), T(1.2, NECK + 8), T(-0.1, NECK + 6)], () => 3, {
      edge: 'none',
    });
  c.line('#fffdf4', [T(-2.4, NECK + 1), T(-1.4, NECK + 3.8), T(0.2, NECK + 7.4)], J);
  c.line('#9c9070', [T(-3.4, NECK + 1.6), T(-2.8, NECK + 4), T(-0.8, NECK + 7.6)], J);
  c.line('#9c9070', [T(4, NECK + 1.6), T(3.4, NECK + 4.4), T(1.4, NECK + 7.8)], J);
  c.crease(J, -1, [T(1.2, NECK + 8), T(1.4 + hx * 0.2, HEM + 0.6)]);
  // ince kemer: ceketin kendi kumaşından, düz tokalı (düğüm yok)
  c.line(BELT, [T(-5, HIP - 0.8), T(5, HIP - 0.8)], J);
  c.px(GOLD, ...T(1.4, HIP - 0.8), J);
  c.px('#4a4230', ...T(-1.4, HIP - 2.4), J).px('#4a4230', ...T(3.4, HIP - 2.4), J);
  c.crease(J, -1, [T(-3, HIP + 0.6), T(-3.4 + hx * 0.7, HEM)]);
  // baş: boyun, saç, topuz, göz
  const hxr = Math.round(hd[0]),
    hyr = Math.round(hd[1]);
  const [ux, uy] = o.bun ?? [0, 0];
  stampAt(c, HEAD, hxr + HEAD_AT[0], hyr + HEAD_AT[1]);
  stampAt(c, BUN, hxr + BUN_AT[0] + ux, hyr + BUN_AT[1] + uy);
  stampAt(c, EYES[o.eyes ?? 'calm'], hxr + HEAD_AT[0] + EYES_AT[0], hyr + HEAD_AT[1] + EYES_AT[1]);
  // sakal: çeneden göğse, ucu gövdeyi geriden izler
  {
    const B = (u: number, v: number): Pt => {
      const q = Math.max(0, v / 7);
      return [hxr + u + bx * q, hyr + v + by * q];
    };
    const id = c.poly(
      WHITE,
      [
        B(-4.6, -1.6),
        B(-1, -1.4),
        B(3, -1.4),
        B(5.2, -1.6),
        B(4.8, 1.2),
        B(3.4, 3.6),
        B(1.8, 5.4),
        B(-0.2, 5.4),
        B(-2.6, 3.4),
        B(-4.2, 1),
      ],
      (x, y) => toneOf((x - hxr + 0.4 - bx * 0.4) / 5.4, (y - hyr - 1) / 9),
      { cast: [1, 1] },
    );
    c.crease(id, -1, [B(-1.8, 1.4), B(-0.6, 4.6)]).crease(id, -1, [B(2.8, 1.2), B(1.8, 4.4)]);
    // bıyık + ağız
    stampAt(c, o.talk ? ['.aaaaab.', 'aammmmab', '..mmmm..'] : ['.aaaaab.', 'aabggbab'], hxr - 3, hyr - 2);
  }
  const sleeve = (s: Pt, el: Pt, w: Pt | null, far: boolean) =>
    c.limb(far ? LINEN_FAR : LINEN, [[...s, 2.1], [...el, 2], ...(w ? [[...w, 1.9] as Node] : [])], {
      cast: far ? undefined : [1, 0],
    });
  const wrist = (el: Pt, ha: Pt, q: number): Pt => {
    const d = Math.hypot(ha[0] - el[0], ha[1] - el[1]) || 1;
    return [ha[0] - ((ha[0] - el[0]) / d) * q, ha[1] - ((ha[1] - el[1]) / d) * q];
  };
  // uzak kol: avuç
  if (o.far) {
    const ha = at2(fs, o.far.ha),
      k = o.palm ?? 'draw';
    c.limb(LINEN, [
      [...fs, 2.1],
      [...fEl, 2],
      [...wrist(fEl, ha, 1.6), 1.9],
    ]);
    const m = PALMS[k],
      [px, py] = PALM_AT[k];
    stampAt(c, m, ha[0] - px, ha[1] - py);
  }
  // yakın kol: arkadayken yalnız üst kol görünür
  if (o.near) {
    const ha = at2(ns, o.near.ha);
    c.ball(SKIN, ha[0], ha[1], 1.7, 1.7);
    sleeve(ns, nEl, wrist(nEl, ha, 1.6), false);
  } else sleeve(ns, nEl, null, false);
  // kravat rüzgârda: düğümden omzun üstüne, ucu sivri şerit
  if (o.tie) {
    const k = T(0.4, NECK + 4.4),
      [tx, ty] = o.tie,
      d = Math.hypot(tx, ty) || 1,
      nx = -ty / d,
      ny = tx / d,
      R = (u: number, v: number, lift: number): Pt => [k[0] + tx * u + nx * v, k[1] + ty * u + ny * v - lift];
    c.poly(
      TIE,
      [
        R(0, 0.8, 0),
        R(0.45, 1.2, -0.6),
        R(0.85, 1.9, 0),
        R(1.08, 0, 0.6),
        R(0.85, -1.9, 0),
        R(0.45, -1.2, -0.6),
        R(0, -0.8, 0),
      ],
      (_, y) => (y < k[1] + ty * 0.6 ? 4 : 3),
      { cast: [0, 1] },
    );
  }
  o.after?.(c);
  return c;
}

// ---------- pozlar ----------
const pick = <T>(i: number, ...v: T[]): T => v[i % v.length];
const STAND: [Pt, Pt] = [
  [-2.8, 0],
  [2.8, 0],
];

/** Ayak dibinde kalkan toz: figürün arkasında, çizgisiz tek pikseller [x, y]. */
const motes = (c: Cel, P: Pt[]) =>
  c.light((x, y) => {
    for (const [a, b] of P) if (Math.floor(x) === a && Math.floor(y) === b) return AIR[1];
    return null;
  });

/** Bekleyiş: eller arkada; omuz ağır ağır çöker, sakal ve etek ters yönde kalkar, ayak dibinde toz havalanır. */
const idleF = (i: number) =>
  timurFigure({
    feet: STAND,
    y: pick(i, 0, 0, 1, 1),
    eyes: pick<Eyes>(i, 'calm', 'calm', 'shut', 'shut'),
    beard: pick<Pt>(i, [0, 0], [0, 0], [-0.4, -0.8], [-0.4, -0.4]),
    hem: pick<Pt>(i, [0, 0], [0, 0], [-0.5, -0.6], [-0.3, -0.4]),
    under: (c) =>
      motes(
        c,
        pick<Pt[]>(
          i,
          [
            [21, 41],
            [43, 40],
          ],
          [],
          [
            [22, 45],
            [42, 45],
            [45, 44],
          ],
          [
            [21, 43],
            [42, 42],
            [45, 43],
          ],
        ),
      ),
  });

/** Yürüyüş: kısa, ağır adım; eller arkada, omuz düz; sakal ve etek bir kare geriden gelir. */
function walkF(i: number) {
  const foot = (j: number): Pt =>
      pick<Pt>(j, [4, 0], [1.6, 0], [-1.4, 0], [-3.8, 0.5], [-1.2, 1.9], [2.6, 1.5]),
    y = (j: number) => pick(j, 1, 0, 0),
    lag = y(i + 5) - y(i);
  return timurFigure({
    feet: [foot(i), foot(i + 3)],
    y: y(i),
    lean: 0.4,
    beard: [pick(i, -0.8, -1.2, -0.8), lag * 0.8],
    hem: [pick(i, -1.4, -0.8, -0.4, -1, -1.4, -0.6), lag * 0.5],
  });
}

/** Hava yayı: avucun önünde dışa açılan hilaller; `k` 0 dolu, 1 kırık. */
const gust = (c: Cel, [ox, oy]: Pt, R: number, w: number, k: 0 | 1) =>
  c.light((x, y) => {
    const d = Math.hypot(x - ox, (y - oy) * 0.8),
      a = Math.atan2(y - oy, x - ox);
    if (Math.abs(a) > 0.95) return null;
    const e = Math.abs(d - R),
      t = w * Math.cos(a * 1.3);
    if (e > t || (k && Math.floor((a + 4) * 5) % 3 === 0)) return null;
    return AIR[e < t * 0.4 ? 0 : e < t * 0.75 ? 1 : 2];
  });

/** Avuç İçi: gövde kıpırdamaz, tek avuç çıkar; kravat, sakal, etek vuruşun rüzgârıyla savrulur, sonra yerine iner. */
function attackF(i: number) {
  const P: TimurPose[] = [
    {
      feet: STAND,
      eyes: 'shut',
      far: { el: [1.8, 3.8], ha: [3.6, 0.6] },
      palm: 'draw',
      beard: [0.4, 0],
    },
    {
      feet: STAND,
      y: 1,
      eyes: 'shut',
      far: { el: [0.4, 4.4], ha: [1, 1.4] },
      palm: 'draw',
      beard: [0.8, -0.4],
      hem: [0.6, 0.2],
      under: (c) =>
        motes(c, [
          [20, 44],
          [23, 42],
          [43, 43],
          [46, 45],
        ]),
    },
    {
      feet: STAND,
      y: 1,
      eyes: 'open',
      far: { el: [5.4, 0.4], ha: [11, -0.4] },
      palm: 'strike',
      tie: [-10, -4.6],
      beard: [-5, -2.6],
      bun: [-1, 0],
      hem: [-3.6, -2],
      under: (c) => {
        gust(c, [42, 28], 14.6, 1.9, 0);
        gust(c, [42, 28], 18.2, 1, 1);
      },
    },
    {
      feet: STAND,
      y: 1,
      eyes: 'open',
      far: { el: [5.4, 0.4], ha: [11, -0.4] },
      palm: 'strike',
      tie: [-10.6, -2.4],
      beard: [-4, -3],
      hem: [-3, -1.4],
      under: (c) => gust(c, [42, 28], 18.6, 1.3, 1),
    },
    {
      feet: STAND,
      eyes: 'calm',
      far: { el: [4, 2], ha: [8, 0.2] },
      palm: 'open',
      tie: [-7.4, 2.4],
      beard: [-1.4, -0.6],
      hem: [-1, -0.4],
    },
    {
      feet: STAND,
      eyes: 'calm',
      far: { el: [2.2, 4], ha: [3.4, 6.6] },
      palm: 'draw',
      beard: [0.8, 0],
      hem: [0.6, 0],
    },
  ];
  return timurFigure(P[i]);
}

export interface TimurFrame {
  w: number;
  h: number;
  pixels(): Uint8ClampedArray;
}
/** Vuruş anı beyaz silueti (eski setin `hit_0` kuralı). */
const flash = (c: Cel): TimurFrame => ({
  w: c.w,
  h: c.h,
  pixels: () => {
    const d = c.pixels();
    for (let i = 0; i < d.length; i += 4)
      if (d[i + 3]) {
        const ink = d[i] === 0x15 && d[i + 1] === 0x17 && d[i + 2] === 0x1c;
        d[i] = ink ? 0xec : 255;
        d[i + 1] = ink ? 0xe4 : 255;
        d[i + 2] = ink ? 0xf8 : 255;
      }
    return d;
  },
});

/** Vurulma: elleri arkadan çıkmaz; yalnız sakalı, kravatı ve topuzu sarsılır. */
function hitF(i: number): TimurFrame {
  const recoil = (k: number) =>
    timurFigure({
      feet: [
        [-2.8 - k * 0.6, 0],
        [2.8, 0],
      ],
      x: -k * 0.5,
      lean: -k * 0.9,
      eyes: k > 1 ? 'squint' : 'calm',
      beard: [k * 1.3, -k * 0.6],
      hem: [k * 0.6, -k * 0.2],
      bun: [k > 1 ? 1 : 0, 0],
      tie: k > 1 ? [6.4, -2.4] : undefined,
    });
  if (i === 0) return flash(recoil(2));
  return recoil(i === 1 ? 2 : 0.6);
}

/**
 * Kalas devriliş: figür ayak tabanından `a` rad geriye yatar (en yakın komşu, piksel boyutu değişmez).
 * Dış çizgi dönüşten sonra yeniden çekilir: önce çizgisiz kopya döner.
 */
function tip(c: Cel, a: number, pivot: Pt, to: Pt, after?: (c: Cel) => void): TimurFrame {
  return {
    w: c.w,
    h: c.h,
    pixels: () => {
      const s = c.pixels(),
        ink = (i: number) => s[i] === 0x15 && s[i + 1] === 0x17 && s[i + 2] === 0x1c,
        o = new Cel(c.w, c.h),
        ca = Math.cos(a),
        sa = Math.sin(a);
      for (let y = 0; y < c.h; y++)
        for (let x = 0; x < c.w; x++) {
          const u = x + 0.5 - to[0],
            v = y + 0.5 - to[1],
            sx = Math.floor(pivot[0] + u * ca - v * sa),
            sy = Math.floor(pivot[1] + u * sa + v * ca);
          if (sx < 0 || sy < 0 || sx >= c.w || sy >= c.h) continue;
          const i = (sy * c.w + sx) * 4;
          if (s[i + 3] && !ink(i))
            o.px(`#${[s[i], s[i + 1], s[i + 2]].map((q) => q.toString(16).padStart(2, '0')).join('')}`, x, y);
        }
      after?.(o);
      return o.pixels();
    },
  };
}

/** haritayı 90° çevir: tepe sola, yüz yukarı (sırtüstü) */
const ccw = (m: string[]) => {
  const w = Math.max(...m.map((q) => q.length));
  return Array.from({ length: w }, (_, r) => m.map((q) => q[w - 1 - r] ?? '.').join(''));
};
/** telefon: ışığı yanan (kırmızı noktalı) ve ters çevrilmiş; yazı yok */
Object.assign(KEY, { p: '#1f2230', P: '#4c5470', q: '#cfe6ff', Q: '#8fc0f4', r: '#e2483d', u: '#fff3c4' });
const PHONE = {
  lit: ['pppppppp', 'pqqqqrrp', 'pqqqqrrp', 'pQqqqqqp', 'pppppppp'],
  down: ['PPPPPPPP', 'pppppppp', '.uuuuuu.'],
};

/** Sırtüstü, dümdüz: baş solda, sakal göğse yatar, eller karnında; `phone` göğüste çalan ya da ters çevrilmiş telefon. */
function lying(o: { y?: number; eyes: Eyes; phone?: 'lit' | 'down'; reach?: boolean; beard?: number }) {
  const c = new Cel(TIMUR_W, TIMUR_H),
    G = TIMUR_FOOT + 1 - (o.y ?? 0);
  const shoe = (x: number, y: number) =>
    c.fill(SHOE, [x - 2, y - 6, x + 3, y + 1], (px, py) => {
      const nx = (px - x) / 2.4,
        ny = (py - y + 2.4) / 3.4;
      return nx * nx + ny * ny <= 1 ? toneOf(nx * 0.8, ny * 0.8) : 0;
    });
  shoe(54.6, G - 2);
  c.limb(PANTS_FAR, [
    [40, G - 4.4, 2.6],
    [47, G - 4, 2.2],
    [51.6, G - 3.8, 2],
  ]);
  shoe(53, G - 0.8);
  c.limb(PANTS, [
    [39, G - 2.8, 2.7],
    [46, G - 2.4, 2.3],
    [50.4, G - 2.4, 2],
  ]);
  const J = c.poly(
    LINEN,
    [
      [24, G - 6.4],
      [27, G - 8.4],
      [33, G - 8.6],
      [40, G - 7.8],
      [43.4, G - 5],
      [43.6, G],
      [25, G],
      [23.6, G - 3],
    ],
    (x, y) => toneOf((x - 34) / 13, (y - G + 3.6) / 8),
  );
  c.line(
    BELT,
    [
      [38, G - 9],
      [38, G],
    ],
    J,
  );
  stampAt(c, ccw(BUN), 6, G - 9);
  stampAt(c, ccw(HEAD), 10, G - 13);
  stampAt(c, ccw(EYES[o.eyes].map((q) => q.padEnd(8, '.'))), 14, G - 13 + (13 - 3 - 8));
  // sakal göğse yatar
  const b = o.beard ?? 0,
    id = c.poly(
      WHITE,
      [
        [20, G - 11.6 - b * 0.4],
        [23, G - 11.4 - b],
        [27, G - 10.4 - b],
        [30, G - 8.6 - b * 0.6],
        [27, G - 6.8],
        [23, G - 4.4],
        [20.4, G - 3.4],
      ],
      (_x, y) => (y < G - 9 ? 4 : y < G - 6 ? 3 : 2),
    );
  c.crease(id, -1, [
    [21, G - 8],
    [28, G - 8.6 - b * 0.6],
  ]);
  if (o.phone === 'lit') stampAt(c, PHONE.lit, 30, G - 14);
  if (o.phone === 'down') stampAt(c, PHONE.down, 30, G - 11);
  const arm = (P: Node[]) => c.limb(LINEN, P, { cast: [0, 1] });
  if (o.reach) {
    c.ball(SKIN, 38, G - 11.6, 1.8, 1.7);
    arm([
      [28, G - 4, 2.1],
      [34.4, G - 4, 2],
      [38, G - 8.6, 1.8],
    ]);
  } else {
    c.ball(SKIN, 37.6, G - 7.4, 1.7, 1.6);
    arm([
      [28, G - 4, 2.1],
      [33, G - 3.4, 2],
      [36, G - 5.4, 1.8],
    ]);
  }
  return c;
}

/** Yere değince iki yana kaçan toz (figürün arkasında, çizgisiz). */
const dust = (k: number) => (c: Cel) =>
  c.light((x, y) => {
    for (const [a, b, r] of [
      [5 - k * 2, 43, 2 - k * 0.7],
      [59 + k * 2, 43, 2 - k * 0.7],
      [8 - k * 3, 38 - k * 2, 1],
      [57 + k * 2, 37 - k * 2, 1],
    ])
      if (Math.hypot(x - a, y - b) < r) return AIR[1];
    return null;
  });

/** Devriliş: gözünü yumar, eller arkada kalas gibi geriye iner; telefonu çalar, bakmadan ters çevirir, dinlenir. */
function deathF(i: number): TimurFrame {
  const plank = (o: Partial<TimurPose> = {}) => timurFigure({ feet: STAND, eyes: 'shut', ...o });
  if (i === 0) return plank({ lean: -1.4, x: -0.5, eyes: 'squint', beard: [1.6, -0.6], hem: [0.8, 0] });
  if (i === 1) return tip(plank({ beard: [1.4, -0.6], hem: [0.8, 0] }), 0.42, [25, 46], [30, 47]);
  if (i === 2)
    return tip(plank({ beard: [3, -3], hem: [1.6, -0.6], tie: [7, -3] }), 0.98, [25, 46], [38, 47]);
  const c = lying(
    i === 3
      ? { eyes: 'shut', beard: 3 }
      : i === 4
        ? { eyes: 'shut', phone: 'lit' }
        : i === 5
          ? { eyes: 'calm', phone: 'lit', reach: true }
          : { eyes: 'shut', phone: 'down', reach: true },
  );
  if (i === 3 || i === 4) dust(i - 3)(c);
  return c;
}

export const TIMUR_ANIMS: Record<
  string,
  { n: number; fps: number; repeat: number; f: (i: number) => TimurFrame }
> = {
  timur_idle: { n: 4, fps: 6, repeat: -1, f: idleF },
  timur_walk: { n: 6, fps: 10, repeat: -1, f: walkF },
  timur_attack: { n: 6, fps: 16, repeat: 0, f: attackF },
  timur_hit: { n: 3, fps: 12, repeat: 0, f: hitF },
  timur_death: { n: 7, fps: 12, repeat: 0, f: deathF },
};
/** Kare adı → çizim (saf; adlar atlas adlarıyla aynı). */
export const TIMUR_FRAMES: Record<string, () => TimurFrame> = Object.fromEntries(
  Object.entries(TIMUR_ANIMS).flatMap(([k, d]) =>
    Array.from({ length: d.n }, (_, i) => [`${k}_${i}`, () => d.f(i)] as const),
  ),
);

// ---------- büyük figür (karakter seçimi, giriş, boss sahnesi) ----------
const F_SKIN = tones('#7d402c', '#a9654a', '#cc8a62', '#eab288', '#fbd0a6', '#ffe8cc');
const F_HAND = tones('#a45f45', '#bd7a57', '#d5966d', '#efb98f', '#fbd0a6', '#ffe8cc');
const F_LINEN = tones('#6f6349', '#9a8e6d', '#c0b491', '#ddd3b6', '#f0e8d2', '#fffaf0');
const F_WHITE = tones('#7d869e', '#a3abc0', '#c6ccda', '#e9ecf3', '#fbfcff', '#ffffff');
const F_HAIR = tones('#767f97', '#949db3', '#bac2d3', '#dfe4ee', '#f8faff', '#ffffff');
const F_CUP = tones('#8a93a8', '#b3bccd', '#d8deea', '#f6f8fc', '#ffffff', '#ffffff');
const F_DARK = tones('#0b0c12', '#14161f', '#1f2230', '#2f3447', '#4c5470', '#8f9ab8');
/** çizim tuvali; giriş karesi `CROP` ile daraltılır (Pınar v2 ile aynı kadraj) */
const DRAW_W = 164,
  DRAW_H = 116;
export const TIMUR_FIGURE_W = 120,
  TIMUR_FIGURE_H = 92;

const EYE_KEY: Record<string, string> = {
  l: '#17121a',
  c: '#b8704f',
  v: '#d9986f',
  w: '#fffaf0',
  W: '#d5cbd0',
  E: '#1d0d0b',
  I: '#4c2917',
  i: '#85502c',
  g: '#ffffff',
  u: '#c17f5a',
};
type FEyes = 'calm' | 'closed' | 'down' | 'open';
/** [yakın göz 11 px, uzak göz 10 px]; ağır kapak */
const F_EYES: Record<FEyes, [string[], string[]]> = {
  calm: [
    [
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      'lllllllllll',
      '.WwEEEEwwl.',
      '..wEgEIww..',
      '...wIIww...',
      '....uuu....',
    ],
    [
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      'llllllllll',
      '.WEEEEwwl.',
      '..EgEIww..',
      '...IIww...',
      '...uuu....',
    ],
  ],
  closed: [
    [
      '...........',
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      'll.......ll',
      '.lllllllll.',
      '...uuuuu...',
    ],
    [
      '..........',
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      'll......ll',
      '.llllllll.',
      '...uuuu...',
    ],
  ],
  down: [
    [
      '...........',
      '..ccccccc..',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      '.vvvvvvvvv.',
      'lllllllllll',
      '.WEEEEwww..',
      '..uIIuuu...',
    ],
    [
      '..........',
      '..cccccc..',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      '.vvvvvvvv.',
      'llllllllll',
      '.EEEEwww..',
      '..IIuuu...',
    ],
  ],
  open: [
    [
      '..ccccccc..',
      '.lllllllll.',
      'llWEEEEwwll',
      '.wwEgEEwwv.',
      '.wwEEIiwwv.',
      '..wwIiwwv..',
      '...wwwww...',
      '....uuu....',
    ],
    [
      '..cccccc..',
      '.llllllll.',
      'lWEEEEwwll',
      '.wEgEEwwv.',
      '.wEEIiwwv.',
      '..wIiwwv..',
      '...wwww...',
      '...uuu....',
    ],
  ],
};
type FMouth = 'rest' | 'smile' | 'talk' | 'talk2';
/** bıyığın altında, sakalın içinde; köşe yüz merkezinin 5 px solu, 15 px altı */
const F_MOUTH: Record<FMouth, string[]> = {
  rest: ['............', '...dddddd...', '....rrpp....'],
  smile: ['..d......d..', '...dddddd...', '....rrpp....'],
  talk: ['..dddddddd..', '..dwwwwwwd..', '..dmmmmmmd..', '..dmttttmd..', '...dddddd...'],
  talk2: ['............', '...dddddd...', '...dwwwwd...', '....dddd....'],
};
const MOUTH_KEY: Record<string, string> = {
  d: '#6e2a28',
  r: '#bd6a5c',
  p: '#dd9080',
  w: '#fffaf0',
  m: '#5a141a',
  t: '#d05f62',
};

const turn = (o: Pt, a: number, k = 1) => {
  const ca = Math.cos(a) * k,
    sa = Math.sin(a) * k;
  return (x: number, y: number): Pt => [o[0] + x * ca - y * sa, o[1] + x * sa + y * ca];
};

interface FigArm {
  s: Pt;
  el: Pt;
  ha: Pt;
}
/** el: açık avuç (karşıya), avuç aşağı ("yavaş"), kulp tutan, alttan taşıyan, telefon kavrayan */
type HandKind = 'stop' | 'press' | 'cup' | 'tray' | 'grip';
interface FigHand {
  kind: HandKind;
  a?: number;
  k?: number;
}
interface FigPose {
  head?: Pt;
  y?: number;
  eyes?: FEyes;
  mouth?: FMouth;
  /** kaş kalkışı (yakın, uzak) */
  brows?: Pt;
  /** sakal ucu kayması */
  beard?: Pt;
  /** kravat: verilirse omzun üstüne savrulan uç */
  tie?: Pt;
  /** yaka ve ceket kabarması (rüzgâr) */
  flap?: number;
  far: FigArm;
  farHand?: FigHand;
  farFront?: boolean;
  /** yakın el yoksa arkada */
  near: FigArm;
  nearHand?: FigHand;
  /** uzak elde fincan tabağıyla (`dish`) ya da dudakta (`sip`) */
  cup?: 'dish' | 'sip';
  /** yakın elde: yalnız tabak, yanan telefon, fincan altlığı olmuş ters telefon */
  hold?: 'dish' | 'phone' | 'coaster';
  under?: (c: Cel) => void;
  after?: (c: Cel) => void;
}

/** Küçük beyaz kahve fincanı: ince petrol bant, kulp sağda; `at` = tabanın ortası. */
function bigCup(c: Cel, at: Pt, a = 0) {
  const T = turn(at, a);
  c.limb(F_CUP, [
    [...T(6, -8.4), 1.3],
    [...T(10.4, -8.2), 1.3],
    [...T(10.2, -4), 1.3],
    [...T(5.4, -3), 1.2],
  ]);
  const id = c.poly(
    F_CUP,
    [T(-8, -11.6), T(8, -11.6), T(7, -4.4), T(4, 0), T(-4, 0), T(-7, -4.4)],
    (x) => (x < at[0] - 3 ? 4 : x < at[0] + 3.4 ? 3 : 2),
    { cast: [1, 1] },
  );
  c.line('#2f7078', [T(-7, -8.2), T(6.6, -8.2)], id);
  // ağız: içi kahve
  c.poly(F_CUP, [T(-8, -11.8), T(-4, -13.4), T(4, -13.4), T(8, -11.8), T(4, -10.4), T(-4, -10.4)], () => 4);
  c.poly(
    tones('#2e150a', '#3a1c10', '#4a2412', '#5a3018', '#8a4f28', '#b97b46'),
    [T(-6.2, -11.8), T(-3, -12.8), T(3, -12.8), T(6.2, -11.8), T(3, -10.9), T(-3, -10.9)],
    (x) => (x < at[0] - 1 ? 4 : 2),
    { edge: 'none' },
  );
}
const dish = (c: Cel, at: Pt, a = 0) => {
  const T = turn(at, a);
  c.poly(
    F_CUP,
    [T(-14, -1.6), T(-8, -3), T(8, -3), T(14, -1.6), T(8, 1.6), T(-8, 1.6)],
    (x, y) => (y > at[1] ? 2 : x < at[0] ? 4 : 3),
    { cast: [1, 2] },
  );
};

/** Tabağın ya da altlığın kenarını üstten tutan başparmak. */
const thumb = (c: Cel, [x, y]: Pt) =>
  c.limb(F_HAND, [
    [x - 4, y + 5, 2.3],
    [x - 3.4, y, 2.1],
    [x + 2, y - 1.6, 1.8],
  ]);

/** Telefon, ekranı bize dönük: yanan ekranda kapalı zarf + kırmızı nokta; yazı ve uygulama arayüzü yok. */
function litPhone(c: Cel, at: Pt, a: number) {
  const P = turn(at, a);
  c.poly(F_DARK, [P(-8, -13), P(8, -13), P(8, 13), P(-8, 13)], (x) => (x < P(-6, 0)[0] ? 4 : 2), {
    cast: [2, 2],
  });
  const scr = c.poly(
    tones('#5a86bc', '#8fc0f4', '#a9d0fa', '#cfe6ff', '#eaf5ff', '#ffffff'),
    [P(-6.4, -11), P(6.4, -11), P(6.4, 11), P(-6.4, 11)],
    (_, y) => (y < P(0, -3)[1] ? 4 : 3),
    { edge: 'none' },
  );
  const env = c.poly(F_CUP, [P(-5, -4.6), P(5, -4.6), P(5, 2.6), P(-5, 2.6)], () => 4);
  c.line('#5a86bc', [P(-4.4, -4), P(0, 0), P(4.4, -4)], env);
  c.ball(tones('#7a1a18', '#a82a26', '#c8352f', '#e2483d', '#f07a6c', '#ffffff'), ...P(4.8, -5.4), 2.6, 2.6);
  c.px('#ffffff', ...P(4.2, -6.4));
  c.line('#8fc0f4', [P(-4, 7), P(4, 7)], scr);
}

/** Ters çevrilmiş telefon, yatay: üstü altlık, altından ekranın ışığı sızar. */
function coaster(c: Cel, at: Pt) {
  const [x, y] = [Math.round(at[0]), Math.round(at[1])];
  c.light((a, b) => {
    const v = b - y - 2.5,
      w = 13 + v * 0.9;
    return v > 0 && v < 9 && Math.abs(a - x) < w && (v < 4 || (Math.floor(a) + Math.floor(b)) & 1)
      ? '#8fc0f4'
      : null;
  });
  c.poly(
    F_DARK,
    [
      [x - 15, y - 1],
      [x - 11, y - 3.6],
      [x + 12, y - 3.6],
      [x + 15, y - 1],
      [x + 15, y + 2],
      [x - 15, y + 2],
    ],
    (_, b) => (b < y - 1 ? 3 : 2),
    { cast: [0, 2] },
  );
  c.line('#cfe6ff', [
    [x - 14, y + 2],
    [x + 14, y + 2],
  ]);
  c.box('#8f9ab8', x + 9, y - 3, 2, 1);
}

/** Dudaktan ya da fincandan yükselen buhar: iki ince kıvrım (figürün arkasında kalır). */
const steam = (c: Cel, [ox, oy]: Pt, n: number, dx = 0) =>
  c.light((x, y) => {
    const v = oy - y;
    if (v < 0 || v > n) return null;
    for (const [m, p] of [
      [-2.6, 0],
      [2.4, 2.2],
    ])
      if (
        Math.abs(x - ox - m - Math.sin(v * 0.42 + p) * 1.5 - dx * (v / n) ** 1.4) < (v > n * 0.7 ? 0.5 : 0.9)
      )
        return v > n * 0.55 ? '#8d86a0' : '#c8c4d6';
    return null;
  });

/** Göğüs önündeki fincanın buharı: ceketin üstünde kısa iki kıvrım. */
const curl = (c: Cel, [x, y]: Pt) =>
  c
    .line('#fffaf0', [
      [x - 3, y],
      [x - 4, y - 2],
      [x - 2, y - 5],
      [x - 3, y - 7],
    ])
    .line('#fffaf0', [
      [x + 2, y - 1],
      [x + 1, y - 3],
      [x + 3, y - 6],
    ]);

/** Büyük el; yerel eksende parmaklar yukarı, başparmak solda. */
function bigHand(c: Cel, at: Pt, wrist: Pt, h: FigHand) {
  const k = h.k ?? 1,
    T = turn(at, h.a ?? 0, k),
    N = (x: number, y: number, r: number): Node => [...T(x, y), r * k],
    L = (...p: Node[]) => c.limb(F_HAND, p);
  switch (h.kind) {
    case 'stop': {
      // karşıya dönük avuç: dört parmak bitişik, başparmak yanda; avuç çizgileri
      c.limb(
        F_SKIN,
        [[...wrist, 3.8 * k], N(0, 6, 4.2 * k)].map((n) => n as Node),
      );
      L(N(-4, 3, 2.4), N(-8, -0.6, 2.1), N(-9.4, -4.6, 1.8));
      for (const [x, y, q] of [
        [5.4, -3, -10.4],
        [1.9, -4, -14.4],
        [-1.7, -4, -15],
        [-5, -3, -12.4],
      ])
        L(N(x, y, 2.05), N(x * 1.12, q, 1.8));
      const id = c.poly(
        F_HAND,
        [T(-6.8, -4.4), T(7.2, -4.4), T(7, 3), T(4.4, 8), T(-3.6, 8), T(-6.6, 3)],
        (x, y) => toneOf((x - at[0]) / (13 * k), (y - at[1] + 1) / (13 * k)),
        { edge: 'none' },
        true,
      );
      c.crease(id, -1, [T(-5.4, -1.4), T(-1, 0.6), T(5.6, -2)]);
      c.crease(id, -1, [T(-4.8, -0.4), T(-1.4, 3), T(-1, 7)]);
      break;
    }
    case 'press':
      // avuç aşağı, parmaklar ileri: "yavaş"
      c.limb(F_SKIN, [[...wrist, 3.6 * k], N(-3, 0, 3.8 * k)]);
      // elin sırtı üstte, parmaklar yelpaze gibi öne iner
      L(N(0, 2.4, 2), N(3.6, 6.6, 1.9), N(4.4, 10.4, 1.6));
      L(N(2.4, 1.6, 2), N(8, 5.6, 1.9), N(9.6, 9.6, 1.6));
      L(N(3.4, 0.2, 2), N(11, 3.4, 1.9), N(14, 7.4, 1.6));
      c.limb(F_HAND, [N(-3.4, 0, 4.2), N(3, -0.4, 3.8)]);
      L(N(3.4, -2, 2.1), N(12, 0, 1.9), N(17, 3.4, 1.6));
      break;
    case 'cup':
      // kulpu üç parmakla tutan el, serçe hafif açık
      c.limb(F_SKIN, [[...wrist, 3.5 * k], N(1, 3, 3.8 * k)]);
      c.limb(F_HAND, [N(2.4, 3.4, 4), N(2, -0.6, 4)]);
      for (const [y, q] of [
        [-3, 1.9],
        [0.2, 1.9],
        [3.2, 1.8],
      ])
        L(N(3.4, y, q), N(-2.6, y + 0.4, q - 0.2));
      L(N(1.6, -3.4, 2), N(-2.4, -5.4, 1.7));
      break;
    case 'tray':
      // alttan taşıyan el: parmaklar tabağın altında yan yana, ucu yukarı kıvrık
      c.limb(F_SKIN, [[...wrist, 3.6 * k], N(-5, 6, 3.8 * k)]);
      c.limb(F_HAND, [N(-6, 5, 3.8), N(-1, 6, 3.6)]);
      L(N(-3, 8.6, 1.9), N(3, 9, 1.8), N(6.4, 7.6, 1.5));
      L(N(-2.4, 6, 2), N(5, 6.2, 1.9), N(9, 4.4, 1.6));
      L(N(-2.4, 3.2, 2), N(6, 3.2, 1.9), N(11, 1.4, 1.6));
      break;
    default:
      c.limb(F_SKIN, [[...wrist, 3.6 * k], N(-3, 4, 3.8 * k)]);
      for (const [v, u] of [
        [-3, 0],
        [0.4, 0.8],
        [3.8, 0.4],
        [7, -0.6],
      ])
        L(N(-7, v + 1, 1.9), N(-u, v, 1.6));
  }
}

/** Figür tuvalde 16 px sağda durur (iki yanda kola ve savrulan kravata yer). */
const OX = 16;
const mv = ([x, y]: Pt): Pt => [x + OX, y];
const slideArm = (a: FigArm): FigArm => ({ s: mv(a.s), el: mv(a.el), ha: mv(a.ha) });

function timurBig(o: FigPose): Cel {
  const c = new Cel(DRAW_W, DRAW_H),
    far = slideArm(o.far),
    near = slideArm(o.near),
    Y = o.y ?? 0,
    hx = 52 + OX + (o.head?.[0] ?? 0),
    hy = 41 + Y + (o.head?.[1] ?? 0),
    H = (u: number, v: number): Pt => [hx + u, hy + v],
    T = (x: number, y: number): Pt => [x + OX, y + Y],
    fl = o.flap ?? 0,
    X = Math.round(hx),
    Q = Math.round(hy);
  o.under?.(c);
  const sleeveBig = (A: FigArm, r: number, cuff: number) => {
    const d = Math.hypot(A.ha[0] - A.el[0], A.ha[1] - A.el[1]) || 1,
      ux = (A.ha[0] - A.el[0]) / d,
      uy = (A.ha[1] - A.el[1]) / d,
      w: Pt = [A.ha[0] - ux * cuff, A.ha[1] - uy * cuff];
    // gömlek kolu ağzı + düğme
    c.limb(SHIRT, [
      [...w, r * 0.62],
      [w[0] + ux * 2.4, w[1] + uy * 2.4, r * 0.6],
    ]);
    const id = c.limb(
      F_LINEN,
      [
        [...A.s, r],
        [...A.el, r * 0.95],
        [...w, r * 0.8],
      ],
      { cast: [1, 2] },
    );
    c.crease(id, -1, [
      [A.el[0] - r * 0.6, A.el[1] - 2],
      [A.el[0] + r * 0.6, A.el[1] + 0.6],
    ]);
    c.crease(id, -1, [
      [A.s[0] + (A.el[0] - A.s[0]) * 0.7 - r * 0.7, A.s[1] + (A.el[1] - A.s[1]) * 0.7],
      [A.s[0] + (A.el[0] - A.s[0]) * 0.7 + r * 0.3, A.s[1] + (A.el[1] - A.s[1]) * 0.7 + 2],
    ]);
    return w;
  };
  const farPart = () => {
    const w = sleeveBig(far, 8.2, o.farHand ? 8.4 * (o.farHand.k ?? 1) : 0);
    if (!o.farHand) return;
    if (o.cup === 'dish') {
      bigHand(c, far.ha, w, { ...o.farHand, kind: 'tray' });
      dish(c, [far.ha[0], far.ha[1] - 1]);
      bigCup(c, [far.ha[0], far.ha[1] - 3]);
      thumb(c, [far.ha[0] - 9, far.ha[1] - 1]);
    } else if (o.cup === 'sip') {
      bigCup(c, [hx + 3, hy + 21], -0.42);
      bigHand(c, far.ha, w, o.farHand);
    } else bigHand(c, far.ha, w, o.farHand);
  };
  if (!o.farFront) farPart();
  // gömlek + kravat (yakada düğüm, ceketin içine iner)
  c.poly(SHIRT, [T(42, 64), T(64, 64), T(62, 116), T(46, 116)], (x) => (x > T(58, 0)[0] ? 2 : 3));
  if (!o.tie) {
    const id = c.poly(
      TIE,
      [T(50, 70), T(57.6, 70), T(56.4, 76), T(60, 96), T(54.6, 104), T(49, 96), T(51.6, 76)],
      (x) => (x < T(53.4, 0)[0] ? 4 : x < T(57, 0)[0] ? 3 : 2),
      { cast: [2, 1] },
    );
    c.crease(id, -2, [T(51.4, 75.6), T(56.6, 75.6)]);
  }
  // boyun
  {
    const id = c.poly(F_SKIN, [H(-7, 14), H(9, 14), T(61, 68), T(53, 73), T(45, 68)], () => 2, {
      edge: 'none',
    });
    c.crease(id, -1, [H(-7, 20), H(9, 20)]);
  }
  // gömlek yakası
  c.poly(SHIRT, [T(44.6, 61), T(41.4, 66), T(47, 77), T(52.4, 71.6)], () => 4, { cast: [1, 2] });
  c.poly(SHIRT, [T(61.6, 61), T(65, 66), T(60.6, 77), T(55, 71.6)], () => 3, { cast: [0, 2] });
  // kruvaze ceket: geniş düz omuz, yakın kanat uzak kanadın üstüne biner
  const body = (x: number, y: number) => toneOf((x - T(50, 0)[0]) / 38, (y - 88 - Y) / 62);
  const R = c.poly(
      F_LINEN,
      [T(62, 62), T(71, 65), T(78, 68.6), T(82, 79), T(81, 117), T(50, 117), T(54, 97), T(61, 80), T(64, 68)],
      body,
    ),
    L = c.poly(
      F_LINEN,
      [
        T(43.6, 62),
        T(33, 65),
        T(25.4, 68.6),
        T(21.4 - fl * 0.5, 79),
        T(22 - fl, 98),
        T(23 - fl, 117),
        T(63, 117),
        T(62.6, 100),
        T(58, 95),
        T(48, 80),
        T(43, 68),
      ],
      body,
      { cast: [2, 1] },
    );
  c.crease(L, -1, [T(30, 84), T(33 - fl * 0.5, 96), T(32 - fl, 117)]).crease(R, -1, [T(76, 88), T(73, 104)]);
  // sivri devrik yaka (kruvaze takım)
  const lapel = (p: Pt[], t: number) => c.poly(F_LINEN, p, () => t, { cast: [1, 2] });
  const LR = lapel(
      [T(62, 60.6), T(66.6, 64), T(72.6, 74.6), T(67.4, 77), T(62.6, 91), T(58.6, 96), T(60, 84), T(63, 70)],
      3,
    ),
    LL = lapel(
      [
        T(44, 60.6),
        T(38.6, 64),
        T(31.4 - fl * 1.2, 74.4 - fl * 0.6),
        T(37.4 - fl, 77.4),
        T(45 - fl * 0.4, 91),
        T(58.6, 99),
        T(52, 87),
        T(44.4, 70),
      ],
      4,
    );
  c.crease(LL, 1, [T(39, 65), T(33 - fl * 1.2, 74 - fl * 0.6)]).crease(LL, -1, [
    T(38, 77),
    T(46, 90),
    T(57, 98),
  ]);
  c.crease(LR, -1, [T(67, 77), T(62, 90)]);
  // ince kemer (alt kenarda) + düğmeler
  c.line(BELT, [T(21 - fl, 103), T(82, 103)], L).line(BELT, [T(60, 103), T(82, 103)], R);
  for (const [x, y] of [
    [44, 98],
    [68, 97],
  ])
    c.ball(tones('#2e281c', '#4a4230', '#5e5440', '#7a7058', '#a89d7c', '#ddd3b6'), ...T(x, y), 1.7, 1.7);

  // baş: topuz, kulaklar, yüz
  {
    const id = c.ball(F_HAIR, ...H(-0.6, -25.4), 7.4, 5.2);
    c.crease(id, -1, [H(-6.4, -24), H(-3, -28), H(2, -28.6), H(5, -26), H(2.6, -23.6)]);
    c.crease(id, -1, [H(-3, -24), H(0, -26), H(2.6, -25.6)]).crease(id, 1, [H(-4.4, -27.4), H(-1, -29.6)]);
  }
  c.ball(F_SKIN, ...H(-15.2, 2), 2.9, 4.8);
  c.px('#a9654a', ...H(-15.6, 1))
    .px('#a9654a', ...H(-15.6, 2))
    .px('#a9654a', ...H(-14.8, 3));
  c.ball(F_SKIN, ...H(15, 2), 2.2, 4.4);
  const face = c.poly(
    F_SKIN,
    [
      H(-14.2, -6),
      H(-14.6, 3),
      H(-13.4, 10.6),
      H(-9, 17),
      H(0, 20),
      H(9, 17),
      H(13.4, 10.6),
      H(14.8, 3),
      H(14.4, -7),
      H(9, -16),
      H(0, -18),
      H(-9, -16),
    ],
    (x, y) => {
      const u = x - hx,
        v = y - hy;
      return u > 12.2 - Math.max(0, v - 5) * 0.7
        ? 2
        : ((u + 4) / 8.4) ** 2 + ((v + 11) / 3) ** 2 < 1 || ((u + 8.4) / 4) ** 2 + ((v - 8) / 2) ** 2 < 1
          ? 4
          : 3;
    },
    undefined,
    true,
  );
  // geriye taranmış ak saç: tel tel topuza toplanır
  const hair = c.poly(
    F_HAIR,
    [
      H(-15.2, 1),
      H(-16.2, -8),
      H(-14, -16),
      H(-8, -21),
      H(0, -22.6),
      H(8, -21),
      H(14, -16),
      H(16.2, -8),
      H(15.4, 1),
      H(13.8, -4),
      H(12, -10),
      H(7, -14),
      H(0, -15.2),
      H(-7, -13.6),
      H(-11.8, -9.4),
      H(-13.6, -3.6),
    ],
    (x, y) => toneOf(((x - hx + 1) / 18) * 0.95, (y - hy + 13) / 14),
    { cast: [0, 2] },
    true,
  );
  for (const [d, p] of [
    [-1, [H(-14.6, -5), H(-12.4, -13), H(-7, -18.6), H(-2, -21.6)]],
    [1, [H(-13, -8), H(-9.6, -14.6), H(-4, -19.6)]],
    [-1, [H(-9, -13), H(-5, -18), H(-1, -21.6)]],
    [-1, [H(-2.6, -15.6), H(-0.6, -21.6)]],
    [-1, [H(4, -15.4), H(1.6, -21.6)]],
    [-1, [H(9.6, -13), H(6, -18), H(2, -21.6)]],
    [-1, [H(14.6, -5), H(13, -13), H(8, -19)]],
  ] as [number, Pt[]][])
    c.crease(hair, d, p);
  // topuz bağı
  c.line('#3d4a52', [H(-4.4, -21.6), H(-0.6, -22.4), H(3.4, -21.6)]).line('#5a6a72', [
    H(-3.4, -22.4),
    H(2, -23),
  ]);
  // alın çizgisi, göz kenarı
  c.crease(face, -1, [H(-6, -10.6), H(0, -11.2), H(6, -10.6)]);
  c.px('#cc8a62', X - 14, Q + 2).px('#cc8a62', X + 14, Q + 1);
  const [en, ef] = F_EYES[o.eyes ?? 'calm'];
  c.stamp(X - 12, Q - 4, en, EYE_KEY).stamp(X + 4, Q - 4, ef, EYE_KEY);
  // gür ak kaş
  const [bn, bf] = o.brows ?? [0, 0];
  c.limb(F_WHITE, [
    [X - 12.4, Q - 5.4 - bn * 0.6, 1.3],
    [X - 8, Q - 7.8 - bn, 1.9],
    [X - 2.6, Q - 6 - bn * 0.8, 1.5],
  ]);
  c.limb(F_WHITE, [
    [X + 4.8, Q - 6 - bf * 0.8, 1.5],
    [X + 9.6, Q - 7.8 - bf, 1.8],
    [X + 13.4, Q - 5.6 - bf * 0.6, 1.2],
  ]);
  // burun
  c.line('#cc8a62', [
    [X + 3, Q + 1],
    [X + 5, Q + 7],
  ]).line('#ffe8cc', [
    [X + 1, Q + 1],
    [X + 1, Q + 6],
  ]);
  c.px('#7d402c', X - 1, Q + 9)
    .px('#a9654a', X, Q + 9)
    .px('#cc8a62', X + 1, Q + 10)
    .px('#a9654a', X + 2, Q + 9)
    .px('#7d402c', X + 3, Q + 9)
    .px('#a9654a', X + 5, Q + 8);

  // yakın kol
  const nw = sleeveBig(near, 8.6, o.nearHand ? 8.4 : 0);
  // sakal: şakaktan göğse, bakımlı ve dolgun; ucu rüzgârı izler
  {
    const [bx, by] = o.beard ?? [0, 0],
      B = (u: number, v: number): Pt => {
        const q = Math.max(0, (v - 12) / 24) ** 1.3;
        return H(u + bx * q, v + by * q);
      };
    const id = c.poly(
      F_WHITE,
      [
        B(-15, 0),
        B(-15, 9),
        B(-13.2, 17),
        B(-10, 25),
        B(-5.6, 32),
        B(0.4, 36),
        B(6.2, 32),
        B(10.6, 25),
        B(13.6, 17),
        B(15.2, 9),
        B(15.2, 0),
        B(13.4, 6),
        B(9.6, 10.4),
        B(3, 11.6),
        B(-2, 11.6),
        B(-9.4, 10.4),
        B(-13, 6),
      ],
      (x, y) => toneOf((x - hx - bx * 0.35 + 1.5) / 17, (y - hy - 14) / 27),
      { cast: [2, 2] },
      true,
    );
    for (const [d, p] of [
      [-1, [B(-10, 15), B(-7, 24), B(-2.4, 32)]],
      [-1, [B(-5.4, 20), B(-3, 28), B(0, 34)]],
      [-1, [B(5.4, 20), B(4, 28), B(1.4, 34)]],
      [-1, [B(10.4, 14), B(8, 24), B(4, 31)]],
      [1, [B(-12.6, 12), B(-10, 20), B(-6, 28)]],
      [1, [B(-1.4, 21), B(-0.4, 29)]],
    ] as [number, Pt[]][])
      c.crease(id, d, p);
    if (o.cup !== 'sip') {
      c.stamp(X - 5, Q + 14, F_MOUTH[o.mouth ?? 'rest'], MOUTH_KEY);
      const lift = o.mouth === 'talk' ? -0.6 : 0;
      for (const f of [-1, 1]) {
        const M = (u: number, v: number): Pt => H(0.8 + u * f, v + lift);
        const m = c.poly(
          F_WHITE,
          [M(-0.4, 10.6), M(4, 10.4), M(9, 12.6), M(12, 17.4), M(8, 17), M(3.6, 14.8), M(-0.4, 14)],
          () => (f < 0 ? 4 : 3),
          undefined,
          true,
        );
        c.crease(m, -1, [M(2, 13.4), M(6, 14.2), M(10, 16.6)]);
      }
    }
  }
  // kravat rüzgârda: düğümden yakın omzun üstüne
  if (o.tie) {
    const k = T(50, 76),
      [tx, ty] = o.tie,
      d = Math.hypot(tx, ty) || 1,
      nx = -ty / d,
      ny = tx / d,
      R2 = (u: number, v: number): Pt => {
        const wv = Math.sin(u * 5) * 2.6;
        return [k[0] + tx * u + nx * (v + wv), k[1] + ty * u + ny * (v + wv)];
      };
    const id = c.poly(
      TIE,
      [
        R2(-0.06, 1.8),
        R2(0.2, 2.2),
        R2(0.45, 3),
        R2(0.7, 3.8),
        R2(0.88, 4.4),
        R2(1.06, 0),
        R2(0.88, -4.4),
        R2(0.7, -3.8),
        R2(0.45, -3),
        R2(0.2, -2.2),
        R2(-0.06, -1.8),
      ],
      (x, y) => {
        const v =
          (x - k[0]) * nx +
          (y - k[1]) * ny -
          Math.sin((((x - k[0]) * tx + (y - k[1]) * ty) / d / d) * 5) * 2.6;
        return v > 1 ? 4 : v > -2 ? 3 : 2;
      },
      { cast: [1, 3] },
    );
    c.crease(id, -1, [R2(0.35, 3), R2(0.42, -3)]).crease(id, -1, [R2(0.62, 4), R2(0.69, -4)]);
  }
  if (o.nearHand) {
    const h = near.ha;
    if (o.hold === 'coaster') {
      bigHand(c, h, nw, o.nearHand);
      coaster(c, [h[0], h[1] - 1]);
      bigCup(c, [h[0] - 0.4, h[1] - 3.6]);
      thumb(c, [h[0] - 11, h[1] - 1]);
    } else if (o.hold === 'dish') {
      bigHand(c, h, nw, o.nearHand);
      dish(c, [h[0], h[1] - 1]);
      thumb(c, [h[0] - 9, h[1] - 1]);
    } else {
      if (o.hold === 'phone') litPhone(c, [h[0] + 5, h[1] - 4], o.nearHand.a ?? 0);
      bigHand(c, h, nw, o.nearHand);
    }
  }
  if (o.farFront) farPart();
  o.after?.(c);
  return c;
}

/** sağ kenarda krem kenar ışığı (persona rengi) */
const rim = (c: Cel): TimurFrame => ({
  w: c.w,
  h: c.h,
  pixels: () => {
    const d = c.pixels(),
      s = new Uint8ClampedArray(d),
      ink = (i: number) => s[i] === 0x15 && s[i + 1] === 0x17 && s[i + 2] === 0x1c;
    for (let y = 0; y < c.h; y++)
      for (let x = 0; x < c.w - 2; x++) {
        const i = (y * c.w + x) * 4;
        // çizgi olmayan son piksel: sağında dış çizgi, onun sağında boşluk
        if (!s[i + 3] || ink(i) || !s[i + 7] || !ink(i + 4) || s[i + 11]) continue;
        [0xff, 0xe9, 0xa8].forEach((v, q) => (d[i + q] = (s[i + q] + v * 2) / 3));
      }
    return d;
  },
});

/** Boss'un bağırışı: sağdan gelen kısa rüzgâr çizgileri [x, y, boy] (figürün arkasında). */
const shout = (c: Cel, P: [number, number, number][]) =>
  c.light((a, b) => {
    for (const [x, y, n] of P) {
      const u = a - OX - x;
      if (u >= 0 && u < n && Math.floor(b) === y)
        return u < n * 0.35 ? '#fff3d0' : u < n * 0.7 ? '#e8b48a' : '#c8705c';
    }
    return null;
  });
/** Avuçtan yayılan hava halkaları. */
const ripple = (c: Cel, [ox, oy]: Pt, R: number[]) =>
  c.light((x, y) => {
    const d = Math.hypot(x - ox - OX, y - oy),
      a = Math.atan2(y - oy, x - ox - OX);
    for (const [i, r] of R.entries())
      if (
        Math.abs(d - r) < 0.9 - i * 0.2 &&
        Math.abs(a) < 1.5 &&
        x < OX + 115 &&
        Math.sin(a * 4 + i * 1.7) > 0
      )
        return AIR[i] ?? AIR[2];
    return null;
  });

const RANT = tones('#7a2420', '#c8b8b0', '#e6dcd2', '#fbf6ee', '#ffffff', '#ffffff');
const SCRAWL = '#d2483d';
/** Boss'un sözü: içinde yazı değil öfkeli karalama; avuca çarpınca yassılır (`k` 0), sonra söner (`k` 1). */
function rant(c: Cel, [x, y]: Pt, k: 0 | 1) {
  const P = (u: number, v: number): Pt => [x + OX + u, y + v];
  if (!k) {
    // kuyruk sağda (boss tarafı), sol kenar avuca yapışık ve kabarık
    c.poly(
      RANT,
      [
        P(-8, -22),
        P(-1, -25),
        P(8, -21),
        P(11, -12),
        P(12, -3),
        P(15, 2),
        P(11.4, 4),
        P(9, 13),
        P(1, 18),
        P(-7, 15),
        P(-5, 6),
        P(-9, -3),
        P(-6, -13),
      ],
      (a) => (a > x + OX + 7 ? 2 : 3),
      undefined,
      true,
    );
    for (const [v, n] of [
      [-16, 3],
      [-9, 4],
      [-2, 4],
      [5, 3],
    ])
      c.line(
        SCRAWL,
        Array.from({ length: n * 2 }, (_, i): Pt => P(-3 + i * (12 / (n * 2)), v + (i & 1 ? 3 : 0))),
      );
    return;
  }
  // havada kalan söz: balon küçülür, altı sarkar; karalama düz çizgiye iner (sesi kesildi)
  const id = c.poly(
    RANT,
    [
      P(-6, -10),
      P(1, -12.4),
      P(8, -10),
      P(10.6, -3),
      P(10, 4),
      P(10.6, 9),
      P(7, 7.6),
      P(4, 9.6),
      P(1, 13),
      P(-2.6, 9),
      P(-6.6, 7),
      P(-8, -2),
    ],
    (a, b) => (a > x + OX + 6 || b > y + 5 ? 2 : 3),
    undefined,
    true,
  );
  c.crease(id, -1, [P(-4, 6), P(0, 8), P(4, 6.4)]);
  c.line(SCRAWL, [P(-5, -5), P(-3, -7), P(-1, -5), P(7, -5)]);
  c.line('#c8b8b0', [P(-5, -1), P(7, -1)]).line('#c8b8b0', [P(-4, 3), P(4, 3)]);
}

/** Kadraj: çizim tuvalinden giriş karesi (Pınar v2 ile aynı köşe: yüzler aynı yerde durur). */
const CROP: Pt = [13, 6];
const frame = (o: FigPose): TimurFrame => {
  const c = rim(timurBig(o));
  return {
    w: TIMUR_FIGURE_W,
    h: TIMUR_FIGURE_H,
    pixels: () => {
      const s = c.pixels(),
        d = new Uint8ClampedArray(TIMUR_FIGURE_W * TIMUR_FIGURE_H * 4);
      for (let y = 0; y < TIMUR_FIGURE_H; y++) {
        const i = ((y + CROP[1]) * c.w + CROP[0]) * 4;
        d.set(s.subarray(i, i + TIMUR_FIGURE_W * 4), y * TIMUR_FIGURE_W * 4);
      }
      return d;
    },
  };
};

const BACK_BIG: FigArm = { s: [29, 78], el: [17, 101], ha: [34, 119] },
  HOLD_BIG: FigArm = { s: [29, 78], el: [17, 100], ha: [34, 92] },
  FAR_BACK: FigArm = { s: [75, 78], el: [87, 101], ha: [70, 119] };
const FIG_POSES: FigPose[] = [
  // 0 bekleyiş: bir el arkada, fincan tabağında; buhar dimdik çıkar
  {
    near: BACK_BIG,
    far: { s: [75, 78], el: [90, 103], ha: [93, 88] },
    farHand: { kind: 'tray' },
    farFront: true,
    cup: 'dish',
    under: (c) => steam(c, [93 + OX, 71], 20),
  },
  // 1 boss bağırıyor: gözleri kapalı, yudumlar; sakalı ve kravatı rüzgârda, kendi yerinde
  {
    eyes: 'closed',
    brows: [0.6, 0.6],
    beard: [-9, -3],
    near: { s: [29, 78], el: [17, 100], ha: [36, 93] },
    nearHand: { kind: 'tray' },
    hold: 'dish',
    tie: [-22, 3],
    flap: 1.4,
    far: { s: [75, 78], el: [93, 88], ha: [69, 58] },
    farHand: { kind: 'cup', a: -0.42 },
    farFront: true,
    cup: 'sip',
    under: (c) =>
      shout(c, [
        [92, 20, 22],
        [82, 27, 16],
        [96, 34, 19],
        [86, 43, 14],
        [99, 50, 16],
        [97, 64, 18],
        [102, 72, 12],
      ]),
  },
  // 2 mail geldi: tek kaş kalkar, ekrana iner; cevap yok
  {
    head: [-1, 1],
    eyes: 'down',
    brows: [2.4, 0],
    near: { s: [29, 78], el: [15, 101], ha: [28, 88] },
    nearHand: { kind: 'grip', a: -0.12 },
    hold: 'phone',
    far: { s: [75, 78], el: [90, 103], ha: [93, 88] },
    farHand: { kind: 'tray' },
    farFront: true,
    cup: 'dish',
    under: (c) => steam(c, [93 + OX, 71], 20),
  },
  // 3 telefonu ters çevirir, fincanı üstüne koyar: mail artık altlık
  {
    eyes: 'closed',
    mouth: 'smile',
    brows: [1, 1],
    near: HOLD_BIG,
    nearHand: { kind: 'tray' },
    hold: 'coaster',
    far: FAR_BACK,
    after: (c) => curl(c, [34 + OX, 74]),
  },
  // 4 avuç toplanır: gövde yerinde, el göğüs hizasına gelir
  {
    eyes: 'calm',
    near: HOLD_BIG,
    nearHand: { kind: 'tray' },
    hold: 'coaster',
    far: { s: [75, 78], el: [92, 101], ha: [85, 80] },
    farHand: { kind: 'stop', a: 0.12, k: 0.95 },
    farFront: true,
    beard: [1.4, 0],
    under: (c) => ripple(c, [86, 72], [27, 22]),
  },
  // 5 tek avuç: boss'un sözü avuçta yassılır; kravat, sakal, yaka savrulur, fincan kıpırdamaz
  {
    eyes: 'open',
    brows: [0.4, 0.4],
    near: HOLD_BIG,
    nearHand: { kind: 'tray' },
    hold: 'coaster',
    far: { s: [75, 78], el: [87, 94], ha: [87, 62] },
    farHand: { kind: 'stop', a: 0.06, k: 1.42 },
    farFront: true,
    beard: [-10, -5],
    tie: [-27, -8],
    flap: 3,
    under: (c) => {
      ripple(c, [86, 56], [27, 32]);
      rant(c, [101, 50], 0);
    },
  },
  // 6 söz havada söner, aşağı sarkar; göz çoktan kapanmış
  {
    eyes: 'closed',
    mouth: 'smile',
    brows: [0.6, 0.6],
    near: HOLD_BIG,
    nearHand: { kind: 'tray' },
    hold: 'coaster',
    far: { s: [75, 78], el: [89, 98], ha: [87, 68] },
    farHand: { kind: 'stop', a: 0.04, k: 1.2 },
    farFront: true,
    beard: [2, 0],
    under: (c) => rant(c, [104, 56], 1),
  },
  // 7–8 söz: avuç aşağı "yavaş"; iki ağız karesi
  ...(['talk', 'talk2'] as FMouth[]).map((mouth, i): FigPose => ({
    head: [0, i ? 0 : -1],
    eyes: 'calm',
    mouth,
    brows: [i ? 0 : 0.8, i ? 0 : 0.8],
    beard: [0, i ? 0 : 1.4],
    near: HOLD_BIG,
    nearHand: { kind: 'tray' },
    hold: 'coaster',
    far: { s: [75, 78], el: [88, 100], ha: [97, i ? 87 : 84] },
    farHand: { kind: 'press', a: i ? 0.06 : -0.04 },
    farFront: true,
  })),
];

export const TIMUR_FIGURE_FRAMES: Record<string, () => TimurFrame> = Object.fromEntries(
  FIG_POSES.map((o, i) => [`timurf_${i}`, () => frame(o)]),
);
/** Karelerin sahnedeki işi: bekleyiş, boss konuşurken (sırayla), imza hareketi, söz (iki ağız karesi dönüşümlü). */
export const TIMUR_FIGURE_USE = { idle: [0], listen: [1, 2, 3], move: [4, 5, 6], talk: [7, 8] } as const;
/** Yüz merkezi (kare pikseli): giriş sahneleri figürü buradan oturtur. */
export const TIMUR_FIGURE_FACE: Pt[] = FIG_POSES.map((o) => [
  52 + OX + (o.head?.[0] ?? 0) - CROP[0],
  42 + (o.y ?? 0) + (o.head?.[1] ?? 0) - CROP[1],
]);
