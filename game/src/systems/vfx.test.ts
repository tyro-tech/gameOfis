import { describe, expect, it } from 'vitest';
import { VFX } from '../art/vfx-art';
import { PXFX_NAMES, flipOx, gustPoseCone, pxDef, pxOrigin, type PxfxName } from '../art/pxfx';
import {
  FLOAT_PX,
  numFontPx,
  HEAVY_DMG,
  LIGHT_CAP,
  SPARK_CAP,
  SparkPool,
  VfxImgPool,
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

/**
 * T25 (Cenk: "erhanın lodosu gidiş yönünün tersine çalışıyor"): Phaser 4.2.1 `flipX` pivotsuz karede görüntüyü
 * origin kutusunun içinde aynalar (TransformerImage: `x = −displayOriginX`, aynalıyken `x += 2·displayOriginX − w`,
 * sonra ×−1). Bu model ile kaynak sütunu `c`'nin ekrandaki sütunu (kahramana göre) hesaplanır.
 */
function screenCol(w: number, ox: number, flip: boolean, c: number): number {
  const dox = ox * w;
  if (!flip) return -dox + c;
  const x0 = -dox + (2 * dox - w); // aynalı kutunun yerel başı
  return -(x0 + c + 1); // ×−1: sütunun sol kenarı
}
class FakeImg {
  texture = { key: 'pxfx' };
  originX = 0.5;
  originY = 0.5;
  depth = 0;
  rotation = 0;
  flipX = false;
  visible = true;
  frame = { name: '' };
  constructor(f: string) {
    this.frame.name = f;
  }
  setFrame(f: string) {
    this.frame.name = f;
    return this;
  }
  setOrigin(x: number, y: number) {
    this.originX = x;
    this.originY = y;
    return this;
  }
  setDepth(d: number) {
    this.depth = d;
    return this;
  }
  setRotation(r: number) {
    this.rotation = r;
    return this;
  }
  setPosition() {
    return this;
  }
  setScale() {
    return this;
  }
  setFlipX(f: boolean) {
    this.flipX = f;
    return this;
  }
  setAlpha() {
    return this;
  }
  setVisible(v: boolean) {
    this.visible = v;
    return this;
  }
}
const fakeScene = () => ({
  add: { image: (_x: number, _y: number, _t: string, f: string) => new FakeImg(f) },
});

describe('T25 aynalı PixelLab karesi çapa etrafında (VfxImgPool)', () => {
  it('flipOx: aynalıyken 1 − ox, değilse aynı', () => {
    expect(flipOx(8 / 136, false)).toBe(8 / 136);
    expect(flipOx(8 / 136, true)).toBeCloseTo(128 / 136, 12);
    expect(flipOx(0.5, true)).toBe(0.5);
  });
  it('Lodos/Poyraz şeridi: sola eserken çapa kahramanda, şerit solda (eskiden +120 / +156 px sağda)', () => {
    for (const n of ['lodos_gust', 'poyraz_gust'] as const) {
      const d = pxDef(n),
        pool = new VfxImgPool(fakeScene() as never, 0, 4, 'pxfx');
      for (const flip of [false, true]) {
        pool.begin();
        pool.add(`${n}_0`, 0, 0, 1, 1, flip, pxOrigin(n));
        const m = (pool as unknown as { imgs: FakeImg[] }).imgs[0];
        // çapa sütunu (kaynak ax) kahramanın üstünde: aynalıyken ax'ın aynası ekranda −ax'tan başlar → [−1, 0]
        const a = screenCol(d.w, m.originX, m.flipX, d.ax);
        expect(a, `${n} flip=${flip}`).toBeCloseTo(flip ? -1 : 0, 9);
        // şeridin ucu (son sütun) rüzgâr yönünde
        const tip = screenCol(d.w, m.originX, m.flipX, d.w - 1);
        expect(Math.sign(tip), `${n} uç`).toBe(flip ? -1 : 1);
        // eski yol (origin aynalanmaz) gerçekten hatalıydı: aynalıda çapa sağda
        if (flip) expect(screenCol(d.w, pxOrigin(n)[0], true, d.ax)).toBeCloseTo(d.w - 2 * d.ax - 1, 9);
      }
    }
  });
  it('T26 tur 2 (Survivor koni): aynalı + döndürülmüş şerit (flipOx ve rotation birlikte): çapa kahramanda, uç hedef yönünde', () => {
    for (const n of ['lodos_gust', 'poyraz_gust'] as const) {
      const d = pxDef(n),
        pool = new VfxImgPool(fakeScene() as never, 0, 4, 'pxfx');
      // yukarı, aşağı, sağ-yukarı, sol-yukarı, sol-aşağı, sağ-aşağı, analog
      for (const [ux0, uy0] of [
        [0, -1],
        [0, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
        [1, 1],
        [-0.31, 0.95],
      ]) {
        const L = Math.hypot(ux0, uy0),
          ux = ux0 / L,
          uy = uy0 / L,
          pose = gustPoseCone(ux, uy);
        pool.begin();
        pool.add(`${n}_0`, 0, 0, 1, 1, pose.flip, pxOrigin(n), undefined, pose.rot);
        const m = (pool as unknown as { imgs: FakeImg[] }).imgs[0];
        expect(m.rotation).toBe(pose.rot);
        // yerel x (aynalama yerelde), sonra origin (= çapa) etrafında döndür
        const at = (c: number) => {
          const x = screenCol(d.w, m.originX, m.flipX, c) + 0.5;
          return [x * Math.cos(m.rotation), x * Math.sin(m.rotation)];
        };
        const [axx, axy] = at(d.ax),
          [tx, ty] = at(d.w - 1),
          tl = Math.hypot(tx, ty);
        expect(Math.hypot(axx, axy), `${n} çapa (${ux0},${uy0})`).toBeLessThanOrEqual(1);
        expect(tx / tl, `${n} uç x (${ux0},${uy0})`).toBeCloseTo(ux, 6);
        expect(ty / tl, `${n} uç y (${ux0},${uy0})`).toBeCloseTo(uy, 6);
      }
    }
  });
  it('her pxfx karesi: aynalı çapa, aynasızınkinin aynası (isabet, kepçe, artgörüntü dahil)', () => {
    for (const n of PXFX_NAMES as PxfxName[]) {
      const d = pxDef(n),
        ox = pxOrigin(n)[0],
        a0 = screenCol(d.w, flipOx(ox, false), false, d.ax),
        a1 = screenCol(d.w, flipOx(ox, true), true, d.ax);
      // aynasız çapa pikseli [0, 1), aynalısı [−1, 0): ikisi de x = 0 çizgisine yapışık
      expect(a0, n).toBeCloseTo(0, 9);
      expect(a1, n).toBeCloseTo(-1, 9);
    }
  });
});
