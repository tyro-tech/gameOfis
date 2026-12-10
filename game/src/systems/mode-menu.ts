import MODES_ from '../data/modes.json';
import { DAYS, type PersonaId } from '../data';
import { calOf, type CalHost } from './calendar';
import type { FlowEvent } from './flow-machine';
import type { ModeId } from './mode';

/**
 * Mod menüsü (F5A; vizyon §4, ADR 0016 §2): Hikâye · Survivor · Fazla Mesai (F6B: tek tempo, `prefs.pace` yok;
 * eski Kısa/Tam yeri `pace` kutusu olarak boş kalır, yerleşim değişmesin). Saf modül (Phaser yok, `Save` yok); sahne `scenes/ModeScene.ts`. Birim testi mode-menu.test.ts.
 *
 * BAYRAK: `modes.json menu.on` (varsayılan `true`, F5F) ya da yerel test kancası `?modes` (`?modes=0` kapatır). Kapalıyken
 * akış birebir bugünkü: açılış → Personel Dosyası, Hikâye seçilemez (`story.enabled: false`).
 * Açıkken ana menü = mod ekranı: Hikâye (yalnız Pınar) doğrudan sabaha; Survivor ve Fazla Mesai Personel Dosyası'na
 * (persona seçimi) mod seçili olarak gider, oradan "Modlar" ile geri. Kilitli mod yok (Fazla Mesai baştan açık).
 * Kayıt: son mod `prefs.mode` (zaten `story` kabul eder).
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
 * Mod adları: TEK YER (ad kararı tek satırla değişir; ör. Survivor'un Türkçe adı). Fazla Mesai'nin oyundaki adı onaylı
 * veriden gelebilir (`otName`, yoksa buradaki ad).
 */
export const MODE_NAME: Readonly<Record<MenuMode, string>> = {
  story: 'Hikâye',
  survivor: 'Survivor',
  overtime: 'Fazla Mesai',
};

/** Kart metni: ad, tanıtım cümlesi, iki çip (düz bilgi rozeti), isteğe bağlı alt satır. */
export interface MenuLabel {
  name: string;
  /** tanıtım cümlesi (F5H, CEO onaylı: docs/production/approvals/2026-12-09-mode-cards.md; aynen) */
  blurb: string;
  chips: readonly [string, string];
  /** adın yanında sönük bilgi (persona / saat aralığı); yoksa null */
  sub: string | null;
}
export const MENU_LABEL: Readonly<Record<MenuMode, MenuLabel>> = {
  story: {
    name: MODE_NAME.story,
    blurb: 'Plazada ilk gün. İki haftalık deneme süresi.',
    chips: ['Plaza', '2 haftalık deneme'],
    sub: 'Ice Latte Pınar',
  },
  survivor: {
    name: MODE_NAME.survivor,
    blurb: 'Personanı seç. Takvim seni çoktan seçti.',
    chips: ['3 hafta', 'Boss + lanet'],
    sub: null,
  },
  overtime: {
    name: MODE_NAME.overtime,
    blurb: 'Herkes çıktı. Sen ve saat başı bir boss.',
    chips: ['Gece yarısı', 'Saatlik boss'],
    sub: '18:00–24:00',
  },
};

/**
 * Kartın devam bilgisi (mevcut veriden): Hikâye/Survivor takviminde ilerleme varsa "Devam: Hafta 1 · Salı"; Fazla
 * Mesai takvimsiz → null. Bozuk gün (NaN, negatif) → null.
 */
export function menuProgress(mode: MenuMode, sv: CalHost): string | null {
  if (mode === 'overtime') return null;
  const d = calOf(sv, mode).day;
  if (!Number.isFinite(d) || d <= 0) return null;
  const day = Math.floor(d);
  return `Devam: Hafta ${Math.floor(day / 5) + 1} · ${DAYS[day % 5]}`;
}
export const MENU_HEAD = 'Mod seç';
/** F5B: menünün marka bloğu; onaylı slogan (kök CLAUDE.md §1, Cenk), yeni metin değil */
export const MENU_TAGLINE = 'Beyaz yaka paça hayatta kal.';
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

/**
 * Kartın büstleri: sabit vitrin (F5I, Cenk: kart görseli; açık persona listesinden ve son seçimden bağımsız).
 * Hikâye Pınar; Survivor Erhan · Pınar · Serkan; Fazla Mesai Sensei Timur. Büst `ui/heroArt.ts heroBust`.
 */
export const MENU_FACES: Readonly<Record<MenuMode, readonly PersonaId[]>> = {
  story: [STORY_PERSONA],
  survivor: ['erhan', 'pinar', 'serkan'],
  overtime: ['timur'],
};
export const menuFaces = (mode: MenuMode): PersonaId[] => [...MENU_FACES[mode]];

/** Kutu (mantıksal piksel; sol üst köşe). */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/**
 * Kartın iç yerleşimi (F5H). `stage`: büstler üstte ortada (geniş/uzun yatay kart), altında metin ve çipler. `side`:
 * metin üstte tam genişlik, büst grubu sağ altta (kartın alt kenarına oturur), çipler sol altta. Kutular mutlak.
 */
export interface CardInner {
  kind: 'stage' | 'side';
  /** ad (+ alt satır) · tanıtım · devam satırı */
  text: Box;
  /** çip satırı (sol hizalı) */
  chips: Box;
  /** büst grubu: `n` büst, her biri `fs`×`fs`, adım `step` */
  faces: Box;
  fs: number;
  step: number;
}
export interface MenuLayout {
  landscape: boolean;
  /** küçük logo sol üst (marka bloğu yoksa) */
  logo: { x: number; y: number };
  /**
   * F5B marka bloğu: büyük OF!İŞ (px `size`, üst-orta `y`) + slogan (`tagY`, üst-orta); yer yoksa null ve küçük logo
   * kalır. F5H: telefonda kartlar büyür, marka bloğu başlığın hemen üstüne yaklaşır (ölü alan kapanır).
   */
  brand: { x: number; y: number; size: 48 | 32; tagY: number } | null;
  /** başlık ("Mod seç") merkezi */
  head: { x: number; y: number };
  /** üç mod kartı (MENU_MODES sırasıyla) */
  cards: Box[];
  /** kart içi yerleşim (MENU_MODES sırasıyla) */
  inner: CardInner[];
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
  /** dikey kart yüksekliği aralığı (marka yoksa alt sınır) */
  CARD_MIN = 76,
  CARD_MAX = 172,
  /** F5H: dikeyde marka bloğu ancak kart bu boyda kalırsa sığar (ad + tanıtım + devam + büst ≥ 48, portre tabanı) */
  CARD_PMIN = 132,
  /** F5B: yatayda marka bloğu varken kart boyu aralığı */
  CARD_LAND_MIN = 120,
  CARD_LAND_MAX = 200,
  /** bu boydan uzun yatay kart sahne düzeninde (büstler üstte) */
  STAGE_MIN = 176,
  /** slogan satırı yüksekliği (13 px gövde yazısı) */
  TAG_H = 18,
  /** yatay (PC) kart genişliği tavanı */
  CARD_WMAX = 300,
  COL_W = 380,
  /** kart iç boşluğu, çip satırı yüksekliği */
  PAD = 12,
  CHIP_H = 20,
  /** çip genişliği tahmini (11 px kalın gövde yazısı: karakter başı, iç boşluk, aralık) */
  CHIP_CH = 6.8,
  CHIP_PAD = 14,
  CHIP_GAP = 6;

/** çip satırının tahmini genişliği (yerleşim için; sahne gerçek ölçüyle çizer) */
export const chipsWidth = (chips: readonly string[]) =>
  Math.ceil(
    chips.reduce((s, c) => s + c.length * CHIP_CH + CHIP_PAD, 0) + CHIP_GAP * Math.max(0, chips.length - 1),
  );

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Kart içi yerleşim (saf). `n` büst sayısı, `need` çip satırının istediği genişlik. */
export function cardInner(b: Box, landscape: boolean, n: number, need: number): CardInner {
  const k = Math.max(1, n);
  if (landscape && b.h >= STAGE_MIN) {
    const fs = clamp(b.h - 140, 40, 72),
      step = k > 1 ? Math.min(Math.round(fs * 0.62), Math.floor((b.w - 2 * PAD - fs) / (k - 1))) : 0,
      gw = fs + (k - 1) * step,
      faces = { x: Math.round(b.x + b.w / 2 - gw / 2), y: b.y + 10, w: gw, h: fs },
      ty = faces.y + fs + 8,
      chips = { x: b.x + PAD, y: b.y + b.h - 10 - CHIP_H, w: b.w - 2 * PAD, h: CHIP_H };
    return {
      kind: 'stage',
      text: { x: b.x + PAD, y: ty, w: b.w - 2 * PAD, h: chips.y - 6 - ty },
      chips,
      faces,
      fs,
      step,
    };
  }
  // yan düzen: büstler sağ alt; çip satırına yer kalmazsa önce büst aralığı, sonra büst boyu küçülür
  let fs = clamp(b.h - 84, 36, 72),
    step = k > 1 ? Math.round(fs * 0.6) : 0;
  const room = () => b.w - PAD - 10 - (fs + (k - 1) * step) - 8 - PAD;
  while (room() < need && k > 1 && step > Math.round(fs * 0.4)) step--;
  while (room() < need && fs > 36) {
    fs--;
    if (k > 1) step = Math.min(step, Math.round(fs * 0.6));
  }
  const gw = fs + (k - 1) * step,
    faces = { x: b.x + b.w - 10 - gw, y: b.y + b.h - 2 - fs, w: gw, h: fs },
    text = { x: b.x + PAD, y: b.y + 10, w: b.w - 2 * PAD, h: faces.y - 4 - (b.y + 10) },
    chips = {
      x: b.x + PAD,
      y: b.y + b.h - 10 - CHIP_H,
      w: Math.max(0, faces.x - 8 - (b.x + PAD)),
      h: CHIP_H,
    };
  return { kind: 'side', text, chips, faces, fs, step };
}

/**
 * Yerleşim (saf): dikey telefonda kartlar alt alta (başparmak bölgesi alt yarı), altta Kısa/Tam ve Ayarlar; yatay
 * (PC) kartlar yan yana. Her hedef ≥ 44 pt; hepsi güvenli alanın içinde. `n`: kart başına büst sayısı; `need`: kart
 * başına çip satırı genişliği (varsayılan: MENU_LABEL çiplerinin tahmini).
 */
export function menuLayout(
  W: number,
  H: number,
  sa: { top: number; bottom: number; left: number; right: number } = { top: 0, bottom: 0, left: 0, right: 0 },
  n: readonly number[] = [1, 3, 1],
  need: readonly number[] = MENU_MODES.map((m) => chipsWidth(MENU_LABEL[m].chips)),
): MenuLayout {
  const landscape = W > H && W >= 640,
    L = M + sa.left,
    R = W - M - sa.right,
    top = sa.top + 8,
    bottom = H - sa.bottom - 10,
    cw = Math.min(COL_W, R - L),
    cx = Math.round((L + R) / 2);
  // alttan yukarı: düğme satırı, eski Kısa/Tam yeri (F6B: boş, yerleşim sabit)
  const rowY = bottom - ROW_H,
    third = Math.floor((cw - 2 * 8) / 3),
    row = [{ x: Math.round(cx - third / 2), y: rowY, w: third, h: ROW_H }],
    pace = { x: Math.round(cx - cw / 2), y: rowY - GAP - PACE_H, w: cw, h: PACE_H };
  const logo = { x: L, y: top },
    head = { x: cx, y: top + 52 },
    areaBot = pace.y - GAP - (landscape ? 8 : 4);
  /** marka bloğu yüksekliği: logo (px + kontur payı) + 6 + slogan satırı */
  const brandH = (size: 48 | 32) => size + 8 + 6 + TAG_H;
  let brand: MenuLayout['brand'] = null;
  const cards: Box[] = [];
  if (landscape) {
    // PC/yatay: marka bloğu ortada, başlık ve kartlar altında
    const size: 48 | 32 = H >= 500 ? 48 : 32,
      w = Math.min(CARD_WMAX, Math.floor((R - L - 2 * GAP) / 3)),
      x0 = Math.round(cx - (3 * w + 2 * GAP) / 2);
    let h: number, y: number;
    const room = areaBot - (top + 4) - (brandH(size) + 18 + 20);
    if (room >= CARD_LAND_MIN) {
      // marka + başlık + kartlar + Kısa/Tam + Ayarlar tek yığın, dikeyde ortalı
      h = Math.min(CARD_LAND_MAX, room);
      const slack = room - h,
        up = Math.ceil(slack / 2);
      pace.y -= up;
      for (const r of row) r.y -= up;
      const bTop = top + 4 + Math.floor(slack / 2);
      brand = { x: cx, y: bTop, size, tagY: bTop + size + 8 + 6 };
      head.y = bTop + brandH(size) + 18;
      y = head.y + 20;
    } else {
      const areaTop = head.y + 20;
      h = Math.max(CARD_MIN, Math.min(220, areaBot - areaTop));
      y = Math.round(areaTop + (areaBot - areaTop - h) / 2);
    }
    for (let i = 0; i < 3; i++) cards.push({ x: x0 + i * (w + GAP), y, w, h });
  } else {
    const x = Math.round(cx - cw / 2),
      cTop = top + 26; // ₺ satırının altı
    // marka bloğu + başlık + kartlar: kartlar alta yaslı (başparmak), marka başlığın hemen üstünde
    let h = 0;
    for (const size of [48, 32] as const) {
      const hh = Math.min(CARD_MAX, Math.floor((areaBot - cTop - brandH(size) - 35 - 2 * GAP) / 3));
      if (hh >= CARD_PMIN) {
        h = hh;
        const y0 = areaBot - (3 * h + 2 * GAP);
        head.y = y0 - 16;
        const hi = head.y - 19 - brandH(size),
          by = Math.round(cTop + (hi - cTop) * 0.7);
        brand = { x: cx, y: by, size, tagY: by + size + 8 + 6 };
        break;
      }
    }
    if (!brand) {
      const areaTop = head.y + 20;
      h = Math.max(CARD_MIN, Math.min(CARD_MAX, Math.floor((areaBot - areaTop - 2 * GAP) / 3)));
      head.y = Math.max(head.y, areaBot - (3 * h + 2 * GAP) - 22);
    }
    const y0 = Math.round(areaBot - (3 * h + 2 * GAP));
    for (let i = 0; i < 3; i++) cards.push({ x, y: y0 + i * (h + GAP), w: cw, h });
  }
  const inner = cards.map((b, i) => cardInner(b, landscape, n[i] ?? 1, need[i] ?? 0));
  return { landscape, logo, brand, head, cards, inner, pace, row };
}

/** Kart içi kutular kartın içinde mi, birbirine biniyor mu (test ve sahne denetimi). */
export function innerFits(
  Lo: MenuLayout,
  need: readonly number[] = MENU_MODES.map((m) => chipsWidth(MENU_LABEL[m].chips)),
): string[] {
  const err: string[] = [],
    inside = (a: Box, b: Box) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h,
    cut = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  Lo.inner.forEach((q, i) => {
    const b = Lo.cards[i];
    for (const [n, x] of [
      ['metin', q.text],
      ['çip', q.chips],
      ['büst', q.faces],
    ] as const)
      if (!inside(x, b)) err.push(`kart${i} ${n} dışarıda`);
    if (cut(q.text, q.faces)) err.push(`kart${i} metin × büst`);
    if (cut(q.chips, q.faces)) err.push(`kart${i} çip × büst`);
    if (cut(q.text, q.chips)) err.push(`kart${i} metin × çip`);
    if (q.chips.w < (need[i] ?? 0)) err.push(`kart${i} çip satırı dar (${q.chips.w} < ${need[i]})`);
    if (q.text.h < 44) err.push(`kart${i} metin alanı alçak (${q.text.h})`);
  });
  return err;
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
