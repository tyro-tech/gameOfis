import { describe, expect, it } from 'vitest';
import { HALE_ANIMS, HALE_FIGURE_FRAMES, HALE_FRAMES } from './hale-art';
import { HALE_INK_AVATAR, haleInkAvatar } from './hale-ink-avatar';
import { HALE_INK_FIELD } from './hale-ink-field';
import {
  HALE_INK_BONES as B,
  HALE_INK_EXTRA,
  HALE_INK_FACE,
  HALE_INK_FIGURE,
  HALE_INK_H as H,
} from './hale-ink-figure';
import { HERO_LOOKS } from './hero-looks';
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
const all = { ...HALE_INK_FIGURE, ...HALE_INK_EXTRA, ...HALE_INK_FIELD, ...HALE_INK_AVATAR };

describe('mürekkep Hale seti', () => {
  it('kare adları ve sırası bugünkü setle aynı', () => {
    expect(Object.keys(HALE_INK_FIELD)).toEqual(Object.keys(HALE_FRAMES));
    expect(Object.keys(HALE_INK_FIGURE)).toEqual(Object.keys(HALE_FIGURE_FRAMES));
    expect(Object.keys(HALE_INK_FIELD)).toHaveLength(Object.values(HALE_ANIMS).reduce((a, d) => a + d.n, 0));
    expect(HALE_INK_FACE).toHaveLength(HERO_LOOKS.hale!.figure.frames.length - 1); // `said` sıra dışı;
  });
  it.each(Object.entries(all))('%s: yarı saydam yok, en çok 50 renk, dış kenar mürekkep', (name, make) => {
    const { f, d, at, on } = see(make);
    for (let i = 3; i < d.length; i += 4) expect(d[i] === 0 || d[i] === 255).toBe(true);
    expect(new Set(on.map(([x, y]) => at(x, y))).size).toBeLessThanOrEqual(50);
    if (name === 'hale_hit_0') return; // vurulma parlaması: düz siluet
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
    for (const [k, make] of Object.entries({ ...HALE_INK_FIGURE, ...HALE_INK_EXTRA })) {
      const r = see(make),
        { f } = r;
      expect([f.w, f.h], k).toEqual([240, 184]);
      const cut = r.on.filter(([x, y]) => (x === 0 || x === f.w - 1 || y === 0) && r.at(x, y) !== INK);
      expect(cut, k).toEqual([]);
    }
    for (const [x, y] of HALE_INK_FACE) {
      expect(Math.abs(x - 104)).toBeLessThanOrEqual(3);
      expect(Math.abs(y - 78)).toBeLessThanOrEqual(3);
    }
  });
  it('imza kareleri sağ kenardan en az 12 px içeride (VS vuruşta figürü sağa iter)', () => {
    for (const i of [2, 3, 4, 5])
      expect(see(HALE_INK_FIGURE[`halef_${i}`]).x[1], `${i}`).toBeLessThanOrEqual(227);
    // vuruş karesi: figür o anda ~14 px sağa kayar, rozet yine tam görünür
    expect(see(HALE_INK_FIGURE.halef_4).x[1]).toBeLessThanOrEqual(216);
  });
  it('oran: omuz dar, bel belli, kadın eli narin; kol boyu ortak kuralda', () => {
    expect(+(B.shoulder / H).toFixed(2)).toBe(1.5);
    expect(B.waist).toBeLessThan(B.shoulder * 0.62);
    expect([B.upper / H, B.fore / H, B.hand / H].map((q) => +q.toFixed(2))).toEqual([1.3, 1.05, 0.7]);
    expect(B.palm / H).toBeLessThanOrEqual(0.22 + 1e-9);
  });
  it('bakış yarı kapalı: göz akı en çok altı satır', () => {
    const r = see(HALE_INK_FIGURE.halef_0),
      rows = new Set(
        r.on
          .filter(([x, y]) => x > 72 && x < 136 && y > 66 && y < 92 && r.at(x, y) === '#fffaf0')
          .map((p) => p[1]),
      );
    expect(rows.size).toBeGreaterThan(1);
    expect(rows.size).toBeLessThanOrEqual(6);
  });
  it('saha: 64×60 tuval, taban y = 46 (altında yalnız mürekkep gölge)', () => {
    for (const [k, make] of Object.entries(HALE_INK_FIELD)) {
      const r = see(make),
        { f } = r;
      expect([f.w, f.h], k).toEqual([64, 60]);
      if (k === 'hale_death_3') continue; // düşerken havada
      expect(r.y[1], k).toBeGreaterThanOrEqual(46);
      expect(r.y[1], k).toBeLessThanOrEqual(47);
    }
    expect(see(HALE_INK_FIELD.hale_idle_0).y).toEqual([9, 47]);
  });
  it('avatar: baş ve iki omuz telefonda görünen pencerede; yüz ortada', () => {
    const r = see(haleInkAvatar),
      { f } = r,
      { safe, chin, shoulder, mid, crown } = INK_AVATAR;
    expect([f.w, f.h]).toEqual([64, 72]);
    // kulaklık bandı saç tepesinin üstünde
    expect(r.y[0]).toBeGreaterThanOrEqual(0);
    expect(r.y[0]).toBeLessThan(crown);
    const seen = r.on.filter(([x, y]) => x >= safe.x && x < safe.x + safe.w && y < safe.bottom - 1),
      // iki göz kapağı yüz ortasına eşit uzaklıkta
      lids = seen.filter(([x, y]) => r.at(x, y) === '#c993a4').map((p) => p[0]);
    expect(Math.abs((Math.min(...lids) + Math.max(...lids)) / 2 - mid)).toBeLessThanOrEqual(1.5);
    for (const side of [-1, 1])
      expect(
        seen.some(([x, y]) => (x - mid) * side > 20 && y >= chin && y <= shoulder + 2 && r.at(x, y) !== INK),
      ).toBe(true);
  });
});
