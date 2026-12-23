import { describe, expect, it } from 'vitest';
import { at, bossPad, quadUv, reach, stamp, taper } from './boss-ink-kit';
import { MUTE_FRAMES } from './mute-art';
import { MUTE_ENTRANCE } from './mute-entrance';
import { MUTE_BUST_H, MUTE_BUST_W, MUTE_INK_BUST, MUTE_INK_BUST_EYES, MUTE_INK_FACES } from './mute-ink-bust';
import { MUTE_INK_FRAMES } from './mute-ink-field';
import { MUTE_INK_ENTRANCE as A, MUTE_INK_EXTRA, MUTE_INK_FIGURE } from './mute-ink-figure';
import type { InkFrame } from './pinar-ink';

const HEX = (d: Uint8ClampedArray, i: number) =>
  '#' + [0, 1, 2].map((q) => d[i + q].toString(16).padStart(2, '0')).join('');
const INK = '#15171c';
const SLASH = ['draw0', 'draw1'];
const build = (t: Record<string, () => InkFrame>) =>
  Object.entries(t).map(([k, f]): [string, InkFrame, Uint8ClampedArray] => {
    const c = f();
    return [k, c, c.pixels()];
  });
const FIG = build({ ...MUTE_INK_FIGURE, ...MUTE_INK_EXTRA }),
  BUST = build({ ...MUTE_INK_BUST, ...MUTE_INK_FACES });

describe('Mute Bey ince piksel: büyük figür', () => {
  it('bugünkü girişin bütün kareleri aynı adla, iki katı tuvalde', () => {
    expect(Object.keys(MUTE_INK_FIGURE)).toEqual(Object.keys(MUTE_ENTRANCE.frames));
    for (const [k, c] of FIG) expect([c.w, c.h], k).toEqual([A.w * A.px, A.h * A.px]);
  });

  it('ayak tabanı aynı yerde; figür bugünkü kadar yer kaplar', () => {
    for (const [k, c, d] of FIG) {
      const row = (y: number) => {
        let n = 0;
        for (let x = 0; x < c.w; x++) if (d[(y * c.w + x) * 4 + 3]) n++;
        return n;
      };
      let foot = c.h - 1;
      while (!row(foot)) foot--;
      expect(Math.abs(foot - A.foot * A.px), k).toBeLessThanOrEqual(5); // kontur + sert gölge
      const old = MUTE_ENTRANCE.frames[k]?.();
      if (!old) continue;
      const count = (p: Uint8ClampedArray) => p.reduce((s, v, i) => s + (i % 4 === 3 && v ? 1 : 0), 0);
      const r = count(d) / (count(old.pixels()) * 4);
      expect(r, k).toBeGreaterThan(0.95);
      expect(r, k).toBeLessThan(1.25);
    }
  });

  it('yarı saydam piksel yok, kare başına en çok 50 renk, dış kenar mürekkep', () => {
    for (const [k, c, d] of FIG) {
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
      expect(col.size, k).toBeLessThanOrEqual(50);
      expect(open, k).toBe(0);
      // savuruş izi dışında hiçbir kare tuvalin kenarına değmez (kırpılma yok)
      if (!SLASH.includes(k))
        for (let y = 0; y < c.h; y++)
          expect(d[y * c.w * 4 + 3] + d[(y * c.w + c.w - 1) * 4 + 3], `${k} ${y}`).toBe(0);
    }
  });

  it('kareler birbirinden ayrı: hazırlık, çekiş, vuruş, konuşma, göz kırpma', () => {
    const keys = FIG.map(([, , d]) => d.join());
    expect(new Set(keys).size).toBe(FIG.length);
  });

  it('motor verisi: ölçü, süre, ses ve kart bugünkü; yalnız kareler ve `px` yeni', () => {
    const { frames, px, prop, ...rest } = A,
      { frames: old, prop: oldProp, ...o } = MUTE_ENTRANCE;
    expect(rest).toEqual(o);
    expect(px).toBe(2);
    expect(Object.keys(frames)).toEqual(Object.keys(old));
    // saçılan davetler: aynı sayı, iki katı boy
    expect([prop.n, prop.px]).toEqual([oldProp!.n, 2]);
    prop.frames.forEach((f, i) => {
      const c = f(),
        q = oldProp!.frames[i]();
      expect([c.w, c.h]).toEqual([q.w * 2, q.h * 2]);
    });
  });

  it('donan pozun yüzü ve dizüstüsü `main` kutusunda; parıltı camın üstünde', () => {
    const px = (k: string, x: number, y: number) => {
      const [, c, d] = FIG.find(([q]) => q === k)!;
      return HEX(d, (y * c.w + x) * 4);
    };
    // kayıt ışığı yeşili (konuşan kutu) dizüstünde görünür
    const [x, y, w, h] = A.main.map((v) => v * A.px);
    let live = 0;
    for (let v = y; v < y + h; v++)
      for (let u = x; u < x + w; u++) if (px('hit0', u, v) === '#5be37d') live++;
    expect(live).toBeGreaterThan(120);
    const [gx, gy] = A.glint.at.map((v) => v * A.px);
    const near = new Set<string>();
    for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) near.add(px(A.glint.f, gx + u, gy + v));
    expect([...near].some((q) => q === '#ffffff' || q === '#d4ffdb')).toBe(true);
  });
});

describe('Mute Bey ince piksel: büst', () => {
  it('64×72, saydamlık yok, iki hâl farklı, göz noktaları irisin üstünde', () => {
    for (const [k, c, d] of BUST) {
      expect([c.w, c.h], k).toEqual([MUTE_BUST_W, MUTE_BUST_H]);
      const col = new Set<string>();
      for (let i = 0; i < d.length; i += 4) {
        expect([0, 255]).toContain(d[i + 3]);
        if (d[i + 3]) col.add(HEX(d, i));
      }
      expect(col.size, k).toBeLessThanOrEqual(50);
    }
    const [bust, bare] = BUST;
    expect(bust[2].join()).not.toBe(bare[2].join());
    for (const [x, y] of MUTE_INK_BUST_EYES) {
      const row = [-2, -1, 0, 1, 2].map((u) => HEX(bare[2], (y * MUTE_BUST_W + x + u) * 4));
      expect(row, `${x},${y}`).toContain('#7a4426');
    }
  });
});

describe('Mute Bey ince piksel: saha', () => {
  it('aynı adlar, aynı boy, aynı silüet (altta +1 px); uyarı renkleri yerinde', () => {
    expect(Object.keys(MUTE_INK_FRAMES)).toEqual(Object.keys(MUTE_FRAMES));
    // canlı yeşil ve parlağı, kayıt kırmızısı, düğme kırmızıları, davet dalgası
    const KEEP = ['#5be37d', '#c9ffd2', '#ff3b4a', '#ea4257', '#ffd45e'];
    for (const [k, f] of Object.entries(MUTE_INK_FRAMES)) {
      const c = f(),
        o = MUTE_FRAMES[k](),
        d = c.pixels(),
        e = o.pixels(),
        n = new Map<string, number>(),
        m = new Map<string, number>(),
        col = new Set<string>();
      expect([c.w, c.h], k).toEqual([o.w, o.h]);
      let extra = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (e[i + 3]) {
          expect(d[i + 3], k).toBe(e[i + 3]);
          const h = HEX(e, i);
          m.set(h, (m.get(h) ?? 0) + 1);
        } else if (d[i + 3]) {
          extra++;
          expect(e[i - c.w * 4 + 3], k).toBe(255);
          expect(HEX(d, i), k).toBe(INK);
        }
        if (d[i + 3]) {
          const h = HEX(d, i);
          col.add(h);
          n.set(h, (n.get(h) ?? 0) + 1);
        }
      }
      expect(extra, k).toBeLessThan(90);
      expect(col.size, k).toBeLessThanOrEqual(50);
      for (const q of KEEP) expect(n.get(q) ?? 0, `${k} ${q}`).toBe(m.get(q) ?? 0);
    }
  });
});

describe('boss mürekkep araçları', () => {
  it('reach: iki kol aynı boyda, dirsek istenen yana bükülür', () => {
    const el = reach([0, 0], [20, 0], [10, 9], 15, 14);
    expect(Math.hypot(...el)).toBeCloseTo(15, 5);
    expect(Math.hypot(el[0] - 20, el[1])).toBeCloseTo(14, 5);
    expect(el[1]).toBeGreaterThan(0);
    expect(reach([0, 0], [20, 0], [10, -9], 15, 14)[1]).toBeLessThan(0);
    // uzakta kol kopmaz: uçlar arası düz
    expect(reach([0, 0], [60, 0], [10, 9], 15, 15)[0]).toBeCloseTo(30, 0);
  });

  it('quadUv köşeleri [0,1]² ye çevirir, dışı null', () => {
    const f = quadUv([
      [10, 10],
      [30, 6],
      [32, 28],
      [9, 30],
    ]);
    const [s, t] = f(20, 18)!;
    expect(s).toBeGreaterThan(0.3);
    expect(s).toBeLessThan(0.7);
    expect(t).toBeGreaterThan(0.3);
    expect(t).toBeLessThan(0.7);
    expect(f(2, 2)).toBeNull();
  });

  it('eklem çerçevesi ve eğimli harita delik açmaz', () => {
    const j = at([10, 10], Math.PI / 2);
    expect(j.p(4, 0)[1]).toBeCloseTo(14, 5);
    expect(taper([0, 0, 2], [10, 0, 1])(9, 1.5)).toBe(false);
    const rows = Array.from({ length: 6 }, () => 'xxxxxxxxxx');
    for (const a of [0, 0.2, -0.3]) {
      const pad = bossPad(20, 20, 2);
      stamp(pad, at([10, 10], a), -2.5, -1.5, rows, { x: '#ffffff' });
      const n = pad.d.filter(Boolean).length;
      expect(n, `${a}`).toBeGreaterThanOrEqual(54);
      expect(n, `${a}`).toBeLessThanOrEqual(66);
    }
  });
});
