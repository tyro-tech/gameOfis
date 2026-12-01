import { describe, expect, it } from 'vitest';
import { CUT_PAUSE, DASH, FADE_SLOW, advance, charCosts, hasMarkup, layout, parse, plain } from './markup';

/**
 * QA regresyon (T6): vurgulu metin ayrıştırıcısının sınır durumları. Temel davranış `markup.test.ts`'te; burada
 * iç içe/çapraz/kapanmamış işaretler, "—" kesilmesinin kenarları, global RegExp durumu, rastgele metinde
 * değişmezler (parse ↔ plain ↔ layout ↔ daktilo tutarlılığı) ve büyük girdide süre.
 */
const px = (s: string) => s.length; // ölçüm: 1 karakter = 1 px

describe('markup: iç içe / çapraz / kapanmamış', () => {
  it('aynı işaret iç içe: sayaç, ilk kapanışta kırmızı bitmez', () => {
    const p = parse('{red}a{red}b{/red}c{/red}d');
    expect(p.segs).toEqual([{ t: 'abc', red: true }, { t: 'd' }]);
  });
  it('çapraz (iç içe olmayan) işaretler: her biri kendi sayacıyla', () => {
    const p = parse('{red}a{shake}b{/red}c{/shake}d');
    expect(p.segs).toEqual([
      { t: 'a', red: true },
      { t: 'b', red: true, shake: true },
      { t: 'c', shake: true },
      { t: 'd' },
    ]);
  });
  it('kapanmayan işaret metin sonuna dek sürer; sonraki satırlara da', () => {
    const p = parse('{fade}neyse\nbaşka satır');
    expect(p.segs).toEqual([{ t: 'neyse\nbaşka satır', fade: true }]);
  });
  it('fazla kapanış yok sayılır ve sayacı eksiye düşürmez (sonraki açılış çalışır)', () => {
    const p = parse('{/red}{/red}a{red}b');
    expect(p.segs).toEqual([{ t: 'a' }, { t: 'b', red: true }]);
  });
  it('işaretler büyük/küçük harfe duyarlı, boşluklu ya da yarım ise düz metindir', () => {
    for (const s of ['{RED}x', '{ red }x', '{red x', 'red}x', '{/}x', '{}x', '{redd}x', '{ /red}x']) {
      const p = parse(s);
      expect(p.text, s).toBe(s);
      expect(p.rich, s).toBe(false);
      expect(plain(s)).toBe(s);
    }
  });
  it('bilinmeyen süslü parantez ile gerçek işaret yan yana', () => {
    const p = parse('{HITAP}, {red}dur{/red} {GUN}');
    expect(p.text).toBe('{HITAP}, dur {GUN}');
    expect(p.segs[1]).toEqual({ t: 'dur', red: true });
  });
  it('boş metin, yalnız işaret, boş çift', () => {
    expect(parse('')).toEqual({ segs: [], text: '', cuts: [], rich: false });
    expect(parse('{red}{/red}')).toMatchObject({ segs: [], text: '', rich: false });
    expect(parse('{red}')).toMatchObject({ text: '', rich: false });
  });
  it('arka arkaya aynı stil parçaları birleşir; boş parça yok', () => {
    const p = parse('{red}a{/red}{red}b{/red}c{fade}{/fade}d');
    expect(p.segs).toEqual([{ t: 'ab', red: true }, { t: 'cd' }]);
  });
});

describe('markup: satır sonu "—" kesilmesi', () => {
  it('tek başına, boşluktan sonra, satır içinde ve metin sonunda', () => {
    expect(parse(DASH).cuts).toEqual([0]);
    expect(parse(`bekle ${DASH}  \nson`).cuts).toEqual([6]);
    expect(parse(`a${DASH}b`).cuts).toEqual([]);
    expect(parse(`a ${DASH} b`).cuts).toEqual([]);
    expect(parse(`a${DASH}`).cuts).toEqual([1]);
  });
  it('iki tire: yalnız satır sonundaki kesilme sayılır', () => {
    expect(parse(`${DASH}${DASH}`).cuts).toEqual([1]);
  });
  it('kapanış işaretinden önce/sonra: işaret kaldırıldıktan sonra satır sonu sayılır', () => {
    expect(parse(`{red}dur ${DASH}{/red}\nx`).cuts).toEqual([4]);
    expect(parse(`{red}${DASH}{/red}`).cuts).toEqual([0]);
  });
  it('kesilme indeksi plain() metnine göre, işaret uzunluğundan etkilenmez', () => {
    const p = parse(`{shake}{red}ab${DASH}{/red}{/shake}\nc`);
    expect(p.text[p.cuts[0]]).toBe(DASH);
    expect(p.cuts).toEqual([2]);
  });
  it('hasMarkup: yalnız kesilme de işaret sayılır; tekrar çağrı aynı sonucu verir (global RegExp durumu)', () => {
    const s = '{red}a{/red}';
    for (let i = 0; i < 5; i++) expect(hasMarkup(s)).toBe(true);
    for (let i = 0; i < 3; i++) expect(hasMarkup('düz metin')).toBe(false);
    expect(hasMarkup(`bekle ${DASH}`)).toBe(true);
    expect(hasMarkup(`a${DASH}b`)).toBe(false);
    // parse/plain araya girince de bozulmaz
    parse(s);
    plain(s);
    expect(hasMarkup(s)).toBe(true);
    expect(hasMarkup('{shake}')).toBe(true);
  });
  it('CRLF satır sonu: "—\\r\\n" şu an kesilme SAYILMAZ (JSON metinleri \\n kullanır; gözlem)', () => {
    expect(parse(`a ${DASH}\r\nb`).cuts).toEqual([]);
  });
});

describe('markup: daktilo maliyeti', () => {
  it('kesilmeden sonraki ilk karakter +CUT_PAUSE; metin sonu kesilmesi karaktersiz, patlamaz', () => {
    const c = charCosts(parse(`ab${DASH}\ncd`), 10);
    expect(c.length).toBe(6);
    expect(c[3]).toBe(10 + CUT_PAUSE); // "\n" kesilmeden sonraki ilk karakter
    expect(charCosts(parse(`ab${DASH}`), 10)).toEqual([10, 10, 10]);
  });
  it('{fade} ×FADE_SLOW; kesilme ve fade birlikte toplanır', () => {
    const c = charCosts(parse(`{fade}ab${DASH}{/fade}\nc`), 10);
    expect(c[0]).toBe(10 * FADE_SLOW);
    expect(c[3]).toBe(10 + CUT_PAUSE); // "\n" fade dışında
  });
  it('advance: negatif/sıfır bütçe ilerletmez, devasa bütçe tümünü açar ve taşar', () => {
    const costs = charCosts(parse('abc'), 10);
    expect(advance(costs, 0, 0)).toEqual({ typed: 0, acc: 0 });
    expect(advance(costs, 0, 9.99)).toEqual({ typed: 0, acc: 9.99 });
    expect(advance(costs, 0, 1e6).typed).toBe(3);
    expect(advance([], 0, 100)).toEqual({ typed: 0, acc: 100 });
  });
});

describe('markup: sarma (layout) kenarları', () => {
  it('maxW sözcükten küçük: sözcük bölünmez, her biri kendi satırında, sonsuz döngü yok', () => {
    const l = layout(parse('abcdef gh ijk'), 2, px);
    expect(l.lines).toBe(3);
    expect(l.runs.map((r) => r.t)).toEqual(['abcdef', 'gh', 'ijk']);
  });
  it('maxW 0 ve negatif güvenli', () => {
    for (const w of [0, -5]) expect(layout(parse('a b c'), w, px).lines).toBe(3);
  });
  it('boş metin: 1 satır, run yok', () => {
    const l = layout(parse(''), 100, px);
    expect(l.runs).toEqual([]);
    expect(l.lines).toBe(1);
  });
  it('ardışık \\n boş satır üretir; baştaki/sondaki boşluk çizilmez', () => {
    const l = layout(parse('  a\n\n b  '), 100, px);
    expect(l.lines).toBe(3);
    expect(l.runs.map((r) => [r.t, r.line])).toEqual([
      ['a', 0],
      ['b', 2],
    ]);
  });
  it('sözcük stil sınırında bölünürse (a{red}b{/red}) aynı satırda yan yana kalır', () => {
    const l = layout(parse('a{red}b{/red}c'), 10, px);
    expect(l.runs.map((r) => [r.t, r.x])).toEqual([
      ['a', 0],
      ['b', 1],
      ['c', 2],
    ]);
  });
});

/** rastgele metin üretici (deterministik) */
const lcg = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const PIECES = [
  '{red}',
  '{/red}',
  '{shake}',
  '{/shake}',
  '{fade}',
  '{/fade}',
  DASH,
  DASH,
  '\n',
  ' ',
  ' ',
  'a',
  'bc',
  'def',
  'merhaba',
  '{HITAP}',
  '{x',
  '}',
  'ğüşiöç',
];
const rand = (r: () => number, n: number) => {
  let s = '';
  for (let i = 0; i < n; i++) s += PIECES[Math.floor(r() * PIECES.length)];
  return s;
};

describe('markup: rastgele metinde değişmezler', () => {
  const r = lcg(2026);
  const samples = Array.from({ length: 400 }, () => rand(r, 1 + Math.floor(r() * 30)));

  it('parse.text === plain; parçalar metni eksiksiz kurar; komşu parçalar farklı stilde; boş parça yok', () => {
    for (const s of samples) {
      const p = parse(s);
      expect(p.text, s).toBe(plain(s));
      expect(p.segs.map((g) => g.t).join(''), s).toBe(p.text);
      p.segs.forEach((g, i) => {
        expect(g.t.length, s).toBeGreaterThan(0);
        const q = p.segs[i + 1];
        if (q) expect(!!g.red === !!q.red && !!g.shake === !!q.shake && !!g.fade === !!q.fade, s).toBe(false);
      });
    }
  });
  it('kesilme noktaları geçerli: tire karakteri, ardında yalnız boşluk sonra satır sonu/metin sonu', () => {
    for (const s of samples) {
      const p = parse(s);
      for (const i of p.cuts) {
        expect(p.text[i], s).toBe(DASH);
        const rest = p.text.slice(i + 1).split('\n')[0];
        expect(/^[ \t]*$/.test(rest), s).toBe(true);
      }
      expect(p.cuts, s).toEqual([...p.cuts].sort((a, b) => a - b));
    }
  });
  it('hasMarkup işaretli/kesilmeli her metni yakalar (rich ⊆ hasMarkup); işaretsiz düz metni rich yapmaz', () => {
    for (const s of samples) {
      const p = parse(s);
      if (p.rich) expect(hasMarkup(s), s).toBe(true);
      if (!hasMarkup(s)) expect(p.rich, s).toBe(false);
    }
  });
  it('charCosts uzunluğu metin uzunluğuna eşit, hepsi pozitif; advance tüm metni açar', () => {
    for (const s of samples) {
      const p = parse(s),
        c = charCosts(p, 25);
      expect(c.length, s).toBe(p.text.length);
      expect(
        c.every((x) => x > 0),
        s,
      ).toBe(true);
      expect(
        advance(
          c,
          0,
          c.reduce((a, b) => a + b, 0),
        ).typed,
        s,
      ).toBe(c.length);
    }
  });
  it('layout: run metni düz metinden aynı konumda; satır numaraları monoton; sözcük dışında genişlik taşmaz', () => {
    for (const s of samples)
      for (const maxW of [3, 8, 20, 200]) {
        const p = parse(s),
          l = layout(p, maxW, px);
        let prevEnd = 0,
          prevLine = 0;
        for (const run of l.runs) {
          expect(p.text.slice(run.start, run.start + run.t.length), `${s}|${maxW}`).toBe(run.t);
          expect(run.start, `${s}|${maxW}`).toBeGreaterThanOrEqual(prevEnd);
          expect(run.line, `${s}|${maxW}`).toBeGreaterThanOrEqual(prevLine);
          expect(run.line).toBeLessThan(l.lines);
          prevEnd = run.start + run.t.length;
          prevLine = run.line;
          // tek sözcükten uzun değilse maxW'yi aşmaz
          if (!/\s/.test(run.t) && run.t.length <= maxW)
            expect(run.x + run.t.length).toBeLessThanOrEqual(maxW);
        }
        expect(l.widths.length, `${s}|${maxW}`).toBeLessThanOrEqual(l.lines);
      }
  });
});

describe('markup: büyük girdi', () => {
  it('20 bin işaretli parça ayrıştırılır ve sarılır (doğrusal; < 1 sn)', () => {
    const r = lcg(9),
      s = rand(r, 20000),
      t0 = performance.now();
    const p = parse(s);
    layout(p, 120, px);
    charCosts(p, 20);
    expect(performance.now() - t0).toBeLessThan(1000);
  });
});
