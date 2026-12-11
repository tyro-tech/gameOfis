import { describe, expect, it } from 'vitest';
import raw from '../data/muhabbet.json';
import { DIALOG } from '../data';
import { layerRng } from './gen';
import { ALL_LINES, BOOK } from './lines/book';
import { LineMemory, STREAM, emptyLineSave, type LineSave } from './lines/memory';
import { eligible, indexLines } from './lines/pick';
import {
  MUH,
  TEA_DRY,
  muratTags,
  pickMurat,
  pickMuratDry,
  sources,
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
function day(mem: LineMemory, persona: string, d: number, o: Partial<MuratCtx> = {}) {
  const out: string[] = [];
  mem.beginRun();
  for (const visit of [1, 2]) {
    const rng = layerRng(`murat${visit}`, persona, d, d);
    const pk = pickMurat(persona, muratTags(ctx({ persona, visit, ...o })), () => rng.next(), mem);
    if (pk.item) out.push(pk.item.text);
  }
  return out;
}
/** Bağlamda bir türün aday satırları (motor). */
const pool = (persona: string, on: string, c = ctx({ persona })) =>
  eligible(BOOK, { ch: 'npc', who: 'murat', on, persona, tags: muratTags(c) });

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
  it('etiket ifadesi biçimi', () => {
    expect(validTagExpr('curse:x+day:cum')).toBe(true);
    expect(validTagExpr('gun:cum')).toBe(false);
    expect(validTagExpr('day:')).toBe(false);
    expect(validTagExpr('persona:pinar+tea:yok')).toBe(true);
  });
  it('çaysız ziyaret: tea:yok etiketi yalnız tea verilince', () => {
    expect(muratTags(ctx({ tea: 'yok' })).has(TEA_DRY)).toBe(true);
    expect(muratTags(ctx()).has(TEA_DRY)).toBe(false);
  });
});

/** T3b: "Lafı kes"ten sonra çaysız uğrayan Murat yalnız `tea:yok` bandını okur (F6U "sessiz" kararı değişti). */
describe('Murat muhabbeti: çaysız ziyaret (tea:yok)', () => {
  const dryOf = (l: { when?: { tags?: string[] } } | null) => !!l?.when?.tags?.includes(TEA_DRY);
  const PERSONAS = ['pinar', 'mahmut', 'ibo', 'serkan', 'hale', 'nuri'];

  it.runIf(MUH.approved)('yalnız tea:yok satırı, hitapsız; diğer bağlamlı bantlara (mod, gün) düşmez', () => {
    for (const persona of PERSONAS)
      for (const mod of ['murat', 'muratkus'])
        for (let i = 0; i < 60; i++) {
          const rng = layerRng('dry', persona, i, 0);
          const pk = pickMuratDry(
            persona,
            muratTags(ctx({ persona, mod, tea: 'yok' })),
            () => rng.next(),
            new LineMemory(),
          );
          expect(pk.hand, persona).toBeNull();
          expect(pk.item, `${persona} ${i}`).not.toBeNull();
          expect(dryOf(pk.item), pk.item?.text).toBe(true);
          if (pk.item?.on === 'talk') expect(pk.reply, pk.item.text).not.toBeNull();
        }
  });

  it.runIf(MUH.approved)('etiket verilmese de tea:yok eklenir; ardışık ziyaretler taze', () => {
    const mem = new LineMemory(),
      said: string[] = [];
    for (let d = 0; d < 6; d++) {
      mem.beginRun();
      const rng = layerRng('murat1', 'pinar', d, d);
      const pk = pickMuratDry('pinar', muratTags(ctx()), () => rng.next(), mem);
      if (pk.item) said.push(pk.item.text);
    }
    expect(said.length).toBe(6);
    expect(new Set(said).size, said.join(' | ')).toBe(6);
  });

  it('bant boşsa sessiz: genel havuza ya da başka bağlamlı banda düşmez', () => {
    const ix = indexLines(ALL_LINES.filter((l) => !dryOf(l)));
    for (const persona of PERSONAS)
      for (let i = 0; i < 30; i++) {
        const rng = layerRng('dry0', persona, i, 0);
        const pk = pickMuratDry(
          persona,
          muratTags(ctx({ persona, tea: 'yok' })),
          () => rng.next(),
          new LineMemory(),
          ix,
        );
        expect(pk).toEqual({ hand: null, item: null, reply: null });
      }
  });

  it('normal (çaylı) ziyaret tea:yok satırı hiç seçmez', () => {
    for (const persona of PERSONAS)
      for (let i = 0; i < 150; i++) {
        const rng = layerRng('wet', persona, i, 0);
        const pk = pickMurat(persona, muratTags(ctx({ persona })), () => rng.next(), new LineMemory());
        expect(dryOf(pk.item), pk.item?.text).toBe(false);
        expect(dryOf(pk.hand)).toBe(false);
      }
  });
});

describe('Murat muhabbeti: seçim (satır motoru, D2)', () => {
  it('bağlamlı satır (pri 1) ~%80 öncelikli; bağlamı dışında hiç çıkmaz', () => {
    let tagged = 0,
      n = 0;
    for (let i = 0; i < 300; i++) {
      const rng = layerRng('t', 'pinar', i, 0),
        tags = muratTags(ctx());
      const pk = pickMurat('pinar', tags, () => rng.next(), new LineMemory());
      if (!pk.item) continue;
      n++;
      if (pk.item.pri) tagged++;
      for (const t of pk.item.when?.tags ?? [])
        expect(t.startsWith('!') ? !tags.has(t.slice(1)) : tags.has(t)).toBe(true);
    }
    expect(tagged / n).toBeGreaterThan(0.6);
    // Salı: Cuma'ya özel satır yok
    for (let i = 0; i < 100; i++) {
      const rng = layerRng('t', 'pinar', i, 1);
      const pk = pickMurat('pinar', muratTags(ctx({ rule: 'sal' })), () => rng.next(), new LineMemory());
      expect(pk.item?.when?.tags ?? []).not.toContain('day:cum');
    }
  });

  it('aynı bağlamda 5 ardışık gün: muhabbet tekrarı yok (her persona)', () => {
    for (const persona of ['pinar', 'mahmut', 'ibo', 'serkan', 'hale', 'nuri']) {
      const mem = new LineMemory(),
        said: string[] = [];
      for (let d = 0; d < 5; d++) said.push(...day(mem, persona, 10 + d));
      expect(said.length, persona).toBeGreaterThan(6);
      expect(new Set(said).size, `${persona}: ${said.join(' | ')}`).toBe(said.length);
    }
  });

  it('ardışık iki mesai aynı muhabbeti açmaz (tohum aynı olsa bile)', () => {
    const mem = new LineMemory();
    const a = day(mem, 'pinar', 3),
      b = day(mem, 'pinar', 3); // aynı gün tekrar: tohum aynı, geçmiş farklı
    for (const x of b) expect(a).not.toContain(x);
  });

  it('geçmiş kalıcı: kayıttaki lines.hist güncellenir ve JSON gidiş-dönüşünde korunur', () => {
    let sv: LineSave = emptyLineSave();
    const first = day(new LineMemory(() => sv), 'mahmut', 0);
    expect(sv.hist[STREAM.murat].length).toBe(first.length);
    expect(sv.hist[STREAM.hand('mahmut')].length).toBeGreaterThan(0);
    sv = JSON.parse(JSON.stringify(sv)) as LineSave;
    const second = day(new LineMemory(() => sv), 'mahmut', 1);
    for (const x of second) expect(first).not.toContain(x);
  });

  it('fısıltı (dedikodu) en sık konuşma türü, sessiz ziyaret az', () => {
    const n: Record<string, number> = { whisper: 0, talk: 0, serkan: 0, none: 0 };
    for (let i = 0; i < 400; i++) {
      const rng = layerRng('k', 'pinar', i, 0);
      const pk = pickMurat('pinar', muratTags(ctx({ rule: 'sal' })), () => rng.next(), new LineMemory());
      n[pk.item?.on ?? 'none']++;
    }
    expect(n.whisper).toBeGreaterThan(n.talk);
    expect(n.whisper / 400).toBeGreaterThan(0.45);
    expect(n.none / 400).toBeLessThan(0.2);
  });

  it("karşılıklı muhabbette kahramanın cevabı gelir; Serkan'a laf sokulunca Serkan cevap verir; hitap hep var", () => {
    let jab = 0,
      talk = 0;
    for (let i = 0; i < 300; i++) {
      for (const persona of ['serkan', 'pinar']) {
        const rng = layerRng('s', persona, i, 0);
        const pk = pickMurat(persona, muratTags(ctx({ persona })), () => rng.next(), new LineMemory());
        expect(pk.hand).toBeTruthy();
        if (pk.item?.on === 'serkan') {
          jab++;
          expect(DIALOG.murat.serkanReply).toContain(pk.reply?.text);
        }
        if (pk.item?.on === 'talk' && pk.item.then) {
          talk++;
          expect(pk.reply?.id).toBe(pk.item.then[0]);
        }
      }
    }
    expect(jab).toBeGreaterThan(10);
    expect(talk).toBeGreaterThan(10);
  });

  it('havuz: dialog.json genel fısıltılar ve persona muhabbeti motorda (genel bant)', () => {
    expect(pool('pinar', 'whisper').filter((l) => !l.pri && l.group === 'dialog.murat.whisper').length).toBe(
      DIALOG.murat.whisper.length,
    );
    expect(pool('pinar', 'talk').filter((l) => l.group === 'dialog.murat.talk.pinar').length).toBe(
      DIALOG.murat.talk!.pinar.length,
    );
  });

  it('"abim"li genel fısıltı Pınar, Hale ve Timur\'a gitmez; diğerlerine gider', () => {
    for (const persona of ['pinar', 'hale', 'timur'])
      for (const l of pool(persona, 'whisper')) expect(l.text, persona).not.toMatch(/\babim\b/);
    expect(pool('mahmut', 'whisper').some((l) => /\babim\b/.test(l.text))).toBe(true);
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
