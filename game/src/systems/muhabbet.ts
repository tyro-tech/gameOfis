import { DIALOG } from '../data';
import { DAY_TAG_NS } from './lines/day-log';
import MUH_ from '../data/muhabbet.json';
import { BOOK, LINES, POLICY, answerOf, canSay, peek, say, streamOpt } from './lines/book';
import { STREAM, type LineMemory } from './lines/memory';
import { eligible, pickLine, type LineIndex } from './lines/pick';
import type { Line, PickCtx } from './lines/types';
import { MUDUR, timeTag } from './speech-ctx';

/**
 * Murat Bey muhabbeti: bağlamlı + günler arası taze seçim (Cenk 2026-12-01: "iki gün üst üste aynı muhabbet;
 * lanetlere, güne, tüm parametrelere göre farklı olsun, kulağa fısıldayıp dedikodu versin").
 *
 * Bağlam etiketleri `ad:değer` (muratTags): day:pzt…cum, week:N, persona:x, curse:x, agenda:x, mod:x (dünkü twist),
 * morn:x (sabah durumu), mood:x (ruh hali), boss:x (sahadaki/bugün yenilen/sıradaki; gm·can·m55 → boss:mudur),
 * time:sabah|ogle|aksam, last:x (son gün içi olay, events.json `q` → ev_ öneki atılmış), visit:N (kaçıncı ziyaret),
 * tea:yok (çaysız ziyaret: "Lafı kes"ten sonra Murat tepsisiz uğrar; yalnız bu bant okunur, `pickMuratDry`).
 *
 * Havuz anahtarları (dialog.json `murat` ve onaylı data/muhabbet.json `murat`; satır motoruna `lines/adapt.ts` çevirir):
 *   whisper@etiket       string[]            kulağa fısıltı (dedikodu)
 *   talk@etiket          [Murat, kahraman][] karşılıklı muhabbet (kahraman cevabı `then`)
 *   serkan@etiket        string[]            Serkan'a laf (yalnız Serkan)
 *   hand@etiket          string[]            çay verirken hitap (hitabı satır kendisi taşır; persona:x ile kullan)
 * Etiket birleşimi `+` ile (hepsi gerekir: `whisper@curse:caysiz+day:cum`), `!` olumsuz (`whisper@!day:cum`).
 * Etiketli satır yalnız bağlamında çıkar ve `pri: 1` bandındadır; bağlam varsa `policy.json soft.npc` (%80)
 * olasılıkla önce o bant (özgüllük `w`), yoksa tür ağırlıkla seçilir (`policy.json kinds`: fısıltı > karşılıklı >
 * sessiz) ve o türün genel satırı. Seçim ve tazelik tek satır motorunda (D2): akış `npc:murat` (son 12 satır hiç
 * gelmez, 24 tutulur), hitap `npc:murat:hand:<persona>`, Serkan cevabı `npc:murat:serkanReply:<persona>`; kalıcı
 * (`Save.lines`).
 */
export interface MuratCtx {
  persona: string;
  rule?: string;
  week?: number;
  curse?: string | null;
  agenda?: string | null;
  mod?: string | null;
  morn?: string | null;
  mood?: string | null;
  bosses?: readonly string[];
  /** mesai saati (oyun içi sn) */
  t?: number;
  last?: string | null;
  visit?: number;
  /** çaysız ziyaret (choices.json `murat.cut.noTea`) */
  tea?: 'yok';
  /** Gün Defteri takma adları (ADR 0021; olduğu gibi eklenir): `ypick:murat-cut`, `flag:murat.kus`, `mod:muratkus` */
  day?: readonly string[];
}

export const NAMESPACES = [
  'day',
  'week',
  'persona',
  'curse',
  'agenda',
  'mod',
  'morn',
  'mood',
  'boss',
  'time',
  'last',
  'visit',
  'tea',
  ...DAY_TAG_NS,
] as const;

export function muratTags(c: MuratCtx): Set<string> {
  const s = new Set<string>([`persona:${c.persona}`]);
  if (c.rule) s.add(`day:${c.rule}`);
  if (c.week) s.add(`week:${c.week}`);
  if (c.curse) s.add(`curse:${c.curse}`);
  if (c.agenda) s.add(`agenda:${c.agenda}`);
  if (c.mod) s.add(`mod:${c.mod}`);
  if (c.morn) s.add(`morn:${c.morn}`);
  if (c.mood) s.add(`mood:${c.mood}`);
  for (const b of c.bosses ?? []) {
    s.add(`boss:${b}`);
    if (MUDUR.has(b)) s.add('boss:mudur');
  }
  const tt = c.t === undefined ? undefined : timeTag(c.t);
  if (tt) s.add(`time:${tt}`);
  if (c.last) s.add(`last:${c.last}`);
  if (c.visit) s.add(`visit:${c.visit}`);
  if (c.tea) s.add(`tea:${c.tea}`);
  for (const t of c.day ?? []) s.add(t);
  return s;
}

/** Etiket ifadesi biçimce geçerli mi (içerik testi): bilinen ad alanı + boş olmayan değer. */
export function validTagExpr(expr: string) {
  return expr.split('+').every((t) => {
    const [ns, v] = (t.startsWith('!') ? t.slice(1) : t).split(':');
    return (NAMESPACES as readonly string[]).includes(ns) && !!v;
  });
}

type Src = Record<string, unknown>;
/** Onaylı ek havuz (data/muhabbet.json): `approved: true` değilse hiç okunmaz (kapı testi). */
export interface MuhFile {
  approved: boolean;
  murat?: Src;
}
export const MUH = MUH_ as MuhFile;
export function sources(file: MuhFile = MUH): Src[] {
  const base = DIALOG.murat as unknown as Src;
  return file.approved === true && file.murat ? [base, file.murat] : [base];
}

export interface MuratPick {
  hand: Line | null;
  item: Line | null;
  /** karşılıklıda kahramanın cevabı, Serkan'a lafta Serkan'ın cevabı */
  reply: Line | null;
}
const KINDS = ['whisper', 'talk', 'serkan'] as const;

/**
 * Murat'ın bu ziyaretteki satırları (seçilenler hafızaya yazılır). r: [0,1) üreteci (ziyaret katmanı).
 * 1) hitap; 2) zar < soft ise bağlamlı bant (bütün türler, özgüllük ağırlığı); tutmazsa ya da bağlamlı satır yoksa
 * tür ağırlıkla (sessiz dahil) ve o türün genel satırı (zar genel banda düşecek biçimde verilir); 3) cevap.
 */
export function pickMurat(
  persona: string,
  tags: ReadonlySet<string>,
  r: () => number,
  mem: LineMemory = LINES,
): MuratPick {
  const x = (on: string): PickCtx => ({ ch: 'npc', who: 'murat', on, persona, tags });
  const hand = say(x('hand'), STREAM.hand(persona), streamOpt('hand'), r(), undefined, mem);
  const W = POLICY.kinds[persona === 'serkan' ? 'serkan' : 'base'],
    soft = POLICY.soft.npc,
    o = streamOpt('murat'),
    all = KINDS.filter((k) => (W[k] ?? 0) > 0),
    r1 = r();
  let item: Line | null = null;
  if (r1 < soft && all.length) {
    const l = peek(
      { ...x(all[0]), also: all.slice(1).map((k) => ['npc', k] as const) },
      STREAM.murat,
      o,
      r1,
      mem,
    );
    if (l?.pri) mem.note(STREAM.murat, (item = l), o);
  }
  if (!item) {
    const kinds = all.filter((k) => canSay(x(k), STREAM.murat, o, mem));
    let v = r() * kinds.reduce((a, k) => a + W[k], W.none ?? 0);
    const kind = kinds.find((k) => (v -= W[k]) < 0);
    if (kind) item = say(x(kind), STREAM.murat, o, soft + r() * (1 - soft), undefined, mem);
  }
  return { hand, item, reply: replyOf(item, persona, x('serkanReply'), r, mem) };
}

/** Cevap: Serkan'a lafta Serkan'ın cevabı (rx: `serkanReply` bağlamı), karşılıklıda kahramanın `then`'i. */
function replyOf(item: Line | null, persona: string, rx: PickCtx, r: () => number, mem: LineMemory) {
  return item?.on === 'serkan'
    ? say(rx, STREAM.serkanReply(persona), streamOpt('serkanReply'), r(), undefined, mem)
    : (answerOf(item) ?? null);
}

/** Çaysız ziyaretin etiketi (MuratCtx `tea: 'yok'`). */
export const TEA_DRY = 'tea:yok';
const isDry = (l: Line) => !!l.when?.tags?.includes(TEA_DRY);

/**
 * Çaysız ziyaret (T3b; F6U "sessiz" kararı değişti): hitap yok (hitap çay verirken), yalnız `tea:yok` etiketli satırlar
 * (genel havuzda "çayı koyu yaptım" türü satır var, oraya düşmez); bant boşsa sessiz. Tür ağırlığı, tazelik ve hafıza
 * `pickMurat`'ın bağlamlı bandıyla aynı akışta (`npc:murat`). ix: satır indeksi (test için; varsayılan defter).
 */
export function pickMuratDry(
  persona: string,
  tags: ReadonlySet<string>,
  r: () => number,
  mem: LineMemory = LINES,
  ix: LineIndex = BOOK,
): MuratPick {
  const W = POLICY.kinds[persona === 'serkan' ? 'serkan' : 'base'],
    all = KINDS.filter((k) => (W[k] ?? 0) > 0),
    none: MuratPick = { hand: null, item: null, reply: null };
  if (!all.length) return none;
  const x: PickCtx = {
      ch: 'npc',
      who: 'murat',
      on: all[0],
      persona,
      tags: new Set(tags).add(TEA_DRY),
      also: all.slice(1).map((k) => ['npc', k] as const),
    },
    o = streamOpt('murat'),
    m = mem.mem(STREAM.murat, o),
    c = eligible(ix, x, m);
  if (!c.some(isDry)) return none;
  const block = new Set(m.block ?? []);
  for (const l of c) if (!isDry(l)) block.add(l.id);
  const item = pickLine(ix, x, { ...m, block }, r());
  if (!item) return none;
  mem.note(STREAM.murat, item, o);
  return {
    hand: null,
    item,
    reply: replyOf(
      item,
      persona,
      { ch: 'npc', who: 'murat', on: 'serkanReply', persona, tags: x.tags },
      r,
      mem,
    ),
  };
}
