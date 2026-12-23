import { describe, expect, it } from 'vitest';
import MODES_JSON from '../data/modes.json';
import { MODE_IDS, MODES } from '../systems/mode';
import { EDGE_PAD, RING_PAD, spawnDist } from '../systems/spawn-ring';
import {
  CAMERAS,
  camTrial,
  cameraFor,
  cameraOf,
  charZoom,
  modeWorld,
  ringEdge,
  validateCameras,
} from './camera-mode';
import { computeLayout, type InputMode } from './layout';

/**
 * 1b mod kamerası (survivor-mode §13, docs/ux/2026-12-17-survivor-camera.md; Cenk 2026-12-17 "survivorda deneyelim,
 * beğenirsem tüm modlarda olur"; 2026-12-23 "hikaye modunda da survivor uzaklığı kullanalım"): bütün modlar `wide`,
 * aralarında kamera zıplamaz (eğitim → Hikâye → fazla mesai). `classic` profili kural olarak durur, kullanan mod yok.
 */
type Dev = [name: string, w: number, h: number, dpr: number, input: InputMode, classic: number, wide: number];
// UX §5 tablosu (bugün → önerilen). PC'de deskK, ikisi aynı.
const DEVS: Dev[] = [
  ['iPhone 390×844', 390, 844, 3, 'touch', 4, 3],
  ['iPhone 17 402×874', 402, 874, 3, 'touch', 4, 3],
  ['SE 375×667', 375, 667, 2, 'touch', 2, 2],
  ['320×568', 320, 568, 2, 'touch', 2, 2],
  ['telefon yatay 844×390', 844, 390, 3, 'touch', 3, 3],
  ['iPad 820×1180', 820, 1180, 2, 'touch', 4, 4],
  ['PC 1920×1080', 1920, 1080, 1, 'mouse', 2, 2],
  ['PC 1366×768', 1366, 768, 1, 'mouse', 1, 1],
  ['MacBook 1440×900', 1440, 900, 2, 'mouse', 3, 3],
];
const lay = ([, w, h, dpr, input]: Dev) =>
  computeLayout({ cssW: w, cssH: h, dpr, input, safe: { t: 0, b: 0, l: 0, r: 0 }, hud2: true });

describe('modes.json kamera', () => {
  it('profiller geçerli; bütün modlar wide', () => {
    expect(validateCameras()).toEqual([]);
    expect(Object.keys(MODES_JSON.cameras).sort()).toEqual(['classic', 'wide']);
    for (const id of MODE_IDS) expect(MODES[id].camera, id).toBe('wide');
    expect(cameraOf('survivor')).toBe(CAMERAS.wide);
    expect(cameraOf('story')).toBe(CAMERAS.wide);
  });
  it('mülakat kapalı Survivor (eski takvimli gün, testler/bot) Hikâye kamerasıyla', () => {
    expect(cameraFor({ mode: 'survivor', iv: true })).toBe(CAMERAS.wide);
    expect(cameraFor({ mode: 'survivor', iv: false })).toBe(cameraOf('story'));
    expect(cameraFor({ mode: 'survivor' })).toBe(cameraOf('story'));
    expect(cameraFor({ mode: 'overtime' })).toBe(CAMERAS.wide);
  });
  it('sayılar veride (kural UX §4)', () => {
    const w = CAMERAS.wide;
    expect([w.zoom, w.ring, w.minCharPx, w.charH, w.halfView]).toEqual(['char', 'edge', 30, 34, 190]);
    expect(ringEdge(CAMERAS.classic)).toBe(false);
    expect(ringEdge(CAMERAS.wide)).toBe(true);
  });
});

describe('mod başına zoom', () => {
  for (const d of DEVS)
    it(`${d[0]}: classic z${d[5]}, wide z${d[6]}`, () => {
      const L = lay(d);
      expect(L.world.zoom, 'bugünkü layout').toBe(d[5]);
      // classic: layout.world'ün kendisi (aynı nesne)
      expect(modeWorld(L, CAMERAS.classic)).toBe(L.world);
      const W = modeWorld(L, CAMERAS.wide);
      for (const id of MODE_IDS) expect(modeWorld(L, cameraOf(id)).zoom, id).toBe(d[6]);
      expect(W.zoom).toBe(d[6]);
      expect(Number.isInteger(W.zoom)).toBe(true);
      // cihaz pikseli aynı ekran: görüş = cihaz px / zoom; takip ofseti (mantıksal px) değişmez
      expect(W.viewW * W.zoom).toBeCloseTo(L.world.viewW * L.world.zoom, 6);
      expect(W.viewH * W.zoom).toBeCloseTo(L.world.viewH * L.world.zoom, 6);
      expect(W.followOffsetY).toBe(L.world.followOffsetY);
      // masaüstü (DPR/PC eşlemesi) değişmez
      if (L.profile === 'DESKTOP') expect(W).toBe(L.world);
    });
  it('iPhone z3: kısa eksen yarı görüşü ≥ 190, karakter ≥ 30 css px', () => {
    for (const d of DEVS.filter(([n]) => n.startsWith('iPhone'))) {
      const W = modeWorld(lay(d), CAMERAS.wide);
      expect(Math.min(W.viewW, W.viewH) / 2).toBeGreaterThanOrEqual(190);
      expect((34 * W.zoom) / d[3]).toBeGreaterThanOrEqual(30);
    }
  });
  it('kural hesabı (ölçülmeyen cihazlar, UX §5 son paragraf)', () => {
    const w = CAMERAS.wide,
      z = (cw: number, ch: number, dpr: number) => charZoom(cw * dpr, ch * dpr, dpr, w);
    expect(z(393, 852, 3)).toBe(3);
    expect(z(430, 932, 3)).toBe(3);
    expect(z(375, 812, 3)).toBe(3);
    expect(z(360, 800, 3)).toBe(3);
    expect(z(412, 915, 2.625)).toBe(3);
    // çakışınca karakter kazanır (320 @2: yarı görüş 160 < 190 ama z1 karakteri 17 px yapar)
    expect(z(320, 568, 2)).toBe(2);
    // bozuk girdi
    expect(charZoom(0, 0, 3, w)).toBe(1);
    expect(charZoom(100, 100, NaN, w)).toBe(1);
    expect(charZoom(1170, 2532, 3, CAMERAS.classic)).toBe(1);
  });
});

describe('doğuş halkası (spawnDist edge)', () => {
  const vw = 390,
    vh = 844;
  it('edge yokken bugünkü kural: dikeyde köşegen halkası, yatayda kutu + EDGE_PAD', () => {
    for (const a of [0, 0.7, Math.PI / 2, 2.4]) {
      expect(spawnDist(vw, vh, a)).toBe(Math.hypot(vw, vh) / 2 + RING_PAD);
      expect(spawnDist(vw, vh, a, false)).toBe(spawnDist(vw, vh, a));
      expect(spawnDist(vh, vw, a, true)).toBe(spawnDist(vh, vw, a));
    }
  });
  it('edge: dikeyde de kutu kenarı + EDGE_PAD (yan 251, üst 478)', () => {
    expect(spawnDist(vw, vh, 0, true)).toBeCloseTo(vw / 2 + EDGE_PAD, 9);
    expect(spawnDist(vw, vh, Math.PI / 2, true)).toBeCloseTo(vh / 2 + EDGE_PAD, 9);
    // her açıda nokta, görüş kutusunun en yakın kenarından tam EDGE_PAD dışarıda (köşede de)
    for (const a of [0.3, Math.atan2(vh, vw), 1.2, 2.2, 4]) {
      const R = spawnDist(vw, vh, a, true),
        out = Math.max(Math.abs(R * Math.cos(a)) - vw / 2, Math.abs(R * Math.sin(a)) - vh / 2);
      expect(out).toBeCloseTo(EDGE_PAD, 6);
    }
    // yan/üst ekran dışı mesafe farkı 1 (eski kural: yan 290, üst 76)
    const side = spawnDist(vw, vh, 0, true) - vw / 2,
      top = spawnDist(vw, vh, Math.PI / 2, true) - vh / 2;
    expect(side / top).toBeCloseTo(1, 9);
  });
});

describe('?cam=mid denemesi (Cenk 2026-12-23)', () => {
  const mid = cameraFor({ mode: 'survivor', iv: true }, true);
  it('yalnız bağlantıyla açılır; bağlantısız kamera aynı nesne', () => {
    expect([camTrial('?cam=mid'), camTrial('?cam=far'), camTrial('')]).toEqual([true, false, false]);
    expect(cameraFor({ mode: 'survivor', iv: true })).toBe(CAMERAS.wide);
  });
  it('yoğun telefonda yarım basamak uzak; küçük telefon ve PC aynen', () => {
    for (const d of DEVS) {
      const L = lay(d),
        z = modeWorld(L, CAMERAS.wide).zoom,
        phone = d[3] >= 2.5 && L.profile !== 'DESKTOP';
      expect(modeWorld(L, mid).zoom, d[0]).toBe(phone ? z - 0.5 : z);
    }
  });
});
