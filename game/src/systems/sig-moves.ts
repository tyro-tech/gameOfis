/**
 * İmza silahı desenleri, ilk dalga (Cenk 2026-12-18 "Önce Timur + Murat"; `docs/design/2026-12-18-signature-weapons.md`
 * §2). Saf: Phaser ve sahne yok; sahne tarafı `systems/sig-fire.ts`. Sayılar `modes.json aims` profilinde (`by:
 * 'counter'` / `by: 'bounce'`, tipler `aim-modes.ts`).
 *
 * - Karşı darbe (Avuç İçi / Tek Ders): değen düşman geri fırlar; uçarken mermidir, çarptığına vurur. Hız doğrusal
 *   azalır (`flingStep`), `fly` sn'de durur.
 * - Seken tepsi (Tepsi Turu / Çay Ocağı): tepsi düz gider, görüş kutusunun kenarından (`bounceStep`) ve değdiği
 *   düşmandan (`reflectOff`) seker; kırılmaz, kaybolmaz.
 */

/** Bozuk vektörde (0, NaN) yön sağ; birim vektör × `spd`. */
export function launchVel(dx: number, dy: number, spd: number): { vx: number; vy: number } {
  const L = Math.hypot(dx, dy);
  if (!(L > 1e-6) || !Number.isFinite(L)) return { vx: spd, vy: 0 };
  return { vx: (dx / L) * spd, vy: (dy / L) * spd };
}

/** Uçuş durumu: çıkış hızı (`vx, vy`), yaş `t`, toplam süre `T`. */
export interface Flight {
  vx: number;
  vy: number;
  t: number;
  T: number;
}

/**
 * Uçuşu `dt` ilerletir (saf; `f.t` yerinde artar). Hız `v0 · (1 − t/T)`: kat edilen yol ortalama hız × süre, `T`'yi
 * aşmaz (dt büyük de olsa toplam yol `v0 · T / 2`). Dönen: bu adımın yer değiştirmesi ve uçuş bitti mi.
 */
export function flingStep(f: Flight, dt: number): { dx: number; dy: number; done: boolean } {
  if (!(dt > 0) || !(f.T > 0)) return { dx: 0, dy: 0, done: !(f.T > 0) || f.t >= f.T };
  const t0 = Math.min(f.t, f.T),
    t1 = Math.min(f.t + dt, f.T),
    k = (1 - t0 / f.T + (1 - t1 / f.T)) / 2,
    s = k * (t1 - t0);
  f.t += dt;
  // kayan nokta payı: 30 × (1/60) toplamı 0,5'in hemen altında kalıp bir adım fazla uçurmasın
  return { dx: f.vx * s, dy: f.vy * s, done: f.t >= f.T - 1e-9 };
}

/** Uçuşun toplam yolu (px): `v0 · T / 2`. */
export const flightLen = (spd: number, T: number) => (spd * T) / 2;

/** Kenar kutusu (dünya px). */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Oyuncu merkezli görüş kutusu, `edge` px içeri (`GameScene.onScreen` ile aynı merkez). */
export const viewBox = (cx: number, cy: number, w: number, h: number, edge: number): Box => ({
  x0: cx - w / 2 + edge,
  y0: cy - h / 2 + edge,
  x1: cx + w / 2 - edge,
  y1: cy + h / 2 - edge,
});

export interface Tray {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** oda fiziği: kahramanla arasında duvar kalan süre (sn; `sig-fire.ts trayWall`) */
  lost?: number;
}

/**
 * Tepsiyi `dt` ilerletir, kutunun kenarından seker (saf; yerinde). Kutu oyuncuyla kaydığı için tepsi dışarıda
 * kalabilir: kenara çekilir, hızı içeri döner. Dönen: bu adımda kenardan sekti mi.
 */
export function bounceStep(t: Tray, b: Box, dt: number): boolean {
  if (dt > 0) {
    t.x += t.vx * dt;
    t.y += t.vy * dt;
  }
  let hit = false;
  if (!(b.x1 > b.x0) || !(b.y1 > b.y0)) return false;
  if (t.x < b.x0) {
    t.x = b.x0;
    if (t.vx < 0) t.vx = -t.vx;
    hit = true;
  } else if (t.x > b.x1) {
    t.x = b.x1;
    if (t.vx > 0) t.vx = -t.vx;
    hit = true;
  }
  if (t.y < b.y0) {
    t.y = b.y0;
    if (t.vy < 0) t.vy = -t.vy;
    hit = true;
  } else if (t.y > b.y1) {
    t.y = b.y1;
    if (t.vy > 0) t.vy = -t.vy;
    hit = true;
  }
  if (!Number.isFinite(t.x) || !Number.isFinite(t.y)) {
    t.x = (b.x0 + b.x1) / 2;
    t.y = (b.y0 + b.y1) / 2;
  }
  return hit;
}

/**
 * Tepsi `(ox, oy)`'deki düşmana değdi: hız normal boyunca aynalanır (yalnız düşmana doğru gidiyorsa; uzaklaşan tepsi
 * ikinci kez dönmez). Hız büyüklüğü korunur. Dönen: sekti mi.
 */
export function reflectOff(t: Tray, ox: number, oy: number): boolean {
  const nx = t.x - ox,
    ny = t.y - oy,
    L = Math.hypot(nx, ny);
  if (!(L > 1e-6)) {
    t.vx = -t.vx;
    t.vy = -t.vy;
    return true;
  }
  const ux = nx / L,
    uy = ny / L,
    d = t.vx * ux + t.vy * uy;
  if (d >= 0) return false;
  t.vx -= 2 * d * ux;
  t.vy -= 2 * d * uy;
  return true;
}

/** `n` tepsinin çıkış açıları: eşit aralıklı, ilk `a0` (RNG yok, belirlenimci). */
export const trayAngles = (n: number, a0: number) =>
  Array.from({ length: Math.max(0, n) }, (_, k) => a0 + (k * Math.PI * 2) / Math.max(1, n));
