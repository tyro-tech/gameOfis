import { afterEach, describe, expect, it, vi } from 'vitest';
import { Access } from './access';
import {
  GEM_CORNERS,
  LOOK_OFF,
  SPEED_STEPS,
  bossRingLook,
  breakLook,
  gemMark,
  hatchSegs,
  laneRungs,
  lineW,
  parseSpeed,
  polyPts,
  ringTicks,
  runSpeed,
  speedLabel,
  stepSpeed,
  tellLook,
  underlay,
} from './a11y-look';

const HC = { hc: true, cb: false },
  CB = { hc: false, cb: true },
  BOTH = { hc: true, cb: true };

describe('T34C görme yardımı: kapalıyken çizim parametreleri bugünküyle aynı', () => {
  it('boss zemin halkası: kalınlık 1, altlık yok, çentik yok, alfa 0,45 + 0,4·nabız', () => {
    for (const rage of [false, true]) {
      const R = bossRingLook(LOOK_OFF, rage);
      expect(R).toEqual({ w: 1, under: false, ticks: 0, alphaMin: 0.45 });
      // GameScene: alfa = alphaMin + (0,85 − alphaMin)·pu → eski 0,45 + 0,4·pu
      for (const pu of [0, 0.5, 1])
        expect(R.alphaMin + (0.85 - R.alphaMin) * pu).toBeCloseTo(0.45 + 0.4 * pu);
    }
  });
  it('telgraf / tehlike alanı: ek iz yok, kalınlık aynı', () => {
    expect(tellLook(LOOK_OFF)).toMatchObject({ under: false, wMul: 1, hatch: false });
    expect(lineW(3, LOOK_OFF)).toBe(3);
    expect(underlay(LOOK_OFF)).toBe(false);
  });
  it('kırılabilir halkası: kalınlık 1, alfa 0,55 + 0,3k, parantez yok', () => {
    expect(breakLook(LOOK_OFF)).toEqual({ w: 1, alphaMin: 0.55, brackets: false });
  });
  it('XP kristali: işaret yok (sprite aynen)', () => {
    for (const t of ['small', 'mid', 'big'] as const) expect(gemMark(t, LOOK_OFF)).toBeNull();
  });
});

describe('T34C açıkken renk dışı ayrım', () => {
  it('yüksek kontrast: kalın + koyu altlık; renk körü: biçim', () => {
    expect(bossRingLook(HC, false)).toMatchObject({ w: 2, under: true, ticks: 0 });
    expect(bossRingLook(CB, false).ticks).toBe(4);
    expect(bossRingLook(CB, true).ticks).toBe(8); // öfke yalnız kırmızı değil: çentik sayısı da farklı
    expect(tellLook(HC)).toMatchObject({ under: true, wMul: 2, hatch: false });
    expect(tellLook(CB)).toMatchObject({ under: false, hatch: true });
    expect(breakLook(HC)).toMatchObject({ w: 2, brackets: false });
    expect(breakLook(CB).brackets).toBe(true);
    expect(lineW(1, HC)).toBe(2);
  });
  it('kristal kademesi köşe sayısıyla seçilir: hepsi farklı', () => {
    const c = (['small', 'mid', 'big'] as const).map((t) => gemMark(t, CB)!.corners);
    expect(c).toEqual([3, 4, 6]);
    expect(new Set(Object.values(GEM_CORNERS)).size).toBe(3);
    expect(gemMark('mid', HC)).toEqual({ corners: 0, w: 2 });
    expect(gemMark('big', BOTH)).toEqual({ corners: 6, w: 2 });
  });
  it('çokgen ve çentik geometrisi tam sayı / doğru sayıda, ilki tepede', () => {
    const p = polyPts(10, 10, 5, 3);
    expect(p).toHaveLength(3);
    expect(p[0]).toEqual({ x: 10, y: 5 });
    for (const q of p) expect(Number.isInteger(q.x) && Number.isInteger(q.y)).toBe(true);
    const t = ringTicks(0, 0, 20, 8, 4, 6);
    expect(t).toHaveLength(4);
    expect(t[0][1]).toBeCloseTo(-8);
    expect(t[0][3]).toBeLessThan(-8); // dışa doğru
  });
  it('tarama elipsin içinde kalır; bozuk girdide boş', () => {
    const segs = hatchSegs(0, 0, 30, 12, 7);
    expect(segs.length).toBeGreaterThan(3);
    for (const [x0, y0, x1, y1] of segs)
      for (const [x, y] of [
        [x0, y0],
        [x1, y1],
      ])
        expect((x * x) / 900 + (y * y) / 144).toBeLessThan(1 + 1e-6);
    expect(hatchSegs(0, 0, 0, 10, 7)).toEqual([]);
    expect(hatchSegs(0, 0, NaN, 10, 7)).toEqual([]);
    expect(hatchSegs(0, 0, 10, 10, 0)).toEqual([]);
  });
  it('şerit basamakları uçları dışarıda bırakır', () => {
    expect(laneRungs(35, 10)).toEqual([10, 20, 30]);
    expect(laneRungs(0)).toEqual([]);
    expect(laneRungs(NaN)).toEqual([]);
  });
});

describe('T34C oyun hızı', () => {
  it('basamaklar %100/%90/%80, varsayılan %100, uçlarda durur', () => {
    expect(SPEED_STEPS.map(speedLabel)).toEqual(['%100', '%90', '%80']);
    expect(parseSpeed(null)).toBe(1);
    expect(parseSpeed('90')).toBe(0.9);
    expect(parseSpeed('80')).toBe(0.8);
    expect(parseSpeed('50')).toBe(1);
    expect(parseSpeed('x')).toBe(1);
    expect(stepSpeed(1, -1)).toBe(1);
    expect(stepSpeed(1, 1)).toBe(0.9);
    expect(stepSpeed(0.8, 1)).toBe(0.8);
  });
  it("Günün Vakası'nda çarpan hep 1; bozuk ayar 1", () => {
    for (const s of SPEED_STEPS) expect(runSpeed(s, true)).toBe(1);
    expect(runSpeed(0.8, false)).toBe(0.8);
    expect(runSpeed(0.9, false)).toBe(0.9);
    expect(runSpeed(0.5, false)).toBe(1);
    expect(runSpeed(NaN, false)).toBe(1);
  });
});

describe('T34C kayıt anahtarları', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('varsayılan kapalı / %100; of_hicon, of_cbaid, of_speed yazılır', () => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
    });
    expect(Access.look).toEqual(LOOK_OFF);
    expect(Access.gameSpeed).toBe(1);
    Access.hiContrast = true;
    Access.cbAid = true;
    Access.gameSpeed = 0.8;
    expect(m.get('of_hicon')).toBe('1');
    expect(m.get('of_cbaid')).toBe('1');
    expect(m.get('of_speed')).toBe('80');
    expect(Access.look).toEqual(BOTH);
    Access.hiContrast = false;
    Access.cbAid = false;
    Access.gameSpeed = 0.9;
    expect(m.get('of_hicon')).toBe('0');
    expect(m.get('of_cbaid')).toBe('0');
    expect(m.get('of_speed')).toBe('90');
    Access.gameSpeed = 0.33; // tanınmayan → %100
    expect(m.get('of_speed')).toBe('100');
  });
});
