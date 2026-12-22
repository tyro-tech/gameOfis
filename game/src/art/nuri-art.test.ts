import { describe, expect, it } from 'vitest';
import {
  NURI_ANCHOR,
  NURI_ANIMS,
  NURI_FIGURE_FACE,
  NURI_FIGURE_FRAMES,
  NURI_FIGURE_H,
  NURI_FIGURE_USE,
  NURI_FIGURE_W,
  NURI_FOOT,
  NURI_FRAMES,
  NURI_H,
  NURI_W,
  type NuriFrame,
} from './nuri-art';

const shot = (f: () => NuriFrame) => {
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
const field = Object.entries(NURI_FRAMES);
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
const EDGE = [null, '#15171c'];
/** gonca kırmızıları: gömlekte ve tende geçmez */
const ROSE = ['#8e1f33', '#b52a42', '#d63a52', '#f26a78', '#f7848e'];

describe('Nuri v2 saha kareleri (art/nuri-art.ts)', () => {
  it('adlar ve kare sayıları atlastaki set ile aynı', () => {
    expect(Object.fromEntries(Object.entries(NURI_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      nuri_idle: 4,
      nuri_walk: 6,
      nuri_attack: 6,
      nuri_hit: 3,
      nuri_death: 7,
    });
    expect(Object.keys(NURI_FRAMES)).toHaveLength(26);
  });

  it('64×60, yarı saydam piksel yok, kenarda kesilme yok', () => {
    for (const [n, f] of field) {
      const s = shot(f);
      expect([s.w, s.h], n).toEqual([NURI_W, NURI_H]);
      opaque(s, n);
      for (let x = 0; x < s.w; x++) expect(EDGE, `${n} x${x}`).toContain(s.at(x, 0));
      for (let y = 0; y < s.h; y++)
        for (const c of [s.at(0, y), s.at(s.w - 1, y)]) expect(EDGE, `${n} y${y}`).toContain(c);
    }
  });

  it('ayak hizası sabit, çapa Pınar v2 ile aynı dünya noktası (eski atlas 31/34)', () => {
    // death_3: havada geriye düşüş
    for (const [n, f] of field) if (n !== 'nuri_death_3') expect(box(shot(f))[3], n).toBe(NURI_FOOT + 1);
    expect(NURI_FOOT + 1 - NURI_ANCHOR.y * NURI_H).toBeCloseTo(33 - 31);
  });

  it('irileşmez: ayaktaki kareler 38 px’i, bekleyiş 28 px eni geçmez', () => {
    for (const [n] of field) {
      if (!/idle|walk|attack_/.test(n)) continue;
      const [l, t, r, b] = box(shot(NURI_FRAMES[n]));
      expect(b - t + 1, n).toBeLessThanOrEqual(38);
      if (/idle/.test(n)) expect(r - l + 1, n).toBeLessThanOrEqual(28);
    }
  });

  it('gül: bekleyiş, yürüyüş ve atışta görünür, atıştan sonra elde yok, sonda göğüste', () => {
    const red = (n: string) => count(shot(NURI_FRAMES[n]), ROSE);
    for (const [n] of field) if (/idle|walk/.test(n)) expect(red(n), n).toBeGreaterThan(14);
    expect(red('nuri_attack_2')).toBeGreaterThan(14);
    expect(red('nuri_attack_4')).toBeLessThan(10);
    expect(red('nuri_death_6')).toBeGreaterThan(14);
  });
});

describe('Nuri büyük figür (karakter seçimi, giriş, boss sahnesi)', () => {
  const names = Object.keys(NURI_FIGURE_FRAMES);

  it('9 kare, kullanım tablosu hepsini bir kez sayar', () => {
    expect(names).toEqual(Array.from({ length: 9 }, (_, i) => `nurif_${i}`));
    expect(Object.keys(NURI_FIGURE_USE)).toEqual(['idle', 'listen', 'move', 'talk']);
    expect(Object.values(NURI_FIGURE_USE).flat()).toEqual(names.map((_, i) => i));
  });

  it('hepsi aynı boy; üst ve yan kenar temiz, alt kenar dolu, yüz merkezi ten üstünde', () => {
    names.forEach((n, i) => {
      const s = shot(NURI_FIGURE_FRAMES[n]);
      expect([s.w, s.h], n).toEqual([NURI_FIGURE_W, NURI_FIGURE_H]);
      opaque(s, n);
      for (let x = 0; x < s.w; x++) expect(EDGE, n).toContain(s.at(x, 0));
      for (let y = 0; y < s.h - 8; y++)
        for (const c of [s.at(0, y), s.at(s.w - 1, y)]) expect(EDGE, `${n} y${y}`).toContain(c);
      expect(s.at(52, s.h - 1), n).not.toBeNull();
      const [fx, fy] = NURI_FIGURE_FACE[i];
      expect(['#eab288', '#fbd0a6', '#cc8a62', '#ffe8cc'], `${n} yüz`).toContain(
        s.at(Math.round(fx), Math.round(fy) + 7),
      );
    });
  });

  it('gül boss sahnesinde: telefon karelerinde yok, imza ve sözde var', () => {
    const red = (i: number) =>
      count(shot(NURI_FIGURE_FRAMES[`nurif_${i}`]), ['#d63a52', '#b0283f', '#8a1c30']);
    for (const i of NURI_FIGURE_USE.listen) expect(red(i), `dinleme ${i}`).toBe(0);
    for (const i of [0, 3, 4, ...NURI_FIGURE_USE.talk]) expect(red(i), `gül ${i}`).toBeGreaterThan(60);
  });
});
