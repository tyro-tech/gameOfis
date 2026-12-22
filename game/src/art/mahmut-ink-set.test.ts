import { describe, expect, it } from 'vitest';
import { HERO_LOOKS } from './hero-looks';
import { MAHMUT_ANIMS, MAHMUT_FIGURE_FRAMES, MAHMUT_FRAMES } from './mahmut-art';
import { MAHMUT_INK_AVATAR, mahmutInkAvatar } from './mahmut-ink-avatar';
import { MAHMUT_INK_FIELD } from './mahmut-ink-field';
import {
  MAHMUT_INK_BONES as B,
  MAHMUT_INK_EXTRA,
  MAHMUT_INK_FACE,
  MAHMUT_INK_FIGURE,
  MAHMUT_INK_H as H,
  MAHMUT_PAL as P,
} from './mahmut-ink-figure';
import { INK, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';

const read = (f: InkFrame) => {
  const d = f.pixels(),
    at = (x: number, y: number) => {
      const i = (y * f.w + x) * 4;
      return x < 0 || y < 0 || x >= f.w || y >= f.h || !d[i + 3]
        ? null
        : '#' + [0, 1, 2].map((q) => d[i + q].toString(16).padStart(2, '0')).join('');
    },
    on: [number, number][] = [];
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (at(x, y)) on.push([x, y]);
  const xs = on.map((p) => p[0]),
    ys = on.map((p) => p[1]);
  return { d, at, on, x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)] };
};
/** her kare bir kez çizilir (240×184 kare yavaş) */
const cache = new Map<() => InkFrame, ReturnType<typeof read> & { f: InkFrame }>(),
  see = (make: () => InkFrame) => {
    let q = cache.get(make);
    if (!q) {
      const f = make();
      cache.set(make, (q = { ...read(f), f }));
    }
    return q;
  };
const all = { ...MAHMUT_INK_FIGURE, ...MAHMUT_INK_EXTRA, ...MAHMUT_INK_FIELD, ...MAHMUT_INK_AVATAR };

describe('mürekkep Mahmut seti', () => {
  it('kare adları ve sırası bugünkü setle aynı', () => {
    expect(Object.keys(MAHMUT_INK_FIELD)).toEqual(Object.keys(MAHMUT_FRAMES));
    expect(Object.keys(MAHMUT_INK_FIGURE)).toEqual(Object.keys(MAHMUT_FIGURE_FRAMES));
    expect(Object.keys(MAHMUT_INK_FIELD)).toHaveLength(
      Object.values(MAHMUT_ANIMS).reduce((a, d) => a + d.n, 0),
    );
    expect(MAHMUT_INK_FACE).toHaveLength(HERO_LOOKS.mahmut!.figure.frames.length - 1); // `said` sıra dışı;
  });
  it.each(Object.entries(all))('%s: yarı saydam yok, en çok 50 renk, dış kenar mürekkep', (name, make) => {
    const { f, d, at, on } = see(make);
    for (let i = 3; i < d.length; i += 4) expect(d[i] === 0 || d[i] === 255).toBe(true);
    expect(new Set(on.map(([x, y]) => at(x, y))).size).toBeLessThanOrEqual(50);
    if (name === 'mahmut_hit_0') return; // vurulma parlaması: düz siluet
    const open = on.filter(
      ([x, y]) =>
        at(x, y) !== INK &&
        [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ].some(([u, v]) => u >= 0 && v >= 0 && u < f.w && v < f.h && !at(u, v)),
    );
    expect(open).toEqual([]);
  });
  it('büyük figür: 240×184, sol, sağ ve üst kenarda kesilmez; baş hep aynı yerde', () => {
    for (const [k, make] of Object.entries({ ...MAHMUT_INK_FIGURE, ...MAHMUT_INK_EXTRA })) {
      const r = see(make),
        { f } = r;
      expect([f.w, f.h], k).toEqual([240, 184]);
      const cut = r.on.filter(([x, y]) => (x === 0 || x === f.w - 1 || y === 0) && r.at(x, y) !== INK);
      expect(cut, k).toEqual([]);
    }
    for (const [x, y] of MAHMUT_INK_FACE) {
      expect(Math.abs(x - 104)).toBeLessThanOrEqual(3);
      expect(Math.abs(y - 78)).toBeLessThanOrEqual(3);
    }
  });
  it('oran: kilo yalnız gövde eninde; el, üst kol, ön kol ortak kuralda', () => {
    expect(B.shoulder / H).toBeGreaterThan(1.8);
    expect(B.belly).toBeLessThan(B.shoulder);
    expect([B.upper / H, B.fore / H, B.hand / H].map((q) => +q.toFixed(2))).toEqual([1.3, 1.05, 0.7]);
    expect(B.palm / H).toBeGreaterThanOrEqual(0.31);
    expect(B.palm / H).toBeLessThanOrEqual(0.35);
    // çizilen omuz, faksın kapatmadığı söz karesinde (sol yan) ölçüye uyar
    const left = 104 - see(MAHMUT_INK_FIGURE.mahmutf_5).x[0];
    expect(Math.abs(left - B.shoulder / 2)).toBeLessThan(12);
  });
  it('bıyık yok: ağzın üstünde sakal tonu ve nokta bulunmaz', () => {
    const face = see(MAHMUT_INK_FIGURE.mahmutf_0);
    for (let y = 94; y < 100; y++)
      for (let x = 92; x <= 116; x++) expect([P.stub, P.stubSh, P.dot]).not.toContain(face.at(x, y));
    const small = see(mahmutInkAvatar);
    for (let y = 35; y < 39; y++)
      for (let x = 27; x <= 37; x++) expect([P.stub, P.stubSh, P.dot]).not.toContain(small.at(x, y));
  });
  it('saha: 64×60 tuval, taban y = 46 (altında yalnız mürekkep gölge)', () => {
    for (const [k, make] of Object.entries(MAHMUT_INK_FIELD)) {
      const r = see(make),
        { f } = r;
      expect([f.w, f.h], k).toEqual([64, 60]);
      if (k === 'mahmut_death_3') continue; // düşerken havada
      expect(r.y[1], k).toBeGreaterThanOrEqual(46);
      expect(r.y[1], k).toBeLessThanOrEqual(47);
    }
    expect(see(MAHMUT_INK_FIELD.mahmut_idle_0).y).toEqual([9, 47]);
  });
  it('avatar: baş ve iki omuz telefonda görünen pencerede; yüz ortada', () => {
    const r = see(mahmutInkAvatar),
      { f } = r,
      { safe, chin, shoulder, mid, crown } = INK_AVATAR;
    expect([f.w, f.h]).toEqual([64, 72]);
    expect(r.y[0]).toBe(crown - 2);
    const seen = r.on.filter(([x, y]) => x >= safe.x && x < safe.x + safe.w && y < safe.bottom - 1),
      // iki gözün akı yüz ortasına eşit uzaklıkta
      eyes = seen.filter(([x, y]) => r.at(x, y) === '#fffaf0' && y > crown && y < chin).map((p) => p[0]);
    expect(Math.abs((Math.min(...eyes) + Math.max(...eyes)) / 2 - mid)).toBeLessThanOrEqual(1.5);
    for (const side of [-1, 1])
      expect(
        seen.some(([x, y]) => (x - mid) * side > 20 && y >= chin && y <= shoulder + 2 && r.at(x, y) !== INK),
      ).toBe(true);
  });
});
