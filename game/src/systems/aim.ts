/**
 * Nişan ve yön yardımcıları (saf; T26, Cenk 2026-12-17: "Baktığı yönde koni"). Silahlar ortak kullanır; ilk kullanan
 * Lodos/Poyraz (`weapons.ts lodos`).
 *
 * Kural (Lodos): rüzgâr Erhan'ın baktığı (son hareket ettiği) yöndeki konide (açısı veride, `wd.json` `coneDeg`) en yakın düşmana eser;
 * konide boss varsa önce ona (`GameScene.nearest` boss önceliğiyle aynı). Konide düşman yoksa baktığı yöne düz eser
 * (boşa da olsa görünür). Kaçarken arkaya esmez. Eski kural (e8db664, "kaçarken rüzgâr boşa gitmesin") en yakın
 * düşmana, gerekirse arkaya esiyordu; geçersiz.
 */
export interface Vec {
  x: number;
  y: number;
}
export interface AimFoe {
  x: number;
  y: number;
  dead?: boolean;
  ally?: boolean;
  hidden?: boolean;
}
export interface ConeAim<T extends AimFoe> {
  /** nişan yönü (birim vektör) */
  x: number;
  y: number;
  /** konideki hedef; yoksa null (baktığı yöne düz) */
  t: T | null;
}
export interface ConeOpt<T> {
  /** menzil (varsayılan sınırsız) */
  maxD?: number;
  /** öncelikli hedef (menzildeki boss): konideyse o, değilse yok sayılır */
  prefer?: T | null;
}

const RIGHT: Vec = { x: 1, y: 0 };

/** Birim vektöre çevir; sıfır/NaN → sağ. */
function unit(v: Vec): Vec {
  const L = Math.hypot(v.x, v.y);
  return Number.isFinite(L) && L > 1e-9 ? { x: v.x / L, y: v.y / L } : RIGHT;
}

/**
 * Kahramanın son baktığı yön (birim vektör). T26 tur 2 (CEO 2026-12-18): **son sıfır olmayan HAREKET vektörü**
 * (`p.dx/dy`: GameScene yalnız yürürken yazar; analog joystick açısı, klavyede 8 yön), durunca ve joystick
 * bırakılınca son değer kalır. Ad ve imza Survivor oturumuna söz (değişmez); yalnız dönüş değeri yataydan
 * harekete geçti. Sprite'ın `flipX`'i bundan bağımsız, yatay `face` işaretiyle kalır. Hareket vektörü yoksa ya
 * da geçersizse (NaN, sıfır) `face`: < 0 sola, aksi (NaN dahil) sağa.
 */
export function facingDir(hero: { face: number; dx?: number; dy?: number }): Vec {
  const dx = hero.dx ?? NaN,
    dy = hero.dy ?? NaN,
    L = Math.hypot(dx, dy);
  if (Number.isFinite(L) && L > 1e-6) return { x: dx / L, y: dy / L };
  return { x: hero.face < 0 ? -1 : 1, y: 0 };
}

/** `(x, y)`, `from`'dan `facing` yönündeki `coneDeg` (toplam açı) konisinde ve `maxD` menzilinde mi? Kenar dahil. */
export function inCone(
  facing: Vec,
  from: Vec,
  x: number,
  y: number,
  coneDeg: number,
  maxD = Infinity,
): boolean {
  const dx = x - from.x,
    dy = y - from.y,
    d2 = dx * dx + dy * dy;
  if (!Number.isFinite(d2) || d2 > maxD * maxD) return false;
  if (!Number.isFinite(coneDeg) || coneDeg <= 0) return false;
  const d = Math.sqrt(d2);
  if (d < 1e-6) return true; // tam üstünde: yön baktığı yön
  const f = unit(facing),
    half = (Math.min(coneDeg, 360) / 2) * (Math.PI / 180);
  return dx * f.x + dy * f.y >= Math.cos(half) * d - 1e-9;
}

/**
 * Konideki en yakın düşmana yön; konide kimse yoksa `facing`. `coneDeg` ≤ 0 ya da sayı değilse koni yok: hep
 * `facing`. Ölü, dost (`ally`) ve gizli (`hidden`) düşman sayılmaz. `opt.prefer` konideyse öncelikli.
 */
export function coneAim<T extends AimFoe>(
  facing: Vec,
  from: Vec,
  enemies: Iterable<T>,
  coneDeg: number,
  opt: ConeOpt<T> = {},
): ConeAim<T> {
  const f = unit(facing),
    maxD = opt.maxD ?? Infinity,
    flat: ConeAim<T> = { x: f.x, y: f.y, t: null };
  if (!Number.isFinite(from.x) || !Number.isFinite(from.y)) return flat;
  const ok = (e: T) => !e.dead && !e.ally && !e.hidden && inCone(f, from, e.x, e.y, coneDeg, maxD);
  let t: T | null = opt.prefer && ok(opt.prefer) ? opt.prefer : null;
  if (!t) {
    let bd = Infinity;
    for (const e of enemies) {
      if (!ok(e)) continue;
      const d = (e.x - from.x) ** 2 + (e.y - from.y) ** 2;
      if (d < bd) {
        bd = d;
        t = e;
      }
    }
  }
  if (!t) return flat;
  const D = Math.hypot(t.x - from.x, t.y - from.y);
  if (!(D > 1e-6)) return { x: f.x, y: f.y, t };
  return { x: (t.x - from.x) / D, y: (t.y - from.y) / D, t };
}
