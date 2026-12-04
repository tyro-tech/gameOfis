import { describe, expect, it } from 'vitest';
import {
  LeadClock,
  LeadTalk,
  clockTag,
  leadN,
  leadTune,
  leadTime,
  linePool,
  paceKey,
  pickLine,
  retinueMul,
  shotPasses,
  slotLocal,
  slotWorld,
  splitRetinue,
} from './boss-lead';
import { BOSS_LEAD } from '../data';

const F = { rows: [3, 4], gap: 16, back: 14, lead: 18, catchUp: 1.6 };

describe('BL1 boss lider: saf kurallar', () => {
  it("maiyet: boss'a en yakın n, kalanlar kaçar; eşitlikte sıra korunur, NaN kaçar", () => {
    const boss = { x: 0, y: 0 };
    const c = [
      { id: 'a', x: 50, y: 0 },
      { id: 'b', x: 10, y: 0 },
      { id: 'c', x: NaN, y: 0 },
      { id: 'd', x: 0, y: 10 },
      { id: 'e', x: 30, y: 0 },
    ];
    const r = splitRetinue(boss, c, 3);
    expect(r.join.map((e) => e.id)).toEqual(['b', 'd', 'e']);
    expect(r.flee.map((e) => e.id)).toEqual(['a', 'c']);
    expect(splitRetinue(boss, c, 0).join).toEqual([]);
    expect(splitRetinue(boss, [], 18)).toEqual({ join: [], flee: [] });
    expect(splitRetinue(boss, c, NaN).flee.length).toBe(5);
  });
  it('n ve süre veri aralığına kırpılır', () => {
    expect(leadN({ n: 18, nMin: 15, nMax: 20 })).toBe(18);
    expect(leadN({ n: 40, nMin: 15, nMax: 20 })).toBe(20);
    expect(leadN({ n: NaN, nMin: 15, nMax: 20 })).toBe(15);
    expect(leadTime({ timer: 75, timerMin: 60, timerMax: 90 })).toBe(75);
    expect(leadTime({ timer: 10, timerMin: 60, timerMax: 90 })).toBe(60);
    expect(leadN(BOSS_LEAD)).toBeGreaterThanOrEqual(15);
    expect(leadTime(BOSS_LEAD)).toBeGreaterThanOrEqual(60);
  });
  it("boss'a özel ayar veriden: Son Dakika Müdürü süresiz, Fazla Mesai süresiz", () => {
    expect(leadTune('m55', false).timed).toBe(false);
    expect(leadTune('can', false)).toEqual({
      n: leadN(BOSS_LEAD),
      T: leadTime(BOSS_LEAD),
      release: BOSS_LEAD.release,
      timed: true,
    });
    expect(leadTune('can', true).timed).toBe(BOSS_LEAD.ot.timer);
    const d = { ...BOSS_LEAD, boss: { gm: { n: 99, timer: 1 } } };
    expect(leadTune('gm', false, d)).toEqual({ n: d.nMax, T: d.timerMin, release: d.release, timed: true });
  });
  it("BL3 tempo: boss'a özel > pace.<quick|full> > genel; süre aralığa kırpılır; quick verilmezse tempo yok", () => {
    expect(paceKey(true)).toBe('quick');
    expect(paceKey(false)).toBe('full');
    const d = {
      ...BOSS_LEAD,
      timer: 80,
      timerMin: 40,
      timerMax: 90,
      release: 10,
      retinue: { hp: 0.5, dmg: 0.5, boss: 0.5 },
      pace: {
        quick: { timer: 45, release: 4, retinue: { hp: 0.6, dmg: 0.7, boss: 0.8 } },
        full: { timer: 20 },
      },
      boss: { gm: { timer: 70 } },
    };
    expect(leadTune('can', false, d, true)).toMatchObject({ T: 45, release: 4 });
    expect(leadTune('can', false, d, false)).toMatchObject({ T: 40, release: 10 }); // 20 → timerMin
    expect(leadTune('can', false, d)).toMatchObject({ T: 80, release: 10 });
    expect(leadTune('gm', false, d, true).T).toBe(70);
    expect(retinueMul(d, true)).toEqual({ hp: 0.6, dmg: 0.7, boss: 0.8 });
    expect(retinueMul(d, false)).toEqual({ hp: 0.5, dmg: 0.5, boss: 0.5 }); // full'de retinue yok: genel
    expect(retinueMul(d)).toEqual({ hp: 0.5, dmg: 0.5, boss: 0.5 });
    // bozuk serbest kalma: 0 (LeadClock'ta 0 = öfke sürer; negatif/NaN olmaz)
    expect(leadTune('can', false, { ...d, pace: { quick: { release: NaN } } }, true).release).toBe(0);
    // gerçek veri: iki tempo da aralıkta
    for (const q of [true, false]) {
      const t = leadTune('can', false, BOSS_LEAD, q);
      expect(t.T).toBeGreaterThanOrEqual(BOSS_LEAD.timerMin);
      expect(t.T).toBeLessThanOrEqual(BOSS_LEAD.timerMax);
      expect(t.release).toBeGreaterThan(0);
    }
    // F2: Cenk'in onayladığı lider süresi 60–90 sn; tam tempo 60 (BL3'ün 35'i aralık dışıydı)
    expect(BOSS_LEAD.timerMin).toBe(60);
    expect(BOSS_LEAD.timerMax).toBeLessThanOrEqual(90);
    expect(leadTune('can', false, BOSS_LEAD, false).T).toBe(60);
    expect(leadTune('can', false, BOSS_LEAD, true).T).toBe(90);
  });
  it('BL3 kök neden: maiyete çarpan mermi delip geçer; boss, kaçan ve sıradan düşman mermiyi yer', () => {
    expect(shotPasses({ lead: 'f' })).toBe(true);
    expect(shotPasses({ lead: 'x' })).toBe(false);
    expect(shotPasses({})).toBe(false);
  });
  it('formasyon: boss önde, sıralar arkada ve ortalı; taşan son sıra genişliğiyle sürer', () => {
    expect(slotLocal(0, F)).toEqual({ back: 18, side: -16 });
    expect(slotLocal(1, F)).toEqual({ back: 18, side: 0 });
    expect(slotLocal(3, F)).toEqual({ back: 32, side: -24 });
    expect(slotLocal(7, F)).toEqual({ back: 46, side: -24 }); // 3 + 4 sonrası yine 4'lük
    // boss sağa (+x) gidiyor: maiyet solda (−x)
    const w = slotWorld(1, 1, 0, F);
    expect(w.dx).toBeCloseTo(-18);
    expect(w.dy).toBeCloseTo(0);
    for (let i = 0; i < 20; i++) expect(slotWorld(i, 0, 1, F).dy).toBeLessThan(0);
  });
  it('süre: run → öfke → serbest; Fazla Mesai (timed false) hep tutar', () => {
    const c = new LeadClock(75, 45);
    expect(c.holds).toBe(true);
    expect(c.step(74)).toBe(null);
    expect(c.step(NaN)).toBe(null);
    expect(c.step(2)).toBe('rage');
    expect(c.left).toBe(0);
    expect(c.holds).toBe(true);
    expect(c.step(44)).toBe(null);
    expect(c.step(1)).toBe('free');
    expect(c.holds).toBe(false);
    expect(c.step(100)).toBe(null);
    const ot = new LeadClock(75, 45, false);
    expect(ot.step(500)).toBe(null);
    expect(ot.holds).toBe(true);
    const never = new LeadClock(60, 0);
    never.step(61);
    expect(never.step(1e6)).toBe(null);
    expect(never.holds).toBe(true);
  });
  it('plaka sayacı', () => {
    expect(clockTag(75)).toBe('1:15');
    expect(clockTag(59.2)).toBe('1:00');
    expect(clockTag(0)).toBe('0:00');
    expect(clockTag(NaN)).toBe('0:00');
    expect(clockTag(-3)).toBe('0:00');
  });
  it('balon akışı: sırayla, balon varken beklemez, gap sonra; atla ve yeniden dene', () => {
    const t = new LeadTalk(['flee', 'join', 'flee'], [1, 1], () => 0.5);
    expect(t.next(0.5, false)).toBe(null);
    expect(t.next(0.6, false)).toBe('flee');
    t.said();
    expect(t.next(5, true)).toBe(null); // balon hâlâ ekranda: sayaç işlemez
    expect(t.next(0.5, false)).toBe(null);
    expect(t.next(0.6, false)).toBe('join');
    t.skip();
    expect(t.next(0, false)).toBe('flee');
    for (let i = 0; i < 4; i++) {
      t.retry();
      expect(t.next(0.5, false)).toBe('flee');
    }
    t.retry(); // 5. deneme: atla
    expect(t.done).toBe(true);
    expect(t.next(10, false)).toBe(null);
  });
  it("satır havuzu: ilk kaçan boss'a özel, sonra genel; boş havuzda null", () => {
    const L = { 'bossLead.join.gm': ['j'], 'bossLead.flee': ['f'], 'bossLead.flee.gm': ['fg'] };
    expect(linePool('join', 'gm', false, L)).toEqual(['j']);
    expect(linePool('flee', 'gm', true, L)).toEqual(['fg']);
    expect(linePool('flee', 'gm', false, L)).toEqual(['f']);
    expect(linePool('flee', 'can', true, L)).toEqual(['f']);
    expect(linePool('join', 'can', false, L)).toEqual([]);
    expect(pickLine([], [], 0.3, (s) => s)).toBe(null);
    // tekrar önleme: bir önceki satır başka aday varken gelmez
    for (let r = 0; r < 1; r += 0.05) expect(pickLine(['a', 'b', 'c'], ['a'], r, (s) => s)).not.toBe('a');
  });
});
