// Eşli karşılaştırma (ADR 0017 adım 2; F3 kabul ölçütü): adaptörden okunan satırlarla yeni seçici, bugünkü seçicilerle
// aynı bağlamda aynı adayları verir; havuzu düz taze seçim olan seçicilerde aynı tohumla aynı satırı verir (adım adım,
// geçmiş yazılarak). Oyun henüz yeni seçiciyi kullanmıyor: oyuncunun gördüğü davranış değişmez.
//
// Tam eşlik (aynı tohum → aynı satır): otLine, boss-lead konuşma sırası, Murat hitabı, bossReact, hayroSay/bossDeath,
// düşman lafının ilk seçimi. Aday eşliği (aynı bağlam → aynı küme; seçim kuralı adım 4'te bantlara geçer): speech-ctx
// pickCtx (QUIP/REPLY), Murat muhabbet havuzu, introLine havuzu, bossQuote, kapanış (callback).
import { describe, expect, it } from 'vitest';
import { BOSS_LEAD, BOSSQ, DIALOG, OVERTIME, QUIP, REPLY, SAY, type PersonaId } from '../../data';
import { freshPick, lineId, type Hist } from '../gen';
import { peek, say } from './book';
import { LineMemory, STREAM } from './memory';
import { introPool } from '../intro-line';
import { muratPool, muratTags, pickMurat, type MuratCtx } from '../muhabbet';
import { Rng } from '../rng';
import { DAY_TAGS, pools } from '../speech-ctx';
import { adaptLines } from './adapt';
import { eligible, indexLines, pickLine, topBand } from './pick';
import type { Line, PickCtx } from './types';

const { lines } = adaptLines();
const ix = indexLines(lines);
const texts = (L: readonly Line[]) => L.map((l) => l.text);
const sorted = (L: readonly string[]) => [...L].sort();
const uniq = (L: readonly string[]) => sorted([...new Set(L)]);
/** yeni seçicinin geçmişi: kalıcı id, en yeni başta, cap */
const push = (recent: string[], id: string, cap: number) => {
  const i = recent.indexOf(id);
  if (recent[0] === id) return;
  if (i >= 0) recent.splice(i, 1);
  recent.unshift(id);
  recent.length = Math.min(recent.length, cap);
};
const PERSONAS = Object.keys(QUIP) as PersonaId[];

describe('tam eşlik: aynı tohum → aynı satır', () => {
  it('Fazla Mesai metni (overtime-fx line → book.say; eski otLine = freshPick, havuz - 1 hafıza)', () => {
    let n = 0;
    for (const key of Object.keys(OVERTIME.lines)) {
      const L = OVERTIME.lines[key].filter((s) => typeof s === 'string' && s.trim()),
        cap = Math.min(L.length - 1, 6) || 1;
      if (!L.length) continue;
      for (const seed of [1, 99]) {
        const a = new Rng(seed),
          b = new Rng(seed),
          recent: string[] = [],
          mem = new LineMemory();
        for (let i = 0; i < 30; i++) {
          const old = freshPick(L, lineId, () => 1, recent, a.next()),
            neu = say({ ch: 'ui', who: 'ot', on: key }, STREAM.ot(key), {}, b.next(), undefined, mem);
          expect(neu?.text, `${key} #${i}`).toBe(old);
          push(recent, lineId(old), cap);
          n++;
        }
      }
    }
    expect(n).toBeGreaterThan(1000);
  });

  it('boss-lead konuşma sırası (join / flee, ilk kaçış, 20 seçim; eski linePool + freshPick)', () => {
    const cap = BOSS_LEAD.talk.hist,
      Ls = BOSS_LEAD.lines;
    for (const boss of Object.keys(BOSSQ).concat('hayro'))
      for (const kind of ['join', 'flee'] as const)
        for (const first of [true, false]) {
          const own = Ls[`bossLead.flee.${boss}`] ?? [],
            pool =
              kind === 'join'
                ? (Ls[`bossLead.join.${boss}`] ?? [])
                : first && own.length
                  ? own
                  : (Ls['bossLead.flee'] ?? []),
            a = new Rng(boss.length * 31 + (first ? 1 : 0)),
            b = new Rng(boss.length * 31 + (first ? 1 : 0)),
            recent: string[] = [],
            mem = new LineMemory(),
            key = STREAM.lead(boss, kind),
            x: PickCtx = {
              ch: 'bossLead',
              who: `retinue:${boss}`,
              on: kind,
              flags: new Set(first ? ['firstFlee'] : []),
            };
          for (let i = 0; i < 20; i++) {
            const old = pool.length ? freshPick(pool, lineId, () => 1, recent, a.next()) : null,
              neu = peek(x, key, { cap }, b.next(), mem);
            expect(neu?.text ?? null, `${boss}/${kind}/${first} #${i}`).toBe(old);
            if (old) push(recent, lineId(old), cap);
            if (neu) mem.note(key, neu, { cap });
          }
        }
  });

  it('Murat hitabı (persona × bağlam, 12 ziyaret, geçmiş yazılarak)', () => {
    for (const persona of PERSONAS)
      for (const seed of [3, 17]) {
        const c: MuratCtx = { persona, rule: DAY_TAGS[seed % 5], week: 1 + (seed % 3) },
          tags = muratTags(c),
          histA: Hist = {},
          recent: string[] = [],
          b = new Rng(seed);
        let rs = seed;
        for (let i = 0; i < 12; i++) {
          const a = new Rng(rs),
            old = pickMurat(persona, tags, histA, () => a.next()).hand,
            r0 = new Rng(rs).next(),
            neu = pickLine(ix, { ch: 'npc', who: 'murat', on: 'hand', persona, tags }, { recent }, r0);
          expect(neu?.text ?? null, `${persona} #${i}`).toBe(old);
          if (neu) push(recent, neu.id, 6);
          rs = 1 + Math.floor(b.next() * 1e6);
        }
      }
  });

  it('bossReact (rng.pick) ve düşman lafının ilk seçimi: aynı indeks', () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const [type, B] of Object.entries(DIALOG.boss))
        for (const k of ['low', 'lvl'] as const) {
          const L = B[k];
          if (!L?.length) continue;
          const old = new Rng(seed).pick(L),
            neu = pickLine(ix, { ch: 'bark', who: `boss:${type}`, on: k }, {}, new Rng(seed).next());
          expect(neu?.text).toBe(old);
        }
      for (const [key, L] of Object.entries(SAY)) {
        if (!L.length) continue;
        const neu = pickLine(ix, { ch: 'bark', who: `enemy:${key}`, on: 'say' }, {}, new Rng(seed).next());
        expect(neu?.text, key).toBe(new Rng(seed).pick(L));
      }
    }
  });

  it('hayroSay (atk) ve bossDeath: tek satır', () => {
    for (const [type, B] of Object.entries(BOSSQ) as [string, Record<string, unknown>][]) {
      for (const [k, t] of Object.entries((B.atk as Record<string, string>) ?? {}))
        expect(pickLine(ix, { ch: 'bark', who: `boss:${type}`, on: `atk:${k}` }, {}, 0.7)?.text).toBe(t);
      const d = pickLine(ix, { ch: 'bark', who: `boss:${type}`, on: 'death' }, {}, 0.2)?.text ?? null;
      expect(d).toBe((B.death as string | undefined) ?? null);
    }
  });
});

/** speech-ctx etiket söz varlığı (veride geçen her etiket + gün/saat/durum) */
const TAGS = [
  ...new Set(
    [QUIP, REPLY].flatMap((T) =>
      Object.values(T).flatMap((P) =>
        Object.keys(P)
          .filter((k) => k.includes('@'))
          .map((k) => k.slice(k.indexOf('@') + 1).replace(/^!/, '')),
      ),
    ),
  ),
  'sal',
  'aksam',
];
const randomTags = (rng: Rng, L: readonly string[], p: number) => new Set(L.filter(() => rng.next() < p));

describe('aday eşliği: aynı bağlam → aynı küme', () => {
  it('QUIP / REPLY (speech-ctx pools): etiketli ∪ genel; etiketli = pri 1 bandı', () => {
    const rng = new Rng(2026);
    let n = 0;
    for (let i = 0; i < 400; i++) {
      const persona = PERSONAS[rng.int(PERSONAS.length)],
        tags = randomTags(rng, TAGS, 0.15);
      for (const [T, on] of [
        [QUIP, (k: string) => k],
        [REPLY, (k: string) => `reply:${k}`],
      ] as const) {
        const P = T[persona],
          kinds = [...new Set(Object.keys(P ?? {}).map((k) => k.split('@')[0]))];
        for (const kind of kinds) {
          const { tagged, plain } = pools(P, kind, tags),
            E = eligible(ix, { ch: 'bark', who: persona, on: on(kind), tags });
          expect(sorted(texts(E)), `${persona}/${kind}`).toEqual(sorted([...tagged, ...plain]));
          expect(sorted(texts(E.filter((l) => l.pri === 1)))).toEqual(sorted(tagged));
          n++;
        }
      }
    }
    expect(n).toBeGreaterThan(5000);
  });

  it('Murat muhabbet havuzu (whisper / talk / serkan): bağlamlı = pri 1 bandı', () => {
    const rng = new Rng(77),
      ns = (L: readonly string[]) => (rng.next() < 0.5 ? L[rng.int(L.length)] : undefined),
      curses = ['kamera', 'toplanti', 'tekmonitor', 'bildirim', 'caysiz'],
      bosses = ['gm', 'can', 'm55', 'bedo', 'kuyruk'];
    for (let i = 0; i < 400; i++) {
      const persona = PERSONAS[rng.int(PERSONAS.length)],
        c: MuratCtx = {
          persona,
          rule: ns(DAY_TAGS),
          week: rng.int(4) || undefined,
          curse: ns(curses),
          agenda: ns(['sakin', 'denetim', 'sunum', 'reorg']),
          mod: ns(['mudur', 'kahve', 'zam']),
          morn: ns(['sakin', 'yagmur', 'erken']),
          mood: ns(['yayinda', 'guneste', 'neyse', 'kolpa']),
          bosses: rng.next() < 0.4 ? [bosses[rng.int(5)]] : [],
          t: rng.int(900),
          visit: rng.int(3) || undefined,
        },
        tags = muratTags(c),
        legacy = muratPool(persona, tags),
        kinds = persona === 'serkan' ? ['serkan', 'whisper', 'talk'] : ['whisper', 'talk'],
        E = kinds.flatMap((on) => eligible(ix, { ch: 'npc', who: 'murat', on, persona, tags }));
      expect(uniq(texts(E)), persona).toEqual(uniq(legacy.map((x) => x.say)));
      expect(uniq(texts(E.filter((l) => l.pri === 1)))).toEqual(
        uniq(legacy.filter((x) => x.spec > 0).map((x) => x.say)),
      );
      // karşılıklı muhabbette kahramanın cevabı `then`
      for (const x of legacy.filter((y) => y.reply)) {
        const l = E.find((y) => y.text === x.say)!;
        expect(l.then?.map((id) => ix.id.get(id)?.text)).toContain(x.reply);
      }
    }
  });

  it('introLine havuzu: motto + günün start satırları', () => {
    for (const p of PERSONAS)
      for (let day = 0; day < 10; day++) {
        const motto = eligible(ix, { ch: 'cut', who: p, on: 'motto' }),
          start = eligible(ix, { ch: 'bark', who: p, on: 'start', tags: new Set([DAY_TAGS[day % 5]]) });
        expect(uniq([...texts(motto), ...texts(start)]), `${p}/${day}`).toEqual(uniq(introPool(p, day)));
      }
  });

  it('bossQuote: ilk karşılaşma > Cuma > günün satırı (bantlar)', () => {
    for (const [type, B] of Object.entries(BOSSQ))
      for (const first of [false, true])
        for (const fri of [false, true]) {
          const tags = new Set([...(first ? ['ilk'] : []), ...(fri ? ['cum'] : [])]),
            band = texts(topBand(eligible(ix, { ch: 'bossIntro', who: `boss:${type}`, on: 'intro', tags }))),
            want = first && B.first ? [B.first] : fri && B.fri ? [B.fri] : B.lines;
          expect(sorted(band), `${type} ${first} ${fri}`).toEqual(sorted(want));
        }
  });

  it('kapanış (callback): persona × düşman tipi', () => {
    for (const [p, P] of Object.entries(DIALOG.callback))
      for (const [type, L] of Object.entries(P))
        expect(texts(eligible(ix, { ch: 'bark', who: p, on: `callback:${type}` }))).toEqual(L);
  });
});

describe('determinizm: bütün içerik', () => {
  const run = () => {
    const rng = new Rng(123),
      out: string[] = [];
    for (const k of ix.by.keys()) {
      const [ch, who, on] = k.split('|') as [PickCtx['ch'], string, string];
      out.push(
        pickLine(ix, { ch, who, on, tags: new Set(['pzt']), persona: 'pinar' }, {}, rng.next())?.id ?? '-',
      );
    }
    return out;
  };
  it('aynı tohum → her (kanal, konuşmacı, tetik) için aynı satır', () => {
    expect(run()).toEqual(run());
  });
});
