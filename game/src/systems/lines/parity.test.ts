// Eşli karşılaştırma (ADR 0017; F3 kabul ölçütü, D2 geçişi): oyun artık bütün seçicileri satır motorundan alır
// (`book.ts`). Eski seçiciler silindi; burada her biri küçük bir kahin (eski kuralın ham JSON'dan bağımsız okuması)
// olarak durur ve motorun aynı bağlamda aynı adayları, düz taze seçimlerde aynı tohumla aynı satırı verdiğini gösterir.
//
// Tam eşlik (aynı tohum → aynı satır): otLine, boss-lead konuşma sırası, Murat hitabı, bossReact, hayroSay/bossDeath,
// düşman lafının ilk seçimi, günün giriş cümlesi. Dağılım eşliği: Murat muhabbet türü (±%10). Aday eşliği (aynı
// bağlam → aynı küme): QUIP/REPLY (eski speech-ctx pools), Murat muhabbet havuzu, bossQuote bantları, kapanış.
import { describe, expect, it } from 'vitest';
import { BOSS_LEAD, BOSSQ, DIALOG, OVERTIME, PERSONA, QUIP, REPLY, SAY, type PersonaId } from '../../data';
import { freshPick, layerRng, lineId } from '../gen';
import { POLICY, peek, say } from './book';
import { LineMemory, STREAM } from './memory';
import { introCtx, introPick } from '../intro-line';
import { muratTags, pickMurat, sources, type MuratCtx } from '../muhabbet';
import { Rng } from '../rng';
import { DAY_TAGS } from '../speech-ctx';
import { adaptLines } from './adapt';
import { bands, eligible, indexLines, pickLine } from './pick';
import type { Line, PickCtx } from './types';

const { lines } = adaptLines();
const ix = indexLines(lines.filter((l) => l.variant === undefined)); // kapısız defter (book.ts FULL)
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

/** Kahin (D2): eski speech-ctx `pools` (quip/reply `durum@etiket`): etiketli (bağlamda) ve genel + eşleşen olumsuz. */
function startPools(
  p: string,
  tags: ReadonlySet<string>,
  kind = 'start',
  T: Record<string, Record<string, string[]>> = QUIP,
) {
  const P = T[p],
    tagged: string[] = [],
    plain: string[] = [...(P?.[kind] ?? [])];
  for (const [k, L] of Object.entries(P ?? {})) {
    if (!k.startsWith(kind + '@')) continue;
    const tag = k.slice(kind.length + 1),
      ok = tag.startsWith('!') ? !tags.has(tag.slice(1)) : tags.has(tag);
    if (ok) (tag.startsWith('!') ? plain : tagged).push(...L);
  }
  return { tagged, plain };
}

/**
 * Kahin (D2): eski muhabbet.ts `entries` okuması, ham JSON'dan bağımsız (seçici motora geçti; adaptörün aynı satırları
 * aynı bağlamda verdiğini bununla doğrularız). spec: eşleşen olumlu etiket sayısı (0 = genel).
 */
function rawMurat(kind: string, persona: string, tags: ReadonlySet<string>) {
  const out: { say: string; reply?: string; spec: number }[] = [];
  const spec = (expr: string) => {
    let n = 0;
    for (const t of expr.split('+'))
      if (t.startsWith('!')) {
        if (tags.has(t.slice(1))) return -1;
      } else if (tags.has(t)) n++;
      else return -1;
    return n;
  };
  const add = (v: unknown, sp: number) => {
    if (!Array.isArray(v)) return;
    for (const x of v)
      if (typeof x === 'string' && x.trim()) out.push({ say: x, spec: sp });
      else if (Array.isArray(x) && typeof x[0] === 'string' && x[0].trim())
        out.push({ say: x[0], reply: typeof x[1] === 'string' && x[1].trim() ? x[1] : undefined, spec: sp });
  };
  for (const S of sources())
    for (const [k, v] of Object.entries(S))
      if (k === kind) {
        if (Array.isArray(v)) add(v, 0);
        else if (v && typeof v === 'object') {
          const P = v as Record<string, unknown>;
          add(P[persona] ?? (kind === 'hand' ? P.pinar : undefined), 0);
        }
      } else if (k.startsWith(kind + '@')) {
        const sp = spec(k.slice(kind.length + 1));
        if (sp >= 0) add(v, sp);
      }
  return out;
}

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

  it('Murat hitabı (persona × bağlam, 12 ziyaret, geçmiş yazılarak; eski freshPick 1 + 2·özgüllük)', () => {
    for (const persona of PERSONAS)
      for (const seed of [3, 17]) {
        const c: MuratCtx = { persona, rule: DAY_TAGS[seed % 5], week: 1 + (seed % 3) },
          tags = muratTags(c),
          H = rawMurat('hand', persona, tags),
          recent: string[] = [],
          mem = new LineMemory(),
          a = new Rng(seed),
          b = new Rng(seed);
        for (let i = 0; i < 12; i++) {
          const old = H.length
              ? freshPick(
                  H,
                  (e) => lineId(e.say),
                  (e) => 1 + 2 * e.spec,
                  recent,
                  a.next(),
                ).say
              : null,
            neu = say(
              { ch: 'npc', who: 'murat', on: 'hand', persona, tags },
              STREAM.hand(persona),
              { cap: 6 },
              b.next(),
              undefined,
              mem,
            );
          expect(neu?.text ?? null, `${persona} #${i}`).toBe(old);
          if (old) push(recent, lineId(old), 6);
        }
      }
  });

  it('Murat muhabbet türü dağılımı (eski pickMurat kahini, 4 persona × 300 gün × 2 ziyaret): tür sayıları ±%10', () => {
    const KINDS = ['whisper', 'talk', 'serkan'] as const;
    /** eski seçim: son 12 yasak (havuz - 1), bağlamlı varsa %80 ondan (özgüllük × tür ağırlığı), yoksa tür ruleti */
    const oldKind = (persona: string, tags: ReadonlySet<string>, recent: string[], r: () => number) => {
      const W = POLICY.kinds[persona === 'serkan' ? 'serkan' : 'base'],
        ks = persona === 'serkan' ? (['serkan', 'whisper', 'talk'] as const) : (['whisper', 'talk'] as const),
        seen = new Set<string>(),
        pool: { kind: string; id: string; spec: number }[] = [];
      for (const kind of ks)
        for (const e of rawMurat(kind, persona, tags)) {
          const id = lineId(e.say);
          if (seen.has(id)) continue;
          seen.add(id);
          pool.push({ kind, id, spec: e.spec });
        }
      const ban = new Set(recent.slice(0, Math.min(12, Math.max(0, pool.length - 1)))),
        avail = pool.filter((x) => !ban.has(x.id)),
        tagged = avail.filter((x) => x.spec > 0);
      let item: (typeof pool)[number] | null = null;
      if (tagged.length && r() < POLICY.soft.npc)
        item = freshPick(
          tagged,
          (x) => x.id,
          (x) => x.spec * Math.max(0.05, W[x.kind]),
          recent,
          r(),
        );
      else {
        const kinds = KINDS.filter((k) => W[k] > 0 && avail.some((x) => x.kind === k));
        let v = r() * kinds.reduce((a, k) => a + W[k], W.none);
        const kind = kinds.find((k) => (v -= W[k]) < 0);
        if (kind)
          item = freshPick(
            avail.filter((y) => y.kind === kind),
            (y) => y.id,
            () => 1,
            recent,
            r(),
          );
      }
      if (item) push(recent, item.id, 24);
      return item?.kind ?? 'none';
    };
    for (const persona of ['pinar', 'mahmut', 'ibo', 'serkan']) {
      const A: Record<string, number> = { whisper: 0, talk: 0, serkan: 0, none: 0 },
        B = { ...A },
        recent: string[] = [],
        mem = new LineMemory();
      for (let d = 0; d < 300; d++)
        for (const visit of [1, 2]) {
          const c: MuratCtx = {
              persona,
              rule: DAY_TAGS[d % 5],
              week: 1 + (d % 3),
              t: visit === 1 ? 150 : 300,
              visit,
              bosses: ['gm'],
              curse: d % 4 ? null : 'caysiz',
            },
            tags = muratTags(c),
            a = layerRng(`murat${visit}`, persona, d, d),
            b = layerRng(`murat${visit}`, persona, d, d);
          a.next(); // eski seçim önce hitabı çekiyordu
          A[oldKind(persona, tags, recent, () => a.next())]++;
          mem.beginRun();
          B[pickMurat(persona, tags, () => b.next(), mem).item?.on ?? 'none']++;
        }
      for (const k of Object.keys(A))
        expect(Math.abs(B[k] - A[k]), `${persona}/${k}: ${A[k]} → ${B[k]}`).toBeLessThanOrEqual(
          Math.max(6, A[k] * 0.1),
        );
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
  it('QUIP / REPLY (eski speech-ctx pools kahini): etiketli ∪ genel; etiketli = pri 1 bandı', () => {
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
          const { tagged, plain } = startPools(
              persona,
              tags,
              kind,
              T as Record<string, Record<string, string[]>>,
            ),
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
        kinds = persona === 'serkan' ? ['serkan', 'whisper', 'talk'] : ['whisper', 'talk'],
        legacy = kinds.flatMap((k) => rawMurat(k, persona, tags)),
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

  it('introLine: motto + günün start satırları, eski düz freshPick (kahin, 30 mesai; aday sırası motorun)', () => {
    for (const p of PERSONAS) {
      const recent: string[] = [],
        mem = new LineMemory();
      for (let runs = 1; runs <= 30; runs++) {
        const day = runs * 3,
          tags = new Set([DAY_TAGS[day % 5]]),
          { tagged, plain } = startPools(p, tags),
          L = [...new Set([PERSONA[p].q.replace(/^"|"$/g, ''), ...plain, ...tagged])],
          old = freshPick(
            L,
            (t) => t,
            () => 1,
            recent,
            layerRng('intro', p, day, runs).next(),
          ),
          neu = introPick(p, day, runs, mem)!;
        expect(uniq(texts(eligible(ix, introCtx(p, day)))), `${p}/${day}`).toEqual(uniq(L));
        expect(neu.text, `${p} mesai ${runs}`).toBe(old);
        push(recent, old, 6);
        mem.note(STREAM.intro(p), neu, { cap: 6 });
      }
    }
  });

  it('bossQuote: ilk karşılaşma > Cuma > günün satırı (bantlar)', () => {
    for (const [type, B] of Object.entries(BOSSQ))
      for (const first of [false, true])
        for (const fri of [false, true]) {
          const tags = new Set([...(first ? ['ilk'] : []), ...(fri ? ['cum'] : [])]),
            band = texts(bands(eligible(ix, { ch: 'bossIntro', who: `boss:${type}`, on: 'intro', tags }))[0]),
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
