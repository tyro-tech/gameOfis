import { describe, expect, it } from 'vitest';
import { Save } from '../save';
import { runCtx } from './book';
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
    Save.data.lines = keep;
  });
});
