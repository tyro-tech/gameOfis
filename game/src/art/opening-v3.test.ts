import { describe, expect, it } from 'vitest';
import { OpeningV3, V3_MIN_H, V3_MIN_W, V3_T, openingTimeline, v3Layout } from './opening-v3';

describe('açılış v3 sahnesi', () => {
  it('yerleşim: figür, okuyucu ve başlık penceresi sahnenin içinde (telefon dikey + PC yatay)', () => {
    for (const [W, H] of [
      [201, 437],
      [427, 267],
      [320, 200],
    ]) {
      const L = v3Layout(W, H);
      expect(L.reader.x).toBeGreaterThan(L.cx);
      expect(L.reader.x + L.reader.w).toBeLessThanOrEqual(L.W);
      expect(L.reader.y + L.reader.h).toBeLessThanOrEqual(L.H);
      expect(L.feetY).toBeLessThan(L.H);
      expect(L.feetY - 128).toBeGreaterThan(0);
      expect(L.title.y).toBeGreaterThanOrEqual(0);
      expect(L.cardFrom.y).toBeLessThan(L.H);
    }
    expect(v3Layout(10, 10)).toMatchObject({ W: V3_MIN_W, H: V3_MIN_H });
  });
  it('kare: tam opak, aynı durum aynı kareyi verir; fırtına güneşliden koyudur', () => {
    const sc = new OpeningV3(201, 260);
    const sum = (d: Uint8ClampedArray) => {
      let s = 0,
        clear = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] !== 255) clear++;
        s += d[i] + d[i + 1] + d[i + 2];
      }
      expect(clear).toBe(0);
      return s;
    };
    const sun = sum(sc.render({ t: 500 }));
    expect(sum(sc.render({ t: 500 }))).toBe(sun);
    const storm = sum(sc.render({ t: 500, storm: 1, rain: 1 }));
    expect(storm).toBeLessThan(sun * 0.7);
    expect(
      sum(sc.render({ t: 500, storm: 1, rain: 1, flash: 1, bolt: { seed: 5, dx: -34, age: 0.1 } })),
    ).toBeGreaterThan(storm);
  });
  it('zaman çizelgesi: kart → tarama → yeşil onay → karanlık → şimşek → yağmur', () => {
    expect(openingTimeline(-1)).toEqual({ led: 'idle' });
    expect(openingTimeline(100)).toMatchObject({ led: 'idle', storm: 0 });
    expect(openingTimeline(V3_T.reach + 100).led).toBe('scan');
    const ok = openingTimeline(V3_T.ok + 300);
    expect(ok.led).toBe('ok');
    expect(ok.gate).toBe(1);
    expect(ok.storm).toBe(0);
    const b = openingTimeline(V3_T.bolt1 + 20);
    expect(b.storm).toBe(1);
    expect(b.flash).toBe(1);
    expect(b.bolt).toBeTruthy();
    const end = openingTimeline(V3_T.end);
    expect(end).toMatchObject({ storm: 1, rain: 1, led: 'ok' });
    expect(end.card).toBeUndefined();
    expect(end.bolt).toBeUndefined();
  });
});
