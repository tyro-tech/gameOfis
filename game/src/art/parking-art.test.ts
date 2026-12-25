import { describe, expect, it } from 'vitest';
import { OFFICE_ART_FRAMES, OUTLINE, officeArtPixels } from './office-art';
import { OFIS } from './palette';
import PALETTE from './palette.json';
import {
  CODE_SCALES,
  PARKING_CODES,
  PARKING_DOORS,
  PARKING_FRAMES,
  codeSpots,
  parkingFloor,
} from './parking-art';
import { PK } from './block-floor';
import { FLOOR, ROOM, allVariants, blockCode, expandVariant, mapOf } from '../systems/floor-plan';

const { _note, ...RAMPS } = PALETTE.parking;
const TONES = Object.values(RAMPS).flat();
const lum = (h: string) =>
  0.299 * parseInt(h.slice(0, 2), 16) +
  0.587 * parseInt(h.slice(2, 4), 16) +
  0.114 * parseInt(h.slice(4, 6), 16);
const OFF = (FLOOR.block - ROOM) / 2;
/** varyantın blok zemini (office.ts paintTexture ile aynı girdi) */
const paint = (v: Parameters<typeof expandVariant>[0], mirror: boolean) => {
  const loc = expandVariant(v, mirror),
    solid = new Set(mapOf('otopark')!.solid),
    mv = <T extends { x: number; y: number }>(o: T): T => ({ ...o, x: o.x + OFF, y: o.y + OFF });
  return parkingFloor(
    loc.pads.map(mv),
    loc.items
      .filter((i) => solid.has(i.key))
      .map((i) => {
        const [w, h] = FLOOR.sizes[i.key];
        return mv({ x: i.x - w / 2, y: i.y - h / 2, w, h });
      }),
    mirror,
  );
};

describe('parking-art (Otopark, kat −3)', () => {
  it('eşya kareleri: ad kalıbı, dolu, dış çizgili, renkler palette; `office` tuvaline girmez', () => {
    const ok = new Set([...OFIS, ...TONES].map((h) => '#' + h.toLowerCase()).concat(OUTLINE));
    for (const n of PARKING_FRAMES) {
      expect(n).toMatch(/^pk(_[a-z]+)+_\d$/);
      expect(OFFICE_ART_FRAMES).not.toContain(n);
      const f = officeArtPixels(n)!;
      for (const c of f.px) if (c) expect(ok.has(c.slice(0, 7).toLowerCase()), `${n} ${c}`).toBe(true);
      // kanvas kenarında yalnız boş ya da dış çizgi: kare kesilmemiş
      f.px.forEach((c, i) => {
        const x = i % f.w,
          y = (i - x) / f.w;
        if (c && (x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1))
          expect(c, `${n} ${x},${y}`).toBe(OUTLINE);
      });
    }
  });

  it('metal kapı: dört kare ofis kapısıyla aynı ölçü ve aynı geçit boşluğu, ahşap/altın renk yok', () => {
    expect(PARKING_DOORS).toEqual(['pk_door_h_0', 'pk_door_h_1', 'pk_door_v_0', 'pk_door_v_1']);
    for (const n of PARKING_DOORS) {
      expect(OFFICE_ART_FRAMES).not.toContain(n);
      const f = officeArtPixels(n)!,
        o = officeArtPixels(n.replace('pk_', ''))!;
      expect([f.w, f.h]).toEqual([o.w, o.h]);
      expect(
        f.px.map((c) => c === null),
        `${n} boşluk`,
      ).toEqual(o.px.map((c) => c === null));
      for (const c of f.px)
        if (c) {
          const [r, , b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
          expect(r - b, `${n} ${c} sıcak renk`).toBeLessThanOrEqual(8);
        }
    }
  });

  it('zemin kodu: her harf/rakam iki boyda yarı saydam kare; `spot` yerleri var olan kareye ve kutuya oturur', () => {
    expect(PARKING_CODES).toHaveLength(12 * CODE_SCALES.length);
    for (const n of PARKING_CODES) {
      const f = officeArtPixels(n)!,
        s = CODE_SCALES[+n.slice(-1)];
      expect([f.w, f.h]).toEqual([5 * s, 7 * s]);
      expect(
        f.px.every((c) => c === null || /^#[0-9a-f]{6}8a$/.test(c)),
        n,
      ).toBe(true);
      expect(f.px.filter(Boolean).length, `${n} okunur`).toBeGreaterThan(5 * 7 * s * s * 0.2);
    }
    let spots = 0;
    for (const { v } of allVariants('otopark'))
      for (const mirror of [false, true])
        for (const p of expandVariant(v, mirror).pads)
          if (p.style === 'spot') {
            spots++;
            const cs = codeSpots({ ...p, t: blockCode(3, -2, 7) });
            expect(cs).toHaveLength(2);
            for (const c of cs) {
              expect(PARKING_CODES).toContain(c.key);
              const f = officeArtPixels(c.key)!;
              expect(c.x >= p.x && c.y >= p.y && c.x + f.w <= p.x + p.w && c.y + f.h <= p.y + p.h).toBe(true);
            }
          }
    expect(spots).toBeGreaterThan(0);
  });

  it('zemin düşük kontrast ve düşük doygunluk (karakter dış çizgisi ve parlak XP ayrışır)', () => {
    for (const h of TONES) {
      const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
      expect(Math.max(...c) - Math.min(...c), `${h} doygunluk`).toBeLessThanOrEqual(80);
      expect(lum(h), `${h} dış çizgiden açık`).toBeGreaterThan(lum(OUTLINE.slice(1)) + 25);
      expect(lum(h), `${h} beyazdan koyu`).toBeLessThan(175);
    }
  });

  it('blok resimleri: tam dolu, rampa renginde, belirlenimci; kenar bütün varyantlarda aynı (dikiş yok)', () => {
    const base = parkingFloor([], [], false),
      ok = new Set(TONES.map((h) => parseInt(h, 16))),
      edge = (px: Uint8ClampedArray) => {
        const out: number[] = [];
        for (let k = 0; k < PK; k++)
          for (const i of [k, (PK - 1) * PK + k, k * PK, k * PK + PK - 1]) out.push(px[i * 4], px[i * 4 + 2]);
        return out.join();
      },
      want = edge(base);
    for (const { v } of allVariants('otopark'))
      for (const mirror of [false, true]) {
        const px = paint(v, mirror);
        expect(px.length).toBe(PK * PK * 4);
        let bad = 0;
        for (let i = 0; i < px.length; i += 4)
          if (px[i + 3] !== 255 || !ok.has((px[i] << 16) | (px[i + 1] << 8) | px[i + 2])) bad++;
        expect(bad, v.id).toBe(0);
        expect(edge(px) === want, `${v.id} ${mirror} kenar`).toBe(true);
      }
    const v0 = allVariants('otopark')[1].v;
    expect(paint(v0, false)).toEqual(paint(v0, false));
  });
});
