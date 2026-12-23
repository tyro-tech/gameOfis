/**
 * Ana menü (T33d, asansör holü) yerleşimi: sanat kutularını (`ui/menu-art.ts MENU_LAYOUT`, sanat pikseli) ekrana
 * (mantıksal piksel) çevirir. Saf: Phaser yok. Birim testi menu-place.test.ts.
 *
 * - Ölçek: `menuFit` mantıksal pikselde tuvali seçer (dikey → telefon). Sanatın CİHAZ pikseli ölçeği tam sayıdır
 *   (`floor(scale × k)`, k = `uiK` = DPR × arayüz ölçeği); mantıksal ölçek `u = dev / k`. Kayma cihaz pikseline oturur.
 * - Dokunma: şeritler, birincil düğme (CTA) ve dişli ≥ 44 pt (`MIN_TAP`). CTA sanatta küçükse (PC ×3: 36) panelden
 *   pay alır: panel + CTA bölgesi aynı kalır, panel kısalır (panel yazısı tavanı ayrıca sahnede küçülür). Dişli görselden
 *   büyük bir görünmez alanla (`gearHit`) dokunulur.
 * - Panel ile CTA arası ≥ `CTA_GAP` (odak çerçevesi), panel ≥ `PANEL_MIN`; panel `PANEL_WANT`'tan kısaysa CTA tuvalin
 *   altındaki boş yere iner (SE ×2, PC ×2 1440×900). Telefonda altta yine boş kalırsa sahne dikeyde ortalanır (T34).
 * - Telefon güvenli alanı: ₺ rozeti ve dişli çentiğin altına iner; CTA ev çubuğuna binerse panel + CTA yukarı kayar
 *   (personaların ayağına değmeden).
 */
import { MIN_TAP, type Box } from '../systems/mode-menu';
import { iconBounds } from './icons';
import { MENU_LAYOUT, PH_TOP, menuFit, type ArtBox, type MenuKind } from './menu-art';

export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}
export interface MenuPlace {
  kind: MenuKind;
  /** mantıksal piksel / sanat pikseli (cihazda `u × k` tam sayı) */
  u: number;
  /** sanat tuvalinin ekrandaki kutusu */
  art: Box;
  /**
   * sahne kutusu: sanat + CTA'nın tuvalin altına taşan kısmı (PC ×2: 44 pt düğme sanattaki 24'ten uzun). Sahne bu
   * alanı zemin rengiyle doldurur; düğme koyu bantta değil sahnede durur (T36).
   */
  stage: Box;
  lanes: Box[];
  signs: Box[];
  /** persona ayak noktaları */
  feet: { x: number; y: number }[];
  plaque: Box;
  logo: Box;
  panel: Box;
  cta: Box;
  /** ₺ rozeti (= `top.badge.box`) */
  badge: Box;
  /** sanattaki dişli yeri (üst kümenin sağ kenarı buradan) */
  gear: Box;
  /** Ayarlar düğmesi (= `top.settings.box`; ≥ 44 pt, görünür kutu = dokunma alanı) */
  gearHit: Box;
  /** Eve dön düğmesi (= `top.quit.box`) */
  quitHit: Box;
  /** üst küme ₺ · Eve dön · Ayarlar (T14b) */
  top: TopRow;
  /** Murat Bey'in ayak çizgisi */
  muratY: number;
}

/**
 * panelin en az yüksekliği: ad satırı (13 px, ~16) + tanıtım satırı (12 px, ~15) + iç boşluk. Ölçüm T34: 960×540 ×3
 * sanatında panel 37'ye sıkışınca tanıtım yazısı panelin dibine değiyordu.
 */
export const PANEL_MIN = 40;
/**
 * panelin istediği yükseklik (ad + çip satırı + iki satır tanıtım). Sanattaki panel kısaysa (telefon SE ×2, PC ×2/×3)
 * tuvalin altında boş yer varsa CTA aşağı iner, panel o kadar uzar.
 */
export const PANEL_WANT: Readonly<Record<MenuKind, number>> = { phone: 88, pc: 58 };
/**
 * panelin altı ile CTA'nın üstü arası en az boşluk: klavye odak çerçevesi (`ui/keys.ts draw`) CTA'nın 6–7 px dışına
 * çizilir; panel yazısının üstüne binmesin (T34, Cenk: "buton yazıların üstüne biniyor").
 */
export const CTA_GAP = 8;
/** CTA'nın ekran (güvenli alan) altına en az uzaklığı: büyürken 8, sıkışınca 2 */
const EDGE_SOFT = 8,
  EDGE_HARD = 2;

/**
 * Üst küme (T14b, Cenk 2026-12-14: "PC'de bunlar anlaşılmıyor … Ayarlar text olarak yazsın, Eve dön yazsın … ikonları
 * düzgün ortala, kutular düzgün olsun"): ₺ rozeti, Eve dön (kapı ikonu + yazı) ve Ayarlar (dişli + yazı) aynı boyda
 * (≥ 44 pt), aynı çerçevede, tek satırda, aralar `TOP_GAP`. PC'de üçü sağa yaslı yan yana; telefonda ₺ sol üstte, iki
 * düğme sağ üstte (dar ekranda yazı kısalmaz, satır kırılmaz: yerleşim değişir). İçerik (ikon + ara + yazı) kutuda
 * yatayda ortalı; dikey merkez çerçevenin yüzü (`FACE_DY`: `frames.ts` altta 2 satır gölge, üstte 1 ışık).
 */
export const TOP_GAP = 8;
/** düğme iç yatay payı (yazının ve ikonun kutu kenarına en az uzaklığı) */
export const TOP_PAD = 10;
/** ikon ile yazı arası */
export const TOP_ICON_GAP = 6;
/** çerçeve yüzünün kutu merkezine göre dikey kayması (mantıksal px) */
export const FACE_DY = -1;
/** düğme yazıları (arayüz etiketi; "Eve dön" Cenk'in kendi sözü, onay gerekmez) */
export const TOP_LABEL = { quit: 'Eve dön', settings: 'Ayarlar' } as const;
/** ikon ölçeğinin referans görünür boyu (dişli 11, kapı 14 px): dişli yazının büyük harfi kadar, kapı biraz uzun */
const ICON_REF = 14;
/**
 * yazı genişliği ölçer: sahne gerçek metni ölçer; saf testte `estimateW` (üst sınır; ölçüm 2026-12-14 FONT_PIX 16:
 * "Eve dön" 59, "Ayarlar" 62, "₺999999" 70 px; 24'te ×1,5)
 */
export type Measure = (text: string, px: number) => number;
export const estimateW: Measure = (t, px) =>
  Math.ceil([...t].reduce((a, ch) => a + (/[0-9₺:]/.test(ch) ? 0.63 : 0.57), 0) * px);

export interface TopItem {
  box: Box;
  /** ikonun sol üst köşesi (doku pikseli 0,0) ve ölçeği (mantıksal; cihazda tam sayı); ₺ rozetinde null */
  icon: { x: number; y: number; scale: number; id: string } | null;
  /** yazının sol kenarı, dikey merkezi, ölçülen genişliği */
  label: { x: number; y: number; w: number; text: string };
}
export interface TopRow {
  h: number;
  /** yazı puntosu (`FONT_PIX`: 16 ya da 24) */
  font: number;
  badge: TopItem;
  quit: TopItem;
  settings: TopItem;
  /**
   * telefonda küme tuvalin üst şeridine sığmazsa (SE ×2: şerit 260) ekran kenarlarına yayılır; şerit bu kutuyla ekran
   * genişliğine uzar (sahne aynı renkle doldurur, son satır dış çizgi). Sığıyorsa null.
   */
  band: Box | null;
}
/** telefonda küme ekran kenarına yayılınca kenar payı */
export const TOP_EDGE = 8;
/** CTA'nın altında sahne zemininin payı */
const STAGE_PAD = 6;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Menü yerleşimi (saf). `W`×`H` mantıksal görünüm, `k` cihaz pikseli / mantıksal piksel, `sa` güvenli alan. */
export function menuPlace(
  W: number,
  H: number,
  k = 1,
  sa: Insets = { top: 0, bottom: 0, left: 0, right: 0 },
  opt: TopOpts = {},
): MenuPlace {
  const fit = menuFit(W, H),
    A = MENU_LAYOUT[fit.kind],
    dev = Math.max(1, Math.floor(fit.scale * k + 1e-6)),
    u = dev / k,
    ox = Math.round(fit.x * k) / k,
    snap = (v: number) => Math.round(v * k) / k;
  let oy = Math.round(fit.y * k) / k;
  const map = (b: ArtBox): Box => ({ x: ox + b.x * u, y: oy + b.y * u, w: b.w * u, h: b.h * u });
  const feetY = Math.max(...A.feet.map((p) => p.y)) * u;

  // Panel + CTA bölgesi (tuvale göre): CTA ≥ 44; panel ile CTA arası ≥ CTA_GAP; panel ≥ PANEL_MIN, yer varsa
  // PANEL_WANT. Sıra: CTA tuvalin altındaki boş yere iner (alt kenara 8 px) → panel ayakların 2 px altına kadar yukarı
  // uzar → (PANEL_MIN için) CTA ekranın dibine 2 px'e iner → son çare panel ayaklara biner (yazı CTA'nın altında kalmaz).
  const ctaH = Math.max(A.cta.h * u, MIN_TAP),
    gap = Math.max((A.cta.y - (A.panel.y + A.panel.h)) * u, CTA_GAP),
    feetTop = feetY + 2,
    soft = H - sa.bottom - EDGE_SOFT - oy,
    hard = H - sa.bottom - EDGE_HARD - oy;
  let ctaBot = (A.cta.y + A.cta.h) * u,
    panelTop = A.panel.y * u;
  const panelH = () => ctaBot - ctaH - gap - panelTop;
  const want = PANEL_WANT[fit.kind];
  ctaBot += clamp(want - panelH(), 0, Math.max(0, soft - ctaBot));
  panelTop -= clamp(want - panelH(), 0, Math.max(0, panelTop - feetTop));
  if (panelH() < PANEL_MIN) ctaBot += clamp(PANEL_MIN - panelH(), 0, Math.max(0, hard - ctaBot));
  if (panelH() < PANEL_MIN) panelTop = ctaBot - ctaH - gap - PANEL_MIN;

  // telefon: altta hâlâ boş yer varsa (SE, 430×932) bütün sahne dikeyde ortalanır; alt bant tek başına kalmaz
  if (fit.kind === 'phone') {
    const free = Math.min(soft - ctaBot, 2 * (H - A.h * u - oy));
    if (free > 1) oy = snap(oy + Math.floor(free / 2));
  }
  const feet = A.feet.map((p) => ({ x: ox + p.x * u, y: oy + p.y * u }));
  const cta: Box = { x: ox + A.cta.x * u, y: oy + ctaBot - ctaH, w: A.cta.w * u, h: ctaH },
    panel: Box = { x: ox + A.panel.x * u, y: oy + panelTop, w: A.panel.w * u, h: panelH() };
  // ev çubuğu: CTA güvenli alanın altına taşarsa bölge yukarı kayar (ayakların 2 px altına kadar)
  const over = cta.y + cta.h - (H - sa.bottom),
    room = panel.y - (oy + feetTop),
    lift = clamp(over, 0, Math.max(0, room));
  cta.y -= lift;
  panel.y -= lift;

  // üst şerit (T14b): ₺ · Eve dön · Ayarlar aynı satırda, çentiğin altında; sağ kenar sanattaki dişlinin sağı
  const gear = map(A.gear);
  gear.y = Math.max(gear.y, sa.top + 4);
  const top = topRow(fit.kind, W, H, k, sa, gear, opt, { x: ox, y: oy, w: A.w * u, h: PH_TOP * u });

  const artBox: Box = { x: ox, y: oy, w: A.w * u, h: A.h * u },
    stageBot = Math.min(H, Math.max(artBox.y + artBox.h, cta.y + cta.h + STAGE_PAD));
  return {
    kind: fit.kind,
    u,
    art: artBox,
    stage: { ...artBox, h: stageBot - artBox.y },
    lanes: A.lanes.map(map),
    signs: A.signs.map(map),
    feet,
    plaque: map(A.plaque),
    logo: map(A.logo),
    panel,
    cta,
    badge: top.badge.box,
    gear,
    gearHit: top.settings.box,
    quitHit: top.quit.box,
    top,
    muratY: oy + A.muratY * u,
  };
}

export interface TopOpts {
  /** ₺ rozetinin yazısı (varsayılan geniş bir tutar: test) */
  badge?: string;
  measure?: Measure;
}

/**
 * Üst küme satırı (T14b). `strip` sanatın üst şeridi (telefonda bant buna göre), `line` şeridin dış çizgisi kalınlığı
 * (mantıksal px; varsayılan T33d şeridi `strip.h / PH_TOP`; lobi v2 sahnesi kendi `u`'sunu verir, ui/lobby-place.ts).
 */
export function topRow(
  kind: MenuKind,
  W: number,
  H: number,
  k: number,
  sa: Insets,
  gear: Box,
  opt: TopOpts,
  strip: Box,
  line = strip.h / PH_TOP,
): TopRow {
  const dev = (v: number) => Math.round(v * k) / k,
    up = (v: number) => Math.ceil(v * k - 1e-6) / k,
    down = (v: number) => Math.floor(v * k + 1e-6) / k,
    measure = opt.measure ?? estimateW,
    h = up(Math.max(MIN_TAP, gear.h)),
    font = h >= 52 ? 24 : 16,
    // ikon cihaz pikselinde tam sayı ölçek: görünür boy ≈ punto
    iconScale = Math.max(1, Math.round((font * k) / ICON_REF)) / k,
    cy = Math.max(sa.top, clamp(gear.y + gear.h / 2 - h / 2, 0, H - h));
  // satırın y'si yayılma kararından sonra (bantta dikey ortalanır)
  let y = dev(cy),
    mid = y + h / 2 + FACE_DY;
  const item = (text: string, icon: string | null): TopItem & { w: number } => {
    const lw = Math.ceil(measure(text, font)),
      b = icon ? iconBounds(icon) : null,
      iw = b ? b.w * iconScale : 0,
      cw = iw + (b ? TOP_ICON_GAP : 0) + lw;
    return {
      box: { x: 0, y, w: up(cw + 2 * TOP_PAD), h },
      icon: b ? { x: 0, y: 0, scale: iconScale, id: icon! } : null,
      label: { x: 0, y: mid, w: lw, text },
      w: up(cw + 2 * TOP_PAD),
    };
  };
  // ikonun görünür üstü: yüz merkezine, cihaz pikseline; kutu merkezinden 1 px'ten uzak düşerse bir cihaz pikseli geri
  const iconTop = (ih: number) => {
    let t = dev(mid - ih / 2);
    const off = t + ih / 2 - (y + h / 2);
    if (off < -1) t += 1 / k;
    else if (off > 1) t -= 1 / k;
    return t;
  };
  // kutuyu x'e koy, içeriği yatayda ortala (cihaz pikseline)
  const place = (it: TopItem & { w: number }, x: number): TopItem => {
    const box = { ...it.box, x, y },
      b = it.icon ? iconBounds(it.icon.id) : null,
      iw = b ? b.w * iconScale : 0,
      cw = iw + (b ? TOP_ICON_GAP : 0) + it.label.w,
      x0 = dev(x + (box.w - cw) / 2);
    return {
      box,
      icon:
        b && it.icon
          ? {
              ...it.icon,
              x: x0 - b.x * iconScale,
              y: iconTop(b.h * iconScale) - b.y * iconScale,
            }
          : null,
      label: { ...it.label, x: x0 + (b ? iw + TOP_ICON_GAP : 0), y: mid },
    };
  };
  const bI = item(opt.badge ?? '₺99999', null),
    qI = item(TOP_LABEL.quit, 'cikis'),
    sI = item(TOP_LABEL.settings, 'gear'),
    artRight = Math.min(gear.x + gear.w, W - sa.right - 4),
    artLeft = Math.max(sa.left + 4, strip.x + (strip.x + strip.w - artRight)),
    need = bI.w + qI.w + sI.w + 2 * TOP_GAP,
    // telefon: sanattaki yerinde (sol pay = sağ pay) sığmıyorsa ya da sanat ekrandan belirgin darsa (lobi 2,33×)
    // ekran kenarlarına yayıl; küme ortaya toplanmış durmasın
    wide = kind === 'phone' && (artRight - artLeft < need || W - strip.w > 5 * TOP_EDGE),
    right = wide ? W - sa.right - TOP_EDGE : artRight,
    sx = down(right - sI.w),
    qx = down(sx - TOP_GAP - qI.w),
    bx = kind === 'pc' ? down(qx - TOP_GAP - bI.w) : dev(wide ? sa.left + TOP_EDGE : artLeft),
    band = wide ? { x: 0, y: 0, w: W, h: strip.y + strip.h } : null;
  if (band) {
    // bant: güvenli alanın altı ile şeridin dış çizgisi arasında dikey orta
    const bot = band.y + band.h - line;
    y = dev(Math.max(sa.top, (sa.top + bot) / 2 - h / 2));
    mid = y + h / 2 + FACE_DY;
    // çentik şeridi yerse (320×568 + 20) bant satırı içine alacak kadar uzar
    if (y + h > bot) band.h = y + h + line - band.y;
  }
  return { h, font, badge: place(bI, bx), quit: place(qI, qx), settings: place(sI, sx), band };
}

/** Dokunma hedefleri ekranda mı, ≥ 44 pt mi, birbirine biniyor mu (test ve sahne denetimi). */
export function placeFits(p: MenuPlace, W: number, H: number): string[] {
  const err: string[] = [];
  const all: [string, Box][] = [
    ...p.lanes.map((b, i) => [`şerit${i}`, b] as [string, Box]),
    ['cta', p.cta],
    ['ayarlar', p.gearHit],
    ['eve dön', p.quitHit],
  ];
  for (const [n, b] of all) {
    if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > W + 0.5 || b.y + b.h > H + 0.5) err.push(`${n} ekran dışı`);
    if (Math.min(b.w, b.h) < MIN_TAP - 1e-6) err.push(`${n} < ${MIN_TAP} pt`);
  }
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const [a, A] = all[i],
        [c, C] = all[j];
      if (A.x < C.x + C.w && C.x < A.x + A.w && A.y < C.y + C.h && C.y < A.y + A.h) err.push(`${a} × ${c}`);
    }
  err.push(...topFits(p.top, W));
  // panel CTA'nın üstünde, arada odak çerçevesi payı (T34)
  if (p.panel.y + p.panel.h > p.cta.y - CTA_GAP + 0.5) err.push('panel × cta');
  if (p.panel.h < PANEL_MIN - 1e-6) err.push(`panel < ${PANEL_MIN}`);
  // CTA sahnenin (sanat + zemin uzantısı) içinde, koyu bantta değil (T36)
  if (p.cta.y + p.cta.h > p.stage.y + p.stage.h + 0.5) err.push('cta sahne dışı');
  return err;
}

/**
 * Üst küme denetimi (T14b): aynı boy, tek satır, aralar ≥ `TOP_GAP` (PC'de eşit), yazı kutuda (iç pay), ikon
 * dikeyde yüz merkezinde (±1 px), içerik yatayda ortalı (±1 px), ekranda.
 */
export function topFits(t: TopRow, W: number): string[] {
  const err: string[] = [],
    items: [string, TopItem][] = [
      ['₺', t.badge],
      ['eve dön', t.quit],
      ['ayarlar', t.settings],
    ];
  for (const [n, it] of items) {
    const b = it.box;
    if (Math.abs(b.h - t.h) > 1e-6 || Math.abs(b.y - t.badge.box.y) > 1e-6) err.push(`${n} boy/satır farklı`);
    if (b.x < -0.5 || b.x + b.w > W + 0.5) err.push(`${n} ekran dışı`);
    const l = it.label;
    if (l.x < b.x + TOP_PAD - 1 || l.x + l.w > b.x + b.w - TOP_PAD + 1) err.push(`${n} yazı sığmıyor`);
    const left = it.icon ? it.icon.x + iconBounds(it.icon.id).x * it.icon.scale : l.x,
      cx = (left + l.x + l.w) / 2;
    if (Math.abs(cx - (b.x + b.w / 2)) > 1 + 1e-6) err.push(`${n} yatayda ortalı değil`);
    if (it.icon) {
      const ib = iconBounds(it.icon.id),
        icy = it.icon.y + (ib.y + ib.h / 2) * it.icon.scale;
      if (Math.abs(icy - (b.y + b.h / 2)) > 1 + 1e-6) err.push(`${n} ikon dikeyde ortalı değil`);
      if (Math.abs(icy - l.y) > 1 + 1e-6) err.push(`${n} ikon yazıyla hizasız`);
    }
  }
  const gap = (a: Box, b: Box) => b.x - (a.x + a.w),
    g1 = gap(t.quit.box, t.settings.box),
    g0 = gap(t.badge.box, t.quit.box);
  if (g1 < TOP_GAP - 1e-6) err.push('eve dön ayarlara yapışık');
  if (g0 < TOP_GAP - 1e-6) err.push('₺ eve döne yapışık');
  if (t.band && t.badge.box.y + t.h > t.band.y + t.band.h + 0.5) err.push('küme bandın dışında');
  return err;
}
