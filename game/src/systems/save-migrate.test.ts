// Kayıt şeması + göç zinciri (ADR 0016 §3). Eski kayıtlar game/tests/fixtures/saves/ altında DEĞİŞMEZ: bir fixture
// düzenlenmez, silinmez; yeni şema yeni fixture ekler (v<şema>-<durum>.json). Bu test her şemanın en az bir fixture'ı
// olduğunu da denetler.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ALL_SLICED,
  CURRENT,
  OLD_UPG,
  legacyOpen,
  oldUpgSpend,
  MIGRATIONS,
  SLICES,
  absorbLegacy,
  defaults,
  loadSave,
  normalize,
  parse,
  runChain,
  type RawSave,
  schemaOf,
  mapLineHist,
  moveLineHist,
  prefMode,
} from './save-migrate';
import { migrate } from './save';
import { lineId } from './gen';
import { isUnlocked } from './unlocks';
import { gradeOpen } from './faz3';
import { bossMetKey, vsShort } from './encounter';

const DIR = new URL('../../tests/fixtures/saves/', import.meta.url);
const files = readdirSync(DIR).filter((f) => f.endsWith('.json'));
const text = (f: string) => readFileSync(new URL(f, DIR), 'utf8');
const json = (f: string) => JSON.parse(text(f)) as Record<string, unknown>;
/**
 * ham kaydın satır katmanları schema 6 düzeninde (3 → 4 kimlik + 5 → 6 taşıma; D2) ve schema 7 boss sayacı (`seenBoss`
 * → `bossMet`, F2A; 9'da mod başına anahtara geçer, F5O): eski alan karşılaştırmaları için
 */
function six(raw: Record<string, unknown>) {
  const d = structuredClone(raw);
  mapLineHist(d.hist);
  moveLineHist(d);
  MIGRATIONS[5](d);
  MIGRATIONS[6](d); // 7 → 8 takvim kapsamı (F4H)
  MIGRATIONS[7](d); // 8 → 9 mod başına VS sayacı (F5O): düz sayaç düşer
  MIGRATIONS[8](d); // 9 → 10 tek tempo (F6B): prefs.pace, fullWins, tips 'ogle' düşer
  MIGRATIONS[9](d); // 10 → 11 Gün Defteri (T20): boş `lines.days`
  MIGRATIONS[10](d); // 11 → 12 Teklif Paketi (Survivor 2. aşama): `up` iadesi + başarım dosyası
  return d;
}
/** 11 → 12 (Survivor 2. aşama) beklenen nesneye: eski fiyatla iade, `up` boş, `ach` (göçte açık personalar) */
const twelve = <T extends object>(o: T): T => noOtMode(MIGRATIONS[10](structuredClone(o) as RawSave) as T);
/** 2026-12-18 (FM uzantı, şemasız): normalize eski 'overtime' tercihini Survivor'a çevirir */
function noOtMode<T extends object>(o: T): T {
  const p = (o as { prefs?: { mode?: unknown } }).prefs;
  if (p && p.mode === 'overtime') p.mode = 'survivor';
  return o;
}
/** 10 → 11 (T20) beklenen nesneye: boş Gün Defteri (ardından 11 → 12) */
const eleven = <T extends object>(o: T): T => twelve(MIGRATIONS[9](structuredClone(o) as RawSave) as T);
/** 9 → 10 (F6B) beklenen nesneye: tempo ve tam mesai sayacı düşer (ardından 10 → 11) */
const ten = <T extends object>(o: T): T => eleven(MIGRATIONS[8](structuredClone(o) as RawSave) as T);
const v1 = files.filter((f) => f.startsWith('v1-') && f !== 'v1-broken-fields.json');

/** sayı alanlarında NaN/Infinity yok (iç içe) */
function finiteDeep(v: unknown, path = ''): string[] {
  if (typeof v === 'number') return Number.isFinite(v) ? [] : [path];
  if (Array.isArray(v)) return v.flatMap((x, i) => finiteDeep(x, `${path}[${i}]`));
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => finiteDeep(x, `${path}.${k}`));
  return [];
}

describe('şema ve zincir', () => {
  it('CURRENT = göç sayısı + 1; bugün 12 (F5 çay ocağı, F3 satır kimliği, F4 mod/tempo, D2 tek satır hafızası, F2A boss sayacı, F4H takvim kapsamı, F5O mod başına sayaç, F6B tek tempo, T20 Gün Defteri, Teklif Paketi, Aday Beyan Formu)', () => {
    expect(CURRENT).toBe(MIGRATIONS.length + 1);
    expect(CURRENT).toBe(13);
  });
  it("her şemanın (1..CURRENT) en az bir değişmez fixture'ı var", () => {
    for (let s = 1; s <= CURRENT; s++)
      expect(
        files.some((f) => f.startsWith(`v${s}-`)),
        `v${s}-*.json`,
      ).toBe(true);
  });
  it('şema alanı yok ya da geçersiz → 1', () => {
    expect(schemaOf({})).toBe(1);
    expect(schemaOf({ schema: '2' })).toBe(1);
    expect(schemaOf({ schema: 1.5 })).toBe(1);
    expect(schemaOf({ schema: 0 })).toBe(1);
    expect(schemaOf({ schema: 2 })).toBe(2);
  });
  it('her göç adımı iki kez koşsa da aynı (idempotent)', () => {
    const a = runChain(json('v1-first-day.json'));
    for (const m of MIGRATIONS) expect(m(structuredClone(a))).toEqual(a);
  });
  it('ayrıştırma: bozuk JSON, dizi, sayı, null → null', () => {
    for (const t of ['{"day": 3, "go', '[]', '42', 'null', '', null]) expect(parse(t)).toBeNull();
    expect(parse('{"day":1}')).toEqual({ day: 1 });
  });
});

describe('v1 kayıtlar: göçten sonra aynı veriyle açılır', () => {
  it.each(v1)('%s', (f) => {
    const raw = json(f),
      r = loadSave(text(f), null);
    expect(r).toMatchObject({ source: 'main', from: 1, locked: false, bad: null, legacy: false });
    expect(r.data.schema).toBe(CURRENT);
    // her eski alan birebir (prim, Fesih, açılan persona, rel, gifts, Özlük, istatistik, Fazla Mesai…)
    for (const [k, v] of Object.entries(six(raw))) expect(r.data[k as keyof typeof r.data], k).toEqual(v);
    // yeni alanlar varsayılanla (eski anahtar yoksa: mod yok, persona yok, rekor 0; F6B: tempo alanı yok)
    expect(r.data.prefs).toEqual({ mode: null, persona: null });
    expect('fullWins' in r.data).toBe(false);
    expect(r.data.seen).toEqual({ hero: [] });
    expect(r.data.best).toBe(0);
    expect(finiteDeep(r.data)).toEqual([]);
    // yükle → yaz → yükle: aynı
    const again = loadSave(JSON.stringify(r.data), null);
    expect(again.from).toBe(CURRENT);
    expect(again.data).toEqual(r.data);
  });
  it('Murat +10: gizli persona açık kalır, hediyeler korunur', () => {
    const sv = migrate(loadSave(text('v1-murat-plus10.json'), null).data);
    expect(isUnlocked('murat', sv)).toBe(true);
    expect(sv.rel).toEqual({ murat: 10, mudur: 2, bedo: -2 });
    expect(sv.gifts).toContain('murat10');
  });
  it('3. hafta + finale istifa: gün ve finale olduğu gibi (H2 kırpması Faz 4 göçünde)', () => {
    const sv = loadSave(text('v1-week3-finale-istifa.json'), null).data;
    expect([sv.day, sv.finale, sv.gold, sv.fesih]).toEqual([15, 'istifa', 2210, 4]);
    expect(sv.seenUnlock).toEqual(['mahmut', 'ibo']);
  });
  it('Fazla Mesai açık ve Vaka istatistiği korunur', () => {
    expect(loadSave(text('v1-overtime-open.json'), null).data.ot?.open).toBe(true);
    expect(loadSave(text('v1-daily-held.json'), null).data.stats?.daily).toEqual({
      last: '2026-12-03',
      streak: 2,
      best: 4410,
    });
  });
  it('bozuk alanlar onarılır, bilinmeyenler korunur', () => {
    const r = loadSave(text('v1-broken-fields.json'), null),
      d = r.data;
    expect(r.source).toBe('main');
    expect([d.day, d.gold, d.kills, d.earned, d.runs]).toEqual([3, 0, 0, 0, -2]);
    expect(d.seenUnlock).toEqual([]);
    expect(d.up).toEqual({});
    expect(d.seenProlog).toBe(true);
    expect([d.next, d.lastTwist]).toEqual([null, null]);
    // isteğe bağlı alanlar kendi NaN korumalı okuyucularına kalır (stats null → emptyStats, rel → relOf)
    expect(d.stats).toBeNull();
    expect(d.rel).toEqual({ murat: 'NaN' });
  });
});

describe('v2, v3 ve gelecek şema', () => {
  it('v2 kayıt 2 → 3 (satır hafızası yok, 3 → 4 dokunmaz) ve 4 → 5: eski alanlar aynen, çay ocağı alanları boş', () => {
    const raw = json('v2-basic.json'),
      r = loadSave(text('v2-basic.json'), null);
    expect(r.from).toBe(2);
    expect(r.data).toEqual(
      ten({
        ...defaults(),
        ...six(raw),
        schema: CURRENT,
        prefs: { ...(raw.prefs as object), mode: 'survivor' },
      }),
    );
    expect([r.data.tea, r.data.clues, r.data.cluesNew, r.data.tries, r.data.visitDay]).toEqual([
      null,
      [],
      [],
      0,
      -1,
    ]);
    expect(r.data.prefs.torpil).toBeUndefined(); // yoksa açık (systems/hub.ts torpilOn)
  });
  it('v3 kayıt 3 → 4 (satır hafızası yok) ve 4 → 5: alanlar olduğu gibi (çay, ipucu, Torpil, görülenler), mod kimliği', () => {
    const raw = json('v3-hub-tea.json'),
      r = loadSave(text('v3-hub-tea.json'), null);
    expect(r.from).toBe(3);
    expect(r.data).toEqual(
      ten({
        ...defaults(),
        ...six(raw),
        schema: CURRENT,
        prefs: { ...(raw.prefs as object), mode: 'survivor' },
      }),
    );
    expect(r.data.prefs.torpil).toBe(false);
    expect(r.data.seen.enemy).toEqual(['zombie', 'yalaka']);
    expect(r.data.rel).toEqual({ murat: 3, mudur: 0, bedo: -1, mahmut: 2 });
    expect(loadSave(JSON.stringify(r.data), null).data).toEqual(r.data);
  });
  it('v3 bozuk çay ocağı alanları onarılır', () => {
    const d = normalize(
      runChain({
        schema: 3,
        tea: 7,
        clues: ['h1-pzt', 3, 'h1-pzt'],
        cluesNew: 'x',
        tries: 'NaN',
        visitDay: null,
        prefs: { torpil: 'off' },
      }),
    );
    expect([d.tea, d.clues, d.cluesNew, d.tries, d.visitDay]).toEqual([null, ['h1-pzt'], [], 0, -1]);
    expect(d.prefs.torpil).toBeUndefined();
    expect(normalize({ schema: 3, tries: -4 }).tries).toBe(0);
  });
  it('şema > CURRENT: okunur, kilitli, alanlar korunur', () => {
    const r = loadSave(text('v99-future.json'), null);
    expect(r.locked).toBe(true);
    expect(r.data.schema).toBe(99);
    expect((r.data as unknown as Record<string, unknown>).story).toEqual({ week: 2, day: 3, tries: 1 });
    expect(r.data.prefs.persona).toBe('pinar');
  });
});

describe('ana kayıt bozuk → yedek → yeni', () => {
  const good = text('v1-first-day.json');
  it('ana yarım yazılmış: yedekten açılır, bozuk metin döner', () => {
    const r = loadSave('{"day": 3, "go', good);
    expect(r.source).toBe('bak');
    expect(r.data.gold).toBe(120);
    expect(r.bad).toBe('{"day": 3, "go');
    expect(r.raw).toBe(good);
  });
  it('ana yok, yedek var: yedekten açılır', () => {
    expect(loadSave(null, good).source).toBe('bak');
  });
  it('ikisi de bozuk: yeni kayıt, iki bozuk metin de döner', () => {
    const r = loadSave('[1,', 'xx');
    expect(r.source).toBe('new');
    expect(r.data).toEqual(defaults());
    expect([r.bad, r.badBak]).toEqual(['[1,', 'xx']);
  });
  it('ilk açılış (ikisi de yok): yeni kayıt, bozuk yok', () => {
    expect(loadSave(null, null)).toMatchObject({ source: 'new', bad: null, badBak: null, raw: null });
  });
  it('ana sağlam: yedeğe bakılmaz', () => {
    expect(loadSave(good, 'xx')).toMatchObject({ source: 'main', badBak: null });
  });
});

describe('eski 5 anahtar kayda taşınır (eski okumayla aynı anlam)', () => {
  const lg = {
    of_quick: '0',
    of_mode: 'ot',
    of_persona: 'mahmut',
    of_best: '512.5',
    of_hero_seen: '["pinar","ibo"]',
  };
  it('v1 + anahtarlar → prefs, best, seen.hero', () => {
    const r = loadSave(text('v1-week1-friday.json'), null, lg);
    expect(r.legacy).toBe(true);
    expect(r.data.prefs).toEqual({ mode: 'survivor', persona: 'mahmut' }); // schema 5: mod kimliği; F6B: of_quick yok sayılır; 2026-12-18: FM → Survivor
    expect(r.data.best).toBe(512.5);
    expect(r.data.seen.hero).toEqual(['pinar', 'ibo']);
  });
  it('ilk açılış (kayıt yok) da anahtarları alır', () => {
    expect(loadSave(null, null, { of_persona: 'ibo' }).data.prefs.persona).toBe('ibo');
  });
  it('of_quick (F6B: tek tempo) yok sayılır ama "eski anahtar vardı" sayılır (açılışta silinsin)', () => {
    for (const q of ['1', '0', 'x', '']) {
      const r = loadSave(null, null, { of_quick: q });
      expect(r.legacy, q).toBe(true);
      expect(r.data.prefs, q).toEqual({ mode: null, persona: null });
    }
  });
  it('bozuk değerler: rekor 0, görülen liste boş (eski okuma da böyle)', () => {
    const d = loadSave(null, null, { of_best: 'abc', of_hero_seen: '{x' }).data;
    expect(d.best).toBe(0);
    expect(d.seen.hero).toEqual([]);
  });
  it('v2 kayıtta anahtar varsa (eski sürüm/araç yazdı): üstüne yazar, rekor büyüğü, görülenler birleşir', () => {
    const d = loadSave(text('v2-basic.json'), null, {
      of_mode: 'quick',
      of_best: '100',
      of_hero_seen: '["ibo"]',
    }).data;
    expect(d.prefs).toEqual({ mode: 'survivor', persona: 'pinar' }); // Kısa/Tam = Survivor (F6B: tempo silindi)
    expect(d.best).toBe(640);
    expect(d.seen.hero).toEqual(['pinar', 'ibo']);
  });
  it('anahtar yoksa hiçbir şey değişmez', () => {
    const d = defaults();
    expect(absorbLegacy(d, { of_quick: null })).toBe(false);
    expect(d).toEqual(defaults());
  });
});

describe('normalize ve dilimler', () => {
  it('geçerli kayıtta hiçbir şey değişmez', () => {
    const d = loadSave(text('v1-week3-finale-istifa.json'), null).data;
    expect(normalize(structuredClone(d) as unknown as Record<string, unknown>)).toEqual(d);
  });
  it('her kayıt alanı tek bir dilimde (profile / story / today)', () => {
    expect(ALL_SLICED).toBe(true);
    const all = Object.values(SLICES).flat();
    expect(new Set(all).size).toBe(all.length);
    for (const k of Object.keys(defaults())) if (k !== 'schema') expect(all, k).toContain(k);
  });
});

describe('3 → 4: satır hafızası kalıcı kimliğe (F3, ADR 0017)', () => {
  const f = 'v2-line-hist.json',
    r = loadSave(text(f), null),
    // 3 → 4 adımının çıktısı (5 → 6 bu katmanları `lines`'a taşır, aşağıda)
    h = MIGRATIONS.slice(0, 3).reduce((d, m) => m(d), json(f)).hist as Record<string, string[]>;
  it('eski özet → defterdeki kalıcı id, sıra korunur; bilinmeyen kimlik ve satır dışı katman olduğu gibi', () => {
    expect(r.from).toBe(2);
    expect(r.data.schema).toBe(CURRENT);
    expect(h['hero:pinar']).toEqual([
      'quip.pinar.hurt.2',
      'reply.pinar.zombie.1',
      'quip.pinar.low.1',
      'zzzz9',
    ]);
    expect(h['murat:*']).toEqual(['dialog.murat.whisper.3', 'muhabbet.murat.whisper@day:cum.1']);
    expect(h['murat-hand:pinar']).toEqual(['dialog.murat.hand.pinar.1']);
    expect(h['ot:ot.quip.pinar']).toEqual(['ot.quip.pinar.1']);
    expect(h['lead.join:bedo']).toEqual(['bossLead.join.bedo.4']);
    expect(h['mood:pinar']).toEqual(['yorgun']);
    expect(h['intro:pinar']).toEqual(['i3']);
    expect(h['arrive:pinar']).toEqual(['metrobus']);
  });
  it('göç sonrası aynı satırlar "yakın geçmiş" sayılır (seçicilerin kimliği lineId ile aynı)', () => {
    const raw = json(f) as { hist: Record<string, string[]> };
    expect(raw.hist['hero:pinar'][0]).not.toBe(h['hero:pinar'][0]);
    expect(h['hero:pinar'][0]).toBe(lineId('Mobbing değil, "yoğun dönem".'));
    expect(h['murat-hand:pinar'][0]).toBe(lineId('Ablacım, çayın!'));
    expect(h['lead.join:bedo'][0]).toBe(lineId('İşimi alacaksa çantasını ben taşırım.'));
  });
  it('v4 fixture (zincirin beklenen çıktısı) ile birebir; v4 yalnız 4 → 5 adımından geçer', () => {
    const v4 = loadSave(text('v4-line-ids.json'), null);
    expect(v4.from).toBe(4);
    expect(r.data).toEqual(v4.data);
  });
  it('iki kez koşmak zararsız; diğer alanlar birebir', () => {
    const again = structuredClone(h);
    mapLineHist(again);
    expect(again).toEqual(h);
    expect(MIGRATIONS[2](structuredClone(r.data) as never)).toEqual(r.data);
    const raw = json(f);
    for (const [k, v] of Object.entries(raw))
      if (k !== 'hist' && k !== 'schema' && k !== 'prefs' && k !== 'fullWins')
        expect(r.data[k as never], k).toEqual(v);
    expect('fullWins' in r.data).toBe(false); // 9 → 10 (F6B)
    expect(r.data.prefs).toEqual(ten({ prefs: { ...(raw.prefs as object), mode: 'survivor' } }).prefs); // 4 → 5
  });
  it('metni sonradan düzeltilen satırın eski özeti kimliksiz geçer, göç bozulmaz (F6D: Cuma 17:30 fısıltısı)', () => {
    // fixture'daki özet bugünkü metnin (2026-12-13: GM → CEO); düzeltilmeden önceki metnin özeti ("…17:30'a dikkat.") defterde yok
    const d = { hist: { 'murat:*': ['1iyp5hr', 's94mbq'] } };
    mapLineHist(d.hist);
    expect(d.hist['murat:*']).toEqual(['1iyp5hr', 'muhabbet.murat.whisper@day:cum.1']);
  });
  it('bozuk hist güvenli (dizi değil, nesne değil)', () => {
    const d = { hist: { 'hero:pinar': 'x', 'murat:*': [1, '71by7w'] } };
    mapLineHist(d.hist);
    expect(d.hist).toEqual({ 'hero:pinar': 'x', 'murat:*': [1, 'quip.pinar.hurt.2'] });
    expect(() => mapLineHist(null)).not.toThrow();
    expect(() => mapLineHist([])).not.toThrow();
  });
});

describe('4 → 5: mod ve tempo ayrı (F4, ADR 0016 §2)', () => {
  it('seçici ham değeri mod kimliğine; tempo değişmez', () => {
    for (const [m, want] of [
      ['quick', 'survivor'],
      ['full', 'survivor'],
      ['ot', 'survivor'], // 2026-12-18: Fazla Mesai mod değil (18:00 Kal? uzantısı)
      ['overtime', 'survivor'],
      [null, null],
      ['xyz', null],
      ['story', 'story'],
    ] as const) {
      const d4 = { schema: 4, prefs: { mode: m, pace: 'full', persona: 'ibo' } },
        d = MIGRATIONS[3](structuredClone(d4)) as { prefs: { mode: unknown; pace?: string } };
      expect(d.prefs.mode, String(m)).toBe(want);
      expect(d.prefs.pace).toBe('full'); // 4 → 5 tempoya dokunmaz
      expect('pace' in (runChain(structuredClone(d4)) as { prefs: object }).prefs).toBe(false); // 9 → 10 siler (F6B)
    }
    expect(prefMode(7)).toBeNull();
    expect(MIGRATIONS[3]({ schema: 4 })).toEqual({ schema: 4 }); // prefs yoksa dokunmaz
  });
  it('v5 fixture: 4 → 5 iki kez koşmak zararsız, mod kimliği kalır', () => {
    const r = loadSave(text('v5-prefs-mode.json'), null);
    expect(r.from).toBe(5);
    expect(r.data.prefs.mode).toBe('survivor'); // 2026-12-18: eski FM tercihi Survivor'a döner
    expect(MIGRATIONS[3](structuredClone(r.data) as never)).toEqual(r.data);
  });
  it('2026-12-18 FM uzantı: eski overtime tercihi Survivor, ot rekoru ve başarım aynen (şema artmaz)', () => {
    const raw = {
        schema: CURRENT,
        prefs: { mode: 'overtime', persona: 'mahmut' },
        ot: {
          open: true,
          seen: true,
          warned: true,
          best: { min: 300, score: 9, persona: 'mahmut' },
          dawn: 1,
        },
      },
      r = loadSave(JSON.stringify(raw), null);
    expect(r.from).toBe(CURRENT);
    expect(r.data.prefs.mode).toBe('survivor');
    expect(r.data.ot).toEqual(raw.ot);
    expect(normalize(structuredClone(r.data) as never)).toEqual(r.data); // iki kez zararsız
  });
});

describe('5 → 6: tek satır hafızası (D2, ADR 0017)', () => {
  const r = loadSave(text('v5-prefs-mode.json'), null);
  it('satır katmanları lines.hist akışlarına, satır dışı katmanlar hist’te; v6 fixture ile birebir', () => {
    expect(r.from).toBe(5);
    expect(r.data.lines.hist).toEqual({
      'cut:pinar:intro': [lineId('i3')],
      'bark:pinar': ['quip.pinar.hurt.2', 'reply.pinar.zombie.1', 'quip.pinar.low.1', 'zzzz9'],
      'npc:murat': ['dialog.murat.whisper.3', 'muhabbet.murat.whisper@day:cum.1'],
      'npc:murat:hand:pinar': ['dialog.murat.hand.pinar.1'],
      'ui:ot:ot.quip.pinar': ['ot.quip.pinar.1'],
      'bossLead:bedo:join': ['bossLead.join.bedo.4'],
    });
    expect(r.data.hist).toEqual({ 'mood:pinar': ['yorgun'], 'arrive:pinar': ['metrobus'] });
    expect(r.data).toEqual(loadSave(text('v6-lines.json'), null).data);
  });
  it('intro katmanı metinden kimliğe (F3 açığı); seenMid → lines.seen (mid:<sahne>)', () => {
    const d = runChain({
      schema: 5,
      hist: { 'intro:ibo': ['Mobbing değil, "yoğun dönem".', 'yok-boyle-satir'] },
      seenMid: ['bedo', 3, 'murat'],
    }) as { lines: { hist: Record<string, string[]>; seen: string[] }; seenMid?: unknown; hist: object };
    expect(d.lines.hist['cut:ibo:intro']).toEqual([
      lineId('Mobbing değil, "yoğun dönem".'),
      lineId('yok-boyle-satir'),
    ]);
    expect(d.lines.hist['cut:ibo:intro'][0]).toBe('quip.pinar.hurt.2');
    expect(d.lines.seen).toEqual(['mid:bedo', 'mid:murat']);
    expect(d.seenMid).toBeUndefined();
    expect(d.hist).toEqual({});
  });
  it('v6 fixture olduğu gibi açılır; iki kez koşmak zararsız; bozuk lines onarılır', () => {
    const raw = json('v6-lines.json'),
      v6 = loadSave(text('v6-lines.json'), null);
    expect(v6.from).toBe(6);
    expect(v6.data).toEqual(ten({ ...defaults(), ...raw, schema: CURRENT, bossMet: {} })); // 6 → 7 görülen boss 1; 8 → 9 düz sayaç düşer
    expect(MIGRATIONS[4](structuredClone(v6.data) as never)).toEqual(v6.data);
    const bad = normalize({ schema: 6, lines: { hist: { a: ['x', 3, 'x'], b: 'y' }, seen: 'z' } });
    expect(bad.lines).toEqual({ hist: { a: ['x'], b: [] }, seen: [] });
    expect(normalize({ schema: 6 }).lines).toEqual({ hist: {}, seen: [] });
  });
  it('Fesih geçmişi (lines.fesih, koşul sözlüğü) normalize’de korunur, bozuk alan onarılır', () => {
    const f = { last: 'kuyruk', streak: 2, today: 2 };
    expect(normalize({ schema: 6, lines: { hist: {}, seen: [], fesih: f } }).lines.fesih).toEqual(f);
    expect(
      normalize({ schema: 6, lines: { hist: {}, seen: [], fesih: { last: 7, streak: 'x', today: 1.9 } } })
        .lines.fesih,
    ).toEqual({ last: null, streak: 0, today: 1 });
  });
});

describe('6 → 7: boss karşılaşma sayacı (F2A, VS girişi kısa sürümü)', () => {
  it('görülen her boss 1 karşılaşma sayılır; v7 fixture ile aynı biçim; iki kez koşmak zararsız', () => {
    const r = loadSave(text('v6-lines.json'), null);
    expect(r.from).toBe(6);
    expect(r.data.bossMet).toEqual({}); // 8 → 9 düz sayacı düşürür (F5O)
    const d = MIGRATIONS[5]({ schema: 6, seenBoss: ['kuyruk', 3, 'can'] });
    expect(d.bossMet).toEqual({ kuyruk: 1, can: 1 });
    expect(MIGRATIONS[5](structuredClone(d))).toEqual(d);
    expect(runChain({ schema: 6 }).bossMet).toEqual({});
  });
  it('v7 fixture olduğu gibi açılır (sayaç korunur); yükle → yaz → yükle aynı', () => {
    const raw = json('v7-boss-met.json'),
      v7 = loadSave(text('v7-boss-met.json'), null);
    expect(v7.from).toBe(7);
    expect(v7.data).toEqual(ten({ ...defaults(), ...raw, schema: CURRENT, bossMet: {} }));
    expect(MIGRATIONS[6](MIGRATIONS[5](structuredClone(raw))).bossMet).toEqual({ hayro: 1, kuyruk: 3 }); // 8'e kadar korunur
    expect(loadSave(JSON.stringify(v7.data), null).data).toEqual(v7.data);
  });
  it('bozuk sayaç onarılır: NaN/negatif/sayı olmayan düşer, sayı metni sayıya, kesir aşağı', () => {
    const d = normalize({ schema: 7, bossMet: { a: 'NaN', b: -1, c: '2', d: 2.7, e: null, f: 0 } });
    expect(d.bossMet).toEqual({ c: 2, d: 2 });
    expect(normalize({ schema: 7, bossMet: [1, 2] }).bossMet).toEqual({});
    expect(normalize({ schema: 7 }).bossMet).toEqual({});
  });
});

describe('7 → 8: Hikâye ile Survivor ayrı takvim (F4H)', () => {
  it('Hikâye oynanmamış kayıt: üst düzey takvim Survivor’un, Hikâye Pazartesi’den; Survivor finali yerinde', () => {
    const r = loadSave(text('v1-week3-finale-istifa.json'), null);
    expect(r.data.finale).toBe('istifa'); // işaretsiz final Survivor'un (R20 açık kalır)
    expect(r.data.story).toEqual({ done: null });
    expect(r.data.cal).toEqual({ of: 'story', day: 0, tries: 0, next: null, lastTwist: null });
    expect(r.data.day).toBe(json('v1-week3-finale-istifa.json').day);
  });
  it('Hikâye sonu (finaleBy story): `finale` temizlenir, `story.done`’a taşınır; takvim Hikâye’ye de kopyalanır', () => {
    const raw = json('v7-story-finale-kal.json'),
      r = loadSave(text('v7-story-finale-kal.json'), null);
    expect(r.from).toBe(7);
    expect(r.data.finale).toBeUndefined();
    expect('finaleBy' in r.data).toBe(false);
    expect(r.data.story).toEqual({ done: 'kal' });
    expect(r.data.cal).toEqual({ of: 'story', day: 0, tries: 0, next: null, lastTwist: null });
    expect([r.data.day, r.data.tour, r.data.clues]).toEqual([raw.day, 2, raw.clues]);
    expect(gradeOpen(r.data)).toBe(0); // Hikâye sonu R20 açmaz; Survivor finali henüz yok
    expect(loadSave(JSON.stringify(r.data), null).data).toEqual(r.data);
  });
  it('panoda ipucu olan (Hikâye başlamış) kayıt: Hikâye takvimi kaldığı günden', () => {
    const d = normalize(
      runChain({ schema: 7, day: 7, tries: 2, next: 'murat', lastTwist: 'murat', clues: ['h1-pzt'] }),
    );
    expect(d.cal).toEqual({ of: 'story', day: 7, tries: 2, next: 'murat', lastTwist: 'murat' });
    expect([d.day, d.tries]).toEqual([7, 2]);
  });
  it('iki kez koşmak zararsız; Hikâye sonu olmayan `finale` dokunulmaz', () => {
    const a = runChain(json('v7-story-finale-kal.json'));
    expect(MIGRATIONS[6](structuredClone(a))).toEqual(a);
    expect(runChain({ schema: 7, finale: 'kal' }).finale).toBe('kal');
  });
  it('v8 fixture olduğu gibi açılır; bozuk takvim/son onarılır', () => {
    const raw = json('v8-story-scope.json'),
      r = loadSave(text('v8-story-scope.json'), null);
    expect(r.from).toBe(8);
    expect(r.data).toEqual(ten({ ...defaults(), ...raw, schema: CURRENT, bossMet: {} })); // 8 → 9 düz sayaç düşer
    const b = normalize({
      schema: 8,
      cal: { of: 'x', day: 'NaN', tries: -2, next: 3 },
      story: { done: 'evet' },
    });
    expect(b.cal).toEqual({ of: 'story', day: 0, tries: 0, next: null, lastTwist: null });
    expect(b.story).toEqual({ done: null });
  });
  it('Hikâye oturumunda kapanmış kayıt (v8): açılışta Survivor takvimi üste gelir, Hikâye takvimi park', () => {
    const r = loadSave(text('v8-story-session.json'), null),
      sv = migrate(r.data);
    expect([sv.day, sv.next, sv.cal.of, sv.cal.day, sv.cal.tries]).toEqual([12, 'tw_kahve', 'story', 6, 1]);
  });
});

describe('8 → 9: VS sayacı mod başına (F5O)', () => {
  it('düz sayaç düşer (mod bilmiyordu, F5M öncesi kartı saymıştı); mod anahtarlı olan korunur; iki kez zararsız', () => {
    const d = runChain({ schema: 8, bossMet: { kuyruk: 3, can: 2, 'story:gm': 1 } });
    expect(d.bossMet).toEqual({ 'story:gm': 1 });
    expect(MIGRATIONS[7](structuredClone(d))).toEqual(d);
    expect(normalize(runChain({ schema: 8 })).bossMet).toEqual({});
    expect(normalize(runChain({ schema: 8, bossMet: 'x' })).bossMet).toEqual({});
  });
  it('v9 fixture olduğu gibi açılır (mod başına sayaç); yükle → yaz → yükle aynı', () => {
    const raw = json('v9-boss-met-mode.json'),
      r = loadSave(text('v9-boss-met-mode.json'), null);
    expect(r.from).toBe(9);
    expect(r.data).toEqual(ten({ ...defaults(), ...raw, schema: CURRENT }));
    expect(r.data.bossMet).toEqual({
      'story:kuyruk': 1,
      'survivor:kuyruk': 3,
      'survivor:can': 2,
      'overtime:gm': 1,
    });
    expect(loadSave(JSON.stringify(r.data), null).data).toEqual(r.data);
  });
  it('Survivor’da iki kez görülen boss Hikâye’de ilk kez: tam giriş (anahtar ayrı)', () => {
    const met: Record<string, number> = { [bossMetKey('survivor', 'can')]: 2 };
    expect(vsShort(met[bossMetKey('survivor', 'can')] ?? 0)).toBe(true);
    expect(vsShort(met[bossMetKey('story', 'can')] ?? 0)).toBe(false);
    expect(bossMetKey(null, 'gm')).toBe('survivor:gm');
  });
});

describe('9 → 10: tek tempo, Öğle Arası yok (F6B)', () => {
  it('prefs.pace, fullWins ve Öğle ipucu bayrağı düşer; kazanç sayısı ve diğer ilerleme aynen; v10 fixture ile birebir', () => {
    const raw = json('v9-full-pace-lunch.json'),
      r = loadSave(text('v9-full-pace-lunch.json'), null);
    expect(r).toMatchObject({ from: 9, locked: false, bad: null });
    expect(r.data.prefs).toEqual({ mode: 'survivor', persona: 'ibo' });
    expect('fullWins' in r.data).toBe(false);
    expect(r.data.tips).toEqual(['terfi', 'kapsam', 'tadil']);
    expect([r.data.wins, r.data.friWins, r.data.runs]).toEqual([raw.wins, raw.friWins, raw.runs]);
    expect(r.data).toEqual(eleven({ ...defaults(), ...json('v10-single-pace.json'), schema: CURRENT }));
  });
  it('v10 fixture olduğu gibi açılır; iki kez koşmak zararsız; prefs/tips yoksa ya da bozuksa dokunmaz', () => {
    const r = loadSave(text('v10-single-pace.json'), null);
    expect(r.from).toBe(10);
    expect(r.data).toEqual(eleven({ ...defaults(), ...json('v10-single-pace.json'), schema: CURRENT }));
    expect(MIGRATIONS[8](structuredClone(r.data) as never)).toEqual(r.data);
    expect(MIGRATIONS[8]({ schema: 9 })).toEqual({ schema: 9 });
    expect(MIGRATIONS[8]({ schema: 9, prefs: 'x', tips: 'y', fullWins: 'z' })).toEqual({
      schema: 9,
      prefs: 'x',
      tips: 'y',
    });
  });
  it('şema 10 kayıtta araç pace yazmışsa normalize düşürür', () => {
    const d = normalize({ ...defaults(), prefs: { mode: null, pace: 'full', persona: null } });
    expect(d.prefs).toEqual({ mode: null, persona: null });
  });
});

describe('10 → 11: Gün Defteri (T20, ADR 0021)', () => {
  it('defteri olmayan eski kayıt açılır: days boş, hata yok; geri kalan aynen', () => {
    const r = loadSave(text('v10-single-pace.json'), null);
    expect(r).toMatchObject({ from: 10, locked: false, bad: null });
    expect(r.data.schema).toBe(CURRENT);
    expect(r.data.lines.days).toEqual({});
    expect(r.data.lines.hist).toEqual((json('v10-single-pace.json').lines as { hist: unknown }).hist);
    expect(MIGRATIONS[9]({ schema: 10 })).toEqual({ schema: 10 });
  });
  it('v11 fixture olduğu gibi açılır; yükle → yaz → yükle aynı (days, at korunur)', () => {
    const raw = json('v11-day-log.json'),
      r = loadSave(text('v11-day-log.json'), null);
    expect(r).toMatchObject({ from: 11, locked: false, bad: null });
    expect(r.data).toEqual(twelve({ ...defaults(), ...raw, schema: CURRENT }));
    expect(r.data.lines.days?.story?.map((d) => d.day)).toEqual([3, 2]);
    expect(r.data.lines.at).toEqual({
      story: { 'hub.murat.talk.1': 1003 },
      survivor: { 'bossIntro.bedo.1': 11 },
    });
    expect(loadSave(JSON.stringify(r.data), null).data).toEqual(r.data);
    expect(MIGRATIONS[9](structuredClone(r.data) as never)).toEqual(r.data);
  });
  it('bozuk days/at onarılır: yanlış tip ve NaN düşer, takvim başına en çok 7, en yeni başta, gün tekil', () => {
    const log = (day: number, x: object = {}) => ({
      tour: 1,
      day,
      persona: 'pinar',
      win: true,
      tries: 1,
      ...x,
    });
    const d = normalize({
      ...defaults(),
      lines: {
        hist: {},
        seen: [],
        days: {
          story: [
            log(1),
            log(NaN),
            'x',
            null,
            log(9, { tries: 'çok', killers: [3, 'kuyruk', 'kuyruk'], pick: { murat: 'zıpla', boss: 'cut' } }),
            ...[2, 3, 4, 5, 6, 7, 8].map((n) => log(n)),
            log(8, { persona: 'ibo' }),
          ],
          survivor: 'bozuk',
          kayip: [log(1)],
        },
        at: { story: { a: 1003, b: NaN, c: 990, d: 'x' }, survivor: [] },
      },
    } as never);
    const S = d.lines.days!.story!;
    expect(S.map((x) => x.day)).toEqual([9, 8, 7, 6, 5, 4, 3]);
    expect(S[0]).toMatchObject({ tries: 1, killers: ['kuyruk'], pick: { boss: 'cut' }, week: 2, dow: 4 });
    expect(S[0].pick.murat).toBeUndefined();
    expect(d.lines.days!.survivor).toBeUndefined();
    expect('kayip' in d.lines.days!).toBe(false);
    expect(d.lines.at).toEqual({ story: { a: 1003 } });
    expect(finiteDeep(d)).toEqual([]);
  });
});

describe('11 → 12: Teklif Paketi iadesi + başarım dosyası (Survivor 2. aşama)', () => {
  it('kabul: gold sonrası = gold öncesi + eski fiyatla harcama, up boş, iade bandı bir kez', () => {
    const raw = json('v11-upg-owned.json'),
      r = loadSave(text('v11-upg-owned.json'), null),
      spent = oldUpgSpend(raw.up as Record<string, number>);
    expect(r).toMatchObject({ from: 11, locked: false, bad: null });
    expect(spent).toBeGreaterThan(0);
    expect(r.data.gold).toBe((raw.gold as number) + spent);
    expect(r.data.up).toEqual({});
    expect(r.data.offer).toEqual({ paid: 0, off: [], refund: spent });
    expect(r.data.twin).toEqual({ kidem: 'kidem' });
    // G gizli tarif ipucu (`evoHint`, profile dilimi, şemasız ek alan) göçten olduğu gibi geçer
    expect(raw.evoHint).toEqual(['semaver', 'pivot']);
    expect(r.data.evoHint).toEqual(['semaver', 'pivot']);
    // bilinmeyen id (hiz) iadeye girmez; tavanı aşan rütbe tavanda sayılır
    expect(oldUpgSpend({ hiz: 5 })).toBe(0);
    expect(oldUpgSpend({ rapor: 9 })).toBe(OLD_UPG.rapor[0]);
    expect(oldUpgSpend({ sigorta: 2, prim: 'x', kidem: NaN } as never)).toBe(60 + 96);
  });
  it('v12 fixture olduğu gibi açılır; aynı girdinin göçüyle birebir; iki kez koşmak zararsız', () => {
    const r = loadSave(text('v12-upg-refund.json'), null),
      from11 = loadSave(text('v11-upg-owned.json'), null);
    expect(r).toMatchObject({ from: 12, locked: false, bad: null });
    expect(r.data).toEqual({ ...defaults(), ...json('v12-upg-refund.json'), schema: CURRENT }); // 12 → 13: iv yok, form yok
    expect(from11.data).toEqual(r.data);
    expect(MIGRATIONS[10](structuredClone(r.data) as never)).toEqual(r.data);
    expect(loadSave(JSON.stringify(r.data), null).data).toEqual(r.data);
  });
  it('kazanılmış persona kapanmaz: göçte açık olanlar ach.keep; Murat kendi hediyesiyle', () => {
    expect(json('v12-upg-refund.json').ach).toMatchObject({
      keep: ['mahmut', 'ibo', 'hale', 'erhan', 'timur'],
    });
    expect(legacyOpen({ runs: 0 })).toEqual([]);
    expect(legacyOpen({ gifts: ['murat10'], runs: 'x', wins: NaN })).toEqual([]);
    const d = loadSave(text('v1-murat-plus10.json'), null).data;
    expect(d.ach?.keep).not.toContain('murat');
  });
  it('boş up: ₺ dokunulmaz, iade bandı yok', () => {
    const d = MIGRATIONS[10]({ schema: 11, gold: 50, up: {} });
    expect(d.gold).toBe(50);
    expect(d.offer).toBeUndefined();
    expect(d.ach).toBeTruthy();
  });
});

describe('12 → 13: Aday Beyan Formu (Survivor 3. aşama)', () => {
  it('formdan önce 18:00 görmüş aday: tek mekânda K1 açık; bitirmemiş ya da formlu kayda dokunulmaz', () => {
    const m = MIGRATIONS[11];
    expect(m({ schema: 12, iv: { runs: 3, done: 2, sizi: 0, best: 0 } }).form).toEqual({
      pick: {},
      open: { acik: 1 },
      first: {},
    });
    expect(m({ schema: 12, iv: { runs: 3, done: 0 } }).form).toBeUndefined();
    expect(m({ schema: 12 }).form).toBeUndefined();
    expect(m({ schema: 12, iv: { done: 'x' } }).form).toBeUndefined();
    const own = { pick: { acik: 2 }, open: { acik: 3 }, first: {} };
    expect(m({ schema: 12, iv: { done: 5 }, form: own }).form).toBe(own);
  });
  it('v13 fixture olduğu gibi açılır; iki kez koşmak zararsız; seçim ve ilk prim korunur', () => {
    const r = loadSave(text('v13-form-open.json'), null);
    expect(r).toMatchObject({ from: 13, locked: false, bad: null });
    expect(r.data).toEqual({ ...defaults(), ...json('v13-form-open.json') });
    expect(MIGRATIONS[11](structuredClone(r.data) as never)).toEqual(r.data);
    expect(r.data.form).toEqual({ pick: { acik: 2 }, open: { acik: 3 }, first: { pinar: [1, 2] } });
    // v12 fixture (Mülakat görmemiş) göçte form almaz
    expect(loadSave(text('v12-upg-refund.json'), null).data.form).toBeUndefined();
  });
});
