import { describe, expect, it } from 'vitest';
import { TWISTS } from '../data';
import { applyDayEnd, overText, payout, pickTwist, type RunResult } from './meta';
import { Rng } from './rng';
import type { SaveData } from './save';

const run = (o: Partial<RunResult> = {}): RunResult => ({
  win: true,
  kills: 240,
  level: 20,
  t: 900,
  rule: 'pzt',
  quick: false,
  ...o,
});
const save = (o: Partial<SaveData> = {}): SaveData => ({
  seenTut: true,
  day: 0,
  gold: 0,
  earned: 0,
  up: {},
  runs: 0,
  wins: 0,
  fesih: 0,
  kills: 0,
  seenProlog: true,
  next: null,
  lastTwist: null,
  seenUnlock: [],
  ...o,
});

describe('payout', () => {
  it('formül: etkisiz/24 + sv×1,5 + saat×45 + kazanç 45', () => {
    expect(payout(run()).total).toBe(Math.round(10 + 30 + 45 + 45));
  });
  it('kısa mesaide yarı, Cuma kazancı ×2, "Maaş yattı" ×2', () => {
    expect(payout(run({ quick: true })).base).toBe(65);
    const fri = payout(run({ rule: 'cum' }), 'maas');
    expect(fri.mult).toBe(4);
    expect(fri.why).toEqual(['Cuma çifte prim', 'Maaş yattı']);
  });
  it('Cuma kaybı ×2 almaz', () => {
    expect(payout(run({ rule: 'cum', win: false })).mult).toBe(1);
  });
});

describe('pickTwist', () => {
  it('başka personanın twistini ve dünküyle aynısını seçmez', () => {
    const r = new Rng(1);
    for (let i = 0; i < 200; i++) {
      const t = pickTwist('pinar', 'mudur', r);
      expect(t.id).not.toBe('mudur');
      expect(!t.who || t.who === 'pinar').toBe(true);
    }
    expect(TWISTS.some((t) => t.who === 'mahmut')).toBe(true);
  });
});

describe('applyDayEnd', () => {
  it('kazanınca gün ilerler, twist etkisi yarına yazılır; Cuma → hafta sonu', () => {
    const sv = save({ day: 4 });
    const tw = TWISTS.find((t) => t.next)!;
    const r = applyDayEnd(sv, run(), { base: 10, mult: 1, total: 10, why: [] }, tw);
    expect(sv).toMatchObject({ day: 5, gold: 10, wins: 1, next: tw.next, lastTwist: tw.id });
    expect(r.weekEnd).toBe(true);
  });
  it('kaybedince aynı gün, Fesih +1, etki silinir', () => {
    const sv = save({ day: 2, next: 'zam' });
    applyDayEnd(sv, run({ win: false }), { base: 5, mult: 1, total: 5, why: [] }, null);
    expect(sv).toMatchObject({ day: 2, fesih: 1, next: null, gold: 5 });
  });
});

describe('overText', () => {
  it('kayıpta ölüm sebebi, kazançta yarının kuralı', () => {
    expect(overText(save(), false, false, null, 'yalaka')).toContain('Yalakalar');
    expect(overText(save({ day: 1 }), true, false, null, 'zombie')).toContain('SALI');
  });
});
