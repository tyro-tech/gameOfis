import { HOT, hsh, LIT, Pad, star } from './brush-fx';
import { BRUSH } from './brush-table';
import { photocopy } from './mehmet-ink-figure';
import type { InkFrame } from './pinar-ink';
import { MEHMET_SOLE, mehmetStand, type MehmetPose } from './stage-mehmet';
import { dress, move, trail, type Fx } from './stage-move-kit';

/**
 * Mehmet'in imza hareketi (karakter seçimi): kavuşmuş elini kaldırır, iki parmakla gözlüğünü düzeltir, camda tek
 * parlama; aynı anda iki yanından gölge kopyası ayrılır, tabanı aynı yerde yelpaze gibi açılır ve sessizce geri girer.
 * O kıpırdamaz, yalnız kravatı ve eteği oynar. Malzeme silahınınki (`brush-table.ts kopya`). Poz = `MehmetPose`.
 */
const { ramp } = BRUSH.kopya!,
  UP = -Math.PI / 2,
  /** kopyanın rampası: vuruşta çelik gibi yanar, sonra geceye iner */
  FLARE = ['#4a5a80', '#6b7da6', '#93a5c6', '#b9c7dd', '#dbe5f2', '#ffffff'],
  NIGHT = ['#141830', '#1b2140', '#262f54', '#36436c', '#4f5f8c', '#7d8fb6'];

interface Shade {
  /** açılma 0…1 */
  k: number;
  tone: string[];
  /** kopukluk 0…1: yatay şeritler erir */
  tear?: number;
}
let calm: InkFrame | null = null;
/** iki kopya figürün arkasında: taban yerinde, baş en uzakta; kopya hep bekleyiş duruşundadır */
function shades(f: InkFrame, { k, tone, tear = 0 }: Shade): InkFrame {
  const { w, h } = f,
    src = photocopy((calm ??= mehmetStand()), tone, ramp[4]).pixels(),
    o = new Uint8ClampedArray(w * h * 4),
    me = f.pixels();
  for (const s of [-1, 1])
    for (let y = 0; y < h; y++) {
      const far = Math.max(0, 1 - y / MEHMET_SOLE),
        off = Math.round(s * k * 49 * far ** 1.5),
        band = hsh(71 + s, Math.floor(y / 4)),
        // eriyen şerit geri kalır: iz bırakarak içeri girer
        lag = tear ? Math.round(s * tear * 18 * band * band * Math.min(1, far * 2.2)) : 0;
      if (tear && band < tear * 0.4 && far > 0.06) continue;
      for (let x = 0; x < w; x++) {
        const q = x - off - lag;
        if (q < 0 || q >= w || !src[(y * w + q) * 4 + 3]) continue;
        // gölge bıçağının iki kesiği
        if (!tear && k > 0.9 && Math.abs(((x * s * 0.6 + y + 400) % 210) - 60) < 1.4) continue;
        o.set(src.subarray((y * w + q) * 4, (y * w + q) * 4 + 4), (y * w + x) * 4);
      }
    }
  for (let i = 0; i < me.length; i += 4) if (me[i + 3]) o.set(me.subarray(i, i + 4), i);
  return { w, h, pixels: () => o };
}
/** camdaki tek parlama: kısa yıldız + yatay ince ışık */
const glare = (len: number, streak: number, gap: number): Fx => {
    const p = new Pad(Math.max(len, streak) + 2);
    if (len) star(p, len, 8, 0, 12, gap, 0.8);
    p.fill(
      (x, y) => {
        const q = Math.abs(y) / (2.6 * (1 - Math.abs(x) / streak) + 0.2);
        return Math.abs(x) > streak || q > 1 ? 0 : q < 0.5 ? HOT : LIT;
      },
      -streak,
      -3,
      streak,
      3,
    );
    return { p, at: [127, 58], ramp };
  },
  /** ayrılan gölgenin dış kenarında ince kavis */
  edge = (from: number, wear: number): Fx => {
    const p = new Pad(290);
    for (const s of [-1, 1])
      trail(
        p,
        Array.from({ length: 30 }, (_, i) => {
          const t = from + ((1 - from) * i) / 29;
          return [s * (72 + 31 * t ** 0.8), 250 - 440 * t];
        }),
        7,
        { seed: 30 + s, tail: 0.6, dry: 0.4, wear, heat: 0.1, core: 0.4 },
        true,
      );
    return { p, at: [146, 292], ramp };
  };

/** Pozlar (sıra: iki hazırlık, vuruş, iki savrulma, iki oturma) */
export const POSES: MehmetPose[] = [
  // 0 el çözülür, göğse kalkar
  { dip: 1, arm: { f: { o: [47, 226], a: 3.4, s: -1 }, e: [84, 246] } },
  // 1 iki parmak çerçevede, baş hafif önde
  { dip: 2, nod: [0, 2], arm: { f: { o: [58, 125], a: UP - 0.56 }, e: [93, 212], two: true } },
  // 2 VURUŞ: gözlük oturur, cam yanar, gölgeler fırlar
  { nod: [0, -1], tie: 0.8, flare: 5, arm: { f: { o: [58, 122], a: UP - 0.56 }, e: [94, 209], two: true } },
  // 3 gölgeler tam açık, tek kaş kalkar
  {
    nod: [0, -1],
    tie: 1,
    flare: 7,
    brow: 4,
    arm: { f: { o: [59, 122], a: UP - 0.56 }, e: [94, 209], two: true },
  },
  // 4 el iner, gölgeler dönüş yolunda
  {
    dip: 1,
    tie: 0.35,
    flare: 3,
    brow: 5,
    arm: { f: { o: [66, 164], a: UP - 0.42 }, e: [93, 232], two: true },
  },
  // 5 el kemere döner, son gölge şeridi içeri girer
  { dip: 2, brow: 3, arm: { f: { o: [36, 262], a: 2.9, s: -1 }, e: [80, 251] } },
  // 6 neredeyse poz
  { dip: 1 },
];
const SHADES: Record<number, Shade> = {
  2: { k: 0.7, tone: FLARE },
  3: { k: 1, tone: NIGHT },
  4: { k: 0.55, tone: NIGHT, tear: 0.6 },
  5: { k: 0.1, tone: NIGHT, tear: 0.9 },
};
/** [arka, ön] */
const FX: Record<number, () => [Fx[], Fx[]?]> = {
  2: () => [[edge(0.2, 0)], [glare(40, 88, 0)]],
  3: () => [[edge(0.45, 0.45)], [glare(15, 30, 0)]],
};
export const mehmetMove = (i: number): InkFrame => {
  let f = mehmetStand(POSES[i]);
  if (SHADES[i]) f = shades(f, SHADES[i]);
  return FX[i] ? dress(f, ...FX[i]()) : f;
};
export const MEHMET_MOVE = move(
  ['wind', 120, () => mehmetMove(0)],
  ['wind', 180, () => mehmetMove(1)],
  ['hit', 50, () => mehmetMove(2)],
  ['swing', 90, () => mehmetMove(3)],
  ['swing', 120, () => mehmetMove(4)],
  ['settle', 150, () => mehmetMove(5)],
  ['settle', 200, () => mehmetMove(6)],
);
