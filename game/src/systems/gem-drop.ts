/**
 * T30b/T30g gem düşme şansı (docs/design/2026-12-12-parametric-progression.md §3; veri `balance.json` `drop`). Saf:
 * zar çağıran verir (GameScene kendi akışından, `streamRng(seed, 'drop')`; ana RNG kaymaz). Birim testi
 * `gem-drop.test.ts`.
 *
 * Değer korunur: düşmeyen ölümün puanı kasaya (`carry`) girer. Düşen gem kendi değerine ek olarak kasadan en çok
 * `take`·v alır; kasa `bigAt`·v'yi geçmişse bütün kasa tek bir büyük gem olur. Toplanan + kasa = devrilenlerin
 * toplamı (mesai bitince kasada kalan kaybolur). Ekrandaki gem bugüne göre ~%30 az (Cenk 2026-12-13): tempo ~%16, düşme şansı ~%17.
 */
import type { DropCfg } from './balance';

export type GemTier = 'small' | 'mid' | 'big';
/** Gem rengi kademesi: küçük mavi, orta yeşil, büyük (ya da kasa gem'i) altın. Bozuk değer küçük sayılır. */
export function gemTier(v: number, big: boolean, D: DropCfg): GemTier {
  if (big) return 'big';
  if (!(v >= D.tier.mid)) return 'small';
  return v >= D.tier.big ? 'big' : 'mid';
}
/** Kademe rengi (pixel art paleti) */
export const GEM_COLOR: Record<GemTier, number> = { small: 0x5aa9ff, mid: 0x5be0a3, big: 0xffc93c };

export interface DropState {
  /** düşmeyen ölümlerden biriken puan */
  carry: number;
}
export const emptyDrop = (): DropState => ({ carry: 0 });

/** Düşme şansı: min(1, p0 + pXp·(xp − 1)); xp ed.json tip değeri (bozuk girdide 1 sayılır). */
export function dropChance(xp: number, D: DropCfg): number {
  const x = Number.isFinite(xp) ? xp : 1,
    p = D.p0 + D.pXp * Math.max(0, x - 1);
  return Number.isFinite(p) ? Math.max(0, Math.min(1, p)) : 1;
}

/**
 * Bir ölümün gem'i. `roll` ∈ [0, 1) zar. Dönen: yere düşecek gem (`v` değer, `big` büyük gem) ya da null (puan
 * kasaya girdi). `D.on` 0 iken her ölüm kendi değeriyle düşer (eski davranış). Durum yerinde değişir.
 */
export function rollGem(
  st: DropState,
  v: number,
  xp: number,
  roll: number,
  D: DropCfg,
): { v: number; big: boolean } | null {
  if (!D.on || !(v > 0)) return { v, big: false };
  if (!Number.isFinite(st.carry) || st.carry < 0) st.carry = 0;
  if (roll >= dropChance(xp, D)) {
    st.carry += v;
    return null;
  }
  if (st.carry >= D.bigAt * v) {
    const big = v + st.carry;
    st.carry = 0;
    return { v: big, big: true };
  }
  const add = Math.min(st.carry, Math.max(0, D.take) * v);
  st.carry -= add;
  return { v: v + add, big: false };
}
