import { describe, expect, it } from 'vitest';
import { LEGACY, adaptRaw, type LegacySrc } from './lines/adapt';
import { indexLines, pickLine } from './lines/pick';
import { assignIds } from './lines/ids';
import { ctxTags, knownTag, timeTag } from './speech-ctx';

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

describe('etiketli havuz (quip.json `durum@etiket` → satır motoru)', () => {
  // test havuzu (yer tutucu metin, oyuna girmez): adaptörden geçer, motorla seçilir
  const P = {
    late: ['genel'],
    'late@cum': ['cuma'],
    'late@!cum': ['cuma değil'],
    'late@pzt': ['pazartesi'],
  };
  const src: LegacySrc = { ...LEGACY, quip: { pinar: P }, reply: {} };
  const ix = indexLines(assignIds(adaptRaw(src).raw).filter((l) => l.who === 'pinar'));
  const pick = (tags: string[], r: number) =>
    pickLine(ix, { ch: 'bark', who: 'pinar', on: 'late', tags: new Set(tags) }, {}, r)?.text ?? null;
  it('etiketli havuz yalnız bağlamında; olumsuz etiket genel havuza katılır', () => {
    for (let r = 0; r < 1; r += 0.05) {
      expect(['cuma', 'genel']).toContain(pick(['cum'], r));
      expect(['genel', 'cuma değil']).toContain(pick(['sal'], r));
    }
  });
  it('bağlam varsa önce etiketli satır (%75, policy.json soft.bark), yoksa genel', () => {
    expect(pick(['cum'], 0.1)).toBe('cuma');
    expect(pick(['cum'], 0.9)).toBe('genel');
    let n = 0;
    for (let i = 0; i < 1000; i++) if (pick(['cum'], i / 1000) === 'cuma') n++;
    expect(n).toBe(750);
  });
  it('genel havuz tükenince etiketliye, hepsi tükenince null', () => {
    const ban = new Set(['genel']);
    const r = (tags: string[], x: number, gone: Set<string>) =>
      pickLine(
        ix,
        { ch: 'bark', who: 'pinar', on: 'late', tags: new Set(tags) },
        { block: new Set([...ix.id.values()].filter((l) => gone.has(l.text)).map((l) => l.id)) },
        x,
      )?.text ?? null;
    expect(r(['cum'], 0.9, ban)).toBe('cuma');
    expect(r(['cum'], 0.1, new Set(['genel', 'cuma']))).toBeNull();
    expect(pickLine(ix, { ch: 'bark', who: 'pinar', on: 'yok', tags: new Set() }, {}, 0)).toBeNull();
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
