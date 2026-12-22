import { describe, expect, it } from 'vitest';
import {
  SERKAN_ANCHOR,
  SERKAN_ANIMS,
  SERKAN_FIGURE_FACE,
  SERKAN_FIGURE_FRAMES,
  SERKAN_FIGURE_H,
  SERKAN_FIGURE_USE,
  SERKAN_FIGURE_W,
  SERKAN_FOOT,
  SERKAN_FRAMES,
  SERKAN_H,
  SERKAN_W,
  type SerkanFrame,
} from './serkan-art';

const shot = (f: () => SerkanFrame) => {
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
const field = Object.entries(SERKAN_FRAMES);
/** dolu kutu: [sol, üst, sağ, alt] */
const box = (s: Shot) => {
  let [l, t, r, b] = [s.w, s.h, -1, -1];
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++)
      if (s.at(x, y)) [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x), Math.max(b, y)];
  return [l, t, r, b];
};
const count = (s: Shot, c: string[]) => {
  let n = 0;
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (c.includes(s.at(x, y) ?? '')) n++;
  return n;
};
const opaque = (s: Shot, n: string) => {
  for (let i = 3; i < s.d.length; i += 4)
    if (s.d[i] !== 0 && s.d[i] !== 255) throw new Error(`${n}: yarı saydam piksel`);
};

describe('Serkan v2 saha kareleri (art/serkan-art.ts)', () => {
  it('adlar ve kare sayıları atlastaki set ile aynı', () => {
    expect(Object.fromEntries(Object.entries(SERKAN_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      serkan_idle: 4,
      serkan_walk: 6,
      serkan_attack: 6,
      serkan_hit: 3,
      serkan_death: 7,
    });
    expect(Object.keys(SERKAN_FRAMES)).toHaveLength(26);
  });

  it('64×60, yarı saydam piksel yok, kenarda kesilme yok', () => {
    const edge = [null, '#15171c'];
    for (const [n, f] of field) {
      const s = shot(f);
      expect([s.w, s.h], n).toEqual([SERKAN_W, SERKAN_H]);
      opaque(s, n);
      for (let x = 0; x < s.w; x++) expect(edge, `${n} x${x}`).toContain(s.at(x, 0));
      for (let y = 0; y < s.h; y++)
        for (const c of [s.at(0, y), s.at(s.w - 1, y)]) expect(edge, `${n} y${y}`).toContain(c);
    }
  });

  it('ayak hizası sabit, çapa Pınar v2 ile aynı dünya noktası (eski atlas 31/34)', () => {
    for (const [n, f] of field) if (n !== 'serkan_death_3') expect(box(shot(f))[3], n).toBe(SERKAN_FOOT + 1);
    expect(SERKAN_FOOT + 1 - SERKAN_ANCHOR.y * SERKAN_H).toBeCloseTo(33 - 31);
  });

  it('irileşmez: bekleyiş 37 px boy, en çok 27 px en; ayaktaki kareler 38 px’i geçmez', () => {
    for (const [n, f] of field) {
      if (!/idle|walk|attack_/.test(n)) continue;
      const [l, t, r, b] = box(shot(f));
      expect(b - t + 1, n).toBeLessThanOrEqual(38);
      if (/idle/.test(n)) expect(r - l + 1, n).toBeLessThanOrEqual(27);
    }
  });

  it('kart: bekleyişte ve yürüyüşte elde, atışta deste + uçan kart', () => {
    // kart yüzünün gölge tonu yalnız kartta geçer
    const cards = (n: string) => count(shot(SERKAN_FRAMES[n]), ['#cfdbee', '#f4f7fd', '#9db0d6']);
    for (const [n] of field) if (/idle|walk/.test(n)) expect(cards(n), n).toBeGreaterThan(2);
    expect(cards('serkan_attack_2')).toBeGreaterThan(cards('serkan_idle_0') * 3);
  });
});

describe('Serkan büyük figür (karakter seçimi, giriş, boss sahnesi)', () => {
  it('8 kare, hepsi aynı boy; üst kenar temiz, alt kenar dolu, yüz merkezi ten üstünde', () => {
    const names = Object.keys(SERKAN_FIGURE_FRAMES);
    expect(names).toEqual(Array.from({ length: 8 }, (_, i) => `serkanf_${i}`));
    expect(Object.values(SERKAN_FIGURE_USE).flat()).toEqual(names.map((_, i) => i));
    names.forEach((n, i) => {
      const s = shot(SERKAN_FIGURE_FRAMES[n]);
      expect([s.w, s.h], n).toEqual([SERKAN_FIGURE_W, SERKAN_FIGURE_H]);
      opaque(s, n);
      for (let x = 0; x < s.w; x++) expect([null, '#15171c'], n).toContain(s.at(x, 0));
      // kart, el ya da kol yan kenardan kesilmez
      for (let y = 0; y < s.h - 8; y++)
        for (const c of [s.at(0, y), s.at(s.w - 1, y)]) expect([null, '#15171c'], `${n} y${y}`).toContain(c);
      expect(s.at(52, s.h - 1), n).not.toBeNull();
      const [fx, fy] = SERKAN_FIGURE_FACE[i];
      expect(['#eab288', '#fbd0a6', '#cc8a62', '#ffe8cc'], `${n} yüz`).toContain(
        s.at(Math.round(fx), Math.round(fy) + 7),
      );
    });
  });
});
