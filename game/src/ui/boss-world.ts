import type { Rect } from './layout';

/**
 * F6I boss çubuğu dünyada (Cenk 2026-12-10: "bossun canı boss'un üstüne koy eskisi gibi"). F5V premium çubuğu
 * (`boss-bar.ts`: plaka, hayalet iz, çentik, öfke nabzı) üst ortadaki geniş bant yerine boss sprite'ının üstünde,
 * kompakt: PC'de iki satır (plaka + süre / çubuk), dikeyde tek satır. Boss ekranın üstüne yaklaşınca (çubuk HUD'un
 * altına sığmazsa) bandın altına kıstırılır ve başının üstüne biner (eski baş üstü plaka gibi; ayakların altına inip
 * oyuncuyu örtmesin); yatayda ekranda kalır. Ekran dışındaki boss için kenar oku + mesafe
 * (UIScene.drawBossUi) değişmedi. Saf (birim testli `boss-world.test.ts`).
 */

/**
 * F6O (Cenk 2026-12-10 "bossun can cubuğu çok büyük boss üstünde bir tık küçült"): çubuk ~%15–20 küçük. Genişlik
 * PC 208 → 176, dikey 200 → 160 (Büyük yazıda PC 208, dikey 184: yazı büyüyünce boss adları kesilmeden sığsın).
 * 176/160 alt sınır: en geniş kısa ad (eski "PERFORMANS"; 2026-12-13'ten beri "KİLİTÇİOĞLU", harfi çok ama dar) süre etiketiyle aynı satırda "…" olmadan sığar (`boss-bar.ts`
 * `layoutName`; zones testi bütün boss adlarını dener).
 */
export const BOSS_WORLD_W = 176,
  BOSS_WORLD_W_ROW = 160,
  BOSS_WORLD_W_BIG = 208,
  BOSS_WORLD_W_ROW_BIG = 184,
  /** dikey tek satır yüksekliği ve ad yazısı: düzenin bant satırının bu katı */
  BOSS_WORLD_K = 0.82,
  /** PC ad yazısı (Rubik 800): eski Pixelify 16'nın büyük harf boyunun ~%84'ü; Pixelify 16'nın altı tam sayı ızgarada değil */
  BOSS_WORLD_FONT_PC = 12,
  /** PC iki satır: iç boşluk ve çubuk (eski 6 / 10) */
  BOSS_WORLD_PAD = 5,
  BOSS_WORLD_BAR_H = 8,
  /** sprite ile çubuk arası */
  BOSS_WORLD_GAP = 6;

/** çubuk genişliği: dikeyde (tek satır) ekranın kenar payları içinde */
export const bossWorldW = (inline: boolean, W: number, edgeL: number, edgeR: number, big = false) =>
  inline
    ? Math.max(120, Math.min(big ? BOSS_WORLD_W_ROW_BIG : BOSS_WORLD_W_ROW, W - edgeL - edgeR))
    : big
      ? BOSS_WORLD_W_BIG
      : BOSS_WORLD_W;

/** düzenin boss yuvasından (HUD v2) dünyadaki kompakt çubuğun ölçüleri */
export interface BossWorldSlot {
  boss: { h: number };
  bossFont: number;
  bossPad: number;
  bossBarH: number;
  bossInline: boolean;
  big: boolean;
}
export interface BossWorldSize {
  w: number;
  h: number;
  font: number;
  pad: number;
  barH: number;
}
/** Kompakt çubuk: dikeyde tek satır (yükseklik ve yazı ×`BOSS_WORLD_K`), PC'de iki satır (plaka + süre / çubuk). */
export function bossWorldSize(v: BossWorldSlot, W: number, edgeL: number, edgeR: number): BossWorldSize {
  const w = bossWorldW(v.bossInline, W, edgeL, edgeR, v.big);
  if (v.bossInline) {
    const h = Math.round(v.boss.h * BOSS_WORLD_K);
    return { w, h, font: Math.round(v.bossFont * BOSS_WORLD_K), pad: 0, barH: h };
  }
  const font = v.big ? Math.round(v.bossFont * BOSS_WORLD_K) : BOSS_WORLD_FONT_PC,
    pad = BOSS_WORLD_PAD,
    barH = BOSS_WORLD_BAR_H;
  return { w, h: pad + font + 4 + barH + pad, font, pad, barH };
}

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
