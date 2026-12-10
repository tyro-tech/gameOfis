import { describe, expect, it } from 'vitest';
import { BLINK_HZ, blinkOn, placeWarns, warnText, type Rect, type WarnFrame } from './wave-warn-place';

// telefon dikey (402×874 mantıksal): üst bant + 2. satır altı 150, başparmak bölgesi üstü 610
const FR: WarnFrame = { top: 150, bottom: 610, left: 34, right: 402 - 34 };
const O = { x: 201, y: 400 };
const B = { w: 40, h: 18 };
const inFrame = (r: Rect, f = FR) =>
  r.x >= f.left - 0.5 && r.y >= f.top - 0.5 && r.x + r.w <= f.right + 0.5 && r.y + r.h <= f.bottom + 0.5;
const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('grup uyarısı yerleşimi (E2)', () => {
  it('kaynak ekrandaysa rozet kapı noktasında (ok yok)', () => {
    const [r] = placeWarns([{ sx: 300, sy: 250, ...B }], FR, O, []);
    expect(r?.kind).toBe('on');
    expect(r!.x + r!.w / 2).toBeCloseTo(300, 0);
    expect(r!.y + r!.h / 2).toBeCloseTo(250, 0);
  });
  it('ekran dışındaysa kenarda, kaynak yönünde, ok ucu kaynağa bakar', () => {
    for (const [sx, sy, side] of [
      [900, 400, 'right'],
      [-500, 400, 'left'],
      [201, -900, 'top'],
      [201, 2000, 'bottom'],
      [900, -900, 'corner'],
    ] as const) {
      const [r] = placeWarns([{ sx, sy, ...B }], FR, O, []);
      expect(r?.kind, side).toBe('edge');
      expect(inFrame(r!), side).toBe(true);
      // kenara yapışık (ok payı kadar içeride)
      const L = Math.round(B.h * 0.5);
      if (side === 'right') expect(r!.x + r!.w).toBeGreaterThanOrEqual(FR.right - L - 1);
      if (side === 'left') expect(r!.x).toBeLessThanOrEqual(FR.left + L + 1);
      if (side === 'top') expect(r!.y).toBeLessThanOrEqual(FR.top + L + 1);
      if (side === 'bottom') expect(r!.y + r!.h).toBeGreaterThanOrEqual(FR.bottom - L - 1);
      // ok ucu rozetten kaynağa doğru
      const cx = r!.x + r!.w / 2,
        cy = r!.y + r!.h / 2,
        toSrc = Math.atan2(sy - O.y, sx - O.x),
        toTip = Math.atan2(r!.ay - cy, r!.ax - cx);
      expect(Math.abs(Math.atan2(Math.sin(toSrc - toTip), Math.cos(toSrc - toTip))), side).toBeLessThan(0.05);
      // ok ucu çerçeveden taşmaz
      expect(r!.ax).toBeGreaterThanOrEqual(FR.left - 0.5);
      expect(r!.ax).toBeLessThanOrEqual(FR.right + 0.5);
      expect(r!.ay).toBeGreaterThanOrEqual(FR.top - 0.5);
      expect(r!.ay).toBeLessThanOrEqual(FR.bottom + 0.5);
    }
  });
  it('oyuncu, boss çubuğu ve bildirimi örtmez: kenar boyunca kayar', () => {
    const player = { x: 185, y: 380, w: 32, h: 40 },
      bossBar = { x: 150, y: 150, w: 120, h: 24 },
      notice = { x: 16, y: 150, w: 370, h: 60 };
    const avoid = [player, bossBar, notice];
    for (const [sx, sy] of [
      [201, -900], // tam yukarı: bildirim ve boss çubuğunun altına iner
      [201, 300], // ekranda ama oyuncunun hemen üstü
      [210, 400], // oyuncunun tam üstünde (ekranda)
    ] as const) {
      const [r] = placeWarns([{ sx, sy, ...B }], FR, O, avoid);
      expect(r, `${sx},${sy}`).not.toBeNull();
      for (const a of avoid) expect(hit(r!, a), `${sx},${sy}`).toBe(false);
      expect(inFrame(r!)).toBe(true);
    }
  });
  it('rozetler birbirini örtmez; en çok 3', () => {
    const items = Array.from({ length: 5 }, () => ({ sx: 900, sy: 400, ...B }));
    const out = placeWarns(items, FR, O, []);
    const shown = out.filter((r) => r !== null);
    expect(shown.length).toBe(3);
    for (let i = 0; i < shown.length; i++)
      for (let j = i + 1; j < shown.length; j++) expect(hit(shown[i]!, shown[j]!)).toBe(false);
  });
  it('yer yoksa çizilmez (örtmektense yok); bozuk girdi null', () => {
    const all = [{ x: 0, y: 0, w: 402, h: 874 }];
    expect(placeWarns([{ sx: 900, sy: 400, ...B }], FR, O, all)).toEqual([null]);
    expect(placeWarns([{ sx: NaN, sy: 400, ...B }], FR, O, [])).toEqual([null]);
    expect(placeWarns([{ sx: 900, sy: 400, w: 0, h: 18 }], FR, O, [])).toEqual([null]);
    expect(placeWarns([{ sx: 900, sy: 400, w: 500, h: 18 }], FR, O, [])).toEqual([null]);
  });
  it('PC yatay (1366×768): sağ ve sol kenarda, çerçeve içinde', () => {
    const pc: WarnFrame = { top: 120, bottom: 690, left: 34, right: 1332 };
    for (const sx of [-2000, 4000]) {
      const [r] = placeWarns([{ sx, sy: 384, w: 44, h: 22 }], pc, { x: 683, y: 384 }, []);
      expect(r?.kind).toBe('edge');
      expect(inFrame(r!, pc)).toBe(true);
    }
  });
});

describe('grup uyarısı görünüşü (E2)', () => {
  it('yanıp sönme en çok 3/sn; azaltılmış harekette sabit', () => {
    expect(BLINK_HZ).toBeLessThanOrEqual(3);
    expect(BLINK_HZ).toBeGreaterThan(0);
    // 1 sn'de kapalıdan açığa geçiş sayısı ≤ 3
    let on = 0,
      prev = blinkOn(0, false);
    for (let t = 0.001; t < 1; t += 0.001) {
      const b = blinkOn(t, false);
      if (b && !prev) on++;
      prev = b;
    }
    expect(on).toBeLessThanOrEqual(3);
    for (let t = 0; t < 2; t += 0.05) expect(blinkOn(t, true)).toBe(true);
  });
  it('metin: sayı "×8"; etiket gelince önünde (Narrative alanı)', () => {
    expect(warnText(8, null)).toBe('×8');
    expect(warnText(0, null)).toBe('×1');
    expect(warnText(12, 'Etiket')).toBe('Etiket ×12');
  });
});
