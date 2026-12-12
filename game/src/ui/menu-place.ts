/**
 * Ana menü (T33d, asansör holü) yerleşimi: sanat kutularını (`ui/menu-art.ts MENU_LAYOUT`, sanat pikseli) ekrana
 * (mantıksal piksel) çevirir. Saf: Phaser yok. Birim testi menu-place.test.ts.
 *
 * - Ölçek: `menuFit` mantıksal pikselde tuvali seçer (dikey → telefon). Sanatın CİHAZ pikseli ölçeği tam sayıdır
 *   (`floor(scale × k)`, k = `uiK` = DPR × arayüz ölçeği); mantıksal ölçek `u = dev / k`. Kayma cihaz pikseline oturur.
 * - Dokunma: şeritler, birincil düğme (CTA) ve dişli ≥ 44 pt (`MIN_TAP`). CTA sanatta küçükse (PC ×3: 36) panelden
 *   pay alır: panel + CTA bölgesi aynı kalır, panel kısalır (panel yazısı tavanı ayrıca sahnede küçülür). Dişli görselden
 *   büyük bir görünmez alanla (`gearHit`) dokunulur.
 * - Telefon küçük ölçekte (SE, u = 2): panel `PANEL_WANT`'tan kısaysa CTA tuvalin altındaki boş yere iner.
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
  /** Murat Bey'in ayak çizgisi */
  muratY: number;
}

/** panelin en az yüksekliği (iki satır: 12 + 13 px yazı + iç boşluk) */
export const PANEL_MIN = 36;
/**
 * telefonda panelin istediği yükseklik (ad + çip satırı + iki satır tanıtım). Küçük ölçekte (SE, u = 2) sanattaki
 * panel kısa kalır; tuvalin altında boş yer varsa CTA aşağı iner, panel o kadar uzar.
 */
export const PANEL_WANT = 88;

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
    oy = Math.round(fit.y * k) / k;
  const map = (b: ArtBox): Box => ({ x: ox + b.x * u, y: oy + b.y * u, w: b.w * u, h: b.h * u });
  const feet = A.feet.map((p) => ({ x: ox + p.x * u, y: oy + p.y * u }));

  // panel + CTA bölgesi: CTA ≥ 44, panel kalan yerde (en az PANEL_MIN; yoksa yukarı uzar)
  const P = map(A.panel),
    C0 = map(A.cta),
    gap = (A.cta.y - (A.panel.y + A.panel.h)) * u,
    ctaH = Math.max(C0.h, MIN_TAP),
    bottom = C0.y + C0.h;
  const cta: Box = { x: C0.x, y: bottom - ctaH, w: C0.w, h: ctaH },
    panelBot = cta.y - gap,
    panel: Box = { x: P.x, y: Math.min(P.y, panelBot - PANEL_MIN), w: P.w, h: 0 };
  panel.h = panelBot - panel.y;
  // telefon: panel kısaysa ve altta yer varsa CTA aşağı iner (güvenli alanın 8 px üstüne kadar)
  if (fit.kind === 'phone') {
    const grow = clamp(PANEL_WANT - panel.h, 0, Math.max(0, H - sa.bottom - 8 - (cta.y + cta.h)));
    cta.y += grow;
    panel.h += grow;
  }
  // ev çubuğu: CTA güvenli alanın altına taşarsa bölge yukarı kayar (ayakların 2 px altına kadar)
  const over = cta.y + cta.h - (H - sa.bottom),
    room = panel.y - (Math.max(...feet.map((f) => f.y)) + 2),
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

  return {
    kind: fit.kind,
    u,
    art: { x: ox, y: oy, w: A.w * u, h: A.h * u },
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
  if (p.panel.y + p.panel.h > p.cta.y + 0.5) err.push('panel × cta');
  return err;
}
