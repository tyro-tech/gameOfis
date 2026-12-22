/**
 * Prologun oyuncusu: sahneler figürü buradan ister, kim olduğunu bilmez. Pınar mürekkep dilinin haritalarından gelir
 * (`art/pinar-ink.ts`, 240×184 portre; burada bardak ayrı parça olur, gözler kapanır, yana bakar). Mahmut, İbrahim ve
 * Murat Bey kendi mürekkep figürleriyle (`<persona>-ink-figure.ts`) oynar. Öbür yedi kişi büyük figürüyle, aynı dile
 * çekilmiş boyayla (`cel-fine.ts` `ink`); kendi mürekkep figürü gelince `INKED` tablosuna bir kayıt.
 */
import { PERSONA, type PersonaId } from '../data';
import { tones, type Pt, type Tones } from './cel';
import { fine } from './cel-fine';
import { DRAWN_LOOKS } from './hero-looks';
import { IBO_INK_FIGURE, IBO_INK_POSES, IBO_PAL, iboInk } from './ibo-ink-figure';
import { MAHMUT_INK_FIGURE, MAHMUT_INK_POSES, MAHMUT_PAL, mahmutInkPose } from './mahmut-ink-figure';
import { MURAT_INK_FIGURE, MURAT_INK_POSES, MURAT_PAL, muratInk } from './murat-ink-figure';
import { INK_PAL as P, InkPad, inkPortrait, type Mask } from './pinar-ink';
import {
  INK,
  bitmap,
  faceAt,
  heroFine,
  hx,
  inked,
  lazy,
  mirror,
  relight,
  skinOf,
  sleeveOf,
  taller,
  type Bitmap,
  type Light,
} from './prolog-kit';

/** `idle` rahat · `guard` eşyasını kendine çeker, yana bakar · `card` bir eli boş (kart sahne tarafından çizilir) */
export type Pose = 'idle' | 'guard' | 'card';
export interface Cast {
  /** iki kat ayrıntılı figür (240×184, gövdesi 70 satır aşağı uzatılmış) */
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
  /** ince, uca incelen parmaklar (sahnenin çizdiği eller) */
  slim?: boolean;
  /** ağır parçalar, tek tek (ilk sahne uyurken üretilir; oynarken takılma olmasın) */
  warm: readonly (() => unknown)[];
  /** `warm`ın ilk kareye yeten başı (rahat duruş) ve kalanı */
  lead: readonly (() => unknown)[];
  rest: readonly (() => unknown)[];
  /** poz hazır mı: değilse sahne rahat duruşla sürer, takılmaz */
  can(p: Pose): boolean;
  /** 1 kat başın (`bust(1)`) ağır parçaları */
  small: readonly (() => unknown)[];
  /** sahnenin ışığı + dış mürekkep */
  light(b: Bitmap, l: Light): Bitmap;
}

// ---------------------------------------------------------------- Pınar
/**
 * Portre ve bardak onlarca ağır adım; tek karede üretilirse takılır. Adımlar banda alınır (`InkPad` metotları çizmek
 * yerine kaydeder), sonra `step()` ile birer birer oynatılır. Çizen dosya (`pinar-ink.ts`) değişmez.
 */
export function chunked(draw: () => unknown, finish: (raw: Bitmap) => Bitmap) {
  type Pad = Record<string, (...a: unknown[]) => unknown>;
  let pad: InkPad | undefined, raw: Bitmap | undefined, out: Bitmap | undefined;
  const hold = (p: InkPad) => (pad = p),
    ops: (() => unknown)[] = [],
    start = () => {
      const proto = InkPad.prototype as unknown as Pad,
        keep = { ...Object.fromEntries(['shape', 'spot', 'px', 'stamp', 'frame'].map((n) => [n, proto[n]])) };
      for (const n of ['spot', 'px', 'stamp'])
        proto[n] = function (this: InkPad, ...a: unknown[]) {
          const { shift, warp } = hold(this);
          ops.push(() => {
            Object.assign(this, { shift, warp });
            keep[n].apply(this, a);
          });
          return this;
        };
      // geniş şekil tek adımda ağır: maskeler satır satır tabloya alınır, şekil tablodan basılır
      proto.shape = function (this: InkPad, ...a: unknown[]) {
        const [m, base, spots = [], lw] = a as [
            Mask,
            string,
            [string, Mask][] | undefined,
            number | undefined,
          ],
          { w, h, shift, warp } = hold(this),
          hand = (this as unknown as { hand: Pt[] }).hand,
          hit = new Uint8Array(w * h),
          top = new Uint8Array(w * h);
        for (let y = 0; y < h; y += 8)
          ops.push(() => {
            const [ox, oy] = shift.map((q) => q / this.k);
            for (let i = y * w; i < Math.min(h, y + 8) * w; i++) {
              const [X, Y] = [hand[i][0] - ox, hand[i][1] - oy],
                p = warp ? warp(X, Y) : ([X, Y] as Pt);
              if (!m(...p)) continue;
              hit[i] = 1;
              spots.forEach(([, f], j) => f(...p) && (top[i] = j + 1));
            }
          });
        ops.push(() => {
          let i = -1,
            q = -1;
          this.warp = null; // yer tabloda, büküm ikinci kez hesaplanmaz
          keep.shape.call(
            this,
            () => hit[++i] === 1,
            base,
            spots.map(([c], j) => [
              c,
              () => {
                if (!j) while (!hit[++q]);
                return top[q] === j + 1;
              },
            ]),
            lw,
          );
        });
        return this;
      };
      proto.frame = function (this: InkPad) {
        return { w: this.w, h: this.h, pixels: () => new Uint8ClampedArray() };
      };
      try {
        draw();
      } finally {
        Object.assign(proto, keep);
      }
    };
  return {
    /** hazır mı (`get` beklemeden döner) */
    done: () => !!out,
    /** bir parça üret; iş bitmediyse true */
    step(ms = 5): boolean {
      if (out) return false;
      if (raw) out = finish(raw);
      else if (!pad) start();
      else {
        const a = performance.now();
        while (ops.length && performance.now() - a < ms) ops.shift()!();
        if (!ops.length) {
          const { w, h, d } = pad,
            memo = new Map<string, number>();
          raw = bitmap(w, h, (x, y) => {
            const c = d[y * w + x];
            if (!c) return -1;
            if (!memo.has(c)) memo.set(c, hx(c));
            return memo.get(c)!;
          });
          pad = undefined;
        }
      }
      return !out;
    },
    get(): Bitmap {
      while (this.step(1e9));
      return out!;
    },
  };
}
// `InkPad.frame(1, [k, k])` ile aynı dış kontur ve gölge
const PORT = {
    1: chunked(
      () => inkPortrait(1),
      (b) => inked(b, 1, 1, 1),
    ),
    2: chunked(
      () => inkPortrait(2),
      (b) => inked(b, 1, 2, 2),
    ),
  },
  port = { 1: () => PORT[1].get(), 2: () => PORT[2].get() };
/** Pınar'ın hazır portresi (test: tek seferde çizilenle aynı) */
export const portrait = (k: 1 | 2) => port[k]();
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
const BEHIND = chunked(
  () => {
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
  },
  (b) => inked(b, 1, 2, 2),
);
const behindCup = () => BEHIND.get();
/**
 * Bardak ve tutan el (kapaktaki ölçü: ince, uca incelen parmaklar; dördü birlikte bardak boyunun ~%40'ı). Portreden
 * kesilmez: burada bardağın tamamı ve kol da var, poz alta kadar boşluk bırakmaz.
 */
const CUP_W = 60,
  CUP_H = 104;
const CUP_DRAW = chunked(
    () => {
      const pad = new InkPad(CUP_W, CUP_H, 1, [0, 0], [0, 0], 2),
        q = (...v: number[]) =>
          inPoly(v.reduce<Pt[]>((a, n, i) => (i % 2 ? (a[a.length - 1][1] = n) : a.push([n, 0]), a), []));
      // kol: çizgili manşet, bilek
      pad.shape(q(6, 82, 20, 78, 34, 100, 40, 112, 8, 112), P.shirt, [
        [P.stripe, (x, y) => (x * 2 - y * 0.9 + 60) % 9 < 3.4],
        [P.shirtSh, (x, y) => x < 10 + (y - 82) * 0.14],
      ]);
      pad.shape(q(6, 62, 15, 62, 21, 80, 7, 84), P.skin, [[P.skinSh, (x) => x < 10]], 1);
      // pipet
      pad.shape(q(33, 24, 28, 8, 17, 5, 18, 1, 31, 4, 37, 24), P.green, [
        [P.pink, (x, y) => (x * 0.6 + y + 40) % 9 < 4.4],
      ]);
      // gövde: buz, kahve, süt, krema; sağda pembe kenar ışığı
      pad.shape(q(14, 32, 52, 32, 47.6, 88, 18.4, 88), P.coffee, [
        [P.iceSh, (_, y) => y < 37],
        [P.latte, (x, y) => y > 62 + Math.sin(x * 0.3) * 1.4],
        [P.cream, (x, y) => y > 74 + Math.sin(x * 0.25 + 1) * 1.4],
        [P.rim, (x, y) => x > 48.6 - (y - 32) * 0.08],
      ]);
      for (const [x, y] of [
        [26, 38],
        [39, 42],
      ])
        pad.shape(
          q(x - 4, y - 3, x + 4, y - 4, x + 5, y + 4, x - 3, y + 5),
          P.ice,
          [[P.iceSh, (_, v) => v > y + 2]],
          1,
        );
      // kapak
      pad.shape(q(12, 22, 54, 22, 56, 25, 56, 32, 10, 32, 10, 25), P.tee, [
        [P.teeSh, (_, y) => y > 28],
        [P.rim, (x) => x > 53],
      ]);
      // elin üstü bardağın solunda, dört ince parmak önde
      pad.shape(
        q(9, 46, 15, 45, 17, 56, 15, 69, 8, 68, 6, 57),
        P.skin,
        [[P.skinSh, (x, y) => x < 8.6 || y > 65]],
        1,
      );
      [
        [47, 31.5],
        [52.6, 34.5],
        [58.2, 33.5],
        [63.6, 29],
      ].forEach(([y, L]) => {
        const f = inPoly([
          [9, y - 2.3],
          [L - 7, y - 1.9],
          [L - 1.6, y - 0.9],
          [L, y + 0.5],
          [L - 2, y + 1.7],
          [L - 8, y + 2.2],
          [9, y + 2.5],
        ]);
        pad.shape(
          f,
          P.skin,
          [
            [P.skinSh, (_, v) => v > y + 1],
            [P.nail, (x, v) => x > L - 4.4 && v < y + 1.4],
          ],
          1,
        );
      });
    },
    (b) => inked(b, 1, 2, 2),
  ),
  cup = () => CUP_DRAW.get(),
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
    const body = taller(bare(), 70);
    if (p === 'card') return put(body, mirror(cup()), 158, 82);
    if (p === 'guard') return put(stamp(stamp(body, 88, 84, SIDE_L), 121, 84, SIDE_R), cup(), 48, 90);
    return put(body, cup(), 32, 94);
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
  slim: true,
  warm: [() => PORT[2].step(), () => BEHIND.step(), () => CUP_DRAW.step(), bare],
  small: [() => PORT[1].step()],
  get lead() {
    return this.warm;
  },
  rest: [],
  can: () => true,
  // kontur ve kaymış gölge portrede hazır
  light: relight,
};

// ---------------------------------------------------------------- mürekkep figürü hazır olanlar
/** Yarı boy: 2×2'lik kutuda en sık renk (iki mürekkep varsa mürekkep), ince kontur kaybolmaz */
const halve = (b: Bitmap) =>
  bitmap(b.w >> 1, b.h >> 1, (x, y) => {
    const q = [0, 1, b.w, b.w + 1].map((d) => b.px[y * 2 * b.w + x * 2 + d]),
      n = (c: number) => q.filter((v) => v === c).length;
    return n(INK) > 1 ? INK : q.reduce((a, c) => (n(c) > n(a) ? c : a));
  });
interface InkPal {
  skin: string;
  skinSh: string;
  skinHi: string;
}
/** Mürekkep figürlü persona: [rahat, sakınan, gözü kapalı] çizimleri kendi dosyasından, aynen */
function inkCast(
  draw: readonly (() => unknown)[],
  half: number,
  p: InkPal,
  coat: readonly [string, string, string],
): Cast {
  const F = draw.map((d) => chunked(d, (b) => taller(inked(b, 1, 2, 2), 70))),
    at = (i: number) => F[i].get(),
    head = [2, 0].map((i) => lazy(() => bitmap(240, 184, (x, y) => at(i).px[y * 240 + x]))),
    small = head.map((f) => lazy(() => halve(f())));
  return {
    figure: (q) => at(q === 'guard' ? 1 : 0),
    bust: (k, shut) => (k === 1 ? small : head)[shut ? 0 : 1](),
    face: [104, 78],
    top: 22,
    half,
    skin: lazy(() => tones('#8a4a34', p.skinSh, p.skinSh, p.skin, p.skinHi, p.skinHi)),
    sleeve: lazy(() => tones(coat[0], coat[0], coat[0], coat[1], coat[2], coat[2])),
    warm: F.map((f) => () => f.step()),
    lead: [() => F[0].step()],
    rest: [() => F[1].step(), () => F[2].step()],
    can: (q) => F[q === 'guard' ? 1 : 0].done(),
    small: [() => F[2].step(), small[0], () => F[0].step(), small[1]],
    light: relight,
  };
}
const INKED: Partial<Record<PersonaId, () => Cast>> = {
  mahmut: lazy(() =>
    inkCast(
      [
        MAHMUT_INK_FIGURE.mahmutf_0,
        MAHMUT_INK_FIGURE.mahmutf_1,
        () => mahmutInkPose({ ...MAHMUT_INK_POSES[0], shut: true }),
      ],
      48,
      MAHMUT_PAL,
      [MAHMUT_PAL.shirtSh, MAHMUT_PAL.shirt, MAHMUT_PAL.shirtHi],
    ),
  ),
  ibo: lazy(() =>
    inkCast(
      [IBO_INK_FIGURE.ibof_0, IBO_INK_FIGURE.ibof_1, () => iboInk({ ...IBO_INK_POSES[0], shut: true })],
      44,
      IBO_PAL,
      [IBO_PAL.coatSh, IBO_PAL.coat, IBO_PAL.coatHi],
    ),
  ),
  murat: lazy(() =>
    inkCast(
      [
        MURAT_INK_FIGURE.muratf_0,
        MURAT_INK_FIGURE.muratf_5,
        () => muratInk({ ...MURAT_INK_POSES[0], eyes: 'pour' }),
      ],
      44,
      MURAT_PAL,
      [MURAT_PAL.navySh, MURAT_PAL.navy, MURAT_PAL.navyHi],
    ),
  ),
};

// ---------------------------------------------------------------- öbürleri
/** [rahat, sakınan, kart] kareleri (`DRAWN_LOOKS` sırası) */
const POSE: Record<
  Exclude<PersonaId, 'pinar' | 'mahmut' | 'ibo' | 'murat'>,
  readonly [number, number, number]
> = {
  serkan: [0, 1, 0],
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
  const own = INKED[id];
  if (own) return own();
  const [a, b, c] = POSE[id as keyof typeof POSE];
  return {
    figure: (p) => taller(heroFine(id, p === 'idle' ? a : p === 'guard' ? b : c), 70),
    bust: (k, shut) => heroFine(id, HEAD[id] ?? 0, k, shut),
    face: faceAt(id),
    top: DRAWN_LOOKS[id]!.figure.top * 2,
    half: 47,
    skin: () => skinOf(id),
    sleeve: () => sleeveOf(id),
    warm: [],
    lead: [],
    rest: [],
    can: () => true,
    small: [],
    slim: id === 'hale',
    light: (q, l) => inked(relight(q, l)),
  };
}

/** Sahadaki tam boy figür, iki kat ayrıntılı (128×120; ayak tabanı y 92, gövde ortası x 63). */
export const FOOT: Pt = [63, 92];
export function fieldOf(id: PersonaId, anim: 'idle' | 'walk', i: number): Bitmap {
  const f = DRAWN_LOOKS[id]!.field,
    key = `${PERSONA[id].spr}_${anim}`;
  return fine(f.frames[`${key}_${i % f.anims[key].n}`], { k: 2, ink: 2 });
}
export const fieldCount = (id: PersonaId, anim: 'idle' | 'walk') =>
  DRAWN_LOOKS[id]!.field.anims[`${PERSONA[id].spr}_${anim}`].n;
