import { describe, expect, it } from 'vitest';
import {
  OFFICE_ART_FRAMES,
  OFFICE_FLOOR_FRAMES,
  OUTLINE,
  ZONE_ICON_FRAMES,
  officeArtPixels,
} from './office-art';
import { FLOOR_TONES, OFIS } from './palette';

describe('office-art (F6N kat planı seti)', () => {
  it('kare adları <sprite>_<i> kalıbında ve her kare boş değil', () => {
    for (const n of OFFICE_ART_FRAMES) {
      expect(n, n).toMatch(/^[a-z]+(_[a-z]+)*_\d$/);
      const f = officeArtPixels(n)!;
      expect(f.px.length, n).toBe(f.w * f.h);
      expect(f.px.some(Boolean), n).toBe(true);
    }
  });

  it('bütün renkler OF!İŞ paletinden (ya da outline); saydamlık yalnız alfa', () => {
    const ok = new Set([...OFIS.map((h) => '#' + h.toLowerCase()), OUTLINE]);
    const floorOk = new Set([...ok, ...FLOOR_TONES.map((h) => '#' + h.toLowerCase())]);
    for (const n of OFFICE_ART_FRAMES) {
      // zemin tonları (palette.json floor) yalnız zemin karolarında
      const set = OFFICE_FLOOR_FRAMES.includes(n) ? floorOk : ok;
      for (const c of officeArtPixels(n)!.px)
        if (c) expect(set.has(c.slice(0, 7).toLowerCase()), `${n} ${c}`).toBe(true);
    }
  });

  it('duvar ve cam: 15 kol birleşimi, 16×22; komşu parçalar kenarda kesintisiz bağlanır', () => {
    for (const k of ['wall', 'glass']) {
      const keys = OFFICE_ART_FRAMES.filter((n) => n.startsWith(k + '_'));
      expect(keys.length, k).toBe(15);
      const ew = officeArtPixels(`${k}_ew_0`)!;
      expect([ew.w, ew.h]).toEqual([16, 22]);
      // yatay parça sol ve sağ kenarı aynı (döşenir), dikey parça üst ve alt kenarı başlıkta dolu
      for (let y = 0; y < 22; y++) expect(!!ew.px[y * 16], `${k} ${y}`).toBe(!!ew.px[y * 16 + 15]);
      const ns = officeArtPixels(`${k}_ns_0`)!;
      for (let x = 5; x <= 10; x++) expect(!!ns.px[x] && !!ns.px[15 * 16 + x], `${k} ns ${x}`).toBe(true);
    }
  });

  it('zemin karoları 16×16, tamamen dolu ve çizgisiz; ikonlar 12×12', () => {
    expect(OFFICE_FLOOR_FRAMES.length).toBe(8); // + modern kat: floor_graphite, floor_oak_dark
    for (const n of OFFICE_FLOOR_FRAMES) {
      const f = officeArtPixels(n)!;
      expect([f.w, f.h], n).toEqual([16, 16]);
      expect(
        f.px.every((c) => c && c !== OUTLINE),
        n,
      ).toBe(true);
    }
    expect(ZONE_ICON_FRAMES.length).toBe(8);
    for (const n of ZONE_ICON_FRAMES)
      expect([officeArtPixels(n)!.w, officeArtPixels(n)!.h], n).toEqual([12, 12]);
  });

  it('animasyonlu kareler ardışık ve birbirinden farklı', () => {
    for (const [s, k] of [
      ['elevator', 3],
      ['tea_stove', 3],
      ['copier', 2],
      ['server_rack', 3],
      ['door_h', 2],
      ['glassdoor_v', 2],
    ] as const) {
      const fs = Array.from({ length: k }, (_, i) => officeArtPixels(`${s}_${i}`));
      expect(fs.every(Boolean), s).toBe(true);
      expect(new Set(fs.map((f) => f!.px.join())).size, s).toBe(k);
    }
  });
});
