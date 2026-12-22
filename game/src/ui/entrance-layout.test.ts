import { describe, expect, it } from 'vitest';
import { MUTE_ENTRANCE as A } from '../art/mute-entrance';
import { entranceSeat, stageFit } from './entrance-layout';
import { VS_FACE, vsLayout, type VsIn } from './vs-layout';

const inp = (W: number, H: number, dpr = 1): VsIn => ({
  W,
  H,
  s: 1,
  dpr,
  safe: { top: 0, bottom: 0, left: 0, right: 0 },
});

describe('boss giriş sahnesi yerleşimi', () => {
  it.each([
    [390, 844],
    [320, 568],
    [402, 874],
    [1280, 720],
    [1920, 1080],
  ])('%i×%i: figür ekrana sığar, ölçek tam sayı, altta ada yer kalır', (W, H) => {
    const f = stageFit(A, inp(W, H, W < H ? 3 : 1));
    expect(Number.isInteger(f.sc)).toBe(true);
    expect(f.k).toBeGreaterThanOrEqual(3);
    // baş ve parmak (kare üstünden 10 px) ekranın içinde
    expect(f.foot - (A.foot - 10) * f.sc).toBeGreaterThanOrEqual(0);
    expect(A.core * f.sc).toBeLessThanOrEqual(W * 1.02);
    expect(H - f.foot).toBeGreaterThanOrEqual(W < H ? 100 : 0);
  });

  it('VS yarısında figürün başı büstün yüz kutusuna oturur (yerleşim değişmez)', () => {
    const L = vsLayout(inp(390, 844, 3), 60, 60),
      c = entranceSeat(A, L.boss, L.sc),
      // başın merkezi karede (58, 38)
      hx = c.x + (58 - A.w / 2) * L.sc,
      hy = c.y + (38 - A.h / 2) * L.sc;
    expect(hx).toBeCloseTo(L.boss.x + (VS_FACE.x + VS_FACE.w / 2) * L.sc, 0);
    expect(hy).toBeCloseTo(L.boss.y + (VS_FACE.y + VS_FACE.h / 2) * L.sc, 0);
  });
});
