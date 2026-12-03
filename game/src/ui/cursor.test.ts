import { describe, expect, it } from 'vitest';
import { IDLE_MS, hideCursor } from './cursor';

describe('imleç gizleme', () => {
  it('yalnız oyun içinde, son girdi klavye ve fare 1,5 sn durgunken', () => {
    expect(hideCursor(10_000, 1_000, 2_000, true)).toBe(true);
    expect(hideCursor(1_000 + IDLE_MS - 1, 1_000, 2_000, true)).toBe(false); // fare yakın zamanda kıpırdadı
    expect(hideCursor(10_000, 3_000, 2_000, true)).toBe(false); // son girdi fare
    expect(hideCursor(10_000, 1_000, 2_000, false)).toBe(false); // katman / menü açık
  });
});
