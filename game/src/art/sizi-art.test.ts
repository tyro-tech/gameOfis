import { describe, expect, it } from 'vitest';
import { SIZI_ANIMS, SIZI_FOOT, SIZI_FRAMES, SIZI_NEAR, SIZI_PIVOT, SIZI_SIZE, siziAnim } from './sizi-art';

const names = Object.keys(SIZI_FRAMES);
const shot = (n: string) => {
  const p = SIZI_FRAMES[n](),
    d = p.pixels();
  return {
    w: p.w,
    h: p.h,
    d,
    at: (x: number, y: number) => {
      const i = (y * p.w + x) * 4;
      return d[i + 3]
        ? `#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`
        : null;
    },
  };
};

describe('Sizi Ararız v2 kareleri (art/sizi-art.ts)', () => {
  it('yürüyüş 8, uzanarak yürüyüş 8, geri itilme 4; adlar <anim>_<i>', () => {
    expect(Object.fromEntries(Object.entries(SIZI_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      sizi: 8,
      siziA: 8,
      siziS: 4,
    });
    expect(names).toHaveLength(20);
    expect(names[0]).toBe('sizi_0');
  });

  it('72×72; kenarda yalnız dış çizgi (taşma yok), yarı saydam piksel yok', () => {
    for (const n of names) {
      const p = shot(n);
      expect([p.w, p.h], n).toEqual([SIZI_SIZE, SIZI_SIZE]);
      for (let k = 0; k < p.w; k++)
        for (const c of [p.at(k, 0), p.at(k, p.h - 1), p.at(0, k), p.at(p.w - 1, k)])
          expect([null, '#15171c'], n).toContain(c);
      for (let i = 3; i < p.d.length; i += 4)
        if (p.d[i] !== 0 && p.d[i] !== 255) throw new Error(`${n} alfa`);
    }
  });

  it('ayak tabanı her karede y=58, çapa 3 px altta (eski atlas karesi: taban 50, çapa 53); altında yalnız gölge', () => {
    expect(SIZI_PIVOT - SIZI_FOOT).toBe(53 - 50);
    for (const n of names) {
      const p = shot(n);
      expect(
        Array.from({ length: p.w }, (_, x) => p.at(x, SIZI_FOOT)),
        n,
      ).toContain('#07070a');
      for (let y = SIZI_FOOT + 1; y < p.h; y++)
        for (let x = 0; x < p.w; x++) expect([null, '#15171c', '#1a1420'], n).toContain(p.at(x, y));
    }
  });

  it('göz akı yalnız yaklaşınca görünür: uzakta kibar yay göz', () => {
    const white = (n: string) => {
      const p = shot(n);
      let k = 0;
      // göz bandı (dişler ve dosya bunun altında)
      for (let y = 13; y < 18; y++) for (let x = 34; x < 50; x++) if (p.at(x, y) === '#ffffff') k++;
      return k;
    };
    for (let i = 0; i < 8; i++) {
      expect(white(`sizi_${i}`), `sizi_${i}`).toBe(0);
      expect(white(`siziA_${i}`), `siziA_${i}`).toBeGreaterThan(3);
    }
  });
});

describe('Sizi Ararız kare seçimi', () => {
  it('uzakta yürür, yakında uzanır, sınırda titremez, itilince kayar', () => {
    expect(siziAnim('sizi', 300, false)).toBe('sizi');
    expect(siziAnim('sizi', SIZI_NEAR.on - 1, false)).toBe('siziA');
    expect(siziAnim('siziA', SIZI_NEAR.on + 5, false)).toBe('siziA');
    expect(siziAnim('sizi', SIZI_NEAR.on + 5, false)).toBe('sizi');
    expect(siziAnim('siziA', SIZI_NEAR.off + 1, false)).toBe('sizi');
    expect(siziAnim('siziA', 10, true)).toBe('siziS');
  });
});
