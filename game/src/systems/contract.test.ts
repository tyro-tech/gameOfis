import { describe, expect, it } from 'vitest';
import { F3_CONTRACT, F3_GOALS, WD, type ContractData } from '../data';
import {
  DEFAULT_CONTRACT,
  NO_CONTRACT,
  contractChips,
  contractFor,
  contractFx,
  contractLoadout,
  contractName,
  contractPayMul,
  setContract,
} from './contract';
import { F3_ITEMS, f3Gates, f3Loadout, f3Run } from './faz3-items';
import { payout, recordStats, type RunResult } from './meta';
import { remainingAfter, rollOptions, type CardOption, type Loadout } from './progression';
import { Rng } from './rng';
import { Save, emptyStats, type SaveData } from './save';

const ALL = new Set(Object.keys(WD));
const yes = () => true,
  no = () => false;

describe('R19 sözleşme verisi', () => {
  it('4 tip, Belirsiz varsayılan; her diğer tip bir R16 hedefiyle açılır; metin anahtarları dolu', () => {
    expect(F3_CONTRACT.types).toEqual(['belirsiz', 'proje', 'yari', 'danisman']);
    expect(F3_CONTRACT.approved).toBe(true); // Cenk onayı 2026-12-02: R19 canlıda
    for (const id of F3_CONTRACT.types) {
      expect(F3_CONTRACT.tune[id], id).toBeTruthy();
      expect(contractName(id).length, id).toBeGreaterThan(0);
      expect(contractName(id).length, id).toBeLessThanOrEqual(22); // UX §7
      if (id !== DEFAULT_CONTRACT)
        expect(
          F3_GOALS.goals.some((g) => g.unlock.contract === id),
          id,
        ).toBe(true);
    }
    for (const id of F3_CONTRACT.types)
      for (const c of contractChips(id)) expect(c.t.length).toBeLessThanOrEqual(18);
  });
  it('etkiler §6 / K15 sayılarıyla; Belirsiz ve bilinmeyen id bugünkü oyun', () => {
    expect(contractFx('belirsiz')).toEqual(NO_CONTRACT);
    expect(contractFx('yok')).toEqual(NO_CONTRACT);
    expect(contractFx(undefined)).toEqual(NO_CONTRACT);
    expect(contractFx('proje')).toMatchObject({ maxW: 1, wDmg: 1.6, pW: 1.5, pay: 1 });
    expect(contractFx('yari')).toMatchObject({ hp: 0.7, xp: 1.35, pay: 0.85 });
    expect(contractFx('danisman')).toMatchObject({ xpNeed: 1.5, picks: 2, pay: 0.6 });
    const bad: ContractData = {
      ...F3_CONTRACT,
      tune: { ...F3_CONTRACT.tune, proje: { wDmg: Number.NaN, picks: -2 } },
    };
    expect(contractFx('proje', bad)).toEqual(NO_CONTRACT);
  });
});

describe('R19 seçim ve kayıt', () => {
  it('kapı kapalı ya da Vaka → Belirsiz; kilitli ya da bozuk seçim → Belirsiz', () => {
    expect(contractFor({ contract: 'proje' }, { gate: false, open: yes })).toBe('belirsiz');
    expect(contractFor({ contract: 'proje' }, { gate: true, open: yes, daily: true })).toBe('belirsiz');
    expect(contractFor({ contract: 'proje' }, { gate: true, open: yes })).toBe('proje');
    expect(contractFor({ contract: 'proje' }, { gate: true, open: no })).toBe('belirsiz');
    expect(contractFor({ contract: 'xx' }, { gate: true, open: yes })).toBe('belirsiz');
    expect(contractFor({}, { gate: true, open: yes })).toBe('belirsiz');
  });
  it('setContract: açık tipe geçer, kilitliye geçmez, Belirsiz hep açık', () => {
    const sv: Pick<SaveData, 'contract'> = {};
    expect(setContract(sv, 'danisman', no)).toBe(false);
    expect(sv.contract).toBeUndefined();
    expect(setContract(sv, 'danisman', yes)).toBe(true);
    expect(sv.contract).toBe('danisman');
    expect(setContract(sv, 'belirsiz', no)).toBe(true);
    expect(setContract(sv, 'yok', yes)).toBe(false);
  });
  it('eski kayıt (alan yok) yüklenir: Belirsiz; alan sığ birleştirmeyle korunur', () => {
    Save.load({ seenTut: true, day: 3, runs: 4, wins: 3, up: { sigorta: 1 } });
    expect(Save.data.contract).toBeUndefined();
    expect(contractFor(Save.data, { gate: true, open: yes })).toBe('belirsiz');
    Save.load({ seenTut: true, day: 3, runs: 4, contract: 'yari', grade: { open: 1, pick: 1, best: {} } });
    expect(Save.data.contract).toBe('yari');
    expect(Save.data.runs).toBe(4);
    expect(contractFor(Save.data, { gate: true, open: yes })).toBe('yari');
  });
  it("Stats.contract kullanım sayacı; eski Stats'ta alan yok", () => {
    const sv = { stats: emptyStats() } as SaveData;
    const run: RunResult = {
      win: true,
      kills: 100,
      level: 5,
      t: 900,
      rule: 'sal',
      quick: true,
      contract: 'proje',
    };
    const pay = payout(run);
    recordStats(sv, run, pay);
    recordStats(sv, { ...run, contract: 'belirsiz' }, pay);
    recordStats(sv, { ...run, contract: undefined }, pay);
    expect(sv.stats!.contract).toEqual({ proje: 1, belirsiz: 1 });
  });
});

describe('R19 prim (K15)', () => {
  const run: RunResult = { win: true, kills: 240, level: 10, t: 900, rule: 'sal', quick: false, week: 2 };
  it('Danışman ×0,6, Yarı Zamanlı ×0,85, Belirsiz/Proje prim aynı; döküm satırı onaylı adla', () => {
    const b = payout(run);
    expect(payout({ ...run, contract: 'belirsiz' })).toEqual(b);
    expect(payout({ ...run, contract: 'proje' })).toEqual(b);
    const d = payout({ ...run, contract: 'danisman' });
    expect(d.mult).toBeCloseTo(b.mult * 0.6, 10);
    expect(d.why.join(' ')).toContain(contractName('danisman'));
    expect(payout({ ...run, contract: 'yari' }).mult).toBeCloseTo(b.mult * 0.85, 10);
  });
  it('Not primiyle çarpılır; çarpım en az ×0,5', () => {
    const g2 = payout({ ...run, grade: 2 }),
      d2 = payout({ ...run, grade: 2, contract: 'danisman' });
    expect(d2.mult).toBeCloseTo(g2.mult * 0.6, 10);
    expect(contractPayMul('danisman', 1)).toBe(0.6);
    const low: ContractData = { ...F3_CONTRACT, tune: { ...F3_CONTRACT.tune, danisman: { pay: 0.3 } } };
    expect(contractPayMul('danisman', 1, low)).toBe(0.5);
    expect(contractPayMul('danisman', 1.2, low) * 1.2).toBeCloseTo(0.5, 10);
    expect(contractPayMul('belirsiz', 1.3)).toBe(1);
  });
});

describe('R19 terfi kartı', () => {
  it('kapı kapalıyken sözleşme kart akışına ve prime girmez; açıkken Proje maxW + pW', () => {
    // kapı test içinde kapatılır (JSON'da açık); sevkiyattaki gate açık
    const off = f3Gates('', { ...F3_ITEMS, contract: { approved: false } }),
      on = { ...off, contract: true };
    expect(off.contract).toBe(false);
    expect(f3Gates('')).toEqual(on);
    expect(f3Loadout(off, contractFx('proje'))).toEqual(f3Loadout(off));
    expect(f3Run(off, 'danisman')).toEqual({});
    expect(f3Loadout(on, contractFx('proje'))).toMatchObject({ maxW: 1, pW: 1.5 });
    expect(f3Loadout(on, contractFx('belirsiz'))).toEqual(f3Loadout(off));
    expect(f3Run(on, 'yari')).toEqual({ contract: 'yari' });
    expect(contractLoadout(NO_CONTRACT)).toEqual({});
  });
  it('Proje Bazlı: yeni silah kartı hiç gelmez, pasif kartı daha sık', () => {
    let pasA = 0,
      pasB = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const base: Loadout = { w: { latte: 2 }, pas: {}, mod: {}, modOff: {} };
      const pj = rollOptions({ ...base, maxW: 1, pW: 1.5 }, new Rng(seed), ALL, 'pinar', { faz2: true });
      for (const c of pj) if (c.kind === 'w') expect(c.id, `#${seed}`).toBe('latte');
      pasB += pj.filter((c) => c.kind === 'p').length;
      pasA += rollOptions(base, new Rng(seed), ALL, 'pinar', { faz2: true }).filter(
        (c) => c.kind === 'p',
      ).length;
    }
    expect(pasB).toBeGreaterThan(pasA);
  });
  it('Danışman 2/2: kalan kartlar geçerli (seçilen, öbür Tadil dalı, evrimleşen silah, dolu slotta yeni silah düşer)', () => {
    const opts: CardOption[] = [
      { kind: 'mod', id: 'atas', br: 'a' },
      { kind: 'mod', id: 'atas', br: 'b' },
      { kind: 'w', id: 'cay', lv: 1 },
    ];
    const l: Loadout = { w: { atas: 3, cay: 1 }, pas: {}, mod: { atas: 'a' } };
    expect(remainingAfter(opts, opts[0], l)).toEqual([{ kind: 'w', id: 'cay', lv: 1 }]);
    const evo: CardOption[] = [
      { kind: 'evo', id: 'venti', from: 'latte' },
      { kind: 'w', id: 'latte', lv: 4 },
      { kind: 'p', id: 'espresso', lv: 1 },
    ];
    const le: Loadout = { w: { venti: 1 }, pas: { espresso: 1 } };
    expect(remainingAfter(evo, evo[0], le)).toEqual([{ kind: 'p', id: 'espresso', lv: 1 }]);
    const full: Loadout = { w: { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 }, pas: {} };
    const nw: CardOption[] = [
      { kind: 'w', id: 'f', lv: 0 },
      { kind: 'w', id: 'g', lv: 0 },
      { kind: 'heal', amt: 40 },
    ];
    expect(remainingAfter(nw, nw[0], full)).toEqual([{ kind: 'heal', amt: 40 }]);
  });
});
