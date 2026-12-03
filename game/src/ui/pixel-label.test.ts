import { describe, expect, it } from 'vitest';
import { binarize } from './pixel-label';

describe('pixel-label: ikili piksel + 1 px düşen gölge', () => {
  it('alfa ≥ 128 dolgu, altı saydam; dolgunun sağ-altı gölge', () => {
    // 3×3, ortada sol üstte tek dolu piksel (alfa 200), yanında yarı saydam (alfa 60)
    const px = new Uint8ClampedArray(3 * 3 * 4);
    px[3] = 200;
    px[7] = 60;
    binarize(px, 3, 3, [230, 180, 34], [18, 16, 25]);
    const a = (x: number, y: number) => px[(y * 3 + x) * 4 + 3],
      r = (x: number, y: number) => px[(y * 3 + x) * 4];
    expect([a(0, 0), r(0, 0)]).toEqual([255, 230]);
    expect(a(1, 0)).toBe(0); // kenar yumuşatması atılır
    expect([a(1, 1), r(1, 1)]).toEqual([255, 18]); // gölge
    expect(a(2, 2)).toBe(0);
  });
});
