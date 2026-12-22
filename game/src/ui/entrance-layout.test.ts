import { describe, expect, it } from 'vitest';
import { MUTE_ENTRANCE as A } from '../art/mute-entrance';
import { BEDO_ENTRANCE } from '../art/bedo-entrance';
import { CEO_ENTRANCE } from '../art/ceo-entrance';
import { HAYRO_ENTRANCE } from '../art/hayro-entrance';
import { IK_ENTRANCE } from '../art/ik-entrance';
import { KILIT_ENTRANCE } from '../art/kilitcioglu-entrance';
import { SIZI_ENTRANCE } from '../art/sizi-entrance';
import { clearStamp, entranceSeat, hidesMain, punchFit, stageFit } from './entrance-layout';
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

  it.each([
    [390, 844, 3],
    [402, 874, 3],
    [375, 667, 2],
    [320, 568, 2],
    [1280, 720, 1],
    [1920, 1080, 1],
  ])('%i×%i: aksesuar sağdan taşmaz, VS damgası onu örtmez', (W, H, dpr) => {
    const L = vsLayout(inp(W, H, dpr), 60, 60),
      [x, y, w, h] = A.vs.keep!,
      px = (u: number) => L.boss.x + (u - A.vs.at[0]) * L.sc,
      py = (v: number) => L.boss.y + (v - A.vs.at[1]) * L.sc,
      s = clearStamp(A, L);
    expect(px(x + w)).toBeLessThanOrEqual(W);
    const hit =
      s.x - s.size * 0.75 < px(x + w) &&
      s.x + s.size * 0.75 > px(x) &&
      s.y - s.size * 0.55 < py(y + h) &&
      s.y + s.size * 0.55 > py(y);
    expect(hit).toBe(false);
    // damga yerinden en çok yarım boy oynar
    expect(Math.hypot(s.x - L.vs.x, s.y - L.vs.y)).toBeLessThanOrEqual(s.size / 2);
    // aksesuarı bildirmeyen boss'ta damga aynı yerde
    expect(clearStamp({ ...A, vs: { ...A.vs, keep: undefined } }, L)).toBe(L.vs);
  });

  it('dizüstü bildirilen kutunun içinde, donan pozda telefonun kenarına dayanmaz', () => {
    // donan poz: ışıklı ekranın en sol pikseli; motor pozu en az 2 px sağa kaydırır
    const c = A.frames.hit0(),
      d = c.pixels();
    let left = c.w;
    for (let py = 60; py < 112; py++)
      for (let px = 0; px < left; px++) if (d[(py * c.w + px) * 4 + 3]) left = px;
    const f = stageFit(A, inp(390, 844, 3));
    expect(f.x + (left + 2 - A.w / 2) * f.sc).toBeGreaterThanOrEqual(8);
  });
});

describe('yedi boss, her ekran', () => {
  const ALL = Object.entries({
    A,
    HAYRO_ENTRANCE,
    IK_ENTRANCE,
    BEDO_ENTRANCE,
    CEO_ENTRANCE,
    KILIT_ENTRANCE,
    SIZI_ENTRANCE,
  });
  const SCREENS = [
    [390, 844, 3],
    [375, 667, 2],
    [320, 568, 2],
    [1280, 720, 1],
  ];
  it('vuruş yakınlaşması yüzü ve ana aksesuarı ekrandan taşırmaz; ölçek cihaz pikselinde tam sayı', () => {
    let zoomed = 0;
    for (const [n, a] of ALL)
      for (const [W, H, dpr] of SCREENS) {
        const i = inp(W, H, dpr),
          F = stageFit(a, i),
          x = F.x + 5 * F.sc,
          p = punchFit(a, i, F, x),
          x0 = p.x + (a.main[0] - a.w / 2) * p.sc,
          x1 = x0 + a.main[2] * p.sc,
          at = `${n} ${W}`;
        expect(p.sc * dpr, at).toBeCloseTo(Math.round(p.sc * dpr), 6);
        expect(p.sc, at).toBeGreaterThanOrEqual(F.sc);
        // ayak tabanı yerinde
        expect(Math.abs(p.y + (a.foot - a.h / 2) * p.sc - F.foot), at).toBeLessThanOrEqual(1);
        if (p.sc === F.sc) continue;
        zoomed++;
        expect(x0, at).toBeGreaterThanOrEqual(0);
        expect(x1, at).toBeLessThanOrEqual(W);
        expect(p.y + (a.main[1] - a.h / 2) * p.sc, at).toBeGreaterThanOrEqual(-1);
      }
    expect(zoomed).toBeGreaterThan(ALL.length);
  });

  it('VS damgası aksesuarı örtmez ve kahramanın ad plakasına inmez', () => {
    for (const [n, a] of ALL)
      for (const [W, H, dpr] of SCREENS) {
        const L = vsLayout(inp(W, H, dpr), 60, 60),
          s = clearStamp(a, L);
        if (W > H) continue;
        expect(s.y + s.size * 0.55, `${n} ${W}`).toBeLessThanOrEqual(L.heroCol.y + 2);
        expect(s.size, `${n} ${W}`).toBeGreaterThanOrEqual(50);
      }
  });

  it('hidesMain: aksesuarın üstündeki nesne biner, köşedeki binmez', () => {
    const F = stageFit(CEO_ENTRANCE, inp(320, 568, 2)),
      phone = {
        x: F.x + (CEO_ENTRANCE.burst[0] - CEO_ENTRANCE.w / 2) * F.sc,
        y: F.y + (CEO_ENTRANCE.burst[1] - CEO_ENTRANCE.h / 2) * F.sc,
      };
    expect(hidesMain(CEO_ENTRANCE, F, phone, 40, 40)).toBe(true);
    expect(hidesMain(CEO_ENTRANCE, F, { x: 300, y: 540 }, 40, 40)).toBe(false);
  });
});
