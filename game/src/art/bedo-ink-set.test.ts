import { describe, expect, it } from 'vitest';
import { BEDO_FRAMES } from './bedo-art';
import { BEDO_ENTRANCE } from './bedo-entrance';
import { BEDO_BUST_H, BEDO_BUST_W, BEDO_INK_BUST, BEDO_INK_BUST_EYES, BEDO_INK_FACES } from './bedo-ink-bust';
import { BEDO_INK_FRAMES } from './bedo-ink-field';
import {
  BEDO_INK_ENTRANCE as A,
  BEDO_INK_EXTRA,
  BEDO_INK_FIGURE,
  BEDO_INK_LIT,
  BEDO_INK_PAL as PAL,
  BEDO_INK_PROPS,
} from './bedo-ink-figure';
import type { InkFrame } from './pinar-ink';

const HEX = (d: Uint8ClampedArray, i: number) =>
  '#' + [0, 1, 2].map((q) => d[i + q].toString(16).padStart(2, '0')).join('');
const INK = '#15171c';
const { calm: CALM, rage: RAGE } = BEDO_INK_LIT;
const build = (t: Record<string, () => InkFrame>) =>
  Object.entries(t).map(([k, f]): [string, InkFrame, Uint8ClampedArray] => {
    const c = f();
    return [k, c, c.pixels()];
  });
const FIG = build({ ...BEDO_INK_FIGURE, ...BEDO_INK_EXTRA }),
  BUST = build({ ...BEDO_INK_BUST, ...BEDO_INK_FACES });
/** renk sayısı ve saydamlık; `edge`: dış kenarda mürekkep olmayan piksel sayısı */
function scan(c: InkFrame, d: Uint8ClampedArray) {
  const col = new Map<string, number>();
  let edge = 0,
    half = 0;
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const i = (y * c.w + x) * 4;
      if (!d[i + 3]) continue;
      if (d[i + 3] !== 255) half++;
      const h = HEX(d, i);
      col.set(h, (col.get(h) ?? 0) + 1);
      const open = [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ].some(([u, v]) => u >= 0 && v >= 0 && u < c.w && v < c.h && !d[(v * c.w + u) * 4 + 3]);
      if (open && h !== INK) edge++;
    }
  return { col, edge, half };
}

describe('BEDO AI ince piksel: büyük figür', () => {
  it('bugünkü girişin bütün kareleri aynı adla, iki katı tuvalde', () => {
    expect(Object.keys(BEDO_INK_FIGURE)).toEqual(Object.keys(BEDO_ENTRANCE.frames));
    for (const [k, c] of FIG) expect([c.w, c.h], k).toEqual([A.w * A.px, A.h * A.px]);
  });

  it('ayak tabanı aynı yerde; figür bugünkü kadar yer kaplar', () => {
    for (const [k, c, d] of FIG) {
      let foot = c.h - 1;
      while (!d.subarray(foot * c.w * 4, (foot + 1) * c.w * 4).some((v, i) => i % 4 === 3 && v)) foot--;
      expect(Math.abs(foot - A.foot * A.px), k).toBeLessThanOrEqual(5); // kontur + sert gölge
      const old = BEDO_ENTRANCE.frames[k]?.();
      if (!old) continue;
      const count = (p: Uint8ClampedArray) => p.reduce((s, v, i) => s + (i % 4 === 3 && v ? 1 : 0), 0);
      const r = count(d) / (count(old.pixels()) * 4);
      expect(r, k).toBeGreaterThan(0.95);
      expect(r, k).toBeLessThan(1.25);
    }
  });

  it('yarı saydam piksel yok, kare başına en çok 50 renk, dış kenar mürekkep, kırpılma yok', () => {
    for (const [k, c, d] of FIG) {
      const s = scan(c, d);
      expect(s.half, k).toBe(0);
      expect(s.col.size, k).toBeLessThanOrEqual(50);
      expect(s.edge, k).toBe(0);
      for (let y = 0; y < c.h; y++)
        expect(d[y * c.w * 4 + 3] + d[(y * c.w + c.w - 1) * 4 + 3], `${k} ${y}`).toBe(0);
    }
  });

  it('kareler birbirinden ayrı', () => {
    expect(new Set(FIG.map(([, , d]) => d.join())).size).toBe(FIG.length);
  });

  it('motor verisi: ölçü, süre, ses ve kart bugünkü; yalnız kareler ve `px` yeni', () => {
    const { frames, px, prop, ...rest } = A,
      { frames: old, prop: oldProp, ...o } = BEDO_ENTRANCE;
    expect(rest).toEqual(o);
    expect(px).toBe(2);
    expect(Object.keys(frames)).toEqual(Object.keys(old));
    // saçılan balonlar: aynı sayı, iki katı boy
    expect(prop.n).toBe(oldProp?.n);
    expect(prop.px).toBe(2);
    expect(BEDO_INK_PROPS).toHaveLength(oldProp!.frames.length);
    BEDO_INK_PROPS.forEach((f, i) => {
      const c = f(),
        q = oldProp!.frames[i]();
      expect([c.w, c.h]).toEqual([q.w * 2, q.h * 2]);
      expect(scan(c, c.pixels()).edge).toBe(0);
    });
  });

  it('öfkede yüz aynı: koyu bant ve hoparlör yerinde, ışık kırmızı; hoparlörde beyaz delik yok', () => {
    for (const [k, c, d] of [...FIG, ...BUST].filter(([q]) => q.startsWith('mad'))) {
      const { col } = scan(c, d);
      for (const q of Object.values(CALM).slice(0, 4)) expect(col.has(q), `${k} ${q}`).toBe(false);
      expect(col.get(RAGE.c) ?? 0, k).toBeGreaterThan(40);
      expect(col.get(PAL.dark) ?? 0, k).toBeGreaterThan(80);
      expect(col.has(PAL.hole), k).toBe(true);
    }
    // ızgara kutusu (birim): yalnız koyu, sönük delik ve ışık rengi
    const [, c, d] = FIG.find(([q]) => q === 'vs1')!;
    for (let y = 48 * 2; y < 54 * 2; y++)
      for (let x = 47 * 2; x < 55 * 2; x++)
        expect([PAL.dark, PAL.hole, CALM.c, CALM.p], `${x},${y}`).toContain(HEX(d, (y * c.w + x) * 4));
  });

  it('parıltı yanan yarığın üstünde; donan pozun yüzü patlamanın merkezinde', () => {
    const px = (k: string, x: number, y: number) => {
      const [, c, d] = FIG.find(([q]) => q === k)!;
      return HEX(d, (y * c.w + x) * 4);
    };
    const near = (k: string, [x, y]: readonly number[], r: number) => {
      const s = new Set<string>();
      for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) s.add(px(k, x * 2 + u, y * 2 + v));
      return s;
    };
    expect(near(A.glint.f, A.glint.at, 4).has(CALM.hi)).toBe(true);
    expect(near('hit0', A.burst, 6).has(CALM.hi)).toBe(true);
  });
});

describe('BEDO AI ince piksel: büst', () => {
  it('64×72, saydamlık yok, iki hâl farklı, göz noktaları yanan yarığın üstünde', () => {
    for (const [k, c, d] of BUST) {
      expect([c.w, c.h], k).toEqual([BEDO_BUST_W, BEDO_BUST_H]);
      const s = scan(c, d);
      expect(s.half, k).toBe(0);
      expect(s.col.size, k).toBeLessThanOrEqual(50);
    }
    const [bust, bare] = BUST;
    expect(bust[2].join()).not.toBe(bare[2].join());
    for (const [x, y] of BEDO_INK_BUST_EYES) {
      const row = [-2, -1, 0, 1, 2].map((u) => HEX(bare[2], (y * BEDO_BUST_W + x + u) * 4));
      expect(row, `${x},${y}`).toContain(CALM.p);
    }
  });
});

describe('BEDO AI ince piksel: saha', () => {
  it('aynı adlar, aynı boy, aynı silüet (altta +1 px); ışık, ışın ve uyarı pikselleri birebir yerinde', () => {
    expect(Object.keys(BEDO_INK_FRAMES)).toEqual(Object.keys(BEDO_FRAMES));
    const KEEP = new Set([CALM, RAGE].flatMap((q) => [q.hi, q.p, q.c, q.d]));
    for (const [k, f] of Object.entries(BEDO_INK_FRAMES)) {
      const c = f(),
        o = BEDO_FRAMES[k](),
        d = c.pixels(),
        e = o.pixels();
      expect([c.w, c.h], k).toEqual([o.w, o.h]);
      let extra = 0,
        moved = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (e[i + 3]) {
          expect(d[i + 3], k).toBe(e[i + 3]);
          if (KEEP.has(HEX(e, i)) && HEX(d, i) !== HEX(e, i)) moved++;
        } else if (d[i + 3]) {
          extra++;
          expect(e[i - c.w * 4 + 3], k).toBe(255);
          expect(HEX(d, i), k).toBe(INK);
        }
      }
      expect(moved, k).toBe(0);
      expect(extra, k).toBeLessThan(110); // klavye ve balonun altı da kalınlaşır
      expect(scan(c, d).col.size, k).toBeLessThanOrEqual(50);
    }
  });
});
