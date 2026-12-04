import { describe, expect, it } from 'vitest';
import { Rng } from '../rng';
import { bands, condOk, eligible, indexLines, pickLine } from './pick';
import type { Line, PickCtx } from './types';

const L = (id: string, extra: Partial<Line> = {}): Line => ({
  id,
  group: 'g',
  ch: 'hub',
  who: 'murat',
  on: 'morning',
  text: id,
  ...extra,
});
const X: PickCtx = { ch: 'hub', who: 'murat', on: 'morning' };

describe('pickLine: bantlar', () => {
  it('en yüksek öncelik bandından seçer', () => {
    const ix = indexLines([L('a'), L('b', { pri: 2 }), L('c', { pri: 1 })]);
    for (let r = 0; r < 1; r += 0.1) expect(pickLine(ix, X, {}, r)?.id).toBe('b');
  });
  it('üst bandın koşulu tutmazsa alt banda düşer', () => {
    const ix = indexLines([L('a'), L('b', { pri: 2, when: { fesih: { min: 3 } } })]);
    expect(pickLine(ix, { ...X, fesih: 1 }, {}, 0.5)?.id).toBe('a');
    expect(pickLine(ix, { ...X, fesih: 3 }, {}, 0.5)?.id).toBe('b');
  });
  it('aday yoksa null (susar)', () => {
    expect(pickLine(indexLines([L('a', { when: { flag: ['x'] } })]), X, {}, 0.3)).toBeNull();
    expect(pickLine(indexLines([L('a')]), { ...X, on: 'yok' }, {}, 0.3)).toBeNull();
  });
  it('bands boş listede boş', () => {
    expect(bands([])).toEqual([]);
  });
});

describe('pickLine: once, cd, tazelik', () => {
  it('once: görülmüş satır bir daha gelmez', () => {
    const ix = indexLines([L('a', { once: true, pri: 1 }), L('b')]);
    expect(pickLine(ix, X, {}, 0.1)?.id).toBe('a');
    expect(pickLine(ix, X, { seen: new Set(['a']) }, 0.1)?.id).toBe('b');
  });
  it('cd: bekleme dolmadan gelmez (hub: "3 sabah tekrar etmez")', () => {
    const ix = indexLines([L('a', { cd: 3, pri: 1 }), L('b')]);
    const at = { a: 10 };
    expect(pickLine(ix, { ...X, now: 11 }, { at }, 0)?.id).toBe('b');
    expect(pickLine(ix, { ...X, now: 12 }, { at }, 0)?.id).toBe('b');
    expect(pickLine(ix, { ...X, now: 13 }, { at }, 0)?.id).toBe('a');
  });
  it('bir önceki seçim (recent[0]) başka aday varsa gelmez', () => {
    const ix = indexLines([L('a'), L('b')]);
    for (let r = 0; r < 1; r += 0.05) expect(pickLine(ix, X, { recent: ['a'] }, r)?.id).toBe('b');
  });
  it('ağırlık: w büyük olan daha sık', () => {
    const ix = indexLines([L('a'), L('b', { w: 9 })]),
      rng = new Rng(7);
    let b = 0;
    for (let i = 0; i < 1000; i++) if (pickLine(ix, X, {}, rng.next())?.id === 'b') b++;
    expect(b).toBeGreaterThan(850);
  });
});

describe('pickLine: determinizm', () => {
  const lines = Array.from({ length: 12 }, (_, i) => L(`l${i}`, { w: 1 + (i % 3), pri: i % 2 }));
  const run = (seed: number) => {
    const ix = indexLines(lines),
      rng = new Rng(seed),
      recent: string[] = [],
      out: string[] = [];
    for (let i = 0; i < 40; i++) {
      const l = pickLine(ix, X, { recent }, rng.next())!;
      out.push(l.id);
      recent.unshift(l.id);
      recent.length = Math.min(recent.length, 6);
    }
    return out;
  };
  it('aynı tohum + aynı hafıza → aynı satır dizisi', () => {
    expect(run(42)).toEqual(run(42));
    expect(run(42)).not.toEqual(run(43));
  });
  it('kaynak sırası korunur (indeks ayırma yapmaz)', () => {
    expect(eligible(indexLines(lines), X).map((l) => l.id)).toEqual(lines.map((l) => l.id));
  });
});

describe('koşullar', () => {
  it('aralık, liste, ilişki, bayrak, görülme, etiket', () => {
    const mem = { seen: new Set(['s1']) };
    const x: PickCtx = {
      ...X,
      mode: 'ot',
      persona: 'pinar',
      week: 2,
      day: 3,
      tour: 1,
      fesih: 4,
      fesihToday: 2,
      rel: { murat: 6 },
      lastDeath: 'zombie',
      lastBoss: 'gm',
      flags: new Set(['f']),
      tags: new Set(['pzt', 'curse:kamera']),
    };
    expect(
      condOk(
        {
          mode: ['ot'],
          persona: ['pinar', 'ibo'],
          week: { min: 2 },
          day: { max: 3 },
          tour: { min: 1, max: 1 },
          fesih: { min: 4 },
          fesihToday: { min: 1 },
          rel: { murat: { min: 5 } },
          lastDeath: ['zombie'],
          lastBoss: ['gm'],
          seen: ['s1'],
          notSeen: ['s2'],
          flag: ['f'],
          tags: ['pzt', '!cum', 'curse:kamera'],
        },
        x,
        mem,
      ),
    ).toBe(true);
    expect(condOk({ rel: { murat: { min: 10 } } }, x, mem)).toBe(false);
    expect(condOk({ notSeen: ['s1'] }, x, mem)).toBe(false);
    expect(condOk({ tags: ['!pzt'] }, x, mem)).toBe(false);
    expect(condOk({ persona: ['hale'] }, x, mem)).toBe(false);
  });
  it('bağlamda olmayan alan istenirse sağlanmaz; NaN güvenli', () => {
    expect(condOk({ week: { min: 1 } }, X)).toBe(false);
    expect(condOk({ week: { min: 1 } }, { ...X, week: NaN })).toBe(false);
    expect(condOk({ mode: ['ot'] }, X)).toBe(false);
    expect(condOk({ tags: ['!cum'] }, X)).toBe(true);
  });
  it('who `*`: kanalın her konuşmacısı için aday (konuşmacıya özel önce)', () => {
    const ix = indexLines([L('any', { who: '*' }), L('own')]);
    expect(eligible(ix, X).map((l) => l.id)).toEqual(['own', 'any']);
    expect(eligible(ix, { ...X, who: 'baskasi' }).map((l) => l.id)).toEqual(['any']);
  });
});

describe('pickLine: yumuşak bant ve hafıza yasakları (D2)', () => {
  it('soft: etiketli bant zarla tercih edilir (r < soft), tutmazsa alt bant; alt bant yoksa yine üst', () => {
    const ix = indexLines([L('a'), L('t', { pri: 1, soft: 0.75 })]);
    expect(pickLine(ix, X, {}, 0.5)?.id).toBe('t');
    expect(pickLine(ix, X, {}, 0.8)?.id).toBe('a');
    const only = indexLines([L('t', { pri: 1, soft: 0.75 })]);
    expect(pickLine(only, X, {}, 0.9)?.id).toBe('t');
    // oran: 1000 eşit aralıklı zarda ≈ %75
    let n = 0;
    for (let i = 0; i < 1000; i++) if (pickLine(ix, X, {}, i / 1000)?.id === 't') n++;
    expect(n).toBe(750);
  });
  it('block hep düşer (tükenirse susar); ban en az bir aday bırakır; 0–1 ban havuzun payı', () => {
    const ix = indexLines([L('a'), L('b'), L('c'), L('d')]);
    expect(pickLine(ix, X, { block: new Set(['a', 'b', 'c', 'd']) }, 0.3)).toBeNull();
    for (let r = 0; r < 1; r += 0.1)
      expect(pickLine(ix, X, { recent: ['a', 'b', 'c', 'd'], ban: 12 }, r)?.id).toBe('d');
    for (let r = 0; r < 1; r += 0.1)
      expect(['c', 'd']).toContain(pickLine(ix, X, { recent: ['a', 'b'], ban: 0.5 }, r)?.id);
    // paylaşılan akış (Murat'ın türleri): recent başka havuzun satırlarını da taşır; yine en az bir aday, en eskisi
    for (let r = 0; r < 1; r += 0.1)
      expect(pickLine(ix, X, { recent: ['x', 'c', 'y', 'a', 'd', 'b'], ban: 12 }, r)?.id).toBe('b');
    expect(pickLine(ix, X, { recent: ['x', 'y', 'a', 'b', 'c'], ban: 3 }, 0.99)?.id).toBe('d');
  });
  it('past: söylenmemiş önce, hepsi söylenmişse en eski; bandın hepsi söylenmişse alt banda iner', () => {
    const ix = indexLines([L('a'), L('b'), L('t', { pri: 1, soft: 0.75 })]),
      past = new Map([
        ['t', 0],
        ['a', 2],
      ]);
    for (let r = 0; r < 1; r += 0.05) expect(pickLine(ix, X, { past }, r)?.id).toBe('b');
    const all = new Map([
      ['t', 0],
      ['a', 2],
      ['b', 1],
    ]);
    // hepsi söylenmiş: üst bant (zarla) ya da alt bandın en eskisi
    for (let r = 0.8; r < 1; r += 0.05) expect(pickLine(ix, X, { past: all }, r)?.id).toBe('a');
  });
  it('gate: süzgeç boş dönerse süzülmez', () => {
    const ix = indexLines([L('a'), L('b')]);
    for (let r = 0; r < 1; r += 0.1)
      expect(pickLine(ix, X, { gate: (c) => c.filter((l) => l.id === 'b') }, r)?.id).toBe('b');
    expect(pickLine(ix, X, { gate: () => [] }, 0.1)).not.toBeNull();
  });
  it('also: aynı konuşmacının ek (kanal, tetik) kaynakları', () => {
    const ix = indexLines([L('m', { ch: 'cut', on: 'motto' }), L('s', { ch: 'bark', on: 'start' })]),
      x: PickCtx = { ch: 'cut', who: 'murat', on: 'motto', also: [['bark', 'start']] };
    expect(eligible(ix, x).map((l) => l.id)).toEqual(['m', 's']);
  });
});

describe('koşul sözlüğü (D2): deneme, Fesih serisi', () => {
  it('tries / deathStreak aralıkları; bağlamda yoksa koşullu satır çıkmaz', () => {
    const c = { tries: { min: 2 }, deathStreak: { min: 2 } },
      X = { ch: 'bark', who: 'pinar', on: 'boss' } as const;
    expect(condOk(c, { ...X, tries: 2, deathStreak: 2 })).toBe(true);
    expect(condOk(c, { ...X, tries: 1, deathStreak: 2 })).toBe(false);
    expect(condOk(c, { ...X, tries: 3, deathStreak: 1 })).toBe(false);
    expect(condOk(c, { ...X })).toBe(false);
    expect(condOk({ lastDeath: ['can'] }, { ...X, lastDeath: 'can' })).toBe(true);
    expect(condOk({ lastDeath: ['can'] }, { ...X, lastDeath: 'gm' })).toBe(false);
  });
});
