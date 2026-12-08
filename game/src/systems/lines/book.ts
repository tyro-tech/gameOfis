import POLICY_ from '../../data/lines/policy.json';
import { Save } from '../save';
import { adaptLines } from './adapt';
import { LineMemory, fesihOf, type StreamOpt } from './memory';
import { condOk, eligible, indexLines, pickLine } from './pick';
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
export const BOOK = indexLines(lines);
/** Bütün satırlar (kaynak sırasıyla; banter çiftleri gibi tetik taraması için). */
export const ALL_LINES: readonly Line[] = lines;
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
export const LINES = new LineMemory(() => Save.lines);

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
    week: Save.weekNo(),
    tries: f.today + 1,
    fesihToday: f.today,
    ...(last ? { lastDeath: last } : {}),
    deathStreak: last && tags?.has(last) ? f.streak : 0,
  };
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
