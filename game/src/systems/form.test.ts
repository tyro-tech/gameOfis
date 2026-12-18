import { describe, expect, it } from 'vitest';
import MODES_ from '../data/modes.json';
import { SURVIVOR } from '../data';
import {
  FORM,
  formPayRows,
  FX0,
  camStep,
  capCards,
  effText,
  formDiff,
  formElites,
  formEnd,
  formForce,
  formFx,
  formMax,
  formOf,
  formRows,
  formRuleOf,
  firstPrize,
  hybridMul,
  openMax,
  pickOf,
  setPick,
  shootTypes,
} from './form';
import { ivPay, applyInterviewEnd, type IvEnd } from './interview-result';
import { defaults } from './save-migrate';
import type { SaveData } from './save';
import type { RunResult } from './meta';

const V = SURVIVOR.venue;
const sv0 = (): SaveData => defaults() as SaveData;
const run: RunResult = { kills: 420, level: 14, t: 900, win: true, persona: 'pinar' } as RunResult;
const end = (o: Partial<IvEnd> = {}): IvEnd => ({
  done: true,
  met: true,
  hidden: false,
  endured: 0,
  endure: 0,
  ...o,
});

describe('Aday Beyan Formu verisi', () => {
  it('10 kademe, sıralı, çarpan artan, onaylı metin', () => {
    expect(formMax()).toBe(10);
    FORM.tiers.forEach((t, i) => {
      expect(t.k).toBe(i + 1);
      expect(t.decl.length).toBeGreaterThan(0);
      if (i) expect(t.mult).toBeGreaterThan(FORM.tiers[i - 1].mult);
      expect(effText(t)).not.toMatch(/\{n\}/);
    });
    expect(FORM.tiers[9].mult).toBe(2);
  });
  it('mod başına: yalnız mülakatlı Survivor', () => {
    const modes = (MODES_ as unknown as { modes: { id: string; form: string }[] }).modes;
    for (const m of modes) expect(m.form, m.id).toBe(m.id === 'survivor' ? 'iv' : 'none');
    expect(formRuleOf({ mode: 'survivor', iv: true })).not.toBeNull();
    expect(formRuleOf({ mode: 'survivor', iv: false })).toBeNull();
    expect(formRuleOf({ mode: 'story', iv: true })).toBeNull();
    expect(formRuleOf({ mode: 'overtime' })).toBeNull();
  });
});

describe('kademe birikimi', () => {
  it('K0 = FX0 (bütün çarpanlar 1)', () => {
    expect(formFx(0)).toEqual({ ...FX0, elites: [] });
    expect(formFx(-3).k).toBe(0);
    expect(formFx(NaN).k).toBe(0);
    expect(formFx(99).k).toBe(10);
  });
  it('kademe k, 1..k etkilerini içerir', () => {
    const k3 = formFx(3);
    expect(k3).toMatchObject({ hp: 1.1, tea: 0.5, dmg: 1.1, boss: 1, cards: 3, revive: true, mult: 1.3 });
    const k10 = formFx(10);
    expect(k10.hp).toBeCloseTo(1.1);
    expect(k10.dmg).toBeCloseTo(1.1);
    expect(k10.boss).toBeCloseTo(1.2);
    expect(k10.group).toBeCloseTo(1.1);
    expect(k10.xp).toBeCloseTo(0.8);
    expect(k10).toMatchObject({ doors: 2, cards: 2, revive: false, mult: 2, elites: ['12:30'] });
    expect(k10.shoot && k10.cam && k10.hybrid).toBeTruthy();
    // her kademe bir öncekinin etkilerini korur
    for (let k = 2; k <= 10; k++) {
      const a = formFx(k - 1),
        b = formFx(k);
      expect(b.mult).toBeGreaterThan(a.mult);
      for (const key of ['hp', 'dmg', 'boss', 'group'] as const)
        expect(b[key]).toBeGreaterThanOrEqual(a[key]);
      expect(b.cards).toBeLessThanOrEqual(a.cards);
      expect(b.elites.length).toBeGreaterThanOrEqual(a.elites.length);
    }
  });
});

describe('açılma ve seçim', () => {
  it('kademe k, K(k−1) ile 18:00 → açılır; kayıp açmaz', () => {
    const sv = sv0();
    expect(openMax(sv, V)).toBe(0);
    expect(formEnd(sv, { venue: V, persona: 'pinar', k: 0, done: false })).toEqual({
      first: 0,
      opened: null,
    });
    expect(openMax(sv, V)).toBe(0);
    expect(formEnd(sv, { venue: V, persona: 'pinar', k: 0, done: true }).opened).toBe(1);
    expect(openMax(sv, V)).toBe(1);
    // aynı kademeyi tekrar bitirmek bir üstü açmaz
    expect(formEnd(sv, { venue: V, persona: 'pinar', k: 0, done: true }).opened).toBeNull();
    formEnd(sv, { venue: V, persona: 'pinar', k: 1, done: true });
    expect(openMax(sv, V)).toBe(2);
    // K10 bitirmek tavanı aşmaz; mekânlar ayrı
    sv.form!.open[V] = 10;
    expect(formEnd(sv, { venue: V, persona: 'pinar', k: 10, done: true }).opened).toBeNull();
    expect(openMax(sv, 'arsiv')).toBe(0);
  });
  it('kilitli kademe seçilemez; seçim mekân başına hatırlanır', () => {
    const sv = sv0();
    expect(setPick(sv, V, 3)).toBe(0);
    expect(pickOf(sv, V)).toBe(0);
    sv.form = { pick: {}, open: { [V]: 4 }, first: {} };
    expect(setPick(sv, V, 3)).toBe(3);
    expect(pickOf(sv, V)).toBe(3);
    expect(setPick(sv, V, 9)).toBe(4); // açık en yüksekle kırpılır
    expect(setPick(sv, V, 0)).toBe(0);
    expect(sv.form.pick[V]).toBeUndefined();
  });
  it('bozuk kayıt düşer', () => {
    const sv = { form: { pick: { [V]: 'x' }, open: { [V]: 3.7, b: -1 }, first: { pinar: [2, 2, 'q', 99] } } };
    expect(formOf(sv as never)).toEqual({ pick: {}, open: { [V]: 3 }, first: { pinar: [2, 10] } });
    expect(formOf({ form: 'bozuk' } as never)).toEqual({ pick: {}, open: {}, first: {} });
  });
  it('form satırları: K0 + 10; kilitli görünür, şartı yazılı', () => {
    const sv = sv0();
    sv.form = { pick: {}, open: { [V]: 2 }, first: { pinar: [1] } };
    const r = formRows(sv, V, 'pinar');
    expect(r).toHaveLength(11);
    expect(r[0]).toMatchObject({ k: 0, locked: false });
    expect(r[2]).toMatchObject({ k: 2, locked: false, first: 'İlk bitiş primi: ₺60' });
    expect(r[1].first).toBe(FORM.text.firstDone);
    expect(r[3]).toMatchObject({ locked: true, lock: "2. kademeyle 18:00'e ulaş." });
    expect(r[10].mult).toBe('₺ ×2');
  });
});

describe('₺ çarpanı ve ilk bitiş primi', () => {
  it('K0 primi formsuz primle birebir', () => {
    const a = ivPay(run, end()),
      b = ivPay(run, end({ form: { k: 0, venue: V, persona: 'pinar' } }));
    expect(b).toEqual(a);
  });
  it('kademe çarpanı ayrı satır', () => {
    const a = ivPay(run, end()),
      b = ivPay(run, end({ form: { k: 5, venue: V, persona: 'pinar' } }));
    expect(b.mult).toBeCloseTo(a.mult * 1.5);
    expect(b.total).toBe(Math.round(a.base * a.mult * 1.5));
    expect(b.why.slice(-1)[0]).toBe(`${FORM.text.karne} ×1,5`);
  });
  it('ilk bitiş primi persona × kademe bir kez, ₺30×K', () => {
    const sv = sv0();
    sv.form = { pick: {}, open: { [V]: 5 }, first: {} };
    const f = { k: 4, venue: V, persona: 'pinar' };
    expect(firstPrize(sv, 'pinar', 4)).toBe(120);
    const g0 = sv.gold,
      r1 = applyInterviewEnd(sv, run, end({ form: f }));
    expect(r1.form).toMatchObject({ k: 4, first: 120, opened: null });
    expect(sv.gold - g0).toBe(r1.pay.total);
    expect(r1.pay.why.slice(-1)[0]).toBe('İlk bitiş primi +₺120');
    const r2 = applyInterviewEnd(sv, run, end({ form: f }));
    expect(r2.form!.first).toBe(0);
    expect(r2.pay.total).toBe(r1.pay.total - 120);
    // başka persona ayrı; kayıpta prim yok
    expect(applyInterviewEnd(sv, run, end({ form: { ...f, persona: 'ibo' } })).form!.first).toBe(120);
    expect(
      applyInterviewEnd(sv, run, end({ done: false, form: { ...f, persona: 'serkan' } })).form!.first,
    ).toBe(0);
    expect(firstPrize(sv, 'serkan', 4)).toBe(120);
    expect(firstPrize(sv, 'pinar', 0)).toBe(0);
  });
  it('formsuz run: kayıtta form yazılmaz', () => {
    const sv = sv0(),
      r = applyInterviewEnd(sv, run, end());
    expect(r.form).toBeNull();
    expect(sv.form).toBeUndefined();
  });
});

describe('K0 = main (sahne yardımcıları dokunmaz)', () => {
  it('formDiff, formElites, shootTypes, capCards, hybridMul, camStep', () => {
    const dv = { hp: 1.3, dmg: 1.1, spd: 1.05, xp: 0.9 };
    expect(formDiff(dv, FX0, false)).toBe(dv);
    expect(formElites(FX0, SURVIVOR)).toBe(SURVIVOR);
    const types = ['bot', 'mail'];
    expect(shootTypes(types, FX0.shoot)).toBe(types);
    const o = [1, 2, 3];
    expect(capCards(o, FX0.cards)).toBe(o);
    expect(hybridMul(123.4, FX0.hybrid)).toBe(1);
    expect(camStep({ idle: 0, lv: 0 }, false, 1 / 60, FX0.cam)).toBe(1);
  });
  it('kademe etkileri', () => {
    const f = formFx(10),
      dv = { hp: 2, dmg: 1, spd: 1, xp: 1 };
    expect(formDiff(dv, f, false)).toMatchObject({ hp: 2 * 1.1, xp: 0.8 });
    expect(formDiff(dv, f, true).hp).toBeCloseTo(2 * 1.2);
    expect(formElites(f, SURVIVOR).elites.map((e) => e.at)).toContain('12:30');
    expect(shootTypes(['bot', 'mail'], f.shoot)).toEqual(['bot', 'mail', 'bot']);
    expect(capCards([1, 2, 3], f.cards)).toEqual([1, 2]);
    expect(capCards([1], f.cards)).toEqual([1]);
    // imza kartı korunur: kesilen kuyruktaysa son değiştirilebilir kartın yerine geçer; sabit (evrim) kesilmez
    const imza = (x: number) => x === 9,
      swap = (x: number) => x !== 7;
    expect(capCards([1, 2, 9], f.cards, imza)).toEqual([1, 9]);
    expect(capCards([1, 9, 3], f.cards, imza)).toEqual([1, 9]);
    expect(capCards([7, 2, 9], f.cards, imza, swap)).toEqual([7, 9]);
    expect(capCards([7, 7, 9], f.cards, imza, swap)).toEqual([7, 7]);
    expect(capCards([1, 2, 9], FX0.cards, imza)).toEqual([1, 2, 9]);
    expect(hybridMul(5, f.hybrid)).toBe(1);
    expect(hybridMul(30, f.hybrid)).toBe(2);
    expect(hybridMul(NaN, f.hybrid)).toBe(1);
  });
  it('K8 kamera: duran oyuncu idle sn sonra düşmanı hızlandırır, hareketle söner', () => {
    const c = formFx(8).cam!,
      st = { idle: 0, lv: 0 };
    let k = 1;
    for (let i = 0; i < 50; i++) k = camStep(st, false, 1 / 60, c);
    expect(k).toBe(1);
    for (let i = 0; i < 20; i++) k = camStep(st, false, 1 / 60, c);
    expect(k).toBeCloseTo(c.spd);
    k = camStep(st, true, c.fade / 2, c);
    expect(k).toBeCloseTo(1 + (c.spd - 1) / 2);
    k = camStep(st, true, c.fade, c);
    expect(k).toBe(1);
    expect(camStep(st, false, NaN, c)).toBe(1);
  });
  it('test kancası: sahne verisi ya da ?test&form=N', () => {
    expect(formForce({ form: 5 }, '')).toBe(5);
    expect(formForce({}, '?test&form=10')).toBe(10);
    expect(formForce({}, '?form=10')).toBeNull();
    expect(formForce(undefined, '?test')).toBeNull();
  });
});

describe('karne ₺ satırları (compact)', () => {
  it('K0 ya da formsuz: satır yok (main kartı)', () => {
    expect(formPayRows(null)).toEqual([]);
    expect(formPayRows({ k: 0, mult: 1, first: 0 })).toEqual([]);
  });
  it('K5: çarpan satırı; ilk bitişte prim satırı', () => {
    expect(formPayRows({ k: 5, mult: 1.5, first: 0 })).toEqual([
      { label: 'Beyan çarpanı · KADEME 5', value: '₺ ×1,5' },
    ]);
    expect(formPayRows({ k: 5, mult: 1.5, first: 150 })[1]).toEqual({
      label: 'İlk bitiş primi',
      value: '+₺150',
    });
  });
});
