/**
 * Survivor mekânı (survivor-mode.md §5, `survivor.json venues`): run'ın hangi katta geçtiği. Saf modül.
 * `open: true` olan mekân seçilebilir; `map` kat planı profilidir (`office-rooms.json maps`), yoksa modun haritası.
 * Seçim kayıtta (`SaveData.venue`), run başında GameScene `venue` alanına kilitlenir; herkes oradan okur.
 */
import { ACH, SURVIVOR, type SurvivorData } from '../data';
import { hm } from './interview';
import type { SaveData } from './save';

/** seçilebilir mekânlar, veri sırasıyla */
export const VENUES: string[] = Object.keys(SURVIVOR.venues).filter((id) => SURVIVOR.venues[id].open);

const known = (id: unknown): id is string => typeof id === 'string' && VENUES.includes(id);

/** kayıttaki seçim; yoksa, bozuksa ya da mekân kapandıysa varsayılan */
export const pickVenue = (sv: Pick<SaveData, 'venue'>): string =>
  known(sv.venue) ? sv.venue : SURVIVOR.venue;

/** seçimi kayda yazar (varsayılan alan tutmaz); geçerli id'yi döner */
export function setVenue(sv: Pick<SaveData, 'venue'>, id: string): string {
  if (known(id) && id !== SURVIVOR.venue) sv.venue = id;
  else delete sv.venue;
  return pickVenue(sv);
}

/**
 * Run'ın mekânı. Mülakat değilse ya da Günün Vakası'ysa hep varsayılan (Vaka skoru aynı katta karşılaştırılır);
 * devam edilen run kendi mekânında sürer. `?test&venue=<id>` yalnız testte seçimi ezer (kapalı mekânı da açar).
 */
export function runVenue(
  sv: Pick<SaveData, 'venue'>,
  o: { iv: boolean; daily?: boolean; snap?: string | null; search?: string },
): string {
  if (!o.iv || o.daily) return SURVIVOR.venue;
  if (known(o.snap)) return o.snap;
  const q = o.search ?? '',
    forced = /[?&]test\b/.test(q) ? /[?&]venue=([a-z]+)/.exec(q)?.[1] : undefined;
  return forced && SURVIVOR.venues[forced] ? forced : pickVenue(sv);
}

/** mekânın adı (`goals.json survivor.stages`) */
export const venueName = (id: string): string => ACH.stages[id] ?? id;

/** kat etiketi, mülakat kartının üst satırından (`unvan · KAT · mülakatçı`): "KAT 24", "KAT -3", "ÇATI" */
export const venueFloor = (id: string): string => SURVIVOR.venues[id]?.top.split(' · ')[1] ?? venueName(id);

/** HUD'da saatin altındaki kısa hâli: "24. KAT", "-3. KAT"; numarasız kat aynen */
export const venueHud = (id: string): string => venueFloor(id).replace(/^KAT (-?\d+)$/, '$1. KAT');

/** mekânın kat planı; haritasız run'a (Hikâye, FM: `map` null) dokunmaz */
export const venueMap = (id: string, map: string | null): string | null =>
  map ? (SURVIVOR.venues[id]?.map ?? map) : null;

/**
 * Mekânın Mülakat verisi: `mix.rows` saat satırının ana tiplerini değiştirir; saat, sayı, aralık, nefes, imza olay ve
 * boss sırası aynı kalır. Karışımı olmayan mekânda (Açık Ofis) verinin kendisi döner.
 */
export function venueData(id: string, S: SurvivorData = SURVIVOR): SurvivorData {
  const rows = S.venues[id]?.mix?.rows;
  return rows ? { ...S, rows: S.rows.map((r) => (rows[r.at] ? { ...r, types: rows[r.at] } : r)) } : S;
}

/** Günün tip ağırlığı × mekânınki (`mix.ew`); mekân ağırlığı yoksa günün nesnesi aynen. */
export function venueEw(id: string, ew: Record<string, number>): Record<string, number> {
  const w = SURVIVOR.venues[id]?.mix?.ew;
  if (!w) return ew;
  const out = { ...ew };
  for (const k in w) out[k] = (ew[k] ?? 1) * w[k];
  return out;
}

/** Akın dışındaki çarpanlar */
const CALM = { spawn: 1, food: 1 };

/** Mekân akını (`rush`): `t` (oyun sn) akın saatindeyse doğuş ve çay/simit çarpanı, değilse 1. */
export function venueRush(
  id: string,
  t: number,
  S: Pick<SurvivorData, 'venues'> = SURVIVOR,
): { spawn: number; food: number } {
  const r = S.venues[id]?.rush;
  return r && t >= hm(r.from) && t < hm(r.to) ? r : CALM;
}
