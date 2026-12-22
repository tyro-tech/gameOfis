import { describe, expect, it } from 'vitest';
import {
  MEHMET_ANCHOR,
  MEHMET_ANIMS,
  MEHMET_FIGURE_FACE,
  MEHMET_FIGURE_FRAMES,
  MEHMET_FIGURE_H,
  MEHMET_FIGURE_USE,
  MEHMET_FIGURE_W,
  MEHMET_FOOT,
  MEHMET_FRAMES,
  MEHMET_H,
  MEHMET_W,
  type MehmetFrame,
} from './mehmet-art';

const shot = (f: () => MehmetFrame) => {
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
const field = Object.entries(MEHMET_FRAMES);
/** dolu kutu: [sol, üst, sağ, alt] */
const box = (s: Shot) => {
  let [l, t, r, b] = [s.w, s.h, -1, -1];
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++)
      if (s.at(x, y)) [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x), Math.max(b, y)];
  return [l, t, r, b];
};
const count = (s: Shot, ok: (c: string) => boolean) => {
  let n = 0;
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (ok(s.at(x, y) ?? '')) n++;
  return n;
};
const opaque = (s: Shot, n: string) => {
  for (let i = 3; i < s.d.length; i += 4)
    if (s.d[i] !== 0 && s.d[i] !== 255) throw new Error(`${n}: yarı saydam piksel`);
};
/** gömülü tint'li kopya pikseli: gri × 0x9fb8ff (koyu kumaş aslında da soğuk siyah, sayılmaz) */
const isCopy = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return b > 0x48 && Math.abs(r - (b * 0x9f) / 255) < 1.1 && Math.abs(g - (b * 0xb8) / 255) < 1.1;
};

describe('Mehmet saha kareleri (art/mehmet-art.ts)', () => {
  it('atlastaki 26 kare aynı ad ve sayıda; eğilme ve kopya seti ek', () => {
    expect(Object.fromEntries(Object.entries(MEHMET_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      mehmet_idle: 4,
      mehmet_walk: 6,
      mehmet_attack: 6,
      mehmet_hit: 3,
      mehmet_death: 7,
      mehmet_dodge: 3,
      kopya_idle: 2,
      kopya_walk: 6,
      kopya_attack: 4,
    });
  });

  it('64×60, yarı saydam piksel yok, kenarda kesilme yok', () => {
    const edge = [null, '#15171c'];
    for (const [n, f] of field) {
      const s = shot(f);
      expect([s.w, s.h], n).toEqual([MEHMET_W, MEHMET_H]);
      opaque(s, n);
      for (let x = 0; x < s.w; x++) expect(edge, `${n} x${x}`).toContain(s.at(x, 0));
      for (let y = 0; y < s.h; y++)
        for (const c of [s.at(0, y), s.at(s.w - 1, y)]) expect(edge, `${n} y${y}`).toContain(c);
    }
  });

  it('ayak hizası sabit, çapa Pınar v2 ile aynı dünya noktası (eski atlas 31/34)', () => {
    for (const [n, f] of field) if (n !== 'mehmet_death_3') expect(box(shot(f))[3], n).toBe(MEHMET_FOOT + 1);
    expect(MEHMET_FOOT + 1 - MEHMET_ANCHOR.y * MEHMET_H).toBeCloseTo(33 - 31);
  });

  it('irileşmez: bekleyiş 37 px boy, en çok 27 px en; yürürken başı oynamaz', () => {
    const top = field.filter(([n]) => /^mehmet_walk/.test(n)).map(([, f]) => box(shot(f))[1]);
    expect(new Set(top).size).toBe(1);
    const [l, t, r, b] = box(shot(MEHMET_FRAMES.mehmet_idle_0));
    expect(b - t + 1).toBe(37);
    expect(r - l + 1).toBeLessThanOrEqual(27);
  });

  it('saldırıda kopya ondan ayrılır (tint gömülü); kopya seti gri, ama takımı ve gözlüğü siyah', () => {
    const n = (k: string) => count(shot(MEHMET_FRAMES[k]), (c) => !!c && isCopy(c));
    expect(n('mehmet_idle_0')).toBeLessThan(10);
    expect(n('mehmet_attack_1')).toBeGreaterThan(120);
    expect(n('mehmet_attack_2')).toBeGreaterThan(n('mehmet_attack_1'));
    for (const [k, f] of field)
      if (k.startsWith('kopya')) {
        const s = shot(f);
        expect(
          count(s, (c) => !!c && c.slice(1, 3) !== c.slice(5, 7)),
          k,
        ).toBe(0);
        expect(
          count(s, (c) => !!c && parseInt(c.slice(1, 3), 16) < 0x20),
          k,
        ).toBeGreaterThan(100);
      }
  });
});

describe('Mehmet büyük figür (karakter seçimi, giriş, boss sahnesi)', () => {
  it('8 kare, hepsi aynı boy; üst ve yan kenar temiz, alt kenar dolu, yüz merkezi ten üstünde', () => {
    const names = Object.keys(MEHMET_FIGURE_FRAMES);
    expect(names).toEqual(Array.from({ length: 8 }, (_, i) => `mehmetf_${i}`));
    expect(Object.values(MEHMET_FIGURE_USE).flat()).toEqual(names.map((_, i) => i));
    names.forEach((n, i) => {
      const s = shot(MEHMET_FIGURE_FRAMES[n]);
      expect([s.w, s.h], n).toEqual([MEHMET_FIGURE_W, MEHMET_FIGURE_H]);
      opaque(s, n);
      for (let x = 0; x < s.w; x++) expect([null, '#15171c'], n).toContain(s.at(x, 0));
      for (let y = 0; y < s.h - 8; y++)
        for (const c of [s.at(0, y), s.at(s.w - 1, y)]) expect([null, '#15171c'], `${n} y${y}`).toContain(c);
      expect(s.at(52, s.h - 1), n).not.toBeNull();
      const [fx, fy] = MEHMET_FIGURE_FACE[i];
      expect(['#e2b699', '#f4d2b8', '#bd8a70', '#ffecdc'], `${n} yüz`).toContain(
        s.at(Math.round(fx) - 1, Math.round(fy) + 2),
      );
    });
  });
});
