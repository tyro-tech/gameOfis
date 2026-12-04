// ModeDef + RunConfig + applyResult (ADR 0016 §2, geçiş planı adım 3; Kart F4 adım 5). Sahne yok: hepsi saf.
import { describe, expect, it } from 'vitest';
import MODES_JSON from '../data/modes.json';
import { PERSONA } from '../data';
import { dailyPlan } from './daily';
import { applyDayEnd, payout, pickTwist, type RunResult } from './meta';
import { MODES, MODE_IDS, enabledModes, modeDef, paceFor, validateModes } from './mode';
import { layerRng, remember } from './gen';
import { isRunConfig, legacyMode, makeRunConfig, toRunConfig, type RunCtx } from './run-config';
import { applyResult, isFinale, ruleFits, ruleOf } from './run-result';
import { noteShift } from './lines/memory';
import type { SaveData } from './save';
import { defaults } from './save-migrate';

const PERSONAS = Object.keys(PERSONA);
const ctx = (o: Partial<RunCtx> = {}): RunCtx => ({
  pace: 'quick',
  seed: () => 4242,
  day: 3,
  tea: null,
  ...o,
});
const save = (o: Partial<SaveData> = {}): SaveData => ({
  ...defaults(),
  seenTut: true,
  seenProlog: true,
  ...o,
});
const run = (o: Partial<RunResult> = {}): RunResult => ({
  win: true,
  kills: 240,
  level: 20,
  t: 900,
  rule: 'pzt',
  quick: true,
  week: 1,
  persona: 'pinar',
  ...o,
});

describe('modes.json (ModeDef)', () => {
  it('geçerli: beş mod, bilinmeyen alan yok, personalar tanımlı', () => {
    expect(validateModes(MODES_JSON, PERSONAS)).toEqual([]);
    expect(Object.keys(MODES).sort()).toEqual([...MODE_IDS].sort());
  });
  it('Hikâye kodda ve veride var ama kapalı (Faz 4); merkez yalnız Hikâye', () => {
    expect(modeDef('story').enabled).toBe(false);
    expect(enabledModes()).not.toContain('story');
    expect(enabledModes()).toEqual(['survivor', 'overtime', 'daily', 'tutorial']);
    expect(MODE_IDS.filter((id) => MODES[id].hub)).toEqual(['story']);
  });
  it('doğrulayıcı hataları yakalar', () => {
    const bad = {
      modes: [
        { ...MODES_JSON.modes[0], extra: 1 },
        { ...MODES_JSON.modes[1], personas: ['yok'] },
        { ...MODES_JSON.modes[1], pace: 'hizli' },
      ],
    };
    const e = validateModes(bad, PERSONAS);
    expect(e).toContain('story: bilinmeyen alan extra');
    expect(e).toContain('survivor: bilinmeyen persona yok');
    expect(e).toContain('çift mod: survivor');
    expect(e.some((x) => x.startsWith('survivor.pace'))).toBe(true);
    expect(e).toContain('eksik mod: overtime');
    expect(validateModes({}, PERSONAS)).toEqual(['modes dizisi yok']);
  });
  it('tempo: param oyuncunun ayarı, Vaka sabit kısa', () => {
    expect(paceFor('survivor', 'full')).toBe('full');
    expect(paceFor('overtime', 'full')).toBe('full'); // bugün OT tempoyu okuyor (eşlik)
    expect(paceFor('daily', 'full')).toBe('quick');
  });
  it('veri değişmez (dondurulmuş)', () => {
    expect(Object.isFrozen(MODES.survivor)).toBe(true);
  });
});

describe('RunConfig adaptörü (eski sahne verisi → config)', () => {
  it('mod önceliği: eğitim/yolculuk > Fazla Mesai > Vaka > gün', () => {
    const plan = dailyPlan('2026-12-04');
    expect(legacyMode({})).toBe('survivor');
    expect(legacyMode({ tutorial: true, ot: 'title' })).toBe('tutorial');
    expect(legacyMode({ ride: 'metro' })).toBe('tutorial');
    expect(legacyMode({ ot: 'title', daily: plan })).toBe('overtime');
    expect(legacyMode({ daily: plan })).toBe('daily');
  });
  it('gün: tempo ayardan, tohum verilenden ya da URL/yeni', () => {
    const c = toRunConfig({ persona: 'mahmut', seed: 7, manual: true }, ctx({ pace: 'full' }));
    expect(c).toMatchObject({
      mode: 'survivor',
      persona: 'mahmut',
      pace: 'full',
      seed: 7,
      day: 3,
      daily: null,
    });
    expect(c.debug).toMatchObject({ manual: true, ultiFull: false, bmod: null, ptlog: false });
    expect(toRunConfig({}, ctx()).seed).toBe(4242);
    expect(toRunConfig(undefined, ctx()).persona).toBe('pinar');
    expect(toRunConfig({ quick: false }, ctx({ pace: 'quick' })).pace).toBe('full');
  });
  it('Vaka: persona, tohum, gün plandan; tempo hep kısa', () => {
    const plan = dailyPlan('2026-12-04');
    const c = toRunConfig({ persona: 'serkan', seed: 1, quick: false, daily: plan }, ctx({ pace: 'full' }));
    expect(c).toMatchObject({
      mode: 'daily',
      persona: plan.persona,
      seed: plan.seed,
      day: plan.day,
      pace: 'quick',
    });
  });
  it('yolculuk: araç + paneller; test kancaları debug altında', () => {
    const c = toRunConfig(
      { persona: 'ibo', ride: 'bus', after: [], agenda: 'a', curse: null, ultiFull: true, bmod: { m: 'x' } },
      ctx(),
    );
    expect(c.mode).toBe('tutorial');
    expect(c.ride).toEqual({ sc: 'bus', after: [] });
    expect(c.debug).toMatchObject({ agenda: 'a', curse: null, ultiFull: true, bmod: { m: 'x' } });
  });
  it('değişmez; config olduğu gibi geçer', () => {
    const c = toRunConfig({ persona: 'pinar' }, ctx());
    expect(Object.isFrozen(c) && Object.isFrozen(c.debug)).toBe(true);
    expect(() => {
      (c as { pace: string }).pace = 'full';
    }).toThrow();
    expect(isRunConfig(c)).toBe(true);
    expect(isRunConfig({ persona: 'pinar' })).toBe(false);
    expect(toRunConfig(c, ctx({ pace: 'full' }))).toBe(c);
    expect(makeRunConfig(c)).toEqual(c);
  });
});

describe('applyResult (mod kural tablosu)', () => {
  it('kural: modun result alanı, "Kal" ile Fazla Mesai', () => {
    expect(ruleOf({ mode: 'survivor' }, false)).toBe('day');
    expect(ruleOf({ mode: 'survivor' }, true)).toBe('overtime');
    expect(ruleOf({ mode: 'daily' }, false)).toBe('daily');
    expect(ruleOf({ mode: 'overtime' }, true)).toBe('overtime');
    expect(ruleFits({ mode: 'survivor' }, 'overtime')).toBe(true);
    expect(ruleFits({ mode: 'daily' }, 'overtime')).toBe(false);
    expect(ruleFits({ mode: 'tutorial' }, 'day')).toBe(true);
  });
  it('gün: kazanınca gün ilerler; sonuç eski elle yazılan yolla aynı', () => {
    const sv = save({ day: 2, runs: 2 }),
      ref = structuredClone(sv),
      r = run();
    const fx = applyResult(sv, { mode: 'survivor' }, { rule: 'day', run: r, friday: false, goals: null });
    // eski GameScene.end sırası: twist (katman tohumu) → payout → applyDayEnd
    const tw = pickTwist('pinar', ref.lastTwist, layerRng('twist', 'pinar', ref.day, ref.runs)),
      pay = payout(r, tw.id);
    ref.hist = remember(ref.hist ?? {}, 'twist', 'pinar', tw.id);
    const { weekEnd } = applyDayEnd(ref, r, pay, tw);
    noteShift(ref.lines, true);
    expect(fx).toMatchObject({ rule: 'day', twist: tw, pay, weekEnd, finale: false, goals: [] });
    expect(sv.day).toBe(3);
    expect(sv).toEqual(ref);
  });
  it('gün: kayıpta gün sabit, twist yok', () => {
    const sv = save({ day: 2, runs: 2 });
    const fx = applyResult(
      sv,
      { mode: 'survivor' },
      { rule: 'day', run: run({ win: false }), friday: false, goals: null },
    );
    expect(fx).toMatchObject({ rule: 'day', twist: null, finale: false });
    expect(sv.day).toBe(2);
    expect(sv.runs).toBe(3);
  });
  it('gün: Fesih geçmişi (diyalog koşulları tries / lastDeath / deathStreak, D2); Vaka ve Fazla Mesai yazmaz', () => {
    const sv = save({ day: 2, runs: 2 }),
      lose = (killer: string) =>
        applyResult(
          sv,
          { mode: 'survivor' },
          { rule: 'day', run: run({ win: false, killer }), friday: false, goals: null },
        );
    lose('can');
    lose('can');
    expect(sv.lines.fesih).toEqual({ last: 'can', streak: 2, today: 2 });
    applyResult(sv, { mode: 'survivor' }, { rule: 'day', run: run(), friday: false, goals: null });
    expect(sv.lines.fesih).toEqual({ last: null, streak: 0, today: 0 });
    const d = save();
    applyResult(
      d,
      { mode: 'daily' },
      { rule: 'daily', run: run({ win: false, killer: 'gm' }), plan: dailyPlan('2026-12-04'), first: true },
    );
    expect(d.lines.fesih).toBeUndefined();
  });
  it('gün: Cuma kazanınca Fazla Mesai açılır; final yalnız 3. hafta Cuma bir kez', () => {
    const sv = save({ day: 4, runs: 4, wins: 4 });
    applyResult(sv, { mode: 'survivor' }, { rule: 'day', run: run(), friday: true, goals: null });
    expect(sv.ot?.open).toBe(true);
    expect(isFinale({}, { win: true, week: 3 }, true)).toBe(true);
    expect(isFinale({ finale: 'kal' }, { win: true, week: 3 }, true)).toBe(false);
    expect(isFinale({}, { win: true, week: 2 }, true)).toBe(false);
    expect(isFinale({}, { win: false, week: 3 }, true)).toBe(false);
  });
  it('Vaka: gün, mesai sayısı, seri değişmez; yalnız stats.daily + ilk deneme primi', () => {
    const plan = dailyPlan('2026-12-04'),
      sv = save({ day: 6, runs: 9, gold: 10 });
    const fx = applyResult(sv, { mode: 'daily' }, { rule: 'daily', run: run(), plan, first: true });
    expect(fx.rule).toBe('daily');
    expect(sv.day).toBe(6);
    expect(sv.runs).toBe(9);
    expect(sv.gold).toBeGreaterThan(10);
    const sv2 = save({ gold: 10 });
    applyResult(sv2, { mode: 'daily' }, { rule: 'daily', run: run(), plan, first: false });
    expect(sv2.gold).toBe(10);
  });
  it('Fazla Mesai: rekor + prim + giriş kartı görüldü; gün ilerlemez', () => {
    const sv = save({ day: 4, runs: 5, earned: 500 });
    const res = {
      rule: 'overtime' as const,
      how: 'dead' as const,
      persona: 'pinar',
      min: 120,
      score: 50,
      hoursDone: 2,
      pacePay: 1,
      week: 1,
    };
    const fx = applyResult(sv, { mode: 'overtime' }, res);
    expect(fx).toMatchObject({ rule: 'overtime', newBest: true, newPer: true });
    expect(sv.ot).toMatchObject({ seen: true, runs: 1, best: { min: 120, score: 50, persona: 'pinar' } });
    expect(sv.day).toBe(4);
    const again = applyResult(sv, { mode: 'overtime' }, res);
    expect(again).toMatchObject({ newBest: false });
  });
});
