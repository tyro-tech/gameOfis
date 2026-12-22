/**
 * Pınar'ın kedisi, prolog ölçüsünde (küçük, hafif tombul tekir; kanon: docs/narrative/story-bible.md). Renkler
 * `art/cat.ts` ile aynı aile. 60×40 tuval; yakın planda `fine` ile iki kat ayrıntı. Sağa (yatağın başına) bakar.
 */
import { Cel, tones, type Pt } from './cel';

export const CAT_W = 60,
  CAT_H = 42;
/** oyundaki tekirle aynı aile (`CAT_COATS.tekir`); ışığın mavisini karşılamak için bir basamak sıcak */
const FUR = tones('#33241a', '#7a5c40', '#94734f', '#bd9466', '#dcb98a', '#efdcb8'),
  CREAM = tones('#705843', '#bfa585', '#dccaa8', '#f6ead4', '#fff8ea', '#ffffff'),
  STRIPE = '#5f432c',
  PINK = '#e79aa8';
export type CatShape = 'curl' | 'breath' | 'look' | 'sit' | 'sitTail' | 'sitBlink';

function head(c: Cel, x: number, y: number, eyes: 'shut' | 'open' | 'flat') {
  const ear = (s: number) => {
    c.poly(
      FUR,
      [
        [x + s * 3, y - 6],
        [x + s * 9.4, y - 13],
        [x + s * 10.4, y - 2],
      ],
      () => (s < 0 ? 4 : 2),
    );
    c.poly(
      tones(PINK, PINK, PINK, PINK, PINK, PINK),
      [
        [x + s * 6, y - 6],
        [x + s * 8.8, y - 10],
        [x + s * 9, y - 4],
      ],
      () => 3,
      { edge: 'none' },
    );
  };
  ear(-1);
  ear(1);
  const id = c.ball(FUR, x, y, 11.4, 9.2, { cast: [1, 2] });
  c.ball(CREAM, x + 1, y + 4.4, 6.6, 4.2, { edge: 'none' });
  for (const u of [-3, 0, 3])
    c.line(
      STRIPE,
      [
        [x + u, y - 8.6],
        [x + u * 0.8, y - 5],
      ],
      id,
    );
  for (const s of [-1, 1])
    c.line(
      STRIPE,
      [
        [x + s * 8, y + 1],
        [x + s * 11, y],
      ],
      id,
    );
  const ex = (s: number): Pt => [x + 0.5 + s * 5, y - 0.6];
  for (const s of [-1, 1]) {
    const [a, b] = ex(s);
    if (eyes === 'shut')
      c.line('#241c26', [
        [a - 2, b],
        [a - 1, b + 1],
        [a + 1, b + 1],
        [a + 2, b],
      ]);
    else {
      const h = eyes === 'flat' ? 2 : 4;
      c.box('#d9e07a', a - 2, b - (h === 4 ? 2 : 0), 4, h).box(
        '#1c1720',
        a - 0.6,
        b - (h === 4 ? 2 : 0),
        2,
        h,
      );
      c.line('#241c26', [
        [a - 2, b - (h === 4 ? 3 : 1)],
        [a + 2, b - (h === 4 ? 3 : 1)],
      ]);
    }
  }
  c.box(PINK, x, y + 2.4, 2, 1).line('#6b4a50', [
    [x - 1, y + 5],
    [x + 1, y + 4],
    [x + 3, y + 5],
  ]);
  for (const s of [-1, 1])
    for (const v of [3, 5])
      c.line('#efe2d2', [
        [x + 0.5 + s * 8, y + v],
        [x + 0.5 + s * 14, y + v - 1 + (v - 3) * 0.8],
      ]);
}
export function bigCat(p: CatShape): Cel {
  const c = new Cel(CAT_W, CAT_H);
  if (p === 'curl' || p === 'breath' || p === 'look') {
    const up = p === 'breath' ? 1 : 0,
      body = c.ball(FUR, 25, 28 - up * 0.6, 21, 12.4 + up);
    for (const u of [-13, -7, -1, 5])
      c.crease(body, -2, [
        [25 + u, 15.6 - up],
        [25 + u - 3, 20],
        [25 + u - 2, 25],
      ]);
    c.ball(CREAM, 30, 37, 12, 3.4, { edge: 'none' });
    head(c, 42, p === 'look' ? 17 : 27, p === 'look' ? 'open' : 'shut');
    // kuyruk önden dolanır
    const tail = c.limb(
      FUR,
      [
        [6, 33, 3.4],
        [16, 38, 3.4],
        [30, 38.4, 3],
      ],
      { cast: [0, 1] },
    );
    for (const x of [10, 16, 22])
      c.crease(tail, -2, [
        [x, 33],
        [x + 1, 41],
      ]);
    return c;
  }
  // oturuyor: armut gövde, ön patiler, kuyruk yanda
  const wag = p === 'sitTail' ? 1 : 0;
  c.limb(FUR, [
    [18, 36, 3],
    [9, 35 - wag * 2, 3],
    [5, 29 - wag * 6, 2.8],
    [7, 24 - wag * 5, 2.4],
  ]);
  const body = c.ball(FUR, 31, 29, 15, 13);
  for (const v of [-6, 0, 6])
    c.crease(body, -2, [
      [17, 29 + v],
      [22, 27 + v],
      [25, 28 + v],
    ]);
  c.ball(CREAM, 34, 30, 7.4, 10, { edge: 'none' });
  for (const x of [30, 38]) c.ball(CREAM, x, 39, 4, 2.6);
  head(c, 34, 14, p === 'sitBlink' ? 'shut' : 'flat');
  return c;
}
