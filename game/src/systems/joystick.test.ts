import { describe, expect, it } from 'vitest';
import { JOY, joyDrag, joySmooth, joyVec, type Joy } from './joystick';

const at = (dx: number, dy: number): Joy => ({ ox: 100, oy: 200, x: 100 + dx, y: 200 + dy });
const len = (v: { x: number; y: number }) => Math.hypot(v.x, v.y);

describe('joystick eşikleri', () => {
  it('ölü bölge 4 px, tam hız 22 px (eskiden 6 / 44)', () => {
    expect(JOY.dead).toBe(4);
    expect(JOY.full).toBe(22);
    expect(len(joyVec(at(4, 0)))).toBe(0);
    expect(len(joyVec(at(3, 2)))).toBe(0);
    expect(len(joyVec(at(22, 0)))).toBeCloseTo(1);
    expect(len(joyVec(at(0, -60)))).toBeCloseTo(1);
    // eşikten doğrusal: sıçrama yok, yarı yolda yarı hız
    expect(len(joyVec(at(4.01, 0)))).toBeLessThan(0.01);
    expect(len(joyVec(at(13, 0)))).toBeCloseTo(0.5);
  });
  it('yön korunur; parmak yoksa, NaN ya da merkezdeyse 0', () => {
    const v = joyVec(at(-30, 0));
    expect(v.x).toBeCloseTo(-1);
    expect(v.y).toBeCloseTo(0);
    expect(joyVec(null)).toEqual({ x: 0, y: 0 });
    expect(joyVec(at(NaN, 5))).toEqual({ x: 0, y: 0 });
    expect(joyVec(at(0, 0))).toEqual({ x: 0, y: 0 });
  });
});

describe('joystick merkez takibi', () => {
  it('parmak 22 px içinde merkez yerinde kalır', () => {
    const j = at(0, 0);
    joyDrag(j, 115, 210);
    expect([j.ox, j.oy]).toEqual([100, 200]);
  });
  it('dışarı çıkınca merkez parmağın 22 px arkasına çekilir', () => {
    const j = at(0, 0);
    joyDrag(j, 250, 200);
    expect(j.ox).toBeCloseTo(228);
    expect(j.oy).toBeCloseTo(200);
    expect(Math.hypot(j.x - j.ox, j.y - j.oy)).toBeCloseTo(JOY.full);
  });
  it('ters yöne dönmek kısa hareket: uzağa kaçmış parmak 44 px geri gelince tam ters hız', () => {
    const j = at(0, 0);
    for (let x = 100; x <= 400; x += 10) joyDrag(j, x, 200); // sağa 300 px sürükle
    expect(joyVec(j).x).toBeCloseTo(1);
    joyDrag(j, 400 - 2 * JOY.full, 200);
    expect(joyVec(j).x).toBeCloseTo(-1);
  });
  it('NaN konum yok sayılır (joystick bozulmaz)', () => {
    const j = at(10, 0);
    joyDrag(j, NaN, 5);
    expect(j).toEqual(at(10, 0));
  });
});

describe('joystick yumuşatma', () => {
  const dt = 1 / 60;
  it('kalkış ve duruş anında: gecikme yok', () => {
    expect(joySmooth({ x: 0, y: 0 }, { x: 1, y: 0 }, dt)).toEqual({ x: 1, y: 0 });
    expect(joySmooth({ x: 1, y: 0 }, { x: 0, y: 0 }, dt)).toEqual({ x: 0, y: 0 });
  });
  it('yürürken yön değişimi birkaç karede biter (tek karede ters dönmez, ~0,1 sn içinde oturur)', () => {
    let v = { x: 1, y: 0 };
    v = joySmooth(v, { x: -1, y: 0 }, dt);
    expect(v.x).toBeGreaterThan(-0.5);
    expect(v.x).toBeLessThan(0.5);
    for (let i = 0; i < 5; i++) v = joySmooth(v, { x: -1, y: 0 }, dt);
    expect(v.x).toBeLessThan(-0.95);
  });
  it('dt 0 / NaN hedefe doğrudan geçer', () => {
    expect(joySmooth({ x: 1, y: 0 }, { x: 0, y: 1 }, 0)).toEqual({ x: 0, y: 1 });
    expect(joySmooth({ x: NaN, y: 0 }, { x: 0, y: 1 }, dt)).toEqual({ x: 0, y: 1 });
  });
});
