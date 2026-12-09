/**
 * Tutanak (UIScene `showOver`) kâğıdının dikey yerleşimi; saf, birim testli (`result-fit.test.ts`).
 *
 * Kâğıt = içerik (üst boşluk dahil `content` px) + düğme bloğu (`RESULT_FOOT`). İçerik ekrana sığmazsa (kısa yatay PC
 * 960×540, Cuma tutanağında 3 yeni hedef) kâğıt kullanılabilir yüksekliğe kısılır, içerik `view` yüksekliğinde bir
 * pencerede kaydırılır; düğmeler her zaman kâğıdın altında, alt güvenli alanın üstünde kalır (F4C hatası:
 * birincil düğme y≈1116'ya itiliyordu, fareyle tıklanamıyordu).
 */
/** düğme bloğu: birincil 52 px (merkez bh − 98), ikincil 44 px (merkez bh − 38), alt boşluk 16 px */
export const RESULT_FOOT = 132;
/** ekran kenarı ile kâğıt arası en az boşluk (güvenli alanın içinde) */
export const RESULT_MARGIN = 12;
/** ekran ne kadar kısa olursa olsun içerik penceresi en az bu kadar (birkaç satır okunur) */
export const RESULT_MIN_VIEW = 60;

export interface ResultFit {
  /** kâğıdın üst kenarı (mantıksal px) */
  top: number;
  /** kâğıt yüksekliği */
  bh: number;
  /** içerik penceresi yüksekliği (kâğıt üstünden düğme bloğuna) */
  view: number;
  /** en çok kaydırma (0: içerik sığdı, kaydırma yok) */
  scroll: number;
  /** birincil düğme merkezi / ikincil düğmenin alt kenarı (test ve isabet kontrolü için) */
  mainY: number;
  bottom: number;
}

/** `foot`: düğme bloğu yüksekliği (varsayılan `RESULT_FOOT`; Hikâye finali şart satırlarıyla uzar, F4E). */
export function resultFit(
  H: number,
  safeTop: number,
  safeBottom: number,
  content: number,
  foot = RESULT_FOOT,
): ResultFit {
  const avail = Math.max(foot + RESULT_MIN_VIEW, H - safeTop - safeBottom - 2 * RESULT_MARGIN);
  const bh = Math.min(content + foot, avail);
  const minTop = RESULT_MARGIN + safeTop,
    maxTop = Math.max(minTop, H - safeBottom - RESULT_MARGIN - bh);
  const top = Math.round(Math.min(maxTop, Math.max(minTop, (H - bh) / 2)));
  const view = bh - foot;
  return {
    top,
    bh,
    view,
    scroll: Math.max(0, content - view),
    mainY: top + bh - 98,
    bottom: top + bh - 16,
  };
}
