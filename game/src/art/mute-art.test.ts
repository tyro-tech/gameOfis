import { describe, expect, it } from 'vitest';
import { MUTE_ANIMS, MUTE_FRAMES } from './mute-art';

describe('Mute Bey kareleri (art/mute-art.ts)', () => {
  it('mute 6, muteA 4, invite 3; adlar atlas boss kalıbında', () => {
    expect(Object.fromEntries(Object.entries(MUTE_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      mute: 6,
      muteA: 4,
      invite: 3,
    });
    expect(Object.keys(MUTE_FRAMES)).toEqual([
      ...[0, 1, 2, 3, 4, 5].map((i) => `mute_${i}`),
      ...[0, 1, 2, 3].map((i) => `muteA_${i}`),
      ...[0, 1, 2].map((i) => `invite_${i}`),
    ]);
  });
  it('boss 56×56, maiyet 16×16; kenar satır/sütunda yalnız dış çizgi', () => {
    for (const [name, f] of Object.entries(MUTE_FRAMES)) {
      const p = f(),
        d = p.pixels();
      expect([p.w, p.h], name).toEqual(name.startsWith('invite') ? [16, 16] : [56, 56]);
      const at = (x: number, y: number) => {
        const i = (y * p.w + x) * 4;
        return d[i + 3]
          ? `#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`
          : null;
      };
      for (let x = 0; x < p.w; x++)
        for (const y of [0, p.h - 1]) expect([null, '#15171c'], name).toContain(at(x, y));
      for (let y = 0; y < p.h; y++)
        for (const x of [0, p.w - 1]) expect([null, '#15171c'], name).toContain(at(x, y));
    }
  });
  it('kayıt noktası yürüyüşte yanıp söner', () => {
    const red = (n: string) => {
      const d = MUTE_FRAMES[n]().pixels();
      for (let i = 0; i < d.length; i += 4)
        if (d[i] === 0xff && d[i + 1] === 0x3b && d[i + 2] === 0x4a) return true;
      return false;
    };
    expect(red('mute_0')).toBe(true);
    expect(red('mute_3')).toBe(false);
  });
});
