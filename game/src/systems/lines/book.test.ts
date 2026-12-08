import { describe, expect, it } from 'vitest';
import { Save } from '../save';
import { BOOK, answerIn, lineById, runCtx } from './book';
import { eligible, pickLine } from './pick';
import { emptyLineSave } from './memory';

describe('koşul sözlüğünün oyuncu durumu (runCtx, D2)', () => {
  it('ilk deneme 1; Fesih sonrası aynı gün 2; seri yalnız neden bağlamdaysa', () => {
    const keep = Save.data.lines;
    Save.data.lines = emptyLineSave();
    expect(runCtx()).toMatchObject({ tries: 1, fesihToday: 0, deathStreak: 0 });
    expect(runCtx().lastDeath).toBeUndefined();
    Save.data.lines.fesih = { last: 'kuyruk', streak: 2, today: 2 };
    expect(runCtx(new Set(['kuyruk']))).toMatchObject({ tries: 3, lastDeath: 'kuyruk', deathStreak: 2 });
    expect(runCtx(new Set(['gm']))).toMatchObject({ tries: 3, lastDeath: 'kuyruk', deathStreak: 0 });
    // konu verilince (giriş kartı): geçmiş yalnız konu son Fesih nedeniyse görünür
    expect(runCtx(new Set(['kuyruk']), 'kuyruk')).toMatchObject({ lastDeath: 'kuyruk', deathStreak: 2 });
    const other = runCtx(new Set(['can', 'kuyruk']), 'can');
    expect(other).toMatchObject({ tries: 3, deathStreak: 0 });
    expect(other.lastDeath).toBeUndefined();
    Save.data.lines = keep;
  });
});

describe('Faz 1 koşullu satırlar sahada (Pınar, bark)', () => {
  const ids = (on: string, tags: string[]) => {
    const T = new Set(tags);
    return eligible(BOOK, { ch: 'bark', who: 'pinar', on, tags: T, ...runCtx(T) }).map((l) => l.id);
  };
  it('ilk denemede yok; aynı gün yeniden denemede tekrar satırları, son Fesih boss’u gelince intikam ve seri', () => {
    const keep = Save.data.lines;
    Save.data.lines = emptyLineSave();
    expect(ids('start', []).some((id) => id.includes('.retry.'))).toBe(false);
    expect(ids('boss', ['can']).some((id) => id.includes('.revenge.') || id.includes('.streak.'))).toBe(
      false,
    );
    Save.data.lines.fesih = { last: 'can', streak: 2, today: 2 };
    expect(ids('start', [])).toEqual(
      expect.arrayContaining(['quip.pinar.start.retry.1', 'quip.pinar.start.retry.2']),
    );
    expect(ids('start', [])).not.toContain('quip.pinar.start.retry.3'); // 4. denemeden sonra
    expect(ids('boss', ['can'])).toEqual(
      expect.arrayContaining(['quip.pinar.boss.revenge.1', 'quip.pinar.boss.streak.1']),
    );
    expect(ids('boss', ['gm'])).not.toContain('quip.pinar.boss.streak.1'); // seri yalnız aynı boss
    expect(ids('boss', ['gm'])).not.toContain('quip.pinar.boss.revenge.1');
    // sahada son Fesih boss'u varken başka boss'un giriş kartı: onun intikam/seri satırı o karta çıkmaz (about)
    const T2 = new Set(['gm', 'can']),
      card = eligible(BOOK, { ch: 'bark', who: 'pinar', on: 'boss', tags: T2, ...runCtx(T2, 'gm') }).map(
        (l) => l.id,
      );
    expect(card.some((id) => id.includes('.revenge.') || id.includes('.streak.'))).toBe(false);
    // seri satırı (pri 2) yumuşak: çoğunlukla o, kalan zarda intikam ya da genel
    let n = 0;
    const T = new Set(['can']);
    for (let i = 0; i < 100; i++)
      if (
        pickLine(BOOK, { ch: 'bark', who: 'pinar', on: 'boss', tags: T, ...runCtx(T) }, {}, i / 100)?.id ===
        'quip.pinar.boss.streak.1'
      )
        n++;
    expect(n).toBe(75);
    Save.data.lines = keep;
  });
});

describe('kart cevabı bağlamda (answerIn, F1Z gece kararı 12)', () => {
  it('again.2: seri < 2 intikam (bugünkü), aynı boss’tan seri ≥ 2 seri satırı; başka persona ilk hedef', () => {
    const keep = Save.data.lines;
    Save.data.lines = emptyLineSave();
    const again = lineById('bossq.can.again.2'),
      T = new Set(['can']),
      ans = (who = 'pinar') =>
        answerIn(again, { ch: 'bark', who, on: 'boss', tags: T, ...runCtx(T, 'can') })?.id;
    Save.data.lines.fesih = { last: 'can', streak: 1, today: 1 };
    expect(ans()).toBe('quip.pinar.boss.revenge.1');
    Save.data.lines.fesih = { last: 'can', streak: 2, today: 2 };
    expect(ans()).toBe('quip.pinar.boss.streak.1');
    expect(ans('mahmut')).toBe('quip.pinar.boss.revenge.1'); // konuşmacı tutmaz → answerOf (kart cevabı yok)
    Save.data.lines = keep;
  });
});
