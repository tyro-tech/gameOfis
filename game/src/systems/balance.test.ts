import { describe, expect, it } from 'vitest';
import RAW from '../data/balance.json';
import { F3_CONTRACT, GRADE, xpNeed } from '../data';
import {
  BAL,
  balanceProblems,
  bossLeaveNext,
  bossLeaves,
  bossHoldsClock,
  bossDmgMul,
  bossRampMul,
  bossHpW,
  enemyHpMul,
  gemMul,
  spawnGrowth,
  touchMul,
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
  it('T30g: bütçe aralıkları pozitif, evrim eşiği silah kademesini aşmaz', () => {
    const bad = JSON.parse(JSON.stringify(RAW));
    bad.xp.budget.early = [16, -1];
    bad.promo.evoLv = 4;
    expect(balanceProblems(bad)).toEqual(['xp.budget.early', 'promo.evoLv>maxLv']);
    delete bad.xp.budget.early; // early isteğe bağlı: yoksa [t1]
    bad.promo.evoLv = 3;
    expect(balanceProblems(bad)).toEqual([]);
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
    // Faz A: puan çarpanı 3,2 / 1,55 → 6 / 4,6 (+ maaş) (devirme puanı doğma hızına bölünüyor; balance-spec.md §5b)
    expect(PACE).toMatchObject({
      scale: 5,
      xp: 6.5,
      bossHp: 1.15, // T30g: 1,9 → 1,35; T30h: 1,15 (Pzt kolu, gün eğrisi dikleşti)
      waveDiv: 170,
      pay: 0.5,
      ultiFill: 1.15,
    });
    expect(paceOf()).toBe(PACE);
    expect('full' in BAL.pace).toBe(false); // F6B: tam mesai dalı silindi
  });
  it('weekScale', () => {
    for (const w of [1, 2, 3, 5, 9, 40]) {
      const k = Math.max(0, w - 1);
      // Faz A ayar turu: hafta boss +%13, boss hasarı +%6; gün eğrisi (Pzt 0 … Cum 4) çarpılır
      for (const d of [0, 4])
        expect(weekScale(w, d)).toEqual({
          hp: Math.min(2, 1 + 0.15 * k) * (1 + 0.05 * d),
          spawn: Math.min(1.5, 1 + 0.08 * k) * (1 + 0.03 * d),
          boss: Math.min(2.5, 1 + 0.08 * k) * (1 + 0.1491 * d), // T30h: 0,09 → 0,1491
          bossDmg: Math.min(1.8, 1 + 0.06 * k) * (1 + 0.1125 * d), // T30h: 0,04 → 0,1125
          pay: Math.min(1.8, 1 + 0.1 * k),
          ease: k === 0,
          peppers: Math.min(4, k),
          leaveNext: w >= 3 ? 3 : 2, // F2F: 3. haftadan boss.leave eşiği 3
          week: w,
        });
    }
  });
  it('bossDmgMul: tempo-hafta çarpanı (F2H) veride varsa from. haftadan (T30h: 3. haftadan ×1,15)', () => {
    expect(BAL.pace.quick.bossDmgWk).toEqual({ from: 3, mul: 1.15 });
    const wk = { from: 3, mul: 0.8 },
      b = { ...BAL, pace: { ...BAL.pace, quick: { ...BAL.pace.quick, bossDmgWk: wk } } },
      none = { ...BAL, pace: { ...BAL.pace, quick: { ...BAL.pace.quick, bossDmgWk: undefined } } };
    for (const t of ['gm', 'can', 'bedo']) {
      const base = BAL.boss.dmgMul * (BAL.boss.dmgW[t] ?? 1) * paceOf().bossDmg * 1.2;
      expect(bossDmgMul(t, 1.2, 2)).toBeCloseTo(base, 12);
      expect(bossDmgMul(t, 1.2)).toBeCloseTo(base, 12);
      expect(bossDmgMul(t, 1.2, 3)).toBeCloseTo(base * 1.15, 12);
      expect(bossDmgMul(t, 1.2, 9, none)).toBeCloseTo(base, 12);
      expect(bossDmgMul(t, 1.2, 2, b)).toBeCloseTo(base, 12);
      expect(bossDmgMul(t, 1.2, 3, b)).toBeCloseTo(base * wk.mul, 12);
    }
  });
  it('düşman eğrileri ve doğuş', () => {
    for (const t of [0, 1, 99.5, 240, 360, 450, 600, 840, 899.9, 900, 1500]) {
      expect(enemyHpMul(t)).toBe(1 + t / 300); // T30g: 220 → 300
      // Faz A: puan arzı (devirme puanı × doğma büyümesi) doğrusal 1 + t/300; eski kural gemNorm 0
      expect(gemMul(t) * spawnGrowth(t)).toBeCloseTo(1 + t / 300, 9);
      expect(gemMul(t, { ...BAL, enemy: { ...BAL.enemy, gemNorm: 0, gemT: 900 } })).toBe(1 + t / 900);
      expect(spawnGap(t)).toBe(Math.max(0.16, 1 - t * 0.001));
      expect(spawnEaseMul(t)).toBe(0.7 + 0.3 * Math.min(1, t / 240));
      expect(waveSize(t)).toBe(1 + Math.floor(t / 170));
    }
    expect([BAL.enemy.cap, BAL.enemy.enCap, BAL.enemy.direktor.from, BAL.enemy.direktor.p]).toEqual([
      220, 260, 360, 0.03,
    ]);
  });
  it('xpNeed', () => {
    // Faz A: üs 2 → 2,3 (sv 10 ×1,4, sv 20 ×1,9)
    const old = (l: number, early = true) =>
      Math.round(
        (5 + (l - 1) * 12 + Math.pow(l - 1, 2.3)) * (early ? Math.min(1, 0.55 + 0.15 * (l - 1)) : 1),
      );
    // T30g: bütçe kapalıyken (geri dönüş) eski eğri birebir; metrobüs eğitimi (early=false) bütçe açıkken de eski eğri
    const off = { ...BAL, xp: { ...BAL.xp, budget: { ...BAL.xp.budget, on: 0 } } };
    for (let l = 1; l <= 80; l++) {
      expect(xpNeed(l, true, off)).toBe(old(l));
      expect(xpNeed(l, false, off)).toBe(old(l, false));
      expect(xpNeed(l, false)).toBe(old(l, false));
    }
    expect(BAL.xp.overflowKeep).toBe(0);
  });
  it('terfi aralığı Faz A: güvenlik ağı en çok 12 sn', () => {
    expect([1, 4, 6, 10, 12, 30].map((lv) => promoGap(lv))).toEqual([3, 3, 4.5, 10.5, 12, 12]);
    expect(promoGap(Number.NaN)).toBe(3);
  });
  it('K12: 12:00 boss kısa kanca (yalnız Hayro Şef hafif, öğleden sonra boss canı değişmez)', () => {
    expect(bossHpW('kuyruk')).toBeLessThan(1);
    expect(BAL.boss.enter?.kuyruk).toBeDefined(); // görüş içinde girer (yaklaşma TTK'yı yemesin)
    expect(BAL.boss.enter?.can).toBeUndefined();
    for (const t of ['can', 'bedo', 'gm', 'm55']) expect(bossHpW(t)).toBe(1);
    const b = { ...BAL, boss: { ...BAL.boss, hpW: { x: Number.NaN, y: 0 } } };
    expect(bossHpW('x', b)).toBe(1);
    expect(bossHpW('y', b)).toBe(1);
  });
  it('boss saat rampası, sıradaki toplantı, temas', () => {
    expect(bossRampMul(300, 'kuyruk')).toBe(1);
    expect(bossRampMul(600, 'can')).toBeCloseTo(1 + 300 / 650);
    expect(bossRampMul(750, 'bedo')).toBeCloseTo(1 + 450 / 650);
    expect(bossRampMul(850, 'gm')).toBeCloseTo(1 + 0.25 * (550 / 650));
    expect(bossRampMul(891, 'm55')).toBe(1);
    expect(bossRampMul(Number.NaN, 'can')).toBe(1);
    const can = { type: 'can', born: 10 },
      bedo = { type: 'bedo', born: 60 },
      gm = { type: 'gm', born: 90 };
    const kuyruk = { type: 'kuyruk', born: 0 };
    expect(bossLeaves(can, [can])).toBe(false);
    expect(bossLeaves(can, [can, bedo])).toBe(false); // next 2: iki boss üst üste biner
    expect(bossLeaves(kuyruk, [kuyruk, can, bedo])).toBe(true); // üçüncü gelince en eski kalkar
    expect(bossLeaves(can, [can, bedo, gm])).toBe(true);
    expect(bossLeaves(bedo, [can, bedo, gm])).toBe(false);
    expect(bossLeaves(kuyruk, [kuyruk, can, { ...bedo, dead: true }])).toBe(false);
    expect(bossLeaves(gm, [gm, { type: 'm55', born: 120 }, { type: 'x', born: 130 }])).toBe(false);
    // F2F: 3. haftadan eşik 3 (iki yeni boss gelse de kalır)
    expect(bossLeaveNext(1)).toBe(2);
    expect(bossLeaveNext(2)).toBe(2);
    expect(bossLeaveNext(3)).toBe(3);
    expect(bossLeaves(kuyruk, [kuyruk, can, bedo], BAL, bossLeaveNext(3))).toBe(false);
    expect(touchMul(0)).toBe(1);
    expect(touchMul(500, 1.3)).toBeCloseTo(3);
  });
  it('terfi aralığı formülü (Faz A için)', () => {
    const g = { min: 3, from: 3, per: 2, max: 18 };
    expect([1, 4, 6, 10, 12, 30].map((lv) => promoGap(lv, g))).toEqual([3, 3, 6, 14, 18, 18]);
  });
  it('kart, momentum, kalkan, oyuncu', () => {
    // evoLv 4 → 3 (Faz A); Faz D slot 4, perk 0,3; T30g evoOwnW 4 → 8, evrim son kademede (3)
    expect([MAX_WEAPONS, EVO_LV, EVO_OWN_W, PERK_CHANCE]).toEqual([4, 3, 8, 0.3]);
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

describe('boss saati tutar (F5O)', () => {
  const H = BAL.boss.hold!;
  it('ayar: tavan sonlu ve pozitif (gün kilitlenmez)', () => {
    expect(H.quick).toBeGreaterThan(0);
    expect(H.quick).toBeLessThan(180);
  });
  it('canlı boss saati tutar; ölünce ya da tavan dolunca bırakır', () => {
    const b = { type: 'can', born: 100 };
    expect(bossHoldsClock([b], 101)).toBe(true);
    expect(bossHoldsClock([b], 100 + H.quick - 0.01)).toBe(true);
    expect(bossHoldsClock([b], 100 + H.quick)).toBe(false);
    expect(bossHoldsClock([{ ...b, dead: true }], 101)).toBe(false);
    expect(bossHoldsClock([], 101)).toBe(false);
  });
  it('segment, sahte (decoy) boss ve bozuk girdi saati tutmaz; biri bırakınca öteki sürer', () => {
    expect(bossHoldsClock([{ type: 'kuyruk', born: 0, seg: true }], 1)).toBe(false);
    expect(bossHoldsClock([{ type: 'kuyruk', born: 0, decoy: true }], 1)).toBe(false);
    expect(bossHoldsClock([{ type: 'gm', born: 0 }], NaN)).toBe(false);
    const old = { type: 'can', born: 0 },
      fresh = { type: 'bedo', born: H.quick - 5 };
    expect(bossHoldsClock([old, fresh], H.quick + 1)).toBe(true);
    const off = structuredClone(BAL);
    delete (off.boss as { hold?: unknown }).hold;
    expect(bossHoldsClock([fresh], H.quick, off)).toBe(false);
  });
});
