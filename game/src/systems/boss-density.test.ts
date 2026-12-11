import { describe, expect, it } from 'vitest';
import { BOSS_LEAD } from '../data';
import { BossDensity, capFlee, densTune } from './boss-density';
import { densOn } from './boss-density-fx';

const C = densTune({
  on: true,
  tau: 2,
  floor: 0.75,
  every: 0.5,
  add: 3,
  xp: 0.5,
  dmg: 0.6,
  breath: 3,
  ramp: 6,
  rampAdd: 5,
  fund: 1,
});
const DT = 0.05;

/** `s` sn boyunca adım at; dönüşleri topla. `n` her adımda okunur (doğanlar eklenir). */
function run(d: BossDensity, s: number, boss: boolean, n: { v: number }, take = () => 0) {
  let k = 0,
    extra = 0;
  for (let t = 0; t < s - 1e-9; t += DT) {
    const o = d.step(DT, boss, n.v, take);
    k += o.k;
    extra += o.extra;
    n.v += o.k + o.extra;
  }
  return { k, extra };
}

describe('T7 boss yoğunluğu (BossDensity)', () => {
  it('boss yokken doğuş yok, normal yoğunluğu öğrenir', () => {
    const d = new BossDensity(C),
      n = { v: 20 };
    expect(run(d, 10, false, n).k).toBe(0);
    expect(d.base).toBeCloseTo(20, 5);
    expect(d.phase).toBe('calm');
  });

  it('boss sırasında görüş floor × normalin altına düşerse ikame gelir, tavanı aşmaz', () => {
    const d = new BossDensity(C),
      n = { v: 20 };
    run(d, 10, false, n);
    n.v = 4; // kaçanlar gitti
    const o = run(d, 0.5 - 1e-6, true, n);
    expect(o.k).toBe(0); // ilk denetim bir aralık sonra
    const o2 = run(d, 0.05, true, n);
    expect(o2.k).toBe(3); // add tavanı
    run(d, 5, true, n);
    expect(n.v).toBe(Math.ceil(0.75 * 20)); // 15'te durur
    expect(d.base).toBeCloseTo(20, 5); // boss sırasında taban donar
  });

  it('boss ölünce breath sn nefes, sonra ramp içinde normale döner', () => {
    const d = new BossDensity(C),
      n = { v: 20 };
    run(d, 10, false, n);
    run(d, 5, true, n);
    n.v = 2; // boss öldü, alan boş
    expect(run(d, 3 - 1e-6, false, n).k).toBe(0); // nefes
    expect(d.phase).toBe('breath');
    run(d, 3, false, n);
    expect(n.v).toBeGreaterThan(8);
    expect(n.v).toBeLessThan(20); // doğrusal: yarıda tamamı gelmez
    run(d, 3.2, false, n);
    expect(n.v).toBe(20);
    expect(d.phase).toBe('calm');
  });

  it('kasa ramp boyunca eşit dilimlerle tamamen dökülür (bir kez alınır)', () => {
    const d = new BossDensity(C),
      n = { v: 10 };
    let asked = 0;
    const take = () => (asked++, 12);
    run(d, 5, false, n, take);
    run(d, 2, true, n, take);
    const a = run(d, 3 + 3, false, n, take),
      b = run(d, 3.5, false, n, take);
    expect(asked).toBe(1);
    expect(a.extra).toBeGreaterThan(3);
    expect(a.extra).toBeLessThan(12);
    expect(a.extra + b.extra).toBe(12);
  });

  it('nefes/ramp sırasında yeni boss gelirse doğrudan boss evresi', () => {
    const d = new BossDensity(C),
      n = { v: 10 };
    run(d, 5, false, n);
    run(d, 2, true, n);
    run(d, 1, false, n);
    expect(d.phase).toBe('breath');
    run(d, 0.05, true, n);
    expect(d.phase).toBe('boss');
  });

  it('bozuk girdi: NaN, sıfır/negatif dt, kapalı sayaç hiçbir şey doğurmaz', () => {
    const d = new BossDensity(C);
    expect(d.step(NaN, true, 5).k).toBe(0);
    expect(d.step(-1, true, 5).k).toBe(0);
    expect(d.step(DT, true, NaN).k).toBe(0);
    const off = new BossDensity(densTune({ ...C, on: false }));
    expect(off.step(DT, true, 0).k).toBe(0);
    const bad = densTune({ tau: NaN, floor: -3, add: NaN } as never);
    expect(bad.floor).toBe(0);
    expect(bad.add).toBe(0);
    expect(bad.tau).toBeGreaterThan(0);
  });
});

describe('T7 kaçış tavanı (capFlee)', () => {
  const p = { x: 0, y: 0 },
    pts = [5, 1, 4, 2, 3, NaN].map((x) => ({ x, y: 0 }));
  it('oyuncuya en yakın max kişi kaçar, kalanı kalır; NaN kalır', () => {
    const { flee, stay } = capFlee(p, pts, 2);
    expect(flee.map((e) => e.x)).toEqual([1, 2]);
    expect(stay.length).toBe(4);
  });
  it('max yoksa (Fazla Mesai) hepsi kaçar', () => {
    expect(capFlee(p, pts, undefined).flee.length).toBe(6);
  });
});

describe('T7 veri', () => {
  it('density veride açık, sayılar mantıklı; kaçış tavanı var', () => {
    const t = densTune(BOSS_LEAD.density);
    expect(t.on).toBe(true);
    expect(t.floor).toBeGreaterThanOrEqual(0.7); // CEO hedefi: boss sırasında normalin en az ~%70'i
    expect(t.breath).toBeLessThanOrEqual(3); // en çok ~3 sn nefes
    expect(t.ramp).toBeGreaterThanOrEqual(5);
    expect(t.ramp).toBeLessThanOrEqual(8);
    expect(BOSS_LEAD.flee.max).toBeGreaterThan(0);
    expect(densOn('?dens=0')).toBe(false);
    expect(densOn('?x&dens=1', { density: { ...BOSS_LEAD.density!, on: false } })).toBe(true);
    expect(densOn('')).toBe(true);
  });
});
