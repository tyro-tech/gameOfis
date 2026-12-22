/**
 * Prologun oyuncusu: sahneler figürü buradan ister, kim olduğunu bilmez. Pınar mürekkep dilinin haritalarından gelir
 * (`art/pinar-ink.ts`, 240×184 portre; burada bardak ayrı parça olur, gözler kapanır, yana bakar). Öbür on kişi kendi
 * büyük figürüyle, aynı dile çekilmiş boyayla oynar (`cel-fine.ts` `ink`); kendi mürekkep haritası gelince buraya bir dal.
 */
import type { PersonaId } from '../data';
import { tones, type Pt, type Tones } from './cel';
import { heroFigure } from './hero-look';
import { INK_PAL as P, InkPad, inkPortrait } from './pinar-ink';
import {
  bitmap,
  crop,
  faceAt,
  heroFine,
  hx,
  inked,
  lazy,
  mirror,
  relight,
  skinOf,
  sleeveOf,
  type Bitmap,
  type Light,
} from './prolog-kit';

/** `idle` rahat · `guard` eşyasını kendine çeker, yana bakar · `card` bir eli boş (kart sahne tarafından çizilir) */
export type Pose = 'idle' | 'guard' | 'card';
export interface Cast {
  /** iki kat ayrıntılı figür (240×184) */
  figure(p: Pose): Bitmap;
  /** baş için: gözler açık ya da kapalı; `k` 1 → 120×92 */
  bust(k: 1 | 2, shut: boolean): Bitmap;
  /** yüzün ortası ve figürün ilk dolu satırı, iki kat karede */
  face: Pt;
  top: number;
  /** başın yarı eni (saç dahil), iki kat karede */
  half: number;
  skin(): Tones;
  sleeve(): Tones;
  nail?: string;
  /** ağır parçalar, tek tek (ilk sahne uyurken üretilir; oynarken takılma olmasın) */
  warm: readonly (() => unknown)[];
  /** 1 kat başın (`bust(1)`) ağır parçaları */
  small: readonly (() => unknown)[];
  /** sahnenin ışığı + dış mürekkep */
  light(b: Bitmap, l: Light): Bitmap;
}

// ---------------------------------------------------------------- Pınar
const px = (f: { w: number; h: number; pixels(): Uint8ClampedArray }): Bitmap => {
  const d = f.pixels();
  return bitmap(f.w, f.h, (x, y) => {
    const i = (y * f.w + x) * 4;
    return d[i + 3] ? (d[i] << 16) | (d[i + 1] << 8) | d[i + 2] : -1;
  });
};
/**
 * Portre çizimi ~40 ağır adım; tek karede üretilirse takılır. Adımlar banda alınır (`InkPad` metotları çizmek yerine
 * kaydeder), sonra `step()` ile birer birer oynatılır. Çizen dosya (`pinar-ink.ts`) değişmez.
 */
function chunked(k: 1 | 2) {
  type Pad = Record<string, (...a: unknown[]) => unknown>;
  let pad: InkPad | undefined, out: Bitmap | undefined;
  const hold = (p: InkPad) => (pad = p),
    ops: (() => unknown)[] = [],
    start = () => {
      const proto = InkPad.prototype as unknown as Pad,
        keep = { ...Object.fromEntries(['shape', 'spot', 'px', 'stamp', 'frame'].map((n) => [n, proto[n]])) };
      for (const n of ['shape', 'spot', 'px', 'stamp'])
        proto[n] = function (this: InkPad, ...a: unknown[]) {
          hold(this);
          ops.push(() => keep[n].apply(this, a));
          return this;
        };
      proto.frame = function (this: InkPad) {
        return { w: this.w, h: this.h, pixels: () => new Uint8ClampedArray() };
      };
      try {
        inkPortrait(k);
      } finally {
        Object.assign(proto, keep);
      }
    },
    end = () => {
      const { w, h, d } = pad!;
      // `InkPad.frame(1, [k, k])` ile aynı dış kontur ve gölge
      out = inked(
        bitmap(w, h, (x, y) => (d[y * w + x] ? hx(d[y * w + x]!) : -1)),
        1,
        k,
        k,
      );
      pad = undefined;
    };
  return {
    /** bir parça üret; iş bitmediyse true */
    step(ms = 5): boolean {
      if (out) return false;
      if (!pad) start();
      else {
        const a = performance.now();
        while (ops.length && performance.now() - a < ms) ops.shift()!();
        if (!ops.length) end();
      }
      return !out;
    },
    get(): Bitmap {
      while (this.step(1e9));
      return out!;
    },
  };
}
const PORT = { 1: chunked(1), 2: chunked(2) },
  port = { 1: () => PORT[1].get(), 2: () => PORT[2].get() };
const inPoly = (p: Pt[]) => (x: number, y: number) => {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[i],
      [bx, by] = p[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) r = !r;
  }
  return r;
};
/** portrede bardağın ve onu tutan elin kapladığı yer (iki kat piksel, kontur dahil) */
const CUP: ((x: number, y: number) => boolean)[] = [
  inPoly([
    [40, 132],
    [83, 132],
    [84, 144],
    [81, 146],
    [79, 184],
    [36, 184],
    [38, 153],
    [42, 146],
    [39, 144],
  ]),
  inPoly([
    [42, 116],
    [47, 115],
    [58, 119],
    [65, 133],
    [57, 134],
    [53, 125],
    [42, 122],
  ]),
];
const inCup = (x: number, y: number) => x < 90 && y > 112 && CUP.some((f) => f(x + 0.5, y + 0.5));
/** bardağın arkasında kalan omuz ve saç tutamı (portredeki ölçülerle) */
const behindCup = lazy(() => {
  const pad = new InkPad(100, 184, 0.1286, [461, 44], [116, 5], 2, 3),
    body = (p: Pt[]): Pt[] => p.map(([x, y]) => [x - 150, y + 790]),
    stripe = (x: number) => (((x + 7) % 47) + 47) % 47 < 17;
  pad.shape(
    inPoly(
      body([
        [452, 215],
        [330, 270],
        [262, 316],
        [226, 400],
        [205, 690],
        [560, 690],
        [555, 325],
      ]),
    ),
    P.shirt,
    [
      [P.stripe, stripe],
      [P.shirtSh, (x, y) => x < 96 + (y - 1100) * 0.02],
      [P.stripe, (x, y) => stripe(x) && x > 80 && y > 1090],
    ],
  );
  pad.shape(
    inPoly([
      [80, 780],
      [68, 1030],
      [92, 1140],
      [204, 1236],
      [246, 1130],
      [272, 1000],
      [262, 780],
    ]),
    P.hair,
    [
      [
        P.hairMid,
        inPoly([
          [118, 780],
          [152, 780],
          [148, 960],
          [126, 1090],
          [104, 1040],
        ]),
      ],
    ],
  );
  return px(pad.frame(1, [2, 2]));
});
const cup = lazy(() => crop(port[2](), 32, 112, 56, 72, inCup)),
  bare = lazy(() => {
    const a = port[2](),
      b = behindCup();
    return bitmap(a.w, a.h, (x, y) => {
      const i = y * a.w + x,
        c = inCup(x, y) || (y > 128 && x < 66);
      return c ? b.px[y * b.w + x] : a.px[i];
    });
  });
const put = (base: Bitmap, b: Bitmap, X: number, Y: number) =>
  bitmap(base.w, base.h, (x, y) => {
    const u = x - X,
      v = y - Y,
      c = u >= 0 && v >= 0 && u < b.w && v < b.h ? b.px[v * b.w + u] : -1;
    return c >= 0 ? c : base.px[y * base.w + x];
  });
/** Göz haritaları (portredekiyle aynı kutu): k ten, v kapak, c kıvrım, l kirpik */
const KEY: Record<string, number> = {
  k: hx(P.skin),
  v: hx(P.lid),
  c: hx('#bd7350'),
  l: hx('#15171c'),
  w: hx('#fffaf0'),
  W: hx('#d9cfd3'),
  E: hx('#23110d'),
  I: hx('#6b3519'),
  i: hx('#a35c2e'),
  g: hx('#ffffff'),
};
const SHUT2 = [
    '.....cccccccccccccc....',
    '..cccvvvvvvvvvvvvvvcc..',
    '..vvvvvvvvvvvvvvvvvvvc.',
    'kk.vvvvvvvvvvvvvvvvvvv.',
    '.kvvvvvvvvvvvvvvvvvvvkk',
    '..vvvvvvvvvvvvvvvvvvvkk',
    'kkkvvvvvvvvvvvvvvvvvvl.',
    '..llvvvvvvvvvvvvvvvll..',
    '.l.lllvvvvvvvvvvvlllk..',
    '...kklllllllllllllkk...',
    '....l.kklllllllkkkk....',
    '......l.kkkkkkkkk......',
  ],
  SHUT1 = [
    '...ccccccc.',
    '..vvvvvvvvv',
    'k.vvvvvvvvv',
    '.vvvvvvvvvv',
    'l.lvvvvvvll',
    '..kllllllk.',
    '...kkkkkk..',
  ],
  /** gözler yana (yolcuya): açıklık satırları, sol göz; sağ göz aynı yöne bakar */
  SIDE_L = [
    'lll.wwwwwwwwwEEEEEEEWl.',
    '....wwwwwwwwEggEEEEIw..',
    '....wwwwwwwwEggEEEIIw..',
    '.....wwwwwwwEEEEIIIw...',
    '......wwwwwwwIIiiIw....',
    '........wwwwwwIiiw.....',
  ],
  SIDE_R = [
    '.lWwwwwwwwwwEEEEEEEElll',
    '..wwwwwwwwwEggEEEEIw...',
    '..wwwwwwwwwEggEEEIIw...',
    '...wwwwwwwwEEEEIIIw....',
    '....wwwwwwwwIIiiIw.....',
    '......wwwwwwwIiiw......',
  ];
const flip = (r: string[]) => r.map((q) => [...q].reverse().join(''));
const stamp = (b: Bitmap, x: number, y: number, rows: string[]) => {
  const out = { ...b, px: b.px.slice() };
  rows.forEach((r, v) =>
    [...r].forEach((q, u) => {
      if (q in KEY) out.px[(y + v) * b.w + x + u] = KEY[q];
    }),
  );
  return out;
};
const pinar: Cast = {
  figure(p) {
    if (p === 'card') return put(bare(), mirror(cup()), 160, 86);
    if (p === 'guard') return put(stamp(stamp(bare(), 88, 84, SIDE_L), 121, 84, SIDE_R), cup(), 58, 84);
    return put(bare(), cup(), 34, 98);
  },
  bust(k, shut) {
    const b = k === 1 ? port[1]() : bare();
    if (!shut) return b;
    return k === 1
      ? stamp(stamp(b, 44, 39, SHUT1), 61, 39, flip(SHUT1))
      : stamp(stamp(b, 88, 78, SHUT2), 121, 78, flip(SHUT2));
  },
  face: [116, 82],
  top: 2,
  half: 64,
  skin: lazy(() => tones('#8a4a34', P.skinSh, P.skinSh, P.skin, P.skinHi, P.skinHi)),
  sleeve: lazy(() => tones('#5c7bb0', P.shirtSh, P.shirtSh, P.shirt, P.stripe, P.stripe)),
  nail: P.nail,
  warm: [() => PORT[2].step(), behindCup, bare, cup],
  small: [() => PORT[1].step()],
  // kontur ve kaymış gölge portrede hazır
  light: relight,
};

// ---------------------------------------------------------------- öbür on persona
/** [rahat, sakınan, kart] kareleri (`heroFigure` sırası) */
const POSE: Record<Exclude<PersonaId, 'pinar'>, readonly [number, number, number]> = {
  mahmut: [0, 1, 0],
  ibo: [0, 1, 0],
  serkan: [0, 1, 0],
  murat: [0, 1, 0],
  hale: [2, 0, 0],
  huseyin: [0, 2, 0],
  timur: [0, 1, 0],
  erhan: [0, 1, 0],
  mehmet: [0, 1, 0],
  nuri: [0, 3, 8],
};
/** başı açık veren kare (el ya da eşya yüzün önünde olmayan) */
const HEAD: Partial<Record<PersonaId, number>> = { nuri: 4 };
export function castOf(id: PersonaId): Cast {
  if (id === 'pinar') return pinar;
  const [a, b, c] = POSE[id];
  return {
    figure: (p) => heroFine(id, p === 'idle' ? a : p === 'guard' ? b : c),
    bust: (k, shut) => heroFine(id, HEAD[id] ?? 0, k, shut),
    face: faceAt(id),
    top: heroFigure(id)!.top * 2,
    half: 47,
    skin: () => skinOf(id),
    sleeve: () => sleeveOf(id),
    warm: [],
    small: [],
    light: (q, l) => inked(relight(q, l)),
  };
}
