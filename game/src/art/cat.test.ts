import { describe, expect, it } from 'vitest';
import { CAT_COATS, CAT_POSES, CAT_T } from './cat';

describe("Pınar'ın kedisi (T26)", () => {
  it('her pozdaki her harfin her tüyde rengi var', () => {
    for (const [coat, pal] of Object.entries(CAT_COATS))
      for (const [pose, rows] of Object.entries(CAT_POSES))
        for (const ch of new Set(rows.join('')))
          expect(ch === '.' || ch === 'O' || ch === 'K' || ch in pal, `${coat}/${pose}/${ch}`).toBe(true);
  });

  it('alarm sırası: kedi önce, Pınar sonra, alarm en son susar', () => {
    const order = [
      CAT_T.twitch,
      CAT_T.alert,
      CAT_T.stretch,
      CAT_T.jump,
      CAT_T.land,
      CAT_T.settle,
      CAT_T.eyes,
      CAT_T.up,
      CAT_T.quiet,
    ];
    expect(order.every((v, i) => i === 0 || v > order[i - 1])).toBe(true);
  });
});
