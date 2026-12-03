/**
 * Düzen sistemi (docs/ux/layout-system.md, FB1; referans hesap `docs/ux/playtests/2026-12-03-layout/mock.html`
 * `computeLayout`). Saf çekirdek: ekran ölçüsü (CSS px) + DPR + güvenli alan + girdi modu → profil, arayüz ölçeği
 * (`s`, uiScale), mantıksal boyut, HUD bölgeleri, terfi kartı yerleşimi, Title bölgeleri, tek kolon, dünya zoom'u.
 * Sahneler piksel değil bölge okur. Tarayıcıya dokunmaz (birim testli: `layout.test.ts`); platform kabuğu
 * `platform/layout-host.ts`.
 *
 * Birimler: girdi CSS px; çıktı **mantıksal px** (= CSS px / s), dünya zoom'u ve görüş cihaz pikseli / dünya birimi.
 */

export type Profile = 'PHONE' | 'TABLET' | 'DESKTOP';
export type InputMode = 'touch' | 'mouse';
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Insets {
  t: number;
  b: number;
  l: number;
  r: number;
}

/** 4/8 ızgarası (§2.4) */
export const SP = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64 } as const;
/** tip ölçeği (§2.5), mantıksal px */
export const TYPE = {
  cap: 12,
  body: 14,
  ui: 16,
  title: 20,
  h2: 24,
  px16: 16,
  px24: 24,
  px32: 32,
  px48: 48,
} as const;
/** dokunmatik basılabilir en küçük kenar (mantıksal px) */
export const TOUCH_MIN = 44;
/** profil eşiği histerezisi (CSS px, §2.1) */
export const HYST = 32;
/** uiScale adayları (§2.3); `DPR × s` tam sayı olanlar geçerli */
export const SCALES = [1, 1.5, 2, 3, 4, 5, 6] as const;
/** ultrawide: arayüz sahnesi en çok H × bu (21:9) */
export const STAGE_ASPECT = 2.33;
/** dünya görüş alanı hedefi (birim², §8) ve histerezis payı */
export const VIEW_AREA = 200_000,
  ZOOM_HYST = 0.15;
/** telefon/tablet HUD şeridi (çentik hariç): ultili / ultisiz */
export const STRIP_H = 112,
  STRIP_H_NO_ULTI = 96;

export interface LayoutInput {
  cssW: number;
  cssH: number;
  dpr: number;
  /** güvenli alan, CSS px (platform/safearea.ts) */
  safe: Insets;
  input: InputMode;
  /** histerezis için önceki düzen (profil, dünya zoom'u) */
  prev?: Pick<Layout, 'profile' | 'world'>;
}

export interface UltiPlace {
  cx: number;
  cy: number;
  /** görsel çap */
  d: number;
  /** kare dokunma alanının kenarı */
  hit: number;
  /** ulti çubuğu satırı (yalnız şerit HUD'da) */
  bar?: Rect;
  /** tuş kapağı ("E") gösterilsin mi (fare modu) */
  key: boolean;
  /** dikey yer: alt köşe ya da orta (PC fare) */
  at: 'bottom' | 'middle';
}

export interface HudRegions {
  kind: 'strip' | 'corners';
  /** yalnız PHONE/TABLET: şerit yüksekliği (güvenli alan dahil), ultisiz persona için ayrı */
  strip?: { h: number; hNoUlti: number };
  /** A kümesi (masaüstü) ya da portre kutusu (şerit) */
  identity: Rect;
  /** portre kutusu (kimlik içinde) */
  portrait: Rect;
  clock: Rect;
  ticket: Rect;
  pause: Rect;
  /** masaüstü: mola altındaki "Esc" kapağı */
  esc: Rect | null;
  hp: Rect;
  xp: Rect;
  ulti: UltiPlace;
  toast: Rect;
  hint: Rect;
  chips: Rect;
  /** tuş ipuçları satırı (yalnız masaüstü + fare); sağa yaslı */
  keys: Rect | null;
  /** boss oku / ekran dışı işaret için yasak bölgeler */
  forbidden: Rect[];
}

export interface CardsLayout {
  kind: 'stack' | 'row';
  cardW: number;
  /** satır düzeninde kart yüksekliği; yığında en az yükseklik */
  cardH: number;
  gap: number;
  /** kart dikdörtgenleri (yığında alta yaslı, sabit yükseklikle; gerçek yükseklik içerikle değişebilir) */
  cards: Rect[];
  title: Rect;
  sub: Rect;
  /** telefonda "Basılı tut: ayrıntı" satırı; PC'de eylem satırı yeri (eski renk anahtarı kalktı) */
  legend: Rect;
  /** eylem satırı(ları): PC tek satır 3 düğme, telefon 2 satır */
  actions: Rect;
  keys: Rect | null;
  /** yığında kart bloğunun inebileceği en alt y */
  bottom: number;
  titleSize: number;
  subSize: number;
}

export interface TitleRegions {
  kind: 'column' | 'split';
  /** split: sol sahne (hero + kadro şeridi) */
  stage: Rect;
  /** split: sağ panel (ad, alıntı, düğmeler); column: tek kolon */
  panel: Rect;
  /** hero kartı mantıksal ölçeği (160×90 sanatın katı; `s` ile çarpınca tam sayı cihaz pikseli) */
  heroK: number;
  keys: Rect | null;
}

/**
 * Özlük / Sicil masaüstü ızgarası (§6.2): içerik `min(W − 2m, 720)` ortalı, iki sütun (aralık 16, sütun ≥ 288; sığmazsa
 * tek sütun). Altta düğme sağ sütunun altında (44), tuş ipuçları sol sütunda (yalnız fare). Telefon/tablette `null`:
 * sahneler bugünkü tek kolonla çizer.
 */
export interface SheetGrid {
  x: number;
  w: number;
  cols: 1 | 2;
  colW: number;
  gap: number;
  /** üst kenar (m + güvenli alan) */
  top: number;
  /** alt satır: düğme ve tuş ipuçları */
  btn: Rect;
  keys: Rect | null;
}
export const SHEET_MAX = 720,
  SHEET_GAP = 16,
  SHEET_COL_MIN = 288;

/** Ayarlar paneli iki sütunda en çok bu genişlik (mantıksal px) */
export const SETTINGS_COLS2_W = 664;
/**
 * Ayarlar satır sütun sayısı (saf; `ui/settings-panel.ts`): tek sütunlu panel (başlık 52 + sekme 36 + 14 + satır × 54
 * + alt 70) ekrana 8 px payla sığmıyorsa ve iki sütun (her biri ≥ 300) yan yana sığıyorsa 2. Telefon hep 1.
 */
export function settingsCols(W: number, H: number, maxRows: number): 1 | 2 {
  const ph1 = 52 + 36 + 14 + maxRows * 54 + 70;
  return ph1 > H - 16 && Math.min(SETTINGS_COLS2_W, W - 32) >= 2 * 300 + 32 && maxRows > 1 ? 2 : 1;
}

export interface WorldView {
  /** tam sayı cihaz pikseli / dünya birimi */
  zoom: number;
  viewW: number;
  viewH: number;
  /** kamera merkezinin oyuncuya göre dikey kayması (mantıksal px; negatif = oyuncu ekran merkezinin altında) */
  followOffsetY: number;
}

export interface Layout {
  profile: Profile;
  compact: boolean;
  input: InputMode;
  /** uiScale; `dpr × s` tam sayı (bulunamazsa 1) */
  s: number;
  dpr: number;
  /** mantıksal boyut */
  W: number;
  H: number;
  safe: Insets;
  /** kenar boşluğu token'ı */
  m: number;
  edge: Insets;
  /** ultrawide'da ortalı en çok H·2,33 genişlik; aksi hâlde tüm ekran */
  stage: Rect;
  hud: HudRegions;
  cards: (n: number) => CardsLayout;
  title: TitleRegions;
  column: (max: number) => Rect;
  /** Özlük/Sicil ızgarası (yalnız DESKTOP; aksi hâlde null) */
  sheet: SheetGrid | null;
  world: WorldView;
}

const intDev = (dpr: number, s: number) => Math.abs(dpr * s - Math.round(dpr * s)) < 1e-6;

function rawProfile(w: number, h: number): Profile {
  if (Math.min(w, h) < 600) return 'PHONE';
  if (h > w && w <= 1100) return 'TABLET';
  return 'DESKTOP';
}

/**
 * Profil (§2.1). `prev` verilirse ±HYST CSS px histerezis: önceki profilden çıkmak için ölçü eşiği 32 px aşmalı
 * (pencere kenarını sürüklerken titreme yok).
 */
export function pickProfile(w: number, h: number, prev?: Profile): Profile {
  const p = rawProfile(w, h);
  if (!prev || p === prev) return p;
  for (const dw of [-HYST, 0, HYST])
    for (const dh of [-HYST, 0, HYST]) if (rawProfile(w + dw, h + dh) === prev) return prev;
  return p;
}

/** uiScale (§2.3). Tablo dışı DPR'de (Windows %125 vb.) `n / dpr` adaylarına düşer: yazılar yine keskin. */
export function pickScale(p: Profile, w: number, h: number, dpr: number): number {
  if (p === 'PHONE') return 1;
  const pick = (ok: number[]) => {
    if (p === 'TABLET') {
      const c = ok.filter((s) => w / s >= 480 && h / s >= 720);
      return c.length ? Math.max(...c) : 0;
    }
    const c = ok.filter((s) => w / s >= 640 && h / s >= 360);
    if (!c.length) return 0;
    c.sort((a, b) => Math.abs(h / a - 540) - Math.abs(h / b - 540) || b - a);
    return c[0];
  };
  const std = pick(SCALES.filter((s) => intDev(dpr, s)));
  if (std) return std;
  if (!intDev(dpr, 1)) {
    const alt: number[] = [];
    for (let n = 1; n <= 12; n++) alt.push(n / dpr);
    const s = pick(alt.filter((s) => s >= 1));
    if (s) return s;
  }
  return 1;
}

/**
 * Dünya zoom'u (§8): görüş alanını hedefler. `wd/hd` cihaz pikseli. Geçerli: dikeyde dar kenar ≥ 240, yatayda
 * yükseklik ≥ 320, uzun kenar ≥ 360; seçim alanı 200 bin birim²'ye en yakın (log). `prev` geçerliyse ve alanı yeni
 * adayınkinin %15'i içindeyse kalır.
 */
export function worldZoom(wd: number, hd: number, portrait: boolean, prev?: number): number {
  const ok = (z: number) => {
    const vw = wd / z,
      vh = hd / z;
    return (portrait ? vw >= 240 : vh >= 320) && Math.max(vw, vh) >= 360;
  };
  const area = (z: number) => (wd / z) * (hd / z);
  let best = 0,
    bd = Infinity;
  for (let z = 1; z <= 10; z++) {
    if (!ok(z)) continue;
    const d = Math.abs(Math.log(area(z) / VIEW_AREA));
    if (d < bd) {
      bd = d;
      best = z;
    }
  }
  if (!best) return 1;
  if (prev && prev !== best && prev >= 1 && prev <= 10 && ok(prev)) {
    const r = area(prev) / area(best);
    if (Math.abs(r - 1) <= ZOOM_HYST) return prev;
  }
  return best;
}

const R = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
const rnd = Math.round;

function hudStrip(
  W: number,
  H: number,
  m: number,
  safe: Insets,
  profile: Profile,
  compact: boolean,
): HudRegions {
  const y0 = safe.t,
    tab = profile === 'TABLET',
    d = tab ? 72 : 64,
    hit = tab ? 88 : compact ? 72 : 80;
  const pause = R(W - m - 44, y0 + 8, 44, 44),
    stripH = y0 + STRIP_H;
  const ulti: UltiPlace = {
    d,
    hit,
    cx: rnd(safe.l + 16 + d / 2),
    cy: rnd(H - safe.b - 20 - d / 2),
    bar: R(m + 74, y0 + 100, W - m - (m + 74), 8),
    key: false,
    at: 'bottom',
  };
  const hw = Math.min(W, 480) - 32;
  return {
    kind: 'strip',
    strip: { h: stripH, hNoUlti: y0 + STRIP_H_NO_ULTI },
    identity: R(m, y0 + 8, pause.x - 12 - m, 44),
    portrait: R(m, y0 + 8, 44, 44),
    clock: R(pause.x - 12 - 88, y0 + 6, 88, 48),
    ticket: R(W - m - 76, y0 + 56, 76, 16),
    pause,
    esc: null,
    hp: R(m, y0 + 56, rnd(W * 0.56) - m, 16),
    xp: R(m, y0 + 76, W - 2 * m, 16),
    ulti,
    toast: R(rnd(W / 2 - hw / 2), stripH + 12, hw, 36),
    hint: R(rnd(W / 2 - hw / 2), rnd(H - safe.b - 140 - 18), hw, 36),
    chips: R(m, stripH + 6, W - 2 * m, 24),
    keys: null,
    forbidden: [R(0, 0, W, stripH + 2), R(ulti.cx - hit / 2, ulti.cy - hit / 2, hit, hit)],
  };
}

function hudCorners(W: number, H: number, edge: Insets, compact: boolean, input: InputMode): HudRegions {
  // dar yatay ekran (iPad yatay 787): standart küme saate değiyorsa küme ve saat kompakt ölçüde
  const tight = compact || W < 2 * (edge.l + 304 + 8) + 136;
  const cl = tight
      ? { w: 256, h: 64, pt: 48, pad: 8, hp: 16, xp: 14, rows: [4, 22, 42] }
      : { w: 304, h: 80, pt: 64, pad: 8, hp: 20, xp: 20, rows: [6, 26, 50] },
    clock = tight ? { w: 104, h: 56 } : { w: 136, h: 56 },
    chip = compact ? { w: 72, h: 28 } : { w: 80, h: 32 },
    P = 44,
    touch = input === 'touch',
    d = touch ? 72 : compact ? 64 : 80;
  // en dar (640 mantıksal): küme saate 8 px kalana dek daralır (ad kısalır, çubuklar kısalır)
  cl.w = Math.min(cl.w, Math.floor(W / 2 - clock.w / 2 - 8 - edge.l));
  const A = R(edge.l, edge.t, cl.w, cl.h),
    stackX = A.x + cl.pad + cl.pt + 12,
    stackW = A.x + A.w - cl.pad - stackX;
  const pause = R(W - edge.r - P, edge.t, P, P),
    ticket = R(pause.x - 8 - chip.w, edge.t + rnd((P - chip.h) / 2), chip.w, chip.h);
  const ulti: UltiPlace = touch
    ? { d, hit: 88, cx: edge.l + d / 2, cy: rnd(H - edge.b - d / 2), key: false, at: 'bottom' }
    : { d, hit: d + 16, cx: edge.l + d / 2, cy: rnd(H / 2), key: true, at: 'middle' };
  const clockR = R(rnd(W / 2 - clock.w / 2), edge.t, clock.w, clock.h),
    tw = Math.min(480, W - edge.l - edge.r);
  const keys = touch ? null : R(W - edge.r - 400, H - edge.b - 20, 400, 20);
  const uh = ulti.hit + (ulti.key ? 8 + 20 + 4 + 16 : 0);
  return {
    kind: 'corners',
    identity: A,
    portrait: R(A.x + cl.pad, A.y + cl.pad, cl.pt, cl.pt),
    clock: clockR,
    ticket,
    pause,
    esc: touch ? null : R(W - edge.r - P / 2 - 16, edge.t + P + 4, 32, 20),
    hp: R(stackX, A.y + cl.rows[1], stackW, cl.hp),
    xp: R(stackX, A.y + cl.rows[2], stackW, cl.xp),
    ulti,
    // bildirim A + F bandının altında (şartnamedeki edge.t + 64, A kümesiyle kesişiyordu: §10 test 4)
    toast: R(rnd(W / 2 - tw / 2), edge.t + cl.h + 8 + 24 + 8, tw, 36),
    hint: R(rnd(W / 2 - tw / 2), H - edge.b - 20 - 8 - 36, tw, 36),
    chips: R(edge.l, edge.t + cl.h + 8, cl.w, 24),
    keys,
    forbidden: [
      A,
      clockR,
      R(ticket.x, edge.t, W - edge.r - ticket.x, P + (touch ? 0 : 24)),
      R(ulti.cx - ulti.hit / 2, ulti.cy - ulti.hit / 2, ulti.hit, uh),
    ],
  };
}

/** Saf düzen hesabı: aynı girdi → aynı çıktı. */
export function computeLayout(i: LayoutInput): Layout {
  const { cssW, cssH, dpr, input } = i;
  const profile = pickProfile(cssW, cssH, i.prev?.profile),
    s = pickScale(profile, cssW, cssH, dpr),
    W = rnd(cssW / s),
    H = rnd(cssH / s);
  const safe: Insets = { t: i.safe.t / s, b: i.safe.b / s, l: i.safe.l / s, r: i.safe.r / s };
  const compact = profile === 'DESKTOP' ? H < 480 : profile === 'PHONE' ? H < 700 : false;
  const desk = profile === 'DESKTOP';
  const m = desk ? (compact ? 16 : 24) : profile === 'TABLET' ? 16 : 12;
  const edge: Insets = { t: m + safe.t, b: m + safe.b, l: m + safe.l, r: m + safe.r };
  const sw = Math.min(W, rnd(H * STAGE_ASPECT)),
    stage = R(rnd((W - sw) / 2), 0, sw, H);
  const hud = desk ? hudCorners(W, H, edge, compact, input) : hudStrip(W, H, m, safe, profile, compact);

  const cards = (n: number): CardsLayout => {
    n = Math.max(1, n);
    if (desk) {
      // docs/ux/faz-cd-ulti-promo.md §3.1, §3.8: 264×308 (4 kartta 210), aralık 24; kompakt 200×252 (H<400: 236), 16.
      // Yükseklik eylem satırı (44) ve tuş satırı (H ≥ 400, fare) sığacak kadar kısalır.
      const gap = compact ? 16 : 24,
        cardW = Math.min(compact ? 200 : 264, Math.floor((stage.w - 2 * m - (n - 1) * gap) / n)),
        top = compact ? 56 : 120,
        keys = input === 'mouse' && H >= 400 ? R(m, H - m - 20, W - 2 * m, 20) : null,
        actGap = compact ? 8 : 12,
        room = (keys ? keys.y - 4 : H - edge.b) - top - actGap - 44,
        cardH = Math.min(compact ? (H < 400 ? 236 : 252) : 308, room),
        bw = n * cardW + (n - 1) * gap,
        left = rnd(W / 2 - bw / 2);
      const list = Array.from({ length: n }, (_, k) => R(left + k * (cardW + gap), top, cardW, cardH));
      const aw = Math.min(W - 2 * m, bw, 816);
      return {
        kind: 'row',
        cardW,
        cardH,
        gap,
        cards: list,
        title: R(0, compact ? 12 : 22, W, compact ? 32 : 48),
        sub: R(rnd(W / 2 - Math.min(W - 2 * m, 720) / 2), compact ? 46 : 78, Math.min(W - 2 * m, 720), 20),
        legend: R(left, top + cardH + actGap, bw, 16),
        actions: R(rnd(W / 2 - aw / 2), top + cardH + actGap, aw, 44),
        keys,
        bottom: H - edge.b,
        titleSize: compact ? TYPE.px32 : TYPE.px48,
        subSize: compact ? TYPE.cap : TYPE.body,
      };
    }
    // telefon/tablet (§3.2): cw = min(W − 32, 480), 116 yüksek (kompakt SE 96), aralık 8; eylem satırları 2 × 44 + 8,
    // altında "Basılı tut: ayrıntı" satırı (16), alt güvenli alan + 24
    const cardW = Math.min(W - 32, 480),
      left = rnd(W / 2 - cardW / 2),
      gap = 8,
      bottom = H - safe.b - 24,
      hintY = bottom - 16,
      actTop = hintY - 8 - (44 * 2 + 8);
    let cardH = compact ? 96 : 116;
    const fit = (ch: number) => actTop - 12 - (n * ch + (n - 1) * gap) - 12 - 36 - 8 - 48 >= safe.t + 8;
    if (!fit(cardH)) cardH = 96;
    const blockBottom = actTop - 12,
      blockTop = blockBottom - (n * cardH + (n - 1) * gap);
    // başlık sığmazsa px32 ve alt başlıksız (SE: 4 kart ya da Tadil + kilit)
    let subH = 36,
      tSize = 48;
    if (blockTop - 12 - subH - 8 - tSize < safe.t + 4) {
      tSize = 32;
      if (blockTop - 12 - subH - 8 - tSize < safe.t + 4) subH = 0;
    }
    const subTop = blockTop - 12 - subH,
      titleTop = Math.max(safe.t + 4, subTop - 8 - tSize);
    const list = Array.from({ length: n }, (_, k) => R(left, blockTop + k * (cardH + gap), cardW, cardH));
    return {
      kind: 'stack',
      cardW,
      cardH,
      gap,
      cards: list,
      title: R(0, titleTop, W, tSize),
      sub: R(left, subTop, cardW, subH),
      legend: R(left, hintY, cardW, 16),
      actions: R(left, actTop, cardW, 44 * 2 + 8),
      keys: null,
      bottom: blockBottom,
      titleSize: tSize === 48 ? TYPE.px48 : TYPE.px32,
      subSize: TYPE.body,
    };
  };

  let title: TitleRegions;
  if (desk) {
    const leftW = compact ? 336 : 512,
      gap = compact ? 16 : 24,
      x0 = stage.x + m,
      st = R(x0, 0, leftW, H),
      px = x0 + leftW + gap,
      pw = Math.min(stage.x + stage.w - m - px, 520);
    title = {
      kind: 'split',
      stage: st,
      panel: R(px, 0, pw, H),
      heroK: compact ? 2 : 3,
      keys: input === 'mouse' ? R(px, H - m - 20, pw, 20) : null,
    };
  } else {
    const cw = profile === 'TABLET' ? Math.min(520, W - 2 * m) : W;
    const col = R(rnd(W / 2 - cw / 2), 0, cw, H);
    title = { kind: 'column', stage: col, panel: col, heroK: profile === 'TABLET' ? 3 : 2, keys: null };
  }

  const column = (max: number): Rect => {
    const w = Math.min(W - 2 * m, max);
    return R(rnd(W / 2 - w / 2), 0, w, H);
  };

  let sheet: SheetGrid | null = null;
  if (desk) {
    const sw = Math.min(stage.w - 2 * m, W - edge.l - edge.r, SHEET_MAX),
      two = (sw - SHEET_GAP) / 2 >= SHEET_COL_MIN,
      colW = two ? Math.floor((sw - SHEET_GAP) / 2) : sw,
      w = two ? 2 * colW + SHEET_GAP : sw,
      x = rnd(edge.l + (W - edge.l - edge.r) / 2 - w / 2),
      by = H - edge.b - TOUCH_MIN;
    sheet = {
      x,
      w,
      cols: two ? 2 : 1,
      colW,
      gap: SHEET_GAP,
      top: edge.t,
      btn: two ? R(x + w - colW, by, colW, TOUCH_MIN) : R(x, by, w, TOUCH_MIN),
      keys: two && input === 'mouse' ? R(x, by + (TOUCH_MIN - 18) / 2, colW, 18) : null,
    };
  }

  const wd = cssW * dpr,
    hd = cssH * dpr,
    zoom = worldZoom(wd, hd, hd > wd, i.prev?.world.zoom);
  const world: WorldView = {
    zoom,
    viewW: wd / zoom,
    viewH: hd / zoom,
    followOffsetY: hud.kind === 'strip' && hud.strip ? -rnd(hud.strip.h / 2) : 0,
  };

  return {
    profile,
    compact,
    input,
    s,
    dpr,
    W,
    H,
    safe,
    m,
    edge,
    stage,
    hud,
    cards,
    title,
    column,
    sheet,
    world,
  };
}

/**
 * İki düzen sahnelerin yeniden kurulmasını gerektirecek kadar farklı mı (ölçü, ölçek, profil, güvenli alan; girdi modu
 * yalnız masaüstü düzeninde: telefon/tablet şeridi girdiye bakmaz).
 */
export function layoutDiffers(a: Layout | null | undefined, b: Layout) {
  if (!a) return true;
  const sa = a.safe,
    sb = b.safe;
  return (
    a.profile !== b.profile ||
    a.s !== b.s ||
    a.W !== b.W ||
    a.H !== b.H ||
    a.compact !== b.compact ||
    (a.input !== b.input && (a.profile === 'DESKTOP' || b.profile === 'DESKTOP')) ||
    sa.t !== sb.t ||
    sa.b !== sb.b ||
    sa.l !== sb.l ||
    sa.r !== sb.r
  );
}

/** İki dikdörtgen kesişiyor mu (kenar teması kesişme sayılmaz). */
export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Arayüz sahneleri yeniden kurulmalı mı (§9). Masaüstünde her düzen değişimi (bölgeler kenara yaslı); telefon/tablette
 * yalnız profil ya da ölçek değişince: bugünkü gibi boyut oynaması (iOS PWA'da açılışta yükseklik oturması) kapak ve
 * açılış akışını yeniden başlatmaz.
 */
export function needsRebuild(prev: Layout, next: Layout) {
  if (prev.profile !== next.profile || prev.s !== next.s) return true;
  return next.profile === 'DESKTOP' && layoutDiffers(prev, next);
}
