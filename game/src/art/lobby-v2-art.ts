/**
 * Plaza lobisi v2 (T15a, Cenk yönü onayladı; UX taslağı `docs/generated/lobby-v2/README.md`). Kodla pixel art, saf:
 * Phaser ve DOM yok. Çıktı RGBA tamponu (sanat pikseli); sahne tuvale `putImageData` ile koyar, `menuFit` ile tam
 * sayı ölçekte büyütür (tuval boyları değişmez: PC 320×180, telefon 130×282).
 *
 * Bakış 3/4 oblik (üstten RPG kuralı): duvarlar cepheden, zemin yukarıdan; derinlik = ekranda yukarı, sprite boyu
 * derinlikle değişmez. Arka duvarda asansör + LED tabela + pirinç slogan + kat listesi; üç yatay sıra = üç mod
 * (yukarıdan aşağı Hikâye, Survivor, Fazla Mesai). Her sırada yandan görünen turnike: arka ve ön pedestal (uzun
 * paslanmaz kutu, üst yüz + ön yüz), arada cam kanat; geçiş SOLA (okuyucu sağ uçta, sarı zemin okları sola,
 * seçili sırada kesik sarı yol asansöre). Sağ duvar tam boy cam cephe: zemin kat sokağı (karşı bina, ağaç,
 * kaldırım), gökyüzü moda göre (`MODE_SKY`), zeminde cam kayıtlarının gölgeli güneş lekesi. Sol kenarda ekran
 * dışına açılan koridor, sol altta danışma bankosu + danışman (yeni NPC, 40×34, adı yok) + mor "?" balonu.
 *
 * Katmanlar: `back` (opak; personalardan önce), sahne personaları `layout.lanes[i].feet` noktalarına koyar (ayak
 * çizgisi = sprite'ın 31. satırı, sağa bakan atlas karesi yatay çevrilir: kuyruk sola bakar), `front` (şeffaf
 * zemin: ön pedestaller + okuyucu; turnikeden geçen persona bunun arkasında kalır). Renkler yalnız bu dosyanın
 * paletinden (`LOBBY_V2_PALETTE`), karakter ve figüran dış çizgisi `#15171c`. Aynı (kind, state) → aynı kare.
 * Bağlama (ModeScene, menu-place) Engineer'ın işi; bu modül yalnız çizer ve yerleşimi verir. Test: lobby-v2-art.test.ts.
 */
import { Pix, OUTLINE, type Ramp } from '../ui/pixelkit';
import {
  LANE_MODES,
  MODE_COL,
  MODE_SKY,
  logoCells,
  menuLoops,
  type SkyMode,
  type SkyState,
} from '../ui/menu-art';
import type { MenuMode } from '../systems/mode-menu';

export type LobbyKind = 'pc' | 'phone';
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Pt {
  x: number;
  y: number;
}

// ---------------------------------------------------------------- palet (tek kaynak; test her pikseli buna bakar)
const PAL = new Set<string>();
const c = (h: string) => {
  const k = h.toLowerCase();
  PAL.add(k);
  return k;
};
const cs = <T extends string[]>(...a: T) => a.map(c) as T;

const OUT = c(OUTLINE),
  NAVY = c('#1c2040');
const WALL = cs('#5a5e6a', '#727684', '#8a8e9c', '#a6aab6');
const FLOOR = cs('#30344a', '#3e4358', '#4e546a');
const MAT_DIM = cs('#282a3a', '#323548');
const MAT_SEL = cs('#4a4e64', '#5a5f78');
const STEEL = cs('#4a4e58', '#7c828e', '#aab0bc', '#dde2ea');
const METAL = cs('#3e4652', '#5c6676', '#7c8898');
const DARK = cs('#0e0f16', '#181a24', '#282a38');
const BRASS = cs('#78541e', '#b08434', '#e8c46e');
const GLASS = cs('#3c6078', '#6c9cb8', '#b4e0f0', '#e8f8ff');
const YEL = cs('#8a6c14', '#e0bc2a', '#ffe26e');
const YEL_DIM = cs('#4a4630', '#5c5838');
const GREEN = cs('#286850', '#46be78', '#78ffaa');
const READER_OFF = c('#464c60');
const PURPLE = cs('#3c2468', '#7a4ad0', '#b48cff', '#f0e8ff');
const WOOD = cs('#3e2a20', '#5e3e2a', '#82583a', '#a8784e');
const STONE_TOP = cs('#8c8a88', '#b8b4ac', '#dcd8d0');
const POT = cs('#6e2a22', '#a84434', '#d06a50');
const LEAF = cs('#1e462a', '#326e3a', '#5a9a50');
const TUBE = cs('#fffae6', '#dce2ec', '#7a7e8c');
const LED = {
  grid: c('#2c1e16'),
  on: c('#ffb83c'),
  hi: c('#ffeca0'),
  mid: c('#bf8a2d'),
  halo: c('#5a321a'),
  bang: c('#ff4848'),
  bangHi: c('#ffbeb4'),
  bangMid: c('#bf3636'),
  bangOff: c('#461a1a'),
  bangHalo: c('#60201e'),
  floor: c('#ffb83c'),
  arrowOn: c('#5adc8c'),
  arrowOff: c('#1e4632'),
  screen: c('#100c0e'),
};
const LANE_COL = Object.fromEntries(LANE_MODES.map((m) => [m, c(MODE_COL[m])])) as Record<MenuMode, string>;
const PLATE_OFF = c('#3c3846');

interface StreetPal {
  sky: string[];
  sun: [string, string] | null;
  stars: string | null;
  cloud: [string, string];
  fac: string[];
  win: [string, string];
  /** gece yanan pencere oranı */
  lit: number;
  road: [string, string];
  mark: string;
  walk: [string, string];
  leaf: string[];
  trunk: [string, string];
  lamp: string;
  awn: [string, string];
  /** zemindeki ışık (güneş/sokak lambası) */
  sunCol: string;
  sunK: number;
  /** ışık lekesinin camdan uzunluğu (sanat px, PC) */
  sunLen: number;
}
const STREET: Record<SkyMode, StreetPal> = {
  dawn: {
    sky: cs('#463c78', '#8c547c', '#d6786c', '#f8a868', '#ffd68c'),
    sun: cs('#ffecaa', '#ffd696'),
    stars: null,
    cloud: cs('#ffc4aa', '#e29696'),
    fac: cs('#4a3450', '#664866', '#86607a', '#a87e8c'),
    win: cs('#c4808c', '#f0b4a4'),
    lit: 0.12,
    road: cs('#3a3244', '#463e52'),
    mark: c('#c8b4a8'),
    walk: cs('#7e6876', '#9a8290'),
    leaf: cs('#2a3a3a', '#3e5246', '#5a6e54'),
    trunk: cs('#3e2c26', '#5c4232'),
    lamp: c('#9aa4b4'),
    awn: cs('#a8505a', '#e8d6c8'),
    sunCol: c('#ffb070'),
    sunK: 0.3,
    sunLen: 120,
  },
  noon: {
    sky: cs('#548cd2', '#6ea4e0', '#92c0ec', '#b4d6f2', '#cee4f6'),
    sun: null,
    stars: null,
    cloud: cs('#fafcff', '#ccdcee'),
    fac: cs('#6e6a64', '#8a8478', '#aaa494', '#c8c2b0'),
    win: cs('#5a7ea8', '#a4cae8'),
    lit: 0,
    road: cs('#4a4e58', '#5c606a'),
    mark: c('#e8e4d0'),
    walk: cs('#a2a4aa', '#bec0c6'),
    leaf: cs('#2a5e34', '#408848', '#6cae5a'),
    trunk: cs('#4a3426', '#6a4a32'),
    lamp: c('#9aa4b4'),
    awn: cs('#c0444c', '#f2eadc'),
    sunCol: c('#fff4d8'),
    sunK: 0.22,
    sunLen: 56,
  },
  night: {
    sky: cs('#0e1028', '#161638', '#241e48', '#382858', '#563460'),
    sun: null,
    stars: c('#c8d2ff'),
    cloud: cs('#3a345e', '#2c284e'),
    fac: cs('#16182c', '#1e2036', '#282a46', '#363858'),
    win: cs('#141628', '#22243a'),
    lit: 0.42,
    road: cs('#16182a', '#20223a'),
    mark: c('#5a5a6a'),
    walk: cs('#2c2e46', '#3a3c56'),
    leaf: cs('#12221c', '#1c3428', '#284632'),
    trunk: cs('#221a16', '#2e241c'),
    lamp: c('#fff0b4'),
    awn: cs('#5a2a36', '#8a8090'),
    sunCol: c('#8aa8e0'),
    sunK: 0.14,
    sunLen: 34,
  },
};
const WIN_LIT = cs('#f6d27a', '#c89a48');
const REFL = cs('#eef4fa', '#b4c4dc');
const LAMP_HALO = c('#c8b478');

// ---------------------------------------------------------------- renk yardımcıları
type RGB = readonly [number, number, number];
const RGBS = new Map<string, RGB>();
const rgb = (h: string): RGB => {
  let v = RGBS.get(h);
  if (!v) {
    v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    RGBS.set(h, v);
  }
  return v;
};
const toHex = (r: number, g: number, b: number) =>
  '#' +
  [r, g, b]
    .map((v) =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const blend = (a: string, b: string, k: number) => {
  const A = rgb(a),
    B = rgb(b);
  return c(toHex(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k));
};
/** zemin tonu → ışıklı tonu (mod başına; palete kayıtlı) */
const LIGHTABLE = [...FLOOR, ...MAT_DIM, ...MAT_SEL];
const SUNMAP: Record<SkyMode, Map<string, string>> = {
  dawn: new Map(),
  noon: new Map(),
  night: new Map(),
};
for (const m of ['dawn', 'noon', 'night'] as SkyMode[])
  for (const f of LIGHTABLE) SUNMAP[m].set(f, blend(f, STREET[m].sunCol, STREET[m].sunK));

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
function h01(a: number, b = 0, cc = 0): number {
  let t =
    Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 0x7f4a7c15, 1597334677) ^ Math.imul(cc, 374761393);
  t ^= t >>> 15;
  t = Math.imul(t, 2246822519);
  t ^= t >>> 13;
  return (t >>> 0) / 4294967296;
}

class Buf {
  readonly d: Uint8ClampedArray;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.d = new Uint8ClampedArray(w * h * 4);
  }
  dot(x: number, y: number, col: string) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4,
      v = rgb(col);
    this.d[i] = v[0];
    this.d[i + 1] = v[1];
    this.d[i + 2] = v[2];
    this.d[i + 3] = 255;
  }
  get(x: number, y: number): string | null {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    const i = (y * this.w + x) * 4;
    return this.d[i + 3] ? toHex(this.d[i], this.d[i + 1], this.d[i + 2]) : null;
  }
  rect(x: number, y: number, w: number, h: number, col: string) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.dot(i, j, col);
  }
  hline(x0: number, x1: number, y: number, col: string) {
    for (let i = x0; i <= x1; i++) this.dot(i, y, col);
  }
  vline(x: number, y0: number, y1: number, col: string) {
    for (let j = y0; j <= y1; j++) this.dot(x, j, col);
  }
  /** pah kenarlı kutu: ışık sol üst, alt/sağ koyu, dış çizgi */
  box(x: number, y: number, w: number, h: number, r: readonly string[], out = NAVY) {
    this.rect(x, y, w, h, r[1]);
    this.hline(x + 1, x + w - 2, y + 1, r[2]);
    this.vline(x + 1, y + 1, y + h - 2, r[2]);
    this.hline(x + 1, x + w - 2, y + h - 2, r[0]);
    this.vline(x + w - 2, y + 2, y + h - 2, r[0]);
    this.hline(x, x + w - 1, y, out);
    this.hline(x, x + w - 1, y + h - 1, out);
    this.vline(x, y, y + h - 1, out);
    this.vline(x + w - 1, y, y + h - 1, out);
  }
  /** RGBA sprite'ı (saydam pikseller atlanır) koy; flip = yatay çevir */
  blit(src: Uint8ClampedArray, sw: number, sh: number, dx: number, dy: number, flip = false) {
    for (let y = 0; y < sh; y++)
      for (let x = 0; x < sw; x++) {
        const si = (y * sw + (flip ? sw - 1 - x : x)) * 4;
        if (!src[si + 3]) continue;
        const X = dx + x,
          Y = dy + y;
        if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
        const di = (Y * this.w + X) * 4;
        this.d[di] = src[si];
        this.d[di + 1] = src[si + 1];
        this.d[di + 2] = src[si + 2];
        this.d[di + 3] = 255;
      }
  }
}

// ---------------------------------------------------------------- yerleşim
export interface LaneLayout {
  mode: MenuMode;
  /** sıranın üst çizgisi (arka pedestalın üst yüzü bunun hemen altında) */
  y: number;
  /** dokunma alanı (plaka + turnike + kuyruk) */
  tap: Box;
  /** mod adı plakası: ad buraya ortalanır */
  plate: Box;
  /** turnike pedestallerinin yatay aralığı (x, w) */
  turn: { x: number; w: number };
  /** kuyruk paspası (seçili sırada sarı çerçeve) */
  mat: Box;
  /** kuyruk ayak noktaları: [0] baştaki (turnikenin hemen sağı), sonra arkası */
  feet: Pt[];
}
export interface LobbyV2Layout {
  kind: LobbyKind;
  w: number;
  h: number;
  /** arka duvarın bittiği çizgi (zemin başlangıcı) */
  wallY: number;
  /** tam boy cam cephe (sağ duvar) */
  glass: Box;
  /** sol kenar koridor ağzı (ekran dışına açılır; Murat Bey buradan girer) */
  corridor: Box;
  elevator: Box;
  logo: Box;
  plaque: Box;
  directory: Box;
  lanes: LaneLayout[];
  /** danışma bankosu, danışman ayak noktası, "?" balonu, dokunma kutusu */
  desk: Box;
  clerk: Pt;
  bubble: Box;
  deskTap: Box;
  /** telefon: kuyruk "+N" rozetinin merkezi (sıra başına; PC'de boş) */
  more: Pt[];
  /** HUD ve alt şerit yerleri (sahne çizer; sanatta yalnız zemin) */
  hud: { badge: Box; quit: Box; gear: Box; card: Box; cta: Box };
}

interface Cfg {
  w: number;
  h: number;
  top: number;
  wallY: number;
  lanesY: number[];
  laneH: number;
  plate: (y: number) => Box;
  turnX: number;
  turnW: number;
  /** pedestal yüksekliği (üst yüz + ön yüz) ve üst yüz */
  pedH: number;
  pedTop: number;
  /** arka / ön pedestal tabanı ve ayak çizgisi (sıra üstüne göre) */
  backBase: number;
  frontBase: number;
  foot: number;
  slot0: number;
  slotStep: number;
  slots: number;
  laneOff: number[];
  matX: number;
}
const CFG: Record<LobbyKind, Cfg> = {
  pc: {
    w: 320,
    h: 180,
    top: 0,
    wallY: 60,
    lanesY: [70, 100, 130],
    laneH: 30,
    plate: (y) => ({ x: 82, y: y - 6, w: 36, h: 8 }),
    turnX: 88,
    turnW: 24,
    pedH: 8,
    pedTop: 3,
    backBase: 10,
    frontBase: 23,
    foot: 17,
    slot0: 132,
    slotStep: 18,
    slots: 6,
    laneOff: [0, 8, 0],
    matX: 120,
  },
  phone: {
    w: 130,
    h: 282,
    top: 16,
    wallY: 128,
    lanesY: [138, 164, 190],
    laneH: 26,
    plate: (y) => ({ x: 33, y: y - 6, w: 34, h: 7 }),
    turnX: 38,
    turnW: 24,
    pedH: 7,
    pedTop: 2,
    backBase: 8,
    frontBase: 19,
    foot: 15,
    slot0: 79,
    slotStep: 18,
    slots: 2,
    laneOff: [0, 0, 0],
    matX: 66,
  },
};

function layoutOf(kind: LobbyKind, H?: number): LobbyV2Layout {
  const K = CFG[kind],
    pc = kind === 'pc',
    h = H ?? K.h,
    gx = pc ? 252 : 106;
  const lanes: LaneLayout[] = K.lanesY.map((y, i) => ({
    mode: LANE_MODES[i],
    y,
    tap: { x: K.plate(y).x - 2, y: y - 3, w: gx - 2 - (K.plate(y).x - 2), h: K.laneH },
    plate: K.plate(y),
    turn: { x: K.turnX, w: K.turnW },
    mat: { x: K.matX, y: y + K.backBase + 1, w: gx - 2 - K.matX, h: K.frontBase - K.backBase - 1 },
    feet: Array.from({ length: K.slots }, (_, k) => ({
      x: K.slot0 + K.laneOff[i] + k * K.slotStep,
      y: y + K.foot,
    })),
  }));
  return {
    kind,
    w: K.w,
    h,
    wallY: K.wallY,
    glass: { x: gx, y: K.top, w: K.w - gx, h: h - K.top },
    corridor: pc ? { x: 0, y: 92, w: 7, h: 44 } : { x: 0, y: 194, w: 4, h: 34 },
    elevator: pc ? { x: 12, y: 20, w: 42, h: 40 } : { x: 10, y: 88, w: 38, h: 40 },
    logo: pc ? { x: 68, y: 4, w: 134, h: 42 } : { x: 10, y: 35, w: 92, h: 36 },
    plaque: pc ? { x: 84, y: 49, w: 104, h: 10 } : { x: 14, y: 73, w: 84, h: 9 },
    directory: pc ? { x: 210, y: 18, w: 34, h: 34 } : { x: 66, y: 92, w: 34, h: 26 },
    lanes,
    desk: pc ? { x: 4, y: 150, w: 50, h: 24 } : { x: 6, y: 214, w: 34, h: 15 },
    clerk: pc ? { x: 29, y: 160 } : { x: 23, y: 217 },
    bubble: pc ? { x: 38, y: 118, w: 12, h: 11 } : { x: 21, y: 178, w: 11, h: 10 },
    deskTap: pc ? { x: 0, y: 114, w: 60, h: 62 } : { x: 0, y: 176, w: 44, h: 54 },
    more: pc ? [] : lanes.map((l) => ({ x: 118, y: l.y + 8 })),
    hud: pc
      ? {
          badge: { x: 220, y: 3, w: 23, h: 11 },
          quit: { x: 246, y: 3, w: 34, h: 11 },
          gear: { x: 282, y: 3, w: 34, h: 11 },
          card: { x: 96, y: 160, w: 118, h: 18 },
          cta: { x: 218, y: 160, w: 98, h: 18 },
        }
      : {
          badge: { x: 4, y: 17, w: 24, h: 15 },
          quit: { x: 62, y: 17, w: 32, h: 15 },
          gear: { x: 96, y: 17, w: 30, h: 15 },
          // SE (×2) alt uzatması: kart ve CTA aşağı iner, büyür (wireframe-se)
          card: { x: 4, y: 232 + Math.round((h - K.h) * 0.55), w: 122, h: 22 + Math.round((h - K.h) * 0.4) },
          cta: { x: 4, y: 257 + Math.round((h - K.h) * 0.94), w: 122, h: 15 + Math.round((h - K.h) * 0.18) },
        },
  };
}
/** İki tuval (boylar değişmez): PC 320×180 (×4), telefon 130×282 (×3; SE ×2'de `lobbyV2Art(.., h)` ile alt uzatma). */
export const LOBBY_V2_LAYOUT: Readonly<Record<LobbyKind, LobbyV2Layout>> = {
  pc: layoutOf('pc'),
  phone: layoutOf('phone'),
};

// ---------------------------------------------------------------- sprite'lar (pixelkit; 40×34, ayak (20,31))
export const SPRITE_W = 40,
  SPRITE_H = 34,
  SPRITE_FOOT: Pt = { x: 20, y: 31 };
const SKIN: Ramp = cs('#8a5a44', '#c08a68', '#e0b088', '#f4d0a8') as Ramp;
const HAIR: Ramp = cs('#1e1614', '#33241e', '#4a3428', '#634636') as Ramp;
const BLAZER: Ramp = cs('#3e1624', '#5e2234', '#82334a', '#a24a60') as Ramp;
const SHIRT: Ramp = cs('#9ca0ac', '#d0d4dc', '#eef0f4', '#ffffff') as Ramp;
const PANTS: Ramp = cs('#1a1c26', '#262a38', '#363a4c', '#484e62') as Ramp;
const SHOE: Ramp = cs('#0e0f14', '#1b1d26', '#2b2e3b', '#3d4152') as Ramp;
const CROWD: Ramp = cs('#161a2a', '#1e2236', '#2a3048', '#363e5a') as Ramp;
const CROWD_HAIR: Ramp = cs('#12141f', '#181b2a', '#20243a', '#2c3250') as Ramp;
const CROWD_RIM = c('#4a5678');
const LANYARD = c('#3a5a9a');
const HEADSET = cs('#2e323e', '#5a6070', '#8a92a4');

/** Danışman: cepheden, kısa koyu kumral saç (yan ayrık), bordo blazer + beyaz yaka, kulaklıklı mikrofon (resepsiyon),
 * yaka kartı ipi; nötr, gerçek kişiye ya da personalara benzemez (Narrative adını verecek). */
function clerk(): Pix {
  const p = new Pix(SPRITE_W, SPRITE_H);
  const shoe = p.region(SHOE),
    pants = p.region(PANTS),
    jacket = p.region(BLAZER),
    shirt = p.region(SHIRT, { soft: true }),
    skin = p.region(SKIN, { soft: true }),
    hand = p.region(SKIN),
    hair = p.region(HAIR);
  p.rect(shoe, 15, 29, 4, 3).rect(shoe, 21, 29, 4, 3);
  p.rect(pants, 16, 23, 8, 7);
  p.rect(pants, 16, 23, 3, 7).rect(pants, 21, 23, 3, 7);
  p.poly(jacket, [
    [14, 15],
    [26, 15],
    [27, 24],
    [13, 24],
  ]);
  p.rect(jacket, 12, 16, 3, 7).rect(jacket, 25, 16, 3, 7);
  p.poly(shirt, [
    [18, 14],
    [22, 14],
    [20.5, 19],
    [19.5, 19],
  ]);
  p.rect(hand, 12, 23, 3, 2).rect(hand, 25, 23, 3, 2);
  p.rect(skin, 18, 12, 4, 3);
  p.ellipse(skin, 20, 7.5, 5.6, 5.4);
  // saç: tepe + yan ayrık (ışık sol üst), kulak hizasına kadar
  p.shape(
    hair,
    (x, y) => ((x - 20) / 6.2) ** 2 + ((y - 6.4) / 5.6) ** 2 <= 1 && (y < 4.6 || x < 15.2 || x > 25),
    0,
    0,
    40,
    10,
  );
  p.rect(hair, 15, 3, 4, 2);
  p.dots(HAIR[3], [
    [17, 2],
    [18, 2],
    [16, 3],
  ]);
  // yüz: göz, kaş, ağız
  p.dots(OUT, [
    [17, 8],
    [17, 9],
    [22, 8],
    [22, 9],
  ]);
  p.dots(HAIR[1], [
    [16, 6],
    [17, 6],
    [22, 6],
    [23, 6],
  ]);
  p.dots(SKIN[0], [
    [19, 11],
    [20, 11],
  ]);
  p.dots(SKIN[1], [[20, 10]]);
  // kulaklık: bant + kulaklık + mikrofon kolu (sol)
  p.dots(HEADSET[1], [
    [14, 5],
    [14, 6],
    [26, 5],
    [26, 6],
  ]);
  p.dots(HEADSET[0], [
    [14, 7],
    [14, 8],
    [15, 7],
    [15, 8],
  ]);
  p.dots(HEADSET[2], [
    [15, 9],
    [16, 10],
    [17, 11],
  ]);
  p.dots(HEADSET[0], [[18, 11]]);
  // yaka kartı ipi + kart
  p.dots(LANYARD, [
    [18, 15],
    [18, 16],
    [22, 15],
    [22, 16],
    [21, 17],
  ]);
  p.dots(SHIRT[2], [
    [21, 18],
    [22, 18],
    [21, 19],
    [22, 19],
  ]);
  p.dots(LANYARD, [[22, 18]]);
  // blazer düğmesi ve cep
  p.dots(BLAZER[0], [
    [20, 21],
    [15, 20],
    [16, 20],
  ]);
  return p;
}

/** Kuyruk figüranı (kilitli/arka sıra): cepheden, koyu tek ton + sol üstten soğuk kenar ışığı, yüz yok. */
function crowd(v: 'a' | 'b'): Pix {
  const p = new Pix(SPRITE_W, SPRITE_H);
  const body = p.region(CROWD),
    head = p.region(CROWD, { soft: true }),
    hair = p.region(CROWD_HAIR),
    prop = p.region(CROWD_HAIR);
  p.rect(body, 16, 23, 3, 9).rect(body, 21, 23, 3, 9);
  p.poly(body, [
    [15, 15],
    [25, 15],
    [25.5, 24],
    [14.5, 24],
  ]);
  p.rect(body, 13, 16, 2, 8).rect(body, 25, 16, 2, 8);
  p.rect(head, 18, 13, 4, 3);
  p.ellipse(head, 20, 9, 4.6, 4.6);
  if (v === 'a') {
    // kısa saç, çanta (sağ elde)
    p.shape(hair, (x, y) => ((x - 20) / 5.2) ** 2 + ((y - 8.2) / 4.8) ** 2 <= 1 && y < 7, 0, 0, 40, 12);
    p.rect(prop, 26, 22, 6, 5);
    p.dots(CROWD[3], [
      [28, 21],
      [29, 21],
    ]);
  } else {
    // omuz boyu saç, omuz çantası (sol)
    p.shape(
      hair,
      (x, y) => ((x - 20) / 5.6) ** 2 + ((y - 9) / 5.8) ** 2 <= 1 && (y < 6.6 || x < 16 || x > 24),
      0,
      0,
      40,
      16,
    );
    p.rect(prop, 10, 20, 4, 6);
    p.line(CROWD[3], 15, 14, 12, 19);
  }
  // kenar ışığı: sol ve üst kenar (ışık sol üstten)
  for (let y = 0; y < SPRITE_H; y++)
    for (let x = 0; x < SPRITE_W; x++) {
      const i = y * SPRITE_W + x;
      if (p.reg[i] < 0) continue;
      const left = x > 0 ? p.reg[i - 1] : -1,
        up = y > 0 ? p.reg[i - SPRITE_W] : -1;
      if ((left === -1 && y < 24) || (up === -1 && y < 11)) p.dot(x, y, CROWD_RIM);
    }
  return p;
}

const SPRITES: Record<string, () => Pix> = {
  lobby_clerk_0: clerk,
  lobby_crowd_a_0: () => crowd('a'),
  lobby_crowd_b_0: () => crowd('b'),
};
/** Yeni kareler (atlas adı kuralı `<sprite>_<i>`): danışman + iki kuyruk figüranı. */
export const LOBBY_V2_SPRITES = Object.keys(SPRITES);
const SPR_CACHE = new Map<string, Uint8ClampedArray>();
export function lobbyV2Sprite(name: string): { w: number; h: number; px: Uint8ClampedArray } | null {
  const f = SPRITES[name];
  if (!f) return null;
  let px = SPR_CACHE.get(name);
  if (!px) {
    px = f().pixels();
    SPR_CACHE.set(name, px);
  }
  return { w: SPRITE_W, h: SPRITE_H, px };
}

// ---------------------------------------------------------------- sokak (cam arkası, mod başına bir kez)
const STREETS = new Map<string, Buf>();
function street(mode: SkyMode, w: number, h: number, pc: boolean): Buf {
  const key = `${mode}:${w}x${h}`,
    hit = STREETS.get(key);
  if (hit) return hit;
  const P = STREET[mode],
    b = new Buf(w, h),
    G = Math.round(h * (pc ? 0.66 : 0.64)),
    rH = pc ? 13 : 9,
    seed = pc ? 3 : 7;
  // gökyüzü
  for (let y = 0; y < G; y++)
    for (let x = 0; x < w; x++) {
      const t = (y / (h * 0.6)) * P.sky.length,
        bi = Math.min(P.sky.length - 1, Math.floor(t));
      const col = bi < P.sky.length - 1 && (x + y) % 2 === 0 && t - bi > 0.6 ? P.sky[bi + 1] : P.sky[bi];
      b.dot(x, y, col);
      if (P.stars && y < h * 0.3 && h01(seed, x, y + 500) < 0.03) b.dot(x, y, P.stars);
    }
  if (P.sun) {
    const sx = pc ? 26 : 12,
      sy = Math.round(h * (pc ? 0.11 : 0.15));
    for (let y = sy - 6; y <= sy + 6; y++)
      for (let x = sx - 6; x <= sx + 6; x++) {
        const d = (x - sx) ** 2 + (y - sy) ** 2;
        if (d <= 10) b.dot(x, y, P.sun[0]);
        else if (d <= 22) b.dot(x, y, P.sun[1]);
      }
  }
  const cloud = (cx: number, cy: number, rx: number) => {
    for (let y = cy - 2; y <= cy + 2; y++)
      for (let x = cx - rx; x <= cx + rx; x++) {
        const dx = (x - cx) / rx,
          dy = (y - cy) / 2;
        if (dx * dx + dy * dy <= 1) b.dot(x, y, dy > 0.2 ? P.cloud[1] : P.cloud[0]);
      }
  };
  if (pc) {
    cloud(12, 10, 8);
    cloud(50, 6, 7);
  } else cloud(14, Math.round(h * 0.08), 7);
  // karşı binalar
  const bld = (x0: number, x1: number, top: number, tone: 0 | 1) => {
    const f = P.fac,
      base = f[2 - tone],
      shade = f[1 - tone],
      edge = f[3 - tone];
    const shopTop = G - 18;
    for (let y = top; y < G - 3; y++)
      for (let x = x0; x <= x1; x++) b.dot(x, y, x === x0 ? edge : x >= x1 - 1 ? shade : base);
    b.hline(x0, x1, top, f[3]);
    b.hline(x0, x1, top + 1, shade);
    // pencere ızgarası (yansıma / gece ışığı)
    for (let y = top + 4; y + 4 < shopTop - 2; y += 8)
      for (let x = x0 + 2; x + 3 <= x1 - 1; x += 6) {
        const lit = P.lit > 0 && h01(seed + x0, x, y) < P.lit;
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 3; i++)
            b.dot(x + i, y + j, lit ? WIN_LIT[j > 2 ? 1 : 0] : j === 0 || i === 0 ? P.win[1] : P.win[0]);
        b.hline(x - 1, x + 3, y + 4, f[3 - tone]);
      }
    // zemin kat dükkânı: tente + vitrin (yazı yok)
    for (let x = x0; x <= x1; x++) {
      b.dot(x, shopTop, P.awn[(x >> 1) % 2]);
      b.dot(x, shopTop + 1, P.awn[(x >> 1) % 2]);
      b.dot(x, shopTop + 2, f[0]);
    }
    for (let y = shopTop + 3; y < G - 3; y++)
      for (let x = x0 + 1; x < x1; x++) {
        const door = x - x0 > 3 && x - x0 < 8;
        b.dot(
          x,
          y,
          door
            ? f[0]
            : mode === 'night'
              ? WIN_LIT[(y - shopTop) % 5 === 0 ? 1 : 0]
              : P.win[(x + y) % 7 === 0 ? 1 : 0],
        );
      }
  };
  if (pc) {
    bld(-1, 34, Math.round(h * 0.2), 0);
    bld(37, w, Math.round(h * 0.05), 1);
  } else bld(-1, w, Math.round(h * 0.26), 0);
  // karşı kaldırım + yol + bu taraf kaldırım
  for (let x = 0; x < w; x++) {
    for (let y = G - 3; y < G; y++) b.dot(x, y, y === G - 3 ? P.walk[1] : P.walk[0]);
    for (let y = G; y < G + rH; y++) b.dot(x, y, y === G ? P.road[0] : P.road[1]);
    if (x % 8 < 4) b.dot(x, G + (rH >> 1), P.mark);
    b.dot(x, G + rH, STEEL[2]);
    b.dot(x, G + rH + 1, STEEL[0]);
    for (let y = G + rH + 2; y < h; y++)
      b.dot(
        x,
        y,
        (y - G - rH) % 7 === 0 || (x + (((y - G - rH) / 7) | 0) * 4) % 9 === 0 ? P.walk[0] : P.walk[1],
      );
  }
  // sokak lambası (PC)
  if (pc) {
    const lx = 56,
      top = G - 36;
    b.vline(lx, top, G + rH + 9, METAL[1]);
    b.vline(lx + 1, top, G + rH + 9, METAL[0]);
    b.hline(lx - 4, lx, top, METAL[1]);
    b.rect(lx - 6, top, 4, 2, P.lamp);
    if (mode === 'night')
      for (const [dx, dy] of [
        [-7, 2],
        [-5, 3],
        [-3, 2],
        [-6, 4],
        [-4, 5],
      ])
        b.dot(lx + dx, top + dy, LAMP_HALO);
  }
  // ağaç (bu tarafta, en önde)
  const tx = pc ? 18 : 7,
    rx = pc ? 11 : 6,
    ry = pc ? 10 : 7,
    cy = G - (pc ? 12 : 8);
  for (let y = cy; y <= G + rH + 8; y++) {
    b.dot(tx, y, P.trunk[0]);
    b.dot(tx - 1, y, P.trunk[1]);
  }
  for (let y = cy - ry; y <= cy + ry; y++)
    for (let x = tx - rx; x <= tx + rx; x++) {
      const nx = (x - tx) / rx,
        ny = (y - cy) / ry,
        wob = 0.12 * Math.sin(x * 1.7 + y * 0.9);
      if (nx * nx + ny * ny > 1 + wob) continue;
      const lit = -0.6 * nx - 0.8 * ny + (h01(seed, x, y) - 0.5) * 0.5;
      b.dot(x, y, P.leaf[lit > 0.35 ? 2 : lit > -0.4 ? 1 : 0]);
    }
  STREETS.set(key, b);
  return b;
}

// ---------------------------------------------------------------- parçalar
function digits(b: Buf, x: number, y: number, s: string, col: string, pitch: number) {
  const DIG: Record<string, string[]> = {
    '2': ['###', '  #', '###', '#  ', '###'],
    '3': ['###', '  #', '###', '  #', '###'],
    '4': ['# #', '# #', '###', '  #', '  #'],
    '^': [' # ', '###', '   ', '   ', '   '],
  };
  for (const ch of s) {
    const g = DIG[ch];
    g.forEach((row, r) =>
      [...row].forEach((v, k) => v === '#' && b.rect(x + k * pitch, y + r * pitch, pitch, pitch, col)),
    );
    x += (g[0].length + 1) * pitch;
  }
}
const LOGO = logoCells();
function ledLogo(b: Buf, x0: number, y0: number, pitch: number, bang: boolean) {
  for (let r = 0; r < 11; r++)
    for (let k = 0; k < LOGO.cols; k++) b.dot(x0 + k * pitch, y0 + r * pitch, LED.grid);
  for (const { k, r, ch } of LOGO.cells) {
    const isB = ch === '!',
      x = x0 + k * pitch,
      y = y0 + r * pitch;
    if (isB && !bang) {
      b.dot(x, y, LED.bangOff);
      if (pitch > 2) b.dot(x + 1, y, LED.bangOff);
      continue;
    }
    b.dot(x, y, isB ? LED.bangHi : LED.hi);
    if (pitch >= 2) {
      b.dot(x + 1, y, isB ? LED.bang : LED.on);
      b.dot(x, y + 1, isB ? LED.bang : LED.on);
      b.dot(x + 1, y + 1, isB ? LED.bangMid : LED.mid);
    }
    if (pitch >= 3)
      for (const [dx, dy] of [
        [-1, 0],
        [2, 0],
        [0, -1],
        [0, 2],
      ])
        if (b.get(x + dx, y + dy) === LED.screen) b.dot(x + dx, y + dy, isB ? LED.bangHalo : LED.halo);
  }
}

function backWall(b: Buf, K: Cfg, L: LobbyV2Layout, fluoOff: boolean) {
  const x1 = L.glass.x - 1;
  for (let y = K.top; y < K.wallY; y++)
    for (let x = 0; x <= x1; x++) {
      const v = (x / x1) * 0.55 + ((y - K.top) / (K.wallY - K.top)) * 0.45;
      let col = v < 0.22 ? WALL[3] : v < 0.5 ? WALL[2] : v < 0.8 ? WALL[1] : WALL[0];
      if ((y - K.top) % 16 === 15 || x % 24 === 0) col = WALL[0];
      else if (col !== WALL[3] && (x * 7 + y * 3) % 29 === 0) col = WALL[3];
      b.dot(x, y, col);
    }
  // süpürgelik
  b.hline(0, x1, K.wallY - 3, METAL[2]);
  b.hline(0, x1, K.wallY - 2, METAL[0]);
  b.hline(0, x1, K.wallY - 1, NAVY);
  // tavan floresanları (duvarın üst kenarı)
  const tubes = K.w === 320 ? [14, 86, 158, 214] : [20, 64];
  tubes.forEach((tx, i) => {
    const off = fluoOff && i === 1;
    b.hline(tx, tx + 26, K.top, off ? TUBE[2] : TUBE[0]);
    b.hline(tx, tx + 26, K.top + 1, off ? NAVY : TUBE[1]);
  });
}

function floor(b: Buf, K: Cfg, L: LobbyV2Layout) {
  const x1 = L.glass.x - 1;
  for (let y = K.wallY; y < L.h; y++)
    for (let x = 0; x <= x1; x++) {
      const odd = (Math.floor(x / 16) + Math.floor((y - K.wallY) / 10)) % 2,
        v = (x / x1) * 0.5 + ((y - K.wallY) / (L.h - K.wallY)) * 0.5;
      let t = v < 0.3 ? 2 : v < 0.65 ? 1 : 0;
      if (odd) t = Math.max(0, t - 1);
      b.dot(x, y, FLOOR[t]);
    }
  // arka duvar yansıması (cilalı taş): duvarın son satırları zemine soluk
  for (let j = 0; j < 3; j++) b.hline(0, x1, K.wallY + j * 2, FLOOR[2 - Math.min(2, j)]);
}

function sideWallAndCorridor(b: Buf, L: LobbyV2Layout) {
  const C = L.corridor,
    w = C.w;
  // koridor zemini: ağızdan ekran dışına kararır
  for (let y = C.y; y < C.y + C.h; y++)
    for (let x = 0; x < w + 6; x++) {
      const k = x / (w + 6);
      b.dot(x, y, bayer(x, y) < k ? FLOOR[0] : MAT_DIM[0]);
    }
  b.hline(0, w + 4, C.y, NAVY);
  // yan duvar şeridi (üst kenar + iç yüz), koridor ağzında kesik
  for (let y = L.wallY - 2; y < L.h; y++) {
    if (y >= C.y && y < C.y + C.h) continue;
    for (let x = 0; x < w; x++) b.dot(x, y, x === w - 1 ? NAVY : x === w - 2 ? STEEL[2] : WALL[1]);
  }
  // ağız köşeleri: duvar uçları (pah)
  for (const y of [C.y - 1, C.y + C.h]) b.hline(0, w - 1, y, STEEL[3]);
  b.hline(0, w - 1, C.y + C.h + 1, WALL[0]);
}

/** cam cephe: iki gökyüzü arasında sıralı dither; kayıtlar, parıltı */
function glassWall(b: Buf, L: LobbyV2Layout, sky: SkyState, pc: boolean) {
  const G = L.glass,
    from = street(sky.from, G.w, G.h, pc),
    to = street(sky.to, G.w, G.h, pc);
  for (let y = 0; y < G.h; y++)
    for (let x = 0; x < G.w; x++) {
      const src = sky.mix >= 1 || bayer(G.x + x, G.y + y) < sky.mix ? to : from,
        i = (y * G.w + x) * 4;
      const di = ((G.y + y) * b.w + G.x + x) * 4;
      b.d[di] = src.d[i];
      b.d[di + 1] = src.d[i + 1];
      b.d[di + 2] = src.d[i + 2];
      b.d[di + 3] = 255;
    }
  // çerçeve: sol kenar profili + dikey kayıtlar + üst kayıt
  const mulls = pc ? [23, 46] : [13];
  b.vline(G.x, G.y, G.y + G.h - 1, NAVY);
  b.vline(G.x + 1, G.y, G.y + G.h - 1, STEEL[2]);
  b.vline(G.x + 2, G.y, G.y + G.h - 1, STEEL[1]);
  for (const m of mulls) {
    b.vline(G.x + m, G.y, G.y + G.h - 1, STEEL[1]);
    b.vline(G.x + m + 1, G.y, G.y + G.h - 1, STEEL[0]);
  }
  const ty = G.y + (pc ? 4 : 2);
  b.hline(G.x, G.x + G.w - 1, ty, STEEL[2]);
  b.hline(G.x, G.x + G.w - 1, ty + 1, STEEL[0]);
  // cam parıltısı (her bölmede iki çapraz çizgi)
  const panes = [3, ...mulls.map((m) => m + 2)];
  for (const px of panes)
    for (let k = 0; k < (pc ? 7 : 4); k++) {
      b.dot(G.x + px + 1 + k, ty + 4 + k, REFL[0]);
      b.dot(G.x + px + 4 + k, ty + 4 + k, REFL[1]);
    }
  // zemin profili
  b.hline(G.x, G.x + G.w - 1, G.y + G.h - 1, STEEL[0]);
}

/** camdan zemine düşen ışık: kayıt gölgeli eğik bantlar (mod rengiyle), kenarı dither */
function sunSpot(b: Buf, L: LobbyV2Layout, mode: SkyMode, pc: boolean) {
  const P = STREET[mode],
    map = SUNMAP[mode],
    gx = L.glass.x,
    len = Math.round(P.sunLen * (pc ? 1 : 0.42)),
    pane = pc ? 23 : 13,
    run = pc ? 0.9 : 0.6;
  for (let y = L.wallY + 2; y < L.h; y++)
    for (let x = Math.max(0, gx - len - 40); x < gx; x++) {
      const dx = gx - x,
        dy = y - L.wallY,
        u = dx + dy * run;
      if (u % pane > pane - 3) continue; // kayıt gölgesi
      const reach = len + dy * 0.3;
      if (dx > reach) continue;
      if (dx > reach - 8 && bayer(x, y) < (dx - (reach - 8)) / 8) continue;
      const col = b.get(x, y);
      const lit = col && map.get(col);
      if (lit) b.dot(x, y, lit);
    }
}

function elevator(b: Buf, L: LobbyV2Layout, pc: boolean, floorS: string, arrow: boolean) {
  const { x, y, w, h } = L.elevator;
  b.box(x - 4, y - 4, w + 8, h + 4, STEEL);
  b.rect(x, y, w, h, DARK[1]);
  const half = w >> 1;
  for (const side of [0, 1]) {
    const dx = x + (side ? half : 0);
    b.box(dx, y, half, h, METAL);
    for (let j = y + 3; j < y + h - 3; j += 4) b.dot(dx + (side ? half - 3 : 2), j, METAL[2]);
  }
  // çağrı düğmesi (sağda)
  const by = y + (h >> 1) - 6;
  b.box(x + w + 6, by, 6, 11, STEEL);
  b.box(x + w + 7, by + 2, 4, 3, YEL);
  b.box(x + w + 7, by + 6, 4, 3, METAL);
  // kat göstergesi (asansör üstü, PC)
  if (pc) {
    const ix = x + (w >> 1) - 9,
      iy = y - 13;
    b.box(ix, iy, 18, 8, DARK);
    digits(b, ix + 3, iy + 2, '^', arrow ? LED.arrowOn : LED.arrowOff, 1);
    digits(b, ix + 7, iy + 2, floorS, LED.floor, 1);
  }
}

function logoBoard(b: Buf, L: LobbyV2Layout, pc: boolean, bang: boolean, floorS: string, arrow: boolean) {
  const g = L.logo;
  b.box(g.x, g.y, g.w, g.h, DARK);
  b.rect(g.x + 2, g.y + 2, g.w - 4, g.h - 4, LED.screen);
  const ar = arrow ? LED.arrowOn : LED.arrowOff;
  if (pc) {
    ledLogo(b, g.x + 8, g.y + 5, 3, bang);
    digits(b, g.x + 116, g.y + 8, '^', ar, 2);
    digits(b, g.x + 112, g.y + 22, floorS, LED.floor, 2);
  } else {
    ledLogo(b, g.x + 6, g.y + 6, 2, bang);
    digits(b, g.x + 77, g.y + 9, '^', ar, 1);
    digits(b, g.x + 75, g.y + 21, floorS, LED.floor, 2);
  }
  // pirinç slogan plakası (metin sahnede)
  const p = L.plaque;
  b.box(p.x, p.y, p.w, p.h, BRASS);
}

/** kat listesi panosu: satır çubukları, 24. kat satırı sarı (yazı yok, sahne gerekirse çizer) */
function directory(b: Buf, L: LobbyV2Layout) {
  const d = L.directory;
  b.box(d.x, d.y, d.w, d.h, DARK);
  const rows = Math.floor((d.h - 6) / 4);
  for (let r = 0; r < rows; r++) {
    const y = d.y + 3 + r * 4,
      hot = r === 1;
    b.rect(d.x + 3, y, 3, 2, hot ? YEL[2] : STEEL[1]);
    b.hline(d.x + 8, d.x + d.w - 4 - ((r * 5) % 9), y, hot ? YEL[1] : METAL[1]);
    b.hline(d.x + 8, d.x + d.w - 10 - ((r * 3) % 7), y + 1, hot ? YEL[0] : METAL[0]);
  }
}

/** pedestal: x..x+w-1, taban satırı `base`, yükseklik h (üst yüz `top`) */
function pedestal(
  b: Buf,
  x: number,
  w: number,
  base: number,
  h: number,
  top: number,
  led: string | null,
  front: boolean,
) {
  const y0 = base - h + 1;
  // üst yüz (ışıklı), ön yüz, alt tekme şeridi
  for (let y = y0; y < y0 + top; y++) b.hline(x + 1, x + w - 2, y, y === y0 ? STEEL[3] : STEEL[2]);
  for (let y = y0 + top; y <= base; y++) b.hline(x + 1, x + w - 2, y, y >= base - 1 ? METAL[0] : STEEL[1]);
  b.vline(x + 1, y0 + top, base - 2, STEEL[2]);
  b.vline(x + w - 2, y0 + top, base - 2, STEEL[0]);
  b.hline(x + 1, x + w - 2, y0 + top, STEEL[0]);
  // ön yüz LED şeridi: sola ok (geçiş yönü)
  const ly = y0 + top + 2;
  const lc = led ?? READER_OFF;
  b.hline(x + 5, x + w - 7, ly, lc);
  if (front) {
    b.dot(x + 4, ly, lc);
    b.dot(x + 5, ly - 1, lc);
    b.dot(x + 5, ly + 1, lc);
  }
  // dış çizgi
  b.hline(x, x + w - 1, y0 - 1, OUT);
  b.hline(x, x + w - 1, base + 1, OUT);
  b.vline(x, y0, base, OUT);
  b.vline(x + w - 1, y0, base, OUT);
  // okuyucu: sağ uçta üst yüzde (giriş tarafı)
  if (front) {
    const rx = x + w - 7;
    b.rect(rx, y0 - 1, 5, top, DARK[1]);
    b.hline(rx, rx + 4, y0 - 2, OUT);
    b.hline(rx + 1, rx + 3, y0, led ?? READER_OFF);
    if (led) {
      b.dot(rx + 1, y0 - 3, GREEN[0]);
      b.dot(rx + 3, y0 - 3, GREEN[0]);
      b.hline(rx + 1, rx + 3, y0 - 2, GREEN[1]);
    }
  }
}

/** cam kanatlar: geçitte, iki pedestal arasında (kapalı: ortada birleşir; açık: pedestallerin içine çekik) */
function wings(
  b: Buf,
  x: number,
  w: number,
  backBase: number,
  frontBase: number,
  frontTop: number,
  open: boolean,
  lit: boolean,
) {
  const cx = x + (w >> 1),
    yA = backBase - 4,
    yB = frontTop - 1;
  const edge = lit ? GREEN[2] : GLASS[3];
  if (open) {
    // kısa saplar (açık geçit)
    for (const [y0, y1] of [
      [yA, yA + 3],
      [yB - 3, yB],
    ])
      for (let y = y0; y <= y1; y++) {
        b.dot(cx - 1, y, GLASS[1]);
        b.dot(cx, y, GLASS[2]);
      }
    return;
  }
  const mid = (yA + yB) >> 1;
  for (let y = yA; y <= yB; y++) {
    if (y === mid) continue; // iki kanadın buluştuğu ince boşluk
    for (let x = cx - 3; x <= cx + 2; x++) {
      let col: string;
      if (x === cx - 3) col = GLASS[3];
      else if (x === cx + 2) col = GLASS[0];
      else if (y === yA || y === mid + 1) col = edge;
      else col = (x + y) % 2 === 0 ? GLASS[1] : (b.get(x, y) ?? GLASS[1]); // yarı saydam: zemin araya karışır
      b.dot(x, y, col);
    }
    // parıltı çaprazı
    const g = (y - yA) % 6;
    if (g < 2) b.dot(cx - 2 + g, y, GLASS[2]);
  }
  void frontBase;
}

function chevrons(b: Buf, x0: number, y: number, n: number, col: string, hi: string) {
  for (let k = 0; k < n; k++) {
    const x = x0 + k * 5;
    for (let j = -2; j <= 2; j++) {
      const dx = Math.abs(j);
      b.dot(x + dx, y + j, j === 0 ? hi : col);
      b.dot(x + dx + 1, y + j, col);
    }
  }
}

/** kesik sarı yol: turnikeden sol avluya, oradan asansör kapısına (seçili sıra) */
function exitPath(b: Buf, L: LobbyV2Layout, laneY: number, K: Cfg) {
  const y = laneY + K.foot,
    ex = L.elevator.x + (L.elevator.w >> 1),
    xStart = L.lanes[0].turn.x - (K.w === 320 ? 19 : 14);
  for (let x = xStart; x >= ex; x--) if ((x >> 1) % 2 === 0) b.dot(x, y, YEL[1]);
  for (let yy = y; yy >= L.wallY + 1; yy--) if ((yy >> 1) % 2 === 0) b.dot(ex, yy, YEL[1]);
  // varış oku (asansör eşiği)
  b.dot(ex - 1, L.wallY + 2, YEL[2]);
  b.dot(ex + 1, L.wallY + 2, YEL[2]);
  b.dot(ex, L.wallY + 1, YEL[2]);
}

/** mod plakası: arka pedestalın üstüne oturan tabela (iki kısa ayak) */
function plate(b: Buf, P: Box, col: string, on: boolean) {
  for (const lx of [P.x + 6, P.x + P.w - 7]) b.dot(lx, P.y + P.h, METAL[0]);
  b.box(P.x, P.y, P.w, P.h, DARK, OUT);
  b.hline(P.x + 2, P.x + P.w - 3, P.y + P.h - 2, on ? col : PLATE_OFF);
}

function mat(b: Buf, M: Box, on: boolean) {
  const t = on ? MAT_SEL : MAT_DIM;
  for (let y = M.y; y < M.y + M.h; y++)
    for (let x = M.x; x < M.x + M.w; x++) b.dot(x, y, (x + y) % 2 === 0 && y > M.y ? t[1] : t[0]);
  if (on) {
    b.hline(M.x, M.x + M.w - 1, M.y, YEL[1]);
    b.hline(M.x, M.x + M.w - 1, M.y + M.h - 1, YEL[1]);
    b.vline(M.x + M.w - 1, M.y, M.y + M.h - 1, YEL[1]);
    b.hline(M.x + 1, M.x + M.w - 2, M.y + M.h, YEL[0]);
  } else b.hline(M.x, M.x + M.w - 1, M.y + M.h, NAVY);
}

function deskAndClerk(b: Buf, L: LobbyV2Layout, pc: boolean) {
  const cl = lobbyV2Sprite('lobby_clerk_0')!;
  b.blit(cl.px, cl.w, cl.h, L.clerk.x - SPRITE_FOOT.x, L.clerk.y - SPRITE_FOOT.y);
  const d = L.desk,
    topH = pc ? 5 : 3;
  // üst yüz: açık taş tezgâh
  for (let y = d.y; y < d.y + topH; y++)
    b.hline(d.x + 1, d.x + d.w - 2, y, y === d.y ? STONE_TOP[2] : STONE_TOP[1]);
  b.hline(d.x + 1, d.x + d.w - 2, d.y + topH - 1, STONE_TOP[0]);
  // ön yüz: ahşap paneller + tekme şeridi
  for (let y = d.y + topH; y < d.y + d.h; y++)
    for (let x = d.x + 1; x < d.x + d.w - 1; x++) {
      const seam = (x - d.x) % (pc ? 13 : 9) === 0;
      const kick = y >= d.y + d.h - 2;
      b.dot(
        x,
        y,
        kick ? DARK[2] : seam ? WOOD[0] : y === d.y + topH ? WOOD[3] : x - d.x < 3 ? WOOD[3] : WOOD[2],
      );
    }
  b.hline(d.x, d.x + d.w - 1, d.y - 1, OUT);
  b.hline(d.x, d.x + d.w - 1, d.y + d.h, OUT);
  b.vline(d.x, d.y, d.y + d.h - 1, OUT);
  b.vline(d.x + d.w - 1, d.y, d.y + d.h - 1, OUT);
  // tezgâhta: monitör arkası + zil
  if (pc) {
    b.box(d.x + 32, d.y - 7, 12, 8, DARK, OUT);
    b.rect(d.x + 37, d.y - 1, 2, 2, DARK[1]);
    b.dot(d.x + 8, d.y + 1, BRASS[2]);
    b.dot(d.x + 9, d.y + 1, BRASS[1]);
    b.hline(d.x + 7, d.x + 10, d.y + 2, BRASS[0]);
  } else {
    b.box(d.x + 17, d.y - 5, 8, 6, DARK, OUT);
  }
  // "?" balonu (mor; keşif ipucu)
  const q = L.bubble;
  b.box(q.x, q.y, q.w, q.h, PURPLE, OUT);
  b.rect(q.x + 1, q.y + 1, q.w - 2, q.h - 2, PURPLE[2]);
  b.hline(q.x + 1, q.x + q.w - 2, q.y + 1, PURPLE[3]);
  b.hline(q.x + 1, q.x + q.w - 2, q.y + q.h - 2, PURPLE[1]);
  // kuyruk: sol alta, danışmanın başına doğru
  b.dot(q.x + 1, q.y + q.h, PURPLE[1]);
  b.dot(q.x + 2, q.y + q.h, PURPLE[1]);
  b.dot(q.x, q.y + q.h + 1, PURPLE[1]);
  b.dot(q.x - 1, q.y + q.h + 1, OUT);
  b.dot(q.x + 1, q.y + q.h + 1, OUT);
  b.dot(q.x + 3, q.y + q.h, OUT);
  // ? glifi (3×5), koyu mor
  const gx = q.x + (q.w >> 1) - 1,
    gy = q.y + (q.h >> 1) - 2;
  for (const [x, y] of [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
    [1, 2],
    [1, 4],
  ])
    b.dot(gx + x, gy + y, PURPLE[0]);
}

function plant(b: Buf, x: number, y: number) {
  b.box(x, y, 9, 8, POT, OUT);
  for (const [dx, dy] of [
    [-2, -6],
    [1, -10],
    [4, -12],
    [7, -9],
    [9, -5],
    [3, -6],
  ])
    b.box(x + 1 + dx, y + dy, 4, 6, LEAF, OUT);
}

// ---------------------------------------------------------------- kare
export interface LobbyV2State {
  sel: MenuMode;
  sky: SkyState;
  /** menü açılalı geçen sn (LED, okuyucu nabzı, floresan; `menuLoops` ile aynı döngüler) */
  t: number;
  /** seçili sıranın kanatları açık (BAŞLA anı; varsayılan kapalı) */
  open?: boolean;
}
export interface LobbyV2Frame {
  w: number;
  h: number;
  layout: LobbyV2Layout;
  /** arka katman (opak) */
  back: Uint8ClampedArray;
  /** ön katman: ön pedestaller + okuyucular (şeffaf zemin) */
  front: Uint8ClampedArray;
}

/**
 * Bir kare (saf). `h` yalnız telefon için: SE (×2) alt uzatması (zemin ve cam aşağı uzar; yerleşim aynı).
 * Aynı (kind, state, h) → bayt bayt aynı kare.
 */
export function lobbyV2Art(kind: LobbyKind, st: LobbyV2State, h?: number): LobbyV2Frame {
  const K = CFG[kind],
    pc = kind === 'pc',
    H = kind === 'phone' && h && h > K.h ? h : K.h,
    L = H === K.h ? LOBBY_V2_LAYOUT[kind] : layoutOf(kind, H),
    lo = menuLoops(st.t, kind),
    b = new Buf(K.w, H),
    f = new Buf(K.w, H),
    selI = Math.max(0, LANE_MODES.indexOf(st.sel)),
    mode = st.sky.mix >= 0.5 ? st.sky.to : st.sky.from,
    reader = GREEN[lo.reader];
  if (!pc) b.rect(0, 0, K.w, K.top, DARK[0]);
  backWall(b, K, L, lo.fluoOff);
  floor(b, K, L);
  glassWall(b, L, st.sky, pc);
  sideWallAndCorridor(b, L);
  elevator(b, L, pc, lo.floor, lo.arrow);
  logoBoard(b, L, pc, lo.bang, lo.floor, lo.arrow);
  directory(b, L);
  // sıralar: paspas → ışık → yol/oklar → arka pedestal → plaka → kanat ; ön pedestal ön katmana
  L.lanes.forEach((l, i) => mat(b, l.mat, i === selI));
  sunSpot(b, L, mode, pc);
  exitPath(b, L, L.lanes[selI].y, K);
  L.lanes.forEach((l, i) => {
    const on = i === selI,
      y = l.y,
      ax = l.turn.x - (pc ? 15 : 11);
    chevrons(b, ax, y + K.foot, pc ? 3 : 2, on ? YEL[1] : YEL_DIM[0], on ? YEL[2] : YEL_DIM[1]);
    pedestal(b, l.turn.x, l.turn.w, y + K.backBase, K.pedH, K.pedTop, on ? reader : null, false);
    plate(b, l.plate, LANE_COL[l.mode], on);
    wings(
      b,
      l.turn.x,
      l.turn.w,
      y + K.backBase,
      y + K.frontBase,
      y + K.frontBase - K.pedH + 1,
      !!st.open && on,
      on,
    );
  });
  if (pc) plant(b, 57, 165);
  deskAndClerk(b, L, pc);
  // ön pedestaller: arkaya da (tek katmanlı önizleme), öne de (persona arkasında kalır)
  for (const t of [b, f])
    L.lanes.forEach((l, i) =>
      pedestal(t, l.turn.x, l.turn.w, l.y + K.frontBase, K.pedH, K.pedTop, i === selI ? reader : null, true),
    );
  return { w: K.w, h: H, layout: L, back: b.d, front: f.d };
}

/** Palet: bu modülün çizebileceği tüm renkler (küçük harf `#rrggbb`). Sprite'lar ve sahne bundan çıkmaz. */
export const LOBBY_V2_PALETTE: readonly string[] = [...PAL];
export { MODE_SKY };
