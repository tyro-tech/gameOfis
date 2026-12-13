import { describe, expect, it } from 'vitest';
import { VFX } from '../art/vfx-art';
import {
  FLOAT_PX,
  numFontPx,
  HEAVY_DMG,
  LIGHT_CAP,
  SPARK_CAP,
  SparkPool,
  hitTier,
  intScale,
  sparkFamily,
  sparkFrames,
} from './vfx';

describe('vfx: vuruş katmanı', () => {
  it('kritik > ağır > hafif', () => {
    expect(hitTier(5, false)).toBe('light');
    expect(hitTier(HEAVY_DMG, false)).toBe('heavy');
    expect(hitTier(2, true)).toBe('crit');
  });
  it('aile: beş silah kendi kıvılcımı, gerisi gen', () => {
    for (const w of ['kase', 'excel', 'faks', 'legacy', 'lazer']) expect(sparkFamily(w)).toBe(w);
    expect(sparkFamily('latte')).toBe('gen');
    expect(sparkFamily(undefined)).toBe('gen');
  });
  it('kare adları vfx dokusunda var', () => {
    for (const f of ['kase', 'excel', 'faks', 'legacy', 'lazer', 'gen'] as const)
      for (const t of ['light', 'heavy', 'crit'] as const) {
        const s = sparkFrames(f, t);
        for (let i = 0; i < s.n; i++) expect(VFX[s.pre + (s.first + i)], `${f} ${t} ${i}`).toBeDefined();
      }
  });
  it('intScale tam sayı, en az 1, NaN güvenli', () => {
    expect(intScale(2.4)).toBe(2);
    expect(intScale(0.2)).toBe(1);
    expect(intScale(NaN)).toBe(1);
  });
});

describe('vfx: SparkPool (iPhone bütçesi)', () => {
  it('aynı anda en çok SPARK_CAP; hafifler LIGHT_CAP ile sınırlı', () => {
    const p = new SparkPool();
    for (let i = 0; i < 100; i++) p.hit('kase', 'light', i, 0);
    expect(p.used).toBe(LIGHT_CAP);
    for (let i = 0; i < 100; i++) p.hit('kase', 'heavy', i, 0);
    expect(p.used).toBe(SPARK_CAP);
    expect(p.light).toBeLessThanOrEqual(LIGHT_CAP);
  });
  it('dolu havuzda kritik en eski hafifin yerine geçer, hafif düşer', () => {
    const p = new SparkPool(4, 4);
    for (let i = 0; i < 4; i++) p.hit('excel', 'light', i, 0);
    expect(p.hit('excel', 'light', 9, 0)).toBe(false);
    p.tick(0.05);
    expect(p.hit('excel', 'crit', 9, 9)).toBe(true);
    expect(p.used).toBe(4);
    expect(p.light).toBe(3);
    // kritikler arası yer değiştirme yok
    const q = new SparkPool(2, 2);
    q.star(0, 0);
    q.star(1, 1);
    expect(q.star(2, 2)).toBe(false);
  });
  it('kare ilerler ve süre bitince yuva boşalır', () => {
    const p = new SparkPool();
    p.hit('faks', 'heavy', 0, 0);
    const s = p.slots.find((x) => x.live)!;
    expect(SparkPool.frame(s)).toBe('vfx_faks_hit_0');
    p.tick(0.12);
    expect(SparkPool.frame(s)).toBe('vfx_faks_hit_2');
    p.tick(0.2);
    expect(p.used).toBe(0);
    expect(p.light).toBe(0);
  });
  it('NaN konum ya da sıfır süre kıvılcım açmaz; negatif dt bir şey bozmaz', () => {
    const p = new SparkPool();
    expect(p.spawn('vfx_crit_', 0, 4, NaN, 0, 0.2, 2)).toBe(false);
    expect(p.spawn('vfx_crit_', 0, 4, 0, 0, 0, 2)).toBe(false);
    p.hit('lazer', 'light', 0, 0);
    p.tick(-1);
    p.tick(NaN);
    expect(p.used).toBe(1);
  });
  it('T9b seçenekleri: çapa, ayak derinliği, yön aynası; verilmezse eski davranış', () => {
    const p = new SparkPool(4, 2);
    expect(p.spawn('lodos_hit_', 0, 7, 10, 20, 0.35, 1, 1, { org: [0.3, 0.5], d: 40.5, flip: true })).toBe(
      true,
    );
    expect(p.spawn('lodos_hit_', 0, 7, 10, 20, 0.35, 1, 1, { flip: true })).toBe(true);
    p.spawn('kv_hit_', 0, 4, 0, 0, 0.2, 1);
    const [a, b, c] = p.slots.filter((s) => s.live);
    expect(a.org).toEqual([0.3, 0.5]);
    expect(a.d).toBe(40.5);
    expect(a.flip && b.flip).toBe(true); // yön aynası sırayı ezer
    expect(b.org).toBeUndefined();
    expect(Number.isNaN(b.d) && Number.isNaN(c.d)).toBe(true); // havuz derinliği
    expect(SparkPool.frame(a)).toBe('lodos_hit_0');
  });
});

describe('FB8 hasar sayısı bir tık küçük (numFontPx)', () => {
  it('yazı pikseli bir cihaz pikseli küçülür, tam sayı kalır; %20 üstü adımda değişmez', () => {
    expect(numFontPx(3)).toBeCloseTo(40 / 3); // telefon DPR3: 6 → 5 cihaz px
    expect(numFontPx(4)).toBe(14); // 8 → 7
    expect(numFontPx(2)).toBe(FLOAT_PX); // 1080p: 4 → 3 %25 olurdu
    expect(numFontPx(1)).toBe(FLOAT_PX);
    expect(numFontPx(NaN)).toBe(FLOAT_PX);
    for (const k of [1, 2, 3, 4, 5, 6]) {
      const px = (numFontPx(k) / 8) * k; // yazı pikseli, cihaz px
      expect(Number.isInteger(Math.round(px * 1e6) / 1e6)).toBe(true);
      const shrink = 1 - numFontPx(k) / FLOAT_PX;
      expect(shrink).toBeGreaterThanOrEqual(0);
      expect(shrink).toBeLessThanOrEqual(0.2 + 1e-9);
    }
  });
});
