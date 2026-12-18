/**
 * Ana menü sahnesi, Konsept A "24. kat asansör holü" (T33c; Cenk seçti, mock: T33 A). Kodla pixel art, saf: Phaser ve
 * DOM yok. Çıktı RGBA tamponu (sanat pikseli); sahne bunu bir tuvale `putImageData` ile koyup tam sayı ölçekle
 * (`menuFit`) büyütür, yumuşatma kapalı.
 *
 * Katmanlar (arkadan öne):
 *   1. `back`  : duvar, cam cephe + şehir (gökyüzü moda göre), kat göstergesi logosu (LED "OF!İŞ" + kat), pirinç
 *                slogan plakası, asansör, saksı, floresanlar, zemin, şerit çizgileri, spot ve gölgeler.
 *   2. Murat Bey (atlas `murat_0..5`, sahne çizer): turnike sırasının ARKASINDAN geçer (`loops.murat`).
 *   3. `front` : turnike kabinleri + cam kanatlar + okuyucu ışıkları (şeffaf zemin).
 *   4. personalar (atlas `<id>_idle_0..3`, sahne çizer): `layout.feet[i]` ayak noktasına, seçili olmayanlar `DIM_TINT`.
 *   5. metin/UI (sahne çizer, son çözünürlükte): mod adları `layout.signs`, slogan `layout.plaque`, açıklama
 *      `layout.panel`, birincil buton `layout.cta`, ₺ rozeti `layout.badge`, ayarlar `layout.gear`.
 *
 * Döngüler (`menuLoops(t)`, t = menü açılalı geçen sn): kat göstergesi 23 → 24 bir kez, "!" LED'i yanıp söner,
 * seçili şeridin okuyucusu yeşil nabız atar, bir floresan arada titrer, bulutlar kayar, Murat Bey tepsiyle ~20 sn'de
 * bir geçer. Gökyüzü seçili moda göre (Hikâye gün doğumu, Survivor öğle, Fazla Mesai gece); mod değişince
 * 0,4 sn'de (`SKY_FADE`) sıralı dither ile geçer (`skyAt`). Rastgelelik yok: aynı durum → aynı kare.
 * Birim testi: menu-art.test.ts.
 */
import type { PersonaId } from '../data';
import { menuLanes, type MenuMode } from '../systems/mode-menu';

export type MenuKind = 'pc' | 'phone';
export type SkyMode = 'dawn' | 'noon' | 'night';
type RGB = readonly [number, number, number];
type Ramp = readonly [RGB, RGB, RGB];

/** Kutu, sanat pikseli (sol üst). */
export interface ArtBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface ArtPoint {
  x: number;
  y: number;
}

/** Şerit sırası = lobideki turnikeler soldan sağa: veriden (`modes.json menu.lanes`, T29; 2 ya da 3) */
export const LANE_MODES: readonly MenuMode[] = menuLanes();
/** Hikâye gün doğumu, Survivor öğle, Fazla Mesai gece (CEO kararı, B'deki ışık fikri). */
export const MODE_SKY: Readonly<Record<MenuMode, SkyMode>> = {
  story: 'dawn',
  survivor: 'noon',
  overtime: 'night',
};
/** gökyüzü geçişi (sn) */
export const SKY_FADE = 0.4;
/** şerit vurgu rengi (tabela çizgisi, zemin şeridi): Hikâye sıcak, Survivor sarı, Fazla Mesai kırmızı */
export const MODE_COL: Readonly<Record<MenuMode, string>> = {
  story: '#ffc45c',
  survivor: '#f0d640',
  overtime: '#e85468',
};
/** seçili olmayan şeridin personası: çarpımsal ton (Phaser `setTint`) */
export const DIM_TINT = 0x6b7094;
/** persona idle animasyonu (atlas `<id>_idle_0..3`) kare hızı */
export const IDLE_FPS = 4;
/** Murat Bey yürüyüşü (atlas `murat_0..5`, sağa bakar) */
export const MURAT_FPS = 8;
export const MURAT_FRAMES = 6;
/** Murat Bey turu: ilk geçiş t = 4 sn, sonra her 20 sn */
export const MURAT_FIRST = 4;
export const MURAT_PERIOD = 20;
/** Murat Bey hızı (sanat pikseli / sn) */
export const MURAT_SPEED = 30;

/** Sahnenin kullandığı kutular ve noktalar (sanat pikseli). */
export interface MenuArtLayout {
  kind: MenuKind;
  w: number;
  h: number;
  /** zemin çizgisi (duvar bitişi) */
  floor: number;
  /** şeritlerin dokunma alanı (tabeladan ayak altına), LANE_MODES sırasıyla */
  lanes: ArtBox[];
  /** şerit tabelaları: mod adı buraya ortalanır */
  signs: ArtBox[];
  /** persona ayak noktası (sprite'ın görünür son satırı buraya oturur) */
  feet: ArtPoint[];
  /** pirinç slogan plakası (metin buraya ortalanır) */
  plaque: ArtBox;
  /** kat göstergesi (logo) kutusu */
  logo: ArtBox;
  /** seçili modun açıklama paneli ve birincil buton (sahne çizer; sanatta boş zemin) */
  panel: ArtBox;
  cta: ArtBox;
  /** ₺ rozeti ve ayarlar düğmesi */
  badge: ArtBox;
  gear: ArtBox;
  /** Murat Bey'in yürüdüğü ayak çizgisi (turnike sırasının arkası) */
  muratY: number;
}

// ---------------------------------------------------------------- renkler
const NAVY: RGB = [28, 32, 64];
const OUT: RGB = [21, 23, 28];
const R: Record<string, Ramp> = {
  stone: [
    [96, 100, 112],
    [128, 132, 146],
    [164, 168, 180],
  ],
  floor: [
    [52, 56, 72],
    [72, 78, 96],
    [98, 104, 124],
  ],
  metal: [
    [62, 70, 82],
    [92, 102, 118],
    [124, 136, 152],
  ],
  steel: [
    [90, 94, 102],
    [150, 156, 166],
    [214, 220, 228],
  ],
  brass: [
    [120, 84, 30],
    [176, 132, 52],
    [232, 196, 110],
  ],
  glass: [
    [60, 96, 120],
    [90, 140, 166],
    [170, 220, 236],
  ],
  yel: [
    [176, 138, 26],
    [224, 188, 42],
    [255, 226, 110],
  ],
  red: [
    [110, 30, 34],
    [170, 50, 48],
    [224, 100, 84],
  ],
  leaf: [
    [30, 70, 40],
    [50, 110, 58],
    [90, 160, 80],
  ],
  dark: [
    [14, 15, 22],
    [24, 26, 36],
    [40, 42, 56],
  ],
};
/** pirinç plaka renkleri (ModeScene: slogan 12 px'te sığmazsa plaka sahnede genişler, T34) */
export const PLAQUE: { readonly ramp: Ramp; readonly out: RGB } = { ramp: R.brass, out: NAVY };
const GREEN: readonly RGB[] = [
  [40, 120, 80],
  [70, 190, 120],
  [120, 255, 170],
];
const READER_OFF: RGB = [70, 76, 96];

interface SkyPal {
  sky: RGB[];
  far: RGB;
  near: RGB;
  lit: RGB;
  pl: number;
  stars: boolean;
  sun: RGB | null;
  cloud: [RGB, RGB];
  /** zemindeki pencere ışığı (eklenir) */
  beam: RGB;
}
const SKY: Record<SkyMode, SkyPal> = {
  dawn: {
    sky: [
      [70, 60, 120],
      [140, 84, 124],
      [214, 120, 108],
      [248, 168, 104],
      [255, 214, 140],
    ],
    far: [150, 98, 118],
    near: [64, 46, 78],
    lit: [255, 214, 140],
    pl: 0.1,
    stars: false,
    sun: [255, 236, 170],
    cloud: [
      [255, 196, 170],
      [226, 150, 150],
    ],
    beam: [26, 16, 0],
  },
  noon: {
    sky: [
      [84, 140, 210],
      [110, 164, 224],
      [146, 192, 236],
      [180, 214, 242],
      [206, 228, 246],
    ],
    far: [146, 166, 188],
    near: [96, 112, 138],
    lit: [170, 226, 246],
    pl: 0.18,
    stars: false,
    sun: null,
    cloud: [
      [250, 252, 255],
      [204, 220, 238],
    ],
    beam: [18, 20, 22],
  },
  night: {
    sky: [
      [14, 16, 40],
      [22, 22, 56],
      [36, 30, 72],
      [56, 40, 88],
      [86, 52, 96],
    ],
    far: [46, 40, 78],
    near: [22, 24, 46],
    lit: [246, 210, 122],
    pl: 0.38,
    stars: true,
    sun: null,
    cloud: [
      [58, 52, 94],
      [44, 40, 78],
    ],
    beam: [0, 0, 0],
  },
};

// ---------------------------------------------------------------- yardımcılar
/** sabit hash → [0, 1) (kozmetik) */
function h01(a: number, b = 0, c = 0): number {
  let t =
    Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 0x7f4a7c15, 1597334677) ^ Math.imul(c, 374761393);
  t ^= t >>> 15;
  t = Math.imul(t, 2246822519);
  t ^= t >>> 13;
  t = Math.imul(t, 3266489917);
  t ^= t >>> 16;
  return (t >>> 0) / 4294967296;
}
/** 4×4 sıralı dither eşiği → [0, 1) */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

class Buf {
  readonly d: Uint8ClampedArray;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.d = new Uint8ClampedArray(w * h * 4);
  }
  dot(x: number, y: number, c: RGB) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    this.d[i] = c[0];
    this.d[i + 1] = c[1];
    this.d[i + 2] = c[2];
    this.d[i + 3] = 255;
  }
  get(x: number, y: number): RGB | null {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    const i = (y * this.w + x) * 4;
    return this.d[i + 3] ? [this.d[i], this.d[i + 1], this.d[i + 2]] : null;
  }
  rect(x: number, y: number, w: number, h: number, c: RGB) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.dot(i, j, c);
  }
  hline(x0: number, x1: number, y: number, c: RGB) {
    for (let i = x0; i <= x1; i++) this.dot(i, y, c);
  }
  vline(x: number, y0: number, y1: number, c: RGB) {
    for (let j = y0; j <= y1; j++) this.dot(x, j, c);
  }
  /** pah kenarlı kutu: ışık sol üst, alt/sağ koyu, dış çizgi */
  box(x: number, y: number, w: number, h: number, r: Ramp, out: RGB = NAVY) {
    this.rect(x, y, w, h, r[1]);
    this.hline(x + 1, x + w - 2, y + 1, r[2]);
    this.vline(x + 1, y + 1, y + h - 2, r[2]);
    this.hline(x + 1, x + w - 2, y + h - 2, r[0]);
    this.vline(x + w - 2, y + 1, y + h - 2, r[0]);
    this.hline(x, x + w - 1, y, out);
    this.hline(x, x + w - 1, y + h - 1, out);
    this.vline(x, y, y + h - 1, out);
    this.vline(x + w - 1, y, y + h - 1, out);
  }
  /** var olan piksele işlem (boş piksel atlanır) */
  shade(x0: number, y0: number, w: number, h: number, f: (x: number, y: number, c: RGB) => RGB) {
    for (let y = Math.max(0, y0); y < Math.min(this.h, y0 + h); y++)
      for (let x = Math.max(0, x0); x < Math.min(this.w, x0 + w); x++) {
        const c = this.get(x, y);
        if (c) this.dot(x, y, f(x, y, c));
      }
  }
}
const add = (c: RGB, k: RGB): RGB => [
  Math.min(255, c[0] + k[0]),
  Math.min(255, c[1] + k[1]),
  Math.min(255, c[2] + k[2]),
];
const mulc = (c: RGB, k: number): RGB => [Math.round(c[0] * k), Math.round(c[1] * k), Math.round(c[2] * k)];

// ---------------------------------------------------------------- yerleşim
const PC_FLOOR = 136,
  PH_FLOOR = 200;
const PC_LANES = [182, 234, 286],
  PH_LANES = [24, 65, 106];

/** İki tuval: PC geniş 320×180, telefon dikey 130×282 (×3 = 390×846, iPhone dikey). */
export const MENU_LAYOUT: Readonly<Record<MenuKind, MenuArtLayout>> = {
  pc: {
    kind: 'pc',
    w: 320,
    h: 180,
    floor: PC_FLOOR,
    lanes: PC_LANES.map((x) => ({ x: x - 26, y: 56, w: 52, h: 96 })),
    signs: PC_LANES.map((x) => ({ x: x - 22, y: 62, w: 44, h: 11 })),
    feet: PC_LANES.map((x) => ({ x, y: PC_FLOOR + 12 })),
    plaque: { x: 52, y: 54, w: 88, h: 11 },
    logo: { x: 28, y: 8, w: 134, h: 44 },
    panel: { x: 160, y: 152, w: 156, h: 15 },
    cta: { x: 160, y: 167, w: 156, h: 12 },
    badge: { x: 272, y: 3, w: 21, h: 10 },
    gear: { x: 303, y: 3, w: 13, h: 13 },
    muratY: PC_FLOOR + 1,
  },
  phone: {
    kind: 'phone',
    w: 130,
    h: 282,
    floor: PH_FLOOR,
    lanes: PH_LANES.map((x) => ({ x: x - 20, y: 152, w: 40, h: 62 })),
    signs: PH_LANES.map((x) => ({ x: x - 18, y: 156, w: 36, h: 10 })),
    feet: PH_LANES.map((x) => ({ x, y: PH_FLOOR + 10 })),
    plaque: { x: 17, y: 67, w: 96, h: 10 },
    logo: { x: 19, y: 24, w: 92, h: 40 },
    panel: { x: 4, y: 216, w: 122, h: 32 },
    cta: { x: 5, y: 252, w: 120, h: 22 },
    badge: { x: 4, y: 5, w: 24, h: 11 },
    gear: { x: 111, y: 3, w: 15, h: 15 },
    muratY: PH_FLOOR + 1,
  },
};

/**
 * Görünüme sığdırma: en boy oranına göre tuval (dikey → telefon), tam sayı ölçek (≥ 1), ortalanmış kayma (CSS/mantıksal
 * piksel). Telefon tuvali 282 satır; iPhone'da ×3 = 846, alttaki 2 px taşabilir (boş zemin).
 */
export function menuFit(
  viewW: number,
  viewH: number,
): { kind: MenuKind; scale: number; x: number; y: number } {
  const kind: MenuKind = viewH > viewW * 1.1 ? 'phone' : 'pc',
    L = MENU_LAYOUT[kind],
    // telefon: 2 satır taşma payı (846 → 844)
    scale = Math.max(1, Math.floor(Math.min(viewW / L.w, (viewH + (kind === 'phone' ? 2 : 0)) / L.h)));
  return {
    kind,
    scale,
    x: Math.floor((viewW - L.w * scale) / 2),
    y: kind === 'phone' ? 0 : Math.floor((viewH - L.h * scale) / 2),
  };
}

// ---------------------------------------------------------------- durum / döngüler
export interface SkyState {
  from: SkyMode;
  to: SkyMode;
  /** 0 = from, 1 = to (dither eşiği) */
  mix: number;
}

/** Mod değişiminden bu yana `since` sn geçtiyse gökyüzü: 0,4 sn'de geçer, 1/16 adımlı (gereksiz kare yok). */
export function skyAt(prev: MenuMode, next: MenuMode, since: number): SkyState {
  const mix = prev === next ? 1 : Math.min(1, Math.max(0, Math.floor((since / SKY_FADE) * 16) / 16));
  return { from: MODE_SKY[prev], to: MODE_SKY[next], mix };
}

export interface MenuLoops {
  /** kat göstergesi */
  floor: '23' | '24';
  /** yukarı ok yanıyor mu (kat değişirken yanıp söner) */
  arrow: boolean;
  /** "!" LED'i yanık mı */
  bang: boolean;
  /** seçili okuyucunun yeşil nabzı (0 sönük … 2 parlak) */
  reader: 0 | 1 | 2;
  /** titreyen floresan sönük mü */
  fluoOff: boolean;
  /** bulut kayması (sanat pikseli, tam sayı) */
  cloud: number;
  /** Murat Bey (yoksa null): ayak noktası x (sanat pikseli) ve yürüyüş karesi `murat_<frame>` */
  murat: { x: number; frame: number } | null;
}

/** t sn'deki döngü durumu (saf). Sahne bunu her karede sorar, değiştiyse `menuArt` ile yeniden çizer. */
export function menuLoops(t: number, kind: MenuKind): MenuLoops {
  const L = MENU_LAYOUT[kind];
  // kat: 0,7 sn'de 23 → 24, ok o arada 6 Hz yanıp söner (1 sn'den kısa, tek sefer)
  const floor = t < 0.7 ? '23' : '24',
    arrow = t < 0.9 && Math.floor(t * 6) % 2 === 0;
  // "!": 3,2 sn döngüde iki kısa sönme (neon takılması; saniyede ≤ 3 yanıp sönme)
  const b = t % 3.2,
    bang = !((b >= 2.6 && b < 2.72) || (b >= 2.86 && b < 2.96));
  // okuyucu nabzı 1,4 sn
  const s = Math.sin((t / 1.4) * Math.PI * 2),
    reader: 0 | 1 | 2 = s > 0.35 ? 2 : s > -0.35 ? 1 : 0;
  // floresan: 9 sn'de bir, 1 sn içinde üç kısa sönme
  const f = t % 9,
    fluoOff = (f >= 6 && f < 6.08) || (f >= 6.3 && f < 6.36) || (f >= 6.62 && f < 6.78);
  const cloud = Math.floor(t * 2);
  // Murat Bey: soldan sağa, sahnenin dışından dışına
  let murat: MenuLoops['murat'] = null;
  if (t >= MURAT_FIRST) {
    const c = (t - MURAT_FIRST) % MURAT_PERIOD,
      x = Math.round(-24 + c * MURAT_SPEED);
    if (x <= L.w + 24) murat = { x, frame: Math.floor(t * MURAT_FPS) % MURAT_FRAMES };
  }
  return { floor, arrow, bang, reader, fluoOff, cloud, murat };
}

/** Şeritteki persona: Hikâye Pınar; Survivor son seçilen persona (yoksa bugünkü kartın ilki, Erhan); Fazla Mesai
 * bugünkü kart (Sensei Timur). `last` = `Save.prefs.persona`, `valid` = açık personalar. T33d (CEO): aynı kişi iki
 * şeritte görünmez; son persona Pınar ya da Timur ise Survivor şeridi Erhan'a düşer. */
export function lanePersonas(
  last: string | null | undefined,
  valid: readonly string[],
): Record<MenuMode, PersonaId> {
  const story: PersonaId = 'pinar',
    overtime: PersonaId = 'timur',
    surv =
      last && valid.includes(last) && last !== story && last !== overtime ? (last as PersonaId) : 'erhan';
  return { story, survivor: surv, overtime };
}

export interface MenuArtState {
  sel: MenuMode;
  sky: SkyState;
  t: number;
}
export interface MenuArtFrame {
  w: number;
  h: number;
  /** arka katman (opak) */
  back: Uint8ClampedArray;
  /** ön katman: turnikeler (şeffaf zemin) */
  front: Uint8ClampedArray;
}

// ---------------------------------------------------------------- şehir (gökyüzü moda göre)
interface Bld {
  x: number;
  w: number;
  h: number;
  layer: 0 | 1;
}
function buildings(w: number, h: number, seed: number): Bld[] {
  const out: Bld[] = [];
  let n = 0;
  const rnd = () => h01(seed, n++);
  for (const [layer, hmin, hmax] of [
    [0, 0.25, 0.6],
    [1, 0.2, 0.72],
  ] as const) {
    let x = -Math.floor(rnd() * 6);
    while (x < w) {
      const bw = 6 + Math.floor(rnd() * 9),
        bh = Math.floor(h * (hmin + rnd() * (hmax - hmin)));
      out.push({ x, w: bw, h: bh, layer });
      x += bw + Math.floor(rnd() * 3);
    }
  }
  return out;
}

/** bulut lekeleri: pencere genişliğine göre birkaç yassı elips, yatay kayar (sarmal) */
interface Cloud {
  cx: number;
  cy: number;
  rx: number;
}
function clouds(w: number, h: number, seed: number, shift: number): Cloud[] {
  const span = w + 40;
  return [0, 1, 2].map((k) => ({
    cx: ((((h01(seed, 90 + k) * span + shift * (1 + k * 0.5)) % span) + span) % span) - 20,
    cy: Math.floor(h * (0.12 + h01(seed, 95 + k) * 0.22)),
    rx: 6 + Math.floor(h01(seed, 99 + k) * 6),
  }));
}
function cloudAt(lx: number, ly: number, cl: Cloud[]): 0 | 1 | 2 {
  for (const { cx, cy, rx } of cl) {
    const dx = (lx - cx) / rx,
      dy = (ly - cy) / 2;
    if (dx * dx + dy * dy <= 1) return dy > 0.2 ? 2 : 1;
  }
  return 0;
}

/** pencerenin bina haritası (bir kez): her piksel için katman (-1 gök, 0 uzak, 1 yakın), ışık adayı, ikaz ışığı */
interface BMap {
  layer: Int8Array;
  /** ışık adayı pikselinin eşik hash'i (aday değilse 2) */
  lit: Float32Array;
  beacon: Uint8Array;
  star: Uint8Array;
}
const BMAPS = new Map<string, BMap>();
function bmap(w: number, h: number, seed: number): BMap {
  const key = `${w}x${h}:${seed}`,
    hit = BMAPS.get(key);
  if (hit) return hit;
  const blds = buildings(w, h, seed),
    layer = new Int8Array(w * h).fill(-1),
    lit = new Float32Array(w * h).fill(2),
    beacon = new Uint8Array(w * h);
  for (const lay of [0, 1] as const)
    for (const b of blds) {
      if (b.layer !== lay) continue;
      for (let ly = h - b.h; ly < h; ly++)
        for (let lx = Math.max(0, b.x); lx < Math.min(w, b.x + b.w); lx++) {
          const i = ly * w + lx,
            xx = lx - b.x,
            yy = ly - (h - b.h);
          layer[i] = lay;
          lit[i] =
            yy >= 2 && yy < b.h - 1 && (yy - 2) % 3 === 0 && xx >= 1 && xx < b.w - 1 && (xx - 1) % 2 === 0
              ? h01(seed + b.x * 7, lx, ly)
              : 2;
        }
      if (lay === 1 && h01(seed, b.x, 3) < 0.3) {
        const bx = b.x + (b.w >> 1),
          by = h - b.h - 1;
        if (bx >= 0 && bx < w && by >= 0 && layer[by * w + bx] < 0) beacon[by * w + bx] = 1;
      }
    }
  const star = new Uint8Array(w * h);
  for (let ly = 0; ly < h / 3; ly++)
    for (let lx = 0; lx < w; lx++) star[ly * w + lx] = h01(seed, lx, ly + 500) < 0.03 ? 1 : 0;
  const m = { layer, lit, beacon, star };
  BMAPS.set(key, m);
  return m;
}

function skyPixel(tod: SkyMode, lx: number, ly: number, w: number, h: number, M: BMap, cl: Cloud[]): RGB {
  const P = SKY[tod],
    i = ly * w + lx,
    lay = M.layer[i];
  if (lay >= 0) {
    if ((tod !== 'noon' || lay === 1) && M.lit[i] < P.pl * (lay ? 1 : 0.6)) return P.lit;
    return lay ? P.near : P.far;
  }
  if (tod === 'night' && M.beacon[i]) return [255, 80, 80];
  // güneş
  if (P.sun) {
    const sx = Math.floor(w * 0.72),
      sy = Math.floor(h * 0.42),
      d = (lx - sx) ** 2 + (ly - sy) ** 2;
    if (d <= 12) return P.sun;
    if (d <= 26) return [255, 214, 150];
  }
  const c = cloudAt(lx, ly, cl);
  if (c) return P.cloud[c - 1];
  if (P.stars && M.star[i]) return [200, 210, 255];
  // gradyan + dama dither
  const t = (ly / h) ** 1.3 * P.sky.length,
    bi = Math.min(P.sky.length - 1, Math.floor(t));
  if (bi < P.sky.length - 1 && (lx + ly) % 2 === 0 && t - bi > 0.6) return P.sky[bi + 1];
  return P.sky[bi];
}

/** cam cephe + şehir: iki gökyüzü arasında sıralı dither geçişi; çerçeve, kayıt ve parıltı */
function city(
  c: Buf,
  x0: number,
  y0: number,
  w: number,
  h: number,
  sky: SkyState,
  shift: number,
  seed: number,
  mull: number[],
) {
  const M = bmap(w, h, seed),
    cl = clouds(w, h, seed, shift);
  for (let ly = 0; ly < h; ly++)
    for (let lx = 0; lx < w; lx++) {
      const tod = sky.mix >= 1 || bayer(x0 + lx, y0 + ly) < sky.mix ? sky.to : sky.from;
      c.dot(x0 + lx, y0 + ly, skyPixel(tod, lx, ly, w, h, M, cl));
    }
  const fr = R.steel;
  for (let i = -2; i < w + 2; i++) {
    c.dot(x0 + i, y0 - 2, NAVY);
    c.dot(x0 + i, y0 - 1, fr[2]);
    c.dot(x0 + i, y0 + h, fr[1]);
    c.dot(x0 + i, y0 + h + 1, NAVY);
  }
  for (let j = -2; j < h + 2; j++) {
    c.dot(x0 - 2, y0 + j, NAVY);
    c.dot(x0 - 1, y0 + j, fr[2]);
    c.dot(x0 + w, y0 + j, fr[0]);
    c.dot(x0 + w + 1, y0 + j, NAVY);
  }
  for (const mx of mull) {
    c.vline(x0 + mx, y0, y0 + h - 1, fr[1]);
    c.vline(x0 + mx + 1, y0, y0 + h - 1, fr[0]);
  }
  const g = Math.min(6, w - 6);
  for (let k = 0; k < g; k++) {
    c.dot(x0 + 2 + k, y0 + 2 + k, [235, 235, 245]);
    c.dot(x0 + 5 + k, y0 + 2 + k, [180, 190, 220]);
  }
}

// ---------------------------------------------------------------- kat göstergesi (LED logo)
/** 11 satırlık glifler (İ noktası, Ş çengeli dahil) */
const GLYPH: Record<string, string[]> = {
  O: [
    '       ',
    '       ',
    ' ##### ',
    '##   ##',
    '##   ##',
    '##   ##',
    '##   ##',
    '##   ##',
    ' ##### ',
    '       ',
    '       ',
  ],
  F: [
    '       ',
    '       ',
    '#######',
    '##     ',
    '##     ',
    '###### ',
    '##     ',
    '##     ',
    '##     ',
    '       ',
    '       ',
  ],
  '!': ['  ', '  ', '##', '##', '##', '##', '##', '  ', '##', '  ', '  '],
  İ: [
    '  ##  ',
    '      ',
    '######',
    '  ##  ',
    '  ##  ',
    '  ##  ',
    '  ##  ',
    '  ##  ',
    '######',
    '      ',
    '      ',
  ],
  Ş: [
    '       ',
    '       ',
    ' ######',
    '##     ',
    '##     ',
    ' ##### ',
    '     ##',
    '     ##',
    '###### ',
    '   ##  ',
    '  ##   ',
  ],
};
const LOGO = ['O', 'F', '!', 'İ', 'Ş'];
/** logo LED hücreleri (sütun, satır, harf); genişlik sütun */
export function logoCells(): { cells: { k: number; r: number; ch: string }[]; cols: number } {
  const cells: { k: number; r: number; ch: string }[] = [];
  let x = 0;
  for (const ch of LOGO) {
    const g = GLYPH[ch];
    g.forEach((row, r) => [...row].forEach((v, k) => v === '#' && cells.push({ k: x + k, r, ch })));
    x += g[0].length + 1;
  }
  return { cells, cols: x - 1 };
}
const LOGO_CELLS = logoCells();

function ledLogo(c: Buf, x0: number, y0: number, pitch: number, bang: boolean) {
  const { cells, cols } = LOGO_CELLS;
  for (let r = 0; r < 11; r++)
    for (let k = 0; k < cols; k++) c.dot(x0 + k * pitch, y0 + r * pitch, [44, 30, 22]);
  for (const { k, r, ch } of cells) {
    const isBang = ch === '!';
    const x = x0 + k * pitch,
      y = y0 + r * pitch;
    if (isBang && !bang) {
      c.dot(x, y, [70, 26, 26]);
      if (pitch > 2) c.dot(x + 1, y, [56, 22, 22]);
      continue;
    }
    const on: RGB = isBang ? [255, 72, 72] : [255, 184, 60],
      hi: RGB = isBang ? [255, 190, 180] : [255, 236, 160];
    c.dot(x, y, hi);
    if (pitch >= 2) {
      c.dot(x + 1, y, on);
      c.dot(x, y + 1, on);
      c.dot(x + 1, y + 1, mulc(on, 0.75));
    }
    if (pitch >= 3)
      for (const [dx, dy] of [
        [-1, 0],
        [2, 0],
        [0, -1],
        [0, 2],
      ]) {
        const p = c.get(x + dx, y + dy);
        if (p && p[0] < 90) c.dot(x + dx, y + dy, isBang ? [96, 30, 30] : [90, 50, 26]);
      }
  }
  return cols * pitch;
}

/** 3×5 rakam (kat göstergesi) */
const DIGIT: Record<string, string[]> = {
  '2': ['###', '  #', '###', '#  ', '###'],
  '3': ['###', '  #', '###', '  #', '###'],
  '4': ['# #', '# #', '###', '  #', '  #'],
  '^': [' # ', '###', '   ', '   ', '   '],
};
function digits(c: Buf, x: number, y: number, s: string, col: RGB, pitch: number) {
  for (const ch of s) {
    const g = DIGIT[ch];
    g.forEach((row, r) =>
      [...row].forEach((v, k) => v === '#' && c.rect(x + k * pitch, y + r * pitch, pitch, pitch, col)),
    );
    x += (g[0].length + 1) * pitch;
  }
}

// ---------------------------------------------------------------- hol parçaları
function lobbyBg(c: Buf, floorY: number, top: number) {
  const st = R.stone;
  for (let y = top; y < floorY; y++) {
    for (let x = 0; x < c.w; x++) {
      const v = (x / c.w) * 0.5 + ((y - top) / (floorY - top)) * 0.5;
      let col = v < 0.25 ? st[2] : v < 0.7 ? st[1] : st[0];
      if ((Math.floor(x / 24) + Math.floor(y / 16)) % 2 && col === st[1] && (x * 7 + y * 3) % 23 === 0)
        col = st[2];
      c.dot(x, y, col);
    }
    if (y % 16 === 15) c.hline(0, c.w - 1, y, st[0]);
  }
  for (let x = 0; x < c.w; x += 24) c.vline(x, top, floorY - 1, st[0]);
  c.hline(0, c.w - 1, floorY - 3, R.metal[2]);
  c.hline(0, c.w - 1, floorY - 2, R.metal[0]);
  c.hline(0, c.w - 1, floorY - 1, NAVY);
  const fl = R.floor;
  for (let y = floorY; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const odd = (Math.floor(x / 16) + Math.floor((y - floorY) / 10)) % 2,
        nx = x / c.w,
        ny = (y - floorY) / (c.h - floorY),
        v = nx * 0.6 + ny * 0.4;
      let t = v < 0.3 ? 2 : v < 0.7 ? 1 : 0;
      if (odd) t = Math.max(0, t - 1);
      c.dot(x, y, fl[t]);
    }
}

/** tavan floresanları (bir tanesi arada titrer) */
function tubes(c: Buf, y: number, xs: number[], flickIdx: number, off: boolean) {
  xs.forEach((x0, i) => {
    const dim = off && i === flickIdx;
    c.hline(x0, x0 + 30, y, dim ? [120, 124, 136] : [255, 250, 230]);
    c.hline(x0, x0 + 30, y + 1, dim ? [96, 100, 112] : [220, 226, 236]);
    // ışık süzmesi duvarda
    if (!dim)
      c.shade(x0 - 2, y + 2, 35, 3, (xx, yy, p) =>
        bayer(xx, yy) < 0.5 - (yy - y - 2) * 0.15 ? add(p, [14, 14, 10]) : p,
      );
  });
}

function reflect(c: Buf, x0: number, x1: number, yFloor: number, depth: number) {
  for (let j = 0; j < depth; j++)
    for (let x = x0; x < x1; x++) {
      const src = c.get(x, yFloor - 1 - j),
        dst = c.get(x, yFloor + j);
      if (src && dst) {
        const k = 0.22 * (1 - j / depth);
        c.dot(
          x,
          yFloor + j,
          [0, 1, 2].map((i) => Math.round(dst[i] * (1 - k) + src[i] * k)) as unknown as RGB,
        );
      }
    }
}

function elevator(c: Buf, x: number, y: number, w: number, h: number) {
  c.box(x - 4, y - 4, w + 8, h + 4, R.steel);
  c.rect(x, y, w, h, [20, 22, 32]);
  const half = w >> 1;
  for (const side of [0, 1]) {
    const dx = x + (side ? half : 0);
    c.box(dx, y, half, h, R.metal);
    for (let j = y + 3; j < y + h - 3; j += 4) c.dot(dx + (side ? half - 3 : 2), j, R.metal[2]);
  }
  // çağrı butonu
  c.box(x + w + 7, y + (h >> 1) - 6, 6, 11, R.steel);
  c.box(x + w + 8, y + (h >> 1) - 4, 4, 3, R.yel);
  c.box(x + w + 8, y + (h >> 1), 4, 3, R.metal);
}

function plant(c: Buf, x: number, y: number) {
  c.box(x, y, 9, 8, R.red);
  for (const [dx, dy] of [
    [-2, -6],
    [1, -10],
    [4, -12],
    [7, -9],
    [9, -5],
    [3, -6],
  ])
    c.box(x + 1 + dx, y + dy, 4, 6, R.leaf);
}

/** turnike kabini: x sol kenar, 8 geniş; üstte okuyucu (lit = okuyucu ışığı) */
function cabinet(c: Buf, x: number, top: number, bot: number, lit: RGB | null) {
  c.box(x, top, 8, bot - top, R.steel);
  c.box(x + 1, top - 3, 6, 4, R.dark);
  c.hline(x + 2, x + 5, top - 2, lit ?? READER_OFF);
  c.box(x + 2, top + 4, 4, 5, R.dark);
  c.rect(x + 3, top + 5, 2, 3, lit ?? [60, 66, 84]);
  if (lit) {
    // okuyucu parıltısı kabinin üstüne taşar
    c.dot(x + 1, top - 4, mulc(lit, 0.55));
    c.dot(x + 6, top - 4, mulc(lit, 0.55));
    c.hline(x + 2, x + 5, top - 4, mulc(lit, 0.8));
  }
}
function flap(c: Buf, x0: number, x1: number, y: number, lit: boolean) {
  const col: RGB = lit ? [190, 255, 210] : [170, 220, 236];
  for (let x = x0; x <= x1; x++) {
    c.dot(x, y, col);
    c.dot(x, y + 1, R.glass[1]);
    c.dot(x, y + 2, R.glass[0]);
  }
  c.hline(x0, x1, y + 3, NAVY);
}
function laneSign(c: Buf, b: ArtBox, col: RGB, on: boolean) {
  c.vline(b.x + 6, b.y - 6, b.y, R.metal[0]);
  c.vline(b.x + b.w - 7, b.y - 6, b.y, R.metal[0]);
  c.box(b.x, b.y, b.w, b.h, R.dark);
  c.hline(b.x + 2, b.x + b.w - 3, b.y + b.h - 2, on ? col : [60, 56, 70]);
  if (on) c.hline(b.x + 3, b.x + b.w - 4, b.y + b.h - 3, mulc(col, 0.45));
}

/** zemin: şerit çizgileri (kabin hizasından öne açılır) + seçili şeridin renkli eşiği */
function laneFloor(c: Buf, cabX: number[], floorY: number, bottom: number, selI: number, col: RGB) {
  const line: RGB = [42, 46, 60],
    hi: RGB = [112, 118, 140];
  for (const x of cabX) {
    const cx = x + 4;
    for (let y = floorY + 2; y < bottom; y++) {
      const off = Math.round((cx - c.w / 2) * ((y - floorY) / 220));
      c.dot(cx + off, y, line);
      c.dot(cx + off + 1, y, hi);
    }
  }
  // seçili eşik çizgisi (kanatların hemen önünde)
  const x0 = cabX[selI] + 9,
    x1 = cabX[selI + 1] - 2;
  c.hline(x0, x1, floorY + 3, col);
  c.hline(x0 + 1, x1 - 1, floorY + 4, mulc(col, 0.55));
}

function shadow(c: Buf, x: number, y: number, w: number, k = 0.55) {
  const hw = w / 2;
  for (let i = -Math.floor(hw); i <= Math.floor(hw); i++)
    for (let j = -2; j <= 2; j++)
      if ((i / hw) ** 2 + (j / 2.2) ** 2 < 1) {
        const p = c.get(x + i, y + j);
        if (p)
          c.dot(x + i, y + j, [Math.round(p[0] * k), Math.round(p[1] * k), Math.round(p[2] * (k + 0.05))]);
      }
}
function spot(c: Buf, x: number, y: number, rx: number, ry: number) {
  c.shade(x - rx, y - ry, rx * 2 + 1, ry * 2 + 1, (xx, yy, p) => {
    const d = ((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2;
    if (d >= 1) return p;
    // kenarda dither: yumuşak ama piksel
    if (d > 0.6 && bayer(xx, yy) < (d - 0.6) / 0.4) return p;
    return add(p, [30, 26, 14]);
  });
}
/** pencere ışığı zeminde (sol cephe), saate göre renk */
function beam(c: Buf, x0: number, floorY: number, len: number, k: RGB) {
  if (!k[0] && !k[1] && !k[2]) return;
  c.shade(0, floorY, len * 3, c.h - floorY, (x, y, p) => {
    const u = x - x0 - (y - floorY) * 1.6;
    return u > 0 && u < len ? add(p, k) : p;
  });
}
const hex = (s: string): RGB => [
  parseInt(s.slice(1, 3), 16),
  parseInt(s.slice(3, 5), 16),
  parseInt(s.slice(5, 7), 16),
];

// ---------------------------------------------------------------- çizim
/**
 * Bir kare (saf): `back` opak, `front` turnike katmanı. Aynı (kind, state) → bayt bayt aynı kare.
 * Sahne: `menuLoops(t)` + `skyAt` değiştiğinde çağırır (en çok ~10–16 kare/sn).
 */
export function menuArt(kind: MenuKind, st: MenuArtState): MenuArtFrame {
  const L = MENU_LAYOUT[kind],
    lo = menuLoops(st.t, kind),
    c = new Buf(L.w, L.h),
    f = new Buf(L.w, L.h),
    selI = Math.max(0, LANE_MODES.indexOf(st.sel)),
    selCol = hex(MODE_COL[LANE_MODES[selI]]),
    beamK = SKY[st.sky.mix >= 0.5 ? st.sky.to : st.sky.from].beam,
    reader = GREEN[lo.reader];
  const pc = kind === 'pc';
  c.d.set(staticBase(kind));
  const cabX = pc ? [153, 205, 257, 309] : [0, 41, 82, 123],
    cabTop = pc ? 104 : 178,
    flapY = pc ? 116 : 186,
    lanes = pc ? PC_LANES : PH_LANES,
    half = pc ? 21 : 15;
  if (pc) {
    city(c, 6, 12, 30, 116, st.sky, lo.cloud, 4, [14]);
    beam(c, 6, L.floor, 40, beamK);
    city(c, 168, 10, 146, 44, st.sky, lo.cloud, 9, [48, 97]);
    tubes(c, 0, [10, 74, 138, 202, 266], 2, lo.fluoOff);
  } else {
    city(c, 3, 26, 12, 132, st.sky, lo.cloud, 4, []);
    city(c, 115, 26, 12, 132, st.sky, lo.cloud, 6, []);
    beam(c, 3, L.floor, 26, beamK);
    tubes(c, PH_TOP, [22, 76], 1, lo.fluoOff);
  }
  // kat göstergesi (pencerenin üstüne biner)
  c.box(L.logo.x, L.logo.y, L.logo.w, L.logo.h, R.dark);
  c.rect(L.logo.x + 2, L.logo.y + 2, L.logo.w - 4, L.logo.h - 4, [16, 12, 14]);
  const arrowC: RGB = lo.arrow ? [90, 220, 140] : [30, 70, 50],
    floorC: RGB = [255, 184, 60];
  if (pc) {
    ledLogo(c, 35, 14, 3, lo.bang);
    digits(c, 145, 17, '^', arrowC, 2);
    digits(c, 141, 29, lo.floor, floorC, 2);
  } else {
    ledLogo(c, 23, 29, 2, lo.bang);
    digits(c, 92, 54, '^', arrowC, 1);
    digits(c, 97, 54, lo.floor, floorC, 1);
  }
  LANE_MODES.forEach((m, i) => laneSign(c, L.signs[i], hex(MODE_COL[m]), i === selI));
  // turnikeler: arka katmana da (yansıma için), ön katmana asıl
  for (const b of [c, f]) {
    cabX.forEach((x, i) => cabinet(b, x, cabTop, L.floor + 2, i === selI ? reader : null));
    lanes.forEach((x, i) => flap(b, x - half, x + half - 1, flapY, i === selI));
  }
  reflect(c, 0, L.w, L.floor, pc ? 14 : 12);
  laneFloor(c, cabX, L.floor, pc ? L.h : L.panel.y, selI, selCol);
  // spot + gölgeler
  const fx = L.feet[selI];
  spot(c, fx.x, fx.y - 1, pc ? 24 : 18, pc ? 9 : 7);
  for (const p of L.feet) shadow(c, p.x, p.y, 18);
  return { w: L.w, h: L.h, back: c.d, front: f.d };
}

/** telefon tuvalinin üst şerit yüksekliği (sanat pikseli; son satır dış çizgi). `menu-place` küme bandı için okur. */
export const PH_TOP = 22;
/** değişmeyen zemin (duvar, zemin, asansör, saksı, plaka): tuval başına bir kez */
const BASES = new Map<MenuKind, Uint8ClampedArray>();
function staticBase(kind: MenuKind): Uint8ClampedArray {
  const hit = BASES.get(kind);
  if (hit) return hit;
  const L = MENU_LAYOUT[kind],
    c = new Buf(L.w, L.h);
  if (kind === 'pc') {
    lobbyBg(c, L.floor, 0);
    c.rect(160, 4, 160, L.floor - 4, R.stone[0]);
    elevator(c, 62, 72, 64, L.floor - 72);
    plant(c, 140, L.floor - 8);
  } else {
    // telefon: çentik altı üst şerit (rozet + ayarlar buraya)
    c.rect(0, 0, L.w, PH_TOP - 1, [18, 18, 26]);
    c.hline(0, L.w - 1, PH_TOP - 1, OUT);
    lobbyBg(c, L.floor, PH_TOP);
    elevator(c, 37, 92, 52, 54);
  }
  c.box(L.plaque.x, L.plaque.y, L.plaque.w, L.plaque.h, R.brass);
  BASES.set(kind, c.d);
  return c.d;
}
