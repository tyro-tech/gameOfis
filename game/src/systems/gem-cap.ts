/**
 * Gem tavanı ve taşma gem'i (Cenk 2026-12-20, VS mekaniği; yalnız Mülakat: `loot.json rules.iv.gemCap`). Saf: Phaser
 * yok, zar yok. Birim testi `gem-cap.test.ts`.
 *
 * Yerde toplanmamış gem sayısı tavana ulaşınca yeni düşen gem sahneye çıkmaz; değeri sahadaki tek taşma gem'ine eklenir.
 * Taşma gem'i yoksa ilk taşmada o gem'in yerinde (son devrilen düşman) doğar. Toplanınca birikmiş değerin hepsini
 * verir; sonra yeniden taşma olursa yeniden doğar. Değer birebir korunur (yalnız yer değişir). Tavan yoksa (Hikâye,
 * Fazla Mesai, Vaka, eğitim) her gem bugünkü gibi yere düşer.
 */

/** Yeni gem'in yolu: `floor` yere (bugünkü), `add` taşma gem'ine eklenir, `spawn` taşma gem'i olarak doğar. */
export type GemRoute = 'floor' | 'add' | 'spawn';

/**
 * `live`: yerde toplanmamış sıradan gem sayısı (taşma gem'i hariç). `cap`: tavan (yok, 0 ya da bozuk → tavan yok).
 * `hasOvf`: sahada toplanmamış taşma gem'i var mı.
 */
export function routeGem(live: number, cap: number | null | undefined, hasOvf: boolean): GemRoute {
  if (!(typeof cap === 'number' && cap > 0) || !(live >= 0)) return 'floor';
  if (live < cap) return 'floor';
  return hasOvf ? 'add' : 'spawn';
}

/** Yerdeki sıradan gem sayısı: toplanmamış ve taşma gem'i olmayanlar. */
export function liveGems(gems: readonly { got?: boolean; ovf?: boolean }[]): number {
  let n = 0;
  for (const g of gems) if (!g.got && !g.ovf) n++;
  return n;
}
