/**
 * İmza silahı ikinci dalga, saf hesap (Cenk 2026-12-25; `docs/design/2026-12-18-signature-weapons.md` §2). Phaser ve
 * sahne yok; sahne tarafı `systems/sig-spread.ts`, sayılar `modes.json aims` (`by: 'fork'` / `by: 'shadow'`).
 *
 * - Çatallanan mesaj (Gruba Yaz / Herkese Yanıtla): `forkGen` bir kuşağın dallarını seçer (daldan en yakın almamışa).
 * - İzini süren dublör (Kopyalar / Ajans): `Trail` kahramanın yürüdüğü yolu halka tamponda tutar; dublör yolun
 *   üstünde, sabit MESAFE geride durur (kahraman durunca o da durur, üst üste binmez).
 */

/** Dalın çıktığı nokta (yer noktası). */
export interface ForkAt {
  x: number;
  y: number;
}

/**
 * Bir sonraki kuşak: her çıkış noktası `near` listesinden (yakından uzağa) henüz almamış en çok `split` kişiye gider.
 * Tur tur dağıtılır (herkes birinci dalını almadan ikinci dal verilmez), toplam en çok `left` dal. Alanlar `seen`'e
 * eklenir: kimse aynı mesajı iki kez almaz.
 */
export function forkGen<F, T>(
  front: readonly F[],
  near: (f: F) => readonly T[],
  seen: Set<T>,
  split: number,
  left: number,
): { from: F; to: T }[] {
  const out: { from: F; to: T }[] = [];
  if (!(split > 0) || !(left > 0)) return out;
  const lists = front.map((f) => near(f)),
    at = front.map(() => 0);
  for (let r = 0; r < split; r++)
    for (let k = 0; k < front.length; k++) {
      if (out.length >= left) return out;
      const l = lists[k];
      while (at[k] < l.length && seen.has(l[at[k]])) at[k]++;
      if (at[k] >= l.length) continue;
      const to = l[at[k]++];
      seen.add(to);
      out.push({ from: front[k], to });
    }
  return out;
}

/** `g`. iletilişin hasar katı (0 = ilk alan): `grow`^g, en çok `max` (sınırsız kuşakta kaçmasın). */
export const forkMul = (g: number, grow: number, max: number) => Math.min(max, grow ** Math.max(0, g));

/** İz örnekleri arası en az yol (px) */
export const TRAIL_STEP = 4;
/** tek adımda bundan uzağa giden kahraman yürümemiştir (ışınlanma): iz baştan kurulur, dublör duvardan geçmez */
export const TRAIL_JUMP = 40;

/** Kahramanın yürüdüğü yol: en az `TRAIL_STEP` px aralıklı noktalar, `len` px'i karşılayan halka tampon. */
export class Trail {
  private xs: Float64Array;
  private ys: Float64Array;
  private head = -1;
  /** dolu nokta sayısı */
  count = 0;
  constructor(readonly len: number) {
    const n = Math.max(2, Math.ceil(len / TRAIL_STEP) + 2);
    this.xs = new Float64Array(n);
    this.ys = new Float64Array(n);
  }
  clear() {
    this.head = -1;
    this.count = 0;
  }
  /** Kahraman (x, y)'de. `false`: iz boş ya da kahraman ışınlandı (iz silindi), çağıran yeniden kurar (`seed`). */
  push(x: number, y: number): boolean {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return this.count > 0;
    if (!this.count) return false;
    const d = Math.hypot(x - this.xs[this.head], y - this.ys[this.head]);
    if (d > TRAIL_JUMP) {
      this.clear();
      return false;
    }
    if (d >= TRAIL_STEP) this.add(x, y);
    return true;
  }
  private add(x: number, y: number) {
    this.head = (this.head + 1) % this.xs.length;
    this.xs[this.head] = x;
    this.ys[this.head] = y;
    this.count = Math.min(this.count + 1, this.xs.length);
  }
  /**
   * Henüz yürünmüş yol yokken (run başı, ışınlanma): (x, y)'nin arkasına, `(dx, dy)`'nin tersine düz bir iz döşer.
   * `solid` duvarsa 45° adımlarla döner, en uzun açık yönü alır; iz duvardan geçmez.
   */
  seed(x: number, y: number, dx: number, dy: number, solid?: (x: number, y: number) => boolean) {
    this.clear();
    const a0 = Number.isFinite(dx) && Number.isFinite(dy) && (dx || dy) ? Math.atan2(-dy, -dx) : Math.PI,
      N = Math.ceil(this.len / TRAIL_STEP);
    let best = 0,
      ang = a0;
    for (const q of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const a = a0 + (q * Math.PI) / 4;
      let k = 0;
      while (
        k < N &&
        !solid?.(x + Math.cos(a) * TRAIL_STEP * (k + 1), y + Math.sin(a) * TRAIL_STEP * (k + 1))
      )
        k++;
      if (k > best) {
        best = k;
        ang = a;
      }
      if (k >= N) break;
    }
    for (let k = best; k >= 0; k--)
      this.add(x + Math.cos(ang) * TRAIL_STEP * k, y + Math.sin(ang) * TRAIL_STEP * k);
  }
  /** Kahramandan (hx, hy) yol boyunca `d` px gerideki nokta (iz kısaysa en eski nokta). `out` yerinde dolar. */
  at(d: number, hx: number, hy: number, out: { x: number; y: number }): { x: number; y: number } {
    let x = hx,
      y = hy,
      left = Math.max(0, d);
    const n = this.xs.length;
    for (let k = 0; k < this.count; k++) {
      const i = (this.head - k + n) % n,
        L = Math.hypot(this.xs[i] - x, this.ys[i] - y);
      if (L >= left) {
        const u = L > 1e-9 ? left / L : 0;
        out.x = x + (this.xs[i] - x) * u;
        out.y = y + (this.ys[i] - y) * u;
        return out;
      }
      left -= L;
      x = this.xs[i];
      y = this.ys[i];
    }
    out.x = x;
    out.y = y;
    return out;
  }
}
