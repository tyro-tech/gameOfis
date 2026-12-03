import { contentPersonas } from './self-murat';
import { describe, expect, it } from 'vitest';
import { DOSSIER, OPENING, PERSONA } from '../data';
import { ORDER } from './unlocks';
import { OP_FIG_H } from '../art/opening';
import {
  AUTO_ADVANCE,
  CARD_ZONE,
  FlashGate,
  OPEN,
  badgeLines,
  brochureAt,
  cardZoneTop,
  continueLabel,
  coverFit,
  CARD_ZONE_WIDE,
  BROCHURE_ROOM,
  dragProgress,
  idleAction,
  maskLine,
  maskPlan,
  tapAction,
} from './opening-flow';

describe('açılış akışı (kapak)', () => {
  it('sürükleme oranı: başta 0, okuyucuda 1, uzaklaşınca 0; %70 eşiği', () => {
    const s = { x: 200, y: 760 },
      t = { x: 280, y: 580 };
    expect(dragProgress(s, s, t)).toBe(0);
    expect(dragProgress(s, t, t)).toBe(1);
    expect(dragProgress(s, { x: 200, y: 900 }, t)).toBe(0);
    const at = (f: number) => ({ x: s.x + (t.x - s.x) * f, y: s.y + (t.y - s.y) * f });
    expect(dragProgress(s, at(0.69), t)).toBeLessThan(OPEN.readAt);
    expect(dragProgress(s, at(0.71), t)).toBeGreaterThanOrEqual(OPEN.readAt);
    expect(dragProgress(s, { x: NaN, y: 1 }, t)).toBe(0);
    expect(dragProgress(t, t, t)).toBe(1); // sıfır mesafe: zaten okuyucuda
  });
  it('dokunuş: 400 ms kalkan, kartta tek dokunuş ayarı, boşlukta 3. sn sonra atla, kısa açılışta dokunuş okutur', () => {
    const tap = (ms: number, onBadge: boolean, tapScan = false, short = false, auto = true) =>
      tapAction({ ms, onBadge, tapScan, short, auto });
    expect(tap(399, true, true)).toBe('ignore');
    expect(tap(399, false, false, true)).toBe('ignore');
    expect(tap(500, true)).toBe('hint');
    expect(tap(500, true, true)).toBe('scan');
    expect(tap(2999, false)).toBe('ignore');
    expect(tap(3000, false)).toBe('skip');
    expect(tap(500, true, false, true)).toBe('skip');
    // kendiliğinden geçiş kapalı: kısa açılışta kart beklemez, dokunuş okutur (kalkan aynı)
    expect(tap(500, false, false, true, false)).toBe('scan');
    expect(tap(399, false, false, true, false)).toBe('ignore');
    expect(tap(3000, false, false, false, false)).toBe('skip'); // tam sekansta atlama korunur
  });
  it('hareketsizlik: 4 sn ipucu; 8 sn kendiliğinden okut yalnız auto açıkken', () => {
    expect(idleAction(3999, true)).toBe('none');
    expect(idleAction(4000, true)).toBe('hint');
    expect(idleAction(8000, true)).toBe('auto');
    expect(idleAction(4000, false)).toBe('hint');
    expect(idleAction(60000, false)).toBe('hint');
  });
  it('Cenk 2026-12-02: açılışta kendiliğinden geçiş kapalı (data/opening.json autoAdvance)', () => {
    expect(OPENING.autoAdvance).toBe(false);
    expect(AUTO_ADVANCE).toBe(false);
    expect(idleAction(60000)).toBe('hint');
    expect(tapAction({ ms: 500, onBadge: false, tapScan: false, short: true })).toBe('scan');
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
    // tam: giriş (≤ 520) + 8 sn kendiliğinden okutma + uçuş (200) + çizelge + çıkış (260)
    expect(520 + OPEN.autoMs + 200 + maskPlan(false, false).leave + 260).toBeLessThanOrEqual(OPEN.fullMaxMs);
  });
  it('metinler: broşür sırayla döner, maske satırı ilk açılışta varsayılan, sonra havuzdan', () => {
    expect(brochureAt(0)).toBe(OPENING.brochure[0]);
    expect(brochureAt(OPEN.brochureMs)).toBe(OPENING.brochure[1]);
    expect(brochureAt(OPEN.brochureMs * OPENING.brochure.length)).toBe(OPENING.brochure[0]);
    expect(maskLine(false, 0.99)).toBe(OPENING.maskDrop[0]);
    expect(maskLine(true, 0.99)).toBe(OPENING.maskDrop[OPENING.maskDrop.length - 1]);
    for (const l of OPENING.maskDrop) expect(l.startsWith('05:40 · ')).toBe(true);
  });
  it('yaka kartı: persona yoksa YENİ PERSONEL; varsa lakap büyük harf + yaşsız unvan', () => {
    expect(badgeLines(null)).toEqual(OPENING.badge);
    const p = badgeLines('pinar');
    expect(p.name).toBe('ICE LATTE PINAR');
    expect(p.title).toBe('Unvan: yeni mezun');
    expect(badgeLines('timur').name).toBe('SENSEI TİMUR');
    expect(badgeLines('ibo').name).toBe('DEMİRBAŞ İBRAHİM');
    for (const id of ORDER) expect(badgeLines(id as never).title).not.toMatch(/\(\d+\)/); // yaş yok
    expect(Object.keys(PERSONA).length).toBeGreaterThan(0);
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
