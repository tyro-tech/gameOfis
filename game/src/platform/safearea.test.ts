import { describe, expect, it } from 'vitest';
import { parseSa } from './safearea';

describe('?sa= güvenli alan taklidi', () => {
  it('üst,alt (bugünkü biçim) yanlar 0', () => {
    expect(parseSa('47,34')).toEqual({ top: 47, bottom: 34, left: 0, right: 0 });
  });
  it('üst,alt,sol,sağ: yatay çentik', () => {
    expect(parseSa('0,21,47,47')).toEqual({ top: 0, bottom: 21, left: 47, right: 47 });
    expect(parseSa('0,21,47')).toEqual({ top: 0, bottom: 21, left: 47, right: 0 });
  });
  it('boş ya da bozuk değer', () => {
    expect(parseSa(null)).toBeNull();
    expect(parseSa('')).toBeNull();
    expect(parseSa('x,-5,,9')).toEqual({ top: 0, bottom: 0, left: 0, right: 9 });
  });
});
