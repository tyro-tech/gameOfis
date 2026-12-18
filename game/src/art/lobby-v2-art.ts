/**
 * Plaza lobisi v2 (T15a; Cenk yerleşimi 2026-12-14: "asansörün iki yanı cam ve manzara olsun. turnike geçişi
 * asansörün karşısında olsun asansörün sağında danışma olsun", "perspektif çok iyi olsun sırıtmasın fiziğe aykırı
 * durum yapmayalım"). Kodla pixel art, saf: Phaser ve DOM yok. Çıktı RGBA tamponu (sanat pikseli); sahne tuvale
 * `putImageData` ile koyar, tam sayı ölçekte büyütür (tuval boyları değişmez: PC 320×180, telefon 130×282).
 *
 * Kamera lobinin girişinde, asansöre bakar. Tek bakış: 3/4 oblik (üstten RPG kuralı) — duvar ve dikey yüzler
 * cepheden tam boy, zemin yukarıdan derinlik ×0,5 (`DEPTH`); sprite boyu derinlikle değişmez, derinliği yerleşim
 * ve örtüşme verir. Ölçek insandan: kahraman 40×34 karede ~29 px boy (1,75 m → ~17 px/m). Turnike kapısı (direk +
 * lento, direğin zemin noktasından) 30–32 px ≈ 1,03–1,1× insan, pedestal ön yüzü 15–16 px (~0,95 m), danışma
 * bankosu 13–14 px (bel), asansör kapısı 38 px ≈ 1,3× insan. Derinlik: pedestal 1,2 m → üst yüz 10 px, banko
 * 0,7 m → 5–6 px, zemin karosu 16 × 8 px (aynı ×0,5 eğim).
 *
 * Arka duvar: ortada asansör çekirdeği (taş kaplama, kapı, çağrı düğmesi, pirinç slogan plakası), üstünde tavandan
 * asılı LED tabela (OF!İŞ + ok + kat); iki yanında tavandan zemine tam boy cam: tek sokak tamponu iki camdan
 * görünür (ufuk iki camda aynı), karşı kaldırımdaki bina/ağaç/lamba küçük ve uzakta, gök moda göre (`MODE_SKY`).
 * Işık sol üstten: cam parıltısı "\" yönünde, camdan zemine düşen güneş lekesi sağa kayarak uzar, nesne gölgeleri
 * sağ alta düşer. Danışma asansörün sağında, sağ camın önünde: banko (kablolu telefon + ziyaretçi defteri), arkasında
 * danışman Açık Rıza (ad sahnede metin), üstünde mor "?" balonu. Solda bekleme bankı + saksı (simetri).
 * Ön planda asansöre dönük üç turnike kapısı yan yana (soldan Hikâye, Survivor, Fazla Mesai): dört pedestal, her
 * geçitte iki cam kanat (kapalı: geçidin ortasında birleşir; açık: asansöre doğru dönüp pedestal yanına yatar),
 * pedestal üstünden lentoya iki direk, lentoda mod plakası (ad sahnede yazılır). Kapıların önünde (kameraya yakın)
 * sıra şeridi; her sırada tek karakter (`lanes[i].feet[0]`). Seçili şerit sarı çerçeveli, seçili kapıdan asansöre
 * kesik sarı yol (uzaklaştıkça çizgi incelir ve kısalır).
 *
 * Katmanlar: `back` (opak, her şey dahil; tek katmanlı önizleme bununla yeter) ve `front` (şeffaf zemin, yalnız
 * turnike bloğu). Sahne: back → (ayağı `gateY` çizgisinin kuzeyindeki karakterler) → front → diğer karakterler.
 * Bekleyen karakterler kapının önünde olduğu için back → front → karakter yeterli; kapıdan geçen karakter `gateY`'yi
 * geçince front'un arkasında kalır. Renkler yalnız bu dosyanın paletinden (`LOBBY_V2_PALETTE`), karakter ve figüran
 * dış çizgisi `#15171c`. Aynı (kind, state) → aynı kare. Bağlama Engineer'ın işi. Test: lobby-v2-art.test.ts.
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
const PAPER = cs('#b8b4a8', '#e4e0d4', '#faf8f0');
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
const LANE_COL = Object.fromEntries(
  (Object.keys(MODE_COL) as MenuMode[]).map((m) => [m, c(MODE_COL[m])]),
) as Record<MenuMode, string>;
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
const MODES: SkyMode[] = ['dawn', 'noon', 'night'];
for (const m of MODES)
  for (const f of LIGHTABLE) SUNMAP[m].set(f, blend(f, STREET[m].sunCol, STREET[m].sunK));
/** gölge: zemin ailesi (ışıklı tonlar, paspas, sarı yol dahil) → koyusu; başka renk olduğu gibi kalır */
const SHADE = new Map<string, string>();
for (const f of [...LIGHTABLE, ...YEL, ...YEL_DIM, ...MODES.flatMap((m) => [...SUNMAP[m].values()])])
  if (!SHADE.has(f)) SHADE.set(f, blend(f, '#0c0e18', 0.38));
/** uzak siluet (pus): gökle cephe arası iki ton, mod başına */
const FAR: Record<SkyMode, [string, string]> = {
  dawn: [
    blend(STREET.dawn.sky[3], STREET.dawn.fac[2], 0.45),
    blend(STREET.dawn.sky[3], STREET.dawn.fac[2], 0.6),
  ],
  noon: [
    blend(STREET.noon.sky[3], STREET.noon.fac[2], 0.35),
    blend(STREET.noon.sky[3], STREET.noon.fac[2], 0.5),
  ],
  night: [
    blend(STREET.night.sky[2], STREET.night.fac[2], 0.5),
    blend(STREET.night.sky[2], STREET.night.fac[2], 0.7),
  ],
};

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

/**
 * RGBA tampon. `ox`/`oy` (T28b kenar dolgusu): sanat koordinatı (0, 0) tamponun (ox, oy) pikselinde; çizim çağrıları
 * sanat koordinatıyla yapılır, tampon sanatın solunda/üstünde de piksel tutar. Varsayılan 0: eski tampon.
 */
class Buf {
  readonly d: Uint8ClampedArray;
  constructor(
    readonly w: number,
    readonly h: number,
    readonly ox = 0,
    readonly oy = 0,
  ) {
    this.d = new Uint8ClampedArray(w * h * 4);
  }
  dot(x: number, y: number, col: string) {
    x += this.ox;
    y += this.oy;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4,
      v = rgb(col);
    this.d[i] = v[0];
    this.d[i + 1] = v[1];
    this.d[i + 2] = v[2];
    this.d[i + 3] = 255;
  }
  get(x: number, y: number): string | null {
    x += this.ox;
    y += this.oy;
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
        const X = dx + x + this.ox,
          Y = dy + y + this.oy;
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
/** zemin derinliği: yatay 1 birim = dikey 0,5 (bütün üst yüzler ve karolar aynı eğimle) */
export const DEPTH = 0.5;
/**
 * T28b kenar dolgusu (Cenk 2026-12-18: "çevresi siyah ekran kalın pencere gibi"), sanat pikseli: arka katman sanatın
 * solunda/sağında/üstünde/altında bu kadar uzar. Yerleşim ve perspektif aynı; yalnız arka plan sürer: cam bant (sokak,
 * kayıtlar), tavan şeridi, zemin karosu ve güneş lekesi yatayda, zemin aşağı, tavanın üstü asma tavan bandı.
 */
export interface LobbyPad {
  l: number;
  r: number;
  t: number;
  b: number;
}
const NO_PAD: LobbyPad = { l: 0, r: 0, t: 0, b: 0 };
/** dolgu tam sayı ve ≥ 0 (NaN/negatif → 0) */
const padOf = (p?: LobbyPad): LobbyPad =>
  p
    ? {
        l: Math.max(0, Math.floor(p.l) || 0),
        r: Math.max(0, Math.floor(p.r) || 0),
        t: Math.max(0, Math.floor(p.t) || 0),
        b: Math.max(0, Math.floor(p.b) || 0),
      }
    : NO_PAD;
/** kahramanın sanat pikseli boyu (40×34 karede ayaktan tepeye); ölçek bunun üstüne kurulu */
export const HERO_H = 29;

export interface LaneLayout {
  mode: MenuMode;
  /** dokunma alanı (lento + kapı + sıra şeridi) */
  tap: Box;
  /** mod adı plakası (lentonun ön yüzünde): ad buraya ortalanır */
  plate: Box;
  /** geçit: iki pedestal arası (x, w) ve lento üstünden kapı önüne (y, h) */
  gate: Box;
  /** sıra şeridi (kapının önü; seçili şerit sarı çerçeve) */
  mat: Box;
  /** karakter ayak noktası (sprite'ın 31. satırı); her sırada tek karakter */
  feet: Pt[];
}
export interface LobbyV2Layout {
  kind: LobbyKind;
  w: number;
  h: number;
  /** üst HUD bandı (telefon; sanat bunun altında başlar) */
  top: number;
  /** arka duvarın zemine değdiği çizgi */
  wallY: number;
  /** asansörün solundaki ve sağındaki tam boy cam (tavandan zemine) */
  glassL: Box;
  glassR: Box;
  /** asansör çekirdeği (taş kaplama), kapı, LED tabela, slogan plakası (metin sahnede) */
  core: Box;
  elevator: Box;
  sign: Box;
  plaque: Box;
  /** kapıların ön kenarı (zemin y'si): ayağı bunun kuzeyinde olan karakter `front`'tan önce çizilir */
  gateY: number;
  /** turnike sırası (T29: sayı veriden, genişlik ekrana göre) */
  row: GateRow;
  lanes: LaneLayout[];
  /** danışma bankosu (ekrandaki kutusu), danışman ayak noktası, "?" balonu, dokunma kutusu */
  desk: Box;
  clerk: Pt;
  bubble: Box;
  deskTap: Box;
  /** HUD ve alt şerit yerleri (sahne çizer; sanatta yalnız zemin) */
  hud: { badge: Box; quit: Box; gear: Box; card: Box; cta: Box };
}

/** kutu nesnesi: zemin izi ön kenarı `yF`, derinliği `d` (ekran px), yüksekliği `h` */
interface Solid {
  x: number;
  w: number;
  yF: number;
  d: number;
  h: number;
}
interface Cfg {
  w: number;
  h: number;
  top: number;
  wallY: number;
  core: { x: number; w: number };
  door: Box;
  call: Box;
  sign: Box;
  plaque: Box;
  /** LED tabela: logo adımı ve kat/ok yeri (tabelaya göre) */
  pitch: number;
  floorAt: Pt;
  floorPitch: number;
  /** turnike bloğu: ilk pedestal x, pedestal ve geçit genişliği */
  x0: number;
  ped: number;
  lw: number;
  /** lintelH: plaka şeridi; T15c düzeltme (CEO 2026-12-14) 11: plaka içi 8 sanat px, mod adı kendi plakasında iki satır
   * 8 px piksel yazıyı alır (SE ×2 = 16) */
  gate: { yF: number; d: number; hp: number; wingH: number; postH: number; lintelH: number };
  feetY: number;
  desk: Solid;
  bench: Solid;
  plants: Pt[];
  mullion: number;
  trees: number[];
  lamps: number[];
}
const CFG: Record<LobbyKind, Cfg> = {
  pc: {
    w: 320,
    h: 180,
    top: 0,
    wallY: 84,
    core: { x: 128, w: 64 },
    door: { x: 145, y: 46, w: 30, h: 38 },
    call: { x: 182, y: 60, w: 6, h: 11 },
    sign: { x: 112, y: 4, w: 96, h: 28 },
    plaque: { x: 134, y: 34, w: 52, h: 7 },
    pitch: 2,
    floorAt: { x: 76, y: 4 },
    floorPitch: 2,
    x0: 112,
    ped: 6,
    lw: 24,
    gate: { yF: 138, d: 10, hp: 16, wingH: 17, postH: 28, lintelH: 11 },
    feetY: 155,
    desk: { x: 212, w: 50, yF: 112, d: 6, h: 14 },
    bench: { x: 46, w: 50, yF: 110, d: 5, h: 8 },
    plants: [
      { x: 16, y: 114 },
      { x: 288, y: 114 },
    ],
    mullion: 32,
    trees: [34, 98, 226, 296],
    lamps: [66, 258],
  },
  phone: {
    w: 130,
    h: 282,
    top: 34,
    wallY: 120,
    core: { x: 41, w: 48 },
    door: { x: 52, y: 82, w: 26, h: 38 },
    call: { x: 82, y: 96, w: 5, h: 9 },
    sign: { x: 27, y: 36, w: 76, h: 34 },
    plaque: { x: 43, y: 72, w: 44, h: 6 },
    pitch: 2,
    floorAt: { x: 29, y: 26 },
    floorPitch: 1,
    x0: 22,
    ped: 5,
    lw: 22,
    gate: { yF: 192, d: 10, hp: 15, wingH: 16, postH: 27, lintelH: 11 },
    feetY: 214,
    desk: { x: 92, w: 36, yF: 150, d: 5, h: 13 },
    bench: { x: 15, w: 24, yF: 146, d: 4, h: 7 },
    plants: [{ x: 3, y: 150 }],
    mullion: 20,
    trees: [16, 112],
    lamps: [30, 100],
  },
};
/** geçit `i`nin sol x'i; pedestal `i`nin x'i ve genişliği (iç pedestallar `gap` kadar geniş: ortak kabin) */
const laneX = (R: GateRow, i: number) => R.x0 + R.ped + i * (R.lw + R.ped + R.gap);
const pedW = (R: GateRow, i: number) => R.ped + (i > 0 && i < R.modes.length ? R.gap : 0);
const pedX = (R: GateRow, i: number) => (i === 0 ? R.x0 : laneX(R, i - 1) + R.lw);

/**
 * Turnike sırası (T29, Cenk 2026-12-18: "turnikeler butonlar biraz ux olarak yayalım onlar dar kalmış onu da responsive
 * uyarla"): kaç turnike (`modes`, veriden; 2 ya da 3), ilk pedestalın x'i, pedestal ve geçit genişliği (sanat pikseli).
 * Pedestal sayısı turnike + 1; sıra zemin çizgisinde (`gate.yF`) kalır, perspektif aynı.
 */
export interface GateRow {
  modes: readonly MenuMode[];
  x0: number;
  ped: number;
  lw: number;
  /** geçit en geniş boydayken artan yer: iç pedestallar bu kadar genişler (ortak kabin; sıra yine yayılır) */
  gap: number;
}
/**
 * geçit en çok bu genişliğe yayılır (telefon ~3,3 m: geniş engelsiz geçit; PC'de sıra danışmanın dokunma alanına
 * kadar, asansöre ortalı kalarak: 27)
 */
export const GATE_LW_MAX: Readonly<Record<LobbyKind, number>> = { phone: 56, pc: 27 };
/** iç pedestal (kabin) en çok bu kadar genişler (sanat pikseli; 2 turnikede sıra yine ekrana yayılır) */
export const GATE_GAP_MAX = 32;
/** sıranın ekran kenarına en az uzaklığı (sanat pikseli; dokunma alanı geçitten 3 px taşar) */
export const GATE_EDGE = 3;
/**
 * Turnike sırası yerleşimi (saf). `availW`: ekranın sanat pikseli cinsinden genişliği (sanat ortalı; dolgu dahil), yoksa
 * sanat genişliği. Geçit genişliği kullanılabilir genişliğe yayılır (en az bugünkü `lw`, en çok `GATE_LW_MAX`; plaka
 * yazısı isterse `lwNeed` kadar), sıra asansörün karşısında ortalı. PC'de sıra danışmanın dokunma alanına binmez
 * (gerekirse sola kayar). `availW` verilmez, 3 turnike ve `lwNeed` küçükse bugünkü yerleşim birebir.
 */
export function gateRow(
  kind: LobbyKind,
  modes: readonly MenuMode[] = LANE_MODES,
  availW?: number,
  lwNeed = 0,
): GateRow {
  const K = CFG[kind],
    n = Math.max(1, modes.length),
    ped = K.ped,
    cx = K.door.x + K.door.w / 2,
    half = Number.isFinite(availW) && availW! > K.w ? availW! / 2 : K.w / 2,
    a = K.w / 2 - half + GATE_EDGE,
    // PC: son sıranın dokunma alanı (geçit + 3 = sıranın sağ ucu − pedestal + 3) danışmanın dokunma alanına (banko − 2) değmez
    b = Math.min(K.w / 2 + half - GATE_EDGE, kind === 'pc' ? K.desk.x - 2 + ped - 3 : Infinity),
    fill = Number.isFinite(availW) ? Math.floor((b - a - (n + 1) * ped) / n) : K.lw,
    need = Number.isFinite(lwNeed) ? Math.ceil(lwNeed) : 0,
    lw = Math.max(K.lw, Math.min(GATE_LW_MAX[kind], fill), need),
    // geçit tavanda ve yer artıyorsa iç pedestallar genişler (yalnız telefon; PC'de sıra danışmaya kadar)
    gap =
      kind === 'phone' && n > 1 && Number.isFinite(availW) && lw >= GATE_LW_MAX[kind]
        ? Math.max(0, Math.min(GATE_GAP_MAX, Math.floor((b - a - n * lw - (n + 1) * ped) / (n - 1))))
        : 0,
    R = n * lw + (n + 1) * ped + (n - 1) * gap,
    mid = R > b - a ? (a + b) / 2 : Math.max(a + R / 2, Math.min(b - R / 2, cx));
  return { modes, x0: Math.round(mid - R / 2), ped, lw, gap };
}
/** danışman bankonun arkasında: üst yüzün arka kenarı sprite'ın 23. satırına (bel) denk gelir */
const clerkFeet = (K: Cfg) => K.desk.yF - K.desk.d - K.desk.h + (SPRITE_FOOT_Y - 23);
const SPRITE_FOOT_Y = 31;

function layoutOf(kind: LobbyKind, H?: number, row?: GateRow): LobbyV2Layout {
  const K = CFG[kind],
    R = row ?? gateRow(kind),
    pc = kind === 'pc',
    h = H ?? K.h,
    G = K.gate,
    lintelTop = G.yF - G.postH - G.lintelH,
    gw = K.top + 0,
    glassH = K.wallY - gw;
  const lanes: LaneLayout[] = R.modes.map((mode, i) => {
    const x = laneX(R, i);
    return {
      mode,
      tap: { x: x - 3, y: lintelTop, w: R.lw + 6, h: K.feetY + 4 - lintelTop },
      plate: { x: x + 1, y: lintelTop + 1, w: R.lw - 2, h: G.lintelH - 2 },
      gate: { x, y: lintelTop, w: R.lw, h: G.yF - lintelTop + 1 },
      mat: { x: x - 1, y: G.yF + 3, w: R.lw + 2, h: K.feetY + 5 - (G.yF + 3) },
      feet: [{ x: x + (R.lw >> 1), y: K.feetY }],
    };
  });
  const D = K.desk,
    cf = clerkFeet(K),
    cx = D.x + (D.w >> 1),
    bub = pc ? { x: cx + 7, y: cf - 45, w: 12, h: 11 } : { x: cx + 5, y: cf - 44, w: 11, h: 10 };
  return {
    kind,
    w: K.w,
    h,
    top: K.top,
    wallY: K.wallY,
    glassL: { x: 0, y: gw, w: K.core.x, h: glassH },
    glassR: { x: K.core.x + K.core.w, y: gw, w: K.w - K.core.x - K.core.w, h: glassH },
    core: { x: K.core.x, y: gw, w: K.core.w, h: glassH },
    elevator: { ...K.door },
    sign: { ...K.sign },
    plaque: { ...K.plaque },
    gateY: G.yF,
    row: R,
    lanes,
    desk: { x: D.x, y: D.yF - D.d - D.h, w: D.w, h: D.d + D.h + 1 },
    clerk: { x: cx, y: cf },
    bubble: bub,
    deskTap: {
      x: D.x - 2,
      y: bub.y - 2,
      w: Math.min(K.w - (D.x - 2), D.w + 4),
      h: D.yF + 2 - (bub.y - 2),
    },
    hud: pc
      ? {
          badge: { x: 220, y: 3, w: 23, h: 11 },
          quit: { x: 246, y: 3, w: 34, h: 11 },
          gear: { x: 282, y: 3, w: 34, h: 11 },
          card: { x: 96, y: 160, w: 118, h: 18 },
          cta: { x: 218, y: 160, w: 98, h: 18 },
        }
      : {
          badge: { x: 4, y: 9, w: 24, h: 15 },
          quit: { x: 62, y: 9, w: 32, h: 15 },
          gear: { x: 96, y: 9, w: 30, h: 15 },
          // SE (×2) alt uzatması: kart ve CTA aşağı iner, büyür (wireframe-se)
          card: { x: 4, y: 230 + Math.round((h - K.h) * 0.55), w: 122, h: 22 + Math.round((h - K.h) * 0.4) },
          cta: { x: 4, y: 256 + Math.round((h - K.h) * 0.94), w: 122, h: 18 + Math.round((h - K.h) * 0.06) },
        },
  };
}
/** İki tuval (boylar değişmez): PC 320×180 (×4), telefon 130×282 (×3; SE ×2'de `lobbyV2Art(.., h)` ile alt uzatma). */
export const LOBBY_V2_LAYOUT: Readonly<Record<LobbyKind, LobbyV2Layout>> = {
  pc: layoutOf('pc'),
  phone: layoutOf('phone'),
};
/** Yerleşim (kare çizmeden): telefonda `h` alt uzatma, `row` turnike sırası (T29; yoksa bugünkü sıra). */
export function lobbyV2Layout(kind: LobbyKind, h?: number, row?: GateRow): LobbyV2Layout {
  const K = CFG[kind],
    H = kind === 'phone' && h && h > K.h ? h : K.h;
  return H === K.h && !row ? LOBBY_V2_LAYOUT[kind] : layoutOf(kind, H, row);
}

// ---------------------------------------------------------------- sprite'lar (pixelkit; 40×34, ayak (20,31))
export const SPRITE_W = 40,
  SPRITE_H = 34,
  SPRITE_FOOT: Pt = { x: 20, y: SPRITE_FOOT_Y };
const SKIN: Ramp = cs('#8a5a44', '#c08a68', '#e0b088', '#f4d0a8') as Ramp;
const SHIRT: Ramp = cs('#9ca0ac', '#d0d4dc', '#eef0f4', '#ffffff') as Ramp;
const PANTS: Ramp = cs('#1a1c26', '#262a38', '#363a4c', '#484e62') as Ramp;
const SHOE: Ramp = cs('#0e0f14', '#1b1d26', '#2b2e3b', '#3d4152') as Ramp;
const CARDIGAN: Ramp = cs('#132a1c', '#1e4129', '#2b5a38', '#3c774a') as Ramp;
const CURLS: Ramp = cs('#110d10', '#1d1619', '#2c2226', '#43363a') as Ramp;
const CROWD: Ramp = cs('#161a2a', '#1e2236', '#2a3048', '#363e5a') as Ramp;
const CROWD_HAIR: Ramp = cs('#12141f', '#181b2a', '#20243a', '#2c3250') as Ramp;
const CROWD_RIM = c('#4a5678');
const LANYARD = cs('#2a4478', '#3a5a9a');
const BADGE = { blue: cs('#3c64a8', '#6c96d8'), yel: cs('#b08a1c', '#ecc84a'), photo: c('#8a6a5a') };

/** Açık Rıza (ad sahnede metin; story-bible, Cenk 2026-12-14): erkek resepsiyonist, ~35. Cepheden; kısa koyu
 * kıvırcık saç, temiz traş, köşeli çene; koyu yeşil hırka (önü açık) + beyaz gömlek, boynunda kartlık şeridi ve
 * üst üste üç yaka kartı. Personalardan ayrışır: gözlük ve sakal yok (Serkan), mavi gömlek + kahve ceket yok
 * (İbrahim). Bankonun arkasında belden yukarısı görünür (satır 0–22): kartlar o aralıkta. */
function clerk(): Pix {
  const p = new Pix(SPRITE_W, SPRITE_H);
  const shoe = p.region(SHOE),
    pants = p.region(PANTS),
    knit = p.region(CARDIGAN),
    shirt = p.region(SHIRT, { soft: true }),
    skin = p.region(SKIN, { soft: true }),
    hand = p.region(SKIN),
    hair = p.region(CURLS);
  p.rect(shoe, 15, 29, 4, 3).rect(shoe, 21, 29, 4, 3);
  p.rect(pants, 16, 23, 3, 7).rect(pants, 21, 23, 3, 7).rect(pants, 16, 23, 8, 2);
  // hırka: düz omuz, kalçaya inen boy; kollar
  p.poly(knit, [
    [13, 15],
    [27, 15],
    [27.5, 25],
    [12.5, 25],
  ]);
  p.rect(knit, 11, 16, 3, 7).rect(knit, 26, 16, 3, 7);
  // önü açık: beyaz gömlek şeridi + yaka
  p.poly(shirt, [
    [17.5, 14],
    [22.5, 14],
    [22, 25],
    [18, 25],
  ]);
  p.rect(hand, 11, 23, 3, 2).rect(hand, 26, 23, 3, 2);
  p.rect(skin, 18, 12, 4, 3);
  // kafa: üstte yuvarlak, altta köşeli çene; kulaklar
  p.shape(
    skin,
    (x, y) =>
      y < 8
        ? ((x - 20) / 5.4) ** 2 + ((y - 7.5) / 5.4) ** 2 <= 1
        : Math.abs(x - 20) <= (y < 11.5 ? 4.9 : 3.6),
    0,
    0,
    40,
    13,
  );
  p.rect(skin, 14, 7, 1, 2).rect(skin, 25, 7, 1, 2);
  // kıvırcık kısa saç: tırtıklı siluet, yanlar kulak üstünde biter
  p.shape(
    hair,
    (x, y) => {
      const bump = 0.55 * Math.abs(Math.sin(x * 1.9));
      return ((x - 20) / 6.1) ** 2 + ((y - 5.4) / (4.1 + bump)) ** 2 <= 1 && y < 5.4;
    },
    0,
    0,
    40,
    6,
  );
  p.rect(hair, 15, 4, 1, 2).rect(hair, 24, 4, 1, 2);
  p.dots(CURLS[3], [
    [16, 2],
    [18, 2],
    [17, 3],
    [21, 2],
    [19, 3],
  ]);
  p.dots(CURLS[2], [
    [23, 2],
    [22, 4],
    [20, 4],
    [16, 4],
    [24, 3],
  ]);
  // yüz: göz, kaş, burun gölgesi, hafif gülümseme (sakal yok)
  p.dots(OUT, [
    [17, 8],
    [17, 9],
    [22, 8],
    [22, 9],
  ]);
  p.dots(CURLS[1], [
    [16, 6],
    [17, 6],
    [18, 6],
    [21, 6],
    [22, 6],
    [23, 6],
  ]);
  p.dots(SKIN[1], [[20, 9]]);
  p.dots(SKIN[0], [
    [19, 11],
    [20, 11],
    [21, 11],
    [18, 10],
  ]);
  // hırka: düğme patı (sol kenar) + düğmeler, cep
  p.dots(CARDIGAN[0], [
    [17, 16],
    [17, 17],
    [17, 18],
    [17, 19],
    [17, 20],
    [17, 21],
    [23, 16],
    [23, 17],
    [23, 18],
    [23, 19],
    [23, 20],
    [23, 21],
  ]);
  p.dots(CARDIGAN[3], [
    [16, 18],
    [16, 21],
  ]);
  p.dots(CARDIGAN[0], [
    [14, 21],
    [15, 21],
  ]);
  // kartlık şeridi: boyunun iki yanından göğse iner
  p.dots(LANYARD[1], [
    [18, 14],
    [18, 15],
    [19, 16],
    [22, 14],
    [22, 15],
    [21, 16],
  ]);
  p.dots(LANYARD[0], [[20, 16]]);
  // üst üste üç yaka kartı (arkadan öne: sarı, mavi, beyaz; çapraz kaymış)
  const card = (x: number, y: number, fill: string, top: string) => {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) p.dot(x + i, y + j, j === 0 ? top : fill);
  };
  card(21, 17, BADGE.yel[1], BADGE.yel[0]);
  card(20, 18, BADGE.blue[1], BADGE.blue[0]);
  card(19, 19, SHIRT[3], BADGE.blue[0]);
  p.dots(BADGE.photo, [[20, 20]]);
  p.dots(SHIRT[1], [
    [21, 20],
    [22, 20],
    [19, 21],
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

// ---------------------------------------------------------------- sokak (cam arkası; iki cam aynı tampondan, ufuk ortak)
const STREETS = new Map<string, Buf>();
/**
 * Karşı kaldırım boyu sokak: gök, uzak siluet (pus), karşı binalar (küçük pencereli: uzak), tenteli dükkânlar,
 * kaldırım, yol, bu taraf kaldırım (ağaç + lamba). Bütün tuval genişliğinde çizilir; sol ve sağ cam aynı
 * tamponun kendi x aralığını gösterir, bu yüzden ufuk ve yol çizgisi iki camda aynı yükseklikte.
 */
function street(mode: SkyMode, K: Cfg, h: number, p: LobbyPad = NO_PAD): Buf {
  const key = `${mode}:${K.w}x${h}:${p.l},${p.r}`,
    hit = STREETS.get(key);
  if (hit) return hit;
  // w: sağ uç (dolguyla); x0: sol uç (dolguda negatif). Dolgusuz tampon eskisiyle bayt bayt aynı.
  const P = STREET[mode],
    w = K.w + p.r,
    x0 = -p.l,
    b = new Buf(K.w + p.l + p.r, h, p.l),
    G = h - 22,
    seed = K.w === 320 ? 3 : 7;
  for (let y = 0; y < G; y++)
    for (let x = x0; x < w; x++) {
      const t = (y / (G * 0.95)) * P.sky.length,
        bi = Math.min(P.sky.length - 1, Math.floor(t));
      const col = bi < P.sky.length - 1 && (x + y) % 2 === 0 && t - bi > 0.6 ? P.sky[bi + 1] : P.sky[bi];
      b.dot(x, y, col);
      if (P.stars && y < G * 0.45 && h01(seed, x, y + 500) < 0.025) b.dot(x, y, P.stars);
    }
  if (P.sun) {
    const sx = 20,
      sy = Math.round(G * 0.36);
    for (let y = sy - 5; y <= sy + 5; y++)
      for (let x = sx - 5; x <= sx + 5; x++) {
        const d = (x - sx) ** 2 + (y - sy) ** 2;
        if (d <= 8) b.dot(x, y, P.sun[0]);
        else if (d <= 18) b.dot(x, y, P.sun[1]);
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
  for (let cx = 12, k = 0; cx < w; cx += 52 + Math.floor(h01(seed, k, 9) * 40), k++)
    cloud(cx, 6 + Math.floor(h01(seed, k, 3) * 10), 5 + Math.floor(h01(seed, k, 4) * 4));
  // dolgu: sola doğru aynı kuralla (negatif k), ortadaki gök değişmez
  for (let cx = 12, k = -1; cx > x0 - 10; k--) {
    cx -= 52 + Math.floor(h01(seed, k, 9) * 40);
    cloud(cx, 6 + Math.floor(h01(seed, k, 3) * 10), 5 + Math.floor(h01(seed, k, 4) * 4));
  }
  // uzak siluet (pus tonu, düz; ayrıntısız = uzak)
  const far = (x: number, k: number, bw: number) => {
    const top = Math.round(G * (0.3 + h01(seed, k, 22) * 0.22));
    for (let i = x; i < Math.min(w, x + bw); i++)
      for (let y = top; y < G; y++) b.dot(i, y, i === x ? FAR[mode][1] : FAR[mode][0]);
  };
  for (let x = 0, k = 0; x < w; k++) {
    const bw = 8 + Math.floor(h01(seed, k, 21) * 14);
    far(x, k, bw);
    x += bw + (h01(seed, k, 23) < 0.3 ? 3 : 0);
  }
  for (let x = 0, k = -1; x > x0; k--) {
    const bw = 8 + Math.floor(h01(seed, k, 21) * 14);
    x -= bw + (h01(seed, k, 23) < 0.3 ? 3 : 0);
    far(x, k, bw);
  }
  // karşı binalar: alçak, iki ton, küçük pencere ızgarası (2×2, adım 4×5), zemin katta tente + vitrin
  const shopTop = G - 7;
  const bwOf = (k: number) => 18 + Math.floor(h01(seed, k, 31) * 22);
  const building = (x: number, k: number, bw: number) => {
    const top = Math.round(G * (0.5 + h01(seed, k, 32) * 0.22)),
      tone = (((k % 2) + 2) % 2) as 0 | 1,
      f = P.fac,
      x1 = Math.min(w - 1, x + bw - 1);
    for (let y = top; y < G; y++)
      for (let i = Math.max(x0, x); i <= x1; i++)
        b.dot(i, y, i === x ? f[3 - tone] : i >= x1 ? f[1 - tone] : f[2 - tone]);
    b.hline(Math.max(x0, x), x1, top, f[3]);
    for (let y = top + 3; y + 2 < shopTop - 1; y += 5)
      for (let i = x + 2; i + 1 <= x1 - 2; i += 4) {
        const lit = P.lit > 0 && h01(seed + k, i, y) < P.lit;
        for (let j = 0; j < 2; j++)
          for (let q = 0; q < 2; q++) b.dot(i + q, y + j, lit ? WIN_LIT[j] : j === 0 ? P.win[1] : P.win[0]);
      }
    // gece: dükkânların yarısı açık (vitrin ışığı), kapalılar karanlık cam
    const shopLit = h01(seed, k, 40) < 0.5;
    for (let i = Math.max(x0, x); i <= x1; i++) {
      b.dot(i, shopTop, P.awn[(i >> 1) & 1]);
      b.dot(i, shopTop + 1, f[0]);
      for (let y = shopTop + 2; y < G; y++)
        b.dot(
          i,
          y,
          mode === 'night' && shopLit ? WIN_LIT[(i + y) % 5 === 0 ? 1 : 0] : P.win[(i + y) % 6 === 0 ? 1 : 0],
        );
    }
  };
  for (let x = -2, k = 0; x < w; k++) {
    const bw = bwOf(k);
    building(x, k, bw);
    x += bw;
  }
  for (let x = -2, k = -1; x > x0; k--) {
    const bw = bwOf(k);
    x -= bw;
    building(x, k, bw);
  }
  // karşı kaldırım, yol (kesik orta çizgi), bordür, bu taraf kaldırım
  for (let x = x0; x < w; x++) {
    b.dot(x, G, P.walk[1]);
    b.dot(x, G + 1, P.walk[0]);
    for (let y = G + 2; y < G + 11; y++) b.dot(x, y, y === G + 2 ? P.road[0] : P.road[1]);
    if (((x % 10) + 10) % 10 < 5) b.dot(x, G + 6, P.mark);
    b.dot(x, G + 11, STEEL[2]);
    for (let y = G + 12; y < h; y++)
      b.dot(x, y, (y - G) % 4 === 0 || (x + y * 3) % 11 === 0 ? P.walk[0] : P.walk[1]);
  }
  // sokak lambaları (bu taraf kaldırım)
  for (const lx of K.lamps) {
    const top = G - 20;
    b.vline(lx, top, h - 4, METAL[1]);
    b.vline(lx + 1, top, h - 4, METAL[0]);
    b.hline(lx - 3, lx, top, METAL[1]);
    b.rect(lx - 5, top, 3, 2, P.lamp);
    if (mode === 'night')
      for (const [dx, dy] of [
        [-6, 2],
        [-4, 3],
        [-2, 2],
        [-5, 4],
        [-3, 5],
      ])
        b.dot(lx + dx, top + dy, LAMP_HALO);
  }
  // ağaçlar (bu taraf kaldırım, en önde; taç ışığı sol üst)
  for (const tx of K.trees) {
    const rx = 7,
      ry = 7,
      cy = G - 4;
    for (let y = cy; y <= h - 3; y++) {
      b.dot(tx, y, P.trunk[0]);
      b.dot(tx - 1, y, P.trunk[1]);
    }
    for (let y = cy - ry; y <= cy + ry; y++)
      for (let x = tx - rx; x <= tx + rx; x++) {
        const nx = (x - tx) / rx,
          ny = (y - cy) / ry,
          wob = 0.14 * Math.sin(x * 1.7 + y * 0.9);
        if (nx * nx + ny * ny > 1 + wob) continue;
        const lit = -0.6 * nx - 0.8 * ny + (h01(seed, x, y) - 0.5) * 0.5;
        b.dot(x, y, P.leaf[lit > 0.35 ? 2 : lit > -0.4 ? 1 : 0]);
      }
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
      continue;
    }
    b.dot(x, y, isB ? LED.bangHi : LED.hi);
    if (pitch >= 2) {
      b.dot(x + 1, y, isB ? LED.bang : LED.on);
      b.dot(x, y + 1, isB ? LED.bang : LED.on);
      b.dot(x + 1, y + 1, isB ? LED.bangMid : LED.mid);
    }
  }
}
/** dış çizgi kutusu (yalnız kenar) */
function frame(b: Buf, x: number, y: number, w: number, h: number, col: string) {
  b.hline(x, x + w - 1, y, col);
  b.hline(x, x + w - 1, y + h - 1, col);
  b.vline(x, y, y + h - 1, col);
  b.vline(x + w - 1, y, y + h - 1, col);
}
/** gölge: zemin ailesindeki pikselleri koyulaştır (nesneden önce çizilir; sağ alta düşer) */
function shade(b: Buf, x: number, y: number, w: number, h: number, round = false) {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (round && ((i - (w - 1) / 2) / (w / 2)) ** 2 + ((j - (h - 1) / 2) / (h / 2)) ** 2 > 1) continue;
      const col = b.get(x + i, y + j),
        s = col && SHADE.get(col);
      if (s) b.dot(x + i, y + j, s);
    }
}

/** tavan şeridi + gömme spotlar (biri `fluoOff` döngüsünde söner) */
function ceiling(b: Buf, K: Cfg, off: boolean, p: LobbyPad = NO_PAD) {
  const y = K.top;
  b.hline(-p.l, K.w - 1 + p.r, y, DARK[1]);
  b.hline(-p.l, K.w - 1 + p.r, y + 1, STEEL[0]);
  const step = K.w === 320 ? 40 : 26;
  // spot sırası sanatın x'ine bağlı (i = 1 söner); dolguda iki yana aynı adımla sürer
  for (let i = -Math.ceil((p.l + (step >> 1)) / step); ; i++) {
    const x = (step >> 1) + i * step;
    if (x >= K.w + p.r) break;
    if (x < -p.l - 2) continue;
    const dead = off && i === 1;
    b.hline(x - 2, x + 2, y + 1, dead ? TUBE[2] : TUBE[1]);
    b.hline(x - 1, x + 1, y + 1, dead ? TUBE[2] : TUBE[0]);
  }
}

/**
 * T28b: tavanın üstü (telefonda HUD bandı + dolgu, PC'de dolgu) asma tavan karosu: 16 px adımlı derz, aşağıdan
 * bakış (×0,5 derinlik) 8 px satır, dörtte bir panelde sönük armatür. Siyah (#0e0f16) yok: çevre "pencere çerçevesi"
 * gibi durmasın. Yalnız dolgulu çağrıda; dolgusuz kare bayt bayt eski (koyu bant).
 */
function soffit(b: Buf, K: Cfg, p: LobbyPad) {
  for (let y = -p.t; y < K.top; y++)
    for (let x = -p.l; x < K.w + p.r; x++) {
      const u = ((x % 16) + 16) % 16,
        v = (((K.top - 1 - y) % 8) + 8) % 8;
      // derz koyu, panel orta koyu, her ikinci panelin ortasında sönük armatür (ışık sol üst: üst/sol kenar açık)
      const lamp =
        ((x >> 4) & 1) === 0 && (((K.top - 1 - y) >> 3) & 1) === 1 && u >= 5 && u <= 10 && v >= 3 && v <= 4;
      b.dot(x, y, u === 0 || v === 7 ? DARK[1] : lamp ? TUBE[2] : u === 1 || v === 0 ? STEEL[0] : DARK[2]);
    }
}

/** tam boy cam: sokak tamponu (iki gök arasında sıralı dither), kayıtlar, parıltı "\" (ışık sol üst) */
function glass(b: Buf, K: Cfg, G0: Box, sky: SkyState, side: 'L' | 'R', p: LobbyPad = NO_PAD) {
  // dolgu: sol cam sola, sağ cam sağa uzar (kayıt adımı ve sokak aynı kuralla sürer)
  const G = side === 'L' ? { ...G0, x: G0.x - p.l, w: G0.w + p.l } : { ...G0, w: G0.w + p.r };
  const y0 = G.y + 2,
    h = G.y + G.h - y0,
    from = street(sky.from, K, h, p),
    to = street(sky.to, K, h, p);
  for (let y = 0; y < h; y++)
    for (let x = G.x; x < G.x + G.w; x++) {
      const src = sky.mix >= 1 || bayer(x, y0 + y) < sky.mix ? to : from,
        i = (y * src.w + x + src.ox) * 4,
        di = ((y0 + y + b.oy) * b.w + x + b.ox) * 4;
      b.d[di] = src.d[i];
      b.d[di + 1] = src.d[i + 1];
      b.d[di + 2] = src.d[i + 2];
      b.d[di + 3] = 255;
    }
  // kayıtlar: çekirdekten dışa eşit aralık; çekirdek yanında kalın kasa
  const jamb = side === 'L' ? G0.x + G0.w - 3 : G0.x,
    mulls: number[] = [];
  if (side === 'L') for (let x = jamb - K.mullion; x > G.x + 4; x -= K.mullion) mulls.push(x);
  else for (let x = jamb + K.mullion; x < G.x + G.w - 4; x += K.mullion) mulls.push(x);
  b.rect(jamb, y0, 3, h, STEEL[1]);
  b.vline(jamb, y0, y0 + h - 1, STEEL[2]);
  b.vline(jamb + 2, y0, y0 + h - 1, STEEL[0]);
  for (const m of mulls) {
    b.vline(m, y0, y0 + h - 1, STEEL[2]);
    b.vline(m + 1, y0, y0 + h - 1, STEEL[0]);
  }
  // üst kayıt (vasistas) + alt profil
  const ty = y0 + 7;
  b.hline(G.x, G.x + G.w - 1, ty, STEEL[2]);
  b.hline(G.x, G.x + G.w - 1, ty + 1, STEEL[0]);
  b.hline(G.x, G.x + G.w - 1, G.y + G.h - 2, STEEL[1]);
  b.hline(G.x, G.x + G.w - 1, G.y + G.h - 1, NAVY);
  // her bölmede iki "\" parıltı çizgisi (aynı açı)
  const edges = [...mulls, jamb].sort((a, c2) => a - c2),
    starts =
      side === 'L' ? [G.x, ...edges.slice(0, -1).map((e) => e + 2)] : [jamb + 3, ...mulls.map((m) => m + 2)];
  for (const sx of starts)
    for (let k = 0; k < 6; k++) {
      b.dot(sx + 2 + k, ty + 4 + k, REFL[0]);
      b.dot(sx + 5 + k, ty + 4 + k, REFL[1]);
    }
}

/** asansör çekirdeği: taş kaplama (ışık sol üst), çelik kasa, iki kanat, çağrı düğmesi, pirinç plaka */
function core(b: Buf, K: Cfg, L: LobbyV2Layout, arrowOn: boolean) {
  const C = L.core;
  for (let y = C.y + 2; y < C.y + C.h; y++)
    for (let x = C.x; x < C.x + C.w; x++) {
      const u = x - C.x,
        v = y - C.y;
      let col = u < 2 ? WALL[3] : u >= C.w - 2 ? WALL[0] : v < C.h * 0.4 ? WALL[2] : WALL[1];
      if (v % 12 === 11 || (u % 16 === 15 && u < C.w - 2)) col = WALL[0];
      b.dot(x, y, col);
    }
  b.vline(C.x - 1, C.y + 2, C.y + C.h - 1, NAVY);
  b.vline(C.x + C.w, C.y + 2, C.y + C.h - 1, NAVY);
  // süpürgelik
  b.hline(C.x, C.x + C.w - 1, K.wallY - 2, METAL[2]);
  b.hline(C.x, C.x + C.w - 1, K.wallY - 1, NAVY);
  // kapı kasası + kanatlar
  const D = L.elevator;
  b.box(D.x - 3, D.y - 3, D.w + 6, D.h + 3, STEEL, OUT);
  const half = D.w >> 1;
  for (const s of [0, 1]) {
    const dx = D.x + s * half;
    b.box(dx, D.y, half, D.h, METAL, NAVY);
    for (let j = D.y + 3; j < D.y + D.h - 3; j += 4) b.dot(dx + (s ? 2 : half - 3), j, METAL[2]);
  }
  b.hline(D.x - 3, D.x + D.w + 2, K.wallY - 1, STEEL[3]);
  // çağrı düğmesi paneli (kapının sağı, bel hizası)
  const c2 = K.call;
  b.box(c2.x, c2.y, c2.w, c2.h, STEEL, OUT);
  b.rect(c2.x + 1, c2.y + 2, c2.w - 2, 2, arrowOn ? YEL[2] : YEL[0]);
  b.rect(c2.x + 1, c2.y + c2.h - 4, c2.w - 2, 2, METAL[1]);
  // pirinç slogan plakası (metin sahnede)
  const p = L.plaque;
  b.box(p.x, p.y, p.w, p.h, BRASS, OUT);
}

/** tavandan iki çubukla asılı LED tabela: OF!İŞ + ok + kat (mevcut menü dili) */
function sign(b: Buf, K: Cfg, L: LobbyV2Layout, bang: boolean, floorS: string, arrow: boolean) {
  const g = L.sign;
  for (const rx of [g.x + 10, g.x + g.w - 11]) {
    b.vline(rx, K.top + 2, g.y - 1, METAL[1]);
    b.vline(rx + 1, K.top + 2, g.y - 1, METAL[0]);
  }
  b.box(g.x, g.y, g.w, g.h, DARK, OUT);
  b.rect(g.x + 2, g.y + 2, g.w - 4, g.h - 4, LED.screen);
  const pc = K.w === 320,
    lw = LOGO.cols * K.pitch,
    ar = arrow ? LED.arrowOn : LED.arrowOff;
  if (pc) {
    ledLogo(b, g.x + 5, g.y + 3, K.pitch, bang);
    digits(b, g.x + K.floorAt.x + 4, g.y + K.floorAt.y, '^', ar, 2);
    digits(b, g.x + K.floorAt.x, g.y + K.floorAt.y + 10, floorS, LED.floor, K.floorPitch);
  } else {
    ledLogo(b, g.x + ((g.w - lw) >> 1), g.y + 3, K.pitch, bang);
    digits(b, g.x + K.floorAt.x, g.y + K.floorAt.y, '^', ar, 1);
    digits(b, g.x + K.floorAt.x + 5, g.y + K.floorAt.y, floorS, LED.floor, K.floorPitch);
  }
}

/** zemin: 16 × 8 karo (yatay 1 : derinlik 0,5), derz koyu, karo sol üst köşesi parlak; duvar dibinde yansıma */
function floorTiles(b: Buf, K: Cfg, L: LobbyV2Layout, p: LobbyPad = NO_PAD) {
  for (let y = K.wallY; y < L.h + p.b; y++)
    for (let x = -p.l; x < K.w + p.r; x++) {
      const u = ((x % 16) + 16) % 16,
        v = (y - K.wallY) % 8;
      b.dot(x, y, u === 0 || v === 7 ? FLOOR[0] : u === 1 && v === 0 ? FLOOR[2] : FLOOR[1]);
    }
  // cilalı taş: cam ve çekirdek dibinde iki satır yansıma
  b.hline(-p.l, K.w - 1 + p.r, K.wallY, FLOOR[2]);
  for (let x = -(p.l + (p.l & 1)); x < K.w + p.r; x += 2) b.dot(x, K.wallY + 2, FLOOR[2]);
}

/**
 * Camdan zemine düşen ışık: ışık sol üstten, her zemin pikselinin kaynağı camda (x − derinlik × eğim) noktası;
 * kaynak çekirdeğe ya da kayda denk gelirse gölge. Böylece kayıt gölgeleri ve çekirdeğin gölge bandı aynı
 * açıyla sağa kayar; leke mod uzunluğunda biter, ucu sıralı dither.
 */
function sunlight(b: Buf, K: Cfg, L: LobbyV2Layout, mode: SkyMode, p: LobbyPad = NO_PAD) {
  const P = STREET[mode],
    map = SUNMAP[mode],
    pc = K.w === 320,
    len = Math.round(P.sunLen * (pc ? 0.6 : 0.5)),
    slope = 0.7,
    C = L.core;
  const blocked = (sx: number) => {
    if (sx >= C.x - 3 && sx < C.x + C.w + 3) return true; // çekirdek + kasalar
    const rel = sx < C.x ? C.x - 3 - sx : sx - (C.x + C.w + 3);
    return rel >= 0 && rel % K.mullion > K.mullion - 3;
  };
  for (let y = K.wallY + 1; y < L.h + p.b; y++) {
    const dy = y - K.wallY;
    if (dy > len) break;
    for (let x = -p.l; x < K.w + p.r; x++) {
      const sx = Math.round(x - dy * slope);
      if (sx < -p.l || blocked(sx)) continue;
      if (dy > len - 8 && bayer(x, y) < (dy - (len - 8)) / 8) continue;
      const col = b.get(x, y),
        lit = col && map.get(col);
      if (lit) b.dot(x, y, lit);
    }
  }
}

/** seçili kapıdan asansör eşiğine kesik sarı yol: çizgi boyu dünya uzunluğunda (derinlikte yarıya kısalır) */
function path(b: Buf, x0: number, y0: number, x1: number, y1: number) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  let acc = 0,
    px = x0,
    py = y0;
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n),
      y = Math.round(y0 + ((y1 - y0) * i) / n);
    acc += Math.hypot(x - px, (y - py) / DEPTH);
    px = x;
    py = y;
    if (acc % 16 < 10) {
      b.dot(x, y, YEL[1]);
      b.dot(x + 1, y, YEL[0]);
    }
  }
  // varış oku (eşikte, yukarı)
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [-1, 1],
    [2, 1],
  ])
    b.dot(x1 + dx, y1 + dy, YEL[2]);
}

function chevron(b: Buf, cx: number, y: number, col: string, hi: string) {
  // yukarı bakan ok (asansöre doğru), 7 × 3
  for (let j = 0; j < 3; j++) {
    b.dot(cx - j - 1, y + j, col);
    b.dot(cx - j, y + j, j === 0 ? hi : col);
    b.dot(cx + j, y + j, j === 0 ? hi : col);
    b.dot(cx + j + 1, y + j, col);
  }
}

function mat(b: Buf, M: Box, on: boolean) {
  const t = on ? MAT_SEL : MAT_DIM;
  for (let y = M.y; y < M.y + M.h; y++)
    for (let x = M.x; x < M.x + M.w; x++) b.dot(x, y, (x + y) % 2 === 0 && y > M.y ? t[1] : t[0]);
  if (on) frame(b, M.x, M.y, M.w, M.h, YEL[1]);
  b.hline(M.x + 1, M.x + M.w, M.y + M.h, on ? YEL[0] : NAVY);
}

/** kutu nesnesi: üst yüz (ışık) + ön yüz + dış çizgi; dönüş: üst yüzün ilk satırı */
function solid(b: Buf, S: Solid, top: readonly string[], face: (x: number, y: number) => string) {
  const yT = S.yF - S.h - S.d + 1,
    yFace = S.yF - S.h + 1;
  for (let y = yT; y < yFace; y++)
    for (let x = S.x + 1; x < S.x + S.w - 1; x++)
      b.dot(x, y, y === yT ? top[2] : x === S.x + 1 ? top[2] : y === yFace - 1 ? top[0] : top[1]);
  for (let y = yFace; y <= S.yF; y++)
    for (let x = S.x + 1; x < S.x + S.w - 1; x++) b.dot(x, y, face(x - S.x, y - yFace));
  frame(b, S.x, yT - 1, S.w, S.yF - yT + 3, OUT);
  return yT;
}

function bench(b: Buf, S: Solid) {
  const yT = S.yF - S.h - S.d + 1;
  // sırtlık: oturağın arka kenarında dikey panel
  b.box(S.x + 2, yT - 9, S.w - 4, 9, WOOD, OUT);
  solid(b, S, WOOD, (u, v) =>
    v >= S.h - 3 ? (u % (S.w - 6) < 3 ? METAL[0] : DARK[2]) : v === 0 ? WOOD[3] : WOOD[1],
  );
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

/** danışma: Açık Rıza (bankonun arkasında), banko (taş tezgâh + ahşap ön), kablolu telefon, ziyaretçi defteri, "?" */
function desk(b: Buf, K: Cfg, L: LobbyV2Layout) {
  const cl = lobbyV2Sprite('lobby_clerk_0')!;
  b.blit(cl.px, cl.w, cl.h, L.clerk.x - SPRITE_FOOT.x, L.clerk.y - SPRITE_FOOT.y);
  const S = K.desk,
    pc = K.w === 320,
    seam = pc ? 12 : 9;
  const yT = solid(b, S, STONE_TOP, (u, v) =>
    v >= S.h - 2 ? DARK[2] : u % seam === 0 ? WOOD[0] : v === 0 || u < 3 ? WOOD[3] : WOOD[2],
  );
  // kablolu telefon (sol): koyu gövde, ahize, kıvrık kablo
  const tx = S.x + (pc ? 7 : 4);
  b.box(tx, yT - 2, 7, 4, DARK, OUT);
  b.hline(tx + 1, tx + 5, yT - 3, DARK[2]);
  b.dot(tx, yT - 3, OUT);
  b.dot(tx + 6, yT - 3, OUT);
  for (let k = 0; k < 4; k++) b.dot(tx + 7 + k, yT + 1 + (k % 2), DARK[1]);
  // ziyaretçi defteri (sağ): açık iki sayfa, ortada cilt, kalem
  const bx = S.x + S.w - (pc ? 18 : 14);
  b.box(bx, yT, pc ? 12 : 10, 4, PAPER, OUT);
  b.vline(bx + (pc ? 6 : 5), yT + 1, yT + 2, WOOD[1]);
  b.hline(bx + 2, bx + 4, yT + 2, PAPER[0]);
  b.dot(bx + (pc ? 8 : 7), yT + 1, DARK[2]);
  b.dot(bx + (pc ? 9 : 8), yT + 2, DARK[2]);
  // "?" balonu (mor; dokunma ipucu), kuyruğu danışmanın başına
  const q = L.bubble;
  b.box(q.x, q.y, q.w, q.h, PURPLE, OUT);
  b.rect(q.x + 1, q.y + 1, q.w - 2, q.h - 2, PURPLE[2]);
  b.hline(q.x + 1, q.x + q.w - 2, q.y + 1, PURPLE[3]);
  b.hline(q.x + 1, q.x + q.w - 2, q.y + q.h - 2, PURPLE[1]);
  b.dot(q.x + 1, q.y + q.h, PURPLE[1]);
  b.dot(q.x + 2, q.y + q.h, PURPLE[1]);
  b.dot(q.x, q.y + q.h + 1, PURPLE[1]);
  b.dot(q.x - 1, q.y + q.h + 1, OUT);
  b.dot(q.x + 1, q.y + q.h + 1, OUT);
  b.dot(q.x + 3, q.y + q.h, OUT);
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

/**
 * Turnike bloğu (asansöre dönük): dört pedestal (üst yüz + ön yüz), pedestal başına bir direk, üç bölmeli lento
 * (bölme başına mod plakası), geçit başına iki cam kanat. Kapalı kanat geçide dik durur (cepheden görünür) ve
 * ortada birleşir; açık kanat asansöre doğru 90° döner, pedestalın iç yanında ince şerit olarak görünür.
 * Okuyucu, geçidin sağ pedestalının üst yüzünde (giriş ucu).
 */
function gates(b: Buf, K: Cfg, L: LobbyV2Layout, selI: number, reader: string, open: boolean) {
  const G = K.gate,
    yFace = G.yF - G.hp + 1,
    yT = yFace - G.d,
    yGround = G.yF - (G.d >> 1),
    R = L.row,
    n = L.lanes.length,
    lintelTop = L.lanes[0].gate.y,
    lintelB = lintelTop + G.lintelH - 1,
    lx0 = pedX(R, 0) + 1,
    lx1 = pedX(R, n) + pedW(R, n) - 2;
  // kanatlar (pedestallardan önce: iç kenarları pedestalın altında kalır)
  L.lanes.forEach((l, i) => {
    const on = i === selI,
      x0 = l.gate.x,
      x1 = x0 + R.lw - 1,
      cx = x0 + (R.lw >> 1),
      top = yGround - G.wingH + 1;
    if (open && on) {
      const back = yGround - (R.lw >> 2) - G.wingH;
      for (const x of [x0, x1 - 1])
        for (let y = back; y <= yGround; y++) {
          b.dot(x, y, GLASS[2]);
          b.dot(x + 1, y, GLASS[0]);
        }
      return;
    }
    for (let y = top; y <= yGround; y++)
      for (let x = x0; x <= x1; x++) {
        if (x === cx) continue; // iki kanadın buluştuğu boşluk
        let col: string | null;
        if (y === top) col = on ? GREEN[2] : GLASS[3];
        else if (y === yGround) col = GLASS[0];
        else if (x === cx - 1 || x === cx + 1) col = GLASS[3];
        else col = (x + y) % 2 === 0 ? GLASS[1] : null; // yarı saydam: arkası görünür
        if (col) b.dot(x, y, col);
      }
    // parıltı "\" (her kanatta)
    for (const sx of [x0 + 2, cx + 3]) for (let k = 0; k < 4; k++) b.dot(sx + k, top + 3 + k, GLASS[3]);
  });
  // pedestallar
  for (let i = 0; i <= n; i++) {
    const x = pedX(R, i),
      w = pedW(R, i);
    for (let y = yT; y < yFace; y++)
      for (let xx = x + 1; xx < x + w - 1; xx++)
        b.dot(xx, y, y === yT ? STEEL[3] : xx === x + 1 ? STEEL[3] : STEEL[2]);
    b.hline(x + 1, x + w - 2, yFace, STEEL[0]);
    for (let y = yFace + 1; y <= G.yF; y++)
      for (let xx = x + 1; xx < x + w - 1; xx++)
        b.dot(
          xx,
          y,
          y >= G.yF - 1 ? METAL[0] : xx === x + 1 ? STEEL[2] : xx === x + w - 2 ? STEEL[0] : STEEL[1],
        );
    frame(b, x, yT - 1, w, G.yF - yT + 3, OUT);
    // direk: pedestal ortasından lentoya
    const px = x + (w >> 1) - 1;
    for (let y = lintelB + 1; y < yT - 1; y++) {
      b.dot(px - 1, y, OUT);
      b.dot(px, y, STEEL[3]);
      b.dot(px + 1, y, STEEL[1]);
      b.dot(px + 2, y, OUT);
    }
    // okuyucu (geçidin sağ pedestalında, üst yüzün önü; geniş kabinde geçide bakan ucunda, pedestal boyu)
    if (i > 0) {
      const lit = i - 1 === selI,
        rw = R.ped;
      b.rect(x + 1, yFace - 3, rw - 2, 3, DARK[1]);
      b.hline(x + 1, x + rw - 2, yFace - 4, OUT);
      b.hline(x + 2, x + rw - 3, yFace - 2, lit ? reader : READER_OFF);
    }
  }
  // lento: üç bölme, bölme başına plaka (mod adı sahnede); seçili bölmede mod renginde alt şerit
  b.rect(lx0, lintelTop, lx1 - lx0 + 1, G.lintelH, DARK[1]);
  b.hline(lx0, lx1, lintelTop, DARK[2]);
  frame(b, lx0 - 1, lintelTop - 1, lx1 - lx0 + 3, G.lintelH + 2, OUT);
  for (let i = 1; i < n; i++) {
    const px = pedX(R, i) + (pedW(R, i) >> 1) - 1;
    b.vline(px, lintelTop, lintelB, STEEL[1]);
    b.vline(px + 1, lintelTop, lintelB, STEEL[0]);
  }
  L.lanes.forEach((l, i) => {
    const P = l.plate;
    b.rect(P.x, P.y, P.w, P.h, DARK[0]);
    b.hline(P.x, P.x + P.w - 1, P.y + P.h - 1, i === selI ? LANE_COL[l.mode] : PLATE_OFF);
  });
}

// ---------------------------------------------------------------- kare
export interface LobbyV2State {
  sel: MenuMode;
  sky: SkyState;
  /** menü açılalı geçen sn (LED, okuyucu nabzı, spot; `menuLoops` ile aynı döngüler) */
  t: number;
  /** seçili geçidin kanatları açık (BAŞLA anı; varsayılan kapalı) */
  open?: boolean;
}
export interface LobbyV2Frame {
  w: number;
  h: number;
  layout: LobbyV2Layout;
  /** arka katman (opak, her şey dahil) */
  back: Uint8ClampedArray;
  /** ön katman: yalnız turnike bloğu (şeffaf zemin); `gateY` kuralıyla karakterlerin arasına */
  front: Uint8ClampedArray;
  /**
   * T28b kenar dolgusu: `back` ve `front` tamponu (w + l + r) × (h + t + b), sanat (0, 0) tamponda (l, t). T29: turnike
   * sırası dolguya taşabildiği için ön katman da dolgulu (dolgusuz çağrıda w × h).
   */
  pad: LobbyPad;
  backW: number;
  backH: number;
}

/**
 * Bir kare (saf). `h` yalnız telefon için: SE (×2) alt uzatması (zemin aşağı uzar; sahne aynı, kart/CTA kayar).
 * `row` turnike sırası (T29, `gateRow`; yoksa bugünkü üç turnike). Aynı (kind, state, h, pad, row) → bayt bayt aynı kare.
 */
export function lobbyV2Art(
  kind: LobbyKind,
  st: LobbyV2State,
  h?: number,
  pad?: LobbyPad,
  row?: GateRow,
): LobbyV2Frame {
  const K = CFG[kind],
    H = kind === 'phone' && h && h > K.h ? h : K.h,
    L = lobbyV2Layout(kind, H, row),
    R = L.row,
    lo = menuLoops(st.t, kind),
    p = padOf(pad),
    b = new Buf(K.w + p.l + p.r, H + p.t + p.b, p.l, p.t),
    f = new Buf(K.w + p.l + p.r, H + p.t + p.b, p.l, p.t),
    selI = Math.max(0, R.modes.indexOf(st.sel)),
    mode = st.sky.mix >= 0.5 ? st.sky.to : st.sky.from,
    reader = GREEN[lo.reader],
    G = K.gate;
  if (pad) soffit(b, K, p);
  else if (K.top > 0) b.rect(0, 0, K.w, K.top, DARK[0]);
  glass(b, K, L.glassL, st.sky, 'L', p);
  glass(b, K, L.glassR, st.sky, 'R', p);
  core(b, K, L, lo.arrow);
  ceiling(b, K, lo.fluoOff, p);
  sign(b, K, L, lo.bang, lo.floor, lo.arrow);
  floorTiles(b, K, L, p);
  // sıralar: paspas, ok, yol (zemin boyası) → güneş → gölgeler → nesneler
  L.lanes.forEach((l, i) => mat(b, l.mat, i === selI));
  L.lanes.forEach((l, i) =>
    chevron(
      b,
      l.gate.x + (R.lw >> 1),
      G.yF - 2,
      i === selI ? YEL[1] : YEL_DIM[0],
      i === selI ? YEL[2] : YEL_DIM[1],
    ),
  );
  const sl = L.lanes[selI];
  path(b, sl.gate.x + (R.lw >> 1) - 1, G.yF - G.d - 2, L.elevator.x + (L.elevator.w >> 1) - 1, K.wallY + 2);
  sunlight(b, K, L, mode, p);
  // gölgeler: sağ alta (ışık sol üst)
  for (let i = 0; i <= L.lanes.length; i++) shade(b, pedX(R, i) + pedW(R, i), G.yF - G.d + 1, 3, G.d + 2);
  shade(b, K.desk.x + K.desk.w, K.desk.yF - K.desk.d + 1, 4, K.desk.d + 2);
  shade(b, K.desk.x + 3, K.desk.yF + 2, K.desk.w, 2);
  shade(b, K.bench.x + K.bench.w, K.bench.yF - K.bench.d - 2, 3, K.bench.d + 4);
  shade(b, K.bench.x + 3, K.bench.yF + 2, K.bench.w, 2);
  for (const p of K.plants) shade(b, p.x + 2, p.y + 7, 10, 3, true);
  for (const l of L.lanes) for (const ft of l.feet) shade(b, ft.x - 6, ft.y, 15, 4, true);
  bench(b, K.bench);
  for (const p of K.plants) plant(b, p.x, p.y);
  desk(b, K, L);
  for (const t of [b, f]) gates(t, K, L, selI, reader, !!st.open);
  return { w: K.w, h: H, layout: L, back: b.d, front: f.d, pad: p, backW: b.w, backH: b.h };
}

/** Palet: bu modülün çizebileceği tüm renkler (küçük harf `#rrggbb`). Sprite'lar ve sahne bundan çıkmaz. */
export const LOBBY_V2_PALETTE: readonly string[] = [...PAL];
export { MODE_SKY };
