import REG_ from '../../data/lines/ids.json';
import { legacyLineId } from '../gen';
import type { Line } from './types';

/**
 * Satır kimlik defteri (`data/lines/ids.json`; ADR 0017 eki, F3). Eski kimlik metnin özetiydi (`hash(text)`): bir
 * virgül düzeltilince satır "yeni" olur, günler arası hafıza kaybolurdu. Defter her grubun satırlarının özetini sırayla
 * tutar; kalıcı id = grup + '.' + (sıra + 1), ör. `quip.pinar.hurt@mail.2`. Böylece defter aynı zamanda
 * **eski id → yeni id eşleme tablosudur** (kayıt göçü `save-migrate.ts` 2 → 3 ve `gen.lineId` bunu kullanır).
 *
 * Kurallar: id asla yeniden kullanılmaz. Metin düzeltilince deftere yeni özet aynı yere yazılır (id kalır); satır
 * silinince yeri `null` olur; yeni satır grubun sonuna eklenir. Defteri elle değil `npm run game:lines-ids` günceller;
 * `ids.test.ts` eksik/fazla kaydı kırmızı gösterir.
 */
export type Registry = Record<string, (string | null)[]>;
export const REGISTRY = REG_ as Registry;

/** Adaptörün kimliksiz satırı: karşılıkları (`then`) nesne olarak. */
export interface RawLine extends Omit<Line, 'id' | 'then'> {
  then?: RawLine[];
}

/** Grup → sıradaki özetler (aynı grupta aynı metin iki kez varsa ikisi de). */
function groupHashes(raw: readonly RawLine[]) {
  const g = new Map<string, string[]>();
  for (const r of raw) (g.get(r.group) ?? g.set(r.group, []).get(r.group)!).push(legacyLineId(r.text));
  return g;
}

/** Kimlik ver: n'inci kez görülen özet, defterde o grubun n'inci aynı özetli yerini alır. Defterde yoksa `grup#özet`. */
export function assignIds(raw: readonly RawLine[], reg: Registry = REGISTRY): Line[] {
  const used = new Map<string, Set<number>>(),
    ids = new Map<RawLine, string>();
  for (const r of raw) {
    const h = legacyLineId(r.text),
      slots = reg[r.group] ?? [],
      u = used.get(r.group) ?? used.set(r.group, new Set()).get(r.group)!;
    let i = -1;
    for (let k = 0; k < slots.length; k++)
      if (slots[k] === h && !u.has(k)) {
        i = k;
        break;
      }
    if (i >= 0) u.add(i);
    ids.set(r, i >= 0 ? `${r.group}.${i + 1}` : `${r.group}#${h}`);
  }
  return raw.map((r) => {
    const { then, ...rest } = r,
      l: Line = { ...rest, id: ids.get(r)! };
    if (then?.length) l.then = then.map((t) => ids.get(t) ?? `${t.group}#${legacyLineId(t.text)}`);
    return l;
  });
}

/** Defter sorunları: kimliksiz satır (deftere yazılmamış) ve sahipsiz kayıt (silinmiş/düzeltilmiş ama defter eski). */
export function registryProblems(raw: readonly RawLine[], reg: Registry = REGISTRY): string[] {
  const out: string[] = [],
    g = groupHashes(raw);
  for (const [group, hs] of g) {
    const slots = [...(reg[group] ?? [])];
    for (const h of hs) {
      const i = slots.indexOf(h);
      if (i < 0) out.push(`${group}: defterde yok (${h})`);
      else slots[i] = null;
    }
    slots.forEach((h, i) => h !== null && out.push(`${group}.${i + 1}: satırı yok (${h})`));
  }
  for (const [group, slots] of Object.entries(reg))
    if (!g.has(group)) slots.forEach((h, i) => h !== null && out.push(`${group}.${i + 1}: grubu yok`));
  return out;
}

/**
 * Defteri güncelle (saf; yazmayı araç yapar). Grupta eşleşmeyen eski kayıt sayısı yeni satır sayısına eşitse metin
 * düzeltmesi sayılır ve sırayla aynı yere yazılır (id korunur); değilse eski kayıtlar `null`, yeniler sona eklenir.
 */
export function updateRegistry(raw: readonly RawLine[], reg: Registry = REGISTRY): Registry {
  const out: Registry = {},
    g = groupHashes(raw);
  for (const [group, hs] of g) {
    const slots = [...(reg[group] ?? [])],
      free = slots.map((h) => h !== null),
      missing: string[] = [];
    for (const h of hs) {
      const i = slots.findIndex((x, k) => x === h && free[k]);
      if (i >= 0) free[i] = false;
      else missing.push(h);
    }
    const orphans = free.flatMap((f, i) => (f ? [i] : []));
    if (orphans.length === missing.length) orphans.forEach((i, k) => (slots[i] = missing[k]));
    else {
      for (const i of orphans) slots[i] = null;
      slots.push(...missing);
    }
    out[group] = slots;
  }
  for (const [group, slots] of Object.entries(reg)) if (!g.has(group)) out[group] = slots.map(() => null);
  return out;
}
