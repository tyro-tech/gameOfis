import POLICY_ from '../../data/lines/policy.json';
import { scopeOf, type CalHost } from '../calendar';
import { Save, type SaveData } from '../save';
import { adaptLines } from './adapt';
import { FLAG_RULES, dayFacts, dayStamp, tourNo } from './day-log';
import { LineMemory, fesihOf, type StreamOpt } from './memory';
import { lineOk, ruleLines, type LineRule } from '../line-rule';
import { condOk, eligible, indexLines, pickLine, type LineIndex } from './pick';
import type { Line, LineMem, PickCtx } from './types';

/**
 * Oyunun satır defteri (ADR 0017; D2): bütün diyalog satırları tek indekste (`adapt.ts` okuma anında çevirir) ve tek
 * hafıza (`memory.ts`, kayıtta `lines`). Oyundaki her seçici `say` ile gelir: `pickLine` seçer, hafızaya yazar. Hangi
 * balonun ekrana çıkacağına yine yalnız konuşma kuyruğu (`queue.ts` → `admitBubble`) karar verir.
 */
export interface Policy {
  soft: Record<string, number>;
  streams: Record<string, StreamOpt>;
  kinds: Record<string, Record<string, number>>;
}
export const POLICY = POLICY_ as Policy;

const { lines } = adaptLines();
/** Kapısız defter: varyant satırları (`Line.variant`) yalnız kendi profilinin defterinde */
const BASE = lines.filter((l) => l.variant === undefined);
const FULL = indexLines(BASE);
/**
 * Geçerli satır indeksi. Satır kapısı (`line-rule.ts`, mod verisi `lineRules`) yoksa bütün satırlar (`FULL`); varsa
 * kuralın düşürdükleri dışındakiler. Canlı bağ: okuyucular çağrı anında okur, `setLineRule` run başında kurar.
 */
export let BOOK: LineIndex = FULL;
let RULE: LineRule | null = null;
const CACHE = new WeakMap<LineRule, LineIndex>();
/** Run'ın satır kapısını kur (`GameScene.init`, HeroIntro); null = bütün satırlar, bayt bayt bugünkü. */
export function setLineRule(r: LineRule | null | undefined) {
  RULE = r ?? null;
  if (!RULE) {
    BOOK = FULL;
    return;
  }
  let ix = CACHE.get(RULE);
  if (!ix) {
    const R = RULE;
    ix = indexLines(ruleLines(lines, R));
    CACHE.set(RULE, ix);
  }
  BOOK = ix;
}
/** Satır geçerli kapıdan geçiyor mu (banter gibi `ALL_LINES` taraması yapan okuyucular için). */
export const lineOn = (l: Line | null | undefined) => !!l && lineOk(l, RULE);
/** Bütün satırlar (kaynak sırasıyla; banter çiftleri gibi tetik taraması için). Varyant satırları hariç. */
export const ALL_LINES: readonly Line[] = BASE;
/** Satır kapısı varyantları (`data/lines/variants.json`; yalnız kendi profilinin defterinde). */
export const VARIANT_LINES: readonly Line[] = lines.filter((l) => l.variant !== undefined);
export const lineById = (id: string | undefined) => (id === undefined ? undefined : BOOK.id.get(id));
/** Satırın cevabı (`then` ilk hedefi). */
export const answerOf = (l: Line | null | undefined) => lineById(l?.then?.[0]);
/**
 * Satırın bu bağlamdaki cevabı (F1Z, gece kararı 12): `then` adaylarından konuşmacısı `x.who` olan ve koşulu (`when`)
 * tutanların en yüksek `pri`'lisi, eşitte liste sırası; zar yok. Hiçbiri tutmazsa ilk hedef (`answerOf`). Ör. boss
 * kartı `again.2`: intikam satırı, aynı boss'tan seri ≥ 2 ise seri satırı (pri 2, `deathStreak`).
 */
export function answerIn(l: Line | null | undefined, x: PickCtx): Line | undefined {
  let best: Line | undefined;
  for (const id of l?.then ?? []) {
    const a = lineById(id);
    if (!a || (a.who !== x.who && a.who !== '*') || !condOk(a.when, x)) continue;
    if (!best || (a.pri ?? 0) > (best.pri ?? 0)) best = a;
  }
  return best ?? answerOf(l);
}

/** Tek hafıza: kayıttaki `lines` (Vaka'da tutulan kayıt dahil; `Save.release` aynı nesneyi yeniler). */
export const LINES = new LineMemory(
  () => Save.lines,
  () => Save.apply(scopeOf),
);

/**
 * Koşul sözlüğünün oyuncu durumu (ADR 0017 §2; D2): bugünün kaçıncı denemesi, son Fesih nedeni, aynı nedenle seri,
 * hafta. tags: tetiğin bağlamı; seri yalnız neden bu bağlamdaysa sayılır. about: tetiğin konusu (ör. giriş kartındaki
 * boss); verilirse son Fesih nedeni ve seri yalnız konu oysa görünür (sahada başka boss varken onun intikam satırı
 * yanlış karta çıkmasın).
 */
export function runCtx(tags?: ReadonlySet<string>, about?: string): Partial<PickCtx> {
  const f = fesihOf(Save.lines),
    last = f.last && (about === undefined || about === f.last) ? f.last : null;
  return {
    ...dayCtx(),
    week: Save.weekNo(),
    tries: f.today + 1,
    fesihToday: f.today,
    ...(last ? { lastDeath: last } : {}),
    deathStreak: last && tags?.has(last) ? f.streak : 0,
  };
}

/** Bugünün gün damgası (`cd` birimi oyun günü olan akışlar: hub, cut, bossIntro, seçim sahneleri; `dayStamp`). */
export const dayNow = (sv: Pick<CalHost, 'cal' | 'day'> & { tour?: unknown }) => {
  const s = scopeOf(sv);
  return dayStamp(s, s === 'story' ? tourNo(sv) : 0, Number.isFinite(sv.day) ? sv.day : 0);
};

let dayKey = '',
  daySrc: unknown = null,
  dayVal: Partial<PickCtx> = {};
/**
 * Gün Defteri bağlamı (ADR 0021; sözlük §1.3): "dün", sahnenin önceki seçimi, süreli bayraklar (yalnız Hikâye
 * takviminde, `day-log.ts READ_SCOPES`), seri ve boss karnesi (kalıcı, her mod). Mesai sayısı, gün, takvim ya da kayıt
 * değişene dek aynı nesne (bark başına yeniden kurulmaz).
 */
export const dayCtx = (): Partial<PickCtx> => Save.apply(dayCtxOf);
function dayCtxOf(sv: SaveData): Partial<PickCtx> {
  const scope = scopeOf(sv),
    tour = scope === 'story' ? tourNo(sv) : 0,
    st = sv.stats,
    key = `${sv.runs}|${sv.day}|${scope}|${tour}|${st?.streak}`;
  if (key === dayKey && daySrc === sv.lines?.days) return dayVal;
  dayKey = key;
  daySrc = sv.lines?.days;
  const beaten: Record<string, number> = {};
  for (const [b, v] of Object.entries(st?.boss ?? {})) if (Number.isFinite(v?.kills)) beaten[b] = v.kills;
  dayVal = {
    ...dayFacts(sv.lines?.days, scope, tour, sv.day, FLAG_RULES),
    winStreak: st && Number.isFinite(st.streak) ? st.streak : 0,
    beaten,
  };
  return dayVal;
}

/** Akış politikası (`policy.json streams`; yoksa varsayılan). */
export const streamOpt = (name: string, extra: StreamOpt = {}): StreamOpt => ({
  ...(POLICY.streams[name] ?? {}),
  ...extra,
});

/** Seç, hafızaya yazma (çağıran gösterebildiyse `LINES.note`; ör. boss-lead balon tavanı doluysa yeniden dener). */
export function peek(x: PickCtx, key: string, o: StreamOpt, r: number, mem: LineMemory = LINES) {
  return pickLine(BOOK, x, mem.mem(key, o), r);
}
/** Hafızasız seçim (tek satırlık havuzlar: boss saldırı lafı, son söz). */
export const line = (x: PickCtx, r = 0) => pickLine(BOOK, x, {}, r);

/**
 * Seç ve hafızaya yaz. key: akış (`memory.ts STREAM`), o: akış politikası, r: [0,1) (katman ya da run akışı).
 * gate: aday süzgeci (sosyal medya kalıbı). Aday yoksa null; hafızaya yazılmaz.
 */
export function say(
  x: PickCtx,
  key: string,
  o: StreamOpt,
  r: number,
  gate?: LineMem['gate'],
  mem: LineMemory = LINES,
): Line | null {
  const m = mem.mem(key, o),
    l = pickLine(BOOK, x, gate ? { ...m, gate } : m, r);
  if (l) mem.note(key, l, o, o.cap === undefined ? eligible(BOOK, x, m).length : undefined, x.now);
  return l;
}

/** Bu bağlamda söylenebilecek satır var mı (tür seçimi gibi tetik kararları için; hafıza yasakları dahil). */
export const canSay = (x: PickCtx, key: string, o: StreamOpt, mem: LineMemory = LINES) =>
  eligible(BOOK, x, mem.mem(key, o)).length > 0;
