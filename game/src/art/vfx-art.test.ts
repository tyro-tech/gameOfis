import { describe, expect, it } from 'vitest';
import { VFX, VFX_FRAMES, FLAME_KEYS, vfxPixels } from './vfx-art';
import { OFIS } from './palette';

describe('vfx-art (FC VFX kareleri)', () => {
  it('her kare dikdörtgen ve boş değil', () => {
    for (const [name, rows] of Object.entries(VFX)) {
      expect(
        rows.every((r) => r.length === rows[0].length),
        name,
      ).toBe(true);
      expect(rows.join('').replace(/\./g, '').length, name).toBeGreaterThan(0);
    }
  });

  it('bütün renkler OF!İŞ paletinden (ya da outline)', () => {
    const ok = new Set([...OFIS.map((h) => '#' + h.toLowerCase()), '#15171c']);
    for (const name of VFX_FRAMES) {
      const f = vfxPixels(name);
      expect(f, name).not.toBeNull();
      for (const c of f!.px) if (c) expect(ok.has(c.toLowerCase()), `${name} ${c}`).toBe(true);
    }
  });

  it('beş silahın 4 karelik vuruşu, kritik ve persona başına 4 karelik 6×10 ulti alevi', () => {
    for (const w of ['kase', 'excel', 'faks', 'legacy', 'lazer'])
      for (let i = 0; i < 4; i++) expect(VFX[`vfx_${w}_hit_${i}`], `${w} ${i}`).toBeDefined();
    for (let i = 0; i < 4; i++) expect(VFX[`vfx_crit_${i}`]).toBeDefined();
    expect(FLAME_KEYS.length).toBe(44); // 11 persona × 4 (Murat Bey dahil, FK2)
    const f = vfxPixels('vfx_ulti_flame_pinar_0')!;
    expect([f.w, f.h]).toEqual([6, 10]);
    expect(f.px[3]).toBe('#ffffff'); // uç beyaz
  });
});
