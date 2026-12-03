import { describe, expect, it } from 'vitest';
import { OpeningV3, V3_MIN_H, V3_MIN_W, V3_T, openingTimeline, pinarAct, v3Layout } from './opening-v3';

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
  it('Pınar oyunculuğu (FO3): her vuruş ayrı poz; sonra kalkar ve kameraya koşar (ölçek 1 → 2 → 3)', () => {
    const t = 500; // göz kırpma / nefes yok
    const at = (ms: number) => pinarAct(ms, t);
    expect(pinarAct(undefined, t).seat).toMatchObject({
      eyes: 'open',
      latte: 'rest',
      hand: 'knee',
      legs: 'cross',
    });
    expect(at(V3_T.ok + 150).seat).toMatchObject({ latte: 'sip', eyes: 'closed' });
    expect(at(V3_T.dark + 600).seat).toMatchObject({ eyes: 'up', latte: 'mid', brows: 1 });
    expect(at(V3_T.bolt1 - 150).seat).toMatchObject({ hand: 'visor', latte: 'chest', eyes: 'squint' });
    const flinch = at(V3_T.bolt1 + 40);
    expect(flinch.seat).toMatchObject({ eyes: 'wide', mouth: 'o', hand: 'head', rim: -1 });
    expect(flinch.jolt).toBe(1);
    expect(at(V3_T.bolt2 + 260).seat).toMatchObject({ eyes: 'half', brows: 3, mouth: 'tight', hand: 'knee' });
    expect(at(V3_T.bolt2 + 650).seat).toMatchObject({ eyes: 'closed', mouth: 'sigh' });
    expect(at(V3_T.stand + 40).seat?.legs).toBe('open');
    expect(at(V3_T.stand + 150).stand).toBe('bend');
    const ks = [V3_T.run + 50, V3_T.run + 1100, V3_T.end - 50].map((ms) => at(ms).k);
    expect(ks).toEqual([1, 2, 3]);
    expect(at(V3_T.run + 30).splash).toBeTruthy();
    // bekleme canlı: göz kırpar, nefes alır
    expect(pinarAct(undefined, 3700 * 3 + 50).seat?.eyes).toBe('closed');
    expect(pinarAct(undefined, 2000).seat?.head).toBe(1);
    // çizelge toplam süresi: koşu dahil < 7 sn
    expect(V3_T.end).toBeLessThan(7000);
    expect(openingTimeline(V3_T.run).act).toBe(V3_T.run);
  });
  it('koşu ve oyunculuk kareleri çizilir, kare önbelleği sınırlı kalır', () => {
    const sc = new OpeningV3(201, 437);
    for (let ms = 0; ms <= V3_T.end; ms += 50) {
      const d = sc.render({ t: 2000 + ms, ...openingTimeline(ms) });
      expect(d[3]).toBe(255);
    }
    expect((sc as unknown as { figs: Map<string, unknown> }).figs.size).toBeLessThanOrEqual(48);
  });
});
