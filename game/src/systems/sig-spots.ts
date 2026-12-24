/**
 * İmza silahı ikinci dalga, yere konan desenler (Cenk 2026-12-25; `docs/design/2026-12-18-signature-weapons.md` §2).
 * Saf: Phaser ve sahne yok; sahne tarafı `systems/sig-place.ts`, sayılar `modes.json aims` (`by: 'promise'` / `'sign'`).
 */
export interface Spot {
  x: number;
  y: number;
}
const fin = (v: number) => (Number.isFinite(v) ? v : 0);

/**
 * Gecikmeli sözün yeri: düşman (`x, y`) `vx, vy` hızıyla `T` sn yürürse vardığı nokta. Kahramana (`hx, hy`) `min` px'ten
 * yakın olmaz: yol o çembere girerse giriş noktasında durur; zaten içerideyse aynı yönde çembere itilir (tam üstündeyse
 * sağa). Bozuk hız 0 sayılır.
 */
export function leadSpot(
  x: number,
  y: number,
  vx: number,
  vy: number,
  T: number,
  hx: number,
  hy: number,
  min: number,
): Spot {
  const dx = x - hx,
    dy = y - hy,
    d = Math.hypot(dx, dy);
  if (d <= min) return d > 1e-6 ? { x: hx + (dx / d) * min, y: hy + (dy / d) * min } : { x: hx + min, y: hy };
  const mx = fin(vx) * Math.max(0, fin(T)),
    my = fin(vy) * Math.max(0, fin(T)),
    a = mx * mx + my * my,
    b = dx * mx + dy * my,
    q = b * b - a * (d * d - min * min);
  // |d + m·u| = min denkleminin ilk kökü (0..1): çembere giriş
  let u = 1;
  if (a > 1e-9 && b < 0 && q >= 0) u = Math.min(1, Math.max(0, (-b - Math.sqrt(q)) / a));
  return { x: x + mx * u, y: y + my * u };
}

/** Noktanın (`px, py`) `a`–`b` doğru parçasına uzaklığı. */
export function segDist(px: number, py: number, a: Spot, b: Spot): number {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    L2 = dx * dx + dy * dy,
    u = L2 > 1e-9 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / L2)) : 0;
  return Math.hypot(px - a.x - dx * u, py - a.y - dy * u);
}

/**
 * Buraya levha dikilir mi: duran bir levhaya `gap` px'ten yakınsa hayır; alanındaysa (`R`) ve o levha zaten düşman
 * görüyorsa (`busy`) hayır.
 */
export function signFits<S extends Spot>(
  at: Spot,
  signs: readonly S[],
  R: number,
  gap: number,
  busy: (s: S) => boolean,
): boolean {
  for (const s of signs) {
    const d = Math.hypot(s.x - at.x, s.y - at.y);
    if (d < gap || (d < R && busy(s))) return false;
  }
  return true;
}

/** Sessizlik hattı kurulan levha çiftleri: aralığı en çok `max` px (0 = hat yok). */
export function links<S extends Spot>(signs: readonly S[], max: number): [S, S][] {
  const out: [S, S][] = [];
  if (!(max > 0)) return out;
  for (let i = 0; i < signs.length; i++)
    for (let j = i + 1; j < signs.length; j++)
      if (Math.hypot(signs[i].x - signs[j].x, signs[i].y - signs[j].y) <= max) out.push([signs[i], signs[j]]);
  return out;
}
