import { describe, expect, it } from 'vitest';
import { EVENTS, clockStr, type DayEvent } from '../data';
import { BOSS_SPAN, LATE_BOSS, evenBossMinutes, evenBosses, minLabel, minT } from './boss-schedule';
import { AGENDAS, scaleEvents, shiftBosses } from './agenda';

const last = <T>(a: readonly T[]) => a[a.length - 1];

const labels = (n: number, m55: boolean) => evenBossMinutes(n, m55).map(minLabel);
const bossTimes = (ev: readonly DayEvent[]) =>
  ev.filter((e) => e.do === 'boss').map((e) => [e.type, e.time, e.t] as const);

describe('boss takvimi: 12:00–16:00 eşit, m55 17:55 (F5O)', () => {
  it('kural tablosu: m55 varken son boss 16:00, yokken 17:00; tek boss 12:00', () => {
    expect(labels(1, true)).toEqual(['12:00']);
    expect(labels(2, true)).toEqual(['12:00', '16:00']);
    expect(labels(3, true)).toEqual(['12:00', '14:00', '16:00']);
    expect(labels(4, true)).toEqual(['12:00', '13:20', '14:40', '16:00']);
    expect(labels(5, true)).toEqual(['12:00', '13:00', '14:00', '15:00', '16:00']);
    expect(labels(2, false)).toEqual(['12:00', '17:00']);
    expect(labels(3, false)).toEqual(['12:00', '14:30', '17:00']);
    expect(labels(4, false)).toEqual(['12:00', '13:40', '15:20', '17:00']);
  });
  it('aralıklar eşit (dakika yuvarlaması ±1), sıra artan; bozuk n boş', () => {
    for (const m55 of [true, false])
      for (let n = 2; n <= 6; n++) {
        const a = evenBossMinutes(n, m55),
          gaps = a.slice(1).map((x, i) => x - a[i]);
        expect(a[0]).toBe(BOSS_SPAN.from);
        expect(last(a)).toBe(m55 ? BOSS_SPAN.toWithM55 : BOSS_SPAN.toAlone);
        expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1);
      }
    for (const n of [0, -1, NaN, Infinity]) expect(evenBossMinutes(n, true)).toEqual([]);
  });
  it('dakika → oyun sn: HUD saati aynı dakikayı gösterir (aşağı yuvarlama altına düşmez)', () => {
    for (let m = 0; m <= 540; m += 5) expect(clockStr(minT(m))).toBe(minLabel(m));
  });
  it('events.json zaten kurala uygun (veri ile kural aynı); m55 17:55 yerinde', () => {
    const now = bossTimes(EVENTS),
      even = bossTimes(evenBosses(EVENTS));
    expect(now).toEqual(even);
    expect(now).toEqual([
      ['kuyruk', '12:00', 300],
      ['can', '13:20', 433.34],
      ['bedo', '14:40', 566.67],
      ['gm', '16:00', 700],
      [LATE_BOSS, '17:55', 891],
    ]);
    // HUD saati etiketle aynı dakika (m55 t 891 = HUD 17:54; etiket "17:55" eskiden beri, kaydırılmaz)
    for (const [type, time, t] of now) if (type !== LATE_BOSS) expect(clockStr(t)).toBe(time);
  });
  it('eski çizelge girse de yeniden dağıtır; girdi değişmez, sıra korunur', () => {
    const old: DayEvent[] = [
      { t: 300, do: 'boss', type: 'kuyruk', time: '12:00' },
      { t: 600, do: 'boss', type: 'can', time: '15:00' },
      { t: 750, do: 'boss', type: 'bedo', time: '16:30' },
      { t: 850, do: 'boss', type: 'gm', time: '17:30' },
      { t: 891, do: 'boss', type: 'm55', time: '17:55' },
      { t: 900, do: 'end' },
    ];
    const copy = structuredClone(old),
      out = evenBosses(old);
    expect(old).toEqual(copy);
    expect(out.filter((e) => e.do === 'boss').map((e) => e.time)).toEqual([
      '12:00',
      '13:20',
      '14:40',
      '16:00',
      '17:55',
    ]);
    expect(last(out)!.do).toBe('end');
  });
  it('gündem kaydırması eşit takvimin üstünde: Sunum bedo erken (14:24), sıra ve m55 korunur', () => {
    const sunum = AGENDAS.find((a) => a.id === 'sunum');
    const ev = shiftBosses(
      scaleEvents(evenBosses(EVENTS)),
      Object.fromEntries(Object.entries(sunum?.boss ?? {}).map(([k, v]) => [k, { hp: 1, ...v }])),
    );
    const b = ev.filter((e) => e.do === 'boss');
    expect(b.map((e) => e.type)).toEqual(['kuyruk', 'can', 'bedo', 'gm', 'm55']);
    expect(b.find((e) => e.type === 'bedo')!.time).toBe(clockStr(540));
    expect(last(b)!.time).toBe('17:55');
  });
});
