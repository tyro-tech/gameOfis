import { describe, expect, it } from 'vitest';
import { dramatize, hexRgb } from './portrait';

/** 5×5 tuval, ortada 3×3 opak blok: [üst satır açık renk (göz), diğerleri ten rengi], çevresi boş. */
function sample() {
  const w = 5,
    h = 5,
    d = new Uint8ClampedArray(w * h * 4);
  for (let y = 1; y <= 3; y++)
    for (let x = 1; x <= 3; x++) {
      const i = (y * w + x) * 4;
      const eye = y === 1;
      d.set(eye ? [240, 240, 240, 255] : [200, 160, 120, 255], i);
    }
  return { d, w, h };
}
const px = (d: Uint8ClampedArray, w: number, x: number, y: number) =>
  Array.from(d.slice((y * w + x) * 4, (y * w + x) * 4 + 4));

describe('dramatize', () => {
  it('boş komşuya hale, sağ/alt kenara boss rengi, gözlere sarı ışık verir', () => {
    const { d, w, h } = sample(),
      rim = hexRgb('#ff5d73');
    dramatize(d, w, h, rim);
    // sol üst köşenin solundaki boş piksel → yarı saydam hale
    expect(px(d, w, 0, 2)).toEqual([...rim, 120]);
    // köşe pikseli (0,0) opak komşusu yok → boş kalır
    expect(px(d, w, 0, 0)[3]).toBe(0);
    // sağ kenar (3,2): kenar ışığı (boss rengi + 70)
    expect(px(d, w, 3, 2).slice(0, 3)).toEqual([255, 163, 185]);
    // üst satır iç piksel (1,1)/(2,1): göz → sarı
    expect(px(d, w, 2, 1).slice(0, 3)).toEqual([255, 225, 77]);
    // iç ten pikseli (2,2): koyu kırmızıya döner (kırmızı > yeşil, mavi)
    const [r, g, b, a] = px(d, w, 2, 2);
    expect(a).toBe(255);
    expect(r).toBeGreaterThan(g * 2);
    expect(r).toBeGreaterThan(b);
  });

  it('büyük beyaz alanı göz saymaz (Bedo gövdesi)', () => {
    const w = 8,
      h = 8,
      d = new Uint8ClampedArray(w * h * 4);
    for (let y = 1; y <= 6; y++) for (let x = 1; x <= 6; x++) d.set([245, 245, 245, 255], (y * w + x) * 4);
    dramatize(d, w, h, hexRgb('#5bd6ff'));
    // iç piksel (3,2): üst yarıda ve beyaz ama küme 36 px → sarı değil, koyulaşmış
    expect(px(d, w, 3, 2).slice(0, 3)).not.toEqual([255, 225, 77]);
    expect(px(d, w, 3, 2)[1]).toBeLessThan(140); // 245 → belirgin koyu
  });
});
