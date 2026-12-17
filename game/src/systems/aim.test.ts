import { describe, expect, it } from 'vitest';
import { WD } from '../data';
import { coneAim, facingDir, inCone, type AimFoe, type Vec } from './aim';

const H = { x: 100, y: 100 };
const foe = (dx: number, dy: number, extra: Partial<AimFoe> = {}): AimFoe => ({
  x: H.x + dx,
  y: H.y + dy,
  ...extra,
});
const CONE = 90,
  R = 134;
/** Lodos çağrısı: weapons.ts gibi facingDir + coneAim (menzil + boss önceliği) */
const la = (face: number, h: Vec, foes: AimFoe[], cone: number, maxD: number, prefer?: AimFoe) => {
  const a = coneAim(facingDir({ face }), h, foes, cone, { maxD, prefer });
  return { ux: a.x, uy: a.y, t: a.t };
};
const fd = (face: number) => facingDir({ face });

describe('coneAim + facingDir (T26 Lodos: baktığı yönde koni)', () => {
  it('önde düşman: ona eser', () => {
    const e = foe(60, 10),
      a = la(1, H, [e], CONE, R);
    expect(a.t).toBe(e);
    expect(a.ux).toBeGreaterThan(0.9);
    expect(a.uy).toBeGreaterThan(0);
    const l = la(-1, H, [foe(-60, 0)], CONE, R);
    expect(l.ux).toBeCloseTo(-1);
    expect(l.uy).toBeCloseTo(0);
  });

  it('arkada düşman (kaçış): arkaya esmez, baktığı yöne düz', () => {
    expect(la(1, H, [foe(-60, 0)], CONE, R)).toEqual({ ux: 1, uy: 0, t: null });
    expect(la(-1, H, [foe(60, 0)], CONE, R)).toEqual({ ux: -1, uy: 0, t: null });
  });

  it('konide düşman yok: baktığı yöne düz (boş liste, yalnız yanlarda, menzil dışı, ölü/dost/gizli)', () => {
    const flat = { ux: 1, uy: 0, t: null };
    expect(la(1, H, [], CONE, R)).toEqual(flat);
    expect(la(1, H, [foe(0, 60), foe(0, -60)], CONE, R)).toEqual(flat);
    expect(la(1, H, [foe(R + 1, 0)], CONE, R)).toEqual(flat);
    expect(
      la(
        1,
        H,
        [foe(40, 0, { dead: true }), foe(40, 0, { ally: true }), foe(40, 0, { hidden: true })],
        CONE,
        R,
      ),
    ).toEqual(flat);
  });

  it('koninin kenarı: ±45° dahil, biraz dışı hariç', () => {
    const d = 60 / Math.SQRT2;
    expect(inCone(fd(1), H, H.x + d, H.y + d, CONE, R)).toBe(true);
    expect(inCone(fd(1), H, H.x + d, H.y - d, CONE, R)).toBe(true);
    const out = (46 * Math.PI) / 180;
    expect(inCone(fd(1), H, H.x + 60 * Math.cos(out), H.y + 60 * Math.sin(out), CONE, R)).toBe(false);
    const edge = foe(d, d),
      a = la(1, H, [edge], CONE, R);
    expect(a.t).toBe(edge);
    expect(a.ux).toBeCloseTo(Math.SQRT1_2);
    expect(a.uy).toBeCloseTo(Math.SQRT1_2);
  });

  it('birden çok düşman: konideki en yakın (arkadaki daha yakın olsa da)', () => {
    const back = foe(-20, 0),
      side = foe(5, 30),
      far = foe(90, 0),
      near = foe(50, -20),
      a = la(1, H, [back, side, far, near], CONE, R);
    expect(a.t).toBe(near);
  });

  it('konideki boss önce; konide değilse en yakın sıradan düşman', () => {
    const boss = foe(110, 0),
      mob = foe(40, 0);
    expect(la(1, H, [mob, boss], CONE, R, boss).t).toBe(boss);
    const bossBack = foe(-40, 0);
    expect(la(1, H, [mob, bossBack], CONE, R, bossBack).t).toBe(mob);
  });

  it('sınır durumları: NaN yön sağa, NaN konum, üst üste düşman, koni yok', () => {
    expect(la(NaN, H, [], CONE, R)).toEqual({ ux: 1, uy: 0, t: null });
    expect(la(1, { x: NaN, y: 0 }, [foe(40, 0)], CONE, R)).toEqual({ ux: 1, uy: 0, t: null });
    expect(la(1, H, [{ x: NaN, y: NaN }], CONE, R).t).toBeNull();
    const on = foe(0, 0),
      a = la(-1, H, [on], CONE, R);
    expect(a).toEqual({ ux: -1, uy: 0, t: on });
    expect(la(1, H, [foe(40, 0)], 0, R).t).toBeNull();
    expect(la(1, H, [foe(-40, 0)], 360, R).ux).toBeCloseTo(-1);
  });

  it('Poyraz aynı kural: veride iki silahın da konisi var, evrim lodos yolunu kullanır', () => {
    expect(WD.poyraz.base).toBe('lodos');
    for (const id of ['lodos', 'poyraz']) {
      const c = WD[id].coneDeg;
      expect(typeof c === 'number' && c > 0 && c <= 360).toBe(true);
    }
    // Poyraz menzili (len 150) Lodos'tan uzun: konideki uzak düşman da hedef, arkadaki değil
    const R2 = 150 + 20,
      far = foe(160, 0);
    expect(la(1, H, [foe(-30, 0), far], WD.poyraz.coneDeg as number, R2).t).toBe(far);
  });
});

describe('facingDir / coneAim genel', () => {
  it('facingDir: face ±1 → yatay birim vektör, NaN sağ', () => {
    expect(facingDir({ face: -1 })).toEqual({ x: -1, y: 0 });
    expect(facingDir({ face: 1 })).toEqual({ x: 1, y: 0 });
    expect(facingDir({ face: NaN })).toEqual({ x: 1, y: 0 });
  });

  it('coneAim çapraz/dikey facing: koni yöne göre döner, birim olmayan facing normalize edilir', () => {
    const up = { x: 0, y: -5 },
      above = foe(5, -60),
      right = foe(60, 0);
    expect(coneAim(up, H, [right, above], CONE).t).toBe(above);
    expect(coneAim(up, H, [right], CONE)).toEqual({ x: 0, y: -1, t: null });
    const diag = coneAim({ x: 1, y: 1 }, H, [foe(0, 60)], CONE);
    expect(diag.t).not.toBeNull();
  });

  it('coneAim: sıfır/NaN facing sağ sayılır, menzil varsayılanı sınırsız', () => {
    expect(coneAim({ x: 0, y: 0 }, H, [], CONE)).toEqual({ x: 1, y: 0, t: null });
    expect(coneAim({ x: NaN, y: 1 }, H, [], CONE)).toEqual({ x: 1, y: 0, t: null });
    const far = foe(5000, 0);
    expect(coneAim({ x: 1, y: 0 }, H, [far], CONE).t).toBe(far);
  });
});

describe('T26 tur 2: facingDir = son hareket vektörü (8 yön / analog)', () => {
  it('hareket vektörü birim yapılır; dururken (son değer) korunur; face yalnız yedek', () => {
    expect(facingDir({ face: 1, dx: 0, dy: -1 })).toEqual({ x: 0, y: -1 });
    const d = facingDir({ face: -1, dx: -3, dy: 4 });
    expect(d.x).toBeCloseTo(-0.6, 12);
    expect(d.y).toBeCloseTo(0.8, 12);
    // sprite sağa bakıyor (face 1) ama son hareket aşağı: nişan aşağı
    expect(facingDir({ face: 1, dx: 0, dy: 1 })).toEqual({ x: 0, y: 1 });
    expect(facingDir({ face: -1, dx: 0, dy: 0 })).toEqual({ x: -1, y: 0 });
    expect(facingDir({ face: 1, dx: NaN, dy: 1 })).toEqual({ x: 1, y: 0 });
  });

  it('yukarı yürürken tam üstteki boss vurulur, yandaki değil (eskiden yatay face ile ulaşılamazdı)', () => {
    const up = facingDir({ face: 1, dx: 0, dy: -1 }),
      boss = foe(0, -80),
      side = foe(60, 0);
    const a = coneAim(up, H, [side, boss], CONE, { maxD: R, prefer: boss });
    expect(a.t).toBe(boss);
    expect(a.y).toBeCloseTo(-1, 12);
    expect(coneAim(up, H, [side], CONE, { maxD: R })).toEqual({ x: 0, y: -1, t: null });
  });

  it('aşağı ve çapraz (analog) yön: koni hareket yönünde', () => {
    const down = facingDir({ face: -1, dx: 0, dy: 1 }),
      below = foe(10, 70);
    expect(coneAim(down, H, [below, foe(0, -40)], CONE, { maxD: R }).t).toBe(below);
    const diag = facingDir({ face: -1, dx: -1, dy: 1 }), // sol-aşağı
      dl = foe(-50, 50),
      left = foe(-60, -5); // sola, ~5° yukarı: sol-aşağı ekseninden ~50°
    const a = coneAim(diag, H, [dl, left], CONE, { maxD: R });
    expect(a.t).toBe(dl);
    expect(a.x).toBeCloseTo(-Math.SQRT1_2, 9);
    expect(a.y).toBeCloseTo(Math.SQRT1_2, 9);
    // ~50° > 45°: soldaki düşman sol-aşağı konisinde değil
    expect(coneAim(diag, H, [left], CONE, { maxD: R }).t).toBeNull();
  });
});
