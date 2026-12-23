import { describe, expect, it } from 'vitest';
import { SIZI_FOOT, SIZI_FRAMES } from './sizi-art';
import { SIZI_ENTRANCE } from './sizi-entrance';
import { SIZI_BUST_H, SIZI_BUST_W, SIZI_INK_BUST, SIZI_INK_BUST_EYES, SIZI_INK_FACES } from './sizi-ink-bust';
import { SIZI_INK_FRAMES } from './sizi-ink-field';
import {
  SIZI_INK_ENTRANCE as A,
  SIZI_INK_EXTRA,
  SIZI_INK_FIGURE,
  SIZI_INK_PAL as P,
  SIZI_INK_PROP,
} from './sizi-ink-figure';
import type { InkFrame } from './pinar-ink';

const HEX = (d: Uint8ClampedArray, i: number) =>
  '#' + [0, 1, 2].map((q) => d[i + q].toString(16).padStart(2, '0')).join('');
const INK = '#15171c';
const build = (t: Record<string, () => InkFrame>) =>
  Object.entries(t).map(([k, f]): [string, InkFrame, Uint8ClampedArray] => {
    const c = f();
    return [k, c, c.pixels()];
  });
const FIG = build({ ...SIZI_INK_FIGURE, ...SIZI_INK_EXTRA }),
  BUST = build({ ...SIZI_INK_BUST, ...SIZI_INK_FACES });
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
/** tuvalin dört kenarı boş: kablo, kesik uç ve kapağın ışığı kesilmez */
function framed(k: string, c: InkFrame, d: Uint8ClampedArray) {
  let n = 0;
  for (let y = 0; y < c.h; y++) n += d[y * c.w * 4 + 3] + d[(y * c.w + c.w - 1) * 4 + 3];
  for (let x = 0; x < c.w; x++) n += d[x * 4 + 3] + d[((c.h - 1) * c.w + x) * 4 + 3];
  expect(n, k).toBe(0);
}

describe('Sizi Ararız ince piksel: büyük figür', () => {
  it('bugünkü girişin bütün kareleri aynı adla, iki katı tuvalde (240×280)', () => {
    expect(Object.keys(SIZI_INK_FIGURE)).toEqual(Object.keys(SIZI_ENTRANCE.frames));
    for (const [k, c] of FIG) expect([c.w, c.h], k).toEqual([240, 280]);
  });

  it('ayaklar girişte hiç oynamaz, taban aynı yerde; figür bugünkü kadar yer kaplar', () => {
    const feet = new Set<string>();
    for (const [k, c, d] of FIG) {
      let foot = c.h - 1;
      while (!Array.from({ length: c.w }, (_, x) => d[(foot * c.w + x) * 4 + 3]).some(Boolean)) foot--;
      expect(Math.abs(foot - A.foot * A.px), k).toBeLessThanOrEqual(5); // kontur + gölge
      let row = '';
      for (let x = 88; x < 184; x++) row += d[((A.foot * A.px - 2) * c.w + x) * 4 + 3] ? '1' : '0';
      expect(row, k).toContain('1');
      if (!/^(vs|mad)/.test(k)) feet.add(row);
      const old = SIZI_ENTRANCE.frames[k]?.();
      if (!old) continue;
      const area = (p: Uint8ClampedArray) => p.reduce((s, v, i) => s + (i % 4 === 3 && v ? 1 : 0), 0),
        r = area(d) / (area(old.pixels()) * 4);
      expect(r, k).toBeGreaterThan(0.95);
      expect(r, k).toBeLessThan(1.25);
    }
    expect(feet.size).toBe(1);
  });

  it('yarı saydam piksel yok, kare başına en çok 50 renk, dış kenar mürekkep, kırpılma yok', () => {
    for (const [k, c, d] of FIG) {
      clean(k, c, d);
      framed(k, c, d);
    }
    expect(new Set(FIG.map(([, , d]) => d.join())).size).toBe(FIG.length);
  });

  it('motor verisi: ölçü, süre, ses ve kart bugünkü; yalnız kareler, özgeçmiş ve `px` yeni', () => {
    const { frames, px, prop, ...rest } = A,
      { frames: old, prop: sheets, ...o } = SIZI_ENTRANCE;
    expect(rest).toEqual(o);
    expect(px).toBe(2);
    expect(Object.keys(frames)).toEqual(Object.keys(old));
    expect([prop.n, prop.frames.length]).toEqual([sheets!.n, sheets!.frames.length]);
    expect(prop.px).toBe(2);
    SIZI_INK_PROP.forEach((f, i) => {
      const c = f(),
        s = sheets!.frames[i](),
        d = c.pixels();
      expect([c.w, c.h]).toEqual([s.w * px, s.h * px]);
      clean(`özgeçmiş ${i}`, c, d, 10);
      framed(`özgeçmiş ${i}`, c, d);
    });
  });

  it('gözleri yalnız bakış kesitinde ve kesişte gölgeye girer; hazırlıkta kısık, kesişte iris ortada', () => {
    const [ex, ey, ew, eh] = A.glint.eye.map((v) => v * A.px),
      box = [ex, ey - 6, ex + ew, ey + eh],
      g = FIG.find(([k]) => k === A.glint.f)!;
    expect(count(g[2], P.glow, g[1].w, box) + count(g[2], P.glowHi, g[1].w, box)).toBeGreaterThan(20);
    for (const [k, c, d] of FIG) expect(count(d, P.shade, c.w) > 60, k).toBe(/^(eye|cut|vs2|mad)/.test(k));
  });

  it('kablo kesilene kadar bakır görünmez; VS duruşunda kesik uç `keep` kutusunda', () => {
    const kb = A.vs.keep!.map((v) => v * A.px);
    for (const [k, c, d] of FIG) {
      const all = count(d, P.copper, c.w);
      if (/^(prep|eye|snap)/.test(k)) expect(all, k).toBe(0);
      else expect(all, k).toBeGreaterThan(12);
      if (/^(vs|mad)/.test(k))
        expect(count(d, P.copper, c.w, [kb[0], kb[1], kb[0] + kb[2], kb[1] + kb[3]]), k).toBe(all);
    }
  });
});

describe('Sizi Ararız ince piksel: büst', () => {
  it('64×72, saydamlık yok, yığınlı ve yalın hâl farklı, göz noktaları mavi parıltının üstünde', () => {
    for (const [k, c, d] of BUST) {
      expect([c.w, c.h], k).toEqual([SIZI_BUST_W, SIZI_BUST_H]);
      clean(k, c, d);
    }
    expect(new Set(BUST.map(([, , d]) => d.join())).size).toBe(BUST.length);
    for (const [, , d] of BUST.slice(0, 2))
      for (const [x, y] of SIZI_INK_BUST_EYES) {
        const box = [-1, 0, 1].flatMap((v) =>
          [-2, -1, 0, 1, 2].map((u) => HEX(d, ((y + v) * SIZI_BUST_W + x + u) * 4)),
        );
        expect(box, `${x},${y}`).toContain(P.glow);
      }
  });
});

describe('Sizi Ararız ince piksel: saha', () => {
  it('aynı adlar, aynı boy, aynı silüet (altta +1 px); göz ışığı, sekmeler ve gölge yerinde', () => {
    expect(Object.keys(SIZI_INK_FRAMES)).toEqual(Object.keys(SIZI_FRAMES));
    // göz ışığı, üç sekme, kesik uç, yer gölgesi
    const KEEP = ['#7a8cff', '#ffd84d', '#5be0a3', '#ff7d8e', '#ffb45e', '#1a1420'];
    for (const [k, f] of Object.entries(SIZI_INK_FRAMES)) {
      const c = f(),
        o = SIZI_FRAMES[k](),
        d = c.pixels(),
        e = o.pixels(),
        col = new Set<string>();
      expect([c.w, c.h], k).toEqual([o.w, o.h]);
      let extra = 0,
        bad = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (e[i + 3]) bad += +(d[i + 3] !== e[i + 3]);
        else if (d[i + 3]) {
          extra++;
          bad += +(e[i - c.w * 4 + 3] !== 255 || HEX(d, i) !== INK || i / 4 / c.w >= SIZI_FOOT);
        }
        if (d[i + 3]) col.add(HEX(d, i));
      }
      expect(bad, k).toBe(0);
      expect(extra, k).toBeLessThan(90);
      expect(col.size, k).toBeLessThanOrEqual(50);
      for (const q of KEEP) expect(count(d, q, c.w), `${k} ${q}`).toBe(count(e, q, c.w));
    }
  });

  it('göz akı yalnız yakında: uzakta kibar yay göz', () => {
    const white = (n: string) => count(SIZI_INK_FRAMES[n]().pixels(), '#ffffff', 72, [34, 13, 50, 18]);
    for (let i = 0; i < 8; i++) {
      expect(white(`sizi_${i}`), `sizi_${i}`).toBe(0);
      expect(white(`siziA_${i}`), `siziA_${i}`).toBeGreaterThan(3);
    }
  });
});
