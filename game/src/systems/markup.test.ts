import { describe, expect, it } from 'vitest';
import { CUT_PAUSE, FADE_SLOW, advance, charCosts, hasMarkup, layout, parse, plain } from './markup';

describe('markup: ayrıştırma', () => {
  it('işaretsiz satır aynen kalır, rich değil', () => {
    const p = parse('Toplantı uzadı.');
    expect(p.rich).toBe(false);
    expect(p.text).toBe('Toplantı uzadı.');
    expect(p.segs).toEqual([{ t: 'Toplantı uzadı.' }]);
    expect(hasMarkup('Toplantı uzadı.')).toBe(false);
  });
  it('kırmızı / titrek / soluk parçalar; işaretler metinden temizlenir', () => {
    const p = parse('Bu {red}son{/red} uyarı, {fade}neyse{/fade}.');
    expect(p.text).toBe('Bu son uyarı, neyse.');
    expect(p.rich).toBe(true);
    expect(p.segs).toEqual([
      { t: 'Bu ' },
      { t: 'son', red: true },
      { t: ' uyarı, ' },
      { t: 'neyse', fade: true },
      { t: '.' },
    ]);
    expect(plain('Bu {red}son{/red} uyarı')).toBe('Bu son uyarı');
  });
  it('iç içe işaret, kapanmayan işaret sona dek sürer, eşsiz kapanış yok sayılır', () => {
    expect(parse('{red}a{shake}b{/shake}{/red}c').segs).toEqual([
      { t: 'a', red: true },
      { t: 'b', red: true, shake: true },
      { t: 'c' },
    ]);
    expect(parse('x{shake}yz').segs).toEqual([{ t: 'x' }, { t: 'yz', shake: true }]);
    expect(parse('a{/red}b').segs).toEqual([{ t: 'ab' }]);
  });
  it('bilinmeyen süslü parantez ({HITAP}) metinde kalır', () => {
    const p = parse('{HITAP}, {red}çay{/red}');
    expect(p.text).toBe('{HITAP}, çay');
  });
  it('satır sonu "—" kesilme sayılır; satır ortası sayılmaz', () => {
    expect(parse('Ben sadece—').cuts).toEqual([10]);
    expect(parse('Ben sadece— \nneyse').cuts).toEqual([10]);
    expect(parse('A — B').cuts).toEqual([]);
    expect(hasMarkup('Ben sadece—')).toBe(true);
    expect(parse('Ben sadece—').rich).toBe(true);
  });
});

describe('markup: daktilo', () => {
  it('soluk karakter yavaş, kesilmeden sonra duraklama', () => {
    const c = charCosts(parse('a{fade}b{/fade}—\nc'), 10);
    expect(c).toEqual([10, 10 * FADE_SLOW, 10, 10 + CUT_PAUSE, 10]);
  });
  it('advance bütçe kadar ilerler, artanı taşır', () => {
    const c = [10, 25, 10];
    expect(advance(c, 0, 9)).toEqual({ typed: 0, acc: 9 });
    expect(advance(c, 0, 40)).toEqual({ typed: 2, acc: 5 });
    expect(advance(c, 2, 100)).toEqual({ typed: 3, acc: 90 });
  });
});

describe('markup: sarma', () => {
  const m = (s: string) => s.length; // karakter = 1 birim
  it('tek satır: parçalar sırayla, x konumları birikir', () => {
    const L = layout(parse('ab {red}cd{/red} e'), 100, m);
    expect(L.lines).toBe(1);
    expect(L.runs.map((r) => [r.t, r.x, r.start])).toEqual([
      ['ab ', 0, 0],
      ['cd', 3, 3],
      [' e', 5, 5],
    ]);
    expect(L.widths).toEqual([7]);
  });
  it('genişliği aşan sözcük alt satıra iner; satır başı boşluk çizilmez; uzunluk işaretsiz metne göre', () => {
    const L = layout(parse('aaa {red}bbb{/red} ccc'), 7, m);
    expect(L.lines).toBe(2);
    expect(L.runs.map((r) => [r.t, r.line, r.x, r.start])).toEqual([
      ['aaa ', 0, 0, 0],
      ['bbb', 0, 4, 4],
      ['ccc', 1, 0, 8],
    ]);
    expect(L.widths).toEqual([7, 3]);
  });
  it('açık satır sonu yeni satır açar', () => {
    const L = layout(parse('ab\ncd'), 100, m);
    expect(L.lines).toBe(2);
    expect(L.runs.map((r) => [r.t, r.line, r.start])).toEqual([
      ['ab', 0, 0],
      ['cd', 1, 3],
    ]);
  });
});
