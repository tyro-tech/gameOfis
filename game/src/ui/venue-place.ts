/** Kart aralığı (px) */
export const VENUE_GAP = 8;
const MIN = 124,
  MAX = 184;

/**
 * Mekân sayfasının ızgarası (saf): `room` listenin en çok eni, `n` kart. Telefonda iki, geniş ekranda en çok dört sütun;
 * kart 124–184 px, resim kart eninin ~%56'sı. Satırlar sığmazsa sayfa kayar (`ui/venue-sheet.ts`).
 */
export function venueCols(room: number, n: number) {
  const fit = Math.floor((room + VENUE_GAP) / (MIN + VENUE_GAP)),
    cols = Math.max(1, Math.min(4, n, fit)),
    cardW = Math.min(MAX, Math.floor((room + VENUE_GAP) / cols) - VENUE_GAP);
  return { cols, cardW, thumbH: Math.round(cardW * 0.56) };
}
