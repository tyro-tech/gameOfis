import { describe, expect, it } from 'vitest';
import { PK } from './block-floor';
import { CANTEEN_DOORS, CANTEEN_FRAMES, canteenFloor, canteenMark } from './canteen-art';
import { OFFICE_ART_FRAMES, OUTLINE, officeArtPixels } from './office-art';
import { OFIS } from './palette';
import PALETTE from './palette.json';
import {
  FLOOR,
  ROOM,
  allVariants,
  decorOf,
  expandVariant,
  solidItems,
  type BlockPlan,
} from '../systems/floor-plan';

const MAP = 'yemekhane',
  { _note, ...RAMPS } = PALETTE.canteen,
  TONES = Object.values(RAMPS).flat(),
  OFF = (FLOOR.block - ROOM) / 2;
const lum = (h: string) =>
  0.299 * parseInt(h.slice(0, 2), 16) +
  0.587 * parseInt(h.slice(2, 4), 16) +
  0.114 * parseInt(h.slice(4, 6), 16);
/** varyantın blok zemini (office.ts paintTexture ile aynı girdi) */
const paint = (v: Parameters<typeof expandVariant>[0], mirror: boolean) => {
  const loc = expandVariant(v, mirror),
    mv = <T extends { x: number; y: number }>(o: T): T => ({ ...o, x: o.x + OFF, y: o.y + OFF });
  return canteenFloor(loc.pads.map(mv), solidItems(loc as unknown as BlockPlan, MAP).map(mv), mirror);
};

describe('canteen-art (Yemekhane, kat −1)', () => {
  it('kareler: ad kalıbı, dış çizgili ve kesilmemiş, renkler palette; `office` tuvaline girmez', () => {
    const ok = new Set(OFIS.map((h) => '#' + h.toLowerCase()).concat(OUTLINE));
    for (const n of CANTEEN_FRAMES) {
      expect(n).toMatch(/^cn(_[a-z]+)+_\d$/);
      expect(OFFICE_ART_FRAMES).not.toContain(n);
      const f = officeArtPixels(n)!;
      f.px.forEach((c, i) => {
        if (!c) return;
        const x = i % f.w,
          y = (i - x) / f.w;
        expect(ok.has(c.slice(0, 7).toLowerCase()), `${n} ${c}`).toBe(true);
        if (x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1) expect(c, `${n} ${x},${y}`).toBe(OUTLINE);
      });
    }
  });
  it('çarpma kapı: ofis kapısıyla aynı ölçü ve geçit boşluğu', () => {
    expect(CANTEEN_DOORS).toHaveLength(4);
    for (const n of CANTEEN_DOORS) {
      const f = officeArtPixels(n)!,
        o = officeArtPixels(n.replace('cn_', ''))!;
      expect([f.w, f.h]).toEqual([o.w, o.h]);
      expect(
        f.px.map((c) => c === null),
        n,
      ).toEqual(o.px.map((c) => c === null));
    }
  });
  it('zemin: soluk ve orta-açık; dış çizgiden çok açık, beyaz mermiden koyu', () => {
    for (const h of TONES) {
      const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
      expect(Math.max(...c) - Math.min(...c), `${h} doygunluk`).toBeLessThanOrEqual(112);
      expect(lum(h), `${h} dış çizgiden açık`).toBeGreaterThan(lum(OUTLINE.slice(1)) + 45);
      expect(lum(h), `${h} beyazdan koyu`).toBeLessThan(lum('f4f0e6') - 15);
    }
    // oynanan alan (krem ve yeşil karo) daha da sakin: doygunluk ≤ 50, ana ton açık
    for (const r of [RAMPS.cream, RAMPS.sage]) {
      for (const h of r) {
        const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
        expect(Math.max(...c) - Math.min(...c), h).toBeLessThanOrEqual(50);
      }
      expect(lum(r[3])).toBeGreaterThan(150);
    }
  });
  it('blok resimleri: rampa renginde, belirlenimci; kenar bütün varyantlarda aynı (dikiş yok)', () => {
    const ok = new Set(TONES.map((h) => parseInt(h, 16))),
      edge = (px: Uint8ClampedArray) => {
        const out: number[] = [];
        for (let k = 0; k < PK; k++)
          for (const i of [k, (PK - 1) * PK + k, k * PK, k * PK + PK - 1]) out.push(px[i * 4], px[i * 4 + 2]);
        return out.join();
      },
      want = edge(canteenFloor([], [], false));
    for (const { v } of allVariants(MAP))
      for (const mirror of [false, true]) {
        const px = paint(v, mirror);
        let bad = 0;
        for (let i = 0; i < px.length; i += 4)
          if (px[i + 3] !== 255 || !ok.has((px[i] << 16) | (px[i + 1] << 8) | px[i + 2])) bad++;
        expect(bad, v.id).toBe(0);
        expect(edge(px) === want, `${v.id} ${mirror} kenar`).toBe(true);
      }
    const v0 = allVariants(MAP)[1].v;
    expect(paint(v0, false)).toEqual(paint(v0, false));
  });
  it('ayna: yatay yön döner, dikey ve yönsüz işaret aynı; süs soluk çizilir', () => {
    expect(['queue-e', 'steps-w', 'queue-n', 'lamp'].map((s) => canteenMark(s, true))).toEqual([
      'queue-w',
      'steps-e',
      'queue-n',
      'lamp',
    ]);
    expect(canteenMark('queue-e', false)).toBe('queue-e');
    expect(decorOf('cn_plant', MAP)?.alpha).toBeLessThan(1);
    expect(decorOf('cn_table_a', MAP)).toBeNull();
  });
});
