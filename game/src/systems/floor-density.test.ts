import { describe, expect, it } from 'vitest';
import { FLOOR, mapOf } from './floor-plan';
import { density, SCREEN } from './floor-density';
import { WallGrid } from './walls';
import { FlowField } from './flow-field';

const SEEDS = [1, 7, 101, 301];
const measure = (seed: number, map: string | null) =>
  density(new WallGrid(seed, FLOOR.collide, undefined, map), -120, -120, 240, 240);

describe('engel yoğunluğu (modern kat kabul ölçütü)', () => {
  const lim = mapOf('modern')!.obstacle;
  it.each(SEEDS)('tohum %i: katı eşya payı ≤ areaMax, kümeler arası aralık ≥ gapMin', (seed) => {
    const d = measure(seed, 'modern'),
      gap = Math.sqrt((SCREEN.w * SCREEN.h) / Math.max(d.perScreen, 1e-9));
    expect(d.furn).toBeGreaterThan(0); // eşya gerçekten katı
    expect(d.furn).toBeLessThanOrEqual(lim.areaMax);
    expect(gap).toBeGreaterThanOrEqual(lim.gapMin);
  });
  it('bugünkü kat: katı eşya yok (Hikâye/FM bugünkü)', () => {
    expect(measure(1, null).furn).toBe(0);
  });
  it('sayım: bitişik hücreler tek küme, duvar ayrı', () => {
    const on = new Set(['0,0', '1,0', '5,5']),
      d = density({ blocked: (x, y) => on.has(`${x},${y}`) || x === 9, solid: (x) => x === 9 }, 0, 0, 10, 10);
    expect(d.clusters).toBe(2);
    expect(d.furn).toBeCloseTo(0.03);
    expect(d.wall).toBeCloseTo(0.1);
  });

  it.each(SEEDS)(
    'tohum %i: modern katta kapalı cep yok (her boş hücreye yol var, odalara kapıdan)',
    (seed) => {
      const g = new WallGrid(seed, FLOOR.collide, undefined, 'modern'),
        f = new FlowField(g, 40);
      f.update(8, 8, 0);
      const lost: string[] = [];
      for (let gy = -36; gy <= 36; gy++)
        for (let gx = -36; gx <= 36; gx++)
          if (!g.blocked(gx, gy) && !Number.isFinite(f.distAt(gx * 16 + 8, gy * 16 + 8)))
            lost.push(`${gx},${gy}`);
      expect(lost.slice(0, 8), `${lost.length} cep hücresi`).toEqual([]);
    },
  );
});
