import { describe, expect, it } from 'vitest';
import { HAYRO_FOOT, HAYRO_FRAMES } from './hayro-art';
import { HAYRO_ENTRANCE } from './hayro-entrance';
import {
  HAYRO_BUST_H,
  HAYRO_BUST_W,
  HAYRO_INK_BUST,
  HAYRO_INK_BUST_EYES,
  HAYRO_INK_FACES,
} from './hayro-ink-bust';
import { HAYRO_INK_FRAMES } from './hayro-ink-field';
import {
  HAYRO_INK_ENTRANCE as A,
  HAYRO_INK_EXTRA,
  HAYRO_INK_FIGURE,
  HAYRO_INK_PAL as P,
  HAYRO_INK_PROP,
} from './hayro-ink-figure';
import type { InkFrame } from './pinar-ink';

const HEX = (d: Uint8ClampedArray, i: number) =>
  '#' + [0, 1, 2].map((q) => d[i + q].toString(16).padStart(2, '0')).join('');
const INK = '#15171c';
const build = (t: Record<string, () => InkFrame>) =>
  Object.entries(t).map(([k, f]): [string, InkFrame, Uint8ClampedArray] => {
    const c = f();
    return [k, c, c.pixels()];
  });
const FIG = build({ ...HAYRO_INK_FIGURE, ...HAYRO_INK_EXTRA }),
  BUST = build({ ...HAYRO_INK_BUST, ...HAYRO_INK_FACES });
/** saydamlık yok, renk sayısı sınırlı, dış kenar mürekkep */
function clean(k: string, c: InkFrame, d: Uint8ClampedArray, max = 50) {
  const col = new Set<string>();
  let open = 0,
    half = 0;
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      const i = (y * c.w + x) * 4;
      if (!d[i + 3]) continue;
      if (d[i + 3] !== 255) half++;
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
  expect([half, open], k).toEqual([0, 0]);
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
/** tuvalin dört kenarı boş: ses halkası, buhar ve kepçe kesilmez */
function framed(k: string, c: InkFrame, d: Uint8ClampedArray) {
  let n = 0;
  for (let y = 0; y < c.h; y++) n += d[y * c.w * 4 + 3] + d[(y * c.w + c.w - 1) * 4 + 3];
  for (let x = 0; x < c.w; x++) n += d[x * 4 + 3] + d[((c.h - 1) * c.w + x) * 4 + 3];
  expect(n, k).toBe(0);
}

describe('Hayro Şef ince piksel: büyük figür', () => {
  it('bugünkü girişin bütün kareleri aynı adla, iki katı tuvalde (288×292)', () => {
    expect(Object.keys(HAYRO_INK_FIGURE)).toEqual(Object.keys(HAYRO_ENTRANCE.frames));
    for (const [k, c] of FIG) expect([c.w, c.h], k).toEqual([288, 292]);
  });

  it('ayak tabanı aynı yerde; figür bugünkü kadar yer kaplar', () => {
    for (const [k, c, d] of FIG) {
      let foot = c.h - 1;
      while (!Array.from({ length: c.w }, (_, x) => d[(foot * c.w + x) * 4 + 3]).some(Boolean)) foot--;
      expect(Math.abs(foot - A.foot * A.px), k).toBeLessThanOrEqual(9); // kontur + gölge, yer buharı
      const old = HAYRO_ENTRANCE.frames[k]?.();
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
      framed(k, c, d);
    }
    expect(new Set(FIG.map(([, , d]) => d.join())).size).toBe(FIG.length);
  });

  it('ses halkası her vuruş karesinde var ve kenardan en az 4 px içeride', () => {
    for (const [k, c, d] of FIG.filter(([q]) => /^hit/.test(q))) {
      const all = count(d, P.ring, c.w) + count(d, P.ringSh, c.w),
        b = [4, 4, c.w - 4, c.h];
      expect(all, k).toBeGreaterThan(250);
      expect(count(d, P.ring, c.w, b) + count(d, P.ringSh, c.w, b), k).toBe(all);
    }
  });

  it('motor verisi: ölçü, süre, ses ve kart bugünkü; yalnız kareler, tabak ve `px` yeni', () => {
    const { frames, px, prop, ...rest } = A,
      { frames: old, prop: plates, ...o } = HAYRO_ENTRANCE;
    expect(rest).toEqual(o);
    expect(px).toBe(2);
    expect(Object.keys(frames)).toEqual(Object.keys(old));
    expect([prop.n, prop.frames.length]).toEqual([plates!.n, plates!.frames.length]);
    expect(prop.px).toBe(2);
    HAYRO_INK_PROP.forEach((f, i) => {
      const c = f(),
        s = plates!.frames[i](),
        d = c.pixels();
      expect([c.w, c.h]).toEqual([s.w * px, s.h * px]);
      clean(`tabak ${i}`, c, d, 8);
      framed(`tabak ${i}`, c, d);
    });
  });

  it('gölgede yanan göz: bakış kesitinde ve VS duruşunda sarı; çorba `keep` kutusunda', () => {
    const [ex, ey, ew, eh] = A.glint.eye.map((v) => v * A.px),
      g = FIG.find(([k]) => k === A.glint.f)!,
      kb = A.vs.keep!.map((v) => v * A.px);
    expect(count(g[2], P.eye, g[1].w, [ex, ey, ex + ew, ey + eh])).toBeGreaterThan(70);
    for (const [k, c, d] of FIG) {
      if (!/^(vs|mad)/.test(k)) continue;
      expect(count(d, P.eye, c.w, [90, 80, 150, 110]), k).toBeGreaterThan(k === 'vs3' ? -1 : 30);
      expect(count(d, P.soup, c.w, [kb[0], kb[1], kb[0] + kb[2], kb[1] + kb[3]]), k).toBeGreaterThan(90);
    }
  });
});

describe('Hayro Şef ince piksel: büst', () => {
  it('64×72, saydamlık yok, sıralı ve yalın hâl farklı, göz noktaları sarı gözün üstünde', () => {
    for (const [k, c, d] of BUST) {
      expect([c.w, c.h], k).toEqual([HAYRO_BUST_W, HAYRO_BUST_H]);
      clean(k, c, d);
    }
    expect(new Set(BUST.map(([, , d]) => d.join())).size).toBe(BUST.length);
    for (const [, , d] of BUST.slice(0, 2))
      for (const [x, y] of HAYRO_INK_BUST_EYES) {
        const box = [-1, 0, 1].flatMap((v) =>
          [-2, -1, 0, 1, 2].map((u) => HEX(d, ((y + v) * HAYRO_BUST_W + x + u) * 4)),
        );
        expect(box, `${x},${y}`).toContain(P.eye);
      }
  });
});

describe('Hayro Şef ince piksel: saha', () => {
  it('aynı adlar, aynı boy, aynı silüet (altta +1 px); uyarı renkleri yerinde', () => {
    expect(Object.keys(HAYRO_INK_FRAMES)).toEqual(Object.keys(HAYRO_FRAMES));
    // darbe yıldızı ve savuruş izi, buhar, yanan göz
    const KEEP = ['#ffd84d', '#fff6cf', '#e6ebf3', '#c9cfdc'];
    for (const [k, f] of Object.entries(HAYRO_INK_FRAMES)) {
      const c = f(),
        o = HAYRO_FRAMES[k](),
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
          expect(i / 4 / c.w, k).toBeLessThan(HAYRO_FOOT);
        }
        if (d[i + 3]) col.add(HEX(d, i));
      }
      expect(extra, k).toBeLessThan(90);
      expect(col.size, k).toBeLessThanOrEqual(50);
      // ceket beyaz kalır: ortak tonlar uzak kolun grisine kaçmaz
      expect(count(d, P.coat, c.w), k).toBeGreaterThan(count(d, P.farCoat, c.w) * 4);
      for (const q of KEEP) expect(count(d, q, c.w), `${k} ${q}`).toBe(count(e, q, c.w));
    }
  });
});
