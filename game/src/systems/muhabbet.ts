import { DIALOG } from '../data';
import MUH_ from '../data/muhabbet.json';
import { freshPick, recentOf, remember, lineId, type Hist } from './gen';
import { MUDUR, timeTag } from './speech-ctx';

/**
 * Murat Bey muhabbeti: bağlamlı + günler arası taze seçim (Cenk 2026-12-01: "iki gün üst üste aynı muhabbet;
 * lanetlere, güne, tüm parametrelere göre farklı olsun, kulağa fısıldayıp dedikodu versin").
 *
 * Bağlam etiketleri `ad:değer` (muratTags): day:pzt…cum, week:N, persona:x, curse:x, agenda:x, mod:x (dünkü twist),
 * morn:x (sabah durumu), mood:x (ruh hali), boss:x (sahadaki/bugün yenilen/sıradaki; gm·can·m55 → boss:mudur),
 * time:sabah|ogle|aksam, last:x (son gün içi olay, events.json `q` → ev_ öneki atılmış), visit:N (kaçıncı ziyaret).
 *
 * Havuz anahtarları (dialog.json `murat` ve onaylı data/muhabbet.json `murat`):
 *   whisper@etiket       string[]            kulağa fısıltı (dedikodu)
 *   talk@etiket          [Murat, kahraman][] karşılıklı muhabbet
 *   serkan@etiket        string[]            Serkan'a laf (yalnız Serkan)
 *   hand@etiket          string[]            çay verirken hitap (hitabı satır kendisi taşır; persona:x ile kullan)
 * Etiket birleşimi `+` ile (hepsi gerekir: `whisper@curse:caysiz+day:cum`), `!` olumsuz (`whisper@!day:cum`).
 * Etiketli satır yalnız bağlamında çıkar; bağlam varsa TAG_P olasılıkla önce o denenir (daha özgül = daha ağır).
 *
 * Tazelik kalıcıdır (Save.data.hist, systems/gen.ts): Murat'ın son BAN satırı hiç gelmez (mesai başına 2–3 ziyaret
 * → son ~4 mesai), daha eskiler tazelikle toparlanır. Saf modül: rastgele sayı dışarıdan gelir.
 */
export type MuhKind = 'whisper' | 'talk' | 'serkan';
export interface MuhItem {
  kind: MuhKind;
  say: string;
  reply?: string;
  /** bağlam özgüllüğü: eşleşen olumlu etiket sayısı (0 = genel satır) */
  spec: number;
  id: string;
}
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
}

/** Konuşma türü ağırlıkları (fısıltı/dedikodu en sık; Cenk: "kulağa fısıldayarak dedikodu vermeli"). */
export const KIND_W: Record<string, Record<MuhKind | 'none', number>> = {
  base: { whisper: 0.55, talk: 0.35, serkan: 0, none: 0.1 },
  serkan: { whisper: 0.4, talk: 0.1, serkan: 0.4, none: 0.1 },
};
export const TAG_P = 0.8;
/** Hiç gelmeyecek son satır sayısı (havuz küçükse havuz - 1). */
export const BAN = 12;
/** Kalıcı hafıza boyu (muhabbet katmanı). */
export const MURAT_CAP = 24;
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
  return s;
}

/** `a+b+!c` etiket ifadesi bağlamla eşleşirse özgüllüğü (olumlu etiket sayısı), değilse -1. */
export function tagSpec(expr: string, tags: Set<string>): number {
  let n = 0;
  for (const t of expr.split('+')) {
    if (t.startsWith('!')) {
      if (tags.has(t.slice(1))) return -1;
    } else if (tags.has(t)) n++;
    else return -1;
  }
  return n;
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

/** Bir türün (whisper/talk/serkan/hand) bağlamda geçerli satırları: genel + eşleşen etiketliler. */
function entries(srcs: Src[], kind: string, persona: string, tags: Set<string>) {
  const out: { say: string; reply?: string; spec: number }[] = [];
  const add = (v: unknown, spec: number) => {
    if (!Array.isArray(v)) return;
    for (const x of v)
      if (typeof x === 'string' && x.trim()) out.push({ say: x, spec });
      else if (Array.isArray(x) && typeof x[0] === 'string' && x[0].trim())
        out.push({ say: x[0], reply: typeof x[1] === 'string' && x[1].trim() ? x[1] : undefined, spec });
  };
  for (const S of srcs)
    for (const [k, v] of Object.entries(S)) {
      if (k === kind) {
        // hand / talk persona sözlüğü, whisper / serkan düz liste
        if (Array.isArray(v)) add(v, 0);
        else if (v && typeof v === 'object') {
          const P = v as Record<string, unknown>;
          add(P[persona] ?? (kind === 'hand' ? P.pinar : undefined), 0);
        }
      } else if (k.startsWith(kind + '@')) {
        const sp = tagSpec(k.slice(kind.length + 1), tags);
        if (sp >= 0) add(v, sp);
      }
    }
  return out;
}

/** Bağlamda Murat'ın söyleyebileceği tüm muhabbet satırları (türüyle). */
export function muratPool(persona: string, tags: Set<string>, srcs = sources()): MuhItem[] {
  const kinds: MuhKind[] = persona === 'serkan' ? ['serkan', 'whisper', 'talk'] : ['whisper', 'talk'];
  const seen = new Set<string>(),
    out: MuhItem[] = [];
  for (const kind of kinds)
    for (const e of entries(srcs, kind, persona, tags)) {
      const id = lineId(e.say);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ kind, ...e, id });
    }
  return out;
}

export interface MuratPick {
  hand: string | null;
  item: MuhItem | null;
  /** Serkan'a laf atıldıysa onun cevabı */
  reply?: string;
}

/**
 * Murat'ın bu ziyaretteki satırları. hist: kalıcı geçmiş (değiştirilir: seçilenler yazılır). r: [0,1) üreteci.
 * 1) hitap: personanın hitap havuzu (+ eşleşen hand@), bir önceki gelmez.
 * 2) muhabbet: son BAN satır yasak; bağlamlı aday varsa TAG_P olasılıkla ondan (özgüllük × tür ağırlığı),
 *    yoksa türü ağırlıkla seç (fısıltı > karşılıklı > sessiz) ve o türün taze satırı.
 */
export function pickMurat(
  persona: string,
  tags: Set<string>,
  hist: Hist,
  r: () => number,
  srcs = sources(),
): MuratPick {
  const handL = entries(srcs, 'hand', persona, tags);
  const hand = handL.length
    ? freshPick(
        handL,
        (e) => lineId(e.say),
        (e) => 1 + 2 * e.spec,
        recentOf(hist, 'murat-hand', persona),
        r(),
      ).say
    : null;
  if (hand) remember(hist, 'murat-hand', persona, lineId(hand));

  const pool = muratPool(persona, tags, srcs);
  const recent = recentOf(hist, 'murat', '*');
  const banned = new Set(recent.slice(0, Math.min(BAN, Math.max(0, pool.length - 1))));
  const avail = pool.filter((x) => !banned.has(x.id));
  const W = KIND_W[persona === 'serkan' ? 'serkan' : 'base'];
  let item: MuhItem | null = null;
  const tagged = avail.filter((x) => x.spec > 0);
  if (tagged.length && r() < TAG_P)
    item = freshPick(
      tagged,
      (x) => x.id,
      (x) => x.spec * Math.max(0.05, W[x.kind]),
      recent,
      r(),
    );
  else {
    const kinds = (['whisper', 'talk', 'serkan'] as const).filter(
      (k) => W[k] > 0 && avail.some((x) => x.kind === k),
    );
    const tot = kinds.reduce((a, k) => a + W[k], W.none);
    let x = r() * tot;
    const kind = kinds.find((k) => (x -= W[k]) < 0);
    if (kind)
      item = freshPick(
        avail.filter((y) => y.kind === kind),
        (y) => y.id,
        () => 1,
        recent,
        r(),
      );
  }
  let reply = item?.reply;
  if (item) remember(hist, 'murat', '*', item.id, MURAT_CAP);
  if (item?.kind === 'serkan') {
    const R = entries(srcs, 'serkanReply', persona, tags);
    if (R.length) {
      reply = freshPick(
        R,
        (e) => lineId(e.say),
        (e) => 1 + 2 * e.spec,
        recentOf(hist, 'murat-sr', persona),
        r(),
      ).say;
      remember(hist, 'murat-sr', persona, lineId(reply));
    }
  }
  return { hand, item, reply };
}
