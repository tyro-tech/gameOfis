import { describe, expect, it } from 'vitest';
import { FlowField } from './flow-field';

/** x = 10 sütununda dikey duvar, tek kapı y = 0 hücresi. */
const wallWithDoor = {
  blocked: (gx: number, gy: number) => gx === 10 && gy !== 0,
};

describe('FlowField', () => {
  it('açık alanda doğrudan kovalar (toward null)', () => {
    const f = new FlowField({ blocked: () => false }, 20);
    f.update(8, 8, 0);
    const o = { x: 0, y: 0 };
    expect(f.toward(160, 100, o)).toBe(false);
    expect(f.distAt(8, 8)).toBe(0);
  });

  it('duvarın ardındaki düşman kapıya yönelir', () => {
    const f = new FlowField(wallWithDoor, 30);
    // oyuncu duvarın solunda (gx 5, gy 8), düşman sağında (gx 15, gy 8)
    f.update(5 * 16 + 8, 8 * 16 + 8, 0);
    const o = { x: 0, y: 0 };
    let x = 15 * 16 + 8,
      y = 8 * 16 + 8;
    expect(f.toward(x, y, o, 1)).toBe(true);
    expect(o.y).toBeLessThan(y); // kapı yukarıda
    // akışı izle: duvarı yalnız kapıdan (gy 0) geçer
    for (let s = 0; s < 60; s++) {
      if (!f.toward(x, y, o, 1)) break;
      const gx0 = Math.floor(x / 16);
      x = o.x;
      y = o.y;
      const gx1 = Math.floor(x / 16);
      if ((gx0 - 10) * (gx1 - 10) <= 0 && gx0 !== gx1) expect(Math.floor(y / 16)).toBe(0);
    }
    // kapı ağzına vardı; oradan yol kuş uçuşu açık (toward null → doğrudan kovala)
    expect(Math.floor(x / 16)).toBeLessThanOrEqual(10);
    expect(Math.floor(y / 16)).toBe(0);
  });

  it('yeniden hesap yalnız hücre değişince ve minDt sonra', () => {
    const f = new FlowField({ blocked: () => false }, 10, 16, 0.25);
    f.update(8, 8, 0);
    f.update(9, 9, 0.1);
    expect(f.builds).toBe(1);
    f.update(40, 8, 0.1);
    expect(f.builds).toBe(1);
    f.update(40, 8, 0.3);
    expect(f.builds).toBe(2);
  });

  it('NaN ve alan dışı güvenli', () => {
    const f = new FlowField({ blocked: () => false }, 5);
    const o = { x: 0, y: 0 };
    expect(f.toward(1, 1, o)).toBe(false); // kurulmadı
    expect(f.update(NaN, 0, 0)).toBe(false);
    f.update(0, 0, 0);
    expect(f.toward(NaN, 0, o)).toBe(false);
    expect(f.toward(9999, 9999, o)).toBe(false);
    expect(f.distAt(9999, 0)).toBe(Infinity);
  });

  it('kapalı oda: ulaşılamaz → null', () => {
    const box = { blocked: (gx: number, gy: number) => Math.max(Math.abs(gx - 20), Math.abs(gy)) === 3 };
    const f = new FlowField(box, 30);
    f.update(8, 8, 0);
    const o = { x: 0, y: 0 };
    expect(f.toward(20 * 16 + 8, 8, o)).toBe(false);
  });
});
