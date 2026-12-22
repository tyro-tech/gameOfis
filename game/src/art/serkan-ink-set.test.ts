import { describe, expect, it } from 'vitest';
import { INK, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';
import { SERKAN_ANIMS, SERKAN_FIGURE_FRAMES, SERKAN_FRAMES } from './serkan-art';
import { SERKAN_INK_AVATAR, serkanAvatar } from './serkan-ink-avatar';
import { SERKAN_INK_FIELD } from './serkan-ink-field';
import {
  SERKAN_INK_BONES as BONES,
  SERKAN_INK_FACE,
  SERKAN_INK_FIGURE,
  SERKAN_INK_PAL as P,
} from './serkan-ink-figure';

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
/** büyük figür bir kez çizilir */
const FIG = Object.fromEntries(
  Object.entries(SERKAN_INK_FIGURE).map(([k, make]) => {
    let f: InkFrame | null = null;
    return [k, () => (f ??= make())];
  }),
);
const all = { ...FIG, ...SERKAN_INK_FIELD, ...SERKAN_INK_AVATAR };

describe('mürekkep Serkan seti', () => {
  it('kare adları ve sırası bugünkü setle aynı', () => {
    expect(Object.keys(SERKAN_INK_FIELD)).toEqual(Object.keys(SERKAN_FRAMES));
    expect(Object.keys(SERKAN_INK_FIGURE)).toEqual(Object.keys(SERKAN_FIGURE_FRAMES));
    expect(Object.keys(SERKAN_INK_FIELD)).toHaveLength(
      Object.values(SERKAN_ANIMS).reduce((a, d) => a + d.n, 0),
    );
    expect(SERKAN_INK_FACE).toHaveLength(Object.keys(SERKAN_INK_FIGURE).length);
  });
  it.each(Object.entries(all))('%s: yarı saydam yok, renk sınırlı, dış kenar mürekkep', (name, make) => {
    const f = make(),
      { d, at, on } = read(f);
    for (let i = 3; i < d.length; i += 4) expect(d[i] === 0 || d[i] === 255).toBe(true);
    expect(new Set(on.map(([x, y]) => at(x, y))).size).toBeLessThanOrEqual(50);
    if (name === 'serkan_hit_0') return; // vurulma parlaması: düz siluet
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
  it('büyük figür: 240×184, kenara değmez, sağdan en az 12 px içeride', () => {
    for (const [k, make] of Object.entries(FIG)) {
      const f = make(),
        r = read(f);
      expect([f.w, f.h], k).toEqual([240, 184]);
      expect(r.x[0], k).toBeGreaterThan(0);
      expect(r.x[1], k).toBeLessThanOrEqual(227);
      expect(r.y[0], k).toBeGreaterThan(0);
    }
    // vuruş anında sahne figürü ~14 px sağa iter: atılan kart ekrandan taşmasın diye daha içeride
    expect(read(FIG.serkanf_4()).x[1]).toBeLessThanOrEqual(210);
  });
  it('gözlük camı gözü kapatmaz: iris her açık gözde görünür', () => {
    for (const [i, [cx, cy]] of SERKAN_INK_FACE.entries()) {
      const r = read(FIG[`serkanf_${i}`]()),
        iris = r.on.filter(
          ([x, y]) => Math.abs(x - cx) < 24 && Math.abs(y - cy) < 12 && r.at(x, y) === '#23110d',
        );
      expect(iris.length, `serkanf_${i}`).toBeGreaterThan(8);
    }
  });
  it('saha: 64×60 tuval, dikey karelerde ayak tabanda (y = 45)', () => {
    for (const [k, make] of Object.entries(SERKAN_INK_FIELD)) {
      const f = make(),
        r = read(f);
      expect([f.w, f.h], k).toEqual([64, 60]);
      expect(r.y[1], k).toBeLessThanOrEqual(48);
      if (k !== 'serkan_death_3') expect(r.y[1], k).toBeGreaterThanOrEqual(45);
    }
    expect(read(SERKAN_INK_FIELD.serkan_idle_0()).y).toEqual([9, 47]);
  });
  it('yürüyüşte hep bir ayak tabanda, adım zıplar', () => {
    const walk = [0, 1, 2, 3, 4, 5].map((i) => read(SERKAN_INK_FIELD[`serkan_walk_${i}`]()));
    for (const r of walk) expect(r.on.some(([x, y]) => y === 45 && r.at(x, y) === '#8e97ad')).toBe(true);
    expect(new Set(walk.map((r) => r.y[0])).size).toBeGreaterThan(1);
  });
  it('avatar: saç, yaka ve omuz başı telefonda görünen pencerede; yüz ortada', () => {
    const f = serkanAvatar(),
      r = read(f),
      { safe, crown, chin, shoulder, mid } = INK_AVATAR;
    expect([f.w, f.h]).toEqual([64, 72]);
    expect(r.y[0]).toBeLessThanOrEqual(crown);
    const seen = r.on.filter(([x, y]) => x >= safe.x && x < safe.x + safe.w && y < safe.bottom - 1),
      has = (c: string) => seen.some(([x, y]) => r.at(x, y) === c);
    for (const c of [P.hairHi, P.navy, P.tee, P.glint, P.rim]) expect(has(c), c).toBe(true);
    // çene satırları (kulağın altı): sol ve sağ kenar ortaya eşit uzaklıkta
    const tones: string[] = [P.skin, P.skinSh, P.stub, P.stubSh],
      jaw = seen.filter(([x, y]) => y >= 38 && y < 42 && tones.includes(r.at(x, y)!)).map((p) => p[0]);
    expect(Math.abs((Math.min(...jaw) + Math.max(...jaw)) / 2 - mid)).toBeLessThanOrEqual(1.5);
    for (const side of [-1, 1])
      expect(
        seen.some(([x, y]) => (x - mid) * side > 16 && y >= chin && y <= shoulder + 2 && r.at(x, y) !== INK),
      ).toBe(true);
  });
  it('oran: omuz ~1,64 baş, el 0,7 × 0,31–0,35 baş, kol iki yanda aynı iskelet', () => {
    expect(BONES.shoulder / BONES.head).toBeGreaterThan(1.6);
    expect(BONES.shoulder / BONES.head).toBeLessThanOrEqual(1.7);
    expect(BONES.hand / BONES.head).toBeCloseTo(0.7);
    expect(BONES.palm / BONES.head).toBeGreaterThanOrEqual(0.31);
    expect(BONES.palm / BONES.head).toBeLessThanOrEqual(0.35);
  });
});
