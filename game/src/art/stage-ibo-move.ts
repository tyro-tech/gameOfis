import { DEEP, HOT, hsh, INK, LIT, MAIN, Pad, type Bristle } from './brush-fx';
import { ACC1, ACC2, ACC3 } from './brush-forms';
import { BRUSH } from './brush-table';
import type { Pt } from './cel';
import type { InkFrame } from './pinar-ink';
import { iboStance, type IboStance } from './stage-ibo';
import { CANVAS } from './stage-kit';
import { dress, lay, move, orbit, trail, type Fx } from './stage-move-kit';

/**
 * İbrahim'in imza hareketi (karakter seçimi): parmağı kapağa vurur, laptopu yatırıp gözünü kapatır, kapağı açar;
 * ekranın ışığı yüzüne vurur, renkli kod blokları fışkırıp çevresinde döner, kapak kapanınca hepsi içeri çekilir.
 * Kendisi neredeyse kıpırdamaz: hareket eden iş, o değil. Yağan yeşil kod yok; blok = koyu kart, üstünde renkli
 * çubuklar (yazı değil). Malzeme silahınınki (`brush-table.ts legacy`). Koordinat: u = eksene göre px, y = satır.
 */
const { ramp, accent } = BRUSH.legacy!,
  AX = CANVAS.at[0],
  /** efektlerin ortası: laptop */
  O: Pt = [0, 200],
  R = 165,
  fx = (draw: (p: Pad) => void): Fx => {
    const p = new Pad(R);
    draw(p);
    return { p, at: [AX + O[0], O[1]], ramp, accent };
  },
  /** çubuk renkleri: beyaz, nane, turkuaz, kehribar, turuncu, mor */
  TOKEN = [LIT, ACC1, ACC3, MAIN, ACC2, HOT];

/** Kod bloğu: `x, y` ortası, `k` boyu, `a` eğim, `turn` yana dönük payı (1 düz) */
type Block = [x: number, y: number, k: number, a: number, seed: number, turn?: number];
const ROWS = 5,
  HEAD = [ACC1, ACC3, ACC2, MAIN];
function block(p: Pad, [x, y, k, a, seed, turn = 1]: Block) {
  const w = 34 + 8 * hsh(seed, 1),
    h = ROWS * 6 + 4,
    c = Math.cos(a),
    n = Math.sin(a),
    r = Math.ceil(w * k * 0.8) + 4;
  p.fill(
    (X, Y) => {
      const dx = X - (x - O[0]),
        dy = Y - (y - O[1]),
        u = (dx * c + dy * n) / (k * turn) + w / 2,
        v = (dy * c - dx * n) / k + h / 2,
        e = 1.1 / k,
        ex = 1.1 / (k * turn);
      if (u < -ex || u > w + ex || v < -e || v > h + e) return 0;
      // köşeler kırık
      if ((u < 1.6 || u > w - 1.6) && (v < 1.6 || v > h - 1.6)) return 0;
      if (u < 0 || u > w || v < 0 || v > h) return INK;
      // üst ve sol kenarda ekran ışığı
      if (v < e * 1.1 || u < ex * 1.1) return LIT;
      const row = Math.floor((v - 3) / 6),
        q = v - 3 - row * 6;
      // başlık şeridi: bloğun kendi rengi
      if (v < 5.4) return HEAD[seed % HEAD.length]!;
      if (row < 1 || row >= ROWS || q > 3.4) return u + v > w + h - 12 ? DEEP : INK;
      let at = 4 + 5 * Math.floor(2.4 * hsh(seed, row, 2));
      for (let i = 0; i < 3; i++) {
        const len = 5 + 10 * hsh(seed, row, i + 3);
        if (u >= at && u < Math.min(at + len, w - 3))
          return TOKEN[Math.floor(hsh(seed + 9, row, i) * TOKEN.length)]!;
        at += len + 3;
      }
      return INK;
    },
    x - O[0] - r,
    y - O[1] - r,
    x - O[0] + r,
    y - O[1] + r,
  );
}
const RAY: Bristle = { seed: 21, tail: 0.5, dry: 0.3, wear: 0, heat: 0.15, core: 0.5 },
  /** ekranın ışığı: kapağın üst kenarından yelpaze gibi yukarı ve yana */
  glare = (r0: number, r1: number, b: Partial<Bristle> = {}): Fx =>
    fx((p) => {
      const n = 13;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1),
          a = -Math.PI * (0.12 + 0.76 * t),
          c = Math.cos(a),
          from: Pt = [-3 + 34 * c - O[0], 186 - O[1]],
          L = Math.min(
            r1 * (0.72 + 0.28 * (((i * 5) % 4) / 3)),
            c > 0.1 ? (116 - 31 * c) / c : c < -0.1 ? (92 + 37 * c) / -c : 999,
          ),
          on = (q: number): Pt => [from[0] + c * q, from[1] + Math.sin(a) * q];
        if (L > r0 + 6) trail(p, [on(L), on(r0)], i % 2 ? 13 : 21, { ...RAY, seed: 60 + i, ...b });
      }
    }),
  /** bloğun ardındaki iz: laptoptan çıktığı yol, kıvrık */
  wake = (p: Pad, [x, y]: Pt, from: Pt, w: number, seed: number, bow = 26) => {
    const dx = x - from[0],
      dy = y - from[1],
      l = Math.hypot(dx, dy) || 1,
      path = Array.from({ length: 14 }, (_, i): Pt => {
        const t = i / 13,
          q = Math.sin(t * Math.PI) * bow * Math.sign(dx || 1);
        return [from[0] + dx * t + (dy / l) * q - O[0], from[1] + dy * t - (dx / l) * q - O[1]];
      });
    trail(p, path, w, { ...RAY, tail: 0.9, dry: 0.5, heat: 0, seed });
  },
  blocks = (q: Block[], from?: Pt, w = 13): Fx =>
    fx((p) => {
      if (from) for (const b of q) wake(p, [b[0], b[1]], from, w * b[2], 80 + b[4]);
      for (const b of q) block(p, b);
    }),
  /** blokların döndüğü yörünge: önde kemerin altından, arkada omuz hizasından geçen eğik halka */
  ring = (a0: number, a1: number, w: number, b: Partial<Bristle> = {}): Fx =>
    fx((p) =>
      trail(p, orbit([4 - O[0], 196 - O[1]], 92, 104, a0, a1, { n: 40 }), w, {
        ...RAY,
        tail: 0.9,
        dry: 0.55,
        heat: 0,
        ...b,
      }),
    ),
  GAP: Pt = [-3, 188];

export const POSES: IboStance[] = [
  // 0 parmak kapağa vurur
  { dip: 2, face: { up: true, look: -1 }, carry: [0, 1], edge: { f: { o: [-43, 186], a: 0.06 } }, tap: 1 },
  // 1 laptop yatar, gözler kapanır
  {
    dip: 4,
    face: { shut: true },
    carry: [0, 6],
    elbow: [81, 252],
    lid: { sy: 0.36, y: 0, base: true, leak: true },
    edge: { f: { o: [-45, 209], a: 0.12 }, elbow: [-82, 250] },
  },
  // 2 VURUŞ: kapak açılır
  {
    dip: -1,
    hair: 5,
    flare: 7,
    rim: 1.5,
    face: {},
    under: (g) => lay(g.pad, glare(4, 96)),
    carry: [0, 6],
    elbow: [81, 252],
    lid: { sy: 0.96, y: 0, base: true },
    edge: { f: { o: [-46, 182], a: 0 }, elbow: [-82, 246] },
  },
  {
    hair: 6,
    flare: 10,
    rim: 1.5,
    face: { up: true, look: 1 },
    carry: [0, 5],
    elbow: [81, 252],
    lid: { sy: 1, y: 0, base: true },
    edge: { f: { o: [-46, 184], a: 0.02 }, elbow: [-81, 248] },
    tap: 1,
  },
  {
    dip: 1,
    hair: 2,
    flare: 4,
    rim: 1.25,
    face: { up: true },
    carry: [0, 5],
    elbow: [81, 252],
    lid: { sy: 0.98, y: 0, base: true },
    edge: { f: { o: [-45, 185], a: 0.03 }, elbow: [-81, 249] },
  },
  {
    dip: 3,
    flare: -2,
    face: { shut: true },
    carry: [0, 5],
    elbow: [81, 252],
    lid: { sy: 0.5, y: 0, base: true, leak: true },
    edge: { f: { o: [-45, 203], a: 0.1 }, elbow: [-81, 250] },
  },
  { dip: 1, carry: [0, -2], edge: { f: { o: [-43, 182], a: 0.05 } } },
];
/** figürün arkası ve önü: bloklar yüzü ve elleri kapatmaz */
const GLOW: Record<number, () => [back: Fx[], front?: Fx[]]> = {
  2: () => [
    [
      glare(4, 150),
      blocks(
        [
          [-62, 122, 0.8, -0.3, 1],
          [68, 116, 0.85, 0.28, 2],
          [84, 168, 0.7, 0.5, 3],
        ],
        GAP,
      ),
    ],
  ],
  3: () => [
    [
      glare(70, 158, { wear: 0.45, dry: 0.7, heat: -0.05 }),
      blocks(
        [
          [-66, 66, 1, -0.22, 1],
          [66, 62, 1, 0.16, 2],
          [92, 104, 1.05, 0.24, 3],
          [-74, 118, 0.9, 0.12, 4],
        ],
        GAP,
        18,
      ),
    ],
    [
      blocks([
        [-70, 262, 1, 0.2, 5],
        [76, 270, 1.05, -0.18, 6],
      ]),
    ],
  ],
  4: () => [
    [
      ring(3.3, 4.35, 15),
      ring(5.05, 6.1, 15),
      blocks([
        [-62, 92, 0.85, 0.12, 2, 0.8],
        [62, 84, 0.85, -0.14, 4, 0.8],
        [93, 156, 0.95, 0.1, 1, 0.6],
      ]),
    ],
    [
      ring(0.35, 2.75, 17, { seed: 27 }),
      blocks([
        [-66, 284, 1.05, 0.14, 3, 0.9],
        [-6, 304, 1.15, 0, 5],
        [58, 290, 1.1, -0.16, 6, 0.92],
      ]),
    ],
  ],
  5: () => [
    [],
    [
      fx((p) => {
        // içeri çekiliş: iz dışarıda kalır, blok aralığa girer
        for (const [x, y, w, k] of [
          [-86, 128, 15, 91],
          [88, 122, 16, 92],
        ] as const)
          wake(p, [x < 0 ? -30 : 26, 182], [x, y], w, k, 20);
      }),
      blocks([
        [-32, 180, 0.7, 0.5, 2],
        [28, 178, 0.72, -0.4, 4],
        [-2, 158, 0.6, 0.15, 5],
      ]),
    ],
  ],
};
export const iboMove = (i: number): InkFrame => {
  const f = iboStance(POSES[i]);
  return GLOW[i] ? dress(f, ...GLOW[i]()) : f;
};
export const IBO_MOVE = move(
  ['wind', 120, () => iboMove(0)],
  ['wind', 180, () => iboMove(1)],
  ['hit', 50, () => iboMove(2)],
  ['swing', 100, () => iboMove(3)],
  ['swing', 150, () => iboMove(4)],
  ['settle', 170, () => iboMove(5)],
  ['settle', 190, () => iboMove(6)],
);
