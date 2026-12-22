import type { VfxImgPool } from './vfx';

/**
 * Düşman ölüm kareleri (Cenk 2026-12-22): ölen düşman kısa süre `<ad>_death_<i>` karelerini oynar, son karede bekler,
 * söner. Yalnız çizim: çarpışma, ödül, RNG ve skora dokunmaz; havuz doluysa çağıran eski ölüm efektine düşer.
 * Saat simülasyon zamanı (`rt`): terfi kartı ve duraklatmada donar. Sayılar `data/enemy-look.json` corpse.
 */
export interface CorpseRule {
  cap: number;
  hold: number;
  fade: number;
  max: number;
}
/** Oynayacak ölüm animasyonu: kare adları, kare hızı, çapa (oran). */
export interface DeathAnim {
  frames: readonly string[];
  fps: number;
  org: readonly [number, number];
}
export interface Corpse {
  x: number;
  y: number;
  t0: number;
  a: DeathAnim;
  sc: number;
  flip: boolean;
}

/** Toplam süre (sn): animasyon + bekleme + solma, en çok `max`. */
export const corpseLife = (a: DeathAnim, r: CorpseRule) =>
  Math.min(r.max, a.frames.length / a.fps + r.hold + r.fade);

/** `t` anındaki kare ve saydamlık; süre dolduysa null. */
export function corpseAt(a: DeathAnim, r: CorpseRule, t: number): { frame: string; alpha: number } | null {
  const left = corpseLife(a, r) - t;
  if (!(t >= 0) || left <= 0) return null;
  return {
    frame: a.frames[Math.min(a.frames.length - 1, Math.floor(t * a.fps))],
    alpha: r.fade > 0 ? Math.min(1, left / r.fade) : 1,
  };
}

export class Corpses {
  readonly list: Corpse[] = [];
  constructor(readonly rule: CorpseRule) {}
  /** Yer varsa cesedi bırakır; yoksa (ya da oynayacak kare yoksa) false. */
  add(c: Corpse): boolean {
    if (!c.a.frames.length || !Number.isFinite(c.x) || !Number.isFinite(c.y)) return false;
    this.prune(c.t0);
    if (this.list.length >= this.rule.cap) return false;
    this.list.push(c);
    return true;
  }
  private prune(now: number) {
    let n = 0;
    for (const c of this.list) if (corpseAt(c.a, this.rule, now - c.t0)) this.list[n++] = c;
    this.list.length = n;
  }
  draw(pool: VfxImgPool, now: number) {
    pool.begin();
    for (const c of this.list) {
      const f = corpseAt(c.a, this.rule, now - c.t0);
      if (f) pool.add(f.frame, c.x, c.y, c.sc, f.alpha, c.flip, c.a.org);
    }
    pool.end();
  }
}
