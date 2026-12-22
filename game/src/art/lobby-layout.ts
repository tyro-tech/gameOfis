/**
 * Plaza lobisi yerleşimi (Cenk 2026-12-14: "asansörün iki yanı cam ve manzara olsun. turnike geçişi asansörün karşısında
 * olsun asansörün sağında danışma olsun"; ışık ve çizim v3, 2026-12-22). Saf: Phaser ve DOM yok; ölçüler sanat pikseli
 * (PC 320×180, telefon 130×282, tam sayı ölçekte büyür). Ekrana çeviren `ui/lobby-place.ts`, çizen `art/lobby-art.ts`.
 *
 * Arka duvarda ortada asansör çekirdeği, iki yanında boydan cam; danışma asansörün sağında, bekleme koltuğu solunda; ön
 * planda asansöre dönük turnike sırası (sayısı veriden). Zemin tek kaçış noktasına hafifçe kapanır, figür boyu değişmez.
 */
import { LANE_MODES } from '../ui/menu-art';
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

// ---------------------------------------------------------------- yerleşim
/**
 * T28b kenar dolgusu (Cenk 2026-12-18: "çevresi siyah ekran kalın pencere gibi"), sanat pikseli: arka katman sanatın
 * solunda/sağında/üstünde/altında bu kadar uzar. Yerleşim ve perspektif aynı; yalnız arka plan sürer: şehir, kayıtlar,
 * zemin ve ışık yatayda, zemin aşağı, cam cephe yukarı.
 */
export interface LobbyPad {
  l: number;
  r: number;
  t: number;
  b: number;
}
export const NO_PAD: LobbyPad = { l: 0, r: 0, t: 0, b: 0 };
/** dolgu tam sayı ve ≥ 0 (NaN/negatif → 0) */
export const padOf = (p?: LobbyPad): LobbyPad =>
  p
    ? {
        l: Math.max(0, Math.floor(p.l) || 0),
        r: Math.max(0, Math.floor(p.r) || 0),
        t: Math.max(0, Math.floor(p.t) || 0),
        b: Math.max(0, Math.floor(p.b) || 0),
      }
    : NO_PAD;
/** saha figürünün sanat pikseli boyu (ayaktan tepeye); ölçek bunun üstüne kurulu */
export const HERO_H = 37;
/** ayak noktası figürün son satırından bu kadar yukarıda; gölge payıyla kart bunun altında başlar */
export const FOOT_ROOM = 3;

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
  /** kahramanın ayak noktası (geçidin ortası) */
  feet: Pt[];
  /** yanında bekleyen ziyaretçinin ayak noktası (yarım adım geride; PC'de geçit dar, sıranın dışında) */
  mate: Pt;
}
export interface LobbyLayout {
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
  /** asansör çekirdeği, kapı, OF!İŞ panosu, kapı üstündeki kat göstergesi */
  core: Box;
  elevator: Box;
  sign: Box;
  lift: Box;
  /** kapıların ön kenarı (zemin y'si): ayağı bunun kuzeyinde olan karakter `front`'tan önce çizilir */
  gateY: number;
  /** turnike sırası (T29: sayı veriden, genişlik ekrana göre) */
  row: GateRow;
  lanes: LaneLayout[];
  /** danışma bankosu (ekrandaki kutusu), danışmanın bel noktası, "?" balonu, dokunma kutusu */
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
export interface LobbyCfg {
  w: number;
  h: number;
  top: number;
  wallY: number;
  core: { x: number; w: number };
  door: Box;
  /** kapının üstündeki kat göstergesi */
  lift: Box;
  call: Box;
  sign: Box;
  /** turnike bloğu: ilk pedestal x, pedestal ve geçit genişliği */
  x0: number;
  ped: number;
  lw: number;
  /** lintelH: plaka şeridi (plaka içi 8 sanat px: SE ×2 = 16) */
  gate: { yF: number; d: number; hp: number; wingH: number; postH: number; lintelH: number };
  feetY: number;
  desk: Solid;
  sofa: Solid;
  /** saksı ayakları (zemin noktası, orta) */
  plants: Pt[];
  /** cam kaydı aralığı ve yatay kayıt satırı */
  mullion: number;
  transom: number;
  /** sarkan ışık tüpleri: x ve alt uç */
  tubes: Pt[];
}
export const LOBBY_CFG: Readonly<Record<LobbyKind, LobbyCfg>> = {
  pc: {
    w: 320,
    h: 180,
    top: 0,
    wallY: 90,
    core: { x: 116, w: 88 },
    door: { x: 142, y: 44, w: 36, h: 46 },
    lift: { x: 149, y: 34, w: 22, h: 7 },
    call: { x: 186, y: 66, w: 5, h: 10 },
    sign: { x: 124, y: 4, w: 72, h: 27 },
    x0: 112,
    ped: 6,
    lw: 24,
    gate: { yF: 138, d: 10, hp: 16, wingH: 17, postH: 28, lintelH: 11 },
    feetY: 155,
    desk: { x: 214, w: 58, yF: 118, d: 7, h: 15 },
    sofa: { x: 34, w: 58, yF: 116, d: 7, h: 9 },
    plants: [
      { x: 14, y: 118 },
      { x: 104, y: 98 },
      { x: 290, y: 118 },
    ],
    mullion: 28,
    transom: 34,
    tubes: [
      { x: 22, y: 26 },
      { x: 32, y: 40 },
      { x: 42, y: 20 },
      { x: 52, y: 33 },
      { x: 92, y: 24 },
      { x: 102, y: 36 },
      { x: 216, y: 38 },
      { x: 226, y: 27 },
      { x: 280, y: 34 },
      { x: 290, y: 46 },
      { x: 300, y: 29 },
    ],
  },
  phone: {
    w: 130,
    h: 282,
    top: 34,
    wallY: 122,
    core: { x: 38, w: 54 },
    door: { x: 49, y: 77, w: 32, h: 45 },
    lift: { x: 54, y: 67, w: 22, h: 7 },
    call: { x: 85, y: 98, w: 5, h: 10 },
    sign: { x: 29, y: 36, w: 72, h: 27 },
    x0: 22,
    ped: 5,
    lw: 22,
    gate: { yF: 192, d: 10, hp: 15, wingH: 16, postH: 27, lintelH: 11 },
    feetY: 214,
    desk: { x: 92, w: 38, yF: 150, d: 6, h: 14 },
    sofa: { x: 2, w: 34, yF: 148, d: 6, h: 8 },
    plants: [{ x: 28, y: 131 }],
    mullion: 19,
    transom: 58,
    tubes: [
      { x: 7, y: 66 },
      { x: 13, y: 50 },
      { x: 26, y: 78 },
      { x: 105, y: 74 },
      { x: 118, y: 50 },
      { x: 124, y: 64 },
    ],
  },
};
/** geçit `i`nin sol x'i; pedestal `i`nin x'i ve genişliği (iç pedestallar `gap` kadar geniş: ortak kabin) */
export const laneX = (R: GateRow, i: number) => R.x0 + R.ped + i * (R.lw + R.ped + R.gap);
export const pedW = (R: GateRow, i: number) => R.ped + (i > 0 && i < R.modes.length ? R.gap : 0);
export const pedX = (R: GateRow, i: number) => (i === 0 ? R.x0 : laneX(R, i - 1) + R.lw);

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
  const K = LOBBY_CFG[kind],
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
/** danışman bankonun arkasında: bel çizgisi (tezgâhın arka kenarı) */
const clerkWaist = (K: LobbyCfg) => K.desk.yF - K.desk.d - K.desk.h + 2;

function layoutOf(kind: LobbyKind, H?: number, row?: GateRow): LobbyLayout {
  const K = LOBBY_CFG[kind],
    R = row ?? gateRow(kind),
    pc = kind === 'pc',
    h = H ?? K.h,
    G = K.gate,
    lintelTop = G.yF - G.postH - G.lintelH,
    glassH = K.wallY;
  const lanes: LaneLayout[] = R.modes.map((mode, i) => {
    const x = laneX(R, i);
    return {
      mode,
      tap: { x: x - 3, y: lintelTop, w: R.lw + 6, h: K.feetY + 4 - lintelTop },
      plate: { x: x + 1, y: lintelTop + 1, w: R.lw - 2, h: G.lintelH - 2 },
      gate: { x, y: lintelTop, w: R.lw, h: G.yF - lintelTop + 1 },
      mat: { x: x - 1, y: G.yF + 3, w: R.lw + 2, h: K.feetY + 5 - (G.yF + 3) },
      feet: [{ x: x + (R.lw >> 1), y: K.feetY }],
      mate: pc
        ? { x: i * 2 < R.modes.length - 1 ? x - 14 : x + R.lw + 13, y: K.feetY - 2 }
        : { x: x + (R.lw >> 1) - 18, y: K.feetY - 4 },
    };
  });
  const D = K.desk,
    cf = clerkWaist(K),
    cx = D.x + (D.w >> 1) + (pc ? 2 : -1),
    bub = pc ? { x: cx + 13, y: cf - 42, w: 12, h: 11 } : { x: cx + 8, y: cf - 45, w: 11, h: 10 };
  return {
    kind,
    w: K.w,
    h,
    top: K.top,
    wallY: K.wallY,
    glassL: { x: 0, y: 0, w: K.core.x, h: glassH },
    glassR: { x: K.core.x + K.core.w, y: 0, w: K.w - K.core.x - K.core.w, h: glassH },
    core: { x: K.core.x, y: 0, w: K.core.w, h: glassH },
    elevator: { ...K.door },
    sign: { ...K.sign },
    lift: { ...K.lift },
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
          card: { x: 8, y: 160, w: 178, h: 18 },
          cta: { x: 192, y: 160, w: 124, h: 18 },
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
/** İki tuval (boylar değişmez): PC 320×180 (×4), telefon 130×282 (×3; SE ×2'de `lobbyArt(.., h)` ile alt uzatma). */
export const LOBBY_LAYOUT: Readonly<Record<LobbyKind, LobbyLayout>> = {
  pc: layoutOf('pc'),
  phone: layoutOf('phone'),
};
/** Yerleşim (kare çizmeden): telefonda `h` alt uzatma, `row` turnike sırası (T29; yoksa bugünkü sıra). */
export function lobbyLayout(kind: LobbyKind, h?: number, row?: GateRow): LobbyLayout {
  const K = LOBBY_CFG[kind],
    H = kind === 'phone' && h && h > K.h ? h : K.h;
  return H === K.h && !row ? LOBBY_LAYOUT[kind] : layoutOf(kind, H, row);
}
