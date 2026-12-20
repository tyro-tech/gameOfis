/**
 * HUD boss çubuğunun hangi boss'u gösterdiği (saf; Phaser yok). Sahada birden çok boss varsa (Survivor/Mülakat'ta 3'e
 * dek) çubuk oyuncunun son vurduğu boss'u izler; hiç vurulmadıysa ya da son vurulan öldüyse en yakın yaşayanı.
 *
 * Zıplama koruması (kare kare boss'tan boss'a geçmesin):
 * - Alan silahı iki boss'a birden işlerken: gösterilen boss son `HOLD_S` sn içinde vurulduysa çubuk yerinde kalır;
 *   yeni boss'a geçiş, gösterilen boss `HOLD_S` sn vurulmayınca olur.
 * - En yakına göre seçimde: gösterilen boss en yakının `NEAR_KEEP` katı mesafedeyse yerinde kalır.
 * Tek boss'ta her zaman o boss (eski davranış).
 */

/** gösterilen boss bu kadar sn içinde vurulduysa çubuk başka vurulan boss'a hemen geçmez (UI ayarı, denge değil) */
export const HOLD_S = 0.6;
/** en yakına göre seçimde gösterilen boss, en yakının bu katı mesafeye dek korunur (UI ayarı, denge değil) */
export const NEAR_KEEP = 1.2;

export interface BossLike {
  x: number;
  y: number;
  hp: number;
  dead?: boolean;
  /** son isabet anı (run süresi, sn); hiç vurulmadıysa yok */
  hitAt?: number;
}

const up = (e: BossLike | undefined | null): e is BossLike =>
  !!e && !e.dead && e.hp > 0 && Number.isFinite(e.x) && Number.isFinite(e.y);

/**
 * @param bosses çubukta gösterilebilecekler (ölüler ayıklanır)
 * @param lastHit oyuncunun en son vurduğu boss (ölmüş olabilir)
 * @param prev çubuğun bir önceki karede gösterdiği boss
 * @param now run süresi (sn; `hitAt` ile aynı saat)
 * @param px oyuncu konumu
 */
export function pickBossTarget<T extends BossLike>(
  bosses: readonly T[],
  lastHit: T | undefined | null,
  prev: T | undefined | null,
  now: number,
  px: number,
  py: number,
): T | undefined {
  const alive = bosses.filter(up);
  if (alive.length <= 1) return alive[0];
  const prevOk = up(prev) && alive.includes(prev);
  if (up(lastHit) && alive.includes(lastHit)) {
    if (prevOk && prev !== lastHit && prev.hitAt != null && now - prev.hitAt < HOLD_S) return prev;
    return lastHit;
  }
  const d2 = (e: BossLike) => (e.x - px) ** 2 + (e.y - py) ** 2;
  let near = alive[0];
  for (const e of alive) if (d2(e) < d2(near)) near = e;
  if (prevOk && prev !== near && d2(prev) <= d2(near) * NEAR_KEEP * NEAR_KEEP) return prev;
  return near;
}
