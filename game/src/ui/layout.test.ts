import { describe, expect, it } from 'vitest';
import {
  TOUCH_MIN,
  computeLayout,
  layoutDiffers,
  overlaps,
  pickProfile,
  pickScale,
  sheetWide,
  worldZoom,
  type InputMode,
  type Insets,
  type Layout,
  type Rect,
} from './layout';

const NO: Insets = { t: 0, b: 0, l: 0, r: 0 };
const L = (cssW: number, cssH: number, dpr: number, input: InputMode = 'mouse', safe: Insets = NO) =>
  computeLayout({ cssW, cssH, dpr, safe, input });

// docs/ux/layout-system.md §2.3 tablosu: cihaz, profil, uiScale, mantıksal, kompakt, dünya zoom, görüş
const TABLE: [string, number, number, number, InputMode, string, number, number, number, boolean, number][] =
  [
    // FB4 (2026-12-03): masaüstünde tek piksel kuralı k = ⌊kısa kenar cihaz px / 540 + 0,25⌋, dünya zoom'u = DPR × s
    ['1080p', 1920, 1080, 1, 'mouse', 'DESKTOP', 2, 960, 540, false, 2],
    ['1080p tarayıcı', 1920, 960, 1, 'mouse', 'DESKTOP', 2, 960, 480, false, 2],
    ['1080p tarayıcı + bant', 1920, 865, 1, 'mouse', 'DESKTOP', 2, 960, 433, true, 2],
    ['1440p', 2560, 1440, 1, 'mouse', 'DESKTOP', 2, 1280, 720, false, 2],
    ['4K', 3840, 2160, 1, 'mouse', 'DESKTOP', 4, 960, 540, false, 4],
    // Cenk'in cihazı (FB4 netleştirme): MacBook Pro 14" tam ekran / pencereli, MacBook 1440×900 pencereli
    ['MacBook Pro 14', 1512, 982, 2, 'mouse', 'DESKTOP', 1.5, 1008, 655, false, 3],
    ['MacBook Pro 14 pencere', 1512, 892, 2, 'mouse', 'DESKTOP', 1.5, 1008, 595, false, 3],
    ['MacBook pencere', 1440, 810, 2, 'mouse', 'DESKTOP', 1.5, 960, 540, false, 3],
    ['MacBook', 1440, 900, 2, 'mouse', 'DESKTOP', 1.5, 960, 600, false, 3],
    ['MacBook Air (tarayıcı)', 1470, 830, 2, 'mouse', 'DESKTOP', 1.5, 980, 553, false, 3],
    ['1366', 1366, 768, 1, 'mouse', 'DESKTOP', 1, 1366, 768, false, 1],
    ['Deck', 1280, 800, 1, 'mouse', 'DESKTOP', 1, 1280, 800, false, 1],
    ['720p', 1280, 720, 1, 'mouse', 'DESKTOP', 1, 1280, 720, false, 1],
    ['1024', 1024, 768, 1, 'mouse', 'DESKTOP', 1, 1024, 768, false, 1],
    ['ultrawide', 3440, 1440, 1, 'mouse', 'DESKTOP', 2, 1720, 720, false, 2],
    ['iPad yatay', 1180, 820, 2, 'touch', 'DESKTOP', 1.5, 787, 547, false, 3],
    ['iPhone 17', 402, 874, 3, 'touch', 'PHONE', 1, 402, 874, false, 4],
    ['390', 390, 844, 3, 'touch', 'PHONE', 1, 390, 844, false, 4],
    ['Pro Max', 430, 932, 3, 'touch', 'PHONE', 1, 430, 932, false, 4],
    ['SE', 375, 667, 2, 'touch', 'PHONE', 1, 375, 667, true, 2],
    ['Android', 360, 800, 3, 'touch', 'PHONE', 1, 360, 800, false, 4],
    ['iPad', 820, 1180, 2, 'touch', 'TABLET', 1.5, 547, 787, false, 4],
    ['iPad mini', 744, 1133, 2, 'touch', 'TABLET', 1.5, 496, 755, false, 4],
  ];

const inside = (r: Rect, W: number, H: number, e: Insets) =>
  r.x >= e.l - 1e-6 && r.y >= e.t - 1e-6 && r.x + r.w <= W - e.r + 1e-6 && r.y + r.h <= H - e.b + 1e-6;

describe('düzen: §2.3 tablosu', () => {
  for (const [name, w, h, dpr, input, profile, s, W, H, compact, zoom] of TABLE)
    it(`${name} ${w}×${h}@${dpr} → ${profile} s=${s} ${W}×${H} z=${zoom}`, () => {
      const l = L(w, h, dpr, input);
      expect(l.profile).toBe(profile);
      expect(l.s).toBe(s);
      expect([l.W, l.H]).toEqual([W, H]);
      expect(l.compact).toBe(compact);
      expect(l.world.zoom).toBe(zoom);
      // DPR × uiScale her zaman tam sayı
      expect(Math.abs(l.dpr * l.s - Math.round(l.dpr * l.s))).toBeLessThan(1e-9);
    });
  it('görüş: PC kısa kenar ≥ 432 (1080p 960×540; bantlı tarayıcı 433), telefon iPhone 17 ≈ 302×656 (değişmedi)', () => {
    const pc = L(1920, 1080, 1).world;
    expect([pc.viewW, pc.viewH]).toEqual([960, 540]);
    const ph = L(402, 874, 3, 'touch').world;
    expect(Math.round(ph.viewW)).toBe(302);
    expect(Math.round(ph.viewH)).toBe(656);
    for (const [, w, h, dpr, input, profile] of TABLE) {
      const v = L(w, h, dpr, input).world;
      if (profile === 'DESKTOP') {
        expect(Math.min(v.viewW, v.viewH)).toBeGreaterThanOrEqual(432);
        expect(Math.min(v.viewW, v.viewH)).toBeLessThan(1080);
      } else {
        const a = v.viewW * v.viewH;
        expect(a).toBeGreaterThan(140_000);
        expect(a).toBeLessThan(320_000);
      }
    }
  });
  it('masaüstü tek kural: dünya pikseli = arayüz pikseli (zoom = DPR × s), tam sayı', () => {
    for (const [, w, h, dpr, input, profile] of TABLE) {
      if (profile !== 'DESKTOP') continue;
      const l = L(w, h, dpr, input);
      expect(l.world.zoom).toBeCloseTo(l.dpr * l.s, 9);
    }
  });
  it('Windows %125/%150 ve tarayıcı yakınlaştırması: 1080p ile aynı görünüm, tam sayı cihaz pikseli', () => {
    for (const [w, h, dpr] of [
      [1536, 864, 1.25],
      [1280, 720, 1.5],
      [1745.4545, 981.8182, 1.1],
      [1600, 900, 1.2],
    ]) {
      const l = L(w, h, dpr);
      expect(Math.abs(l.dpr * l.s - Math.round(l.dpr * l.s))).toBeLessThan(1e-6);
      expect([l.W, l.H]).toEqual([960, 540]);
      expect(l.world.zoom).toBe(2);
      expect([Math.round(l.world.viewW), Math.round(l.world.viewH)]).toEqual([960, 540]);
    }
  });
  it('Retina küçük pencere: arayüz yarıya inmez (s ≥ 0,65)', () => {
    const l = L(900, 620, 2);
    expect(l.s).toBeGreaterThanOrEqual(1);
  });
});

describe('düzen: histerezis', () => {
  it('eşik çevresinde ±8 px dalgalanmada profil değişmez', () => {
    // telefon ↔ masaüstü eşiği: kısa kenar 600
    let p = pickProfile(1000, 610);
    expect(p).toBe('DESKTOP');
    for (const h of [602, 594, 598, 606, 592]) {
      p = pickProfile(1000, h, p);
      expect(p).toBe('DESKTOP');
    }
    // 32 px'ten fazla düşünce değişir
    expect(pickProfile(1000, 560, 'DESKTOP')).toBe('PHONE');
    // ve geri dönmek için 32 px aşmak gerekir
    expect(pickProfile(1000, 620, 'PHONE')).toBe('PHONE');
    expect(pickProfile(1000, 640, 'PHONE')).toBe('DESKTOP');
  });
  it('tablet ↔ masaüstü (genişlik 1100) eşiğinde de bant var', () => {
    expect(pickProfile(1104, 1300, 'TABLET')).toBe('TABLET');
    expect(pickProfile(1096, 1300, 'DESKTOP')).toBe('DESKTOP');
    expect(pickProfile(1096, 1300)).toBe('TABLET');
  });
  it('dünya zoom histerezisi: alan %15 içindeyse mevcut z kalır', () => {
    expect(worldZoom(1920, 1080, false)).toBe(3);
    // 1600×1000: z 3 → 533×333 (178k), z 2 → 800×500 (400k); 3 seçilir
    expect(worldZoom(1600, 1000, false)).toBe(3);
    // geçersiz önceki (yükseklik < 320) korunmaz
    expect(worldZoom(1280, 720, false, 3)).toBe(2);
    // aday 4 iken önceki 5'in alanı %15'ten uzak: değişir
    expect(worldZoom(1206, 2622, true, 5)).toBe(4);
  });
  it('pickScale: telefon hep 1, tablet ≥ 480×720 mantıksal', () => {
    expect(pickScale('PHONE', 430, 932, 3)).toBe(1);
    expect(pickScale('TABLET', 820, 1180, 2)).toBe(1.5);
    expect(pickScale('DESKTOP', 600, 400, 1)).toBe(1); // alt sınırın altında: s=1
  });
});

const ALL = (l: Layout): [string, Rect][] => {
  const h = l.hud,
    u = h.ulti,
    out: [string, Rect][] = [
      ['A', h.identity],
      ['B', h.clock],
      ['C1', h.ticket],
      ['C2', h.pause],
      ['D', { x: u.cx - u.d / 2, y: u.cy - u.d / 2, w: u.d, h: u.d }], // görsel halka; dokunma alanı kenar payına taşabilir
      ['E', h.toast],
      ['F', h.chips],
      ['G', h.hint],
    ];
  if (h.keys) out.push(['H', h.keys]);
  if (h.notice) out.push(['N', h.notice]);
  return out;
};

describe('düzen: HUD bölgeleri', () => {
  for (const [name, w, h, dpr, input] of TABLE) {
    const l = L(w, h, dpr, input);
    if (l.profile !== 'DESKTOP') continue;
    it(`${name}: bölgeler edge içinde ve kesişmiyor`, () => {
      const rs = ALL(l);
      for (const [k, r] of rs) expect(inside(r, l.W, l.H, l.edge), `${k} ${JSON.stringify(r)}`).toBe(true);
      for (let a = 0; a < rs.length; a++)
        for (let b = a + 1; b < rs.length; b++)
          expect(overlaps(rs[a][1], rs[b][1]), `${rs[a][0]} × ${rs[b][0]}`).toBe(false);
    });
  }
  it('FB4 oyun alanı güvenli bölgesi: ortada %40 × %40; HUD, bildirim, çipler (4 satır), toast, ipucu dışında', () => {
    for (const [name, w, h, dpr, input] of TABLE) {
      const l = L(w, h, dpr, input),
        hd = l.hud;
      if (l.profile !== 'DESKTOP') {
        expect(hd.safePlay, name).toBeNull();
        continue;
      }
      const sp = hd.safePlay!;
      expect(Math.abs(sp.x + sp.w / 2 - l.W / 2), name).toBeLessThanOrEqual(1);
      expect(Math.abs(sp.y + sp.h / 2 - l.H / 2), name).toBeLessThanOrEqual(1);
      expect(sp.w / l.W, name).toBeCloseTo(0.4, 2);
      // çip yığını en çok 4 satır (3 + "+N etki"), satır 28 + 4; bildirim kartı 3 satır alt metinle ~130
      const chips4 = { ...hd.chips, h: 4 * 32 },
        notice = { ...hd.notice!, h: 130 };
      for (const [k, r] of [...ALL(l), ['F4', chips4] as [string, Rect], ['N3', notice] as [string, Rect]])
        expect(overlaps(r, sp), `${name}: ${k} ${JSON.stringify(r)} × güvenli ${JSON.stringify(sp)}`).toBe(
          false,
        );
      expect(hd.notice!.w, name).toBeGreaterThanOrEqual(200);
    }
  });
  it('masaüstü simetri: sol ve sağ kenar boşluğu eşit (m)', () => {
    for (const [, w, h, dpr, input] of TABLE) {
      const l = L(w, h, dpr, input);
      if (l.profile !== 'DESKTOP') continue;
      const hd = l.hud;
      expect(hd.identity.x).toBe(l.edge.l);
      expect(l.W - (hd.pause.x + hd.pause.w)).toBe(l.edge.r);
      expect(hd.identity.y).toBe(hd.pause.y);
      expect(l.edge.l).toBe(l.m);
    }
  });
  it('1366 kompakt: saat ↔ kimlik ve saat ↔ ticket arası ≥ 8', () => {
    const hd = L(1366, 768, 1).hud;
    expect(hd.clock.x - (hd.identity.x + hd.identity.w)).toBeGreaterThanOrEqual(8);
    expect(hd.ticket.x - (hd.clock.x + hd.clock.w)).toBeGreaterThanOrEqual(8);
  });
  it('ulti: PC fare sol orta Ø80, iPad yatay sol alt Ø72, telefon sol alt Ø64', () => {
    const pc = L(1920, 1080, 1).hud.ulti;
    expect([pc.d, pc.at, pc.cx, pc.cy, pc.key]).toEqual([80, 'middle', 24 + 40, 270, true]);
    const ip = L(1180, 820, 2, 'touch').hud.ulti;
    expect([ip.d, ip.at, ip.hit, ip.key]).toEqual([72, 'bottom', 88, false]);
    const ph = L(402, 874, 3, 'touch', { t: 47, b: 34, l: 0, r: 0 }).hud.ulti;
    expect([ph.d, ph.at, ph.cx, ph.cy, ph.hit]).toEqual([64, 'bottom', 48, 874 - 34 - 20 - 32, 80]);
    expect(L(375, 667, 2, 'touch').hud.ulti.hit).toBe(72); // SE
  });
  it('dokunmatik profilde her basılabilir ≥ 44×44', () => {
    for (const [, w, h, dpr, input] of TABLE) {
      const l = L(w, h, dpr, input);
      if (l.input !== 'touch') continue;
      expect(l.hud.pause.w).toBeGreaterThanOrEqual(TOUCH_MIN);
      expect(l.hud.pause.h).toBeGreaterThanOrEqual(TOUCH_MIN);
      expect(l.hud.ulti.hit).toBeGreaterThanOrEqual(TOUCH_MIN);
    }
  });
  it('telefon şeridi: güvenli alan üstünden, mola sağ üstte, şerit 112 + çentik', () => {
    const l = L(402, 874, 3, 'touch', { t: 47, b: 34, l: 0, r: 0 }),
      hd = l.hud;
    expect(hd.kind).toBe('strip');
    expect(hd.strip).toEqual({ h: 47 + 112, hNoUlti: 47 + 96 });
    expect(hd.pause).toEqual({ x: 402 - 12 - 44, y: 47 + 8, w: 44, h: 44 });
    expect(hd.keys).toBeNull();
    expect(l.world.followOffsetY).toBe(-Math.round((47 + 112) / 2));
    // eylem bölgeleri alt güvenli alanın 16 px üstünde biter
    expect(hd.ulti.cy + hd.ulti.d / 2).toBeLessThanOrEqual(874 - 34 - 16);
  });
  it('tuş ipuçları yalnız fare modunda', () => {
    expect(L(1920, 1080, 1, 'mouse').hud.keys).not.toBeNull();
    expect(L(1920, 1080, 1, 'touch').hud.keys).toBeNull();
  });
});

describe('düzen: terfi kartları', () => {
  for (const [name, w, h, dpr, input] of TABLE) {
    for (const n of [2, 3, 4]) {
      it(`${name} ${n} kart sığıyor ve alt güvenli alanın üstünde`, () => {
        const sa = input === 'touch' && h > w ? { t: 47, b: 34, l: 0, r: 0 } : NO;
        const l = L(w, h, dpr, input, sa),
          c = l.cards(n);
        expect(c.cards).toHaveLength(n);
        for (const r of c.cards) {
          expect(r.x).toBeGreaterThanOrEqual(0);
          expect(r.x + r.w).toBeLessThanOrEqual(l.W);
          expect(r.y + r.h).toBeLessThanOrEqual(l.H - l.safe.b - 16);
        }
        expect(c.title.y).toBeGreaterThanOrEqual(0);
        for (let a = 0; a < n - 1; a++) expect(overlaps(c.cards[a], c.cards[a + 1])).toBe(false);
        // eylem satırı kartların altında, ekranda, tuş satırıyla çakışmaz (Faz D §3.8)
        const a = c.actions;
        expect(a.y).toBeGreaterThanOrEqual(c.cards[0].y + c.cards[0].h);
        expect(a.y + a.h).toBeLessThanOrEqual(l.H - l.safe.b);
        expect(a.x).toBeGreaterThanOrEqual(0);
        expect(a.x + a.w).toBeLessThanOrEqual(l.W);
        if (c.keys) expect(a.y + a.h).toBeLessThanOrEqual(c.keys.y);
        // hiçbir kart çok küçülmez (metin < 12 olmasın diye en az yükseklik)
        expect(c.cards[0].h).toBeGreaterThanOrEqual(l.profile === 'DESKTOP' ? 236 : 96);
        if (l.profile === 'DESKTOP') expect(c.kind).toBe('row');
        else expect(c.kind).toBe('stack');
      });
    }
  }
  it('PC 1920: 3 kart 264×308, 24 aralık, ortalı, y=120; 4 kart 210; eylem satırı y=440', () => {
    const c = L(1920, 1080, 1).cards(3);
    expect(c.cards.map((r) => [r.x, r.y, r.w, r.h])).toEqual([
      [60, 120, 264, 308],
      [348, 120, 264, 308],
      [636, 120, 264, 308],
    ]);
    expect(c.actions.y).toBe(440);
    expect(c.actions.w).toBe(816);
    expect(c.keys?.y).toBe(496);
    expect(L(1920, 1080, 1).cards(4).cardW).toBe(210);
    // boşluk şikâyeti: 3 kart ekran genişliğinin %80+'ı
    expect((3 * 264 + 48) / 960).toBeGreaterThan(0.8);
  });
  it('PC 1366 ve Deck (FB4: s 1, kompakt değil): tam kart 264×308 + tuş satırı', () => {
    const a = L(1366, 768, 1).cards(3);
    expect([a.cardW, a.cardH]).toEqual([264, 308]);
    expect(a.keys).not.toBeNull();
    const d = L(1280, 800, 1).cards(3);
    expect([d.cardW, d.cardH]).toEqual([264, 308]);
    expect(d.keys).not.toBeNull();
  });
  it('telefon 402×874: kartlar 116, 3 kart y=320–684, eylem 696–792', () => {
    const c = L(402, 874, 3, 'touch', { t: 47, b: 34, l: 0, r: 0 }).cards(3);
    expect(c.cardH).toBe(116);
    expect(c.cards[0].y).toBe(320);
    expect(c.cards[2].y + c.cards[2].h).toBe(684);
    expect([c.actions.y, c.actions.y + c.actions.h]).toEqual([696, 792]);
    expect(L(375, 667, 2, 'touch', { t: 20, b: 0, l: 0, r: 0 }).cards(3).cardH).toBe(96);
  });
  it('telefon: kart bloğu alta yaslı (başparmak bölgesi; eylem satırları altında)', () => {
    const l = L(390, 844, 3, 'touch', { t: 47, b: 34, l: 0, r: 0 }),
      c = l.cards(3);
    expect(c.cards[0].y).toBeGreaterThan(l.H * 0.33);
    expect(c.actions.y + c.actions.h).toBeGreaterThan(l.H * 0.85);
    expect(c.keys).toBeNull();
  });
});

describe('düzen: diğer', () => {
  it('ultrawide sahne ortalı, en çok H×2,33', () => {
    const l = L(3440, 1440, 1);
    expect(l.stage.w).toBe(Math.round(720 * 2.33));
    expect(l.stage.x).toBe(Math.round((l.W - l.stage.w) / 2));
    expect(L(1920, 1080, 1).stage).toEqual({ x: 0, y: 0, w: 960, h: 540 });
  });
  it('tek kolon: telefonda min(W − 2m, max), masaüstünde ortalı', () => {
    expect(L(402, 874, 3, 'touch').column(440)).toEqual({ x: 12, y: 0, w: 378, h: 874 });
    const c = L(1920, 1080, 1).column(480);
    expect(c).toEqual({ x: 240, y: 0, w: 480, h: 540 });
  });
  it('Title: masaüstünde iki sütun (sahne + panel), telefonda tek kolon', () => {
    const t = L(1920, 1080, 1).title;
    expect(t.kind).toBe('split');
    expect([t.stage.x, t.panel.x, t.panel.x + t.panel.w]).toEqual([24, 560, 936]);
    expect(t.heroK).toBe(3);
    const k = L(1366, 768, 1).title;
    expect([k.stage.x, k.panel.x, k.heroK]).toEqual([24, 560, 3]);
    expect(L(402, 874, 3, 'touch').title.kind).toBe('column');
  });
  it('Title (F5B): yatay telefon / 960×540 pencere iki sütun, çentik payı dışarıda; dar yatay tek kolon', () => {
    const a = L(960, 540, 1);
    expect(a.profile).toBe('PHONE');
    expect(a.title.kind).toBe('split');
    expect(a.title.panel.x + a.title.panel.w).toBeLessThanOrEqual(a.W - a.m);
    const n = L(874, 402, 3, 'touch', { t: 0, b: 21, l: 59, r: 59 }).title;
    expect(n.kind).toBe('split');
    expect(n.stage.x).toBeGreaterThanOrEqual(12 + 59);
    expect(n.panel.x + n.panel.w).toBeLessThanOrEqual(874 - 12 - 59);
    expect(n.keys).toBeNull();
    expect(L(667, 375, 2, 'touch').title.kind).toBe('split');
    expect(L(568, 320, 2, 'touch').title.kind).toBe('column');
  });
  it('layoutDiffers: aynı ölçü aynı düzen; ölçek/ölçü/girdi değişince farklı', () => {
    const a = L(1920, 1080, 1);
    expect(layoutDiffers(a, L(1920, 1080, 1))).toBe(false);
    expect(layoutDiffers(a, L(1366, 768, 1))).toBe(true);
    expect(layoutDiffers(a, L(1920, 1080, 1, 'touch'))).toBe(true);
    expect(layoutDiffers(null, a)).toBe(true);
  });
});

describe('düzen: yeniden kurulum', () => {
  it('telefonda yalnız boyut oynaması sahneyi yeniden kurmaz; masaüstünde kurar', async () => {
    const { needsRebuild } = await import('./layout');
    const ph = L(402, 812, 3, 'touch'),
      ph2 = L(402, 874, 3, 'touch');
    expect(needsRebuild(ph, ph2)).toBe(false);
    expect(needsRebuild(L(1920, 1080, 1), L(1366, 768, 1))).toBe(true);
    expect(needsRebuild(L(1920, 1080, 1), L(1910, 1080, 1))).toBe(true);
    expect(needsRebuild(L(1920, 1080, 1), L(1920, 1080, 1))).toBe(false);
    expect(needsRebuild(ph, L(820, 1180, 2, 'touch'))).toBe(true); // telefon → tablet
  });
});

describe('düzen: Özlük/Sicil ızgarası (§6.2)', () => {
  it('telefon ve tablette yok (sahneler bugünkü tek kolonla)', () => {
    expect(L(402, 874, 3, 'touch').sheet).toBeNull();
    expect(L(820, 1180, 2, 'touch').sheet).toBeNull();
  });
  it('1080p: 720 genişlik ortalı, iki sütun 352 + 16, düğme sağ sütun altında, tuş ipucu solda', () => {
    const g = L(1920, 1080, 1).sheet!;
    expect([g.x, g.w, g.cols, g.colW, g.gap, g.top]).toEqual([120, 720, 2, 352, 16, 24]);
    expect(g.btn).toEqual({ x: 488, y: 540 - 24 - 44, w: 352, h: 44 });
    expect(g.keys).toEqual({ x: 120, y: 540 - 24 - 44 + 13, w: 352, h: 18 });
    expect(g.x - 0).toBe(960 - (g.x + g.w)); // simetri
  });
  it('1366 (FB4: 1366×768 mantıksal): 720 ortalı, iki sütun 352; dokunmatikte tuş ipucu yok', () => {
    const g = L(1366, 768, 1).sheet!;
    expect([g.w, g.cols, g.colW]).toEqual([720, 2, 352]);
    expect(Math.abs(g.x - (1366 - (g.x + g.w)))).toBeLessThanOrEqual(1); // tek W: ±1 px
    expect(L(1180, 820, 2, 'touch').sheet!.keys).toBeNull();
  });
  it('her masaüstü satırında ızgara kenar çerçevesinde, sütunlar ≥ 288, kenarlar ızgaraya oturur', () => {
    for (const [name, w, h, dpr, inp, prof] of TABLE) {
      if (prof !== 'DESKTOP') continue;
      const l = L(w, h, dpr, inp),
        g = l.sheet!;
      expect(g, name).not.toBeNull();
      expect(g.x, name).toBeGreaterThanOrEqual(l.edge.l);
      expect(g.x + g.w, name).toBeLessThanOrEqual(l.W - l.edge.r + 1);
      expect(g.btn.y + g.btn.h, name).toBeLessThanOrEqual(l.H - l.edge.b);
      if (g.cols === 2) expect(g.colW, name).toBeGreaterThanOrEqual(288);
      expect(g.btn.h).toBe(TOUCH_MIN);
    }
  });
  it('yan güvenli alan (?sa=t,b,l,r) içe iter', () => {
    const g = L(1180, 820, 2, 'touch', { t: 0, b: 0, l: 60, r: 0 }).sheet!,
      l0 = L(1180, 820, 2, 'touch').sheet!;
    expect(g.x).toBeGreaterThan(l0.x - 1);
    expect(g.x).toBeGreaterThanOrEqual(24 + 40);
  });
});

describe('Ayarlar paneli sütunları', () => {
  it('telefon ve 1080p tek sütun; 1366 (683×384) iki sütun', async () => {
    const { settingsCols } = await import('./layout');
    expect(settingsCols(402, 874, 6)).toBe(1);
    expect(settingsCols(375, 667, 6)).toBe(1);
    expect(settingsCols(960, 540, 6)).toBe(1);
    expect(settingsCols(683, 384, 6)).toBe(2);
    expect(settingsCols(640, 360, 5)).toBe(1); // iki sütun da sığmıyor: tek sütun kalır (taşar ama dar)
    expect(settingsCols(683, 384, 1)).toBe(1);
  });
});

describe('sheetWide: alçak ve geniş pencerede Özlük üç sütun', () => {
  const at = (W: number, H: number) => {
    const l = computeLayout({ cssW: W, cssH: H, dpr: 1, safe: { t: 0, b: 0, l: 0, r: 0 }, input: 'mouse' });
    return { l, g: sheetWide(l.sheet!, l.W, l.H, 128) };
  };
  it('1280×600: üç okunur sütun, Geri düğmesine değmez, düğme son sütunun altında', () => {
    const { l, g } = at(1280, 600);
    expect(g.cols).toBe(3);
    expect(g.colW).toBeGreaterThanOrEqual(320);
    expect(g.x).toBeGreaterThanOrEqual(128);
    expect(g.x + g.w).toBeLessThanOrEqual(l.W - 128);
    expect(g.btn.x + g.btn.w).toBe(g.x + g.w);
  });
  it('yüksek ya da dar pencere aynen iki sütun', () => {
    for (const [W, H] of [
      [1366, 768],
      [1920, 1080],
      [1024, 600],
    ])
      expect(at(W, H).g.cols).toBe(2);
  });
});
