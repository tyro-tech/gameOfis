// T33d ana menü yerleşimi (saf): tam sayı cihaz ölçeği, dokunma ≥ 44 pt, ekranda, çakışmasız; güvenli alan.
import { describe, expect, it } from 'vitest';
import { MIN_TAP } from '../systems/mode-menu';
import { MENU_LAYOUT } from './menu-art';
import { iconBounds } from './icons';
import {
  CTA_GAP,
  PANEL_MIN,
  PANEL_WANT,
  TOP_GAP,
  TOP_LABEL,
  TOP_PAD,
  estimateW,
  menuPlace,
  placeFits,
  topFits,
  type Insets,
  type TopItem,
} from './menu-place';

const NO: Insets = { top: 0, bottom: 0, left: 0, right: 0 };
const cases: [string, number, number, number, Insets][] = [
  ['iPhone 390×844 DPR3', 390, 844, 3, NO],
  ['iPhone 390×844 çentik + ev çubuğu', 390, 844, 3, { top: 59, bottom: 34, left: 0, right: 0 }],
  ['iPhone 402×874', 402, 874, 3, { top: 62, bottom: 34, left: 0, right: 0 }],
  ['iPhone SE 375×667', 375, 667, 2, { top: 20, bottom: 0, left: 0, right: 0 }],
  ['Android 412×915 DPR 2,625', 412, 915, 2.625, NO],
  ['PC 1280×720', 1280, 720, 1, NO],
  ['PC 960×540', 960, 540, 1, NO],
  ['PC 1920×1080 (s = 2)', 960, 540, 2, NO],
  ['PC 1366×768', 1366, 768, 1, NO],
  ['yatay telefon 844×390', 844, 390, 3, { top: 0, bottom: 21, left: 47, right: 47 }],
  ['tablet 768×1024', 768, 1024, 2, { top: 24, bottom: 20, left: 0, right: 0 }],
  // T34: Cenk'in ekranları
  ['PC 1440×900 (s = 2)', 720, 450, 2, NO],
  ['PC 1024×600', 1024, 600, 1, NO],
  ['PC 1920×1080 DPR1', 1920, 1080, 1, NO],
  ['iPhone 430×932 çentik', 430, 932, 3, { top: 59, bottom: 34, left: 0, right: 0 }],
  ['iPhone 430×932', 430, 932, 3, NO],
  ['iPhone SE 375×667 güvenli alansız', 375, 667, 2, NO],
];

describe('menuPlace', () => {
  // T14b: ₺ · Eve dön · Ayarlar aynı boy, aynı satır, tutarlı ara; yazı kutuda, ikon/içerik ortalı (±1 px)
  const iconCy = (it: TopItem) => {
    const b = iconBounds(it.icon!.id);
    return it.icon!.y + (b.y + b.h / 2) * it.icon!.scale;
  };
  for (const [n, W, H, k, sa] of cases)
    it(`${n}: üst küme eşit boy, yazı sığar, ikon ortalı`, () => {
      const p = menuPlace(W, H, k, sa),
        t = p.top,
        all = [t.badge, t.quit, t.settings];
      expect(topFits(t, W)).toEqual([]);
      // eşit yükseklik, tek satır, ≥ 44 pt
      for (const it of all) {
        expect(it.box.h).toBe(t.h);
        expect(it.box.y).toBe(t.badge.box.y);
      }
      expect(t.h).toBeGreaterThanOrEqual(MIN_TAP);
      expect(Math.min(t.quit.box.w, t.settings.box.w)).toBeGreaterThanOrEqual(MIN_TAP);
      // yazı kutuya iç payla sığar (kısaltma yok: tam etiket)
      expect(t.quit.label.text).toBe(TOP_LABEL.quit);
      expect(t.settings.label.text).toBe(TOP_LABEL.settings);
      for (const it of all) {
        expect(it.label.x).toBeGreaterThanOrEqual(it.box.x + TOP_PAD - 1);
        expect(it.label.x + it.label.w).toBeLessThanOrEqual(it.box.x + it.box.w - TOP_PAD + 1);
      }
      // ikon dikeyde kutu merkezinde (±1 px) ve yazıyla aynı hizada
      for (const it of [t.quit, t.settings]) {
        expect(Math.abs(iconCy(it) - (it.box.y + it.box.h / 2))).toBeLessThanOrEqual(1);
        expect(Math.abs(iconCy(it) - it.label.y)).toBeLessThanOrEqual(1);
        // ikon ölçeği cihazda tam sayı
        const dev = it.icon!.scale * k;
        expect(Math.abs(dev - Math.round(dev))).toBeLessThan(1e-9);
      }
      // ara: Eve dön | Ayarlar ≥ TOP_GAP; PC'de ₺ | Eve dön aynı ara (±1 cihaz px)
      const gap = (a: TopItem, b: TopItem) => b.box.x - (a.box.x + a.box.w),
        g1 = gap(t.quit, t.settings),
        g0 = gap(t.badge, t.quit);
      expect(g1).toBeGreaterThanOrEqual(TOP_GAP - 1e-6);
      expect(g0).toBeGreaterThanOrEqual(TOP_GAP - 1e-6);
      if (p.kind === 'pc') expect(Math.abs(g0 - g1)).toBeLessThanOrEqual(1 / k + 1e-6);
      // telefon: ₺ sol üst, iki düğme sağ üst; kenar payları simetrik (±1 px): tuvalin şeridinde ya da (bant) ekranda
      if (p.kind === 'phone') {
        const [x0, x1] = t.band ? [sa.left, W - sa.right] : [p.art.x, p.art.x + p.art.w],
          l = t.badge.box.x - x0,
          r = x1 - (t.settings.box.x + t.settings.box.w);
        expect(Math.abs(l - r)).toBeLessThanOrEqual(1);
      }
      expect(t.badge.box.y).toBeGreaterThanOrEqual(sa.top);
    });

  it('dar telefon (320×568, 375×667) ve büyük tutar: yazı kısalmaz, küme ekran kenarına yayılır, sığar', () => {
    for (const [W, H, k, badge] of [
      [320, 568, 2, '₺99999'],
      [375, 667, 2, '₺999999'],
    ] as const) {
      const p = menuPlace(W, H, k, { top: 20, bottom: 0, left: 0, right: 0 }, { badge });
      expect(p.top.band, `${W}`).not.toBeNull();
      expect(topFits(p.top, W), `${W}`).toEqual([]);
      expect(placeFits(p, W, H), `${W}`).toEqual([]);
    }
  });

  it('iPhone 402×874: küme tuvalin şeridinde (bant yok), SE 375×667: kenara yayılır (bant)', () => {
    expect(
      menuPlace(402, 874, 3, { top: 62, bottom: 34, left: 0, right: 0 }, { badge: '₺420' }).top.band,
    ).toBeNull();
    expect(
      menuPlace(375, 667, 2, { top: 20, bottom: 0, left: 0, right: 0 }, { badge: '₺420' }).top.band,
    ).not.toBeNull();
    expect(menuPlace(1280, 800, 1).top.band).toBeNull();
  });

  it('ölçer: sahnenin ölçtüğü genişlik kutuya taşınır', () => {
    const wide = menuPlace(1280, 800, 1, undefined, { measure: (t, px) => estimateW(t, px) + 30 }),
      base = menuPlace(1280, 800, 1);
    expect(wide.top.settings.box.w).toBeGreaterThan(base.top.settings.box.w);
    expect(topFits(wide.top, 1280)).toEqual([]);
  });

  for (const [n, W, H, k, sa] of cases)
    it(`${n}: hedefler ekranda, ≥ 44 pt, çakışmaz; cihaz ölçeği tam sayı`, () => {
      const p = menuPlace(W, H, k, sa);
      expect(placeFits(p, W, H)).toEqual([]);
      const dev = p.u * k;
      expect(Math.abs(dev - Math.round(dev))).toBeLessThan(1e-9);
      expect(dev).toBeGreaterThanOrEqual(1);
      // sanat kutusu cihaz pikseline oturur
      expect(Math.abs(p.art.x * k - Math.round(p.art.x * k))).toBeLessThan(1e-9);
      expect(p.cta.h).toBeGreaterThanOrEqual(MIN_TAP);
      expect(p.panel.h).toBeGreaterThanOrEqual(PANEL_MIN);
    });

  it('telefon: tuval 130×282 ×3 (iPhone), PC: 320×180 ×4 (1280×720)', () => {
    const ph = menuPlace(390, 844, 3);
    expect(ph.kind).toBe('phone');
    expect(ph.u).toBe(3);
    expect(ph.art).toEqual({ x: 0, y: 0, w: 390, h: 846 });
    const pc = menuPlace(1280, 720, 1);
    expect(pc.kind).toBe('pc');
    expect(pc.u).toBe(4);
    expect(pc.art).toEqual({ x: 0, y: 0, w: 1280, h: 720 });
    // CTA sanattaki yerinde (12 × 4 = 48); panel sanattan başlar, altında odak çerçevesi payı
    expect(pc.cta).toEqual({ x: 640, y: 668, w: 624, h: 48 });
    expect(pc.panel.x).toBe(640);
    expect(pc.panel.w).toBe(624);
    expect(pc.panel.y + pc.panel.h).toBe(668 - CTA_GAP);
    expect(pc.panel.h).toBeGreaterThanOrEqual(PANEL_WANT.pc);
  });

  it('SE (u = 2): panel kısa kalmaz, CTA tuvalin altındaki boş yere iner; iPhone ×3 değişmez', () => {
    const se = menuPlace(375, 667, 2, { top: 20, bottom: 0, left: 0, right: 0 });
    expect(se.u).toBe(2);
    expect(se.panel.h).toBeGreaterThanOrEqual(PANEL_WANT.phone);
    expect(se.cta.y + se.cta.h).toBeLessThanOrEqual(667 - 8);
    expect(se.panel.y + se.panel.h).toBeLessThanOrEqual(se.cta.y - CTA_GAP);
    // T34: altta boş bant kalmaz, sahne dikeyde ortalanır (üst ve alt boşluk ±1 px)
    const below = 667 - 8 - (se.cta.y + se.cta.h);
    expect(se.art.y).toBeGreaterThan(20);
    expect(Math.abs(below - se.art.y)).toBeLessThanOrEqual(1);
    const ip = menuPlace(390, 844, 3),
      A = MENU_LAYOUT.phone;
    expect(ip.cta.y).toBe(A.cta.y * 3);
    expect(ip.panel).toEqual({ x: A.panel.x * 3, y: A.panel.y * 3, w: A.panel.w * 3, h: A.panel.h * 3 });
  });

  it('PC ×3 (960×540, 1920×1080 Retina): CTA 36 → 44; panel ayaklara kadar uzar, CTA dibe iner, PANEL_MIN', () => {
    const p = menuPlace(960, 540, 1),
      A = MENU_LAYOUT.pc;
    expect(p.u).toBe(3);
    expect(p.cta.h).toBe(44);
    expect(p.panel.h).toBeGreaterThanOrEqual(PANEL_MIN);
    expect(p.panel.y).toBeGreaterThanOrEqual(Math.max(...p.feet.map((f) => f.y)) + 2);
    expect(p.cta.y + p.cta.h).toBeLessThanOrEqual(540);
    expect(p.cta.y + p.cta.h).toBeGreaterThanOrEqual((A.cta.y + A.cta.h) * 3);
  });

  it('PC ×2 (1440×900): panel ayaklara binmez, CTA tuvalin altındaki boş yere iner', () => {
    const p = menuPlace(720, 450, 2);
    expect(p.u).toBe(2);
    expect(p.panel.y).toBeGreaterThanOrEqual(Math.max(...p.feet.map((f) => f.y)) + 2);
    expect(p.panel.h).toBeGreaterThanOrEqual(PANEL_MIN + 6);
    expect(p.cta.y + p.cta.h).toBeGreaterThan(p.art.y + p.art.h);
    expect(p.cta.y + p.cta.h).toBeLessThanOrEqual(450 - 8);
    // T36: düğme koyu bantta değil sahne uzantısında
    expect(p.stage.y + p.stage.h).toBeGreaterThanOrEqual(p.cta.y + p.cta.h);
    expect(p.stage.y + p.stage.h).toBeLessThanOrEqual(450);
  });

  // T34 (Cenk: "buton yazıların üstüne biniyor"): CTA'nın üst kenarı ≥ panelin alt kenarı + odak çerçevesi payı
  it('çakışmama: her boyutta CTA üstü ≥ panel altı + CTA_GAP, panel ≥ PANEL_MIN', () => {
    const sizes: [number, number, number][] = [];
    for (let W = 320; W <= 2560; W += 37) for (let H = 320; H <= 1440; H += 41) sizes.push([W, H, 1]);
    for (const k of [1, 2, 2.625, 3]) sizes.push([1280 / Math.min(k, 2), 720 / Math.min(k, 2), k]);
    for (const [W, H, k] of sizes) {
      const p = menuPlace(W, H, k),
        tag = `${W}×${H} k${k}`;
      expect(p.cta.y, tag).toBeGreaterThanOrEqual(p.panel.y + p.panel.h + CTA_GAP - 1e-6);
      expect(p.panel.h, tag).toBeGreaterThanOrEqual(PANEL_MIN - 1e-6);
      expect(p.cta.y + p.cta.h, tag).toBeLessThanOrEqual(H + 0.5);
    }
  });

  it('çentik: rozet ve dişli güvenli alanın altında; ev çubuğu: CTA yukarı kayar, ayaklara değmez', () => {
    const sa = { top: 59, bottom: 34, left: 0, right: 0 },
      p = menuPlace(390, 844, 3, sa);
    expect(p.badge.y).toBeGreaterThanOrEqual(sa.top);
    expect(p.gear.y).toBeGreaterThanOrEqual(sa.top);
    expect(p.cta.y + p.cta.h).toBeLessThanOrEqual(844 - sa.bottom);
    expect(p.panel.y).toBeGreaterThan(Math.max(...p.feet.map((f) => f.y)));
    // güvenli alan yokken sanattaki yerinde
    const q = menuPlace(390, 844, 3);
    expect(q.cta.y).toBe(MENU_LAYOUT.phone.cta.y * 3);
  });

  it('Ayarlar düğmesi sanattaki dişliden büyük (yazılı, ≥ 44 pt), ekranda', () => {
    const p = menuPlace(960, 540, 1);
    expect(p.gear.w).toBeLessThan(MIN_TAP);
    expect(p.gearHit.h).toBe(MIN_TAP);
    expect(p.gearHit.w).toBeGreaterThan(MIN_TAP);
    expect(p.gearHit.x + p.gearHit.w).toBeLessThanOrEqual(960);
    expect(p.gearHit.y).toBeGreaterThanOrEqual(0);
  });

  it('şerit sırası sanattaki gibi (soldan sağa Hikâye, Survivor, Fazla Mesai)', () => {
    for (const [W, H] of [
      [390, 844],
      [1280, 720],
    ]) {
      const p = menuPlace(W, H, 1);
      expect(p.lanes[0].x).toBeLessThan(p.lanes[1].x);
      expect(p.lanes[1].x).toBeLessThan(p.lanes[2].x);
    }
  });
});
