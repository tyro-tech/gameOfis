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
import { MENU_LAYOUT, menuFit, type ArtBox, type MenuKind } from './menu-art';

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
  badge: Box;
  gear: Box;
  /** dişlinin dokunma alanı (≥ 44 pt, ekranda) */
  gearHit: Box;
  /** ÇIKIŞ düğmesi (T14): dişliyle aynı boy, hemen solunda; görünür kutu = dokunma alanı */
  quitHit: Box;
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

/** ÇIKIŞ ile dişli (ve PC'de ₺ rozeti ile ÇIKIŞ) arası en az boşluk (mantıksal px; yanlış dokunuşa pay) */
export const QUIT_GAP = 8;
/** CTA'nın altında sahne zemininin payı */
const STAGE_PAD = 6;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Menü yerleşimi (saf). `W`×`H` mantıksal görünüm, `k` cihaz pikseli / mantıksal piksel, `sa` güvenli alan. */
export function menuPlace(
  W: number,
  H: number,
  k = 1,
  sa: Insets = { top: 0, bottom: 0, left: 0, right: 0 },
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

  // üst şerit: rozet ve dişli çentiğin altına
  const top = (b: Box): Box => ({ ...b, y: Math.max(b.y, sa.top + 4) });
  const badge = top(map(A.badge)),
    gear = top(map(A.gear)),
    gs = Math.max(MIN_TAP, gear.w, gear.h),
    gearHit: Box = {
      x: clamp(gear.x + gear.w / 2 - gs / 2, 0, W - gs),
      y: clamp(gear.y + gear.h / 2 - gs / 2, 0, H - gs),
      w: gs,
      h: gs,
    };
  // T14 ÇIKIŞ: dişlinin solunda aynı boy kutu (sağ üst küme ₺ · ÇIKIŞ · dişli). Ara ≥ QUIT_GAP, cihaz pikseline oturur.
  // PC'de ₺ rozeti dişlinin solundaydı: çıkışın soluna kayar (sağa yaslı kalır); telefonda rozet sol üstte, dokunulmaz.
  const floorDev = (v: number) => Math.floor(v * k + 1e-6) / k,
    qGap = Math.max(QUIT_GAP, 2 * u),
    quitHit: Box = { x: floorDev(gearHit.x - qGap - gs), y: gearHit.y, w: gs, h: gs };
  if (fit.kind === 'pc') badge.x = floorDev(quitHit.x - qGap - badge.w);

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
    badge,
    gear,
    gearHit,
    quitHit,
    muratY: oy + A.muratY * u,
  };
}

/** Dokunma hedefleri ekranda mı, ≥ 44 pt mi, birbirine biniyor mu (test ve sahne denetimi). */
export function placeFits(p: MenuPlace, W: number, H: number): string[] {
  const err: string[] = [];
  const all: [string, Box][] = [
    ...p.lanes.map((b, i) => [`şerit${i}`, b] as [string, Box]),
    ['cta', p.cta],
    ['dişli', p.gearHit],
    ['çıkış', p.quitHit],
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
  // ÇIKIŞ dişliye ve rozete yapışmaz (yanlış dokunuş payı)
  const gapX = (a: Box, b: Box) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
  if (gapX(p.quitHit, p.gearHit) < QUIT_GAP - 0.5) err.push('çıkış dişliye yapışık');
  const cutBox = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  if (cutBox(p.quitHit, p.badge)) err.push('çıkış × rozet');
  // panel CTA'nın üstünde, arada odak çerçevesi payı (T34)
  if (p.panel.y + p.panel.h > p.cta.y - CTA_GAP + 0.5) err.push('panel × cta');
  if (p.panel.h < PANEL_MIN - 1e-6) err.push(`panel < ${PANEL_MIN}`);
  // CTA sahnenin (sanat + zemin uzantısı) içinde, koyu bantta değil (T36)
  if (p.cta.y + p.cta.h > p.stage.y + p.stage.h + 0.5) err.push('cta sahne dışı');
  return err;
}
