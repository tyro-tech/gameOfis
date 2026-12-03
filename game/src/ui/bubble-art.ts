/**
 * Konuşma balonu ve boss plakası pixel dili (FB6, Cenk 2026-12-03: "konuşma baloncukları hiç unique ve cool
 * değil, çok belli aislop … boss isimleri o kadar uzun olmamalı … hem isim hem öğrendi aynı stilde … balonlar ve
 * yazılar çok büyük"). Saf: çizim hücre listesi (cihaz pikseli) döner, UIScene Graphics ile doldurur.
 *
 * Kural: **yazı pikseli = sprite pikseli.** Balon, kuyruk, plaka ve yazı (Pixelify Sans, 8 piksellik ızgara)
 * dünyanın piksel ızgarasında çizilir: bir sanat pikseli `u` = dünya zoom'u (cihaz px, tam sayı). Okunurluk tabanı:
 * yazı pikseli en az 4/3 CSS px (telefonda dünya pikseli; Pixelify büyük harf 6,7 CSS px). Çerçeve 1 u `#15171c`,
 * ışık sol üstten (üst iç satır açık, alt iç satır gölge, sağ-alt 1 u düşen gölge), köşe pikseli boş, kuyruk
 * basamaklı ve konuşanın üstüne kayar.
 */
import type { BubbleStyle } from '../scenes/GameScene';

export const OUTLINE = 0x15171c;
/** Pixelify Sans tasarım ızgarası: 1 em = 8 piksel */
export const PIX_EM = 8;
/** yazı pikseli alt sınırı (CSS px) */
export const MIN_PX_CSS = 4 / 3;
/** Pixelify ölçüleri (yazı pikseli): taban çizgisinin üstü (aksanlı büyük harf dahil) ve altı */
export const ASC = 7;
export const DESC = 2;

/**
 * Seçenekler (geçici seçici `?bubble=A|B|C`; Cenk seçince kalan tek stil olur):
 * A Piksel balon: kâğıt rengi, çentikli köşe, konuşana göre aksan şeridi.
 * B Dahili mesaj: koyu ofis bildirimi kartı, renkli konuşan sekmesi, açık yazı.
 * C Post-it: kare not kâğıdı, kıvrık köşe; boss notu bantlı.
 */
export type BubbleVariant = 'A' | 'B' | 'C';
export const BUBBLE_VARIANTS: readonly BubbleVariant[] = ['A', 'B', 'C'];
export function bubbleVariant(search: string): BubbleVariant {
  const v = new URLSearchParams(search).get('bubble')?.toUpperCase();
  return BUBBLE_VARIANTS.includes(v as BubbleVariant) ? (v as BubbleVariant) : 'A';
}

/**
 * Sanat pikseli (cihaz px): dünya pikseli, okunurluk tabanının altına inmez. `zoomDev` dünya kamerasının zoom'u
 * (dünya px → cihaz px), `dpr` cihaz px / CSS px, `big` büyük yazı (Access) bir piksel büyütür.
 */
export function artPx(zoomDev: number, dpr: number, big = false): number {
  const z = Number.isFinite(zoomDev) && zoomDev > 0 ? Math.round(zoomDev) : 1,
    d = Number.isFinite(dpr) && dpr > 0 ? dpr : 1,
    floor = Math.ceil(MIN_PX_CSS * d - 1e-6);
  return Math.max(1, z, floor) + (big ? 1 : 0);
}

export interface Cell {
  x: number;
  y: number;
  w: number;
  h: number;
  c: number;
  a?: number;
}

const lerp = (a: number, b: number, t: number) => {
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};
const PAPER = 0xf4f0e6,
  PANEL = 0x1e1a2b,
  WHITE = 0xffffff;

/** Balon renkleri: dolgu, üst iç ışık, alt iç gölge, yazı, aksan (şerit/halka) */
export interface BubbleTone {
  fill: number;
  hi: number;
  lo: number;
  ink: string;
  /** vurgu ({red}) mürekkebi (kontrast ≥ 4,5:1) */
  hot: string;
  strip?: number;
  ring?: number;
  tape?: boolean;
}
export function bubbleTone(v: BubbleVariant, kind: BubbleStyle, accent: number): BubbleTone {
  if (v === 'B') {
    const base = { fill: PANEL, hi: 0x3a3350, lo: 0x15121f, ink: '#f5f1ff', hot: '#ff8a9a' };
    if (kind === 'enemy') return { ...base, ink: '#c9c2dc', strip: 0x6d6585 };
    if (kind === 'boss') return { ...base, ring: accent, strip: accent };
    return { ...base, strip: accent };
  }
  if (v === 'C') {
    const note = (c: number, t: number) => lerp(c, PAPER, t);
    if (kind === 'enemy') return { fill: 0xe9e4d8, hi: WHITE, lo: 0xcfc7b6, ink: '#3a3446', hot: '#a50f26' };
    if (kind === 'boss') {
      const f = note(accent, 0.45);
      return {
        fill: f,
        hi: lerp(f, WHITE, 0.5),
        lo: lerp(f, OUTLINE, 0.18),
        ink: '#120e1c',
        hot: '#5a0010',
        tape: true,
      };
    }
    const f = note(accent, 0.55);
    return { fill: f, hi: lerp(f, WHITE, 0.5), lo: lerp(f, OUTLINE, 0.15), ink: '#1b1724', hot: '#a50f26' };
  }
  const paper = { fill: PAPER, hi: WHITE, lo: 0xd9d2c3, ink: '#1b1724', hot: '#a50f26' };
  if (kind === 'enemy') return { fill: 0xe2dccd, hi: 0xf4f0e6, lo: 0xc7bfae, ink: '#3a3446', hot: '#a50f26' };
  if (kind === 'boss') return { ...paper, ring: accent, hot: '#5a0010' };
  return { ...paper, strip: accent };
}

/** Balon kutusu ölçüsü (cihaz px): yazı genişliği `textW`, sanat pikseli `u`. */
export function bubbleBox(v: BubbleVariant, tone: BubbleTone, textW: number, u: number) {
  const lead = tone.strip !== undefined ? 3 : 0, // şerit 2 u + 1 u boşluk
    ring = tone.ring !== undefined ? 1 : 0,
    padX = 2 + ring,
    w = Math.ceil(textW / u) * u + (2 + 2 * padX + lead) * u + (v === 'C' ? u : 0),
    // satır: çerçeve, aksanlı büyük harf payı (ASC; aksan üst ışık satırına değer), alt uzantı, gölge satırı, çerçeve
    h = (2 + ASC + DESC + 1 + 2 * ring) * u;
  return {
    w,
    h,
    /** yazının sol kenarı ve taban çizgisi (kutunun sol üstüne göre) */
    textX: (1 + padX + lead) * u,
    baseY: (1 + ring + ASC) * u,
  };
}

/** Kuyruk boyu (kutunun altından, cihaz px) */
export const tailH = (u: number) => 2 * u;

/**
 * Balonun hücreleri (kutunun sol üstüne göre). `tail`: kuyruk ortası (kutu içinde x, cihaz px) ya da null (kuyruksuz,
 * yana kaymış balon). Sıra: düşen gölge, çerçeve, dolgu, ışık, aksan, kuyruk.
 */
export function paintBubble(
  v: BubbleVariant,
  tone: BubbleTone,
  w: number,
  h: number,
  u: number,
  tail: number | null,
) {
  const out: Cell[] = [],
    r = (x: number, y: number, ww: number, hh: number, c: number, a?: number) =>
      out.push(a === undefined ? { x, y, w: ww, h: hh, c } : { x, y, w: ww, h: hh, c, a });
  const notch = v !== 'C';
  // düşen gölge (ışık sol üst): sağ ve alt 1 u
  r(u, h, w - (notch ? 2 * u : u), u, OUTLINE, 0.45);
  r(w, u, u, h - (notch ? u : 0), OUTLINE, 0.45);
  // çerçeve: çentikli (köşe pikseli boş) ya da kare
  if (notch) {
    r(u, 0, w - 2 * u, h, OUTLINE);
    r(0, u, w, h - 2 * u, OUTLINE);
  } else r(0, 0, w, h, OUTLINE);
  // dolgu, üst iç ışık, alt iç gölge
  r(u, u, w - 2 * u, h - 2 * u, tone.fill);
  r(u, u, w - 2 * u, u, tone.hi);
  r(u, h - 2 * u, w - 2 * u, u, tone.lo);
  if (tone.ring !== undefined) {
    // boss: kalın çerçeve (1 u boss rengi halka içeride)
    r(u, u, w - 2 * u, u, tone.ring);
    r(u, h - 2 * u, w - 2 * u, u, tone.ring);
    r(u, u, u, h - 2 * u, tone.ring);
    r(w - 2 * u, u, u, h - 2 * u, tone.ring);
  }
  if (tone.strip !== undefined) {
    const o = tone.ring !== undefined ? 2 * u : u;
    r(o, o, 2 * u, h - 2 * o, tone.strip);
    r(o, o, u, u, lerp(tone.strip, WHITE, 0.45)); // şeridin ışık pikseli
  }
  if (v === 'C') {
    // kıvrık köşe (sağ alt, 3 u): kâğıt arkası gölgede, katlanma çizgisi çerçeve renginde
    const F = 4;
    for (let i = 0; i < F; i++) {
      // köşeden dışarıda kalan üçgeni boşalt (zemin görünür): dolgu yerine şeffaf olamayız, çerçeve rengini sil diye
      // dolguyu kıvrık kâğıt rengiyle örteriz
      r(w - (F - i) * u, h - (i + 1) * u, (F - i) * u, u, lerp(tone.fill, OUTLINE, 0.28));
      r(w - (F - i) * u - u, h - (i + 1) * u, u, u, OUTLINE);
    }
    if (tone.tape) {
      // bant: üst ortada yarı saydam şerit
      const tw = Math.min(12 * u, Math.floor(w / u / 3) * u);
      r(Math.round((w - tw) / 2 / u) * u, -2 * u, tw, 4 * u, WHITE, 0.6);
      r(Math.round((w - tw) / 2 / u) * u, 2 * u, tw, u, OUTLINE, 0.15);
    }
  }
  if (tail !== null) {
    const c = Math.round(tail / u) * u;
    // kutunun alt çerçevesinde 3 u açıklık, altında basamaklı 2 satır
    r(c - u, h - 2 * u, 3 * u, u, tone.fill);
    r(c - u, h - u, 3 * u, u, tone.fill);
    r(c - 2 * u, h, u, u, OUTLINE);
    r(c - u, h, u, u, OUTLINE);
    r(c, h, u, u, tone.fill);
    r(c + u, h, u, u, OUTLINE);
    r(c, h + u, u, u, OUTLINE);
  }
  return out;
}

/**
 * Pixelify Sans "fi"/"fl" bitişik harfi (ligatür) "fikrimdi"yi "Akrimdi" gibi okutuyor: f'den sonra sıfır genişlikli
 * birleştirmeyici (U+200C) koyar. Yalnız ekrana basılan metin; satır verisi değişmez.
 */
export function noLigature(s: string) {
  return s.replace(/f(?=[iıİlf])/g, 'f\u200c');
}

/** Açılış: ilk 0,1 sn tam sanat pikseli basamaklarla iner (2 u → 1 u → 0); ölçek yok, piksel bozulmaz. */
export function popOffset(age: number, u: number) {
  return age < 0.05 ? 2 * u : age < 0.1 ? u : 0;
}
/** Hızlı yazım: saniyede 70 harf (30 harflik satır 0,43 sn), ilk karede en az 1 harf. */
export const TYPE_CPS = 70;
export function revealCount(len: number, age: number) {
  return Math.max(1, Math.min(len, Math.floor(age * TYPE_CPS) + 1));
}

/**
 * Az ama seçkin balon (FB6). Öncelik boss > kahraman > NPC > düşman. Ekranda en çok: boss 1, kahraman 1, NPC 1,
 * düşman 2 (sahada boss balonu varken 1), toplam 3. Yeni balon kendi sınıfının en eskisini düşürür (konuşma akar);
 * toplam doluysa en eski düşman balonu gider; düşüremiyorsa yeni düşman balonu açılmaz.
 */
export const BUBBLE_CAP = { boss: 1, hero: 1, npc: 1, enemy: 2, enemyWithBoss: 1, total: 3 } as const;
export const BUBBLE_RANK: Record<BubbleStyle, number> = { boss: 0, hero: 1, npc: 2, enemy: 3 };
export function admitBubble<B extends { style: BubbleStyle }>(
  list: B[],
  style: BubbleStyle,
): { keep: B[]; ok: boolean } {
  const keep = [...list];
  const count = (s: BubbleStyle) => keep.filter((b) => b.style === s).length,
    dropOldest = (s: BubbleStyle) => {
      const i = keep.findIndex((b) => b.style === s);
      if (i < 0) return false;
      keep.splice(i, 1);
      return true;
    };
  const cap =
    style === 'enemy' ? (count('boss') > 0 ? BUBBLE_CAP.enemyWithBoss : BUBBLE_CAP.enemy) : BUBBLE_CAP[style];
  while (count(style) >= cap) dropOldest(style);
  if (style === 'boss') while (count('enemy') > BUBBLE_CAP.enemyWithBoss) dropOldest('enemy');
  while (keep.length >= BUBBLE_CAP.total) {
    if (dropOldest('enemy')) continue;
    if (style === 'enemy') return { keep: list, ok: false };
    // yalnız boss/kahraman/NPC dolu: en düşük öncelikli (NPC) gider
    const low = [...keep].sort((a, b) => BUBBLE_RANK[b.style] - BUBBLE_RANK[a.style])[0];
    if (!low || BUBBLE_RANK[low.style] <= BUBBLE_RANK[style]) return { keep: list, ok: false };
    keep.splice(keep.indexOf(low), 1);
  }
  return { keep, ok: true };
}

/**
 * Boss plakasında kısa ad (FB6: "boss isimleri o kadar uzun olmamalı"). Düz ad, espri değil; giriş kartı, bant ve
 * Sicil tam adı (ed.json `name`) kullanmaya devam eder. Fazla Mesai'nin özel adları (yönetim kurulu) olduğu gibi.
 */
export const BOSS_SHORT: Record<string, string> = {
  bedo: 'BEDO',
  kuyruk: 'HAYRO',
  can: 'PERFORMANS',
  m55: 'SON DAKİKA',
  gm: 'GM',
};
export function plateName(type: string, name: string | undefined, full: string | undefined) {
  if (name && full && name !== full) return name;
  return BOSS_SHORT[type] ?? name ?? full ?? type;
}

export interface PlateIn {
  /** sprite'ın ekrandaki yatay merkezi ve üst kenarı (cihaz px) */
  cx: number;
  top: number;
  /** sprite genişliği (cihaz px) */
  sprW: number;
  /** ad yazısının genişliği (cihaz px) */
  nameW: number;
  u: number;
  /** plakanın inebileceği en üst y (cihaz px) */
  minY: number;
  /** durum rozeti ("ÖĞRENDİ") genişliği; 0 = yok */
  tagW: number;
}
/** Boss plakası yerleşimi (cihaz px; hepsi u'ya oturur): ad satırı + can çubuğu, sprite'ın üstünde. */
export function plateBox(i: PlateIn) {
  const u = i.u,
    snap = (n: number) => Math.round(n / u) * u,
    barW = Math.max(12 * u, snap(i.sprW * 0.9)),
    w = Math.max(barW + 4 * u, Math.ceil(i.nameW / u) * u + 6 * u),
    h = (1 + ASC + DESC + 2 + 1 + 1) * u,
    x = snap(i.cx - w / 2),
    y = snap(Math.max(i.minY, i.top - 2 * u - h));
  return {
    x,
    y,
    w,
    h,
    nameX: x + snap((w - i.nameW) / 2),
    baseY: y + (1 + ASC) * u,
    barX: x + snap((w - barW) / 2),
    barY: y + (1 + ASC + DESC) * u,
    barW,
    barH: 2 * u,
    // rozet plakanın sağına iliştirilmiş sekme (plaka yerinden oynamaz; çerçeveleri 1 u örtüşür)
    tag: i.tagW > 0 ? { x: x + w - u, y: y + u, w: i.tagW, h: (2 + ASC + DESC) * u } : null,
  };
}

/** Boss plakası hücreleri (koyu pano, boss renginde çubuk ve köşe ışığı). `hp` 0–1. */
export function paintPlate(P: ReturnType<typeof plateBox>, u: number, bossCol: number, hp: number) {
  const out: Cell[] = [],
    r = (x: number, y: number, w: number, h: number, c: number, a?: number) =>
      out.push(a === undefined ? { x, y, w, h, c } : { x, y, w, h, c, a });
  const { x, y, w, h } = P;
  r(x + u, y + h, w - 2 * u, u, OUTLINE, 0.45);
  r(x + w, y + u, u, h - u, OUTLINE, 0.45);
  r(x + u, y, w - 2 * u, h, OUTLINE);
  r(x, y + u, w, h - 2 * u, OUTLINE);
  r(x + u, y + u, w - 2 * u, h - 2 * u, PANEL, 0.94);
  r(x + u, y + u, w - 2 * u, u, 0x3a3350);
  // boss renginde köşe ışığı (sol üst) — plaka kime ait, adla değil renkle de okunur
  r(x + u, y + u, 2 * u, u, bossCol);
  r(x + u, y + u, u, 2 * u, bossCol);
  // can çubuğu: oluk, dolgu, dolgunun üst ışığı, çeyrek çentikleri
  const fw = Math.round((P.barW * Math.max(0, Math.min(1, hp))) / u) * u;
  r(P.barX, P.barY, P.barW, P.barH, 0x0a0812);
  if (fw > 0) {
    r(P.barX, P.barY, fw, P.barH, bossCol);
    r(P.barX, P.barY, fw, u, lerp(bossCol, WHITE, 0.4));
  }
  for (const q of [0.25, 0.5, 0.75])
    r(P.barX + Math.round((P.barW * q) / u) * u, P.barY, u, P.barH, PANEL, 0.6);
  return out;
}

/** Durum rozeti ("ÖĞRENDİ"): addan ayrı biçim — sarı dolu sekme, kalkan simgesi, koyu yazı. */
export const TAG_FILL = 0xffd84d;
export const TAG_INK = '#1b1724';
/** kalkan simgesi (5×6 u): bağışıklık */
const SHIELD = ['#####', '#...#', '#.#.#', '#...#', '.#.#.', '..#..'];
export const TAG_ICON_W = 5;
export function paintTag(tx: number, ty: number, tw: number, th: number, u: number) {
  const out: Cell[] = [],
    r = (x: number, y: number, w: number, h: number, c: number) => out.push({ x, y, w, h, c });
  r(tx + u, ty, tw - 2 * u, th, OUTLINE);
  r(tx, ty, tw, th - u, OUTLINE);
  r(tx + u, ty + u, tw - 2 * u, th - 2 * u, TAG_FILL);
  r(tx + u, ty + th - 2 * u, tw - 2 * u, u, 0xd9a92a);
  const ix = tx + 2 * u,
    iy = ty + Math.round((th - 6 * u) / 2 / u) * u;
  SHIELD.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === '#') r(ix + i * u, iy + j * u, u, u, OUTLINE);
  });
  return out;
}
/** rozet genişliği: çerçeve + kalkan + boşluk + yazı + pay */
export const tagWidth = (textW: number, u: number) =>
  (2 + TAG_ICON_W + 2) * u + Math.ceil(textW / u) * u + 3 * u;
