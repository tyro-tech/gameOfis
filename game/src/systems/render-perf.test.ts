import { describe, expect, it } from 'vitest';
import { CULL_PAD, blockSeen, ellipseMask } from './render-perf';

const view = (x: number, y: number, w: number, h: number) => ({ x, y, right: x + w, bottom: y + h });
const B = { x: 320, y: 320, w: 320, h: 320 };

describe('blockSeen (kat bloğu ayıklaması)', () => {
  it('görüşle kesişen blok görünür', () => {
    expect(blockSeen(B, view(400, 400, 134, 290))).toBe(true);
    expect(blockSeen(B, view(0, 0, 1000, 1000))).toBe(true); // görüş bloğu kaplar
  });
  it('taşma payı içinde kalan blok hâlâ görünür (duvar/ışık taşması kesilmesin)', () => {
    // görüşün sağ kenarı bloğun solundan CULL_PAD - 1 uzakta
    expect(blockSeen(B, view(B.x - CULL_PAD + 1 - 134, 400, 134, 290))).toBe(true);
    expect(blockSeen(B, view(400, B.y + B.h + CULL_PAD - 1, 134, 290))).toBe(true);
  });
  it('pay dışındaki blok çizilmez, dört yönde', () => {
    expect(blockSeen(B, view(B.x - CULL_PAD - 134, 400, 134, 290))).toBe(false); // solda
    expect(blockSeen(B, view(B.x + B.w + CULL_PAD, 400, 134, 290))).toBe(false); // sağda
    expect(blockSeen(B, view(400, B.y - CULL_PAD - 290, 134, 290))).toBe(false); // üstte
    expect(blockSeen(B, view(400, B.y + B.h + CULL_PAD, 134, 290))).toBe(false); // altta
  });
  it('NaN görüş bloğu gizler (çökmez)', () => {
    expect(blockSeen(B, view(NaN, NaN, 10, 10))).toBe(false);
  });
});

describe('ellipseMask (gölge dokusu)', () => {
  it('merkez dolu, köşeler boş, yatay/dikey simetrik', () => {
    const w = 160,
      h = 40,
      m = ellipseMask(w, h);
    expect(m[(h / 2) * w + w / 2]).toBe(1);
    for (const [x, y] of [
      [0, 0],
      [w - 1, 0],
      [0, h - 1],
      [w - 1, h - 1],
    ])
      expect(m[y * w + x]).toBe(0);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        expect(m[y * w + x]).toBe(m[y * w + (w - 1 - x)]);
        expect(m[y * w + x]).toBe(m[(h - 1 - y) * w + x]);
      }
  });
  it('dolu alan elips alanına yakın (π·w·h/4, %2)', () => {
    const w = 160,
      h = 40,
      n = ellipseMask(w, h).reduce((a, b) => a + b, 0);
    expect(Math.abs(n - (Math.PI * w * h) / 4) / ((Math.PI * w * h) / 4)).toBeLessThan(0.02);
  });
  it('orta satır ve sütun kenara dek dolu', () => {
    const w = 160,
      h = 40,
      m = ellipseMask(w, h);
    expect(m[(h / 2) * w]).toBe(1);
    expect(m[(h / 2) * w + w - 1]).toBe(1);
    expect(m[w / 2]).toBe(1);
  });
});
