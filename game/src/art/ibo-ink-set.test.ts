import { describe, expect, it } from 'vitest';
import { IBO_ANIMS, IBO_FIGURE_FRAMES, IBO_FRAMES } from './ibo-art';
import { IBO_INK_AVATAR, iboAvatar } from './ibo-ink-avatar';
import { IBO_INK_FIELD } from './ibo-ink-field';
import { IBO_INK_BONES, IBO_INK_FACE, IBO_INK_FIGURE, IBO_PAL } from './ibo-ink-figure';
import { INK, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';
import { INK_H } from './pinar-ink-figure';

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
/** kareden bir pencere (yüz karşılaştırması) */
const cut = (f: InkFrame, x: number, y: number, w: number, h: number) => {
  const r = read(f);
  return Array.from({ length: h }, (_, v) => Array.from({ length: w }, (_, u) => r.at(x + u, y + v)));
};
/** büyük figür bir kez çizilir (kare başına ~100 ms, yüklü makinede saniyeler) */
const FIG = Object.fromEntries(
  Object.entries(IBO_INK_FIGURE).map(([k, make]) => {
    let f: InkFrame | null = null;
    return [k, () => (f ??= make())];
  }),
);
const all = { ...FIG, ...IBO_INK_FIELD, ...IBO_INK_AVATAR };

describe('mürekkep İbrahim seti', () => {
  it('kare adları ve sırası bugünkü setle aynı', () => {
    expect(Object.keys(IBO_INK_FIELD)).toEqual(Object.keys(IBO_FRAMES));
    expect(Object.keys(IBO_INK_FIGURE)).toEqual(Object.keys(IBO_FIGURE_FRAMES));
    expect(Object.keys(IBO_INK_FIELD)).toHaveLength(Object.values(IBO_ANIMS).reduce((a, d) => a + d.n, 0));
    expect(IBO_INK_FACE).toHaveLength(Object.keys(IBO_INK_FIGURE).length);
  });
  it.each(Object.entries(all))('%s: yarı saydam yok, renk sınırlı, dış kenar mürekkep', (name, make) => {
    const f = make(),
      { d, at, on } = read(f);
    for (let i = 3; i < d.length; i += 4) expect(d[i] === 0 || d[i] === 255).toBe(true);
    expect(new Set(on.map(([x, y]) => at(x, y))).size).toBeLessThanOrEqual(50);
    if (name === 'ibo_hit_0') return; // vurulma parlaması: düz siluet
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
  it('büyük figür: 240×184, tuvalin yanına ve üstüne değmez (kod şeridi dahil)', () => {
    for (const [k, make] of Object.entries(FIG)) {
      const f = make(),
        r = read(f);
      expect([f.w, f.h], k).toEqual([240, 184]);
      expect(r.x[0], k).toBeGreaterThan(0);
      expect(r.x[1], k).toBeLessThan(239);
      expect(r.y[0], k).toBeGreaterThan(0);
    }
  });
  it('imza anında (figür 3–4, saha 3–4) yüz kıpırdamaz', () => {
    const [cx, cy] = IBO_INK_FACE[3],
      face = (i: number) => cut(FIG[`ibof_${i}`](), cx - 24, cy - 14, 38, 46);
    expect(face(4)).toEqual(face(3));
    const small = (k: string) => cut(IBO_INK_FIELD[k](), 27, 14, 9, 11);
    for (const i of [1, 2, 3, 4])
      expect(small(`ibo_attack_${i}`), `attack ${i}`).toEqual(small('ibo_idle_0'));
  });
  it('saha: 64×60 tuval, taban y = 45 (altında yalnız kontur, gölge ya da dökülen kod)', () => {
    const code = ['ibo_attack_3', 'ibo_attack_4', 'ibo_attack_5', 'ibo_death_6'];
    for (const [k, make] of Object.entries(IBO_INK_FIELD)) {
      const f = make(),
        r = read(f);
      expect([f.w, f.h], k).toEqual([64, 60]);
      expect(r.y[1], k).toBeGreaterThanOrEqual(45);
      expect(r.y[1], k).toBeLessThanOrEqual(code.includes(k) ? 54 : 48);
      expect(r.x[0], k).toBeGreaterThanOrEqual(0);
      expect(r.x[1], k).toBeLessThan(63);
    }
  });
  it('yürüyüşte hep bir ayak tabanda; üst beden en çok 1 px iner', () => {
    const walk = [0, 1, 2, 3, 4, 5].map((i) => read(IBO_INK_FIELD[`ibo_walk_${i}`]()));
    for (const r of walk) expect(r.on.some(([x, y]) => y === 44 && r.at(x, y) === '#f2f0ea')).toBe(true);
    const top = walk.map((r) => r.y[0]);
    expect(Math.max(...top) - Math.min(...top)).toBe(1);
  });
  it('avatar: baş, kır şakak, yaka ve barkod telefonda görünen pencerede; yüz ortada', () => {
    const f = iboAvatar(),
      r = read(f),
      { safe, crown, chin, shoulder, mid } = INK_AVATAR;
    expect([f.w, f.h]).toEqual([64, 72]);
    expect(Math.abs(r.y[0] - crown + 2)).toBeLessThanOrEqual(1);
    const seen = r.on.filter(([x, y]) => x >= safe.x && x < safe.x + safe.w && y < safe.bottom - 1),
      has = (c: string) => seen.some(([x, y]) => r.at(x, y) === c);
    for (const c of [IBO_PAL.hairHi, IBO_PAL.gray, IBO_PAL.coat, IBO_PAL.shirt, IBO_PAL.paper])
      expect(has(c), c).toBe(true);
    const sx = seen.filter(([x, y]) => r.at(x, y) === IBO_PAL.skin && y < chin).map((p) => p[0]);
    expect(Math.abs((Math.min(...sx) + Math.max(...sx)) / 2 - mid)).toBeLessThanOrEqual(2);
    for (const side of [-1, 1])
      expect(
        seen.some(([x, y]) => (x - mid) * side > 16 && y >= chin && y <= shoulder + 2 && r.at(x, y) !== INK),
      ).toBe(true);
  });
  it('oran: omuz 1,6–1,7 baş, el 0,7 × 0,31–0,35 baş; bekleyişte omuzlar yüz ortasına eşit uzak', () => {
    const b = IBO_INK_BONES;
    expect(b.shoulder / INK_H).toBeGreaterThanOrEqual(1.6);
    expect(b.shoulder / INK_H).toBeLessThanOrEqual(1.7);
    expect(b.upper / INK_H).toBeCloseTo(1.3);
    expect(b.fore / INK_H).toBeCloseTo(1.05);
    expect(b.hand / INK_H).toBeCloseTo(0.7);
    expect(b.palm / INK_H).toBeGreaterThanOrEqual(0.31);
    expect(b.palm / INK_H).toBeLessThanOrEqual(0.35);
    const r = read(FIG.ibof_0()),
      // mürekkep gölge (2 px) yalnız sağda: kontur içi doku ölçülür
      row = r.on.filter(([x, y]) => y === 150 && r.at(x, y) !== INK).map((p) => p[0]),
      [cx] = IBO_INK_FACE[0];
    expect(Math.abs(cx - Math.min(...row) - (Math.max(...row) - cx))).toBeLessThanOrEqual(3);
  });
});
