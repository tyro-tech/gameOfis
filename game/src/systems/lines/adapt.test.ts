// Okuma adaptörü: bugünkü diyalog JSON'larındaki her satır tek şemada tam bir kez (ADR 0017 test kapsamı "İçerik").
// Sayım adaptörden bağımsız bir yürüyüşle yapılır: adaptör bir satırı atlarsa ya da iki kez okursa kırmızı.
import { describe, expect, it } from 'vitest';
import { BOSS_LEAD, BOSSQ, DIALOG, ED, MID, OVERTIME, PERSONA, QUIP, REPLY, SAY } from '../../data';
import MUH from '../../data/muhabbet.json';
import DOSSIER from '../../data/dossier.json';
import { LEGACY, adaptLines } from './adapt';
import { indexLines } from './pick';
import { CHANNELS } from './types';
import { validateLines } from './validate';

/** iç içe her dolu metin */
const deep = (v: unknown): string[] =>
  typeof v === 'string'
    ? v.trim()
      ? [v]
      : []
    : Array.isArray(v)
      ? v.flatMap(deep)
      : v && typeof v === 'object'
        ? Object.values(v).flatMap(deep)
        : [];
const D = DIALOG as unknown as Record<string, unknown>;
const SOURCES: Record<string, string[]> = {
  quip: deep(QUIP),
  reply: deep(REPLY),
  say: deep(SAY),
  dialog: [
    ...deep(D.callback),
    ...(D.banter as { say: string; answer: string }[]).flatMap((b) => deep([b.say, b.answer])),
    ...deep(D.boss),
    ...deep(D.murat),
    ...deep(D.murat_fitne),
    ...deep(D.murat_hint),
    ...deep(D.reply_fitne),
  ],
  muhabbet: deep(MUH.murat),
  bossq: deep(BOSSQ),
  overtime: deep(OVERTIME.lines),
  bossLead: deep(BOSS_LEAD.lines),
  persona: Object.values(PERSONA).flatMap((p) => deep(p.q).map((q) => q.replace(/^"|"$/g, ''))),
  mid: Object.values(MID).flatMap((L) => L.flatMap((p) => deep([p.t, p.q, p.tFri, p.qFri]))),
  packs: Object.values(LEGACY.packs).flatMap((P) => P.lines.map((l) => l.text)),
  // seçim sahnesi metni (ADR 0021 A3): kesik açılış (`cut`) ve Murat ipucu (`hint`) satır değil
  choices: Object.values(LEGACY.choices!.scenes).flatMap((S) => {
    const T = (S?.text ?? {}) as Record<string, unknown>,
      one = (t: unknown) =>
        deep({
          ...(t as object),
          cut: null,
          hint: null,
          opts: (t as { opts?: unknown[] }).opts?.map((o) => ({ ...(o as object), id: null })),
        });
    return 'open' in T ? one(T) : Object.values(T).flatMap(one);
  }),
  // satır kapısı varyantları (data/lines/variants.json): motto + Murat havuzu; ölüm metni satır değil
  variants: Object.values(LEGACY.variants!.variants).flatMap((V) => deep([V.motto, V.murat])),
  vs: Object.values(LEGACY.vs!).flatMap((by) =>
    Object.values(by ?? {}).flatMap((v) =>
      v?.boss?.trim() && v.hero?.trim() ? [v.boss.trim(), v.hero.trim()] : [],
    ),
  ),
};
/** yeni biçim paketlerin grupları (grup adı eski kaynağın önekini taşıyabilir: `quip.pinar.start.retry`) */
const PACK_GROUPS = new Set(Object.values(LEGACY.packs).flatMap((P) => P.lines.map((l) => l.group)));
const SRC_OF: Record<string, string> = {
  quip: 'quip',
  reply: 'reply',
  say: 'say',
  dialog: 'dialog',
  muhabbet: 'muhabbet',
  bossq: 'bossq',
  ot: 'overtime',
  bossLead: 'bossLead',
  persona: 'persona',
  variant: 'variants',
  mid: 'mid',
  choice: 'choices',
  vs: 'vs',
};
const srcOf = (group: string) => (PACK_GROUPS.has(group) ? 'packs' : SRC_OF[group.split('.')[0]]);

const { lines } = adaptLines(undefined, true);
/** çıplak etiketler: düşman tipi + ruh hali id'si (content.test.ts ile aynı) */
const BARE = new Set([
  ...Object.keys(ED),
  ...Object.entries(DOSSIER as Record<string, unknown>)
    .filter(([k]) => k !== '_')
    .flatMap(([, d]) => (d as { mood: { id: string }[] }).mood.map((m) => m.id)),
]);

describe('adaptör: eski her satır tam bir kez', () => {
  it.each(Object.keys(SOURCES))('%s', (src) => {
    const got = lines.filter((l) => srcOf(l.group) === src).map((l) => l.text);
    expect(got.length, src).toBe(SOURCES[src].length);
    expect([...got].sort()).toEqual([...SOURCES[src]].sort());
  });
  it('toplam ve kanal dağılımı', () => {
    const total = Object.values(SOURCES).reduce((a, L) => a + L.length, 0);
    expect(lines.length).toBe(total);
    expect(lines.length).toBeGreaterThan(2800);
    const by = Object.fromEntries(CHANNELS.map((c) => [c, lines.filter((l) => l.ch === c).length]));
    // çay ocağı: yalnız yeni biçim paketin Hikâye satırları (mode story) ve onların cevapları (`then`, F4B)
    expect(by.hub).toBe(
      lines.filter((l) => l.ch === 'hub' && (l.when?.mode?.includes('story') || l.on === 'then')).length,
    );
    for (const c of ['bark', 'npc', 'bossLead', 'bossIntro', 'cut', 'ui'] as const)
      expect(by[c], c).toBeGreaterThan(0);
  });
  it('doğrulayıcı temiz: id, then, ulaşılabilirlik, koşul, etiket, uzunluk', () => {
    expect(validateLines(lines, BARE)).toEqual([]);
  });
  it('indeks her satırı bir kez tutar', () => {
    const ix = indexLines(lines);
    expect([...ix.by.values()].reduce((a, L) => a + L.length, 0)).toBe(lines.length);
    expect(ix.id.size).toBe(lines.length);
  });
});

describe('doğrulayıcı yakalar', () => {
  const ok = lines[0];
  it('id tekrarı, kayıp then hedefi, ulaşılamayan cevap, bilinmeyen koşul/etiket, once+cd', () => {
    const bad = [
      ok,
      { ...ok },
      { ...ok, id: 'x.1', then: ['yok.1'] },
      { ...ok, id: 'x.2', on: 'then' },
      { ...ok, id: 'x.3', when: { renk: ['mor'] } as never },
      { ...ok, id: 'x.4', when: { tags: ['uydurma'] } },
      { ...ok, id: 'x.5', once: true, cd: 3 },
    ];
    const p = validateLines(bad, BARE).join('\n');
    for (const m of [
      'id tekrar',
      'then hedefi yok',
      'ulaşılamaz',
      'bilinmeyen koşul renk',
      'bilinmeyen etiket uydurma',
      'once ve cd',
    ])
      expect(p).toContain(m);
  });
});

describe('yeni biçim paket (data/lines/*.json, D2)', () => {
  const pack = (approved: boolean) => ({
    approved,
    lines: [
      {
        id: 'bossq.x.again.1',
        group: 'bossq.x.again',
        ch: 'bossIntro',
        who: 'boss:x',
        on: 'intro',
        text: 'TEST-A',
        when: { tags: ['!ilk'], lastDeath: ['x'] },
        pri: 3,
        then: ['quip.pinar.boss.t.1'],
      },
      {
        id: 'quip.pinar.boss.t.1',
        group: 'quip.pinar.boss.t',
        ch: 'bark',
        who: 'pinar',
        on: 'boss',
        text: 'TEST-B',
        when: { tries: { min: 2 } },
        pri: 1,
      },
    ],
  });
  const of = (approved: boolean) =>
    adaptLines({ ...LEGACY, packs: { 'lines/test.json': pack(approved) as never } }, false);
  it('kapı: onaysız paket oyuna çıkmaz, grupları kapı listesinde', () => {
    const { lines: L, gates } = of(false);
    expect(L.some((l) => l.text.startsWith('TEST-'))).toBe(false);
    expect(gates.find((g) => g.src === 'lines/test.json')?.groups).toEqual([
      'bossq.x.again',
      'quip.pinar.boss.t',
    ]);
  });
  it('onaylı: satır olduğu gibi; then aynı paketteki satıra; bark bağlamlı satır yumuşak tercih alır', () => {
    const L = of(true).lines,
      a = L.find((l) => l.text === 'TEST-A')!,
      b = L.find((l) => l.text === 'TEST-B')!;
    expect(a).toMatchObject({ ch: 'bossIntro', pri: 3, when: { tags: ['!ilk'], lastDeath: ['x'] } });
    expect(a.soft).toBeUndefined(); // bossIntro: katı bant
    expect(a.then).toEqual([b.id]);
    expect(b.soft).toBe(0.75);
    expect(validateLines([a, b], new Set(['x']))).toEqual([]);
  });
});

describe('onaylı koşullu paket (data/lines/conditional.json, Faz 1)', () => {
  const packs = Object.values(LEGACY.packs).flatMap((P) => P.lines);
  it('dosyadaki id = defterin verdiği kalıcı id; then hedefi aynı boss’un intikam satırı', () => {
    const byText = new Map(lines.map((l) => [l.text, l]));
    for (const p of packs) expect(byText.get(p.text)?.id, p.text).toBe(p.id);
    for (const p of packs.filter((x) => x.then)) {
      const t = lines.find((l) => l.id === p.then![0])!;
      expect(t.who).toBe('pinar');
      expect(t.when?.lastDeath).toEqual(p.when?.lastDeath);
    }
  });
  it('hub satırları yalnız Hikâye (mode story); F4B dilimi + bayraklı Survivor, yalnız Pınar; cevaplar koşulsuz', () => {
    for (const p of packs.filter((x) => x.ch === 'hub')) {
      if (p.on === 'then') {
        expect(p.when, p.id).toBeUndefined(); // yalnız `then` ile ulaşılır
        continue;
      }
      const f4b = p.when?.persona !== undefined;
      expect(p.when?.mode, p.id).toEqual(f4b ? ['story', 'survivor'] : ['story']);
      if (f4b) {
        expect(p.when?.persona, p.id).toEqual(['pinar']);
        // Hikâye dilimi 1–2. hafta (F4B, F4E): hafta aralığı bu iki haftanın içinde
        expect(p.when?.week?.min, p.id).toBeGreaterThanOrEqual(1);
        expect(p.when?.week?.max, p.id).toBeLessThanOrEqual(2);
      }
    }
  });
});
