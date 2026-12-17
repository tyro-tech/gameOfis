/**
 * Atılan düşman (Survivor gap analizi §2.B, Cenk 2026-12-18: "yalnız temas"). Saf: Phaser yok, rastgelelik yok.
 * Sayılar `data/ed.json` tipin `dash` alanında; doğuş `data/survivor.json trickle` (yalnız Mülakat Günü).
 *
 * Döngü: yürür → kahramana `trig` mesafede durur, `tele` sn uyarı (parlama + yerde hat; yön bu anda kilitlenir) →
 * kilitli yönde `spd` hızla `len` boyu düz atılır (kahramanı takip etmez) → `tired` sn yavaş (`tiredMul`) → yürür.
 * Hasar yalnız temas: atılırken ilk temasta bir kez `hit`, öteki durumlarda sıradan temas. Uyarısız atılma yok.
 */

export interface DashDef {
  /** tetik mesafesi (dünya birimi; kahramana bundan yakınsa durur ve uyarır) */
  trig: number;
  /** uyarı süresi (sn) */
  tele: number;
  /** atılma hızı (birim/sn) ve menzili (birim) */
  spd: number;
  len: number;
  /** atılırken ilk temasın hasarı (bir kez) */
  hit: number;
  /** yorgunluk süresi (sn) ve yürüyüş hızı çarpanı */
  tired: number;
  tiredMul: number;
  /** atılmadan önce balon (onaylı metin) ve en çok şansı */
  say?: string;
  sayP?: number;
}

export type DashPhase = 'walk' | 'tele' | 'dash' | 'tired';

export interface DashSt {
  st: DashPhase;
  /** durumdaki geçen süre (sn) */
  t: number;
  /** kilitli birim yön */
  ux: number;
  uy: number;
  /** atılmada katedilen yol */
  went: number;
  /** bu atılmada temas hasarı verildi mi */
  hit: boolean;
}

export const newDash = (): DashSt => ({ st: 'walk', t: 0, ux: 1, uy: 0, went: 0, hit: false });

export interface DashMove {
  /** hareket kipi: yürü (normal), dur (uyarı), atıl (vx, vy), yavaş (normal × tiredMul) */
  k: 'walk' | 'stop' | 'dash' | 'slow';
  vx: number;
  vy: number;
  /** bu adımda uyarı başladı (balon / parlama kancası) */
  tele?: boolean;
}

const fin = (v: number) => Number.isFinite(v);

/**
 * Bir adım: `s` yerinde güncellenir. `(ex, ey)` düşman, `(tx, ty)` hedef (kahraman), `dt` sn, `k` atılma hız çarpanı
 * (yavaşlatma etkileri). Bozuk girdi (NaN) yürüyüşe düşer; uyarısız atılma olmaz.
 */
export function dashStep(
  s: DashSt,
  D: DashDef,
  ex: number,
  ey: number,
  tx: number,
  ty: number,
  dt: number,
  k = 1,
): DashMove {
  if (!(dt > 0) || !fin(ex + ey + tx + ty)) return { k: s.st === 'tele' ? 'stop' : 'walk', vx: 0, vy: 0 };
  s.t += dt;
  if (s.st === 'walk') {
    const dx = tx - ex,
      dy = ty - ey,
      d = Math.hypot(dx, dy);
    if (d < D.trig && d > 1e-6) {
      s.st = 'tele';
      s.t = 0;
      s.ux = dx / d;
      s.uy = dy / d;
      return { k: 'stop', vx: 0, vy: 0, tele: true };
    }
    return { k: 'walk', vx: 0, vy: 0 };
  }
  if (s.st === 'tele') {
    if (s.t < D.tele) return { k: 'stop', vx: 0, vy: 0 };
    s.st = 'dash';
    s.t = 0;
    s.went = 0;
    s.hit = false;
  }
  if (s.st === 'dash') {
    const sp = D.spd * (k > 0 && fin(k) ? k : 1),
      left = Math.max(0, D.len - s.went),
      step = Math.min(sp * dt, left);
    s.went += step;
    if (s.went >= D.len - 1e-6) {
      s.st = 'tired';
      s.t = 0;
    }
    // son adım menzilde kesilir (hat ucunu geçmez)
    return { k: 'dash', vx: (s.ux * step) / dt, vy: (s.uy * step) / dt };
  }
  // tired
  if (s.t >= D.tired) {
    s.st = 'walk';
    s.t = 0;
    return { k: 'walk', vx: 0, vy: 0 };
  }
  return { k: 'slow', vx: 0, vy: 0 };
}

/** Uyarı hattının ucu (yerdeki hat: başlangıç = düşmanın uyarıdaki yeri, boy = menzil). */
export const dashEnd = (s: DashSt, D: DashDef, ex: number, ey: number) => ({
  x: ex + s.ux * D.len,
  y: ey + s.uy * D.len,
});

/** Uyarı ilerlemesi 0–1 (çizim: parlama ve hat dolumu). Uyarıda değilse 0. */
export const teleK = (s: DashSt, D: DashDef) =>
  s.st === 'tele' ? Math.max(0, Math.min(1, s.t / Math.max(1e-6, D.tele))) : 0;

/** Atılırken temas: hasar yalnız ilk temasta bir kez (`hit`); döner: verilecek hasar (0 = yok). */
export function dashContact(s: DashSt, D: DashDef): number {
  if (s.st !== 'dash' || s.hit) return 0;
  s.hit = true;
  return D.hit;
}

/** Temas payı (GameScene.updEnemies: `hypot(dx, dy × CONTACT_Y) < r + CONTACT_PAD`). */
export const CONTACT_PAD = 6;
export const CONTACT_Y = 1.4;

/**
 * Yerdeki hattın yarı genişliği (dünya birimi): temas alanının hatta dik yöndeki yarıçapı. Temas dikeyde 1,4 ile
 * sıkıştırıldığı için yatay atılmada şerit dardır, dikeyde geniş: hat tam vurulacak alanı gösterir.
 */
export function dashBand(s: Pick<DashSt, 'ux' | 'uy'>, r: number): number {
  const nx = -s.uy,
    ny = s.ux;
  return (r + CONTACT_PAD) / (Math.hypot(nx, ny * CONTACT_Y) || 1);
}
