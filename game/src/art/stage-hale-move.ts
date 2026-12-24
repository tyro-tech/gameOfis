import { bit, DEEP, HOT, hsh, INK, LIT, MAIN, Pad, star, type Bit } from './brush-fx';
import { BRUSH } from './brush-table';
import type { Pt } from './cel';
import type { InkFrame, InkPad } from './pinar-ink';
import { halePose, type HalePose } from './stage-hale';
import { dress, lay, move, orbit, trail, type Fx } from './stage-move-kit';

/**
 * Hale'nin imza hareketi (karakter seçimi): göz devirir, elini cebinden çıkarıp iki parmakla kulaklığına dokunur; ses
 * dalgasından dikenli mor halka başının çevresinde açılır, büyüdükçe düzleşir (gürültü susar), omuz silkip elini cebine
 * koyar. Kupa bütün karelerde aynı piksellerde. Malzeme silahınınki (`brush-table.ts sessiz`).
 */
const { ramp } = BRUSH.sessiz!,
  TAU = Math.PI * 2,
  /** halkanın ortası: kulaklığın hizası, tuval pikseli */
  AT: Pt = [150, 92],
  /** dokunulan hazne */
  CUP: Pt = [193, 82];

interface Ring {
  rx: number;
  ry: number;
  /** dolu şeridin eni ve dikenin boyu (px); önde (altta) kalın, arkada ince */
  w: number;
  amp: number;
  /** kopma payı (0–1) ve ısı */
  wear: number;
  heat: number;
  seed: number;
}
/** Yatık çember: dolu şerit + içe ve dışa sivrilen ses dikenleri, kendi konturuyla. Dikenler öbek öbek: laf, sus, laf. */
function ring(p: Pad, o: Ring) {
  const { r, n } = p,
    N = 46,
    v = new Uint8Array(n * n),
    spike = Array.from({ length: N }, (_, i) => {
      const u = (i / N) * 7,
        hill = Math.sin((u % 1) * Math.PI) ** 1.2;
      return 0.16 + hill * (0.4 + 0.6 * hsh(o.seed, i));
    });
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const q = Math.hypot(x / o.rx, y / o.ry);
      if (q < 0.4 || q > 1.5) continue;
      const a = Math.atan2(y / o.ry, x / o.rx),
        // çemberin o yandaki gerçek yarıçapı: px'e çevirir
        d = (q - 1) * Math.hypot(o.rx * Math.cos(a), o.ry * Math.sin(a)),
        u = (((a / TAU) % 1) + 1) % 1,
        i = Math.floor(u * N),
        f = u * N - i,
        near = 0.72 + 0.42 * Math.sin(a),
        half = (o.w / 2) * near,
        tip = o.amp * near * spike[i] * Math.max(0, 1 - Math.abs(2 * f - 1)) ** 1.15,
        e = d > 0 ? half + tip : half + tip * 0.7;
      if (Math.abs(d) > e) continue;
      if (o.wear && hsh(o.seed + 5, Math.floor(u * 30)) < o.wear * (1.15 - 0.4 * Math.sin(a))) continue;
      const k = Math.abs(d) / Math.max(1, e) - o.heat;
      v[(y + r) * n + x + r] =
        Math.abs(d) < half * 0.55 + o.heat * 2 ? HOT : k < 0.5 ? LIT : k < 0.86 ? MAIN : DEEP;
    }
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const i = (y + r) * n + x + r;
      if (v[i]) p.set(x, y, v[i]);
      else if ((x > -r && v[i - 1]) || (x < r && v[i + 1]) || (y > -r && v[i - n]) || (y < r && v[i + n]))
        p.set(x, y, INK);
    }
}
const RINGS: Record<number, Ring> = {
  2: { rx: 76, ry: 74, w: 7, amp: 27, wear: 0, heat: 0.35, seed: 3 },
  3: { rx: 92, ry: 82, w: 6, amp: 23, wear: 0, heat: 0.05, seed: 3 },
  4: { rx: 98, ry: 86, w: 4.6, amp: 7, wear: 0.24, heat: 0, seed: 3 },
  5: { rx: 100, ry: 88, w: 2.4, amp: 0, wear: 0.66, heat: 0, seed: 3 },
};
/** halkanın ardından dönen kuru fırça: [en, aşınma] */
const SWEEP: Record<number, Pt> = { 3: [15, 0.1], 4: [12, 0.55] };
const kept: Record<number, Fx[]> = {};
/** ilki halka; ötekiler yalnız boş yerde ya da önde kullanılır */
function waves(i: number): Fx[] {
  if (!RINGS[i]) return [];
  return (kept[i] ??= (() => {
    const p = new Pad(118),
      R = RINGS[i];
    ring(p, R);
    const out: Fx[] = [{ p, at: AT, ramp }];
    if (SWEEP[i]) {
      const q = new Pad(118),
        [w, wear] = SWEEP[i];
      trail(
        q,
        orbit([0, 0], R.rx * 0.82, R.ry * 0.86, -0.5, -4.4, { n: 60 }),
        w,
        { seed: 6, tail: 0.6, dry: 0.6, wear, heat: -0.25, core: 0.25 },
        true,
      );
      out.push({ p: q, at: AT, ramp });
    }
    return out;
  })());
}
/** dokunuş parlaması: haznenin üstünde, parmakların arkasında */
const FLASH: Record<number, [number, number, number]> = { 2: [50, 0, 0.7], 3: [36, 0.5, 0.35] };
const flash = (i: number): Fx => {
  const [len, gap, hot] = FLASH[i],
    p = new Pad(len + 2);
  star(p, len, 14, 0.4, 5, gap, hot);
  return { p, at: CUP, ramp };
};
/** halkadan kopan ses çubukları */
const bars = (t: number): Fx => {
  const p = new Pad(125);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.3,
      b: Bit = {
        x: Math.cos(a) * 84,
        y: Math.sin(a) * 74,
        vx: Math.cos(a) * 120,
        vy: Math.sin(a) * 90 - 20,
        life: 0.5,
        k: hsh(31, i),
      };
    if (b.x > -80 && b.x < 90 && b.y > -70) bit(p, 'sound', b, t, 240);
  }
  return { p, at: AT, ramp };
};
/** halkanın yalnız ön (alt) yarısı gövdenin önünden geçer; üst yarısı kulaklığın arkasında kalır */
const over = (i: number) => (pad: InkPad) => {
  const { p, ...q } = waves(i)[0],
    low = new Pad(p.r);
  low.d.set(p.d.subarray((p.r + 12) * p.n), (p.r + 12) * p.n);
  lay(pad, { p: low, ...q });
  if (FLASH[i]) lay(pad, flash(i));
};

export const POSES: HalePose[] = [
  // 0 göz devirir, el cepten çıkar
  { dip: 1, roll: true, sway: -2, touch: { o: [68, 190], a: -0.12, elbow: [83, 240] } },
  // 1 parmaklar kulaklığa gelir
  {
    dip: 2,
    eyes: 'half',
    look: 4,
    sway: -5,
    touch: { o: [78, 116], a: -0.5, elbow: [92, 206] },
  },
  // 2 VURUŞ: dokunur
  {
    lit: true,
    eyes: 'shut',
    blow: 8,
    flare: 3,
    nod: [-1, 0],
    touch: { o: [71, 104], a: -0.72, elbow: [94, 192] },
    under: over(2),
  },
  // 3 halka açılır, saç ve hırka savrulur
  {
    lit: true,
    eyes: 'shut',
    mouth: 'smile',
    blow: 16,
    flare: 9,
    nod: [-1, -1],
    dip: -1,
    touch: { o: [71, 104], a: -0.72, elbow: [95, 190] },
    under: over(3),
  },
  // 4 dalga düzleşir
  {
    lit: true,
    eyes: 'shut',
    mouth: 'smile',
    blow: 9,
    flare: 5,
    touch: { o: [75, 108], a: -0.6, elbow: [94, 198] },
    under: over(4),
  },
  // 5 omuz silker, el iner
  {
    lit: true,
    shrug: 6,
    nod: [0, 2],
    look: 3,
    mouth: 'twist',
    blow: 2,
    touch: { o: [69, 196], a: -0.1, elbow: [83, 240] },
    under: over(5),
  },
  // 6 oturur: el cepte
  { dip: 1, sway: 2 },
];
const BARS: Record<number, number> = { 3: 0.06, 4: 0.17, 5: 0.31 };
export const haleMove = (i: number): InkFrame =>
  dress(halePose(POSES[i]), [
    ...waves(i).slice(1),
    ...waves(i).slice(0, 1),
    ...(FLASH[i] ? [flash(i)] : []),
    ...(BARS[i] ? [bars(BARS[i])] : []),
  ]);
export const HALE_MOVE = move(
  ['wind', 120, () => haleMove(0)],
  ['wind', 170, () => haleMove(1)],
  ['hit', 50, () => haleMove(2)],
  ['swing', 90, () => haleMove(3)],
  ['swing', 130, () => haleMove(4)],
  ['settle', 160, () => haleMove(5)],
  ['settle', 200, () => haleMove(6)],
);
