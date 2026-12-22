import { describe, expect, it } from 'vitest';
import {
  DND_ANCHOR,
  DND_H,
  DND_W,
  HALE_ANCHOR,
  HALE_ANIMS,
  HALE_FIGURE_FACE,
  HALE_FIGURE_FRAMES,
  HALE_FIGURE_H,
  HALE_FIGURE_SEQ,
  HALE_FIGURE_W,
  HALE_FOOT,
  HALE_FRAMES,
  HALE_H,
  HALE_SIGN_FRAMES,
  HALE_W,
  type HaleFrame,
} from './hale-art';

const shot = (f: () => HaleFrame) => {
  const p = f(),
    d = p.pixels();
  return {
    w: p.w,
    h: p.h,
    d,
    at: (x: number, y: number) => {
      const i = (y * p.w + x) * 4;
      return d[i + 3]
        ? `#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`
        : null;
    },
  };
};
type Shot = ReturnType<typeof shot>;
const field = Object.entries(HALE_FRAMES);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** dalga ışığı figürden sayılmaz */
const GLOW = ['#b48cff', '#e6d6ff', '#7b4bd6'];
const solid = (s: Shot, x: number, y: number) => {
  const c = s.at(x, y);
  return c !== null && !GLOW.includes(c);
};
/** dolu satırlar: [üst, alt] */
const rows = (s: Shot) => {
  const on = range(s.h).filter((y) => range(s.w).some((x) => solid(s, x, y)));
  return [on[0], on[on.length - 1]];
};
const count = (s: Shot, c: string[]) =>
  range(s.w * s.h).filter((i) => c.includes(s.at(i % s.w, Math.floor(i / s.w)) ?? '')).length;
const NO_ALPHA = (s: Shot, n: string) => {
  for (let i = 3; i < s.d.length; i += 4) if (s.d[i] !== 0 && s.d[i] !== 255) throw new Error(`${n} alfa`);
};

describe('Hale v2 kareleri (art/hale-art.ts)', () => {
  it('adlar atlastaki set ile aynı: idle 4, walk 6, attack 6, hit 3, death 7', () => {
    expect(Object.fromEntries(Object.entries(HALE_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      hale_idle: 4,
      hale_walk: 6,
      hale_attack: 6,
      hale_hit: 3,
      hale_death: 7,
    });
    expect(Object.keys(HALE_FRAMES)).toHaveLength(26);
  });

  it('64×60, yarı saydam piksel yok, kenarda kesilme yok (levha kareleri dahil)', () => {
    const edge = [null, '#15171c'];
    for (const [n, f] of [...field, ...Object.entries(HALE_SIGN_FRAMES)]) {
      const p = shot(f);
      expect([p.w, p.h], n).toEqual(/dnd/.test(n) ? [DND_W, DND_H] : [HALE_W, HALE_H]);
      NO_ALPHA(p, n);
      for (const x of range(p.w)) expect(edge, n).toContain(p.at(x, 0));
      for (const y of range(p.h))
        for (const c of [p.at(0, y), p.at(p.w - 1, y)]) expect(edge, `${n} y${y}`).toContain(c);
    }
  });

  it('ayak hizası sabit: taban çizgisi y=46, çapa eski atlasla aynı dünya noktası; levha da yere basar', () => {
    for (const [n, f] of field) if (n !== 'hale_death_3') expect(rows(shot(f))[1], n).toBe(HALE_FOOT + 1);
    expect(HALE_FOOT + 1 - HALE_ANCHOR.y * HALE_H).toBeCloseTo(33 - 31);
    for (const i of [0, 1]) {
      const [, b] = rows(shot(HALE_SIGN_FRAMES[`hale_dnd_${i}`]));
      expect(Math.abs(b - DND_ANCHOR.y * DND_H)).toBeLessThanOrEqual(1);
    }
  });

  it('kadroyla aynı boy: bekleyiş 37–39 px boyunda, en çok 25 px eninde', () => {
    for (const [n, f] of field) {
      if (!/idle/.test(n)) continue;
      const s = shot(f),
        [a, b] = rows(s),
        xs = range(s.w).filter((x) => range(s.h).some((y) => s.at(x, y)));
      expect(b - a + 1, n).toBeGreaterThanOrEqual(37);
      expect(b - a + 1, n).toBeLessThanOrEqual(39);
      expect(xs[xs.length - 1] - xs[0] + 1, n).toBeLessThanOrEqual(25);
    }
  });

  it('kupa ayakta hep elde; dalga yalnız saldırıda, oyunun vurduğu karede en geniş', () => {
    const mug = (n: string) => count(shot(HALE_FRAMES[n]), ['#9a7cd6']),
      wave = (n: string) => count(shot(HALE_FRAMES[n]), ['#7b4bd6']);
    for (const [n] of field) if (/idle|walk|attack|hit_[12]/.test(n)) expect(mug(n), n).toBeGreaterThan(3);
    for (const [n] of field) if (/idle|walk|hit_[12]|death/.test(n)) expect(wave(n), n).toBe(0);
    for (const i of [2, 3, 4]) expect(wave(`hale_attack_${i}`), `${i}`).toBeGreaterThan(15);
    expect(wave('hale_attack_3')).toBeGreaterThan(wave('hale_attack_2'));
    expect(wave('hale_attack_5')).toBe(0);
  });
});

describe('Hale büyük figür (giriş sahneleri)', () => {
  it('bekleyiş + dinleme + 4 imza + söz karesi, hepsi aynı boy; alt kenar dolu', () => {
    expect(Object.keys(HALE_FIGURE_FRAMES)).toEqual(range(7).map((i) => `halef_${i}`));
    expect(HALE_FIGURE_SEQ).toEqual({ idle: 0, listen: 1, sign: [2, 3, 4, 5], say: 6 });
    for (const [n, f] of Object.entries(HALE_FIGURE_FRAMES)) {
      const p = shot(f);
      expect([p.w, p.h], n).toEqual([HALE_FIGURE_W, HALE_FIGURE_H]);
      NO_ALPHA(p, n);
      for (const x of range(p.w)) expect([null, '#15171c', ...GLOW], n).toContain(p.at(x, 0));
      expect(p.at(60, HALE_FIGURE_H - 1), n).not.toBeNull();
    }
  });

  it('yüz merkezi ten üstünde; yalnız sırtını döndüğü karede saç', () => {
    const skin = ['#f5ccaa', '#ffe2c8', '#e2aa8a', '#fff3e4'],
      hair = ['#c99a3a', '#e8c257', '#fae08c', '#a4762a', '#fff6cc'];
    HALE_FIGURE_FACE.forEach(([x, y], i) => {
      const c = shot(HALE_FIGURE_FRAMES[`halef_${i}`]).at(Math.round(x), Math.round(y) + 4);
      expect(i === 5 ? hair : skin, `halef_${i}`).toContain(c);
    });
  });
});
