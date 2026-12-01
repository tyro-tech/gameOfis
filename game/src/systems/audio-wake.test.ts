import { describe, expect, it } from 'vitest';
import { enqueue, fresh, PENDING_MAX, sessionType, wakeAction } from './audio-wake';

const on = { muted: false, hidden: false, stale: false };

describe('wakeAction', () => {
  it('askıda ya da kesintide (arama, Siri) dokunuş bağlamı sürdürür', () => {
    expect(wakeAction('suspended', on)).toBe('resume');
    expect(wakeAction('interrupted', on)).toBe('resume');
  });
  it("arka plandan dönüşte 'running' görünse de ilk dokunuşta tekmeler", () => {
    expect(wakeAction('running', { ...on, stale: true })).toBe('kick');
    expect(wakeAction('running', on)).toBe('none');
  });
  it('ses kapalı, sayfa gizli ya da bağlam kapalıyken dokunmaz', () => {
    expect(wakeAction('suspended', { ...on, muted: true })).toBe('none');
    expect(wakeAction('interrupted', { ...on, hidden: true })).toBe('none');
    expect(wakeAction('running', { ...on, stale: true, muted: true })).toBe('none');
    expect(wakeAction('closed', { ...on, stale: true })).toBe('none');
  });
});

describe('sessionType', () => {
  it("ses açıkken 'playback', kapalı/sessiz modda 'ambient'", () => {
    expect(sessionType(false, false)).toBe('playback');
    expect(sessionType(true, false)).toBe('ambient');
    expect(sessionType(false, true)).toBe('ambient');
  });
});

describe('bekleyen efekt kuyruğu', () => {
  it('aynı efekti bir kez tutar, sınırı aşınca en eskiyi atar', () => {
    let q = enqueue([], 'hit', 0);
    q = enqueue(q, 'hit', 10);
    expect(q).toEqual([{ n: 'hit', at: 10 }]);
    for (const n of ['a', 'b', 'c', 'd', 'e']) q = enqueue(q, n, 20);
    expect(q.length).toBe(PENDING_MAX);
    expect(q.map((x) => x.n)).toEqual(['b', 'c', 'd', 'e']);
  });
  it('bayatlayanı çalmaz', () => {
    const q = [
      { n: 'eski', at: 0 },
      { n: 'yeni', at: 900 },
    ];
    expect(fresh(q, 1000)).toEqual(['yeni']);
  });
});
