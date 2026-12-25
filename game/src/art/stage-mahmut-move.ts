import { DEEP, HOT, hsh, INK, LIT, MAIN, Pad, type Bristle } from './brush-fx';
import { ACC1, ACC2, ACC3 } from './brush-forms';
import { BRUSH } from './brush-table';
import type { Pt } from './cel';
import type { InkFrame } from './pinar-ink';
import { CANVAS } from './stage-kit';
import { mahmutStance, type Fig, type MahmutStance } from './stage-mahmut';
import { dress, lay, move, orbit, trail, type Fx } from './stage-move-kit';

/**
 * Mahmut'un imza hareketi (karakter seçimi): dudağını büzer, gazeteyi kalçaya çeker, tek silkeleyişte açar; arasından
 * faks şeridi boşalıp göbeğinin çevresine dolanır, tarama ışığı üstünden geçer, şerit yapraklara ayrılır. Tespih bu
 * sırada parmağında bir tur döner. Gazete de tespih de elden çıkmaz; sonda gözü kapalı, haklı çıkmış gibi durur.
 * Malzeme silahınınki (`brush-table.ts faks`). Koordinat: u = eksene göre px, y = tuval satırı.
 */
const { ramp, accent } = BRUSH.faks!,
  AX = CANVAS.at[0],
  PI = Math.PI,
  TAU = PI * 2,
  /** efektlerin ortası: göbek */
  O: Pt = [12, 214],
  R = 150,
  fx = (draw: (p: Pad) => void): Fx => {
    const p = new Pad(R);
    draw(p);
    return { p, at: [AX + O[0], O[1]], ramp, accent };
  };

interface Coil {
  /** başladığı ve bittiği açı (rad, 0 sağ · π/2 ön · π sol · 3π/2 arka) */
  a: [number, number];
  /** üst kenarın satırı: başta ve sonda (şerit dolanırken iner) */
  y: [number, number];
  rx?: number;
  ry?: number;
  /** şeridin eni */
  h?: number;
  seed: number;
  /** tarama ışığının açısı */
  scan: number;
  /** ucunda rulo */
  roll?: boolean;
}
/**
 * Bedene dolanan faks şeridi: dik duran kâğıt bant, eğik elips boyunca. `front` önden geçen yarı (baskılı yüz), değilse
 * arkadaki yarı (boş, gölgeli yüz). Baskı yazı değil: başlık çubuğu ve kısa satır çizgileri.
 */
function coil(p: Pad, q: Coil, front: boolean) {
  const {
      a: [a0, a1],
      y: [y0, y1],
      rx = 95,
      ry = 32,
      h = 33,
      seed,
      scan,
      roll,
    } = q,
    at = (a: number): [x: number, top: number, H: number] => {
      const t = (a - a0) / (a1 - a0),
        end = (a - a0) * 74;
      return [
        O[0] + (rx + 3 * Math.sin(a * 3 + seed)) * Math.cos(a),
        y0 + (y1 - y0) * t + ry * Math.sin(a) + 6 * Math.sin(a * 2.3 + seed),
        h * Math.min(1, 0.7 + end / 90) + 2.5 * Math.sin(a * 3.7 + seed),
      ];
    };
  for (let a = a0; a <= a1; a += 0.35 / rx) {
    if (Math.sin(a) >= 0 !== front) continue;
    const [x, top, H] = at(a),
      along = (a - a0) * 74,
      left = (a1 - a) * 74,
      // sayfa: 46 px'te bir başlık, sonra satırlar
      leaf = Math.floor(along / 46),
      u = along - leaf * 46,
      lit = -Math.cos(a - 0.5),
      dS = a - scan;
    for (let v = 0; v <= H; v += 0.5) {
      const row = Math.floor((v - 5) / 4),
        inRow = v > 5 && v < H - 5 && (v - 5) % 4 < 1.6;
      let c: number;
      if (v < 1 || v > H - 1 || along < 1 || left < 1) c = INK;
      else if (Math.abs(dS) < 0.06) c = HOT;
      else if (Math.abs(dS) < 0.16) c = ACC1;
      else if (dS < 0 && dS > -0.5 && Math.floor(v / 2) % 2 === 0) c = ACC2;
      else if (!front) c = v < 5 ? LIT : MAIN;
      else if (row === 0 && inRow && u > 5 && u < 30) c = INK;
      else if (row > 0 && inRow && u > 5 && u < 26 + 16 * hsh(seed, leaf, row)) c = row === 3 ? ACC3 : DEEP;
      // sayfa ek yeri ve kenar delikleri
      else if (u < 1.2 || ((v < 3.6 || v > H - 3.2) && Math.floor(along) % 7 < 2)) c = MAIN;
      else c = lit > -0.45 ? HOT : lit > -0.8 ? LIT : MAIN;
      p.set(x - O[0], top + v - O[1], c);
    }
  }
  if (!roll || !front) return;
  // ucundaki rulo: dik silindir, üstünde sarmal
  const [x, top, H] = at(a1),
    [X, Y] = [Math.round(x - O[0]), Math.round(top - O[1])];
  p.fill(
    (px, py) => {
      const dx = (px - X) / 8,
        e = Math.sqrt(Math.max(0, 1 - dx * dx)) * 3.4,
        lid = Math.hypot(dx, (py - Y) / 3.4);
      if (Math.abs(dx) > 1 || py < Y - e || py > Y + H + e) return 0;
      if (lid <= 1) return lid > 0.72 ? INK : lid > 0.42 ? HOT : lid > 0.24 ? DEEP : LIT;
      if (Math.abs(dx) > 0.86 || py > Y + H + e - 1.2) return INK;
      return dx < -0.3 ? HOT : dx < 0.35 ? LIT : MAIN;
    },
    X - 9,
    Y - 5,
    X + 9,
    Y + H + 5,
  );
}
/** kopan yaprak: eğik küçük kâğıt, üç dört baskı çizgisi; `k` yüzün görünen payı */
function sheet(p: Pad, x: number, y: number, a: number, w: number, h: number, k = 1) {
  const c = Math.cos(a),
    s = Math.sin(a);
  p.fill(
    (X, Y) => {
      const dx = X - (x - O[0]),
        dy = Y - (y - O[1]),
        u = (dx * c + dy * s) / k,
        v = dy * c - dx * s + 2.4 * Math.sin(u * 0.22);
      if (Math.abs(u) > w / 2 + 1.1 / k || Math.abs(v) > h / 2 + 1.1) return 0;
      if (Math.abs(u) > w / 2 || Math.abs(v) > h / 2) return INK;
      if (
        Math.abs(u) < w / 2 - 2.6 &&
        Math.floor(v + 40) % 4 === 0 &&
        v > -h / 2 + 2 &&
        u < (Math.floor(v + 40) % 8 ? 99 : 1)
      )
        return DEEP;
      return u + v < w * 0.2 ? HOT : LIT;
    },
    x - O[0] - w,
    y - O[1] - h,
    x - O[0] + w,
    y - O[1] + h,
  );
}
/** tarama ışığının kehribarı: açık gömleğin üstünde de okunur */
const AMBER = ['#fff3cf', '#ffcf78', '#f59a23', '#96571c', '#4a2a12'] as const,
  PAPER: Bristle = { seed: 11, tail: 0.4, dry: 0.3, wear: 0, heat: 0.15, core: 0.4 },
  /** silkeleme anı: gazetenin ardından dışarı kehribar darbeler, sağ yan ekranda kalacak kadar kısa */
  slap = (at: Pt, r0: number, r1: number, b: Partial<Bristle> = {}): Fx => ({
    ...fx((p) => {
      const n = 17;
      for (let i = 0; i < n; i++) {
        const a = 0.12 + (i * TAU) / n,
          L = Math.min(
            r1 * (0.74 + 0.26 * (((i * 7) % 5) / 4)),
            Math.cos(a) > 0.1 ? (112 - at[0]) / Math.cos(a) : 999,
          ),
          on = (q: number): Pt => [at[0] - O[0] + Math.cos(a) * q, at[1] - O[1] + Math.sin(a) * q * 0.86];
        if (L > r0 + 6) trail(p, [on(L), on(r0)], i % 2 ? 14 : 22, { ...PAPER, seed: 40 + i, ...b });
      }
    }),
    ramp: AMBER,
  }),
  /** tespihin izi: parmağın çevresinde kehribar yay */
  arc = (a0: number, a1: number, w: number, b: Partial<Bristle> = {}): Fx => {
    const c: Pt = [-34, 166];
    return {
      ...fx((p) =>
        trail(p, orbit([c[0] - O[0], c[1] - O[1]], 55, 55, a0, a1, { n: 40 }), w, {
          ...PAPER,
          tail: 0.8,
          dry: 0.5,
          ...b,
        }),
      ),
      ramp: AMBER,
    };
  },
  put =
    (q: () => Fx) =>
    (g: Fig): void => {
      // şerit nefesle değil, yerinde durur
      lay(g.pad, q(), true);
    },
  A: Coil = { a: [PI * 0.34, PI * 1.72], y: [186, 206], seed: 3, scan: PI * 0.94 },
  B: Coil = { a: [PI * 0.3, PI * 2.84], y: [184, 266], seed: 3, scan: PI * 2.36, roll: true },
  leaves = (...q: [x: number, y: number, a: number, k: number][]) =>
    put(() =>
      fx((p) => {
        for (const [x, y, a, k] of q) sheet(p, x, y, a, 25, 31, k);
      }),
    );

const kept: Record<number, Fx> = {},
  slaps = (i: number) =>
    (kept[i] ??=
      i === 2 ? slap([46, 174], 34, 118) : slap([46, 170], 70, 118, { wear: 0.42, dry: 0.7, heat: -0.05 })),
  under = (i: number) => (g: Fig) => lay(g.pad, slaps(i));

export const POSES: MahmutStance[] = [
  // 0 iki kaş kalkar, gazete içeri çekilir
  {
    dip: 1,
    lean: -3,
    face: {
      look: -2,
      mouth: 'purse',
      brow: [
        ['up', -4],
        ['up', -4],
      ],
    },
    news: { f: { o: [80, 172], a: 0.3 }, elbow: [84, 246] },
    beads: { by: -7 },
  },
  // 1 en çekik an: gazete kalçada, gövde geride
  {
    dip: 4,
    lean: -10,
    face: {
      look: 3,
      mouth: 'purse',
      brow: [
        ['rest', 1],
        ['up', -4],
      ],
    },
    news: { f: { o: [70, 206], a: 0.75 }, elbow: [84, 246] },
    beads: { f: { o: [-46, 172], a: 0 }, elbow: [-83, 246], spin: 2.2 },
  },
  // 2 VURUŞ
  {
    dip: -1,
    lean: 8,
    face: {
      look: 2,
      mouth: 'talk',
      brow: [
        ['rest', 1],
        ['up', -4],
      ],
    },
    hair: -3,
    under: under(2),
    news: { f: { o: [86, 170], a: 0.06 }, elbow: [88, 242], k: 1.26, open: 1, curl: -7 },
    beads: { f: { o: [-46, 170], a: 0 }, elbow: [-83, 246], spin: 3.2 },
  },
  {
    dip: 1,
    lean: 9,
    face: {
      look: 1,
      mouth: 'smirk',
      brow: [
        ['rest', 0],
        ['up', -4],
      ],
    },
    hair: -4,
    behind: put(() => fx((p) => coil(p, A, false))),
    over: put(() => fx((p) => coil(p, A, true))),
    under: under(3),
    news: { f: { o: [87, 166], a: 0.14 }, elbow: [88, 242], k: 1.18, open: 0.9, curl: 9 },
    beads: { f: { o: [-46, 170], a: 0 }, elbow: [-83, 246], spin: 4.1 },
  },
  {
    dip: 0,
    lean: 5,
    hair: 3,
    behind: put(() => fx((p) => coil(p, B, false))),
    over: put(() => fx((p) => coil(p, B, true))),
    face: { look: 0, mouth: 'smirk' },
    news: { f: { o: [88, 154], a: 0.18 }, elbow: [86, 240], k: 1.1, open: 0.4, curl: -5 },
    beads: { f: { o: [-46, 170], a: 0 }, elbow: [-83, 246], spin: 0.62 },
  },
  {
    dip: 1,
    lean: 1,
    behind: leaves([-62, 214, 0.5, 0.7], [97, 206, -0.3, 0.8]),
    over: leaves(
      [-72, 132, -0.45, 0.85],
      [-66, 262, 0.35, 0.95],
      [-20, 300, -0.2, 0.7],
      [34, 286, 0.5, 0.95],
      [88, 272, -0.4, 0.8],
      [-26, 236, 1.1, 0.5],
    ),
    face: { shut: true, mouth: 'smirk' },
    news: { f: { o: [89, 150], a: 0.02 }, elbow: [84, 242], k: 1.03 },
    beads: { f: { o: [-44, 169], a: 0.05 }, elbow: [-82, 246], spin: 1.95 },
  },
  {
    dip: 3,
    lean: -2,
    over: leaves([-70, 318, 0.7, 0.6], [-14, 336, -0.5, 0.9], [92, 330, 0.3, 0.55]),
    face: { shut: true, mouth: 'smirk' },
    news: { f: { o: [89, 155], a: 0.15 }, elbow: [83, 243] },
    beads: { by: 8 },
  },
  { dip: 1, news: { f: { o: [89, 152], a: 0.12 }, elbow: [83, 242] }, beads: { by: -3 } },
];
/** arkada: tespihin izi, silkeleme darbeleri (gövdenin önünde de aynısı) */
const GLOW: Record<number, () => [back: Fx[], front?: Fx[]]> = {
  1: () => [[arc(1.1, 2.2, 10, { wear: 0.2 })]],
  2: () => [[slaps(2), arc(1.5, 3.3, 24, { heat: 0.2 })]],
  3: () => [[slaps(3), arc(2.3, 4.2, 22)]],
  4: () => [[arc(3.5, 4.75, 16, { wear: 0.35, dry: 0.7 })]],
};
export const mahmutMove = (i: number): InkFrame => {
  const f = mahmutStance(POSES[i]);
  return GLOW[i] ? dress(f, ...GLOW[i]()) : f;
};
export const MAHMUT_MOVE = move(
  ['wind', 110, () => mahmutMove(0)],
  ['wind', 170, () => mahmutMove(1)],
  ['hit', 50, () => mahmutMove(2)],
  ['swing', 90, () => mahmutMove(3)],
  ['swing', 120, () => mahmutMove(4)],
  ['swing', 130, () => mahmutMove(5)],
  ['settle', 160, () => mahmutMove(6)],
  ['settle', 170, () => mahmutMove(7)],
);
