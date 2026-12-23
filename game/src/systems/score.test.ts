import { describe, expect, it } from 'vitest';
import { CROWD, LOW, Mood, SECTION, levels } from './score';
import { BAR, LAYERS, LAYER_BARS, foldTail, layerNotes } from './score-synth';

const st = (o: Partial<{ boss: boolean; choosing: boolean; hp: number; foes: number }> = {}) => ({
  boss: false,
  choosing: false,
  hp: 1,
  foes: 0,
  ...o,
});

describe('Mood: müzik sahneyi izler, zıplamaz', () => {
  it('kalabalık eşiği histerezisli, en az `hold` sn kalır', () => {
    const m = new Mood();
    expect(m.tick(st({ foes: 10 }), 0).name).toBe('calm');
    expect(m.tick(st({ foes: CROWD.on }), 1).name).toBe('crowd');
    expect(m.tick(st({ foes: 5 }), 2).name).toBe('crowd'); // erken dönmez
    expect(m.tick(st({ foes: CROWD.off + 5 }), 20).name).toBe('crowd'); // iki eşik arası: olduğu gibi
    expect(m.tick(st({ foes: 5 }), 21).name).toBe('calm');
  });
  it('boss hemen girer, ölünce kalabalığa ya da sakine döner', () => {
    const m = new Mood();
    m.tick(st(), 0);
    expect(m.tick(st({ boss: true }), 0.1).name).toBe('boss');
    expect(m.tick(st({ foes: 100 }), 5).name).toBe('crowd');
    m.tick(st({ boss: true }), 6);
    expect(m.tick(st({ foes: 3 }), 7).name).toBe('calm');
  });
  it('can azaldı: girişi ve çıkışı ayrı eşik', () => {
    const m = new Mood();
    expect(m.tick(st({ hp: LOW.on - 0.01 }), 0).low).toBe(true);
    expect(m.tick(st({ hp: (LOW.on + LOW.off) / 2 }), 1).low).toBe(true);
    expect(m.tick(st({ hp: LOW.off + 0.01 }), 2).low).toBe(false);
  });
});

describe('levels', () => {
  const calm = { name: 'calm' as const, low: false };
  it('terfi kartında müzik kısılır ve boğuklaşır', () => {
    const a = levels(calm, false, 0),
      b = levels(calm, true, 0);
    expect(b.vol).toBeLessThan(a.vol);
    expect(b.cut).toBeLessThan(a.cut);
  });
  it('kalabalıkta davul artar, boss’ta ağır katman gelir ezgi susar', () => {
    expect(levels({ name: 'crowd', low: false }, false, 0).gain.drum).toBeGreaterThan(
      levels(calm, false, 0).gain.drum,
    );
    const b = levels({ name: 'boss', low: false }, false, 0).gain;
    expect([b.heavy, b.lead, b.lead2]).toEqual([1, 0, 0]);
  });
  it('can azalınca kalp atar', () => {
    expect(levels(calm, false, 0).gain.heart).toBe(0);
    expect(levels({ name: 'calm', low: true }, false, 0).gain.heart).toBe(1);
  });
  it('iki ezgi aynı anda çalmaz; her dört bölümde nefes var', () => {
    for (const s of SECTION) expect(s.lead * s.lead2).toBe(0);
    expect(SECTION.some((s) => !s.lead && !s.lead2)).toBe(true);
  });
});

describe('katmanlar', () => {
  it('her katmanın notası var, döngü içinde başlar, duyulur aralıkta', () => {
    for (const k of LAYERS) {
      const N = layerNotes(k);
      expect(N.length, k).toBeGreaterThan(0);
      for (const n of N) {
        expect(n.at!, k).toBeLessThan(LAYER_BARS[k] * BAR);
        expect(n.at! + n.d, k).toBeLessThan(LAYER_BARS[k] * BAR + 0.6);
        expect(n.f, k).toBeGreaterThan(38);
        expect(n.f, k).toBeLessThan(9000);
      }
    }
  });
  it('döngü kuyruğu başa eklenir', () => {
    expect([...foldTail(new Float32Array([1, 2, 3, 4, 5]), 3)]).toEqual([5, 7, 3]);
  });
});
