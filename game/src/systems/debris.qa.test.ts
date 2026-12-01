import { describe, expect, it, vi } from 'vitest';
import { ALPHA, Debris, FADE, LIFE, MAX, type Painter } from './debris';

/**
 * QA regresyon (T6): yerde kalan kâğıt/leke havuzu. Temel davranış `debris.test.ts`'te; burada üst sınırın her
 * koşulda tutması (boss ×3, hiç çizilmeden, karışık), kare başına çizim bütçesi, deterministik üreteç, sönme
 * eğrisinin tekdüzeliği.
 */
const painter = () => {
  let rects = 0,
    styles = 0,
    bad = 0;
  const p: Painter = {
    fillStyle: (_c, a) => {
      styles++;
      if (a !== undefined && !(a >= 0 && a <= 1)) bad++;
      return p;
    },
    fillRect: (x, y, w, h) => {
      rects++;
      if (![x, y, w, h].every(Number.isFinite)) bad++;
      return p;
    },
  };
  return { p, rects: () => rects, styles: () => styles, bad: () => bad };
};

describe('Debris üst sınır', () => {
  it('çizim hiç çağrılmasa da en çok MAX (10 bin düşme, karışık normal/boss)', () => {
    const d = new Debris();
    for (let i = 0; i < 10000; i++) {
      d.drop(i, i, i % 7 === 0);
      expect(d.bits.length).toBeLessThanOrEqual(MAX);
    }
    expect(d.bits.length).toBe(MAX);
  });
  it('boss düşmesi havuz doluyken de sınırı aşmaz; en eski parçalar gider (sıra korunur)', () => {
    const d = new Debris();
    for (let i = 0; i < MAX; i++) d.drop(1000 + i, 0);
    d.drop(5000, 0, true);
    expect(d.bits.length).toBe(MAX);
    expect(d.bits[0].x).toBeGreaterThanOrEqual(1003 - 6);
    expect(d.bits[MAX - 1].x).toBeGreaterThan(4900);
  });
  it('çizimle araya giren düşmeler: parçalar süresi dolunca boşalır, havuz yeniden dolar, sınır sürer', () => {
    const d = new Debris(),
      { p } = painter();
    for (let f = 0; f < 600; f++) {
      d.drop(f, 0, f % 11 === 0);
      d.drop(f + 1, 0);
      d.draw(p, 1 / 60);
      expect(d.bits.length).toBeLessThanOrEqual(MAX);
    }
  });
  it('clear() hepsini siler ve sonrası normal çalışır', () => {
    const d = new Debris();
    for (let i = 0; i < 30; i++) d.drop(i, 0);
    d.clear();
    expect(d.bits.length).toBe(0);
    d.drop(1, 1);
    expect(d.bits.length).toBe(1);
  });
});

describe('Debris çizim bütçesi ve sönme', () => {
  it('kare başına en çok MAX × 3 fillRect ve MAX × 2 fillStyle (yeni draw call/doku yok: Graphics komutu)', () => {
    const d = new Debris(),
      c = painter();
    for (let i = 0; i < 500; i++) d.drop(i, 0, i % 5 === 0);
    d.draw(c.p, 0);
    expect(c.rects()).toBeLessThanOrEqual(MAX * 3);
    expect(c.styles()).toBeLessThanOrEqual(MAX * 2);
    expect(c.bad()).toBe(0);
  });
  it('alfa [0, ALPHA] aralığında, ömür boyunca azalmaz (tekdüze), ömür bitince 0', () => {
    const d = new Debris();
    d.drop(0, 0);
    const b = d.bits[0];
    let prev = Infinity;
    for (let t = 0; t <= b.T + 1; t += b.T / 100) {
      b.t = t;
      const a = Debris.alpha(b);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThanOrEqual(ALPHA + 1e-12);
      expect(a).toBeLessThanOrEqual(prev + 1e-12);
      prev = a;
    }
    b.t = b.T * (1 - FADE) - 0.01;
    expect(Debris.alpha(b)).toBeCloseTo(ALPHA, 5); // sönme son FADE kısmında başlar
    b.t = b.T;
    expect(Debris.alpha(b)).toBe(0);
  });
  it('dev dt (arka plandan dönüş) hepsini siler, çizmeden; dt 0 hiçbir şeyi silmez', () => {
    const d = new Debris(),
      c = painter();
    for (let i = 0; i < 20; i++) d.drop(i, 0);
    d.draw(c.p, 0);
    expect(d.bits.length).toBe(20);
    const r0 = c.rects();
    d.draw(c.p, 1e6);
    expect(d.bits.length).toBe(0);
    expect(c.rects()).toBe(r0);
  });
  it('yerinde süzme: boşluk/undefined kalmaz, kalanlar sırasını korur', () => {
    const d = new Debris(),
      { p } = painter();
    for (let i = 0; i < 10; i++) d.drop(i * 100, 0);
    d.bits[3].T = 0.1;
    d.bits[7].T = 0.1;
    const keep = d.bits.filter((_, i) => i !== 3 && i !== 7).map((b) => b.x);
    d.draw(p, 0.5);
    expect(d.bits.map((b) => b.x)).toEqual(keep);
    expect(d.bits.every(Boolean)).toBe(true);
  });
});

describe('Debris üretim', () => {
  it("Math.random kullanmaz (sim RNG'sine ve test tekrarına dokunmaz) ve aynı düşmeler = aynı parçalar", () => {
    const spy = vi.spyOn(Math, 'random');
    const a = new Debris(),
      b = new Debris();
    for (let i = 0; i < 50; i++) {
      a.drop(i * 3, i, i % 4 === 0);
      b.drop(i * 3, i, i % 4 === 0);
    }
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
    expect(a.bits).toEqual(b.bits);
  });
  it('konumlar tam sayı (pixel-snap), tür {0,1,2}, ömür LIFE aralığında, başlangıç t=0', () => {
    const d = new Debris();
    for (let i = 0; i < 200; i++) d.drop(i + 0.37, i * 0.61, i % 3 === 0);
    for (const b of d.bits) {
      expect(Number.isInteger(b.x) && Number.isInteger(b.y)).toBe(true);
      expect([0, 1, 2]).toContain(b.k);
      expect(b.T).toBeGreaterThanOrEqual(LIFE[0]);
      expect(b.T).toBeLessThanOrEqual(LIFE[1]);
      expect(b.t).toBe(0);
    }
  });
  it('düşme yeri sapması: normal ±4×±2 px, boss ±12×±5 px', () => {
    const d = new Debris();
    for (let i = 0; i < 100; i++) d.drop(100, 100);
    for (const b of d.bits) {
      expect(Math.abs(b.x - 100)).toBeLessThanOrEqual(4);
      expect(Math.abs(b.y - 100)).toBeLessThanOrEqual(2);
    }
    d.clear();
    for (let i = 0; i < 13; i++) d.drop(100, 100, true);
    for (const b of d.bits) {
      expect(Math.abs(b.x - 100)).toBeLessThanOrEqual(12);
      expect(Math.abs(b.y - 100)).toBeLessThanOrEqual(5);
    }
  });
});
