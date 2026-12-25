import { describe, expect, it } from 'vitest';
import { FLOOR } from './floor-plan';
import { RoomSolid } from './room-solid';
import { WallGrid } from './walls';

/**
 * Takılan düşman yok (engineer bulgusu 2026-12-25): kat planının gerçek duvarlarında duran oyuncuya yürüyen düşman kapı
 * söğesine ya da geniş engele dayanıp kalmaz. Yürüyüş `GameScene` ile aynı: `steer` → hız (+ salınım) → `move`.
 */
const MAPS = ['modern', 'otopark', 'yemekhane', 'sunucu', 'toplanti', 'arsiv', 'cati', 'metrobus'];
const DT = 1 / 30,
  SECS = 24,
  SPD = 26;

function rnd(seed: number) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function stuckOf(map: string, seed: number, wob: boolean) {
  const g = new WallGrid(seed, FLOOR.collide, undefined, map),
    rm = new RoomSolid(g, { map, enemies: true, shots: true } as never),
    r = rnd(seed * 97 + 13);
  let n = 0,
    stuck = 0;
  const at: string[] = [];
  for (let q = 0; q < 10; q++) {
    let px: number, py: number;
    do {
      px = Math.floor((r() - 0.5) * 60) * 16 + 8;
      py = Math.floor((r() - 0.5) * 60) * 16 + 8;
    } while (g.blocked(Math.floor(px / 16), Math.floor(py / 16)));
    rm.field.reset();
    rm.step(px, py, q * 10);
    for (let k = 0; k < 24; k++) {
      const a = r() * Math.PI * 2,
        d = 120 + r() * 220,
        e = { x: px + Math.cos(a) * d, y: py + Math.sin(a) * d };
      if (
        g.blocked(Math.floor(e.x / 16), Math.floor(e.y / 16)) ||
        !Number.isFinite(rm.field.distAt(e.x, e.y))
      )
        continue;
      n++;
      const ph = r() * 6;
      let mx = e.x,
        my = e.y,
        idle = 0;
      for (let t = 0; t < SECS; t += DT) {
        if (Math.hypot(e.x - px, e.y - py) < 16) break;
        const w = rm.steer(e.x, e.y),
          tx = w ? w.x : px,
          ty = w ? w.y : py,
          L = Math.hypot(tx - e.x, ty - e.y) || 1,
          dx = (tx - e.x) / L,
          dy = (ty - e.y) / L,
          s = wob ? Math.sin(t * 5 + ph) * 20 : 0,
          ox = e.x,
          oy = e.y;
        e.x += (dx * SPD - dy * s) * DT;
        e.y += (dy * SPD + dx * s) * DT;
        rm.move(e, ox, oy);
        if (Math.hypot(e.x - mx, e.y - my) > 10) {
          mx = e.x;
          my = e.y;
          idle = 0;
        } else idle += DT;
      }
      if (idle > 3 && Math.hypot(e.x - px, e.y - py) >= 16) {
        stuck++;
        if (at.length < 4) at.push(`${Math.round(e.x)},${Math.round(e.y)}→${px},${py}`);
      }
    }
  }
  return { n, stuck, at };
}

describe('takılan düşman', () => {
  it.each(MAPS)('%s: duran oyuncuya yürüyen düşmanın takılanı ≤ %%1', (map) => {
    let n = 0,
      stuck = 0;
    const at: string[] = [];
    for (const seed of [1, 7, 101])
      for (const wob of [false, true]) {
        const m = stuckOf(map, seed, wob);
        n += m.n;
        stuck += m.stuck;
        at.push(...m.at.map((s) => `#${seed}${wob ? '~' : ''} ${s}`));
      }
    if (process.env.RAPOR)
      console.log(map, n, stuck, `%${((100 * stuck) / n).toFixed(1)}`, at.slice(0, 5).join(' | '));
    expect(stuck / n, at.slice(0, 5).join(' | ')).toBeLessThanOrEqual(0.01);
  });
});
