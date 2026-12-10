import type { Rect } from './layout';

/**
 * F6I boss çubuğu dünyada (Cenk 2026-12-10: "bossun canı boss'un üstüne koy eskisi gibi"). F5V premium çubuğu
 * (`boss-bar.ts`: plaka, hayalet iz, çentik, öfke nabzı) üst ortadaki geniş bant yerine boss sprite'ının üstünde,
 * kompakt: PC'de iki satır (plaka + süre / çubuk), dikeyde tek satır. Boss ekranın üstüne yaklaşınca (çubuk HUD'un
 * altına sığmazsa) bandın altına kıstırılır ve başının üstüne biner (eski baş üstü plaka gibi; ayakların altına inip
 * oyuncuyu örtmesin); yatayda ekranda kalır. Ekran dışındaki boss için kenar oku + mesafe
 * (UIScene.drawBossUi) değişmedi. Saf (birim testli `boss-world.test.ts`).
 */

/** kompakt çubuk genişliği (mantıksal px): PC iki satır, dikey tek satır (dar ekranda kenar payları içinde) */
export const BOSS_WORLD_W = 208,
  BOSS_WORLD_W_ROW = 200,
  /** sprite ile çubuk arası */
  BOSS_WORLD_GAP = 6;

/** çubuk genişliği: dikeyde (tek satır) ekranın kenar payları içinde */
export const bossWorldW = (inline: boolean, W: number, edgeL: number, edgeR: number) =>
  inline ? Math.max(120, Math.min(BOSS_WORLD_W_ROW, W - edgeL - edgeR)) : BOSS_WORLD_W;

export interface BossWorldIn {
  /** boss'un ekrandaki merkezi x'i ve sprite'ın üst kenarı (mantıksal px) */
  cx: number;
  top: number;
  w: number;
  h: number;
  /** ekran genişliği ve kenar payları */
  W: number;
  edgeL: number;
  edgeR: number;
  /** çubuğun üst kenarı en az (kalıcı üst bandın altı) */
  minY: number;
}

/** Çubuğun kutusu: sprite'ın üstünde ortalı; üstte yer yoksa bandın altına kıstırılır (`pinned`). */
export function bossWorldRect(i: BossWorldIn): Rect & { pinned: boolean } {
  const n = (v: number, d: number) => (Number.isFinite(v) ? v : d),
    cx = n(i.cx, i.W / 2),
    top = n(i.top, i.minY + i.h + BOSS_WORLD_GAP),
    lo = i.edgeL,
    hi = Math.max(lo, i.W - i.edgeR - i.w),
    x = Math.max(lo, Math.min(hi, Math.round(cx - i.w / 2)));
  const want = Math.round(top - BOSS_WORLD_GAP - i.h),
    pinned = want < i.minY;
  return { x, y: pinned ? Math.round(i.minY) : want, w: i.w, h: i.h, pinned };
}
