/**
 * Faz 3 madde kapıları (plan `docs/production/2026-12-02-faz3-plan.md` adım 0, toplantı kararı 1 "önce bayrak").
 * `faz3.json` (R20 + R17) canlıda açık; yeni madde ona bağlansaydı doğrudan canlıya çıkardı. Bu yüzden her madde kendi
 * JSON'unda kendi `approved` bayrağını taşır: R16 `goals.json`, R18 `tadil.json`, R19 `contract.json`, R21
 * `daily.json` (Vaka modu), R22 `dark.json`. Saf modül (Vitest `faz3-items.test.ts`).
 *
 * Kural: madde açık = Faz 3 ana bayrağı (`faz3.json`) VE maddenin onayı; ya da yerel test kancası `?f3=<id>[,<id>]`
 * (`?f3=all` hepsi). `?faz3` maddeleri açmaz (eski headless testler bugünkü gibi kalır).
 *
 * Sahneye giden her madde etkisi buradaki iki kapıdan geçer, kapalıyken boş döner: terfi kartı `f3Loadout` (Loadout
 * alanları; bugün R18 izin listesi), run sonucu `f3Run` (RunResult alanları; R19 sözleşme ve R21 Vaka buraya bağlanır).
 * Kapı testi: her madde kapalıyken `rollOptions` çıktısı (RNG dahil) ve `payout` bugünküyle aynı.
 */
import {
  F3_CONTRACT,
  F3_DAILY,
  F3_DARK,
  F3_GOALS,
  F3_TADIL,
  FAZ3,
  type F3ItemData,
  type Faz3Data,
  type TadilData,
} from '../data';
import type { RunResult } from './meta';
import { NO_CONTRACT, contractLoadout, type ContractFx } from './contract';

/** Faz 3 maddeleri: R16 hedefler, R18 Tadil (kalan silahlar), R19 sözleşme, R21 Vaka, R22 Işıklar */
export type F3Item = 'goals' | 'tadil' | 'contract' | 'daily' | 'dark';
export const F3_ITEMS: Record<F3Item, F3ItemData> = {
  goals: F3_GOALS,
  tadil: F3_TADIL,
  contract: F3_CONTRACT,
  daily: F3_DAILY,
  dark: F3_DARK,
};
export const F3_ITEM_IDS = Object.keys(F3_ITEMS) as F3Item[];

/** `?f3=goals,tadil` ya da `?f3=all`: onaysız maddeyi yerel testte açar. */
export function f3Hook(search: string, id: F3Item): boolean {
  const m = /[?&]f3=([^&#]*)/.exec(search);
  if (!m) return false;
  const ids = decodeURIComponent(m[1]).split(',');
  return ids.includes(id) || ids.includes('all');
}
/** Madde açık mı: ana bayrak + madde onayı, ya da yerel kanca. */
export function itemOn(
  id: F3Item,
  search = '',
  items: Record<F3Item, F3ItemData> = F3_ITEMS,
  master: Pick<Faz3Data, 'approved'> = FAZ3,
): boolean {
  return (master.approved === true && items[id].approved === true) || f3Hook(search, id);
}
export type F3Gates = Record<F3Item, boolean>;
/** Bütün madde kapıları (run başında ya da kart çekerken bir kez okunur). */
export function f3Gates(
  search = '',
  items: Record<F3Item, F3ItemData> = F3_ITEMS,
  master: Pick<Faz3Data, 'approved'> = FAZ3,
): F3Gates {
  const g = {} as F3Gates;
  for (const id of F3_ITEM_IDS) g[id] = itemOn(id, search, items, master);
  return g;
}

/**
 * R18 izin listesi: Tadil teklif edilebilecek temel silahlar. Pilot (Faz 2 R10) her zaman; R18 dilimleri yalnız madde
 * açıkken. `wd.json`'da `mods`'u olan ama listede olmayan silaha Tadil gelmez (`progression.pendingMod`).
 */
export function modAllow(gates: Pick<F3Gates, 'tadil'>, d: TadilData = F3_TADIL): ReadonlySet<string> {
  return new Set(gates.tadil ? [...d.pilot, ...d.weapons] : d.pilot);
}
/** Kapı kapalıyken izin listesi (pilot): `pendingMod`'un varsayılanı. */
export const MOD_PILOT: ReadonlySet<string> = modAllow({ tadil: false });

/**
 * Terfi kartına madde katkısı (Loadout alanları). Kapalıyken bugünkü kart akışı. R19: sözleşmenin `maxW` / `pW`'si
 * yalnız madde açıkken (`fx` sahnenin sözleşmesi; Belirsiz Süreli boş katkı).
 */
export const f3Loadout = (g: F3Gates, fx: ContractFx = NO_CONTRACT) => ({
  modAllow: modAllow(g),
  ...(g.contract ? contractLoadout(fx) : {}),
});
/** Run sonucuna madde katkısı (R19 sözleşme; R21 Vaka ayrı gün sonundan geçer: systems/daily-fx.ts). Kapalıyken boş: prim bugünkü. */
export const f3Run = (g: F3Gates, contract?: string | null): Partial<RunResult> =>
  g.contract && contract ? { contract } : {};
