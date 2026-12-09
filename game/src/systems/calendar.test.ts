// F4H: Hikâye ile Survivor ayrı takvim. Saf: kapsam değişimi, Hikâye sonu Survivor finalini/R20'yi kapatmaz, iki
// takvim birbirini yürütmez, bayraklar kapalıyken tek takvim (bugünkü oyun).
import { describe, expect, it } from 'vitest';
import { calOf, finaleSeen, scopeOf, useScope } from './calendar';
import { gradeOpen } from './faz3';
import { calScope } from './hub-room';
import { MENU_MODES } from './mode-menu';
import { ORDER } from './unlocks';
import type { RunResult } from './meta';
import { applyResult, isFinale } from './run-result';
import type { SaveData } from './save';
import { defaults } from './save-migrate';
import { chooseEnd } from './story-arc';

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
/** Bir gün oyna (kapsamın takvimiyle): `Save.weekNo()`, `dayIdx()` gibi hafta/Cuma üst düzey günden. */
const play = (sv: SaveData, slice: string | null, win = true) => {
  const week = Math.floor(sv.day / 5) + 1,
    friday = sv.day % 5 === 4;
  return applyResult(
    sv,
    { mode: slice ? 'story' : 'survivor' },
    { rule: 'day', run: run({ week, win }), friday, goals: null, slice },
  );
};

describe('kapsam değişimi', () => {
  it('yeni kayıt Survivor kapsamında; Hikâye takvimi Pazartesi’de park', () => {
    const sv = save();
    expect(scopeOf(sv)).toBe('survivor');
    expect(calOf(sv, 'story')).toEqual({ of: 'story', day: 0, tries: 0, next: null, lastTwist: null });
  });
  it('gir → çık: iki takvim yer değiştirir, gidiş dönüş kayıpsız; aynı kapsam dokunmaz', () => {
    const sv = save({ day: 12, tries: 0, next: 'tw_kahve', lastTwist: 'tw_kahve' });
    sv.cal = { of: 'story', day: 6, tries: 1, next: null, lastTwist: 'murat' };
    const snap = structuredClone(sv);
    expect(useScope(sv, 'survivor')).toBe(false);
    expect(useScope(sv, 'story')).toBe(true);
    expect([sv.day, sv.tries, sv.next, sv.lastTwist]).toEqual([6, 1, null, 'murat']);
    expect(sv.cal).toEqual({ of: 'survivor', day: 12, tries: 0, next: 'tw_kahve', lastTwist: 'tw_kahve' });
    expect(calOf(sv, 'survivor').day).toBe(12);
    expect(calOf(sv, 'story')).toBe(sv);
    expect(useScope(sv, 'story')).toBe(false);
    useScope(sv, 'survivor');
    expect(sv).toEqual(snap);
  });
  it('final görüldü mü oynanan kapsamdan: Hikâye’de story.done, Survivor’da finale', () => {
    const sv = save({ finale: 'kal' });
    expect(finaleSeen(sv)).toBe(true);
    useScope(sv, 'story');
    expect(finaleSeen(sv)).toBe(false);
    sv.story.done = 'kal';
    expect(finaleSeen(sv)).toBe(true);
  });
});

describe('Hikâye ve Survivor birbirini yürütmez', () => {
  it('Hikâye’de kazanılan günler Survivor takvimini ve twist’ini değiştirmez', () => {
    const sv = save({ day: 3, next: 'tw_kahve', lastTwist: 'tw_kahve' });
    useScope(sv, 'story');
    for (let i = 0; i < 4; i++) play(sv, 'story');
    play(sv, 'story', false); // Fesih: aynı gün
    expect(sv.day).toBe(4);
    useScope(sv, 'survivor');
    expect([sv.day, sv.next, sv.lastTwist]).toEqual([3, 'tw_kahve', 'tw_kahve']);
    expect(calOf(sv, 'story').day).toBe(4);
  });
  it('Survivor’da kazanılan günler Hikâye takvimini değiştirmez (tersi)', () => {
    const sv = save();
    sv.cal = { of: 'story', day: 7, tries: 2, next: 'murat', lastTwist: 'murat' };
    for (let i = 0; i < 3; i++) play(sv, null);
    expect(sv.day).toBe(3);
    expect(sv.cal).toEqual({ of: 'story', day: 7, tries: 2, next: 'murat', lastTwist: 'murat' });
    useScope(sv, 'story');
    expect([sv.day, sv.tries, sv.next]).toEqual([7, 2, 'murat']);
  });
  it('Hikâye takviminde H3 Cuma (İstifa sonrası) Survivor finalini tetiklemez', () => {
    const sv = save();
    useScope(sv, 'story');
    sv.day = 14;
    const fx = play(sv, 'story');
    expect(fx.rule === 'day' && [fx.finale, fx.storyEnd]).toEqual([false, false]);
  });
});

describe('Hikâye’yi bitir → Survivor 3. hafta finali hâlâ tetiklenir ve R20’yi açar', () => {
  for (const kind of ['kal', 'istifa'] as const)
    it(`Hikâye sonu ${kind}`, () => {
      const sv = save({ day: 14, tour: 2 }); // Survivor H3 Cuma sabahı
      if (kind === 'istifa') {
        sv.clues = ['h1-pzt', 'h1-sal', 'h1-car', 'h1-per', 'h2-pzt', 'h2-sal', 'h2-car', 'h2-per'];
        sv.rel = { mahmut: 3, timur: 3, hale: 3 } as SaveData['rel'];
      }
      // Hikâye: H2 Cuma kazanılır → final, son seçilir
      useScope(sv, 'story');
      sv.day = 9;
      const fx = play(sv, 'story');
      expect(fx.rule === 'day' && [fx.finale, fx.storyEnd]).toEqual([true, true]);
      expect(chooseEnd(sv, kind, 'pinar')).not.toBeNull();
      expect([sv.story.done, sv.finale, gradeOpen(sv)]).toEqual([kind, undefined, 0]);
      // Ana menü → Survivor: takvim kaldığı yerde (H3 Cuma), final bir kez tetiklenir
      useScope(sv, 'survivor');
      expect(sv.day).toBe(14);
      expect(isFinale(sv, run({ week: 3 }), true)).toBe(true);
      const sf = play(sv, null);
      expect(sf.rule === 'day' && [sf.finale, sf.storyEnd]).toEqual([true, false]);
      sv.finale = 'kal'; // UIScene: Survivor finali seçimi
      expect(gradeOpen(sv)).toBe(1); // R20 açılır
      expect(sv.story.done).toBe(kind); // Hikâye sonu yerinde
    });
});

describe('bayraklar kapalı: tek takvim (bugünkü oyun)', () => {
  it('ocak kapalıyken seçilebilen her mod ve persona Survivor kapsamında (Hikâye modu yalnız mod menüsüyle)', () => {
    for (const p of ORDER)
      for (const m of MENU_MODES.filter((x) => x !== 'story'))
        expect(calScope(m, p, ''), `${m}/${p}`).toBe('survivor');
    expect(calScope('story', 'pinar', '')).toBe('story'); // mod menüsünden Hikâye (bayrak `?modes`)
  });
  it('Hikâye dilimi yalnız Hikâye modunda (F4I): Survivor bayrakla da Survivor takviminde', () => {
    expect(calScope('story', 'pinar', '?ocak&modes')).toBe('story');
    expect(calScope('story', 'pinar', '')).toBe('story');
    expect(calScope('survivor', 'pinar', '?ocak')).toBe('survivor');
    expect(calScope('survivor', 'mahmut', '?ocak')).toBe('survivor');
    expect(calScope('overtime', 'pinar', '?ocak')).toBe('survivor');
  });
  it('kapsam hiç değişmezse sonuç eskisiyle aynı: Survivor H3 Cuma finali, kayıtta park takvimi dokunulmaz', () => {
    const sv = save({ day: 14 }),
      cal0 = structuredClone(sv.cal);
    const fx = play(sv, null);
    expect(fx.rule === 'day' && [fx.finale, fx.storyEnd, sv.day]).toEqual([true, false, 15]);
    expect(sv.cal).toEqual(cal0);
  });
});
