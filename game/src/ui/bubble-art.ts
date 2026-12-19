/**
 * Konuşma balonu ve boss plakası pixel dili (FB6, Cenk 2026-12-03: "konuşma baloncukları hiç unique ve cool
 * değil, çok belli aislop … boss isimleri o kadar uzun olmamalı … hem isim hem öğrendi aynı stilde … balonlar ve
 * yazılar çok büyük"). Saf: çizim hücre listesi (cihaz pikseli) döner, UIScene Graphics ile doldurur.
 *
 * Kural: balon, kuyruk, plaka ve yazı (Pixelify Sans, 8 piksellik ızgara) cihaz pikseli ızgarasında çizilir; bir
 * sanat pikseli `u` tam sayı cihaz px. FB6'da `u` = dünya zoom'u (yazı pikseli = sprite pikseli); FB7'de bir basamak
 * iri (`artPx`, telefonda 5 cihaz px = 1,67 CSS px, Pixelify büyük harf 8,3 CSS px). Okunurluk tabanı: yazı pikseli
 * en az 4/3 CSS px. Çerçeve 1 u `#15171c`,
 * ışık sol üstten (üst iç satır açık, alt iç satır gölge, sağ-alt 1 u düşen gölge), köşe pikseli boş, kuyruk
 * basamaklı ve konuşanın üstüne kayar. Stil "Piksel balon" (Cenk 2026-12-03, A seçimi): kâğıt rengi, çentikli köşe,
 * konuşana göre aksan (kahraman persona şeridi, boss halkası, düşman soluk).
 *
 * Yer (H2, Cenk 2026-12-08: "yürürken konuşma baloncukları titremesin"): kutunun İÇİ `u` ızgarasında, kutunun
 * ekrandaki YERİ 1 cihaz pikseli ızgarasında ve konuşanın çizildiği noktaya (`speakerScreen`) kilitli. Eskiden yer de
 * `u`'ya yuvarlanıyor ve konuşan tam dünya birimine (Math.round) alınıyordu; sprite ise 1/zoom ızgarasında
 * (`snapDev`) çizildiği için balon yürürken sahibine göre her iki karede bir `u` (telefonda 5 cihaz px) zıplıyordu.
 */
import type { BubbleStyle } from '../scenes/GameScene';
import { snapDev, stepUp } from '../systems/pixel-cam';

/**
 * Konuşanın ekrandaki noktası (bir eksen, cihaz px, tam sayı): sprite'ın çizildiği dünya konumu (`snapDev`,
 * GameScene.render / npcs) eksi kamera görüş kutusu (`worldView`), dünya zoom'uyla. Balon ve plaka bundan konumlanır;
 * kamera ve sprite aynı 1/zoom ızgarasında olduğu için kahraman yürürken bu değer sabit kalır.
 */
export function speakerScreen(world: number, view: number, zoom: number) {
  return Math.round((snapDev(world, zoom) - view) * zoom);
}

export const OUTLINE = 0x15171c;
/** Pixelify Sans tasarım ızgarası: 1 em = 8 piksel */
export const PIX_EM = 8;
/** yazı pikseli alt sınırı (CSS px) */
export const MIN_PX_CSS = 4 / 3;
/** Pixelify ölçüleri (yazı pikseli): taban çizgisinin üstü (aksanlı büyük harf dahil) ve altı */
export const ASC = 7;
export const DESC = 2;

/**
 * Sanat pikseli (cihaz px): dünya pikseli, okunurluk tabanının altına inmez; FB7 (Cenk 2026-12-04: "konuşma
 * balonları bir tık büyüt, çok küçük oldu") bunun bir basamak üstü (`stepUp`: telefonda 4 → 5 cihaz px, %25; PC
 * 1080p 2 → 3, Retina 3 → 4). Yazı pikseli artık sprite pikselinden bir adım iri, yine bütün cihaz pikseli. `zoomDev`
 * dünya kamerasının zoom'u (dünya px → cihaz px), `dpr` cihaz px / CSS px, `big` büyük yazı (Access) bir piksel
 * daha büyütür (taşarsa `fitArt` geri çeker).
 */
export function artPx(zoomDev: number, dpr: number, big = false): number {
  return stepUp(artBase(zoomDev, dpr)) + (big ? 1 : 0);
}
/** FB6 tabanı: dünya pikseli ya da okunurluk tabanı (hangisi büyükse); `fitArt` bunun altına inmez. */
export function artBase(zoomDev: number, dpr: number): number {
  const z = Number.isFinite(zoomDev) && zoomDev > 0 ? Math.round(zoomDev) : 1,
    d = Number.isFinite(dpr) && dpr > 0 ? dpr : 1,
    floor = Math.ceil(MIN_PX_CSS * d - 1e-6);
  return Math.max(1, z, floor);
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
}
export function bubbleTone(kind: BubbleStyle, accent: number): BubbleTone {
  const paper = { fill: PAPER, hi: WHITE, lo: 0xd9d2c3, ink: '#1b1724', hot: '#a50f26' };
  if (kind === 'enemy') return { fill: 0xe2dccd, hi: 0xf4f0e6, lo: 0xc7bfae, ink: '#3a3446', hot: '#a50f26' };
  if (kind === 'boss') return { ...paper, ring: accent, hot: '#5a0010' };
  return { ...paper, strip: accent };
}

/** F5K: iki satırlı balonda satır aralığı (sanat pikseli): harf yüksekliği + alt uzantı + 1 u boşluk */
export const LINE_PITCH = ASC + DESC + 1;
/** Balon kutusu ölçüsü (cihaz px): yazı genişliği `textW` (en uzun satır), sanat pikseli `u`, satır sayısı `lines`. */
export function bubbleBox(tone: BubbleTone, textW: number, u: number, lines = 1) {
  const lead = tone.strip !== undefined ? 3 : 0, // şerit 2 u + 1 u boşluk
    ring = tone.ring !== undefined ? 1 : 0,
    padX = 2 + ring,
    w = Math.ceil(textW / u) * u + (2 + 2 * padX + lead) * u,
    // satır: çerçeve, aksanlı büyük harf payı (ASC; aksan üst ışık satırına değer), alt uzantı, gölge satırı, çerçeve
    h = (2 + ASC + DESC + 1 + 2 * ring + (Math.max(1, lines) - 1) * LINE_PITCH) * u;
  return {
    w,
    h,
    /** yazının sol kenarı ve taban çizgisi (kutunun sol üstüne göre) */
    textX: (1 + padX + lead) * u,
    baseY: (1 + ring + ASC) * u,
  };
}

/**
 * Balon güvenli alana sığmıyorsa sanat pikselini küçült (FB7: Büyük yazı + uzun satır + dar telefon). `textW` yazının
 * `u`'daki genişliği (pixel font: genişlik u ile doğru orantılı), `avail` güvenli alan genişliği (cihaz px). En küçük
 * `min` (okunurluk tabanı); orada da sığmıyorsa `min` döner (kenetleme yine çalışır).
 */
export function fitArt(tone: BubbleTone, textW: number, u: number, avail: number, min = 1, lines = 1) {
  let v = u;
  while (v > Math.max(1, min) && bubbleBox(tone, (textW * v) / u, v, lines).w > avail) v--;
  return v;
}

/**
 * Balonun sol kenarı (cihaz px, tam sayı; H2: sahibini 1 px adımla izler) güvenli alan [left, right] içinde: kutu
 * `w` sığıyorsa her durumda `left ≤ x` ve `x + w ≤ right` (FB7 CEO kontrolü: Büyük yazıda balon kenardan
 * kesilmesin). Sığmıyorsa sola dayanır (`fitArt` önce küçültür).
 */
export function clampBox(x: number, w: number, left: number, right: number, u: number) {
  const lo = Math.ceil(left / u) * u,
    hi = Math.floor((right - w) / u) * u,
    v = Number.isFinite(x) ? Math.round(x) : lo;
  return hi < lo ? lo : Math.min(hi, Math.max(lo, v));
}

/** Kuyruk boyu (kutunun altından, cihaz px) */
export const tailH = (u: number) => 2 * u;

/**
 * Balonun hücreleri (kutunun sol üstüne göre). `tail`: kuyruk ortası (kutu içinde x, cihaz px) ya da null (kuyruksuz,
 * yana kaymış balon). Sıra: düşen gölge, çerçeve, dolgu, ışık, aksan, kuyruk.
 */
export function paintBubble(tone: BubbleTone, w: number, h: number, u: number, tail: number | null) {
  const out: Cell[] = [],
    r = (x: number, y: number, ww: number, hh: number, c: number, a?: number) =>
      out.push(a === undefined ? { x, y, w: ww, h: hh, c } : { x, y, w: ww, h: hh, c, a });
  // düşen gölge (ışık sol üst): sağ ve alt 1 u
  r(u, h, w - 2 * u, u, OUTLINE, 0.45);
  r(w, u, u, h - u, OUTLINE, 0.45);
  // çerçeve: çentikli (köşe pikseli boş)
  r(u, 0, w - 2 * u, h, OUTLINE);
  r(0, u, w, h - 2 * u, OUTLINE);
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
 * düşman 2 (sahada boss balonu varken 1), toplam 2 (F5K: "balonlar birbirine binmez, en çok 2"). Yeni balon kendi sınıfının en eskisini düşürür (konuşma akar);
 * toplam doluysa en eski düşman balonu gider; düşüremiyorsa yeni düşman balonu açılmaz.
 */
export const BUBBLE_CAP = { boss: 1, hero: 1, npc: 1, enemy: 2, enemyWithBoss: 1, total: 2 } as const;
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
  bedo: 'BEDO AI',
  kuyruk: 'HAYRO',
  can: 'İK',
  m55: 'KİLİTÇİOĞLU',
  gm: 'CEO',
  mute: 'MUTE BEY',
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
/**
 * Boss plakası yerleşimi (cihaz px): ad satırı + can çubuğu, sprite'ın üstünde. Ölçüler ve iç yerleşim `u`'ya oturur;
 * plakanın ekrandaki yeri 1 cihaz px adımla boss'u izler (H2: `u` adımla zıplamaz).
 */
export function plateBox(i: PlateIn) {
  const u = i.u,
    snap = (n: number) => Math.round(n / u) * u,
    barW = Math.max(12 * u, snap(i.sprW * 0.9)),
    w = Math.max(barW + 4 * u, Math.ceil(i.nameW / u) * u + 6 * u),
    h = (1 + ASC + DESC + 2 + 1 + 1) * u,
    x = Math.round(i.cx - w / 2),
    y = Math.round(Math.max(i.minY, i.top - 2 * u - h));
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
