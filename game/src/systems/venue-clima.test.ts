import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Math: {}, Scene: class {}, GameObjects: {} } }));
vi.mock('./audio', () => ({ Audio: { sfx: () => {} } }));

import { ROOF_ZONES } from '../art/roof-art';
import { SURVIVOR } from '../data';
import { FLOOR, blockOf, itemRect, planBlock } from './floor-plan';
import { newIvRun } from './interview-fx';
import { Clima, climaPhase, type ClimaPatch } from './venue-clima';
import { climaDraw, climaOn, climaRun } from './venue-clima-fx';
import { WallGrid, slide } from './walls';

const V = SURVIVOR.venues.cati,
  C = V.clima!,
  MAP = V.map!,
  SEEDS = [1, 7, 101, 2026],
  N = 5;
/** `n` blokluk çevredeki bütün lekeler */
const all = (f: Clima, n = N) => {
  const out: ClimaPatch[] = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) out.push(...f.patches(i, j));
  return out;
};

beforeEach(() => vi.restoreAllMocks());

describe('klima bölgeleri (saf)', () => {
  it('veri: sayılar kilitli, leke kareleri çizili, kümeler haritada', () => {
    expect([C.swap, C.hot, C.cold, C.r]).toEqual([40, 1.15, { hero: 0.9, foe: 0.8 }, 56]);
    for (const k of [C.art.hot, C.art.cold])
      for (const i of [0, 1, 2]) expect(ROOF_ZONES).toContain(`${k}_${i}`);
    for (const k of C.by) expect(FLOOR.sizes[k], k).toBeTruthy();
  });
  it('her klima kümesinin önünde bir leke; kendi bloğundan taşmaz; iki tür de var', () => {
    for (const seed of SEEDS) {
      const f = new Clima(C, seed, MAP),
        l = all(f);
      let acs = 0;
      for (let i = -N; i <= N; i++)
        for (let j = -N; j <= N; j++) {
          const p = planBlock(i, j, seed, MAP),
            ac = p.items.filter((it) => C.by.includes(it.key)),
            q = f.patches(i, j);
          acs += ac.length;
          expect(q.length).toBe(ac.length);
          q.forEach((z, k) => {
            const r = itemRect(ac[k]);
            expect(z.x).toBe(ac[k].x);
            expect(z.y).toBeGreaterThan(r.y + r.h); // önünde (güneyinde)
            expect(z.x - C.r).toBeGreaterThanOrEqual(p.block.x);
            expect(z.x + C.r).toBeLessThanOrEqual(p.block.x + p.block.w);
            expect(z.y + C.r).toBeLessThanOrEqual(p.block.y + p.block.h);
          });
        }
      expect(acs).toBeGreaterThan(20);
      expect(new Set(l.map((q) => q.id)).size).toBe(l.length);
      const hot = l.filter((q) => f.heatOf(q) > 0).length / l.length;
      expect(hot).toBeGreaterThan(0.2);
      expect(hot).toBeLessThan(0.8);
      expect(all(new Clima(C, seed, MAP))).toEqual(l); // aynı tohum aynı lekeler
    }
  });
  it('40 sn’de bir hepsi tür değiştirir; geçişte etki sıfırdan geçer, sıçrama yok', () => {
    const f = new Clima(C, 7, MAP),
      l = all(f, 3),
      at = (t: number) => (f.tick(t), l.map((q) => f.heatOf(q)));
    const a = at(5),
      b = at(C.swap + 5),
      c = at(2 * C.swap + 5);
    expect(a.every((h) => Math.abs(h) === 1)).toBe(true);
    expect(b).toEqual(a.map((h) => -h));
    expect(c).toEqual(a);
    let prev = at(0)[0];
    expect(Math.abs(prev)).toBe(1); // run dolu başlar
    for (let t = 0; t < 3 * C.swap; t += 1 / 60) {
      const h = at(t)[0];
      expect(Math.abs(h - prev)).toBeLessThan(0.05);
      prev = h;
    }
    expect(climaPhase(C.swap, C).amp).toBeCloseTo(0);
    expect(climaPhase(NaN, C)).toEqual({ n: 0, amp: 1 });
  });
  it('çarpanlar: sıcakta yalnız düşman ×1,15; soğukta oyuncu ×0,9, düşman ×0,8; dışarıda ×1', () => {
    const f = new Clima(C, 7, MAP),
      l = all(f, 3),
      hot = l.find((q) => f.heatOf(q) > 0)!,
      cold = l.find((q) => f.heatOf(q) < 0)!;
    expect([f.foe(hot.x, hot.y), f.hero(hot.x, hot.y)]).toEqual([1.15, 1]);
    expect(f.foe(cold.x, cold.y)).toBeCloseTo(0.8);
    expect(f.hero(cold.x, cold.y)).toBeCloseTo(0.9);
    expect([f.foe(cold.x + C.r + 1, cold.y), f.hero(cold.x, cold.y + C.r)]).toEqual([1, 1]);
    expect([f.foe(NaN, 0), f.hero(0, Infinity)]).toEqual([1, 1]);
    f.tick(C.swap + 5);
    expect(f.foe(cold.x, cold.y)).toBe(1.15);
    // hız hiçbir anda sıfıra yaklaşmaz
    for (let t = 0; t < C.swap * 2; t += 0.1) {
      f.tick(t);
      for (const q of l) {
        expect(f.hero(q.x, q.y)).toBeGreaterThanOrEqual(C.cold.hero - 1e-9);
        expect(f.foe(q.x, q.y)).toBeGreaterThanOrEqual(C.cold.foe - 1e-9);
      }
    }
  });
  it('ucuz: blok başına bir hesap; 220 düşman aynı alanda yeni plan kurmaz', () => {
    const f = new Clima(C, 7, MAP),
      spy = vi.spyOn(C.by, 'includes');
    for (let k = 0; k < 220; k++) f.foe((k % 20) * 14 - 140, Math.floor(k / 20) * 25 - 140);
    const n = spy.mock.calls.length;
    for (let s = 0; s < 60; s++)
      for (let k = 0; k < 220; k++) f.foe((k % 20) * 14 - 140, Math.floor(k / 20) * 25 - 140);
    expect(spy.mock.calls.length).toBe(n);
  });
  it('oyuncu soğuk lekeden her yöne yürüyerek çıkar', () => {
    const f = new Clima(C, 7, MAP),
      W = new WallGrid(7, FLOOR.collide, undefined, MAP);
    for (const q of all(f, 3))
      for (const [vx, vy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
      ]) {
        const p = { x: q.x, y: q.y };
        for (let i = 0; i < 90; i++) {
          const v = (70 * f.hero(p.x, p.y)) / 60;
          slide(W, p, vx * v, vy * v);
        }
        expect(Math.hypot(p.x - q.x, p.y - q.y), `${q.x},${q.y} ${vx},${vy}`).toBeGreaterThan(C.r);
      }
  });
});

describe('klima bölgeleri (sahne)', () => {
  const W = new WallGrid(7, FLOOR.collide, undefined, MAP);
  it('kural yalnız burada; duvarsız koşuda ve finalde yok', () => {
    for (const id of Object.keys(SURVIVOR.venues)) expect(!!climaRun(id, W), id).toBe(id === 'cati');
    expect(climaRun('cati', undefined)).toBeNull();
    const iv = newIvRun(1);
    expect([climaOn(null), climaOn(iv)]).toEqual([null, null]);
    iv.clima = climaRun('cati', W);
    expect(climaOn(iv)).toBe(iv.clima!.f);
    iv.finale = { T: 0, n: 0, clear: 9, sayT: 9 };
    expect(climaOn(iv)).toBeNull();
  });
  it('çizim: görünen leke başına bir görsel, türü şiddetle solar; görüşten çıkan ve final silinir', () => {
    const iv = newIvRun(1);
    iv.clima = climaRun('cati', W);
    const f = iv.clima!.f,
      q = all(f, 3)[0],
      made: Record<string, ReturnType<typeof vi.fn>>[] = [],
      view = (x: number, y: number) => ({ x: x - 5, y: y - 5, right: x + 5, bottom: y + 5 }),
      g = {
        rt: 1,
        cameras: { main: { worldView: view(q.x, q.y) } },
        add: {
          image: vi.fn(() => {
            const m = { setDepth: vi.fn(), setFrame: vi.fn(), setAlpha: vi.fn(), destroy: vi.fn() };
            for (const k of ['setDepth', 'setFrame', 'setAlpha'] as const) m[k].mockReturnValue(m);
            made.push(m);
            return m;
          }),
        },
      },
      draw = (t: number) => {
        f.tick((g.rt = t));
        climaDraw(g as never, iv);
      };
    expect([blockOf(q.x - 5), blockOf(q.y + 5)]).toEqual([blockOf(q.x), blockOf(q.y)]);
    draw(1);
    draw(2);
    expect(made).toHaveLength(f.patches(blockOf(q.x), blockOf(q.y)).length);
    const kind = () => (made[0].setFrame.mock.lastCall![0] as string).replace(/_\d$/, ''),
      k0 = kind();
    draw(C.swap);
    expect(made[0].setAlpha.mock.lastCall![0]).toBeCloseTo(0);
    draw(C.swap + 5);
    expect([C.art.hot, C.art.cold]).toContain(kind());
    expect(kind()).not.toBe(k0);
    iv.finale = { T: 0, n: 0, clear: 9, sayT: 9 };
    draw(C.swap + 6);
    expect(made[0].destroy).toHaveBeenCalledOnce();
    expect(iv.clima!.imgs.size).toBe(0);
  });
});
