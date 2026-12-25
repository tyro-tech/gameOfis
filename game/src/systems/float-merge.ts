/**
 * Hasar sayısı birleştirme (F5K, Cenk 2026-12-09: "karakterimi düşmanımı ve yazıları rahatça görebilmeliyim"):
 * oyuncunun dibindeki düşmanlara art arda vuruşlar kahramanın başında üst üste sayı yığını yapıyordu ("14 15 15 13
 * 14"). Kısa pencerede (MERGE_AGE sn) aynı yerdeki (MERGE_DX × MERGE_DY dünya px) aynı türden ve renkten sayı tek
 * sayıda toplanır; toplanan sayı yeniden "pop" yapar. Saf: Phaser yok.
 */
export const MERGE_AGE = 0.3;
export const MERGE_DX = 18;
export const MERGE_DY = 16;
/** Ekranda bu kadar yazı varken (zincir patlama, kalabalık) sayılar daha geniş alanda toplanır. */
export const MERGE_BUSY = 8;
export const MERGE_WIDE = 2.2;

export interface NumFloat {
  x: number;
  y: number;
  v: string;
  t: number;
  c: string;
  s?: number;
  k?: 'num' | 'crit';
  /** hasar sayısının değeri (birleştirme toplamı) */
  n?: number;
}

/** Birleşecek sayının sırası ya da -1. `life` sayının toplam ömrü (sn). */
export function mergeTarget(list: readonly NumFloat[], f: NumFloat, life: number) {
  if (!f.k || !Number.isFinite(f.n)) return -1;
  let best = -1,
    bestD = Infinity;
  const w = list.length >= MERGE_BUSY ? MERGE_WIDE : 1;
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    if (o.k !== f.k || o.c !== f.c || !Number.isFinite(o.n) || life - o.t > MERGE_AGE) continue;
    const dx = Math.abs(o.x - f.x),
      dy = Math.abs(o.y - f.y);
    if (dx > MERGE_DX * w || dy > MERGE_DY * w) continue;
    const d = dx + dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

/** İki sayıyı tek sayıda topla: eskinin yerinde, yeni ömürle (yeniden pop), büyük ölçek kalır. */
export function mergeNum(old: NumFloat, f: NumFloat, life: number): NumFloat {
  const n = (old.n ?? 0) + (f.n ?? 0);
  return {
    x: old.x,
    y: old.y,
    v: String(Math.round(n)) + (f.k === 'crit' ? '!' : ''),
    t: life,
    c: f.c,
    s: Math.max(old.s ?? 1, f.s ?? 1),
    k: f.k,
    n,
  };
}

/** Yazı satırlarının dikey aralığı (dünya px): bir satır yüksekliği + pay. */
export const CLEAR_GAP = 14;
/** Yazının yatay yarı genişliği (dünya px): "Sebil arızalı." gibi bir eşya satırı. */
export const CLEAR_DX = 60;

/**
 * Yeni yazının (sayı değil) y'si: yakında duran bir yazı satırına (`k` yok) biniyorsa onun bir satır üstüne çıkar,
 * gerekirse tekrar (Mülakat: kırılan eşyanın "+₺n"i "Sebil arızalı." satırının üstüne biniyordu). Saf; yoksa y aynen.
 */
export function clearY(list: readonly NumFloat[], x: number, y: number, gap = CLEAR_GAP, dx = CLEAR_DX) {
  let out = y;
  for (let pass = 0; pass <= list.length; pass++) {
    const hit = list.find((o) => !o.k && Math.abs(o.x - x) < dx && Math.abs(o.y - out) < gap);
    if (!hit) return out;
    out = hit.y - gap;
  }
  return out;
}
