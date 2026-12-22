import { describe, expect, it } from 'vitest';
import {
  TIMUR_ANCHOR,
  TIMUR_ANIMS,
  TIMUR_FIGURE_FACE,
  TIMUR_FIGURE_FRAMES,
  TIMUR_FIGURE_H,
  TIMUR_FIGURE_USE,
  TIMUR_FIGURE_W,
  TIMUR_FOOT,
  TIMUR_FRAMES,
  TIMUR_H,
  TIMUR_W,
  type TimurFrame,
} from './timur-art';

const shot = (f: () => TimurFrame) => {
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
const field = Object.entries(TIMUR_FRAMES);
/** dolu kutu: [sol, üst, sağ, alt] */
const box = (s: Shot) => {
  let [l, t, r, b] = [s.w, s.h, -1, -1];
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++)
      if (s.at(x, y)) [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x), Math.max(b, y)];
  return [l, t, r, b];
};
const opaque = (s: Shot, n: string) => {
  for (let i = 3; i < s.d.length; i += 4)
    if (s.d[i] !== 0 && s.d[i] !== 255) throw new Error(`${n}: yarı saydam piksel`);
};

describe('Timur v2 saha kareleri (art/timur-art.ts)', () => {
  it('adlar ve kare sayıları atlastaki set ile aynı', () => {
    expect(Object.fromEntries(Object.entries(TIMUR_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      timur_idle: 4,
      timur_walk: 6,
      timur_attack: 6,
      timur_hit: 3,
      timur_death: 7,
    });
    expect(Object.keys(TIMUR_FRAMES)).toHaveLength(26);
  });

  it('64×60, yarı saydam piksel yok, kenarda kesilme yok', () => {
    const edge = [null, '#15171c'];
    for (const [n, f] of field) {
      const s = shot(f);
      expect([s.w, s.h], n).toEqual([TIMUR_W, TIMUR_H]);
      opaque(s, n);
      for (let x = 0; x < s.w; x++) expect(edge, `${n} x${x}`).toContain(s.at(x, 0));
      for (let y = 0; y < s.h; y++)
        for (const c of [s.at(0, y), s.at(s.w - 1, y)]) expect(edge, `${n} y${y}`).toContain(c);
    }
  });

  it('ayak hizası sabit, çapa Pınar v2 ile aynı dünya noktası (eski atlas 31/34)', () => {
    for (const [n, f] of field) expect(box(shot(f))[3], n).toBe(TIMUR_FOOT + 1);
    expect(TIMUR_FOOT + 1 - TIMUR_ANCHOR.y * TIMUR_H).toBeCloseTo(33 - 31);
  });

  it('irileşmez: bekleyiş en çok 38 px boy, 20 px en (toz hariç); ayaktaki kareler 39 px’i geçmez', () => {
    for (const [n, f] of field) {
      if (!/idle|walk|attack_[0145]/.test(n)) continue;
      const s = shot(f),
        rows = Array.from({ length: s.h }, (_, y) => {
          let [l, r] = [s.w, -1];
          for (let x = 0; x < s.w; x++)
            if (s.at(x, y) === '#15171c') [l, r] = [Math.min(l, x), Math.max(r, x)];
          return r - l + 1;
        }),
        [, t, , b] = box(s);
      expect(b - t + 1, n).toBeLessThanOrEqual(/idle/.test(n) ? 38 : 39);
      if (/idle/.test(n)) expect(Math.max(...rows), n).toBeLessThanOrEqual(20);
    }
  });

  it('Avuç İçi: gövde kıpırdamaz, yalnız avuç çıkar; kravat vuruşta omzun arkasına savrulur', () => {
    const idle = shot(TIMUR_FRAMES.timur_idle_0),
      hit = shot(TIMUR_FRAMES.timur_attack_2);
    // ayak satırları bekleyişle aynı yerde
    for (const y of [TIMUR_FOOT, TIMUR_FOOT + 1])
      for (let x = 0; x < TIMUR_W; x++) expect(!!hit.at(x, y), `ayak ${x},${y}`).toBe(!!idle.at(x, y));
    const reach = (s: Shot) => {
      let r = 0;
      for (let y = 0; y < s.h; y++)
        for (let x = 0; x < s.w; x++) if (s.at(x, y) === '#15171c') r = Math.max(r, x);
      return r;
    };
    expect(reach(hit) - reach(idle)).toBeGreaterThanOrEqual(10);
    const tie = (s: Shot) => {
      let l = s.w;
      for (let y = 0; y < s.h; y++)
        for (let x = 0; x < s.w; x++)
          if (['#2d6e75', '#2f7078', '#4d9a9e'].includes(s.at(x, y) ?? '')) l = Math.min(l, x);
      return l;
    };
    expect(tie(idle)).toBeGreaterThan(TIMUR_W / 2 - 4);
    expect(tie(hit)).toBeLessThan(TIMUR_W / 2 - 8);
  });
});

describe('Timur büyük figür (karakter seçimi, giriş, boss sahnesi)', () => {
  it('9 kare, hepsi aynı boy; üst kenar temiz, alt kenar dolu, yüz merkezi ten üstünde', () => {
    const names = Object.keys(TIMUR_FIGURE_FRAMES);
    expect(names).toEqual(Array.from({ length: 9 }, (_, i) => `timurf_${i}`));
    expect(Object.values(TIMUR_FIGURE_USE).flat()).toEqual(names.map((_, i) => i));
    names.forEach((n, i) => {
      const s = shot(TIMUR_FIGURE_FRAMES[n]);
      expect([s.w, s.h], n).toEqual([TIMUR_FIGURE_W, TIMUR_FIGURE_H]);
      opaque(s, n);
      for (let x = 0; x < s.w; x++) expect([null, '#15171c'], n).toContain(s.at(x, 0));
      // kart, el ya da kol yan kenardan kesilmez
      for (let y = 0; y < s.h - 8; y++)
        for (const c of [s.at(0, y), s.at(s.w - 1, y)]) expect([null, '#15171c'], `${n} y${y}`).toContain(c);
      expect(s.at(52, s.h - 1), n).not.toBeNull();
      const [fx, fy] = TIMUR_FIGURE_FACE[i];
      expect(['#eab288', '#fbd0a6', '#cc8a62', '#ffe8cc'], `${n} yüz`).toContain(
        s.at(Math.round(fx), Math.round(fy) - 3),
      );
    });
  });
});
