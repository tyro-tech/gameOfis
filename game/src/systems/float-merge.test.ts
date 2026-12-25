import { describe, expect, it } from 'vitest';
import {
  CLEAR_GAP,
  MERGE_AGE,
  MERGE_BUSY,
  clearY,
  mergeNum,
  mergeTarget,
  type NumFloat,
} from './float-merge';

const N = (x: number, y: number, n: number, t = 0.7, k: 'num' | 'crit' = 'num', c = '#fff'): NumFloat => ({
  x,
  y,
  v: String(n),
  t,
  c,
  k,
  n,
});

describe('float-merge: hasar sayısı yığılmaz', () => {
  it('aynı yerde kısa pencerede çıkan sayılar tek sayıda toplanır', () => {
    // kahramanın dibinde beş vuruş (14 15 15 13 14): ekranda tek sayı
    const list: NumFloat[] = [];
    for (const [i, n] of [14, 15, 15, 13, 14].entries()) {
      const f = N(100 + (i % 3) * 3, 80 - i, n);
      const j = mergeTarget(list, f, 0.7);
      if (j >= 0) list[j] = mergeNum(list[j], f, 0.7);
      else list.push(f);
    }
    expect(list).toHaveLength(1);
    expect(list[0].v).toBe('71');
    expect(list[0].t).toBe(0.7);
  });
  it('kalabalık ekranda daha geniş alanda toplanır, boş ekranda dar', () => {
    const near = N(128, 80, 5),
      far = Array.from({ length: MERGE_BUSY - 1 }, (_, i) => N(1000 + i * 100, 80, 1));
    expect(mergeTarget([N(100, 80, 10)], near, 0.7)).toBe(-1);
    expect(mergeTarget([N(100, 80, 10), ...far], near, 0.7)).toBe(0);
    expect(mergeTarget([N(100, 80, 10), ...far], N(140, 80, 5), 0.7)).toBe(-1);
  });
  it('uzak, eski, başka tür ya da renkteki sayı birleşmez', () => {
    const list = [N(100, 80, 10)];
    expect(mergeTarget(list, N(160, 80, 5), 0.7)).toBe(-1);
    expect(mergeTarget([N(100, 80, 10, 0.7 - MERGE_AGE - 0.05)], N(100, 80, 5), 0.7)).toBe(-1);
    expect(mergeTarget(list, N(100, 80, 5, 0.7, 'crit'), 0.7)).toBe(-1);
    expect(mergeTarget(list, N(100, 80, 5, 0.7, 'num', '#8fb8ff'), 0.7)).toBe(-1);
    // bilgi yazısı ("+30 çay") hiç birleşmez
    expect(mergeTarget(list, { x: 100, y: 80, v: '+30 çay', t: 0.7, c: '#fff' }, 0.7)).toBe(-1);
  });
  it('kritik toplamı ünlemli kalır', () => {
    const a = N(0, 0, 20, 0.7, 'crit'),
      b = N(2, 1, 22, 0.7, 'crit');
    expect(mergeNum(a, b, 0.7).v).toBe('42!');
  });
});

describe('yazı çakışması (Mülakat: +₺ eşya satırına binmez)', () => {
  const T = (x: number, y: number, v = 'Sebil arızalı.'): NumFloat => ({ x, y, v, t: 1, c: '#e8e8e8' });
  it('yakın satır varsa bir satır üstüne; zincir halinde de', () => {
    expect(clearY([T(100, 74)], 100, 70)).toBe(74 - CLEAR_GAP);
    expect(clearY([T(100, 74), T(110, 74 - CLEAR_GAP)], 100, 70)).toBe(74 - 2 * CLEAR_GAP);
  });
  it('uzak satır, hasar sayısı ya da boş liste: y aynen', () => {
    expect(clearY([], 100, 70)).toBe(70);
    expect(clearY([T(300, 70)], 100, 70)).toBe(70);
    expect(clearY([T(100, 120)], 100, 70)).toBe(70);
    expect(clearY([N(100, 70, 12)], 100, 70)).toBe(70);
  });
});
