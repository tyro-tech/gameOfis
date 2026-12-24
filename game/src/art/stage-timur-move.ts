import { bit, bitAt, Pad, star, type Bit, type Bristle, type Ramp } from './brush-fx';
import { BRUSH } from './brush-table';
import type { Pt } from './cel';
import { limb, poly } from './ibo-ink-figure';
import { lee, type InkFrame, type InkPad } from './pinar-ink';
import { dress, lay, move, orbit, trail, type Fx } from './stage-move-kit';
import { timurPose, type TimurPose } from './stage-timur';
import { TIMUR_PAL as P } from './timur-ink-figure';

/**
 * Timur'un imza hareketi (karakter seçimi): gözü kapalı nefes alır, arkadaki el öne gelir, tek avuç; mürekkep hilali
 * avucun çevresinde döner, sakalı ve kravatı savrulur, el yeniden arkaya. Çay hiç kıpırdamaz: tabak bütün karelerde aynı
 * piksellerde (`steady`), yalnız buharı yatar. Malzeme silahınınki (`brush-table.ts avuc`).
 */
const { ramp } = BRUSH.avuc!,
  /** vuran avucun ortası (tuval pikseli): hilalin merkezi */
  AT: Pt = [136, 196],
  /** mürekkep hilali: avucun solundan döner, ağzı fincana açık */
  moon = (R: number, w: number, from: number, to: number, b: Bristle): Fx => {
    const p = new Pad(112);
    trail(p, orbit([0, 0], R, R * 0.92, from, to, { rot: -0.2, n: 60 }), w, b, true);
    return { p, at: AT, ramp };
  },
  flash = (len: number, gap: number, hot: number): Fx => {
    const p = new Pad(len + 2);
    star(p, len, 15, -0.3, 7, gap, hot);
    return { p, at: AT, ramp };
  },
  /** hilalden kopan damla ve teller, `t` sn sonra */
  spray = (t: number, n: number, seed: number): Fx => {
    const p = new Pad(118);
    for (let i = 0; i < n; i++) {
      const h = (k: number) => {
          const v = Math.sin(seed * 91.7 + i * 47.3 + k * 13.1) * 43758.5;
          return v - Math.floor(v);
        },
        a = Math.PI * (0.55 + 0.95 * ((i + h(1)) / n)),
        v = 120 + 150 * h(2),
        b: Bit = {
          x: Math.cos(a) * 78,
          y: Math.sin(a) * 74,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 0.5,
          k: h(3),
        };
      // ekranın sol kıyısı seçim panelinin altında: oraya uçan damla çizilmez (doku da dar kalır)
      if (AT[0] + bitAt(b, t, 260)[0] > 52) bit(p, 'ink', b, t, 260);
    }
    return { p, at: AT, ramp };
  };

const PI = Math.PI,
  INKED: Bristle = { seed: 4, tail: 0.5, dry: 0.45, wear: 0, heat: 0, core: 0.3 },
  /** aynı rampanın koyu ucu: açık ceketin üstünde de mürekkep okunur */
  WET: Ramp = [ramp[0], ramp[2], ramp[3], '#3a2b2a', ramp[4]],
  /** vuruş anı: avucun ardında patlayan leke, dışarı kısa ve kalın fırça darbeleri (fincan yönü kısa) */
  burst = (): Fx => {
    const p = new Pad(112);
    for (let i = 0; i < 13; i++) {
      const a = 0.2 + i * ((2 * PI) / 13),
        toCup = Math.cos(a) > 0.72,
        L = toCup ? 58 : 66 + ((i * 7) % 5) * 6,
        at = (q: number): Pt => [Math.cos(a) * q, Math.sin(a) * q * 0.95];
      trail(p, [at(L), at(14)], i % 2 ? 24 : 32, {
        ...INKED,
        seed: 20 + i,
        tail: 0.3,
        dry: 0.35,
        heat: -0.1,
      });
    }
    return { p, at: AT, ramp: WET };
  };
/** her efekt iki kere kullanılır: gövdenin önünde (`lay`) ve boş yerde (`dress`) */
const INKS: Record<number, () => Fx[]> = {
  // kalçada toplanan hava: avuca sarılan ince tel
  1: () => {
    const p = new Pad(60);
    trail(
      p,
      orbit([0, 0], 42, 30, -2.6, 1.9, { rot: 0.4 }),
      9,
      { ...INKED, tail: 0.8, dry: 0.7, wear: 0.15 },
      true,
    );
    return [{ p, at: [98, 250], ramp: WET }];
  },
  2: () => [burst(), flash(78, 0, 0.8)],
  3: () => [moon(73, 32, -0.75, -PI * 1.5, INKED)],
  4: () => [moon(77, 26, -1.1, -PI * 1.62, { ...INKED, dry: 0.75, wear: 0.5, heat: -0.15 })],
};
const kept: Record<number, Fx[]> = {},
  inks = (i: number) => (kept[i] ??= INKS[i]?.() ?? []),
  over = (i: number) => (pad: InkPad) => inks(i).forEach((q) => lay(pad, q));
/** rüzgârda kravat: düğümden sağ omza, ucu sivri; `up` ucun yüksekliği */
const tie = (up: number) => (pad: InkPad) => {
  const m = poly(
    [0, 1070],
    [110, 1076 - up * 0.3],
    [220, 1040 - up * 0.6],
    [330, 1052 - up],
    [430, 1010 - up * 1.2],
    [520, 1044 - up * 1.4],
    [462, 1106 - up * 1.2],
    [346, 1160 - up],
    [224, 1130 - up * 0.6],
    [108, 1150 - up * 0.2],
    [0, 1120],
  );
  pad.shape(m, P.tie, [
    [P.tieSh, lee(m, 6, 30)],
    [P.tieHi, limb(9, [60, 1094 - up * 0.2], [150, 1082 - up * 0.5], [240, 1066 - up * 0.7])],
  ]);
};

export const POSES: TimurPose[] = [
  // 0 nefes alır; el arkadan çıkar
  {
    dip: -1,
    steady: true,
    face: { eyes: 'shut' },
    palm: { f: { o: [-560, 2330], a: 2.9, m: -1, k: 0.95 }, elbow: [-650, 1880], cuff: 82 },
  },
  // 1 el kalçada toplanır, gövde çöker
  {
    dip: 4,
    lean: -14,
    steady: true,
    face: { eyes: 'shut', brow: [1, 1] },
    beard: [-16, 0],
    palm: { f: { o: [-400, 1960], a: 0.5, m: -1, k: 1 }, elbow: [-630, 2070], cuff: 84 },
    under: over(1),
  },
  // 2 VURUŞ: avuç bize gelir
  {
    dip: -1,
    lean: 22,
    steady: true,
    face: { eyes: 'open', brow: [1, 1] },
    beard: [150, -50],
    rim: 1.6,
    puff: -1,
    palm: { f: { o: [-76, 1480], a: -0.04, m: -1, k: 1.75 }, elbow: [-450, 1930], cuff: 122 },
    under: over(2),
    tie: tie(10),
  },
  // 3 hilal döner, sakal tepede
  {
    lean: 26,
    steady: true,
    face: { eyes: 'open' },
    beard: [190, -90],
    rim: 1.3,
    puff: -1,
    palm: { f: { o: [-76, 1470], a: -0.02, m: -1, k: 1.82 }, elbow: [-456, 1930], cuff: 126 },
    under: over(3),
    tie: tie(70),
  },
  // 4 avuç geri çekilir, mürekkep tele döner
  {
    dip: 1,
    lean: 10,
    steady: true,
    face: { eyes: 'down' },
    beard: [70, -20],
    palm: { f: { o: [-200, 1600], a: -0.2, m: -1, k: 1.35 }, elbow: [-560, 2000], cuff: 104 },
    under: over(4),
  },
  // 5 kol iner, arkaya döner
  {
    dip: 2,
    steady: true,
    face: { eyes: 'shut' },
    beard: [-40, 0],
    palm: { f: { o: [-590, 2290], a: 2.8, m: -1, k: 0.95 }, elbow: [-650, 1880], cuff: 82 },
  },
  // 6 oturur: el arkada, dudak ucu kıpırdar
  { dip: 1, steady: true, face: { eyes: 'shut', mouth: 'smile' }, beard: [14, 0], puff: -1 },
];
/** kopan damla ve teller: yalnız boş yerde uçar */
const DROPS: Record<number, number> = { 3: 0.05, 4: 0.16, 5: 0.3 };
export const timurMove = (i: number): InkFrame =>
  dress(timurPose(POSES[i]), [...inks(i), ...(DROPS[i] ? [spray(DROPS[i], 14, 3)] : [])]);
export const TIMUR_MOVE = move(
  ['wind', 120, () => timurMove(0)],
  ['wind', 180, () => timurMove(1)],
  ['hit', 50, () => timurMove(2)],
  ['swing', 90, () => timurMove(3)],
  ['swing', 130, () => timurMove(4)],
  ['settle', 150, () => timurMove(5)],
  ['settle', 200, () => timurMove(6)],
);
