import { describe, expect, it } from 'vitest';
import { KILIT_FOOT, KILIT_FRAMES } from './kilitcioglu-art';
import { KILIT_ENTRANCE } from './kilitcioglu-entrance';
import {
  KILIT_BUST_H,
  KILIT_BUST_W,
  KILIT_INK_BUST,
  KILIT_INK_BUST_EYES,
  KILIT_INK_FACES,
} from './kilitcioglu-ink-bust';
import { KILIT_INK_FRAMES } from './kilitcioglu-ink-field';
import {
  KILIT_INK_ENTRANCE as A,
  KILIT_INK_EXTRA,
  KILIT_INK_FIGURE,
  KILIT_INK_PAL as P,
  KILIT_INK_PROP,
} from './kilitcioglu-ink-figure';
import type { InkFrame } from './pinar-ink';

const HEX = (d: Uint8ClampedArray, i: number) =>
  '#' + [0, 1, 2].map((q) => d[i + q].toString(16).padStart(2, '0')).join('');
const INK = '#15171c';
const build = (t: Record<string, () => InkFrame>) =>
  Object.entries(t).map(([k, f]): [string, InkFrame, Uint8ClampedArray] => {
    const c = f();
    return [k, c, c.pixels()];
  });
const FIG = build({ ...KILIT_INK_FIGURE, ...KILIT_INK_EXTRA }),
  BUST = build({ ...KILIT_INK_BUST, ...KILIT_INK_FACES });
/** saydamlık yok, renk sayısı sınırlı, dış kenar mürekkep */
function clean(k: string, c: InkFrame, d: Uint8ClampedArray, max = 50) {
  const col = new Set<string>();
  let open = 0;
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const i = (y * c.w + x) * 4;
      if (!d[i + 3]) continue;
      expect(d[i + 3]).toBe(255);
      const h = HEX(d, i);
      col.add(h);
      const edge = [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ].some(([u, v]) => u >= 0 && v >= 0 && u < c.w && v < c.h && !d[(v * c.w + u) * 4 + 3]);
      if (edge && h !== INK) open++;
    }
  expect(col.size, k).toBeLessThanOrEqual(max);
  expect(open, k).toBe(0);
}
const count = (d: Uint8ClampedArray, c: string, w: number, b = [0, 0, 1e4, 1e4]) => {
  let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % w,
      y = Math.floor(i / 4 / w);
    if (d[i + 3] && x >= b[0] && y >= b[1] && x < b[2] && y < b[3] && HEX(d, i) === c) n++;
  }
  return n;
};

describe('Kilitçioğlu ince piksel: büyük figür', () => {
  it('bugünkü girişin bütün kareleri aynı adla, iki katı tuvalde', () => {
    expect(Object.keys(KILIT_INK_FIGURE)).toEqual(Object.keys(KILIT_ENTRANCE.frames));
    for (const [k, c] of FIG) expect([c.w, c.h], k).toEqual([A.w * A.px, A.h * A.px]);
  });

  it('ayak tabanı aynı yerde; figür bugünkü kadar yer kaplar', () => {
    for (const [k, c, d] of FIG) {
      let foot = c.h - 1;
      while (!Array.from({ length: c.w }, (_, x) => d[(foot * c.w + x) * 4 + 3]).some(Boolean)) foot--;
      expect(Math.abs(foot - A.foot * A.px), k).toBeLessThanOrEqual(6); // kontur + sert gölge
      const old = KILIT_ENTRANCE.frames[k]?.();
      if (!old) continue;
      const area = (p: Uint8ClampedArray) => p.reduce((s, v, i) => s + (i % 4 === 3 && v ? 1 : 0), 0),
        r = area(d) / (area(old.pixels()) * 4);
      expect(r, k).toBeGreaterThan(0.95);
      expect(r, k).toBeLessThan(1.25);
    }
  });

  it('yarı saydam piksel yok, kare başına en çok 50 renk, dış kenar mürekkep, kırpılma yok', () => {
    for (const [k, c, d] of FIG) {
      clean(k, c, d);
      for (let y = 0; y < c.h; y++)
        expect(d[y * c.w * 4 + 3] + d[(y * c.w + c.w - 1) * 4 + 3], `${k} satır ${y}`).toBe(0);
      for (let x = 0; x < c.w; x++)
        expect(d[x * 4 + 3] + d[((c.h - 1) * c.w + x) * 4 + 3], `${k} sütun ${x}`).toBe(0);
    }
  });

  it('kareler ayrı; zaman donunca hit1 ve hit2 arasında yalnız saniye kolu oynar', () => {
    expect(new Set(FIG.map(([, , d]) => d.join())).size).toBe(FIG.length);
    const [a, b] = ['hit1', 'hit2'].map((k) => FIG.find(([q]) => q === k)!),
      w = a[1].w;
    let n = 0;
    for (let i = 0; i < a[2].length; i += 4)
      if (HEX(a[2], i) !== HEX(b[2], i)) {
        n++;
        const x = (i / 4) % w,
          y = Math.floor(i / 4 / w);
        // saatin üst yarısı (merkez 116, 220; yarıçap 50)
        expect(Math.hypot(x - 116, y - 220)).toBeLessThan(50);
      }
    expect(n).toBeGreaterThan(20);
  });

  it('motor verisi: ölçü, süre, ses ve kart bugünkü; yalnız kareler, evrak ve `px` yeni', () => {
    const { frames, px, prop, ...rest } = A,
      { frames: old, prop: sheets, ...o } = KILIT_ENTRANCE;
    expect(rest).toEqual(o);
    expect(px).toBe(2);
    expect(Object.keys(frames)).toEqual(Object.keys(old));
    expect([prop.n, prop.frames.length]).toEqual([sheets!.n, sheets!.frames.length]);
    expect(prop.px).toBe(2);
    KILIT_INK_PROP.forEach((f, i) => {
      const c = f(),
        s = sheets!.frames[i]();
      expect([c.w, c.h]).toEqual([s.w * px, s.h * px]);
      clean(`evrak ${i}`, c, c.pixels(), 6);
    });
  });

  it('17:59 ekranı vuruşta ve VS duruşunda okunur; parıltı camın üstünde; saat `keep` kutusunda', () => {
    const [mx, my, mw, mh] = A.main.map((v) => v * A.px),
      kb = A.vs.keep!.map((v) => v * A.px);
    for (const [k, c, d] of FIG) {
      if (/^hit[12]/.test(k))
        expect(count(d, P.amberHi, c.w, [mx, my, mx + mw, my + mh]), k).toBeGreaterThan(90);
      if (/^(vs|mad)/.test(k))
        // rakamlar + kasa: altın kutunun dışına taşmaz
        expect(
          count(d, P.gold, c.w) - count(d, P.gold, c.w, [kb[0], kb[1], kb[0] + kb[2], kb[1] + kb[3]]),
          k,
        ).toBe(0);
    }
    const [gx, gy] = A.glint.at.map((v) => v * A.px),
      g = FIG.find(([k]) => k === A.glint.f)!;
    expect(count(g[2], '#ffffff', g[1].w, [gx - 5, gy - 5, gx + 6, gy + 6])).toBeGreaterThan(4);
  });
});

describe('Kilitçioğlu ince piksel: büst', () => {
  it('64×72, saydamlık yok, saatli ve yalın hâl farklı, göz noktaları irisin üstünde', () => {
    for (const [k, c, d] of BUST) {
      expect([c.w, c.h], k).toEqual([KILIT_BUST_W, KILIT_BUST_H]);
      clean(k, c, d);
    }
    expect(new Set(BUST.map(([, , d]) => d.join())).size).toBe(BUST.length);
    for (const [, , d] of BUST.slice(0, 2))
      for (const [x, y] of KILIT_INK_BUST_EYES) {
        const box = [-1, 0, 1].flatMap((v) =>
          [-2, -1, 0, 1, 2].map((u) => HEX(d, ((y + v) * KILIT_BUST_W + x + u) * 4)),
        );
        expect(box, `${x},${y}`).toContain(P.iris);
      }
  });
});

describe('Kilitçioğlu ince piksel: saha', () => {
  it('aynı adlar, aynı boy, aynı silüet (altta +1 px); uyarı renkleri yerinde', () => {
    expect(Object.keys(KILIT_INK_FRAMES)).toEqual(Object.keys(KILIT_FRAMES));
    // kehribar ekran ve ışını, akkor saat, kırmızı saniye kolu
    const KEEP = ['#ff9a3c', '#ffd27a', '#fff6d8', '#c8601c', '#e0262e', '#ffc65a', '#f09436'];
    for (const [k, f] of Object.entries(KILIT_INK_FRAMES)) {
      const c = f(),
        o = KILIT_FRAMES[k](),
        d = c.pixels(),
        e = o.pixels(),
        col = new Set<string>();
      expect([c.w, c.h], k).toEqual([o.w, o.h]);
      let extra = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (e[i + 3]) expect(d[i + 3], k).toBe(e[i + 3]);
        else if (d[i + 3]) {
          extra++;
          expect(e[i - c.w * 4 + 3], k).toBe(255);
          expect(HEX(d, i), k).toBe(INK);
          expect(i / 4 / c.w, k).toBeLessThan(KILIT_FOOT);
        }
        if (d[i + 3]) col.add(HEX(d, i));
      }
      expect(extra, k).toBeLessThan(90);
      expect(col.size, k).toBeLessThanOrEqual(50);
      for (const q of KEEP) expect(count(d, q, c.w), `${k} ${q}`).toBe(count(e, q, c.w));
    }
  });
});
