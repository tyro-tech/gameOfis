import { freshPick } from '../gen';
import type { Cond, Line, LineMem, PickCtx, Range } from './types';

/**
 * Tek saf seçici (ADR 0017 §2). Sıra: kanal + konuşmacı + tetik (önceden indeksli) → `when` koşulları → `once` ve
 * `cd` → hafıza yasakları (`block`, `ban`) → en yüksek `pri` bandı (boşsa bir alt bant; `soft` bantta zarla, D2) →
 * önceki mesailerde söylenmemişler (`past`) → süzgeç (`gate`) → bant içinde `freshPick` (ağırlık × tazelik, bir önceki
 * gelmez). Aynı girdi → aynı satır: rastgelelik tek sayı `r` ([0,1); çağıran katman tohumundan çeker; yumuşak bant
 * zarı da bu sayıdan bölünerek çıkar). Math.random yok, Phaser yok, kayıt yok; hafızayı çağıran verir ve yazar
 * (`memory.ts`).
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
  const src: (readonly Line[])[] = [],
    out: Line[] = [];
  for (const [ch, on] of [[x.ch, x.on] as const, ...(x.also ?? [])]) {
    src.push(ix.by.get(indexKey(ch, x.who, on)) ?? []);
    if (x.who !== '*') src.push(ix.by.get(indexKey(ch, '*', on)) ?? []);
  }
  for (const L of src)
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

/**
 * Hafıza yasakları: `block` hep; `ban` recent'in ilk n'i (0–1 ise aday sayısının payı), ama aday hiç kalmayacaksa
 * en eski söylenen aday kalır (akış birden çok havuzu paylaşabilir: Murat'ın türleri; D2).
 */
export function unbanned(c: readonly Line[], mem: LineMem): Line[] {
  let out = mem.block?.size ? c.filter((l) => !mem.block!.has(l.id)) : [...c];
  const b = mem.ban ?? 0,
    R = mem.recent;
  if (b > 0 && out.length > 1 && R?.length) {
    const n = b < 1 ? Math.max(1, Math.floor(out.length * b)) : b,
      ban = new Set(R.slice(0, n)),
      kept = out.filter((l) => !ban.has(l.id));
    if (kept.length) out = kept;
    else {
      const age = (l: Line) => R.indexOf(l.id),
        old = Math.max(...out.map(age));
      out = out.filter((l) => age(l) === old);
    }
  }
  return out;
}

/** Bantlar: öncelik büyükten küçüğe. */
export function bands(c: readonly Line[]): Line[][] {
  const m = new Map<number, Line[]>();
  for (const l of c) (m.get(l.pri ?? 0) ?? m.set(l.pri ?? 0, []).get(l.pri ?? 0)!).push(l);
  return [...m.keys()].sort((a, b) => b - a).map((k) => m.get(k)!);
}

/** Önceki mesailerde söylenmemişler; hepsi söylenmişse en eskiler. */
function unpast(B: readonly Line[], past: ReadonlyMap<string, number> | undefined): readonly Line[] {
  if (!past?.size || B.length <= 1) return B;
  const nv = B.filter((l) => !past.has(l.id));
  if (nv.length) return nv;
  const age = (l: Line) => past.get(l.id) ?? 0,
    old = Math.max(...B.map(age));
  return B.filter((l) => age(l) === old);
}

/** Satır seç; aday yoksa null (çağıran susar ya da kanalın nötr metnini kullanır). r: [0,1). */
export function pickLine(ix: LineIndex, x: PickCtx, mem: LineMem, r: number): Line | null {
  const B = bands(unbanned(eligible(ix, x, mem), mem));
  if (!B.length) return null;
  const fresh = (l: Line) => !mem.past?.has(l.id);
  let i = 0;
  for (; i < B.length - 1; i++) {
    // bandın hepsi önceki mesailerde söylenmiş, altta söylenmemiş var: alt bant
    if (mem.past?.size && !B[i].some(fresh) && B.slice(i + 1).some((b) => b.some(fresh))) continue;
    const soft = Math.max(...B[i].map((l) => l.soft ?? 1));
    if (soft >= 1) break;
    if (r < soft) {
      r /= soft;
      break;
    }
    r = (r - soft) / (1 - soft);
  }
  let c = unpast(B[i], mem.past);
  if (mem.gate && c.length > 1) {
    const g = mem.gate(c);
    if (g.length) c = g;
  }
  return freshPick(
    c,
    (l) => l.id,
    (l) => l.w ?? 1,
    mem.recent ?? [],
    Math.min(r, 1 - Number.EPSILON),
  );
}
