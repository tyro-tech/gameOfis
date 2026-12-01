import { describe, expect, it } from 'vitest';
import { PD, WD } from '../data';
import { numParts, pasMul } from './card-num';

describe('pasMul (recompute ile aynı sayı)', () => {
  it('eski sabitlerle birebir', () => {
    expect(pasMul('espresso', 2)).toBeCloseTo(Math.pow(0.92, 2));
    expect(pasMul('ayakkabi', 3)).toBeCloseTo(1.3);
    expect(pasMul('linkedin', 1)).toBeCloseTo(1.35);
    expect(pasMul('monitor', 2)).toBeCloseTo(1.24);
    expect(pasMul('terfi', 5)).toBeCloseTo(1.6);
    expect(PD.tepsi.num.per).toBe(0.3);
    expect(pasMul('yok', 3)).toBe(1);
    expect(pasMul('terfi', 0)).toBe(1);
  });
  it('her pasifin sayısı var', () => {
    for (const [id, p] of Object.entries(PD)) expect(p.num, id).toBeTruthy();
  });
});

describe('kart sayı çipi', () => {
  it('pasif: SV1 tek parça, sonra toplam', () => {
    expect(numParts({ kind: 'p', id: 'terfi', lv: 0 })).toEqual(['+%12']);
    expect(numParts({ kind: 'p', id: 'terfi', lv: 2 })).toEqual(['+%12 → toplam +%36']);
    expect(numParts({ kind: 'p', id: 'espresso', lv: 2 })).toEqual(['−%8 → toplam −%22']);
    expect(numParts({ kind: 'p', id: 'tepsi', lv: 2 })).toEqual(['+0,3/sn → toplam 0,9/sn']);
  });
  it('silah: hasar oku + yüzde, alan değişirse ikinci parça', () => {
    const d = WD.kart;
    expect(numParts({ kind: 'w', id: 'kart', lv: 0 })).toEqual([`Hasar ${d.dmg[0]}`]);
    const p = numParts({ kind: 'w', id: 'kart', lv: 1 });
    expect(p[0]).toBe(
      `Hasar ${d.dmg[0]} → ${d.dmg[1]} (+%${Math.round(((d.dmg[1] - d.dmg[0]) / d.dmg[0]) * 100)})`,
    );
    expect(p[1]).toBe(`Alan ${d.r![0]} → ${d.r![1]}`);
    expect(numParts({ kind: 'w', id: 'atas', lv: 1 })).toHaveLength(1); // alan yok
  });
  it('evrim: temel silahın seviyesindeki hasar → evrim hasarı', () => {
    expect(numParts({ kind: 'evo', id: 'vipkart', from: 'kart' }, { kart: 4 })).toEqual([
      `Hasar ${WD.kart.dmg[3]} → ${WD.vipkart.dmg[0]}`,
    ]);
  });
  it('özel hak ve iyileştirmede sayı yok', () => {
    expect(numParts({ kind: 'perk', id: 'x', lv: 0 })).toEqual([]);
    expect(numParts({ kind: 'heal', amt: 40 })).toEqual([]);
  });
  it('yalnız renk değil: her çipte rakam var', () => {
    for (const id of Object.keys(PD))
      for (const lv of [0, 1, 4]) for (const s of numParts({ kind: 'p', id, lv })) expect(s).toMatch(/\d/);
  });
});
