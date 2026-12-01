import { describe, expect, it } from 'vitest';
import raw from '../data/muhabbet.json';
import { DIALOG } from '../data';
import { layerRng, recentOf, type Hist } from './gen';
import {
  BAN,
  MUH,
  muratPool,
  muratTags,
  pickMurat,
  sources,
  tagSpec,
  validTagExpr,
  type MuratCtx,
  type MuhFile,
} from './muhabbet';

const ctx = (o: Partial<MuratCtx> = {}): MuratCtx => ({
  persona: 'pinar',
  rule: 'cum',
  week: 1,
  curse: 'caysiz',
  agenda: 'sakin',
  mod: 'murat',
  morn: 'yagmur',
  mood: 'yayinda',
  bosses: ['gm'],
  t: 150,
  last: 'mail',
  visit: 1,
  ...o,
});
/** Bir mesai: iki ziyaret (gerçek oyundaki gibi kendi katman tohumu), söylenen muhabbet satırları. */
function day(hist: Hist, persona: string, d: number, srcs = sources(), o: Partial<MuratCtx> = {}) {
  const out: string[] = [];
  for (const visit of [1, 2]) {
    const rng = layerRng(`murat${visit}`, persona, d, d);
    const pk = pickMurat(persona, muratTags(ctx({ persona, visit, ...o })), hist, () => rng.next(), srcs);
    if (pk.item) out.push(pk.item.say);
  }
  return out;
}

describe('Murat muhabbeti: bağlam etiketleri', () => {
  it('gün, lanet, boss (müdür), saat, ziyaret ad alanlı', () => {
    const t = muratTags(ctx());
    for (const x of [
      'persona:pinar',
      'day:cum',
      'week:1',
      'curse:caysiz',
      'agenda:sakin',
      'mod:murat',
      'morn:yagmur',
      'mood:yayinda',
      'boss:gm',
      'boss:mudur',
      'time:sabah',
      'last:mail',
      'visit:1',
    ])
      expect(t.has(x), x).toBe(true);
  });
  it('etiket ifadesi: + hepsi, ! olumsuz, özgüllük', () => {
    const t = muratTags(ctx());
    expect(tagSpec('day:cum', t)).toBe(1);
    expect(tagSpec('day:cum+curse:caysiz', t)).toBe(2);
    expect(tagSpec('day:pzt', t)).toBe(-1);
    expect(tagSpec('!day:cum', t)).toBe(-1);
    expect(tagSpec('!day:pzt', t)).toBe(0);
    expect(validTagExpr('curse:x+day:cum')).toBe(true);
    expect(validTagExpr('gun:cum')).toBe(false);
    expect(validTagExpr('day:')).toBe(false);
  });
});

describe('Murat muhabbeti: seçim', () => {
  // test havuzu: genel fısıltılar + yalnız Cuma'ya özel iki fısıltı (metin yer tutucu, oyuna girmez)
  const base = DIALOG.murat as unknown as Record<string, unknown>;
  const srcs = [{ ...base, 'whisper@day:cum': ['CUMA-1', 'CUMA-2'], 'whisper@day:pzt': ['PZT-1'] }];

  it('bağlam etiketli satır öncelikli seçilir, bağlamı dışında hiç çıkmaz', () => {
    let fri = 0,
      n = 0;
    for (let i = 0; i < 200; i++) {
      const rng = layerRng('t', 'pinar', i, 0);
      const pk = pickMurat('pinar', muratTags(ctx()), {}, () => rng.next(), srcs);
      if (!pk.item) continue;
      n++;
      if (pk.item.say.startsWith('CUMA')) fri++;
      expect(pk.item.say).not.toBe('PZT-1');
    }
    expect(fri / n).toBeGreaterThan(0.6);
    // Salı: Cuma ve Pazartesi satırı yok
    for (let i = 0; i < 100; i++) {
      const rng = layerRng('t', 'pinar', i, 1);
      const pk = pickMurat('pinar', muratTags(ctx({ rule: 'sal' })), {}, () => rng.next(), srcs);
      expect(pk.item?.say ?? '').not.toMatch(/^(CUMA|PZT)/);
    }
  });

  it('aynı bağlamda 5 ardışık gün: muhabbet tekrarı yok (her persona)', () => {
    for (const persona of ['pinar', 'mahmut', 'ibo', 'serkan', 'hale', 'nuri']) {
      const hist: Hist = {},
        said: string[] = [];
      for (let d = 0; d < 5; d++) said.push(...day(hist, persona, 10 + d));
      expect(said.length, persona).toBeGreaterThan(6);
      expect(new Set(said).size, `${persona}: ${said.join(' | ')}`).toBe(said.length);
    }
  });

  it('ardışık iki mesai aynı muhabbeti açmaz (tohum aynı olsa bile)', () => {
    const hist: Hist = {};
    const a = day(hist, 'pinar', 3),
      b = day(hist, 'pinar', 3); // aynı gün tekrar: tohum aynı, geçmiş farklı
    for (const x of b) expect(a).not.toContain(x);
  });

  it('geçmiş kalıcı: kayıttaki hist güncellenir ve JSON gidiş-dönüşünde korunur', () => {
    const hist: Hist = {};
    const first = day(hist, 'mahmut', 0);
    expect(recentOf(hist, 'murat', '*').length).toBe(first.length);
    expect(recentOf(hist, 'murat-hand', 'mahmut').length).toBeGreaterThan(0);
    const back = JSON.parse(JSON.stringify(hist)) as Hist;
    const second = day(back, 'mahmut', 1);
    for (const x of second) expect(first).not.toContain(x);
  });

  it('fısıltı (dedikodu) en sık konuşma türü', () => {
    const n = { whisper: 0, talk: 0, serkan: 0, none: 0 };
    for (let i = 0; i < 400; i++) {
      const rng = layerRng('k', 'pinar', i, 0);
      const pk = pickMurat('pinar', muratTags(ctx({ rule: 'sal' })), {}, () => rng.next());
      n[pk.item?.kind ?? 'none']++;
    }
    expect(n.whisper).toBeGreaterThan(n.talk);
    expect(n.whisper / 400).toBeGreaterThan(0.45);
    expect(n.none / 400).toBeLessThan(0.2);
  });

  it('Serkan: laf sokulunca cevabı gelir; hitap her zaman var', () => {
    let jab = 0;
    // yalnız dialog.json havuzu: onaylı bağlamlı havuz (%80 etiketli öncelik) laf sıklığını düşürür, aşağıda ayrı ölçülür
    const baseOnly = sources({ approved: false });
    for (let i = 0; i < 100; i++) {
      const rng = layerRng('s', 'serkan', i, 0);
      const pk = pickMurat('serkan', muratTags(ctx({ persona: 'serkan' })), {}, () => rng.next(), baseOnly);
      expect(pk.hand).toBeTruthy();
      if (pk.item?.kind === 'serkan') {
        jab++;
        expect(DIALOG.murat.serkanReply).toContain(pk.reply);
      }
    }
    expect(jab).toBeGreaterThan(20);
  });

  it('havuz küçükse yasak listesi havuzu boşaltmaz', () => {
    const tiny = [{ hand: { pinar: ['H'] }, whisper: ['A', 'B'] }];
    const hist: Hist = {};
    let got = 0;
    for (let d = 0; d < 6; d++) got += day(hist, 'pinar', d, tiny).length;
    expect(got).toBeGreaterThan(6);
    expect(BAN).toBeGreaterThanOrEqual(10);
  });

  it('pool: mevcut onaylı satırlar (persona muhabbeti + fısıltılar) havuzda', () => {
    const P = muratPool('pinar', muratTags(ctx()), sources({ approved: false }));
    expect(P.filter((x) => x.kind === 'whisper').length).toBe(DIALOG.murat.whisper.length);
    expect(P.filter((x) => x.kind === 'talk').length).toBe(DIALOG.murat.talk!.pinar.length);
  });

  it('"abim"li genel fısıltı Pınar, Hale ve Timur\'a gitmez; diğerlerine gider', () => {
    for (const persona of ['pinar', 'hale', 'timur'])
      for (const x of muratPool(persona, muratTags(ctx({ persona }))))
        if (x.kind === 'whisper') expect(x.say, persona).not.toMatch(/\babim\b/);
    const M = muratPool('mahmut', muratTags(ctx({ persona: 'mahmut' })));
    expect(M.some((x) => x.kind === 'whisper' && /\babim\b/.test(x.say))).toBe(true);
  });

  it('onaylı havuzda akşam satırları ikinci ziyarette (üçüncü ziyaret yok)', () => {
    const keys = sources().flatMap((S) => Object.keys(S));
    expect(keys.some((k) => k.includes('time:aksam'))).toBe(false);
    if (MUH.approved) expect(keys).toContain('whisper@visit:2');
  });
});

/**
 * KAPI TESTİ: onaysız muhabbet satırı repoya sızmasın (repo public). Taslak havuz gitignore'daki
 * docs/production/approvals/muhabbet-lines.json'da; Cenk onaylayınca `murat` alanı + `approved: true` aynı değişiklikte.
 */
describe('muhabbet.json onay kapısı', () => {
  const approved = MUH.approved === true;
  it.skipIf(approved)('approved:false iken yalnız `approved` alanı var (metin yok)', () => {
    expect(Object.keys(raw)).toEqual(['approved']);
  });
  it.runIf(approved)('approved:true: havuz dolu, her balon ≤ 40, "evladım" yok, fısıltıda hitap yok', () => {
    const M = raw as unknown as MuhFile;
    const all: [string, string][] = [];
    for (const [k, v] of Object.entries(M.murat ?? {}))
      for (const x of v as unknown[]) for (const y of Array.isArray(x) ? x : [x]) all.push([k, String(y)]);
    expect(all.length).toBeGreaterThan(150);
    for (const [k, y] of all) {
      expect([...y].length, `${k}: ${y}`).toBeLessThanOrEqual(40);
      expect(y, k).not.toMatch(/evladım/i);
      if (k.startsWith('whisper')) expect(y, k).not.toMatch(/\b(abim|ablacım|hocam)\b/i);
    }
  });
  it('approved:false iken ek havuz okunmaz', () => {
    const f = { approved: false, murat: { 'whisper@day:cum': ['X'] } };
    expect(sources(f)).toHaveLength(1);
    expect(sources({ ...f, approved: true })).toHaveLength(2);
  });
  it('etiketli anahtarlar biçimce geçerli (dialog.json murat + onaylı muhabbet.json)', () => {
    const bad: string[] = [];
    for (const S of sources())
      for (const k of Object.keys(S)) {
        const at = k.indexOf('@');
        if (at > 0 && !validTagExpr(k.slice(at + 1))) bad.push(k);
      }
    expect(bad).toEqual([]);
  });
});
