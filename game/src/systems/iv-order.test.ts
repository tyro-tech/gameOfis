import { describe, expect, it } from 'vitest';
import { EVENTS, SURVIVOR as S, type DayEvent } from '../data';
import { eventKind, hushVerdict, PASS_DO } from './boss-hush';
import { EVO_RULES } from './evo-zarf';
import { MODES } from './mode';
import { firstRowT, hm, IV_MIN, ivEvents } from './interview';

/**
 * Mülakat Günü olay türü sırası (saf veri): boss, elit (zarf kaynağı), imza dalgalar (süpürme / kuşatma / duvar /
 * akın) ve gün bildirimleri `survivor.json` ve `modes.json` tanımıyla tutarlı. Birkaç tohum: boss sırası tohumdan.
 */
const SEEDS = [1, 2, 3, 7, 11, 101];
const sched = (seed: number) => ivEvents(seed, EVENTS);
const bosses = (ev: DayEvent[]) => ev.filter((e) => e.do === 'boss');

describe('Mülakat olay sırası', () => {
  it('aynı tohum aynı çizelge (deterministik)', () => {
    for (const s of SEEDS) expect(sched(s)).toEqual(sched(s));
  });

  it('boss saatleri veri sırasıyla; imza olaylar veri saatinde ve sırasında', () => {
    for (const s of SEEDS) {
      const ev = sched(s);
      expect(bosses(ev).map((e) => e.t)).toEqual([...S.bosses.at, S.bosses.finalAt].map(hm));
      const iv = ev.filter((e) => e.do === 'iv');
      expect(iv.map((e) => [e.id, e.t])).toEqual(S.events.map((v) => [v.id, hm(v.at)]));
      expect(ev.filter((e) => e.do === 'elite').map((e) => e.t)).toEqual(S.elites.map((v) => hm(v.at)));
    }
  });

  it('aynı dakikada çakışma yok: boss dakikasında başka olay başlamaz', () => {
    for (const s of SEEDS) {
      const ev = sched(s);
      for (const b of bosses(ev)) {
        const near = ev.filter((e) => e !== b && e.do !== 'end' && Math.abs(e.t - b.t) < IV_MIN);
        expect(near.map((e) => `${e.do}/${e.q ?? e.id ?? e.type}@${e.t}`)).toEqual([]);
      }
    }
  });

  it('iki boss aynı dakikada değil; imza olay ve elit boss saatine denk gelmez', () => {
    const bt = [...S.bosses.at, S.bosses.finalAt].map(hm);
    for (let i = 1; i < bt.length; i++) expect(bt[i] - bt[i - 1]).toBeGreaterThanOrEqual(IV_MIN);
    for (const v of [...S.events, ...S.elites])
      for (const b of bt) expect(Math.abs(hm(v.at) - b)).toBeGreaterThanOrEqual(IV_MIN);
  });

  it('dalga ve elit tipi satırda tanıtıldıktan sonra gelir (tanıtım bandı denetimi)', () => {
    for (const v of S.events) expect(firstRowT(v.type), v.id).toBeLessThanOrEqual(hm(v.at));
    for (const e of sched(1).filter((x) => x.do === 'elite'))
      expect(firstRowT(e.type!), `elit ${e.time}`).toBeLessThanOrEqual(e.t);
  });

  it('boss sahadayken bildirim yok: gün kartları susturulur, yalnız boss/son/imza/elit geçer', () => {
    const up = { bossOn: true, since: 0 };
    for (const e of sched(1)) {
      const k = eventKind(e);
      if ((PASS_DO as readonly string[]).includes(e.do)) expect(k).toBe('pass');
      else expect(hushVerdict(k, up), `${e.do}/${e.q ?? ''}`).not.toBe('run');
    }
    // bildirim kartı ve boss akışı kartı da boss ayaktayken çıkmaz
    expect(hushVerdict('notice', up)).not.toBe('run');
    expect(hushVerdict('bossFlow', up)).toBe('drop');
  });

  it('zarf (modes.json evo kuralı): her kaynak çizelgede, açılış saatinden sonra en az bir kez', () => {
    const r = EVO_RULES[MODES.survivor.evo];
    expect(r?.src).toBe('zarf');
    const after = hm(r.after ?? '09:00'),
      ev = sched(1);
    for (const src of r.from ?? []) {
      const late = ev.filter((e) => e.do === src && e.t >= after);
      expect(late.length, src).toBeGreaterThan(0);
    }
  });
});
