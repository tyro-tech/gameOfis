// Gün Defteri (ADR 0021; kabul ölçütleri docs/design/dynamic-dialogue-facts.md §5.1). Saf: Phaser yok.
import { describe, expect, it } from 'vitest';
import { useScope } from '../calendar';
import { CH, choiceFlags, record, recordQuiet } from '../choices';
import { NEXTFX } from '../../data';
import { dailyPlan } from '../daily';
import type { RunResult } from '../meta';
import { Rng } from '../rng';
import { applyResult } from '../run-result';
import type { SaveData } from '../save';
import { defaults } from '../save-migrate';
import { dayCd } from './adapt';
import {
  DAY_CAP,
  FLAG_RULES,
  KUS,
  activeFlags,
  dayFacts,
  dayStamp,
  dayTags,
  noteDay,
  prevPickOf,
  teaBase,
  teaMod,
  yesterdayOf,
  type DayBook,
  type DayEnd,
} from './day-log';
import { LineMemory } from './memory';
import { indexLines, pickLine, specificity, weightOf } from './pick';
import type { Line, PickCtx } from './types';
import { dayCondIssues } from './validate';

const end = (o: Partial<DayEnd> = {}): DayEnd => ({
  scope: 'story',
  tour: 1,
  day: 0,
  persona: 'pinar',
  win: true,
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
  kills: 200,
  level: 15,
  t: 900,
  rule: 'pzt',
  week: 1,
  persona: 'pinar',
  ...o,
});
/** Hikâye takviminde gün kuralıyla bir mesai sonu (gerçek akış: applyResult → applyDayEnd). */
function shift(sv: SaveData, r: Partial<RunResult> = {}) {
  applyResult(sv, { mode: 'story' }, { rule: 'day', run: run(r), friday: sv.day % 5 === 4, goals: null });
}
const story = (o: Partial<SaveData> = {}) => {
  const sv = save(o);
  useScope(sv, 'story');
  if (o.day !== undefined) sv.day = o.day;
  return sv;
};

describe('Defter yazımı (§1.4)', () => {
  it('Fesih, Fesih, kazanç: aynı gün tek kayıt, tries 3, killers sırası, bossBeat birleşimi', () => {
    const sv = story({ day: 2 });
    shift(sv, { win: false, killer: 'kuyruk', met: ['kuyruk'] });
    shift(sv, { win: false, killer: 'can', met: ['kuyruk', 'can'], bosses: [{ type: 'kuyruk', sec: 50 }] });
    record(sv, 'murat', 'cut');
    shift(sv, { met: ['can', 'bedo'], bosses: [{ type: 'can', sec: 40 }] });
    const L = sv.lines.days!.story!;
    expect(L).toHaveLength(1);
    expect(L[0]).toMatchObject({
      tour: 1,
      day: 2,
      week: 1,
      dow: 2,
      win: true,
      tries: 3,
      killers: ['kuyruk', 'can'],
      bossMet: ['kuyruk', 'can', 'bedo'],
      bossBeat: ['kuyruk', 'can'],
      pick: { murat: 'cut' },
    });
    expect(L[0].flags).toEqual([{ id: KUS, until: 3 }]);
    expect(sv.day).toBe(3);
    expect(sv.lines.days!.survivor).toBeUndefined();
  });
  it('cevapsız sahne `quiet`, ilişki değişikliği denemeler boyu toplanır', () => {
    const b: DayBook = {};
    noteDay(b, end({ win: false, killer: 'zombie', secim: { rel: { murat: -1 } } }));
    noteDay(
      b,
      end({ secim: { boss: 'b', bossType: 'bedo', quiet: ['murat'], rel: { murat: -1, bedo: -1 } } }),
    );
    expect(b.story![0]).toMatchObject({
      pick: { murat: 'quiet', boss: 'b', bossType: 'bedo' },
      relDelta: { murat: -2, bedo: -1 },
      killers: ['zombie'],
    });
  });
  it('8. gün en eski kaydı düşürür (takvim başına 7, en yeni başta)', () => {
    const b: DayBook = {};
    for (let d = 0; d < 8; d++) noteDay(b, end({ day: d }));
    expect(b.story!.map((x) => x.day)).toEqual([7, 6, 5, 4, 3, 2, 1]);
    expect(b.story).toHaveLength(DAY_CAP);
  });
  it('Vaka (`daily`) ve Fazla Mesai deftere yazmaz', () => {
    const sv = save({ day: 6, runs: 9 });
    applyResult(
      sv,
      { mode: 'daily' },
      { rule: 'daily', run: run(), plan: dailyPlan('2026-12-04'), first: true },
    );
    applyResult(sv, { mode: 'overtime' }, {
      rule: 'overtime',
      how: 'dead',
      persona: 'pinar',
      min: 120,
      score: 50,
      hoursDone: 2,
      pacePay: 1,
      week: 1,
    } as never);
    expect(sv.lines.days).toBeUndefined();
  });
  it('seçim bayrakları `fx.flag`tan (Lafı kes → murat.kus; cevapsız yazmaz)', () => {
    const s = {} as { secim?: never };
    record(s, 'murat', 'cut');
    record(s, 'boss', 'b');
    expect(choiceFlags((s as { secim: never }).secim)).toEqual([KUS, 'boss.kizgin']);
    const q = {};
    recordQuiet(q, 'murat');
    expect(choiceFlags((q as { secim: never }).secim)).toEqual([]);
    expect(CH.scenes.murat.fx.cut.flag).toBe(KUS);
    expect(Object.keys(FLAG_RULES).sort()).toEqual(
      ['boss.kizgin', 'mudur.kizgin', 'murat.dinledi', KUS].sort(),
    );
  });
});

describe('Okuma ve son kullanma (§1.5)', () => {
  const book = () => {
    const b: DayBook = {};
    noteDay(b, end({ day: 4, secim: { murat: 'cut' }, flags: [KUS] }));
    return b;
  };
  it('gün d+1’de yPick tutar, d+2’de tutmaz', () => {
    const b = book();
    expect(dayFacts(b, 'story', 1, 5).yPick).toEqual({ murat: 'cut' });
    expect(dayFacts(b, 'story', 1, 6).yPick).toBeUndefined();
    expect(yesterdayOf(b, 'story', 1, 6)).toBeNull();
  });
  it('aynı gün ikinci denemede y.* satırı varsayılan `cd 1` gün yüzünden gelmez', () => {
    const l = dayCd({
      id: 'y.1',
      group: 'y',
      ch: 'hub',
      who: 'murat',
      on: 'talk',
      text: 'y',
      pri: 3,
      when: { yPick: { murat: 'cut' } },
    });
    expect(l.cd).toBe(1);
    const filler: Line = { id: 'f.1', group: 'f', ch: 'hub', who: 'murat', on: 'talk', text: 'f' },
      ix = indexLines([l, filler]),
      mem = new LineMemory(),
      now = dayStamp('story', 1, 5),
      x: PickCtx = { ch: 'hub', who: 'murat', on: 'talk', now, ...dayFacts(book(), 'story', 1, 5) },
      o = { day: true };
    const first = pickLine(ix, x, mem.mem('hub:murat', o), 0.5)!;
    expect(first.id).toBe('y.1');
    mem.note('hub:murat', first, o, 2, now);
    mem.beginRun(); // yeniden deneme: mesai içi bellek silinir, gün damgası kayıtta kalır
    expect(pickLine(ix, x, mem.mem('hub:murat', o), 0.5)?.id).toBe('f.1');
    // ertesi gün `cd` dolar ama "dün" artık başka gün: satır kendi koşuluyla düşer
    expect(
      pickLine(
        ix,
        { ch: 'hub', who: 'murat', on: 'talk', now: now + 1, ...dayFacts(book(), 'story', 1, 6) },
        mem.mem('hub:murat', o),
        0.5,
      )?.id,
    ).toBe('f.1');
    // başka takvimin damgası (geride kalan an) bekletmez
    expect(pickLine(ix, { ...x, now: 3 }, { at: { 'y.1': now } }, 0.5)?.id).toBe('y.1');
  });
  it('prevPick.mudur: Salı b → Perşembe tutar → sonraki Salı tutmaz', () => {
    const b: DayBook = {};
    noteDay(b, end({ day: 1, secim: { murat: 'a', mudur: 'b' }, flags: ['mudur.kizgin'] }));
    noteDay(b, end({ day: 2, secim: { murat: 'a', boss: 'a', bossType: 'bedo' } }));
    expect(prevPickOf(b, 'story', 1, 3)).toMatchObject({ mudur: 'b' });
    expect(activeFlags(b, 'story', 1, 3, FLAG_RULES)).toContain('mudur.kizgin');
    noteDay(b, end({ day: 3, secim: { murat: 'a', mudur: 'a' } }));
    noteDay(b, end({ day: 4, secim: { murat: 'a' } }));
    noteDay(b, end({ day: 5, secim: { murat: 'a' } }));
    const tue = dayFacts(b, 'story', 1, 6, FLAG_RULES);
    expect(tue.prevPick?.mudur).toBe('a');
    // müdür sahnesi bir kez daha oynandı: kızgınlık bayrağı da tükendi
    expect(tue.flags?.has('mudur.kizgin') ?? false).toBe(false);
  });
  it('bayrak `until` gününe kadar: murat.kus ertesi gün var, iki gün sonra yok', () => {
    const b = book();
    expect([...(dayFacts(b, 'story', 1, 5, FLAG_RULES).flags ?? [])]).toEqual([KUS]);
    expect(dayFacts(b, 'story', 1, 6, FLAG_RULES).flags).toBeUndefined();
  });
  it('takvim: Hikâye defteri Survivor bağlamına sızmaz; Survivor bağlamında y.* tanımsız (dalga 1)', () => {
    const b = book();
    noteDay(b, end({ scope: 'survivor', tour: 0, day: 4, secim: { murat: 'a' } }));
    expect(b.survivor).toHaveLength(1);
    expect(dayFacts(b, 'survivor', 0, 5)).toEqual({});
    expect(dayFacts(b, 'story', 1, 5).yPick).toEqual({ murat: 'cut' });
  });
  it('tur: yeni turda eski turun kaydı "dün" sayılmaz', () => {
    const b = book();
    expect(yesterdayOf(b, 'story', 2, 5)).toBeNull();
    expect(dayFacts(b, 'story', 2, 5)).toEqual({});
    expect(dayStamp('story', 2, 0)).toBeGreaterThan(dayStamp('story', 1, 9));
  });
  it('personaChanged dünkü persona ile bugünkü karşılaştırılır; relDelta eksik eksen 0', () => {
    const b: DayBook = {};
    noteDay(b, end({ day: 0, persona: 'ibo', secim: { rel: { murat: -1 } } }));
    const f = dayFacts(b, 'story', 1, 1),
      ix = indexLines([
        { id: 'p.1', group: 'p', ch: 'cut', who: 'x', on: 'o', text: 'p', when: { personaChanged: true } },
        {
          id: 'r.1',
          group: 'r',
          ch: 'cut',
          who: 'x',
          on: 'r',
          text: 'r',
          when: { relDelta: { murat: { max: -1 }, bedo: { max: 0 } } },
        },
      ]);
    expect(f.yPersona).toBe('ibo');
    expect(pickLine(ix, { ch: 'cut', who: 'x', on: 'o', persona: 'pinar', ...f }, {}, 0)?.id).toBe('p.1');
    expect(pickLine(ix, { ch: 'cut', who: 'x', on: 'o', persona: 'ibo', ...f }, {}, 0)).toBeNull();
    expect(pickLine(ix, { ch: 'cut', who: 'x', on: 'r', ...f }, {}, 0)?.id).toBe('r.1');
    expect(pickLine(ix, { ch: 'cut', who: 'x', on: 'r' }, {}, 0)).toBeNull();
  });
  it('etiket takma adları (npc, bark): ypick, ybeat, ykill, ytries, flag; murat.kus → mod:muratkus (twist yoksa)', () => {
    const b: DayBook = {};
    noteDay(b, end({ day: 0, win: false, killer: 'kuyruk' }));
    noteDay(b, end({ day: 0, win: false, killer: 'kuyruk' }));
    noteDay(b, end({ day: 0, beat: ['gm'], secim: { murat: 'cut' }, flags: [KUS] }));
    const f = dayFacts(b, 'story', 1, 1, FLAG_RULES);
    expect(dayTags(f, null).sort()).toEqual(
      ['ypick:murat-cut', 'ybeat:gm', 'ykill:kuyruk', 'ytries:3+', `flag:${KUS}`, 'mod:muratkus'].sort(),
    );
    expect(dayTags(f, 'murat')).not.toContain('mod:muratkus');
    expect(dayTags({}, null)).toEqual([]);
  });
});

describe('murat.kus mekaniği (§2)', () => {
  it('ertesi gün elden çay veri değeri (T21), yerden çay 30; twist murat 60, muratkus 15 (üst üste binmez); Murat Bey oynanırken etkisiz', () => {
    const kus = FLAG_RULES[KUS].tea!;
    expect(FLAG_RULES[KUS].teaBy).toBe('murat');
    expect(kus).toBeGreaterThan(15);
    expect(kus).toBeLessThan(30);
    expect(teaMod(null, [KUS])).toBe(KUS);
    expect(teaBase(teaMod(null, [KUS]), true)).toBe(kus);
    expect(teaBase(teaMod(null, [KUS]), false)).toBe(30);
    expect(teaBase(teaMod('murat', [KUS]), true)).toBe(60);
    expect(teaBase(teaMod('muratkus', [KUS]), true)).toBe(15);
    expect(teaBase(teaMod('muratkus', [KUS]), false)).toBe(15);
    expect(teaBase(teaMod(null, []), true)).toBe(30);
    expect(teaBase(teaMod('kahve', [KUS]), true)).toBe(kus);
    expect(teaBase(teaMod(null, [KUS], true), true)).toBe(30);
    expect(NEXTFX[KUS]).toBeTruthy();
  });
  it('gerçek akış: Lafı kes kazanılan gün → ertesi gün bayrak; Fesih günü bayrak yazmaz', () => {
    const sv = story({ day: 0 });
    record(sv, 'murat', 'cut');
    shift(sv, { win: false, killer: 'zombie' });
    expect(sv.lines.days!.story![0].flags).toEqual([]);
    record(sv, 'murat', 'cut');
    shift(sv);
    const f = dayFacts(sv.lines.days, 'story', 1, sv.day, FLAG_RULES);
    expect(teaBase(teaMod(null, f.flags ?? []), true)).toBe(FLAG_RULES[KUS].tea);
    expect(dayFacts(sv.lines.days, 'story', 1, sv.day + 1, FLAG_RULES).flags).toBeUndefined();
  });
});

describe('Özgüllük (§3.1)', () => {
  it('ağırlık 1 + 0,5 × (koşul − 1); mode/persona sayılmaz; açık w ezer', () => {
    expect(specificity(undefined)).toBe(1);
    expect(specificity({ mode: ['story'], persona: ['pinar'] })).toBe(1);
    expect(specificity({ week: { min: 2 }, tags: ['a', 'b'] })).toBe(2);
    expect(specificity({ yPick: { murat: 'cut' }, rel: { murat: { min: 1 } } })).toBe(1.5);
    expect(
      weightOf({
        id: 'w',
        group: 'w',
        ch: 'hub',
        who: 'm',
        on: 'o',
        text: 'w',
        w: 7,
        when: { day: { min: 1 } },
      }),
    ).toBe(7);
  });
  it('aynı bantta 3 koşullu satır 1 koşulluya karşı 2:1 (1000 çekiliş, ±%5)', () => {
    const base = { group: 'g', ch: 'hub' as const, who: 'm', on: 'o' },
      ix = indexLines([
        { ...base, id: 'three', text: '3', when: { week: { min: 1 }, day: { min: 0 }, fesih: { min: 0 } } },
        { ...base, id: 'one', text: '1', when: { week: { min: 1 } } },
      ]),
      x: PickCtx = { ch: 'hub', who: 'm', on: 'o', week: 1, day: 0, fesih: 0 },
      rng = new Rng(20261212);
    let three = 0;
    for (let i = 0; i < 1000; i++) if (pickLine(ix, x, {}, rng.next())?.id === 'three') three++;
    expect(three / 1000).toBeGreaterThan(2 / 3 - 0.05);
    expect(three / 1000).toBeLessThan(2 / 3 + 0.05);
  });
  it('determinizm: aynı defter + tohum → aynı satır dizisi', () => {
    const lines: Line[] = ['a', 'b', 'c', 'd'].map((id, i) => ({
        id,
        group: 'g',
        ch: 'hub',
        who: 'm',
        on: 'o',
        text: id,
        cd: 1,
        ...(i === 0 ? { pri: 3, when: { yPick: { murat: 'cut' } } } : {}),
      })),
      ix = indexLines(lines);
    const seq = () => {
      const b: DayBook = {},
        mem = new LineMemory(),
        rng = new Rng(7),
        out: string[] = [];
      for (let d = 0; d < 10; d++) {
        const x: PickCtx = {
            ch: 'hub',
            who: 'm',
            on: 'o',
            now: dayStamp('story', 1, d),
            ...dayFacts(b, 'story', 1, d),
          },
          l = pickLine(ix, x, mem.mem('hub:m', { day: true }), rng.next())!;
        mem.note('hub:m', l, { day: true }, 4, x.now);
        out.push(l.id);
        noteDay(b, end({ day: d, secim: { murat: d % 2 ? 'cut' : 'a' } }));
      }
      return out;
    };
    expect(seq()).toEqual(seq());
    expect(seq()).toContain('a');
  });
});

describe('Doğrulayıcı (§5.1 madde 1)', () => {
  it('gün koşulu yalnız gün birimli kanalda; bilinmeyen sahne/seçim/boss/eksen reddedilir', () => {
    expect(
      dayCondIssues('hub', { yPick: { murat: 'cut' }, yBeat: ['gm'], beaten: { kuyruk: { min: 5 } } }),
    ).toEqual([]);
    expect(dayCondIssues('bark', { yPick: { murat: 'cut' } }).join()).toContain('yalnız');
    const p = dayCondIssues('cut', {
      yPick: { kantin: 'cut' },
      prevPick: { mudur: 'zıpla' },
      yBoss: ['ejderha'],
      beaten: { yeti: { min: 1 } },
      relDelta: { kantin: { max: -1 } },
    }).join('\n');
    for (const m of [
      'bilinmeyen sahne kantin',
      'bilinmeyen seçim zıpla',
      'bilinmeyen boss ejderha',
      'beaten: bilinmeyen boss yeti',
      'bilinmeyen eksen kantin',
    ])
      expect(p).toContain(m);
    // winStreak, beaten kalıcı: her kanalda serbest
    expect(dayCondIssues('bark', { winStreak: { min: 3 }, beaten: { gm: { min: 1 } } })).toEqual([]);
  });
  it('defter koşulsuz ya da once/cd taşıyan satıra varsayılan cd eklenmez', () => {
    const l: Line = { id: 'x', group: 'x', ch: 'hub', who: 'm', on: 'o', text: 'x' };
    expect(dayCd(l)).toBe(l);
    expect(dayCd({ ...l, once: true, when: { yWin: true } }).cd).toBeUndefined();
    expect(dayCd({ ...l, cd: 5, when: { yWin: true } }).cd).toBe(5);
    expect(dayCd({ ...l, ch: 'bark', when: { yWin: true } }).cd).toBeUndefined();
  });
});
