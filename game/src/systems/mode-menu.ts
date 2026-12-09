import MODES_ from '../data/modes.json';
import type { PersonaId } from '../data';
import type { FlowEvent } from './flow-machine';
import type { ModeId } from './mode';

/**
 * Mod menüsü (F5A; vizyon §4, ADR 0016 §2): Hikâye · Survivor · Fazla Mesai, Kısa/Tam ayrı bir ayar (mevcut
 * `prefs.pace`). Saf modül (Phaser yok, `Save` yok); sahne `scenes/ModeScene.ts`. Birim testi mode-menu.test.ts.
 *
 * BAYRAK: `modes.json menu.on` (varsayılan `false`) ya da yerel test kancası `?modes` (`?modes=0` kapatır). Kapalıyken
 * akış birebir bugünkü: açılış → Personel Dosyası, Hikâye seçilemez (`story.enabled: false`).
 * Açıkken ana menü = mod ekranı: Hikâye (yalnız Pınar) doğrudan sabaha; Survivor ve Fazla Mesai Personel Dosyası'na
 * (persona seçimi) mod seçili olarak gider, oradan "Modlar" ile geri. Kilitli mod yok (Fazla Mesai baştan açık).
 * Kayıt şeması değişmez: son mod `prefs.mode` (zaten `story` kabul eder), tempo `prefs.pace`.
 */
export interface MenuData {
  on: boolean;
}
export const MENU = (MODES_ as unknown as { menu?: MenuData }).menu ?? { on: false };

/** `?modes` açar, `?modes=0` kapatır (veri açıkken yerel kapatma); yoksa null. */
export function menuHook(search: string): boolean | null {
  const m = /[?&]modes(?:=([^&]*))?(?:&|$)/.exec(search);
  if (!m) return null;
  return m[1] !== '0';
}
/** Mod menüsü açık mı (kanca veriyi ezer). */
export const menuOn = (search = '', d: MenuData = MENU) => menuHook(search) ?? d.on === true;

/** Menüdeki modlar (sıra = ekrandaki sıra). Vaka ve eğitim menüde değil (Vaka Personel Dosyası'nda kalır). */
export const MENU_MODES = ['story', 'survivor', 'overtime'] as const satisfies readonly ModeId[];
export type MenuMode = (typeof MENU_MODES)[number];

/**
 * Düz işlev metni (yeni mizah satırı değil): mod adı + tek satır olgu. Survivor'un Türkçe adı Narrative'den gelecek
 * (vizyon §4); gelene kadar çalışma adı. Fazla Mesai adı onaylı veriden (`otName`, sahne verir).
 */
export const MENU_LABEL: Readonly<Record<MenuMode, { name: string; sub: string }>> = {
  story: { name: 'Hikâye', sub: 'Ice Latte Pınar' },
  survivor: { name: 'Survivor', sub: 'Personanı seç' },
  overtime: { name: 'Fazla Mesai', sub: '18:00–24:00' },
};
export const MENU_HEAD = 'Mod seç';
/** Personel Dosyası'ndaki geri düğmesi (menü açıkken) */
export const BACK_LABEL = 'Modlar';

/** Hikâye yalnız Pınar (modes.json `story.personas`). */
export const STORY_PERSONA: PersonaId = 'pinar';

/** Açılışta odaklı/vurgulu mod: kayıtlı son mod menüdeyse o, değilse Hikâye. Bozuk/eski değer → Hikâye. */
export function menuFocus(prefMode: unknown): MenuMode {
  return (MENU_MODES as readonly unknown[]).includes(prefMode) ? (prefMode as MenuMode) : 'story';
}

/**
 * Seçim → akış olayı. Hikâye doğrudan sabah (kahraman cut-in'i, Pınar); Survivor/Fazla Mesai Personel Dosyası'na
 * (`menu` olayı, mod verisiyle).
 */
export function menuEvent(mode: MenuMode): FlowEvent {
  return mode === 'story'
    ? { type: 'pickMode', mode: 'story', persona: STORY_PERSONA, hero: true }
    : { type: 'menu', mode };
}

/** Kartın büstleri: Hikâye Pınar; Survivor açılmışlardan en çok 3 (son seçilen önde); Fazla Mesai son seçilen. */
export function menuFaces(mode: MenuMode, unlocked: readonly PersonaId[], last: string | null): PersonaId[] {
  if (mode === 'story') return [STORY_PERSONA];
  const l = last && unlocked.includes(last as PersonaId) ? (last as PersonaId) : null;
  if (mode === 'overtime') return [l ?? unlocked[0] ?? STORY_PERSONA];
  const rest = unlocked.filter((p) => p !== l);
  return (l ? [l, ...rest] : rest).slice(0, 3);
}

/** Kutu (mantıksal piksel; sol üst köşe). */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface MenuLayout {
  landscape: boolean;
  /** logo sol üst */
  logo: { x: number; y: number };
  /** başlık ("Mod seç") merkezi */
  head: { x: number; y: number };
  /** üç mod kartı (MENU_MODES sırasıyla) */
  cards: Box[];
  /** kartın büst yuvası (kartın içinde, göreli değil mutlak) */
  faces: Box[];
  /** Kısa/Tam anahtarı */
  pace: Box;
  /** Ayarlar (Özlük/Sicil Personel Dosyası'nda ve çay ocağında) */
  row: Box[];
}
/** dokunma hedefi tabanı (pt) */
export const MIN_TAP = 44;
const M = 16,
  GAP = 12,
  ROW_H = 44,
  PACE_H = 44,
  /** dikey kart yüksekliği aralığı */
  CARD_MIN = 76,
  CARD_MAX = 140,
  /** yatay (PC) kart genişliği tavanı */
  CARD_WMAX = 264,
  COL_W = 380;

/**
 * Yerleşim (saf): dikey telefonda kartlar alt alta (başparmak bölgesi alt yarı), altta Kısa/Tam ve Ayarlar; yatay (PC) kartlar yan yana. Her hedef ≥ 44 pt; hepsi güvenli alanın içinde.
 */
export function menuLayout(
  W: number,
  H: number,
  sa: { top: number; bottom: number; left: number; right: number } = { top: 0, bottom: 0, left: 0, right: 0 },
): MenuLayout {
  const landscape = W > H && W >= 640,
    L = M + sa.left,
    R = W - M - sa.right,
    top = sa.top + 8,
    bottom = H - sa.bottom - 10,
    cw = Math.min(COL_W, R - L),
    cx = Math.round((L + R) / 2);
  // alttan yukarı: düğme satırı, Kısa/Tam
  const rowY = bottom - ROW_H,
    third = Math.floor((cw - 2 * 8) / 3),
    row = [{ x: Math.round(cx - third / 2), y: rowY, w: third, h: ROW_H }],
    pace = { x: Math.round(cx - cw / 2), y: rowY - GAP - PACE_H, w: cw, h: PACE_H };
  const logo = { x: L, y: top },
    head = { x: cx, y: top + 52 },
    areaTop = head.y + 20,
    areaBot = pace.y - GAP - (landscape ? 8 : 4);
  const cards: Box[] = [],
    faces: Box[] = [];
  if (landscape) {
    const w = Math.min(CARD_WMAX, Math.floor((R - L - 2 * GAP) / 3)),
      h = Math.max(CARD_MIN, Math.min(220, areaBot - areaTop)),
      x0 = Math.round(cx - (3 * w + 2 * GAP) / 2),
      y = Math.round(areaTop + (areaBot - areaTop - h) / 2),
      fs = Math.min(72, Math.max(32, h - 84));
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * (w + GAP);
      cards.push({ x, y, w, h });
      faces.push({ x: Math.round(x + w / 2 - fs / 2), y: y + 12, w: fs, h: fs });
    }
  } else {
    const avail = areaBot - areaTop,
      h = Math.max(CARD_MIN, Math.min(CARD_MAX, Math.floor((avail - 2 * GAP) / 3))),
      total = 3 * h + 2 * GAP,
      // kartlar kalan alanın altına yaslanır (başparmak); boşluk başlıkla kartlar arasında kalır
      y0 = Math.round(areaBot - total),
      x = Math.round(cx - cw / 2),
      fs = Math.min(72, h - 16);
    for (let i = 0; i < 3; i++) {
      const y = y0 + i * (h + GAP);
      cards.push({ x, y, w: cw, h });
      faces.push({ x: x + 10, y: Math.round(y + (h - fs) / 2), w: fs, h: fs });
    }
    // başlık kartların hemen üstünde (boşluk logo ile başlık arasında kalır)
    head.y = Math.max(head.y, y0 - 22);
  }
  return { landscape, logo, head, cards, faces, pace, row };
}

/** Tüm dokunma hedefleri ekranda mı, ≥ 44 pt mi, çakışmıyor mu (test ve sahne denetimi). */
export function menuFits(Lo: MenuLayout, W: number, H: number): string[] {
  const err: string[] = [];
  const all: [string, Box][] = [
    ...Lo.cards.map((b, i) => [`kart${i}`, b] as [string, Box]),
    ['tempo', Lo.pace],
    ...Lo.row.map((b, i) => [`satır${i}`, b] as [string, Box]),
  ];
  for (const [n, b] of all) {
    if (b.x < 0 || b.y < 0 || b.x + b.w > W || b.y + b.h > H) err.push(`${n} ekran dışı`);
    if (b.h < MIN_TAP || b.w < MIN_TAP) err.push(`${n} < ${MIN_TAP} pt`);
  }
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const [a, A] = all[i],
        [c, C] = all[j];
      if (A.x < C.x + C.w && C.x < A.x + A.w && A.y < C.y + C.h && C.y < A.y + A.h) err.push(`${a} × ${c}`);
    }
  if (Lo.cards[0] && Lo.cards[0].y < Lo.head.y + 10) err.push('kartlar başlığa değiyor');
  return err;
}
