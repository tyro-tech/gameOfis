import { WD } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { aimDef, aimFor } from './aim-modes';
import { banRange } from './mode-ban';
import { modFx } from './weapons';

/**
 * Etrafta kimse yokken silah bekler (Cenk 2026-12-23: "karakter etrafta kimse yokken saldırı yapıyor örneğin erhan").
 * Hedef aramayan silahlar (yöne / çevreye vuranlar) boş koridorda da atıyordu; Mülakat'ta menzil tavanı kalkan Latte
 * de ekran dışındakine fırlatıyordu. Bekleme süresi dolunca burada tutulur, biri yaklaştığı karede atar: düşman varken
 * yön, menzil, hasar ve sıklık aynı kalır (arkadan gelene karşı yine baktığı yöne eser). Diğer silahlar hedefi kendisi
 * arar; sürekli dönen/yayılanlar (Post-it, Çay, Tepsi) bekletilmez. RNG tüketmez.
 */
const BLIND = new Set(['lodos', 'kart', 'faks', 'legacy', 'sessiz', 'kopya', 'atas', 'kartvizit']);
/** "etraf" (dünya px): telefonda yarım ekran eni; menzili daha uzun silahta kendi menzili */
export const NEAR = 190;

const top = (v: unknown, i: number): number =>
  Array.isArray(v) ? (v as number[])[Math.min(i, v.length - 1)] : ((v as number | undefined) ?? 0);

/** Silah bu karede boşa mı atardı (`i`: kademe sırası)? Yalnız bekleme süresi dolunca sorulur. */
export function holdFire(s: GameScene, id: string, i: number): boolean {
  const W = WD[id],
    base = (W.base as string | undefined) ?? id,
    p = s.p;
  // menzil tavanı kalkmış Latte (modes.json banRules range): hedef ekranda olmalı
  if (base === 'latte')
    return (
      banRange(id, s.ban, 140) > 140 && !s.en.some((e) => !e.dead && !e.ally && !e.hidden && s.onScreen(e))
    );
  if (!BLIND.has(base)) return false;
  if (aimDef(aimFor(s.cfg), id)?.by === 'sign') return false; // levhalar geride çalışır; boş alanda nabız atmaz (sig-place.ts)
  const R = Math.max(NEAR, (top(W.len, i) || top(W.r, i)) * p.areaMul + 20);
  if (s.nearest(p.x, p.y, 1, R).length) return false;
  // mermi silen / geri savuran dallar (Sessize Al m3, Lodos m3): yakındaki düşman mermisi de sebeptir
  const M = modFx(s, id);
  return !(
    (M?.clearBul || M?.reflect) &&
    s.ebul.some((b) => !b.dead && Math.hypot(b.x - p.x, b.y - p.y) < R)
  );
}
