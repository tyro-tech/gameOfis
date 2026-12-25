import { describe, expect, it } from 'vitest';
import { FLOOR, mapOf } from './floor-plan';
import { density, SCREEN } from './floor-density';
import { WallGrid } from './walls';
import { FlowField } from './flow-field';

const SEEDS = [1, 7, 101, 301];
const measure = (seed: number, map: string | null) =>
  density(new WallGrid(seed, FLOOR.collide, undefined, map), -120, -120, 240, 240);

const VENUES = ['otopark', 'yemekhane', 'sunucu', 'toplanti', 'arsiv', 'cati', 'metrobus'],
  MAPS = ['modern', ...VENUES];
/** kendi tavanı olan mekân (raf sıraları, cam salonlar ya da araç gövdeleri engelin kendisi: az ama iri küme): duvar + katı payı */
const CAPS: Record<string, { area: number }> = {
  sunucu: { area: 0.04 },
  toplanti: { area: 0.04 },
  arsiv: { area: 0.04 },
  cati: { area: 0.04 },
  metrobus: { area: 0.04 },
};
const CASES = MAPS.flatMap((m) => SEEDS.map((s) => [m, s] as const));

describe('engel yoğunluğu (modern kat kabul ölçütü, Survivor mekânları aynı kapıdan)', () => {
  it.each(CASES)('%s tohum %i: katı eşya payı ≤ areaMax, kümeler arası aralık ≥ gapMin', (map, seed) => {
    const lim = mapOf(map)!.obstacle,
      d = measure(seed, map),
      gap = Math.sqrt((SCREEN.w * SCREEN.h) / Math.max(d.perScreen, 1e-9));
    expect(d.furn).toBeGreaterThan(0); // eşya gerçekten katı
    expect(d.furn).toBeLessThanOrEqual(lim.areaMax);
    expect(gap).toBeGreaterThanOrEqual(lim.gapMin);
  });
  it.each(VENUES)(
    '%s: duvar + katı payı modern katın (ya da kendi tavanının), ekran başına küme modern katın altında (4 tohum)',
    (venue) => {
      const avg = (map: string) => {
        const d = SEEDS.map((s) => measure(s, map));
        return {
          area: d.reduce((a, x) => a + x.furn + x.wall, 0) / d.length,
          per: d.reduce((a, x) => a + x.perScreen, 0) / d.length,
        };
      };
      const m = avg('modern'),
        o = avg(venue),
        cap = CAPS[venue] ?? { area: m.area };
      expect(o.area).toBeLessThanOrEqual(cap.area);
      expect(o.per).toBeLessThanOrEqual(m.per);
    },
  );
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

  it.each(CASES)('%s tohum %i: kapalı cep yok (her boş hücreye yol var, odalara kapıdan)', (map, seed) => {
    const g = new WallGrid(seed, FLOOR.collide, undefined, map),
      // alan, örneklenen ±36 hücreden bir oda boyu (araç 17) geniş: kenardaki odanın kapısı pencere dışında kalmasın
      f = new FlowField(g, 56);
    f.update(8, 8, 0);
    const lost: string[] = [];
    for (let gy = -36; gy <= 36; gy++)
      for (let gx = -36; gx <= 36; gx++)
        if (!g.blocked(gx, gy) && !Number.isFinite(f.distAt(gx * 16 + 8, gy * 16 + 8)))
          lost.push(`${gx},${gy}`);
    expect(lost.slice(0, 8), `${lost.length} cep hücresi`).toEqual([]);
  });
});
