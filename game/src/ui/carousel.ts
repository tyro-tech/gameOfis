/**
 * Karakter carousel'inin saf sayfa matematiği (Phaser'sız, birim testli; docs/ux/opening-and-character-select.md §3.3).
 * Sürükleme parmağı 1:1 izler; bırakınca sayfanın %18'i ya da hızlı fiske (>0,35 px/ms) bir sonraki sayfaya geçer.
 * Uçlarda lastik etkisi (×0,35).
 */
export const SNAP_DIST = 0.18;
export const SNAP_VEL = 0.35;
export const RUBBER = 0.35;

/** Bırakınca gidilecek sayfa. dx: sürükleme (sağa +), vx: hız px/ms (sağa +), page: sayfa aralığı px. */
export function snapTarget(index: number, count: number, dx: number, vx: number, page: number) {
  let t = index;
  if (dx < -page * SNAP_DIST || vx < -SNAP_VEL) t = index + 1;
  else if (dx > page * SNAP_DIST || vx > SNAP_VEL) t = index - 1;
  return Math.max(0, Math.min(count - 1, t));
}

/** Sürüklerken görünen kayma: ilk sayfada sağa, son sayfada sola çekince lastik. */
export function rubber(dx: number, index: number, count: number) {
  if ((index === 0 && dx > 0) || (index === count - 1 && dx < 0)) return dx * RUBBER;
  return dx;
}

/** Son birkaç noktadan hız (px/ms); noktalar [x, zaman ms], en çok `win` ms geriye bakılır. */
export function velocity(pts: [number, number][], win = 90) {
  if (pts.length < 2) return 0;
  const last = pts[pts.length - 1];
  let first = pts[pts.length - 2];
  for (let i = pts.length - 2; i >= 0 && last[1] - pts[i][1] <= win; i--) first = pts[i];
  const dt = last[1] - first[1];
  return dt > 0 ? (last[0] - first[0]) / dt : 0;
}

/** Açılışta ortaya gelecek sayfa: kayıtlı son seçim oynanabilir ve açıksa o, yoksa ilk açık sayfa. */
export function startIndex<T extends string>(ids: T[], last: string | null, open: (id: T) => boolean) {
  const i = last ? ids.indexOf(last as T) : -1;
  if (i >= 0 && open(ids[i])) return i;
  const j = ids.findIndex(open);
  return j >= 0 ? j : 0;
}
