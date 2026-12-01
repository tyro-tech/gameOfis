/**
 * Departman etiketleri (R7, docs/design/gdd.md "Departman etiketleri"): her silah/evrim 1–2 etiket taşır
 * (`wd.json` → `tags`), etiketin adı ve rengi `tags.json`'da. Pasifler etiket almaz.
 * Saf modül: sahne, RNG ya da kayıt bilmez. R9 (aynı etiketten silah eşleşmesi) bu API'yi kullanacak.
 */
import { WD } from '../data';
import TAGS_ from '../data/tags.json';

export type TagId = 'kirtasiye' | 'dijital' | 'ikram' | 'ag' | 'idari';
export interface TagDef {
  /** oyunda görünen ad ("Kırtasiye") */
  name: string;
  /** `#rrggbb`, ana paletten */
  color: string;
}

/** etiket id → ad + renk */
export const TAGS = TAGS_ as Record<TagId, TagDef>;
/** tanımlı etiket id'leri, `tags.json` sırasıyla */
export const TAG_IDS = Object.keys(TAGS) as TagId[];

// Weapon tipine `tags` henüz eklenmedi (data/index.ts başka işte açık); alanı burada okuyoruz.
interface Tagged {
  tags?: string[];
}

/** silahın/evrimin etiketleri; bilinmeyen silah ya da etiketsiz giriş → [] */
export function tagsOf(weaponId: string): TagId[] {
  const w = (WD as Record<string, Tagged | undefined>)[weaponId];
  const t = w?.tags;
  return Array.isArray(t) ? (t.filter((x) => x in TAGS) as TagId[]) : [];
}

/** etiket başına silah sayısı (her silah bir etiketi en fazla bir kez sayar); sayısı 0 olan etiket yazılmaz */
export function tagCounts(weaponIds: readonly string[]): Partial<Record<TagId, number>> {
  const out: Partial<Record<TagId, number>> = {};
  for (const id of new Set(weaponIds)) {
    for (const t of new Set(tagsOf(id))) out[t] = (out[t] ?? 0) + 1;
  }
  return out;
}

/** en az `min` silahta ortak olan etiketler, `tags.json` sırasıyla */
export function pairedTags(weaponIds: readonly string[], min = 2): TagId[] {
  const c = tagCounts(weaponIds);
  return TAG_IDS.filter((t) => (c[t] ?? 0) >= min);
}
