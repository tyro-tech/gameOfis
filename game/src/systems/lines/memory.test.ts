import { describe, expect, it } from 'vitest';
import { LineMemory, STREAM, emptyLineSave, fesihOf, noteShift, poolCap } from './memory';

describe('tek satır hafızası (D2)', () => {
  it('kalıcı akış kayda yazar, en yeni başta, tekrar yazılmaz, cap', () => {
    const sv = emptyLineSave(),
      m = new LineMemory(() => sv);
    for (const id of ['a', 'b', 'a', 'c']) m.note('k', { id }, { cap: 2 });
    expect(sv.hist.k).toEqual(['c', 'a']);
    expect(m.recent('k')).toEqual(['c', 'a']);
  });
  it('persist false: yalnız bu mesai; beginRun unutur', () => {
    const sv = emptyLineSave(),
      m = new LineMemory(() => sv);
    m.note('e', { id: 'x' }, { persist: false });
    expect(sv.hist).toEqual({});
    expect(m.recent('e', false)).toEqual(['x']);
    m.beginRun();
    expect(m.recent('e', false)).toEqual([]);
  });
  it('block = bu mesaide söylenenler, past = önceki mesailer (yaşıyla)', () => {
    const sv = { hist: { h: ['y2', 'y1'] }, seen: [] },
      m = new LineMemory(() => sv);
    m.beginRun();
    let mm = m.mem('h', { block: 24 });
    expect([...mm.block!]).toEqual([]);
    expect([...mm.past!]).toEqual([
      ['y2', 0],
      ['y1', 1],
    ]);
    m.note('h', { id: 'n1' }, { cap: 48, block: 24 });
    m.note('h', { id: 'y1' }, { cap: 48, block: 24 });
    mm = m.mem('h', { block: 24 });
    expect([...mm.block!]).toEqual(['y1', 'n1']);
    expect([...mm.past!]).toEqual([['y2', 0]]);
  });
  it('once satırı görüldü; seen kayıttan; markSeen tek kez', () => {
    const sv = emptyLineSave(),
      m = new LineMemory(() => sv);
    m.note('k', { id: 'o', once: true });
    m.markSeen('mid:bedo');
    m.markSeen('mid:bedo');
    expect(sv.seen).toEqual(['o', 'mid:bedo']);
    expect(m.seen().has('o')).toBe(true);
  });
  it('varsayılan tutma boyu havuz - 1 (1..6); akış anahtarları', () => {
    expect([poolCap(1), poolCap(2), poolCap(5), poolCap(40)]).toEqual([1, 1, 4, 6]);
    expect(STREAM.hero('pinar')).toBe('bark:pinar');
    expect(STREAM.lead('gm', 'flee')).toBe('bossLead:gm:flee');
  });
  it('Fesih geçmişi: bugünkü deneme, aynı nedenle seri, kazanınca sıfır; bozuk kayıt sıfır', () => {
    const sv = emptyLineSave();
    expect(fesihOf(sv)).toEqual({ last: null, streak: 0, today: 0 });
    noteShift(sv, false, 'can');
    noteShift(sv, false, 'can');
    expect(sv.fesih).toEqual({ last: 'can', streak: 2, today: 2 });
    noteShift(sv, false, 'gm');
    expect(sv.fesih).toEqual({ last: 'gm', streak: 1, today: 3 });
    noteShift(sv, false, '');
    expect(sv.fesih?.last).toBe('zombie');
    noteShift(sv, true);
    expect(sv.fesih).toEqual({ last: null, streak: 0, today: 0 });
    const bad = { hist: {}, seen: [], fesih: { last: 3, streak: NaN, today: -2 } } as unknown as typeof sv;
    expect(fesihOf(bad)).toEqual({ last: null, streak: 0, today: 0 });
  });
});
