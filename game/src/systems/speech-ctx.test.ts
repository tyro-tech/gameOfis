import { describe, expect, it } from 'vitest';
import { ctxTags, knownTag, pickCtx, pools, timeTag } from './speech-ctx';

const all = (L: string[]) => L;
/** sabit sıralı "rastgele" */
const seq = (...xs: number[]) => {
  let i = 0;
  return () => xs[i++ % xs.length];
};

describe('bağlam etiketleri', () => {
  it('saat dilimleri', () => {
    expect(timeTag(50)).toBe('sabah');
    expect(timeTag(250)).toBeUndefined();
    expect(timeTag(350)).toBe('ogle');
    expect(timeTag(820)).toBe('aksam');
  });
  it('gün, vuran, boss, müdür, kritik, ilk', () => {
    const t = ctxTags({ rule: 'cum', t: 820, killer: 'mail', bosses: ['gm'], hpRatio: 0.05, first: true });
    for (const k of ['cum', 'aksam', 'mail', 'gm', 'mudur', 'kritik', 'ilk']) expect(t.has(k)).toBe(true);
    const u = ctxTags({ rule: 'sal', t: 250, bosses: ['kuyruk'], hpRatio: 0.5 });
    expect(u.has('mudur')).toBe(false);
    expect(u.has('kritik')).toBe(false);
    expect(u.has('ilk')).toBe(false);
  });
});

describe('havuz seçimi', () => {
  const P = {
    late: ['genel'],
    'late@cum': ['cuma'],
    'late@!cum': ['cuma değil'],
    'late@pzt': ['pazartesi'],
  };
  it('etiketli havuz yalnız bağlamında; olumsuz etiket genel havuza katılır', () => {
    const cuma = pools(P, 'late', new Set(['cum']));
    expect(cuma.tagged).toEqual(['cuma']);
    expect(cuma.plain).toEqual(['genel']);
    const sali = pools(P, 'late', new Set(['sal']));
    expect(sali.tagged).toEqual([]);
    expect(sali.plain).toEqual(['genel', 'cuma değil']);
  });
  it('bağlam varsa önce etiketli satır (TAG_P), yoksa genel', () => {
    expect(pickCtx(P, 'late', new Set(['cum']), seq(0.1, 0), all)).toBe('cuma');
    expect(pickCtx(P, 'late', new Set(['cum']), seq(0.9, 0), all)).toBe('genel');
    expect(pickCtx(P, 'late', new Set(['sal']), seq(0.99), all)).toBe('cuma değil');
  });
  it('genel havuz tükenince etiketliye, hepsi tükenince null', () => {
    const noPlain = (L: string[]) => L.filter((x) => x !== 'genel');
    expect(pickCtx(P, 'late', new Set(['cum']), seq(0.9, 0), noPlain)).toBe('cuma');
    expect(pickCtx(P, 'late', new Set(['cum']), seq(0.1, 0), () => [])).toBeNull();
    expect(pickCtx(undefined, 'late', new Set(), seq(0), all)).toBeNull();
  });
  it('yalnız etiketli havuzu olan durum (ör. revive) bağlamsız da genel havuzdan çalar', () => {
    expect(pickCtx({ revive: ['tamam'] }, 'revive', new Set(), seq(0, 0), all)).toBe('tamam');
  });
});

describe('günün parametreleri (ad alanlı etiket)', () => {
  it('lanet, gündem, dünkü twist, sabah, hafta, son olay etikete dönüşür', () => {
    const t = ctxTags({
      t: 250,
      hpRatio: 1,
      curse: 'kamera',
      agenda: 'sunum',
      mod: 'muratkus',
      morn: 'yagmur',
      week: 2,
      last: 'mail',
    });
    for (const x of ['curse:kamera', 'agenda:sunum', 'mod:muratkus', 'morn:yagmur', 'week:2', 'last:mail'])
      expect(t.has(x), x).toBe(true);
    expect(ctxTags({ t: 250, hpRatio: 1, curse: null }).has('curse:null')).toBe(false);
  });
  it('ad alanlı etiket geçerli sayılır, bilinmeyen ad alanı sayılmaz', () => {
    expect(knownTag('curse:kamera', [])).toBe(true);
    expect(knownTag('!mod:murat', [])).toBe(true);
    expect(knownTag('gun:cum', [])).toBe(false);
    expect(knownTag('curse:', [])).toBe(false);
  });
});
