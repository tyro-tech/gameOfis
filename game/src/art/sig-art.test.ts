import { describe, expect, it } from 'vitest';
import {
  BRACKET,
  DASH,
  HUSH_DIRS,
  HUSH_K,
  HUSH_STEP,
  hushDir,
  sigFrames,
  stain,
  type Disc,
  type Rim,
} from './sig-art';

const ALL = sigFrames(),
  F = Object.fromEntries(ALL.map((f) => [f.name, f])),
  OUT = 0x15171c;
type Frame = (typeof ALL)[number];
const at = (f: Frame, x: number, y: number) =>
  x < 0 || y < 0 || x >= f.w || y >= f.h ? -1 : f.px[y * f.w + x];
/** dolu kutu: [x0, y0, x1, y1] */
const box = (f: Frame) => {
  const o = [1e9, 1e9, -1, -1];
  f.px.forEach((c, i) => {
    if (c < 0) return;
    const x = i % f.w,
      y = Math.floor(i / f.w);
    o[0] = Math.min(o[0], x);
    o[1] = Math.min(o[1], y);
    o[2] = Math.max(o[2], x);
    o[3] = Math.max(o[3], y);
  });
  return o;
};
/** kareye değen onay yeşili (dolan kısım) */
const green = (f: Frame) => f.px.filter((c) => c === 0x45c795 || c === 0x2b9a77 || c === 0xa6f0cb).length;

describe('yere konan imza silahı kareleri (art/sig-art.ts)', () => {
  it('kare adları tam ve tek; aynı çağrı aynı piksel', () => {
    expect(new Set(ALL.map((f) => f.name)).size).toBe(ALL.length);
    expect(ALL.length).toBe(6 + 6 + 3 + 11 + HUSH_DIRS * HUSH_K);
    sigFrames().forEach((f, i) => expect(f.px, f.name).toEqual(ALL[i].px));
  });
  it('söz balonu 24×20, evrimde 15×13; çapa kuyruğun ucunda', () => {
    for (const [p, w, h] of [
      ['vow', 24, 20],
      ['mini', 15, 13],
    ] as const)
      for (let k = 0; k < 5; k++) {
        const f = F[`${p}_${k}`],
          [x0, y0, x1, y1] = box(f);
        expect([x1 - x0 + 1, y1 - y0 + 1], f.name).toEqual([w, h]);
        expect(y1).toBe(f.ay);
        expect(at(f, f.ax, f.ay)).toBe(OUT);
      }
  });
  it('geri sayım: dört karede dolar; patlamak üzere iki kare ondan ve birbirinden farklı', () => {
    for (const p of ['vow', 'mini']) {
      const n = [0, 1, 2, 3].map((k) => green(F[`${p}_${k}`]));
      for (let k = 1; k < 4; k++) expect(n[k], `${p} ${k}`).toBeGreaterThan(n[k - 1]);
      expect(green(F[`${p}_4`]) + green(F[`${p}_5`])).toBe(0);
      expect(F[`${p}_4`].px).not.toEqual(F[`${p}_5`].px);
      const w = (k: number) => box(F[`${p}_${k}`])[2] - box(F[`${p}_${k}`])[0];
      expect(w(5)).toBeGreaterThan(w(4)); // şişer
    }
  });
  it('balon, buruşan söz ve levha: siluetin dışı 1 px #15171c', () => {
    for (const f of ALL.filter((q) => /^(vow_[0-4]|mini_[0-4]|drop)/.test(q.name)))
      f.px.forEach((c, i) => {
        if (c < 0 || c === OUT) return;
        const x = i % f.w,
          y = Math.floor(i / f.w);
        for (const [a, b] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          expect(at(f, x + a, y + b), `${f.name} ${x},${y}`).toBeGreaterThanOrEqual(0);
      });
  });
  it('tutulmayan söz üç karede küçülür', () => {
    const n = [0, 1, 2].map((k) => F[`drop_${k}`].px.filter((c) => c >= 0).length);
    expect(n[1]).toBeLessThan(n[0]);
    expect(n[2]).toBeLessThan(n[1]);
  });
  it('sessizlik hattı: döşeme en çok 8 px (gölgeyle 9), her yönde uç uca', () => {
    for (let k = 0; k < HUSH_K; k++) {
      const [, y0, , y1] = box(F[`hush_0_${k}`]);
      expect(y1 - y0 + 1).toBeLessThanOrEqual(9);
    }
    for (let d = 0; d < HUSH_DIRS; d++) {
      const [x0, y0, x1, y1] = box(F[`hush_${d}_3`]);
      expect(Math.max(x1 - x0, y1 - y0), `yön ${d}`).toBeGreaterThanOrEqual(HUSH_STEP * 0.7 - 1);
    }
    expect(hushDir(5, 0)).toBe(0);
    expect(hushDir(-5, 0)).toBe(0);
    expect(hushDir(0, 5)).toBe(HUSH_DIRS / 2);
    expect(hushDir(0, -5)).toBe(HUSH_DIRS / 2);
  });
});

describe('alan izi: tek leke', () => {
  const run = (D: Disc[], rim: Rim) => {
    const fill = new Map<string, number>(),
      edge = new Map<string, number>(),
      add = (m: Map<string, number>, x: number, y: number) => {
        const k = `${x},${y}`;
        m.set(k, (m.get(k) ?? 0) + 1);
      };
    let rects = 0;
    stain(
      D,
      rim,
      (x, y, w, h) => {
        rects++;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) add(fill, x + i, y + j);
      },
      (x, y, w) => {
        for (let i = 0; i < w; i++) add(edge, x + i, y);
      },
    );
    return { fill, edge, rects };
  };
  const D: Disc[] = [
    { x: 0, y: 0, r: 40 },
    { x: 30, y: 12, r: 40 },
    { x: 10, y: -20, r: 40 },
    { x: 200, y: 0, r: 20 },
  ];
  it('üst üste binen alan bir kez boyanır; alan disklerin birleşimi', () => {
    const { fill } = run(D, BRACKET);
    expect(Math.max(...fill.values())).toBe(1);
    let want = 0;
    for (let y = -70; y < 70; y++)
      for (let x = -60; x < 240; x++) {
        const d = Math.min(...D.map((c) => Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) - c.r));
        if (d < -0.8) {
          want++;
          expect(fill.has(`${x},${y}`), `${x},${y}`).toBe(true);
        } else if (d > 0.8) expect(fill.has(`${x},${y}`), `${x},${y}`).toBe(false);
      }
    expect(want).toBeGreaterThan(5000);
  });
  it('kenar yalnız dış sınırda, kesik; içeride kalan daire çizgisi yok', () => {
    for (const rim of [BRACKET, DASH]) {
      const { edge } = run(D, rim),
        full = run(D, { ...rim, duty: 1 }).edge;
      expect(edge.size).toBeGreaterThan(20);
      expect(edge.size).toBeLessThan(full.size * 0.6);
      for (const k of full.keys()) {
        const [x, y] = k.split(',').map(Number),
          d = Math.min(...D.map((c) => Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) - c.r));
        expect(Math.abs(d), k).toBeLessThan(1.6);
      }
    }
  });
  it('boş liste hiçbir şey çizmez; 24 disk birkaç yüz dikdörtgende kalır', () => {
    expect(run([], DASH).fill.size).toBe(0);
    const many = Array.from({ length: 24 }, (_, i) => ({ x: (i * 37) % 160, y: (i * 53) % 140, r: 48 }));
    expect(run(many, BRACKET).rects).toBeLessThan(420);
  });
});
