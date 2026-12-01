import { describe, expect, it } from 'vitest';
import { FAZ2, PD, TRADE, UPG, UPG_F2, WD } from '../data';
import TAGS_ from '../data/tags.json';
import { deptHit, deptKill, faz2On, LunchClock, runPay, newRun, tradeMul, capHeal } from './faz2';
import { cardKey, noteOffer, pendingMod, type Loadout } from './progression';
import { Save } from './save';

describe('Faz 2 kapı (metin kuralı)', () => {
  it('bayrak: onay ya da ?faz2', () => {
    expect(FAZ2.approved).toBe(false);
    expect(faz2On('')).toBe(false);
    expect(faz2On('?test')).toBe(false);
    expect(faz2On('?test&faz2')).toBe(true);
    expect(faz2On('', { ...FAZ2, approved: true })).toBe(true);
  });
  it('onaysızken veride ad/desc yok', () => {
    if (FAZ2.approved) return;
    for (const t of Object.values(TRADE)) expect(t.name ?? t.desc).toBeUndefined();
    for (const u of Object.values(UPG_F2)) expect(u.name ?? u.desc).toBeUndefined();
    for (const w of Object.values(WD))
      for (const b of Object.values(w.mods ?? {})) expect(b.name ?? b.desc).toBeUndefined();
    for (const t of Object.values(TAGS_ as Record<string, { bonus?: { name?: string; desc?: string } }>))
      expect(t.bonus?.name ?? t.bonus?.desc).toBeUndefined();
  });
  it('eski tablolar bugünkü gibi: PD 6 düz pasif, UPG 8 kalem', () => {
    expect(Object.keys(PD)).toHaveLength(6);
    expect(Object.keys(TRADE)).toEqual(['mesai', 'acikkapi', 'multitask', 'odak', 'kosu']);
    expect(Object.keys(UPG)).toHaveLength(8);
    expect(Object.keys(UPG_F2)).toEqual(['kapsam', 'atla']);
  });
  it('eski kayıt: yeni Özlük kalemleri 0, fiyat 150 / 100', () => {
    expect(Save.up('kapsam')).toBe(0);
    expect(Save.cost('kapsam')).toBe(150);
    expect(Save.cost('atla')).toBe(100);
    expect(Save.cost('yok')).toBe(Infinity);
  });
});

describe('R8 takaslı çarpan', () => {
  it('Fazla Mesai sv3: hasar ×1,45, can ×0,76; takaslı yoksa 1', () => {
    expect(tradeMul({}, 'dmg')).toBe(1);
    expect(tradeMul({ mesai: 3 }, 'dmg')).toBeCloseTo(1.45);
    expect(tradeMul({ mesai: 3 }, 'hp')).toBeCloseTo(0.76);
    expect(tradeMul({ multitask: 3 }, 'cd')).toBeCloseTo(0.73);
    expect(tradeMul({ terfi: 3 }, 'dmg')).toBe(1);
  });
});

describe('R9 departman', () => {
  it('bonus yoksa çarpan 1 ve RNG tüketmez', () => {
    let n = 0;
    expect(deptHit({}, 'atas', false, () => (n++, 0)).mul).toBe(1);
    expect(n).toBe(0);
  });
  it('Kırtasiye +%20 + sersem; İdari boss +%25; iki etiket çarpımsal', () => {
    const h = deptHit({ kirtasiye: 1 }, 'atas', false, () => 0);
    expect(h.mul).toBeCloseTo(1.2);
    expect(h.stun).toBe(0.3);
    expect(deptHit({ idari: 1 }, 'faks', true, () => 0).mul).toBeCloseTo(1.25);
    expect(deptHit({ kirtasiye: 1, idari: 1 }, 'kase', false, () => 1).mul).toBeCloseTo(1.2 * 1.15);
  });
  it('Ağ XP +%25, İkram can saniyede en çok 3', () => {
    expect(deptKill({ ag: 1 }, 'kart').xp).toBeCloseTo(1.25);
    const st = { sec: -1, got: 0 };
    let g = 0;
    for (let i = 0; i < 10; i++) g += capHeal(st, 5.5, deptKill({ ikram: 1 }, 'latte').heal);
    expect(g).toBe(3);
    expect(capHeal(st, 6.1, 0.5)).toBe(0.5);
  });
});

describe('R10 Tadil bekleyeni', () => {
  it('sv3 + mods → bekler; teklif 3 kez sonra düşer; dal alınca bitmez', () => {
    const l: Loadout = { w: { atas: 3, latte: 4 }, pas: {}, mod: {}, modOff: {} };
    expect(pendingMod(l)).toBe('latte');
    l.mod!.latte = 'a';
    expect(pendingMod(l)).toBe('atas');
    for (let i = 0; i < 3; i++)
      noteOffer(l, [
        { kind: 'mod', id: 'atas', br: 'a' },
        { kind: 'mod', id: 'atas', br: 'b' },
      ]);
    expect(pendingMod(l)).toBeNull();
    expect(cardKey({ kind: 'mod', id: 'atas', br: 'b' })).toBe('mod:atas:b');
  });
});

describe('R12 Öğle Arası saati', () => {
  it('12:30 bir kez; kapalıyken hiç', () => {
    expect(new LunchClock(false).tick(400, 1, false, false)).toBe(false);
    const c = new LunchClock(true);
    expect(c.tick(349, 1, false, false)).toBe(false);
    expect(c.tick(351, 1, false, true)).toBe(false);
    expect(c.tick(352, 2, false, false)).toBe(true);
    expect(c.tick(353, 3, false, false)).toBe(false);
  });
  it('boss varken bekler, devrilince 2 sn sonra; 450 geçerse yok', () => {
    const c = new LunchClock(true);
    expect(c.tick(360, 10, true, false)).toBe(false);
    expect(c.tick(370, 20, false, false)).toBe(false);
    expect(c.tick(371, 22.1, false, false)).toBe(true);
    const d = new LunchClock(true);
    expect(d.tick(460, 1, false, false)).toBe(false);
    expect(d.done).toBe(true);
  });
  it('prim payı: 2 atlama + inme = %21', () => {
    const r = newRun(true);
    r.skips = 2;
    r.lunchPick = 'skip';
    expect(runPay(r)).toBeCloseTo(0.21);
    expect(runPay(newRun(false))).toBe(0);
  });
});
