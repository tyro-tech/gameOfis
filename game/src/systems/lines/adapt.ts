import { BOSS_LEAD, BOSSQ, DIALOG, MID, OVERTIME, PERSONA, QUIP, REPLY, SAY } from '../../data';
import MUH from '../../data/muhabbet.json';
import POLICY from '../../data/lines/policy.json';
import COND_PACK from '../../data/lines/conditional.json';
import { VARIANTS, type LineVariants } from '../line-rule';
import type { ChoiceData } from '../../data';
import { CH } from '../choices';
import { VS_LINES, type VsLines } from '../vs-lines';
import { choicePool, vsPool } from './choice-pool';
import { assignIds, type RawLine } from './ids';
import { DAY_CHANNELS, DAY_COND_KEYS, type Channel, type Cond, type GateInfo, type Line } from './types';

/**
 * Okuma adaptörü (ADR 0017 geçiş planı adım 2): bugünkü dağınık diyalog JSON'larını okuma anında tek şemaya
 * (`Line[]`) çevirir. Metin ve dosyalar değişmez. D2'den beri oyundaki bütün seçiciler bu satırları `book.ts`
 * üzerinden motorla seçer; eşlik testi (`parity.test.ts`) eski kuralları kahin olarak tutar.
 *
 * Eşleme (kaynak → kanal / konuşmacı / tetik):
 * - quip.json `durum[@etiket]` → bark, persona, `durum`; etiket `when.tags`, olumlu etiket `pri: 1` + `soft`
 *   (policy.json: bağlam varken %75 tercih; CEO kararı, katı bant değil)
 * - reply.json `tip[@etiket]` → bark, persona, `reply:tip`
 * - say.json `anahtar` → bark, `enemy:anahtar`, `say`
 * - dialog.json callback → bark `callback:tip`; banter → bark `enemy:a`, `banter:b`, cevap `then`; boss → bark
 *   `boss:tip`, `low`/`lvl`; murat (+ onaylı muhabbet.json murat) → npc `murat`, tür (`whisper`, `talk`, `serkan`,
 *   `hand`, `serkanReply`), etiket ifadesi `a+!b` → `when.tags`; karşılıklı `[Murat, kahraman]` → `then`;
 *   reply_fitne → bark `fitne`; murat_hint → npc `hint`; murat_fitne (henüz kullanan yok) → npc `murat_fitne`
 * - bossq.json → bossIntro `boss:tip`: `intro` (lines; Cuma `fri` pri 1, ilk karşılaşma `first` pri 2), `tip`;
 *   `atk.k` → bark `atk:k`; `death` → bark `death`
 * - overtime.json lines → ui `ot`, tetik = anahtar (onay kapılı)
 * - boss-lead.json lines → bossLead `retinue:boss`, `join`/`flee` (kendi kaçış satırı ilk kaçışta pri 1); genel
 *   kaçış `*`
 * - persona.json `q` (giriş cümlesi mottosu) → cut, persona, `motto`
 * - mid.json panelleri → cut `mid:kök`, tetik = anahtar; `t`, `q`, Cuma `tFri`/`qFri` (`when.tags: ['cum']`),
 *   persona sürümü `when.persona`. `meta` sahne başlığıdır, satır değil.
 * - choices.json (geçerli katman) seçim sahnesi metni → cut `choice:<sahne>[:<boss>]`, `open` / `label:<seçenek>` /
 *   `react:<seçenek>` (onay kapılı; ADR 0021 A3, `choice-pool.ts`)
 * - vs-lines.json çifti → bossIntro `boss:<tip>` `intro` pri 1 (Hikâye + persona kapılı), cevap `then` (persona)
 * Böcek konuşma kapısı (`bugs.ts BugTalk`) satır değil tetikleyici kuralıdır: satırları say.json'dan gelir.
 */

type Dict<T> = Record<string, T>;
interface Panel {
  t?: unknown;
  q?: unknown;
  tFri?: unknown;
  qFri?: unknown;
}
/** Adaptörün okuduğu kaynaklar (test kopyasını verebilir: onay kapısı, eşlik). */
export interface LegacySrc {
  quip: Dict<Dict<unknown>>;
  reply: Dict<Dict<unknown>>;
  say: Dict<unknown>;
  dialog: Dict<unknown>;
  muhabbet: { approved: boolean; murat?: Dict<unknown> };
  bossq: Dict<Dict<unknown>>;
  overtime: { approved: boolean; lines: Dict<unknown> };
  bossLead: Dict<unknown>;
  persona: Dict<{ q?: string }>;
  mid: Dict<readonly Panel[]>;
  /** seçim sahnesi metni (`choices.json`, geçerli katman; onay kapılı) */
  choices?: Pick<ChoiceData, 'scenes' | 'approved'>;
  /** boss × persona VS çiftleri (`vs-lines.json`) */
  vs?: VsLines;
  /** yeni biçim satır paketleri (data/lines/*.json; `Line` şeması, `then` id ile) */
  packs: Dict<LinePack>;
  /** satır kapısı varyantları (`data/lines/variants.json`; motto, Murat havuzu; onay kapılı) */
  variants?: LineVariants;
}
/** Yeni biçim paket (ADR 0017 adım 6): satırlar şemada, onay bayrağı dosyada. */
export interface LinePack {
  approved: boolean;
  lines: readonly PackLine[];
}
export type PackLine = Omit<Line, 'then'> & { then?: readonly string[] };
export const LEGACY: LegacySrc = {
  quip: QUIP as unknown as Dict<Dict<unknown>>,
  reply: REPLY as unknown as Dict<Dict<unknown>>,
  say: SAY,
  dialog: DIALOG as unknown as Dict<unknown>,
  muhabbet: MUH as LegacySrc['muhabbet'],
  bossq: BOSSQ as unknown as Dict<Dict<unknown>>,
  overtime: OVERTIME as unknown as LegacySrc['overtime'],
  bossLead: BOSS_LEAD.lines,
  persona: PERSONA,
  mid: MID as unknown as Dict<readonly Panel[]>,
  choices: CH,
  vs: VS_LINES,
  packs: { 'lines/conditional.json': COND_PACK as unknown as LinePack },
  variants: VARIANTS,
};

const isStr = (x: unknown): x is string => typeof x === 'string' && x.trim() !== '';
const isObj = (x: unknown): x is Dict<unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isStr) : isStr(v) ? [v] : []);
/** `anahtar@etiket` → [tür, etiket ifadesi] */
const split = (key: string): [string, string | undefined] => {
  const i = key.indexOf('@');
  return i < 0 ? [key, undefined] : [key.slice(0, i), key.slice(i + 1)];
};
const positive = (tags: readonly string[]) => tags.filter((t) => !t.startsWith('!')).length;

interface Out {
  raw: RawLine[];
  gates: GateInfo[];
}
function add(
  o: Out,
  group: string,
  ch: Channel,
  who: string,
  on: string,
  text: string,
  extra: Partial<RawLine> = {},
) {
  const l: RawLine = { group, ch, who, on, text, ...extra };
  if (l.when && !Object.keys(l.when).length) delete l.when;
  o.raw.push(l);
  return l;
}
const withTags = (when: Cond, tags: string[] | undefined): Cond => (tags?.length ? { ...when, tags } : when);

/** quip / reply: persona → `tür[@etiket]` → satırlar (speech-ctx tek etiket). */
function personaPools(o: Out, file: 'quip' | 'reply', src: Dict<Dict<unknown>>) {
  for (const [p, P] of Object.entries(src))
    for (const [key, v] of Object.entries(P ?? {})) {
      const [kind, tag] = split(key),
        on = file === 'quip' ? kind : `reply:${kind}`,
        pri = tag && !tag.startsWith('!') ? 1 : 0;
      for (const t of strs(v))
        add(o, `${file}.${p}.${key}`, 'bark', p, on, t, {
          when: withTags({}, tag ? [tag] : undefined),
          ...(pri ? { pri, soft: POLICY.soft.bark } : {}),
        });
    }
}

/** Murat havuzu (dialog.json `murat`, onaylı muhabbet.json `murat`): systems/muhabbet.ts `entries` ile aynı okuma. */
function muratPools(o: Out, src: string, S: Dict<unknown>, personas: readonly string[]) {
  for (const [key, v] of Object.entries(S)) {
    const [kind, expr] = split(key),
      tags = expr ? expr.split('+') : undefined,
      spec = tags ? positive(tags) : 0,
      weighted = kind === 'hand' || kind === 'serkanReply',
      band = weighted ? {} : spec > 0 ? { pri: 1, soft: POLICY.soft.npc } : {},
      w = weighted ? (spec > 0 ? { w: 1 + 2 * spec } : {}) : spec > 1 ? { w: spec } : {},
      onlySerkan = kind === 'serkan' ? { persona: ['serkan'] } : {},
      personaTag = tags?.find((t) => t.startsWith('persona:'))?.slice(8);
    const emit = (list: unknown, group: string, when: Cond, replyWho: string) => {
      if (!Array.isArray(list)) return;
      for (const x of list) {
        if (isStr(x)) add(o, group, 'npc', 'murat', kind, x, { when, ...band, ...w });
        else if (Array.isArray(x) && isStr(x[0])) {
          // karşılıklı: [Murat, kahraman]; cevap `then` ile, sırada lafın hemen ardından
          const ans: RawLine | null = isStr(x[1])
            ? { group, ch: 'npc', who: replyWho, on: 'then', text: x[1] }
            : null;
          add(o, group, 'npc', 'murat', kind, x[0], { when, ...band, ...w, ...(ans ? { then: [ans] } : {}) });
          if (ans) o.raw.push(ans);
        }
      }
    };
    if (Array.isArray(v)) emit(v, `${src}.${key}`, withTags({ ...onlySerkan }, tags), personaTag ?? 'hero');
    else if (isObj(v))
      for (const [p, L] of Object.entries(v)) {
        // hitapta kendi listesi olmayan persona Pınar'ınkini alır (muhabbet.ts `entries`)
        const ps = kind === 'hand' && p === 'pinar' ? ['pinar', ...personas.filter((x) => !(x in v))] : [p];
        emit(L, `${src}.${key}.${p}`, withTags({ ...onlySerkan, persona: ps }, tags), p);
      }
  }
}

/** Bugünkü bütün diyalog kaynakları → `RawLine[]` (kimliksiz) + onay kapıları. all: onaysız grupları da kat. */
export function adaptRaw(src: LegacySrc = LEGACY, all = false): Out {
  const o: Out = { raw: [], gates: [] },
    personas = Object.keys(src.persona);
  /** Onay kapılı kaynak: grupları her zaman toplanır (kapı testi), satırlar yalnız onaylıysa (ya da `all`) kalır. */
  const gate = (file: string, approved: boolean, fn: () => void) => {
    const n = o.raw.length;
    fn();
    const groups = [...new Set(o.raw.slice(n).map((l) => l.group))];
    if (!approved && !all) o.raw.length = n;
    o.gates.push({ src: file, approved, groups });
  };
  personaPools(o, 'quip', src.quip);
  personaPools(o, 'reply', src.reply);
  for (const [key, v] of Object.entries(src.say))
    for (const t of strs(v)) add(o, `say.${key}`, 'bark', `enemy:${key}`, 'say', t);

  const D = src.dialog;
  for (const [p, P] of Object.entries((D.callback as Dict<Dict<unknown>>) ?? {}))
    for (const [type, v] of Object.entries(P))
      for (const t of strs(v)) add(o, `dialog.callback.${p}.${type}`, 'bark', p, `callback:${type}`, t);
  for (const b of (D.banter as { a: string; b: string; say: string; answer: string }[]) ?? []) {
    if (!isStr(b.say)) continue;
    const ans: RawLine = {
      group: 'dialog.banter',
      ch: 'bark',
      who: `enemy:${b.b}`,
      on: 'then',
      text: b.answer,
    };
    add(
      o,
      'dialog.banter',
      'bark',
      `enemy:${b.a}`,
      `banter:${b.b}`,
      b.say,
      isStr(b.answer) ? { then: [ans] } : {},
    );
    if (isStr(b.answer)) o.raw.push(ans);
  }
  for (const [type, B] of Object.entries((D.boss as Dict<Dict<unknown>>) ?? {}))
    for (const [k, v] of Object.entries(B))
      for (const t of strs(v)) add(o, `dialog.boss.${type}.${k}`, 'bark', `boss:${type}`, k, t);
  if (isObj(D.murat)) muratPools(o, 'dialog.murat', D.murat, personas);
  for (const x of (D.murat_fitne as unknown[]) ?? [])
    if (Array.isArray(x) && isStr(x[0])) {
      const then = isStr(x[1])
        ? [{ group: 'dialog.murat_fitne', ch: 'npc', who: 'murat', on: 'then', text: x[1] } as RawLine]
        : undefined;
      add(o, 'dialog.murat_fitne', 'npc', 'enemy:fitne', 'murat_fitne', x[0], then ? { then } : {});
      if (then) o.raw.push(then[0]);
    }
  for (const t of strs(D.murat_hint)) add(o, 'dialog.murat_hint', 'npc', 'murat', 'hint', t);
  for (const [p, v] of Object.entries((D.reply_fitne as Dict<unknown>) ?? {}))
    for (const t of strs(v)) add(o, `dialog.reply_fitne.${p}`, 'bark', p, 'fitne', t);

  gate('muhabbet.json', src.muhabbet.approved === true, () => {
    if (isObj(src.muhabbet.murat)) muratPools(o, 'muhabbet.murat', src.muhabbet.murat, personas);
  });

  for (const [type, B] of Object.entries(src.bossq)) {
    const who = `boss:${type}`,
      g = `bossq.${type}`;
    for (const t of strs(B.lines)) add(o, `${g}.lines`, 'bossIntro', who, 'intro', t);
    for (const t of strs(B.fri))
      add(o, `${g}.fri`, 'bossIntro', who, 'intro', t, { when: { tags: ['cum'] }, pri: 1 });
    for (const t of strs(B.first))
      add(o, `${g}.first`, 'bossIntro', who, 'intro', t, { when: { tags: ['ilk'] }, pri: 2 });
    for (const t of strs(B.tip)) add(o, `${g}.tip`, 'bossIntro', who, 'tip', t);
    if (isObj(B.atk))
      for (const [k, v] of Object.entries(B.atk))
        for (const t of strs(v)) add(o, `${g}.atk.${k}`, 'bark', who, `atk:${k}`, t);
    for (const t of strs(B.death)) add(o, `${g}.death`, 'bark', who, 'death', t);
  }

  gate('overtime.json', src.overtime.approved === true, () => {
    for (const [key, v] of Object.entries(src.overtime.lines ?? {}))
      for (const t of strs(v)) add(o, key, 'ui', 'ot', key, t);
  });

  for (const [key, v] of Object.entries(src.bossLead)) {
    const [, kind, boss] = key.split('.');
    for (const t of strs(v))
      if (kind === 'join') add(o, key, 'bossLead', `retinue:${boss}`, 'join', t);
      else if (boss)
        add(o, key, 'bossLead', `retinue:${boss}`, 'flee', t, { when: { flag: ['firstFlee'] }, pri: 1 });
      else add(o, key, 'bossLead', '*', 'flee', t);
  }

  for (const [id, P] of Object.entries(src.persona))
    if (isStr(P.q)) add(o, `persona.${id}.motto`, 'cut', id, 'motto', P.q.replace(/^"|"$/g, ''));

  // satır kapısı varyantları: yalnız `LineRule.variant` aynı olan run'ın defterinde (line-rule.ts ruleLines)
  const VS = src.variants;
  if (VS)
    gate('lines/variants.json', VS.approved === true, () => {
      for (const [v, V] of Object.entries(VS.variants)) {
        for (const [id, t] of Object.entries(V.motto ?? {}))
          if (isStr(t)) add(o, `variant.${v}.motto.${id}`, 'cut', id, 'motto', t, { variant: v });
        for (const [kind, L] of Object.entries(V.murat ?? {}))
          for (const t of strs(L))
            add(o, `variant.${v}.murat.${kind}`, 'npc', 'murat', kind, t, { variant: v });
      }
    });

  for (const [key, L] of Object.entries(src.mid)) {
    const who = `mid:${key.split('_')[0]}`;
    for (const P of L)
      for (const [f, when] of [
        ['t', {}],
        ['q', {}],
        ['tFri', { tags: ['cum'] }],
        ['qFri', { tags: ['cum'] }],
      ] as [keyof Panel, Cond][]) {
        const v = P[f];
        if (isObj(v))
          for (const [p, x] of Object.entries(v))
            for (const t of strs(x))
              add(o, `mid.${key}`, 'cut', who, key, t, { when: { ...when, persona: [p] } });
        else for (const t of strs(v)) add(o, `mid.${key}`, 'cut', who, key, t, { when: { ...when } });
      }
  }

  const ch = src.choices;
  if (ch)
    gate('choices.json', ch.approved === true, () => {
      for (const p of choicePool(ch)) add(o, p.group, p.ch, p.who, p.on, p.text);
    });
  for (const p of vsPool(src.vs ?? {})) {
    const hero = add(o, p.hero!.group, p.ch, p.hero!.who, 'then', p.hero!.text);
    add(o, p.group, p.ch, p.who, p.on, p.text, { pri: p.pri, when: p.when, then: [hero] });
  }

  // yeni biçim paketler: satır olduğu gibi; bağlamlı (pri > 0) satır kanalın yumuşak tercihini alır (policy.json soft)
  const SOFT = POLICY.soft as Dict<number>;
  for (const [file, P] of Object.entries(src.packs))
    gate(file, P.approved === true, () => {
      const by = new Map<string, RawLine>();
      for (const L of P.lines ?? []) {
        if (!isStr(L.text)) continue;
        const { id, then: _t, ...rest } = L,
          soft =
            rest.pri && rest.soft === undefined && SOFT[rest.ch] !== undefined ? { soft: SOFT[rest.ch] } : {},
          r: RawLine = { ...rest, ...soft };
        o.raw.push(r);
        by.set(id, r);
      }
      for (const L of P.lines ?? []) {
        const r = by.get(L.id),
          T = (L.then ?? []).map((t) => by.get(t)).filter((x): x is RawLine => !!x);
        if (r && T.length) r.then = T;
      }
    });
  return o;
}

/** Kalıcı kimlikli satırlar + onay kapıları. all: onaysız grupları da kat (kapsama ve defter için). */
export function adaptLines(src: LegacySrc = LEGACY, all = false): { lines: Line[]; gates: GateInfo[] } {
  const o = adaptRaw(src, all);
  return { lines: assignIds(o.raw).map(dayCd), gates: o.gates };
}

/**
 * ADR 0021 §1.5: "dün" ya da önceki seçim koşullu satır (gün birimli kanalda) `once`/`cd` taşımıyorsa `cd: 1` gün
 * alır: aynı günün yeniden denemesinde ikinci kez çıkmaz.
 */
export function dayCd(l: Line): Line {
  if (l.once || l.cd !== undefined || !DAY_CHANNELS.includes(l.ch)) return l;
  return DAY_COND_KEYS.some((k) => l.when?.[k] !== undefined) ? { ...l, cd: 1 } : l;
}
