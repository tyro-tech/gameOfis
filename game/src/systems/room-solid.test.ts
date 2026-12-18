import { describe, expect, it } from 'vitest';
import { FLOOR } from './floor-plan';
import { makeRoom, reach, RoomSolid } from './room-solid';
import { WallGrid, wallRuleOf } from './walls';

/** gx = 10'da dikey duvar (gy −6…6), tek kapı gy = 0; dünya hücresi 16. */
const cells: [number, number][] = [];
for (let gy = -6; gy <= 6; gy++) if (gy !== 0) cells.push([10, gy]);
const SOLID = { enemies: true, shots: true };
const room = () => new RoomSolid(new WallGrid(0, FLOOR.collide, () => cells), SOLID);
const at = (gx: number, gy: number) => ({ x: gx * 16 + 8, y: gy * 16 + 8 });

/** Basit kovalama: hedefe (akış alanı ya da doğrudan) `spd` ile yürü, sonra duvara kayarak kısıtla. */
function chase(
  r: RoomSolid,
  e: { x: number; y: number },
  p: { x: number; y: number },
  steer: boolean,
  n = 600,
) {
  const dt = 1 / 60,
    spd = 40;
  let crossedAt: number | null = null,
    inWall = 0;
  for (let k = 0; k < n; k++) {
    r.step(p.x, p.y, k * dt);
    const w = steer ? r.steer(e.x, e.y) : null,
      tx = w?.x ?? p.x,
      ty = w?.y ?? p.y,
      L = Math.hypot(tx - e.x, ty - e.y) || 1,
      ox = e.x,
      oy = e.y,
      side0 = Math.floor(e.x / 16) > 10;
    e.x += ((tx - e.x) / L) * spd * dt;
    e.y += ((ty - e.y) / L) * spd * dt;
    r.move(e, ox, oy);
    if (r.g.solidAt(e.x, e.y)) inWall++;
    if (side0 && Math.floor(e.x / 16) <= 10 && crossedAt === null) crossedAt = Math.floor(e.y / 16);
  }
  return { crossedAt, inWall };
}

describe('oda fiziği (RoomSolid)', () => {
  it('görüş hattı duvar/camdan geçmez, kapıdan geçer', () => {
    const r = room(),
      a = at(5, 2),
      b = at(15, 2);
    expect(r.sees(a.x, a.y, b.x, b.y)).toBe(false);
    expect(r.sees(at(5, 0).x, at(5, 0).y, at(15, 0).x, at(15, 0).y)).toBe(true);
    expect(reach({ room: r, p: a }, b)).toBe(false);
    expect(reach({ p: a }, b)).toBe(true); // kural yok: bugünkü
  });

  it('düşman duvardan geçmez; akış alanıyla kapıdan girer', () => {
    const r = room(),
      p = at(5, 3);
    const direct = chase(r, at(15, 3), p, false);
    expect(direct.crossedAt).toBeNull(); // eski kovalama duvara yapışır
    expect(direct.inWall).toBe(0);
    const flow = chase(r, at(15, 3), p, true);
    expect(flow.crossedAt).toBe(0); // yalnız kapı hücresinden
    expect(flow.inWall).toBe(0);
  });

  it('mermi yer noktası duvarda söner; tepsi duvardan seker', () => {
    const r = room();
    expect(r.wallAt(10 * 16 + 4, 3 * 16 + 4)).toBe(true);
    expect(r.wallAt(10 * 16 + 4, 4)).toBe(false); // kapı
    const t = { x: 10 * 16 + 2, y: 3 * 16 - 10 + 8, vx: 50, vy: 0 };
    expect(r.bounce(t, 9 * 16 + 14, t.y)).toBe(true);
    expect(t.vx).toBe(-50);
    expect(t.vy).toBe(0);
    expect(t.x).toBe(9 * 16 + 14);
  });

  it('itme duvardan geçirmez', () => {
    const r = room(),
      e = at(9, 3);
    r.push(e, 40, 0);
    expect(e.x + 4).toBeLessThanOrEqual(160); // kutu duvar yüzüne yaslanır
  });

  it('NaN ve kural yok güvenli', () => {
    const r = room(),
      e = { x: NaN, y: 0 };
    expect(r.move(e, 0, 0)).toBe(0);
    expect(r.steer(NaN, 0)).toBeNull();
    expect(makeRoom(undefined, SOLID)).toBeNull();
    expect(makeRoom(new WallGrid(0), null)).toBeNull();
  });
});

describe('wallRuleOf (modes.json wallRules)', () => {
  it('yalnız Mülakat Günü solid; Hikâye, Fazla Mesai, mülakatsız Survivor bugünkü', () => {
    expect(wallRuleOf({ mode: 'survivor', iv: true })).toMatchObject({
      enemies: true,
      shots: true,
      map: 'modern',
    });
    expect(wallRuleOf({ mode: 'survivor', iv: false })).toBeNull();
    expect(wallRuleOf({ mode: 'story', iv: true })).toBeNull();
    expect(wallRuleOf({ mode: 'overtime' })).toBeNull();
    expect(wallRuleOf({ mode: 'tutorial' })).toBeNull();
    expect(wallRuleOf(null)).toBeNull();
  });
});

describe('katı eşya', () => {
  const g = new WallGrid(
    0,
    FLOOR.collide,
    () => [],
    'x',
    () => [{ x: 32, y: 32, w: 40, h: 20 }],
  );
  it('kutu eşyaya çarpar, hücre merkezi eşyadaysa kapalı; görüşü kesmez', () => {
    expect(g.hit(40, 40, 4, 3)).toBe(true);
    expect(g.hit(100, 100, 4, 3)).toBe(false);
    expect(g.blocked(2, 2)).toBe(true); // merkez 40,40
    expect(g.blocked(6, 6)).toBe(false);
    expect(g.clear(0, 40, 120, 40)).toBe(true);
  });
});
