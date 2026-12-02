import { describe, expect, it } from 'vitest';
import RAW from '../data/balance.json';
import { F3_CONTRACT, GRADE, xpNeed } from '../data';
import {
  BAL,
  balanceProblems,
  enemyHpMul,
  gemMul,
  paceOf,
  promoGap,
  spawnEaseMul,
  spawnGap,
  waveSize,
} from './balance';
import { PACE, weekScale } from './meta';
import { MOM, dayBias } from './momentum';
import { EVO_LV, EVO_OWN_W, MAX_WEAPONS, PERK_CHANCE } from './progression';
import { BOSSGATE } from './boss-gate';

describe('balance.json şeması', () => {
  it('beklenen her sayı alanı sonlu', () => {
    expect(balanceProblems(RAW)).toEqual([]);
  });
  it('bozuk/eksik alan raporlanır', () => {
    const bad = JSON.parse(JSON.stringify(RAW));
    bad.enemy.hpT = 'x';
    delete bad.pace.quick.xp;
    bad.grade.steps = [];
    expect(balanceProblems(bad)).toEqual(['pace.quick.xp', 'enemy.hpT', 'grade.steps']);
    expect(balanceProblems(null).length).toBeGreaterThan(10);
  });
  it('ease doğma yumuşatması 1e tamamlanır', () => {
    expect(BAL.ease.spawnFrom + BAL.ease.spawnUp).toBeCloseTo(1, 12);
  });
  it('Not sayıları ve metin aynı uzunlukta', () => {
    expect(BAL.grade.steps).toHaveLength(GRADE.steps.length);
  });
  it('her sözleşme tipinin sayısı var', () => {
    for (const id of F3_CONTRACT.types) expect(F3_CONTRACT.tune[id], id).toBeTruthy();
  });
});

/**
 * Taşıma kabulü: tablo eski sabitlerle birebir (docs/design/balance-spec.md §6 (2)). Bu blok yalnız taşıma içindir;
 * Faz A sayıları Cenk onayıyla değişince güncellenir (eski değerler sabit olarak bilerek burada).
 */
describe('taşıma: değerler eskisiyle aynı', () => {
  it('PACE', () => {
    expect(PACE.quick).toMatchObject({ scale: 3, xp: 3.2, bossHp: 0.6, waveDiv: 170, pay: 0.5, ultiFill: 1 });
    expect(PACE.full).toMatchObject({
      scale: 1.5,
      xp: 1.55,
      bossHp: 0.9,
      waveDiv: 140,
      pay: 1,
      ultiFill: 1.45,
    });
    expect(paceOf(true)).toBe(PACE.quick);
  });
  it('weekScale', () => {
    for (const w of [1, 2, 3, 5, 9, 40]) {
      const k = Math.max(0, w - 1);
      expect(weekScale(w)).toEqual({
        hp: Math.min(2, 1 + 0.15 * k),
        spawn: Math.min(1.5, 1 + 0.08 * k),
        boss: Math.min(2.2, 1 + 0.2 * k),
        pay: Math.min(1.8, 1 + 0.1 * k),
        ease: k === 0,
        peppers: Math.min(4, k),
      });
    }
  });
  it('düşman eğrileri ve doğuş', () => {
    for (const t of [0, 1, 99.5, 240, 360, 450, 600, 840, 899.9, 900, 1500]) {
      expect(enemyHpMul(t)).toBe(1 + t / 220);
      expect(gemMul(t)).toBe(1 + t / 900);
      expect(spawnGap(t)).toBe(Math.max(0.16, 1 - t * 0.001));
      expect(spawnEaseMul(t)).toBe(0.7 + 0.3 * Math.min(1, t / 240));
      expect(waveSize(t, true)).toBe(1 + Math.floor(t / 170));
      expect(waveSize(t, false)).toBe(1 + Math.floor(t / 140));
    }
    expect([BAL.enemy.cap, BAL.enemy.enCap, BAL.enemy.direktor.from, BAL.enemy.direktor.p]).toEqual([
      220, 260, 360, 0.03,
    ]);
  });
  it('xpNeed', () => {
    const old = (l: number, early = true) =>
      Math.round((5 + (l - 1) * 12 + Math.pow(l - 1, 2)) * (early ? Math.min(1, 0.55 + 0.15 * (l - 1)) : 1));
    for (let l = 1; l <= 80; l++) {
      expect(xpNeed(l)).toBe(old(l));
      expect(xpNeed(l, false)).toBe(old(l, false));
    }
    expect(BAL.xp.overflowKeep).toBe(0.5);
  });
  it('terfi aralığı bugün sabit 3 sn', () => {
    for (const lv of [1, 2, 3, 4, 10, 45, 120]) expect(promoGap(lv)).toBe(3);
    expect(promoGap(Number.NaN)).toBe(3);
  });
  it('terfi aralığı formülü (Faz A için)', () => {
    const g = { min: 3, from: 3, per: 2, max: 18 };
    expect([1, 4, 6, 10, 12, 30].map((lv) => promoGap(lv, g))).toEqual([3, 3, 6, 14, 18, 18]);
  });
  it('kart, momentum, kalkan, oyuncu', () => {
    expect([MAX_WEAPONS, EVO_LV, EVO_OWN_W, PERK_CHANCE]).toEqual([6, 4, 4, 0.5]);
    expect(MOM).toMatchObject({
      tau: 2.5,
      hot: 0.7,
      cool: 0.45,
      buildSecs: 20,
      buildFrom: 0.88,
      buildTo: 1.05,
      peakMax: 6,
      relief: 6,
      reliefMul: 0.85,
      min: 0.85,
      max: 1.2,
    });
    for (const s of [0, 1, 2, 3, 4, 9]) expect(dayBias(s)).toBe(Math.max(0, Math.min(0.09, 0.03 * (s - 1))));
    expect(BOSSGATE).toMatchObject({ t: 6, keep: 0.5, k: 0.1 });
    expect(BAL.player.dmgBase).toBe(1.12);
  });
  it('Not ve sözleşme', () => {
    expect([GRADE.freezeWeek, GRADE.payPer]).toEqual([3, 0.1]);
    expect(GRADE.steps.map(({ name: _n, desc: _d, descMod: _m, ...fx }) => fx)).toEqual([
      { curse: 1 },
      { ehp: 1.15 },
      { boss: 1.2, modAll: true },
      { spawn: 1.12 },
      { revive: 0 },
    ]);
    expect(F3_CONTRACT.payFloor).toBe(0.5);
    expect(F3_CONTRACT.tune).toEqual({
      belirsiz: {},
      proje: { maxW: 1, wDmg: 1.3, pW: 2.5 },
      yari: { hp: 0.7, xp: 1.35, pay: 0.85 },
      danisman: { xpNeed: 3.5, picks: 2, pay: 0.6 },
    });
  });
});
