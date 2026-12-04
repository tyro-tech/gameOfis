import { freshPick } from '../gen';
import type { Cond, Line, LineMem, PickCtx, Range } from './types';

/**
 * Tek saf seçici (ADR 0017 §2). Sıra: kanal + konuşmacı + tetik (önceden indeksli) → `when` koşulları → `once` ve
 * `cd` → en yüksek `pri` bandı (boşsa bir alt bant) → bant içinde `freshPick` (ağırlık × tazelik, bir önceki gelmez).
 * Aynı girdi → aynı satır: rastgelelik tek sayı `r` ([0,1); çağıran katman tohumundan çeker). Math.random yok,
 * Phaser yok, kayıt yok; hafızayı çağıran verir ve yazar.
 */

/** İndeks: `kanal|konuşmacı|tetik` → satırlar (kaynak sırası korunur; sıcak döngüde ayırma yok). */
export interface LineIndex {
  by: ReadonlyMap<string, readonly Line[]>;
  id: ReadonlyMap<string, Line>;
}
export const indexKey = (ch: string, who: string, on: string) => `${ch}|${who}|${on}`;

export function indexLines(lines: readonly Line[]): LineIndex {
  const by = new Map<string, Line[]>(),
    id = new Map<string, Line>();
  for (const l of lines) {
    const k = indexKey(l.ch, l.who, l.on);
    (by.get(k) ?? by.set(k, []).get(k)!).push(l);
    if (!id.has(l.id)) id.set(l.id, l);
  }
  return { by, id };
}

const inRange = (v: number | undefined, r: Range | undefined) =>
  r === undefined ||
  (v !== undefined && Number.isFinite(v) && v >= (r.min ?? -Infinity) && v <= (r.max ?? Infinity));
const oneOf = (v: string | undefined, L: readonly string[] | undefined) =>
  L === undefined || (v !== undefined && L.includes(v));

/** Bağlam etiketi eşleşmesi (`!x`: x yokken). */
export const tagOk = (t: string, tags: ReadonlySet<string> | undefined) =>
  t.startsWith('!') ? !tags?.has(t.slice(1)) : !!tags?.has(t);

/** Koşulların hepsi sağlanıyor mu. Bağlamda olmayan alan istenmişse hayır. */
export function condOk(c: Cond | undefined, x: PickCtx, mem: LineMem = {}): boolean {
  if (!c) return true;
  if (!oneOf(x.mode, c.mode) || !oneOf(x.persona, c.persona)) return false;
  if (!inRange(x.tour, c.tour) || !inRange(x.week, c.week) || !inRange(x.day, c.day)) return false;
  if (!inRange(x.fesih, c.fesih) || !inRange(x.fesihToday, c.fesihToday)) return false;
  if (c.rel) for (const [k, r] of Object.entries(c.rel)) if (!inRange(x.rel?.[k], r)) return false;
  if (!oneOf(x.lastDeath, c.lastDeath) || !oneOf(x.lastBoss, c.lastBoss)) return false;
  if (c.seen?.some((id) => !mem.seen?.has(id))) return false;
  if (c.notSeen?.some((id) => mem.seen?.has(id))) return false;
  if (c.flag?.some((f) => !x.flags?.has(f))) return false;
  if (c.tags?.some((t) => !tagOk(t, x.tags))) return false;
  return true;
}

/** Aday satırlar: tetik eşleşen (konuşmacıya özel, sonra `*`), koşulu tutan, `once`/`cd` dışı. Kaynak sırasıyla. */
export function eligible(ix: LineIndex, x: PickCtx, mem: LineMem = {}): Line[] {
  const own = ix.by.get(indexKey(x.ch, x.who, x.on)) ?? [],
    any = x.who === '*' ? [] : (ix.by.get(indexKey(x.ch, '*', x.on)) ?? []),
    out: Line[] = [];
  for (const L of [own, any])
    for (const l of L) {
      if (l.once && mem.seen?.has(l.id)) continue;
      if (l.cd !== undefined && x.now !== undefined) {
        const at = mem.at?.[l.id];
        if (at !== undefined && x.now - at < l.cd) continue;
      }
      if (condOk(l.when, x, mem)) out.push(l);
    }
  return out;
}

/** En yüksek öncelik bandı (aday listesinden; boşsa boş). */
export function topBand(c: readonly Line[]): Line[] {
  if (!c.length) return [];
  const top = Math.max(...c.map((l) => l.pri ?? 0));
  return c.filter((l) => (l.pri ?? 0) === top);
}

/** Satır seç; aday yoksa null (çağıran susar ya da kanalın nötr metnini kullanır). r: [0,1). */
export function pickLine(ix: LineIndex, x: PickCtx, mem: LineMem, r: number): Line | null {
  const band = topBand(eligible(ix, x, mem));
  if (!band.length) return null;
  return freshPick(
    band,
    (l) => l.id,
    (l) => l.w ?? 1,
    mem.recent ?? [],
    r,
  );
}
