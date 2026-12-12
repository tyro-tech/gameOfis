// Seçim sahnesi ve VS metni motordan (ADR 0021 A3; sözlük §5.2). Havuz boşken bugünkü metin, fx/kimlik değişmez.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Choice, ChoiceScene } from '../data';
import { choiceSay } from './choice-say';
import { CH, PICKS, choiceLines, fxOf, hintOf } from './choices';
import { bossQuote } from './cuts';
import { ALL_LINES, LINES, dayNow } from './lines/book';
import { choicePool, vsPool } from './lines/choice-pool';
import { LineMemory, emptyLineSave } from './lines/memory';
import { indexLines } from './lines/pick';
import type { Line } from './lines/types';
import { Save } from './save';
import { VS_LINES, vsPair } from './vs-lines';

const SCENES: [ChoiceScene, string | null, string | null][] = [
  ['murat', null, null],
  ['murat', null, 'kuyruk'],
  ['mudur', null, null],
  ['boss', 'bedo', null],
  ['boss', 'gm', null],
  ['boss', 'kuyruk', null],
];
const base = (s: ChoiceScene, b: string | null, f: string | null) => choiceLines(s, b, f);
const say = (s: ChoiceScene, b: string | null, f: string | null, mode = 'story', d = {}) =>
  choiceSay(base(s, b, f), s, b, 'pinar', mode, !!hintOf(s, f), d);
const ln = (id: string, who: string, on: string, text: string, extra: Partial<Line> = {}): Line => ({
  id,
  group: id.replace(/\.\d+$/, ''),
  ch: 'cut',
  who,
  on,
  text,
  ...extra,
});

let keep: typeof Save.data.lines;
beforeEach(() => {
  keep = Save.data.lines;
  Save.data.lines = emptyLineSave();
});
afterEach(() => {
  Save.data.lines = keep;
});

describe('havuz kaynağı', () => {
  it('bugünkü seçim metinleri havuzun ilk satırı: her sahne × parça defterde', () => {
    const P = choicePool(CH);
    for (const [s, b] of SCENES) {
      const l = base(s, b, null),
        who = b === 'bedo' || b === 'gm' ? `choice:${s}:${b}` : `choice:${s}`,
        text = (on: string) => P.find((x) => x.who === who && x.on === on)?.text;
      if (s === 'boss' && b === 'kuyruk') {
        // tipe özel metni olmayan boss: genel havuz (bugün boş) → sabit metin
        expect(P.some((x) => x.who === 'choice:boss')).toBe(false);
        continue;
      }
      expect(text('open')).toBe(l.open);
      for (const c of PICKS) {
        expect(text(`label:${c}`)).toBe(l[c]);
        expect(text(`react:${c}`)).toBe(l.react[c]);
      }
    }
    // motor defterinde de (kalıcı kimlikle)
    expect(
      ALL_LINES.some((x) => x.who === 'choice:murat' && x.on === 'open' && x.id === 'choice.murat.open.1'),
    ).toBe(true);
  });
  it('VS çiftleri: pri 1, persona + Hikâye kapılı, cevap aynı çiftten', () => {
    const P = vsPool(VS_LINES);
    const p = vsPair('kuyruk', 'pinar')!;
    const l = ALL_LINES.find((x) => x.group === 'vs.kuyruk.pinar')!;
    expect(P.length).toBeGreaterThan(0);
    expect(l).toMatchObject({ ch: 'bossIntro', who: 'boss:kuyruk', on: 'intro', pri: 1, text: p.boss });
    expect(l.when).toEqual({ mode: ['story'], persona: ['pinar'] });
    const hero = ALL_LINES.find((x) => x.id === l.then?.[0])!;
    expect(hero).toMatchObject({ who: 'pinar', on: 'then', text: p.hero });
  });
});

describe('seçim sahnesi (Hikâye)', () => {
  it('bugünkü içerikle metin aynen (regresyon yok); Survivor/FM çağrı olduğu gibi', () => {
    for (const [s, b, f] of SCENES) {
      expect(say(s, b, f)).toEqual(base(s, b, f));
      const l = base(s, b, f);
      expect(choiceSay(l, s, b, 'pinar', 'survivor')).toBe(l);
      expect(choiceSay(l, s, b, 'pinar', 'overtime')).toBe(l);
    }
  });
  it('Murat ipucu (hint) havuzca ezilmez', () => {
    const extra = ln('t.react.1', 'choice:murat', 'react:listen', 'X', { pri: 3 }),
      ix = indexLines([...ALL_LINES, extra]),
      l = base('murat', null, null);
    expect(choiceSay(l, 'murat', null, 'pinar', 'story', true, { ix }).react.listen).toBe(l.react.listen);
    expect(choiceSay(l, 'murat', null, 'pinar', 'story', false, { ix }).react.listen).toBe('X');
  });
  it('olay satırı (pri 3, dünkü seçim) açılış/etiket/tepkiyi değiştirir; kimlik, show ve fx aynı (4 seçenek × 3 gün)', () => {
    const extra = [
        ln('t.open.1', 'choice:murat', 'open', 'Dün kaçtın.', { pri: 3, when: { yPick: { murat: 'cut' } } }),
        ...PICKS.map((c) =>
          ln(`t.label.${c}.1`, 'choice:murat', `label:${c}`, `E-${c}`, { pri: 3, when: { yWin: true } }),
        ),
        ...PICKS.map((c) =>
          ln(`t.react.${c}.1`, 'choice:murat', `react:${c}`, `R-${c}`, { pri: 3, when: { yWin: true } }),
        ),
      ],
      ix = indexLines([...ALL_LINES, ...extra]),
      days = [{}, { yPick: { murat: 'cut' as const } }, { yWin: true, yPick: { murat: 'a' as const } }];
    const fx0 = Object.fromEntries(PICKS.map((c) => [c, fxOf('murat', c)])) as Record<Choice, unknown>;
    const out = days.map((ctx) =>
      say('murat', null, null, 'story', { ix, ctx, mem: new LineMemory(() => emptyLineSave()) }),
    );
    expect(out[0]).toEqual(base('murat', null, null));
    expect(out[1].open).toBe('Dün kaçtın.');
    expect(out[1].a).toBe(base('murat', null, null).a);
    expect(out[2]).toMatchObject({
      open: base('murat', null, null).open,
      a: 'E-a',
      b: 'E-b',
      cut: 'E-cut',
      listen: 'E-listen',
    });
    expect(out[2].react).toEqual({ listen: 'R-listen', a: 'R-a', b: 'R-b', cut: 'R-cut' });
    for (const o of out) {
      expect(Object.keys(o.react).sort()).toEqual([...PICKS].sort());
      expect(o.show).toEqual(base('murat', null, null).show);
      for (const c of PICKS) expect(fxOf('murat', c)).toEqual(fx0[c]);
    }
  });
  it('determinizm: aynı kayıt + aynı tohum → aynı açılış, etiket, tepki', () => {
    const extra = ['A', 'B', 'C', 'D'].map((t, i) => ln(`t.o.${i + 1}`, 'choice:mudur', 'open', t)),
      ix = indexLines([...ALL_LINES, ...extra]),
      run = () => {
        const mem = new LineMemory(() => emptyLineSave()),
          seq: string[] = [];
        for (let d = 0; d < 6; d++) {
          Save.data.day = d;
          seq.push(say('mudur', null, null, 'story', { ix, mem }).open);
        }
        return seq;
      },
      d0 = Save.data.day;
    const a = run(),
      b = run();
    Save.data.day = d0;
    expect(a).toEqual(b);
    expect(new Set(a).size).toBeGreaterThan(1); // havuz döner
  });
  it('boss sahnesi: tipe özel havuz (bedo, gm), yoksa genel', () => {
    const extra = [
        ln('t.b.1', 'choice:boss:bedo', 'open', 'BEDO', { pri: 3 }),
        ln('t.g.1', 'choice:boss', 'open', 'GENEL', { pri: 3 }),
      ],
      ix = indexLines([...ALL_LINES, ...extra]);
    expect(say('boss', 'bedo', null, 'story', { ix }).open).toBe('BEDO');
    expect(say('boss', 'kuyruk', null, 'story', { ix }).open).toBe('GENEL');
    expect(say('boss', 'gm', null, 'story', { ix }).open).toBe(base('boss', 'gm', null).open);
  });
  it('cd birimi oyun günü: cd 1 satırı aynı gün ikinci açılışta gelmez, ertesi gün gelir', () => {
    const extra = ln('t.cd.1', 'choice:mudur', 'open', 'CD', { pri: 3, cd: 1 }),
      ix = indexLines([...ALL_LINES, extra]),
      d0 = Save.data.day;
    expect(say('mudur', null, null, 'story', { ix }).open).toBe('CD');
    expect(LINES.dayAt()['t.cd.1']).toBe(dayNow(Save.data));
    expect(say('mudur', null, null, 'story', { ix }).open).toBe(base('mudur', null, null).open);
    Save.data.day = d0 + 1;
    expect(say('mudur', null, null, 'story', { ix }).open).toBe('CD');
    Save.data.day = d0;
  });
});

describe('VS sırası (Hikâye; §3.2)', () => {
  const ctxOf = () => ({ first: false });
  it('Hikâye: çift boss lafı + aynı çiftin cevabı; fixed (vsSay ezmez)', () => {
    const p = vsPair('kuyruk', 'pinar')!,
      q = bossQuote('kuyruk', 'yedek', 'pinar', { ...ctxOf(), mode: 'story' });
    expect(q.text.startsWith(`"${p.boss}"`)).toBe(true);
    expect(q.reply?.text).toBe(p.hero);
    expect(q.fixed).toBe(true);
  });
  it('Survivor: bugünkü davranış (çift motordan gelmez, vsSay kartta ezer; fixed yok)', () => {
    const p = vsPair('kuyruk', 'pinar')!,
      q = bossQuote('kuyruk', 'yedek', 'pinar', { ...ctxOf(), mode: 'survivor' });
    expect(q.text.startsWith(`"${p.boss}"`)).toBe(false);
    expect(q.fixed).toBe(false);
  });
  it('ilk karşılaşma (pri 2) ve rövanş (pri 3) çiftin önünde; çiftsiz persona dolgu', () => {
    const p = vsPair('kuyruk', 'pinar')!;
    expect(bossQuote('kuyruk', 'yedek', 'pinar', { first: true, mode: 'story' }).text).not.toContain(p.boss);
    Save.data.lines.fesih = { last: 'kuyruk', streak: 1, today: 1 };
    const r = bossQuote('kuyruk', 'yedek', 'pinar', { first: false, mode: 'story' });
    expect(r.text).toContain('Tepsin');
    expect(r.reply?.who).toBe('pinar');
  });
  it('yKiller ∋ kuyruk iken rövanş satırı pri 3 bandından (çiftin önünde), yoksa çift', async () => {
    const { pickLine } = await import('./lines/pick');
    const rev: Line = {
        id: 't.rev.1',
        group: 't.rev',
        ch: 'bossIntro',
        who: 'boss:kuyruk',
        on: 'intro',
        text: 'Dün tepsiyi bana bıraktın.',
        pri: 3,
        when: { yKiller: ['kuyruk'] },
      },
      ix = indexLines([...ALL_LINES, rev]),
      x = {
        ch: 'bossIntro' as const,
        who: 'boss:kuyruk',
        on: 'intro',
        persona: 'pinar',
        mode: 'story',
        tries: 1,
      };
    expect(pickLine(ix, { ...x, yKiller: ['kuyruk'] }, {}, 0.5)?.id).toBe('t.rev.1');
    expect(pickLine(ix, x, {}, 0.5)?.group).toBe('vs.kuyruk.pinar');
    expect(pickLine(ix, { ...x, persona: 'mahmut', mode: 'survivor' }, {}, 0.5)?.group).toBe(
      'bossq.kuyruk.lines',
    );
  });
});
