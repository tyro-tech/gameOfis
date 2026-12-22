import { describe, expect, it } from 'vitest';
import {
  ERHAN_ANCHOR,
  ERHAN_ANIMS,
  ERHAN_FIGURE_FACE,
  ERHAN_FIGURE_FRAMES,
  ERHAN_FIGURE_H,
  ERHAN_FIGURE_USE,
  ERHAN_FIGURE_W,
  ERHAN_FOOT,
  ERHAN_FRAMES,
  ERHAN_H,
  ERHAN_W,
  type ErhanFrame,
} from './erhan-art';

const shot = (f: () => ErhanFrame) => {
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
const field = Object.entries(ERHAN_FRAMES);
/** rüzgâr izi (dış çizgisiz ışık) renkleri */
const WIND = ['#bfe9ff', '#7fbfe0', '#ffffff'];
/** dolu kutu: [sol, üst, sağ, alt] */
const box = (s: Shot) => {
  let [l, t, r, b] = [s.w, s.h, -1, -1];
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++)
      if (s.at(x, y)) [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x), Math.max(b, y)];
  return [l, t, r, b];
};
const count = (s: Shot, c: string[], x0 = 0, x1 = s.w) => {
  let n = 0;
  for (let y = 0; y < s.h; y++) for (let x = x0; x < x1; x++) if (c.includes(s.at(x, y) ?? '')) n++;
  return n;
};
const opaque = (s: Shot, n: string) => {
  for (let i = 3; i < s.d.length; i += 4)
    if (s.d[i] !== 0 && s.d[i] !== 255) throw new Error(`${n}: yarı saydam piksel`);
};

describe('Erhan v2 saha kareleri (art/erhan-art.ts)', () => {
  it('adlar ve kare sayıları atlastaki set ile aynı', () => {
    expect(Object.fromEntries(Object.entries(ERHAN_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      erhan_idle: 4,
      erhan_walk: 6,
      erhan_attack: 6,
      erhan_hit: 3,
      erhan_death: 7,
    });
    expect(Object.keys(ERHAN_FRAMES)).toHaveLength(26);
  });

  it('64×60, yarı saydam piksel yok, kenarda kesilme yok', () => {
    const edge = [null, '#15171c'];
    for (const [n, f] of field) {
      const s = shot(f);
      expect([s.w, s.h], n).toEqual([ERHAN_W, ERHAN_H]);
      opaque(s, n);
      for (let x = 0; x < s.w; x++) expect(edge, `${n} x${x}`).toContain(s.at(x, 0));
      for (let y = 0; y < s.h; y++)
        for (const c of [s.at(0, y), s.at(s.w - 1, y)]) expect(edge, `${n} y${y}`).toContain(c);
    }
  });

  it('ayak hizası sabit (havada kalan yığılma kareleri hariç), çapa Pınar v2 ile aynı dünya noktası', () => {
    for (const [n, f] of field)
      if (!/death_[123]/.test(n))
        expect(Math.abs(box(shot(f))[3] - ERHAN_FOOT - 1), n).toBeLessThanOrEqual(1);
    expect(ERHAN_FOOT + 1 - ERHAN_ANCHOR.y * ERHAN_H).toBeCloseTo(33 - 31);
  });

  it('irileşmez: bekleyiş en çok 39 px boy, 30 px en', () => {
    for (const [n, f] of field) {
      if (!/idle|walk/.test(n)) continue;
      const [l, t, r, b] = box(shot(f));
      expect(b - t + 1, n).toBeLessThanOrEqual(39);
      expect(r - l + 1, n).toBeLessThanOrEqual(30);
    }
  });

  it('radar bekleyişte ve yürüyüşte elde; rüzgâr izi yalnız savurmada, elin önünde', () => {
    for (const [n, f] of field)
      if (/idle|walk/.test(n)) expect(count(shot(f), ['#5be0a3']), n).toBeGreaterThan(8);
    const s = shot(ERHAN_FRAMES.erhan_attack_2);
    expect(count(s, WIND, 46)).toBeGreaterThan(20);
    expect(count(shot(ERHAN_FRAMES.erhan_idle_0), ['#bfe9ff'])).toBe(0);
  });
});

describe('Erhan büyük figür (karakter seçimi, giriş, boss sahnesi)', () => {
  it('10 kare, hepsi aynı boy; üst kenar temiz, alt kenar dolu, yüz merkezi ten üstünde', () => {
    const names = Object.keys(ERHAN_FIGURE_FRAMES),
      ok = [null, '#15171c', ...WIND];
    expect(names).toEqual(Array.from({ length: 10 }, (_, i) => `erhanf_${i}`));
    expect(Object.values(ERHAN_FIGURE_USE).flat()).toEqual(names.map((_, i) => i));
    names.forEach((n, i) => {
      const s = shot(ERHAN_FIGURE_FRAMES[n]);
      expect([s.w, s.h], n).toEqual([ERHAN_FIGURE_W, ERHAN_FIGURE_H]);
      opaque(s, n);
      for (let x = 0; x < s.w; x++) expect(ok, `${n} x${x}`).toContain(s.at(x, 0));
      // el, kâğıt ya da kol yan kenardan kesilmez (rüzgâr izi hariç)
      for (let y = 0; y < s.h - 8; y++)
        for (const c of [s.at(0, y), s.at(s.w - 1, y)]) expect(ok, `${n} y${y}`).toContain(c);
      expect(s.at(52, s.h - 1), n).not.toBeNull();
      const [fx, fy] = ERHAN_FIGURE_FACE[i];
      expect(['#f0c4a0', '#fcdcbe', '#d29a79', '#fff0de'], `${n} yüz`).toContain(
        s.at(Math.round(fx), Math.round(fy) + 7),
      );
    });
  });

  it('radardaki kırmızı nokta boss: bekleyiş ve dinlemede var, hava açılınca yok', () => {
    const red = (i: number) => count(shot(ERHAN_FIGURE_FRAMES[`erhanf_${i}`]), ['#ff5d6e']);
    for (const i of [...ERHAN_FIGURE_USE.idle, ...ERHAN_FIGURE_USE.listen])
      expect(red(i), `${i}`).toBeGreaterThan(2);
    expect(red(7)).toBe(0);
  });
});
