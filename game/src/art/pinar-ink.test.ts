import { describe, expect, it } from 'vitest';
import { INK, INK_PAL, inkField, inkPortrait, inkSit, type InkFrame } from './pinar-ink';

const hex = (d: Uint8ClampedArray, i: number) =>
  '#' + [0, 1, 2].map((q) => d[i + q].toString(16).padStart(2, '0')).join('');
const at = (f: InkFrame, x: number, y: number) => {
  const d = f.pixels(),
    i = (y * f.w + x) * 4;
  return x < 0 || y < 0 || x >= f.w || y >= f.h || !d[i + 3] ? null : hex(d, i);
};
const rows = (f: InkFrame) => {
  const on: number[] = [];
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (at(f, x, y)) on.push(y);
  return [Math.min(...on), Math.max(...on)];
};
const FRAMES: [string, () => InkFrame, number, number][] = [
  ['portre 1', () => inkPortrait(1), 120, 92],
  ['portre 2', () => inkPortrait(2), 240, 184],
  ['park', inkSit, 72, 128],
  ['saha', inkField, 64, 60],
];

describe('mürekkep Pınar (ilk örnek)', () => {
  it.each(FRAMES)('%s: tuval ölçüsü, yarı saydam piksel yok, renk sayısı sınırlı', (_, make, w, h) => {
    const f = make(),
      d = f.pixels(),
      seen = new Set<string>();
    expect([f.w, f.h, d.length]).toEqual([w, h, w * h * 4]);
    for (let i = 0; i < d.length; i += 4) {
      expect([0, 255]).toContain(d[i + 3]);
      if (d[i + 3]) seen.add(hex(d, i));
    }
    expect(seen.size).toBeLessThanOrEqual(50);
  });
  it.each(FRAMES)('%s: dış kenar hep mürekkep', (_, make) => {
    const f = make();
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        const c = at(f, x, y);
        if (!c || c === INK) continue;
        for (const [u, v] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          if (x + u >= 0 && y + v >= 0 && x + u < f.w && y + v < f.h)
            expect(at(f, x + u, y + v)).not.toBeNull();
      }
  });
  it('saha karesi bugünkü tuvalde durur: tepe y = 10, taban çizgisi y = 46 (altta yalnız mürekkep gölge)', () => {
    const f = inkField();
    expect(rows(f)).toEqual([10, 47]);
    for (let x = 0; x < f.w; x++) expect([null, INK]).toContain(at(f, x, 46));
  });
  it('sahada kulaklık yok, latte ve telefon var', () => {
    const f = inkField(),
      d = f.pixels(),
      n = (c: string) => {
        let q = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] && hex(d, i) === c) q++;
        return q;
      };
    expect(n(INK_PAL.cush)).toBe(0);
    expect(n(INK_PAL.coffee) + n(INK_PAL.latte) + n(INK_PAL.cream)).toBeGreaterThan(20);
    expect(n(INK_PAL.pink)).toBeGreaterThan(6);
  });
});
