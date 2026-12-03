import { contentPersonas } from './self-murat';
import { describe, expect, it } from 'vitest';
import { DOSSIER, OPENING } from '../data';
import { ORDER } from './unlocks';
import { OP_FIG_H } from '../art/opening';
import {
  AUTO_ADVANCE,
  CARD_ZONE,
  FlashGate,
  OPEN,
  cardZoneTop,
  continueLabel,
  coverFit,
  CARD_ZONE_WIDE,
  BROCHURE_ROOM,
  maskLine,
  maskPlan,
  PARK,
  parkClock,
  parkCues,
  parkEndMs,
  parkFit,
  parkFlash,
  parkSkip,
  parkStart,
  PARK_CUE_AT,
} from './opening-flow';
import { V3_MIN_H, V3_MIN_W, V3_T, openingTimeline } from '../art/opening-v3';

describe('açılış akışı (kapak)', () => {
  it('Cenk 2026-12-02: açılışta kendiliğinden geçiş kapalı (data/opening.json autoAdvance)', () => {
    expect(OPENING.autoAdvance).toBe(false);
    expect(AUTO_ADVANCE).toBe(false);
    expect(continueLabel(true)).toBe(OPENING.continue.touch);
    expect(continueLabel(false)).toBe(OPENING.continue.pointer);
    for (const l of [OPENING.continue.touch, OPENING.continue.pointer]) expect(l.length).toBeGreaterThan(0);
  });
  it('şimşek kapısı: saniyede en çok 3', () => {
    const g = new FlashGate();
    expect([0, 100, 200, 300].map((t) => g.allow(t))).toEqual([true, true, true, false]);
    expect(g.allow(1001)).toBe(true);
  });
  it('zaman çizelgesi: flaş ≤ 120 ms, sakin modda flaş yok; kısa açılış ≤ 1,5 sn; tam sekans ≤ 12 sn', () => {
    for (const short of [false, true]) {
      const p = maskPlan(short, false);
      expect(p.flash!.ms).toBeLessThanOrEqual(OPEN.flashMaxMs);
      expect(p.flash!.at + p.flash!.ms).toBeLessThanOrEqual(p.bolt[2]); // flaştan sonra tam şimşek görünür
      expect(p.steps.map((s) => s.t)).toEqual([1 / 3, 2 / 3, 1]);
      expect(p.steps.every((s, i) => i === 0 || s.at > p.steps[i - 1].at)).toBe(true);
      expect(p.leave).toBeGreaterThan(p.line);
      expect(p.ready).toBeGreaterThan(p.line); // etiket satırdan sonra
      expect(maskPlan(short, true).flash).toBeNull();
    }
    // kısa: giriş (150) + kart uçuşu (160) + çizelge + çıkış solması (160)
    expect(150 + 160 + maskPlan(true, false).leave + 160).toBeLessThanOrEqual(OPEN.shortMaxMs);
  });
  it('metinler: maske satırı ilk açılışta varsayılan, sonra havuzdan', () => {
    expect(maskLine(false, 0.99)).toBe(OPENING.maskDrop[0]);
    expect(maskLine(true, 0.99)).toBe(OPENING.maskDrop[OPENING.maskDrop.length - 1]);
    // FO7: park açılışı 08:59 (bir dakika sonra yıldırımla 09:00, mesai); prologun 05:40'ı ayrı sahne
    for (const l of OPENING.maskDrop) expect(l.startsWith('08:59 · ')).toBe(true);
  });
  it('kapak ölçeği: tam sayı, sahne ≥ en az, kart bölgesi sığar (telefon, SE, PC)', () => {
    const cases: [number, number, number, number, number][] = [
      // W, H, DPR, alt pay, beklenen k
      [402, 874, 3, 64, 9],
      [375, 667, 2, 30, 4],
    ];
    for (const [W, H, dpr, bottom, want] of cases) {
      const { k, L } = coverFit(W, H, dpr, bottom);
      expect(k, `${W}×${H}`).toBe(want);
      expect(Number.isInteger(k)).toBe(true);
      expect(((L.h - cardZoneTop(L)) * k) / dpr).toBeGreaterThanOrEqual(CARD_ZONE);
    }
  });
  it('kapak yatay ekranda (FB4) yakın: figür ekranın en az %35 boyu, kart bölgesi ve broşür payı sığar', () => {
    const cases: [number, number, number, number][] = [
      // mantıksal W, H, uiK (DPR × s), beklenen k (eskiden 1080p k 2: figür %23)
      [960, 540, 2, 4], // 1080p, Windows %125/%150, 4K (×2)
      [1280, 720, 2, 6], // 1440p
      [960, 600, 3, 7], // MacBook Retina 1440×900
      [1366, 768, 1, 3],
      [1280, 720, 1, 3],
    ];
    for (const [W, H, dpr, want] of cases) {
      const { k, L } = coverFit(W, H, dpr, 30);
      expect(k, `${W}×${H}@${dpr}`).toBe(want);
      expect(((L.h - cardZoneTop(L)) * k) / dpr, `${W}×${H}`).toBeGreaterThanOrEqual(CARD_ZONE_WIDE);
      expect((L.logo.y * k) / dpr, `${W}×${H} broşür payı`).toBeGreaterThanOrEqual(BROCHURE_ROOM);
      expect((OP_FIG_H * k) / dpr / H, `${W}×${H} figür`).toBeGreaterThanOrEqual(0.35);
    }
  });
  it('ekip onaylı metinler yerinde: her personaya dosya satırı, satırlar kısa', () => {
    for (const id of contentPersonas(ORDER)) {
      expect(DOSSIER[id]?.file, id).toBeTruthy();
      expect(DOSSIER[id].file.length).toBeLessThanOrEqual(42);
    }
    const lines = [
      ...OPENING.brochure,
      ...OPENING.maskDrop,
      ...Object.values(OPENING.badge),
      OPENING.dragHint,
      OPENING.tapHint,
      OPENING.promptSub,
      OPENING.tapScan.label,
      OPENING.tapScan.hint,
    ];
    for (const l of lines) expect(l.length, l).toBeLessThanOrEqual(42);
    expect(OPENING.brochure).toHaveLength(4);
  });
});

describe('açılış v3: park (FO2)', () => {
  it('ölçek: tam sayı k, sahne ekranı tamamen kaplar, ortalı; telefon ≈ 200 genişlik, PC ≈ 267 yükseklik', () => {
    for (const [dw, dh] of [
      [804, 1748], // 402×874 DPR 2
      [1179, 2556], // iPhone 15 DPR 3
      [1280, 800],
      [2880, 1800], // MacBook DPR 2
      [3840, 2160],
      [1024, 1366], // iPad dikey
      [700, 300], // kısa yatay pencere
      [120, 90], // çok küçük
    ]) {
      const f = parkFit(dw, dh);
      expect(Number.isInteger(f.k) && f.k >= 1).toBe(true);
      // her zaman ekranı kaplar (en küçük sahneden küçük ekranda taşan kısım kırpılır)
      expect(f.w * f.k).toBeGreaterThanOrEqual(dw);
      expect(f.h * f.k).toBeGreaterThanOrEqual(dh);
      expect(f.w).toBeGreaterThanOrEqual(V3_MIN_W);
      expect(f.h).toBeGreaterThanOrEqual(V3_MIN_H);
      expect(f.w * f.h).toBeLessThanOrEqual(PARK.maxPx + f.w + f.h);
      expect(f.ox).toBeLessThanOrEqual(0);
      expect(f.oy).toBeLessThanOrEqual(0);
      // ortalı: taşma iki yana eşit (± 1 cihaz pikseli)
      expect(Math.abs(dw - f.w * f.k - 2 * f.ox)).toBeLessThanOrEqual(1);
      expect(Math.abs(dh - f.h * f.k - 2 * f.oy)).toBeLessThanOrEqual(1);
    }
    expect(parkFit(804, 1748)).toMatchObject({ k: 4, w: 201, h: 437 });
    expect(parkFit(1280, 800)).toMatchObject({ k: 3, w: 427, h: 267 });
    expect(parkFit(1179, 2556).k).toBe(6);
    expect(parkFit(NaN, 0).k).toBe(1);
  });
  it('çizelge saati (FO6): tam açılış güneşli parktan; kısa açılış bulut geçişinin ortasından (güneş solarken)', () => {
    expect(parkClock(1234, false)).toBe(1234);
    expect(parkEndMs(false)).toBe(V3_T.end);
    expect(parkStart(false)).toBe(0);
    expect(parkStart(true)).toBe(V3_T.cloud + PARK.shortFrom);
    expect(parkStart(true)).toBeLessThan(V3_T.storm); // kısa açılış da güneşten fırtınaya geçişi görür
    expect(parkClock(0, true)).toBe(parkStart(true));
    expect(parkClock(parkEndMs(true), true)).toBe(V3_T.end);
    expect(parkEndMs(true)).toBeLessThanOrEqual(3000); // tekrar açılış → oyun ≤ 8 sn (opening.mjs) için pay
    expect(parkClock(-5, true)).toBe(parkStart(true));
    expect(parkClock(NaN, false)).toBe(0);
  });
  it('olay anları (FO6): bulut, yıldırım makineye, makine çalışır, saat çarpar, son; her biri bir kez, sırayla', () => {
    expect(parkCues(-1, 0)).toEqual([]);
    expect(parkCues(-1, V3_T.cloud)).toEqual(['cloud']);
    expect(parkCues(V3_T.cloud, V3_T.strike)).toEqual(['strike']);
    expect(parkCues(V3_T.strike, V3_T.strike + 10)).toEqual([]);
    expect(parkCues(0, V3_T.clock)).toEqual(['cloud', 'strike', 'power', 'clock']);
    expect(parkCues(V3_T.clock, V3_T.end + 1)).toEqual(['end']);
    expect(parkCues(500, 400)).toEqual([]);
    for (const [c, at] of Object.entries(PARK_CUE_AT)) expect(parkCues(at - 1, at)).toEqual([c]);
    // kısa açılış: bulut anı başlangıçtan önce (CoverScene açılışta uygular), sonrası sırayla
    expect(parkCues(-1, parkStart(true) - 1)).toEqual(['cloud']);
    expect(parkCues(parkStart(true) - 1, V3_T.end)).toEqual(['strike', 'power', 'clock', 'end']);
  });
  it('atlama (FO5): sekans oynarken ilk 0,5 sn sonra tek tetik; önce ve çıkarken yok sayılır', () => {
    expect(parkSkip(0, 'play')).toBe(false);
    expect(parkSkip(PARK.skipAfterMs - 1, 'play')).toBe(false);
    expect(parkSkip(PARK.skipAfterMs, 'play')).toBe(true);
    expect(parkSkip(V3_T.end - 1, 'play')).toBe(true);
    // giriş perdesi ve çıkış: atlama yok (ikinci dokunuş ikinci geçiş açmaz)
    for (const st of ['intro', 'leave']) expect(parkSkip(9999, st)).toBe(false);
    expect(parkSkip(NaN, 'play')).toBe(false);
    // atlanabilir bölüm sekansın hepsi: yıldırımdan önce açılır ("Geç ›" ipucu da o an)
    expect(PARK.skipAfterMs).toBeLessThan(V3_T.strike);
    expect(PARK.hintPt).toBeGreaterThanOrEqual(44);
  });
  it('şimşek parlaması sakin modda yok, değer 0..1', () => {
    expect(parkFlash(1, true)).toBe(0);
    expect(parkFlash(0.8, false)).toBe(0.8);
    expect(parkFlash(undefined, false)).toBe(0);
    expect(parkFlash(7, false)).toBe(1);
  });
  it('flaş sayısı: tam çizelgede kayan 1 sn penceresinde ≤ 3 parlama başlangıcı (≥ 0,6)', () => {
    const onsets: number[] = [];
    let was = false;
    for (let ms = 0; ms <= V3_T.end; ms += 5) {
      const on = (openingTimeline(ms).flash ?? 0) >= 0.6;
      if (on && !was) onsets.push(ms);
      was = on;
    }
    expect(onsets.length).toBeGreaterThan(0);
    for (const a of onsets)
      expect(onsets.filter((b) => b >= a && b < a + 1000).length).toBeLessThanOrEqual(3);
  });
});
