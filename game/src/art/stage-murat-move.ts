import { steam } from './brush-desk';
import { hsh, INK, LIT, MAIN, Pad, star, type Ramp } from './brush-fx';
import { BRUSH } from './brush-table';
import type { Pt } from './cel';
import type { InkFrame, InkPad } from './pinar-ink';
import { dress, lay, move, orbit, pour, trail, type Fx } from './stage-move-kit';
import { muratPose, type MuratPose } from './stage-murat';

/**
 * Murat Bey'in imza hareketi (karakter seçimi): tepsiyi avucunda toplar, tek parmağının ucuna atıp döndürür; buhar
 * çevresinde halka çizer. İki bardak tepside yerinden oynamaz, öbür eli hep belinde. Malzeme silahınınki
 * (`brush-table.ts tepsitur`): çay turuncusu + buhar.
 */
const { ramp, accent = [] } = BRUSH.tepsitur!,
  /** buhar: beyazdan çelik mavisine; koyu ucu beyaz önlüğün üstünde de okunur */
  MIST: Ramp = ['#ffffff', '#d6e8f2', '#8fa9bd', '#55708f', '#26344f'],
  /** halkanın ortası ve eğimi: sağı tepside, solu omzun altında */
  AT: Pt = [150, 150],
  ROT = -0.27;

/** kıvrımın çevresine 1 px kontur: beyaz önlüğün üstünde de okunur */
function outline(p: Pad) {
  const { d, n, r } = p,
    on = d.slice();
  for (let i = n; i < d.length - n; i++)
    if (!on[i] && [1, -1, n, -n].some((k) => on[i + k])) p.set((i % n) - r, Math.floor(i / n) - r, INK);
  return p;
}

interface Ring {
  rx: number;
  ry: number;
  /** yolun başı ve sonu (rad: 0 sağ, π/2 ön, π sol, 3π/2 arka) */
  from: number;
  to: number;
  /** önde en geniş yeri (px) */
  w: number;
  puffs: number;
  tear: number;
  heat: number;
}
/** Halka: dolgun buhar şeridi (önde kalın, arkada ince), ardında kuru fırça, üstünden yükselen kancalar; içinde çay teli. */
function ring({ rx, ry, from, to, w, puffs, tear, heat }: Ring): Fx[] {
  const p = new Pad(118),
    tea = new Pad(118),
    path = orbit([0, 0], rx, ry, from, to, { rot: ROT, n: 90 }),
    near = (t: number) => 0.55 + 0.45 * Math.sin(from + (to - from) * t);
  trail(
    p,
    path.map(([x, y], i): Pt => [x, y - w * 0.34 * near(i / 90)]),
    w * 1.25,
    { seed: 12, tail: 0.6, dry: 0.75, wear: 0.12 + tear * 0.7, heat: -0.12, core: 0.6 },
    true,
  );
  // kancalar şeridin arkasından yükselir
  const hooks = new Pad(118);
  for (let k = 0; k < puffs; k++) {
    const t = 0.14 + (0.78 * k) / puffs,
      [x, y] = path[Math.round(t * 90)],
      g = near(t);
    steam(
      hooks,
      x,
      y,
      (20 + 14 * hsh(14, k)) * (0.5 + 0.6 * g),
      2.4 + 2.6 * g,
      k % 2 ? 1 : -1,
      tear * 0.5,
      k * 1.7,
      heat > 0.2,
    );
  }
  outline(hooks).d.forEach((c, i) => c && p.set((i % p.n) - p.r, Math.floor(i / p.n) - p.r, c));
  pour(p, path, {
    seed: 5,
    w,
    form: (t) => near(t) * Math.min(1, 0.15 + t * 2.2) * Math.min(1, 0.35 + (1 - t) * 7),
    side: -1,
    heat,
    tear,
  });
  path.forEach(([x, y], i) => {
    const t = i / (path.length - 1),
      k = 2 + 3 * Math.sin(i * 0.35);
    if (i < 6 || hsh(8, i >> 2) < tear * 1.3) return;
    const [u, v] = path[i - 1],
      l = 2 + 3 * Math.sin((i - 1) * 0.35);
    tea.line(u, v + l * near(t), x, y + k * near(t), near(t) > 0.5 ? LIT : MAIN);
    if (near(t) > 0.5) tea.line(u, v + l * near(t) + 1, x, y + k * near(t) + 1, MAIN);
  });
  return [
    { p, at: AT, ramp: MIST, accent },
    { p: tea, at: AT, ramp },
  ];
}
const RINGS: Record<number, Ring> = {
  2: { rx: 90, ry: 34, from: -0.35, to: 3.3, w: 20, puffs: 6, tear: 0, heat: 0.24 },
  3: { rx: 97, ry: 39, from: 0.1, to: 5.9, w: 20, puffs: 10, tear: 0, heat: 0.05 },
  4: { rx: 99, ry: 42, from: 1.1, to: 6.6, w: 15, puffs: 8, tear: 0.55, heat: 0 },
  5: { rx: 100, ry: 44, from: 2.2, to: 6.4, w: 9, puffs: 4, tear: 1, heat: 0 },
};
const kept: Record<number, Fx[]> = {},
  mist = (i: number) => (kept[i] ??= ring(RINGS[i]));
/** halkanın yalnız ön yarısı gövdenin önünden geçer */
const front = ({ p, ...q }: Fx): Fx => {
  const half = new Pad(p.r);
  for (let y = -p.r; y <= p.r; y++)
    for (let x = -p.r; x <= p.r; x++)
      if (y * Math.cos(ROT) - x * Math.sin(ROT) >= 0) half.d[(y + p.r) * p.n + x + p.r] = p.get(x, y);
  return { p: half, ...q };
};
/** halkadan kopup yükselen kıvrımlar: [x, y, boy, yön], tuval pikseli */
const CURLS: [number, number, number, 1 | -1][] = [
  [62, 158, 34, 1],
  [84, 128, 26, -1],
  [238, 96, 30, 1],
];
const wisps = (rise: number, w: number, cut: number): Fx => {
  const p = new Pad(118);
  CURLS.forEach(([x, y, h, s], i) =>
    steam(p, x - AT[0], y - AT[1] - rise, h, w, s, cut, i * 1.3 + rise * 0.05, cut === 0),
  );
  return { p: outline(p), at: AT, ramp: MIST, accent };
};
/** dönen tepsinin kenar izi: önde iki yay */
const whirl = (o: Pt, wear: number): Fx => {
  const p = new Pad(60);
  for (const [r, w, a] of [
    [43, 5, 0.25],
    [50, 3, 0.7],
  ])
    trail(
      p,
      orbit([0, 0], r, r * 0.3, a, a + 2.5, { n: 30 }),
      w,
      { seed: 5, tail: 0.5, dry: 0.4, wear, heat: 0.3, core: 0.3 },
      true,
    );
  return { p, at: [146 + o[0], o[1] + 5], ramp: MIST };
};
const glint = (at: Pt, len: number, gap: number, hot: number): Fx => {
  const p = new Pad(len + 2);
  star(p, len, 12, -2.4, 6, gap, hot, 0.45);
  return { p, at, ramp };
};
const over = (i: number) => (pad: InkPad) => mist(i).forEach((q) => lay(pad, front(q)));

export const POSES: MuratPose[] = [
  // 0 tepsiye bakar, tartar
  { dip: 1, look: 3, brow: [0, -2], tray: { o: [67, 185], elbow: [79, 254], a: 0.1, tilt: 0.03 } },
  // 1 dizden toplar: tepsi içeri ve aşağı
  {
    dip: 4,
    look: 3,
    brow: [1, -2],
    hair: -1,
    curl: -1,
    tray: { o: [61, 190], elbow: [80, 254], a: 0.42, tilt: -0.06, spin: 0.7 },
  },
  // 2 VURUŞ: tek parmağa atar
  {
    dip: -1,
    look: 3,
    brow: [-2, -3],
    hair: -3,
    flare: 4,
    tray: { o: [68, 112], elbow: [83, 208], finger: true, tilt: -0.09, spin: 1.4 },
    under: over(2),
  },
  // 3 döner, buhar halkayı kapatır
  {
    dip: -1,
    joy: true,
    brow: [-2, -2],
    hair: -4,
    flare: 8,
    curl: -1,
    tray: { o: [68, 108], elbow: [83, 206], finger: true, tilt: 0.06, spin: 2.5 },
    under: over(3),
  },
  // 4 halka tel tel açılır
  {
    joy: true,
    brow: [-1, -1],
    hair: -2,
    flare: 4,
    tray: { o: [68, 113], elbow: [82, 211], finger: true, tilt: -0.03, spin: 3.6 },
    under: over(4),
  },
  // 5 avuca iner
  {
    dip: 2,
    brow: [0, -2],
    hair: 1,
    curl: -1,
    tray: { o: [68, 184], elbow: [79, 253], tilt: 0.02, spin: 0.9 },
    under: over(5),
  },
  // 6 oturur
  { dip: 1 },
];
const REAR: Record<number, () => Fx[]> = {
  2: () => [...mist(2), glint([212, 112], 70, 0, 0.7)],
  3: () => [...mist(3), wisps(0, 4, 0)],
  4: () => [...mist(4), wisps(8, 3.4, 0.12)],
  5: () => [...mist(5), wisps(17, 2.4, 0.45)],
};
const TOP: Record<number, () => Fx[]> = {
  2: () => [whirl([68, 112], 0), glint([181, 114], 26, 0, 0.8)],
  3: () => [whirl([68, 108], 0.15)],
  4: () => [whirl([68, 113], 0.55)],
};
export const muratMove = (i: number): InkFrame =>
  dress(muratPose(POSES[i]), REAR[i]?.() ?? [], TOP[i]?.() ?? []);
export const MURAT_MOVE = move(
  ['wind', 120, () => muratMove(0)],
  ['wind', 170, () => muratMove(1)],
  ['hit', 50, () => muratMove(2)],
  ['swing', 90, () => muratMove(3)],
  ['swing', 130, () => muratMove(4)],
  ['settle', 160, () => muratMove(5)],
  ['settle', 200, () => muratMove(6)],
);
