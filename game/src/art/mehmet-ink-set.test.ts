import { describe, expect, it } from 'vitest';
import { INK, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';
import { MEHMET_ANIMS, MEHMET_FIGURE_FRAMES, MEHMET_FRAMES } from './mehmet-art';
import { MEHMET_INK_AVATAR, mehmetAvatar } from './mehmet-ink-avatar';
import { MEHMET_INK_FIELD } from './mehmet-ink-field';
import {
  MEHMET_INK_BONES as BONES,
  MEHMET_INK_FACE,
  MEHMET_INK_FIGURE,
  MEHMET_INK_PAL as P,
} from './mehmet-ink-figure';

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
  Object.entries(MEHMET_INK_FIGURE).map(([k, make]) => {
    let f: InkFrame | null = null;
    return [k, () => (f ??= make())];
  }),
);
const all = { ...FIG, ...MEHMET_INK_FIELD, ...MEHMET_INK_AVATAR };

describe('mürekkep Mehmet seti', () => {
  it('kare adları ve sırası bugünkü setle aynı', () => {
    expect(Object.keys(MEHMET_INK_FIELD)).toEqual(Object.keys(MEHMET_FRAMES));
    expect(Object.keys(MEHMET_INK_FIGURE)).toEqual(Object.keys(MEHMET_FIGURE_FRAMES));
    expect(Object.keys(MEHMET_INK_FIELD)).toHaveLength(
      Object.values(MEHMET_ANIMS).reduce((a, d) => a + d.n, 0),
    );
    expect(MEHMET_INK_FACE).toHaveLength(Object.keys(MEHMET_INK_FIGURE).length);
  });
  it.each(Object.entries(all))('%s: yarı saydam yok, renk sınırlı, dış kenar mürekkep', (name, make) => {
    const f = make(),
      { d, at, on } = read(f);
    for (let i = 3; i < d.length; i += 4) expect(d[i] === 0 || d[i] === 255).toBe(true);
    expect(new Set(on.map(([x, y]) => at(x, y))).size).toBeLessThanOrEqual(50);
    if (name === 'mehmet_hit_0') return; // vurulma parlaması: düz siluet
    // kopya nötr gridir (oyun boyar), konturu da
    const ink = name.startsWith('kopya') ? '#161616' : INK;
    const open = on.filter(
      ([x, y]) =>
        at(x, y) !== ink &&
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
  });
  it('yüzünde ifade yok: gözlük her karede yerinde, yakın camda tek soğuk yansıma', () => {
    for (const [i, [cx, cy]] of MEHMET_INK_FACE.entries()) {
      const r = read(FIG[`mehmetf_${i}`]()),
        near = (c: string) =>
          r.on.filter(([x, y]) => Math.abs(x - cx) < 28 && Math.abs(y - cy) < 12 && r.at(x, y) === c).length;
      expect(near(P.lens), `mehmetf_${i} cam`).toBeGreaterThan(120);
      expect(near(P.glint), `mehmetf_${i} yansıma`).toBeGreaterThan(20);
      expect(near('#23110d'), `mehmetf_${i} göz`).toBe(0);
    }
  });
  it('üç kişilik karelerde (2–5) iki yanda mavi kopya var, öbürlerinde yok', () => {
    for (let i = 0; i < 8; i++) {
      const r = read(FIG[`mehmetf_${i}`]()),
        blue = r.on.filter(([x, y]) => r.at(x, y) === '#96aaea').map((p) => p[0]),
        trio = i >= 2 && i <= 5;
      expect(blue.some((x) => x < 70) && blue.some((x) => x > 140), `mehmetf_${i}`).toBe(trio);
    }
  });
  it('siyah takım koyu zeminde kaybolmaz: açık kenar çizgisi ve beyaz gömlek', () => {
    for (const [k, make] of Object.entries(FIG)) {
      const r = read(make()),
        n = (c: string) => r.on.filter(([x, y]) => r.at(x, y) === c).length;
      expect(n(P.edge), k).toBeGreaterThan(300);
      expect(n(P.shirt), k).toBeGreaterThan(200);
    }
  });
  it('saha: 64×60 tuval, dikey karelerde ayak tabanda (y = 45)', () => {
    for (const [k, make] of Object.entries(MEHMET_INK_FIELD)) {
      const f = make(),
        r = read(f);
      expect([f.w, f.h], k).toEqual([64, 60]);
      expect(r.y[1], k).toBeLessThanOrEqual(48);
      if (k !== 'mehmet_death_3') expect(r.y[1], k).toBeGreaterThanOrEqual(45);
    }
    expect(read(MEHMET_INK_FIELD.mehmet_idle_0()).y).toEqual([9, 47]);
  });
  it('yürüyüşte baş hiç oynamaz, bacaklar oynar', () => {
    const walk = [0, 1, 2, 3, 4, 5].map((i) => read(MEHMET_INK_FIELD[`mehmet_walk_${i}`]())),
      rows = (r: (typeof walk)[0], a: number, b: number) =>
        r.on
          .filter(([, y]) => y >= a && y < b)
          .map(([x, y]) => `${x},${y},${r.at(x, y)}`)
          .join(' ');
    expect(new Set(walk.map((r) => rows(r, 0, 25))).size).toBe(1);
    expect(new Set(walk.map((r) => rows(r, 38, 48))).size).toBe(6);
  });
  it('kopya kareleri nötr gri: oyun soğuk maviye boyar', () => {
    for (const [k, make] of Object.entries(MEHMET_INK_FIELD)) {
      if (!k.startsWith('kopya')) continue;
      const { d } = read(make());
      for (let i = 0; i < d.length; i += 4) expect(d[i] === d[i + 1] && d[i] === d[i + 2], k).toBe(true);
    }
  });
  it('yumruğu kopyası atar: vuruş karesinde mavi piksel sağda, kendisi solda', () => {
    const r = read(MEHMET_INK_FIELD.mehmet_attack_3()),
      xs = (c: string) => r.on.filter(([x, y]) => r.at(x, y) === c).map((p) => p[0]),
      avg = (a: number[]) => a.reduce((p, q) => p + q, 0) / a.length;
    expect(avg(xs('#96aaea'))).toBeGreaterThan(avg(xs(P.skin)) + 10);
    expect(Math.max(...xs('#cbd8ff'))).toBeGreaterThan(55);
  });
  it('avatar: saç, yaka ve omuz başı telefonda görünen pencerede; yüz ortada', () => {
    const f = mehmetAvatar(),
      r = read(f),
      { safe, crown, chin, shoulder, mid } = INK_AVATAR;
    expect([f.w, f.h]).toEqual([64, 72]);
    expect(r.y[0]).toBeLessThanOrEqual(crown);
    const seen = r.on.filter(([x, y]) => x >= safe.x && x < safe.x + safe.w && y < safe.bottom - 1),
      has = (c: string) => seen.some(([x, y]) => r.at(x, y) === c);
    for (const c of [P.hairHi, P.suit, P.shirt, P.glint, P.edge, P.wire]) expect(has(c), c).toBe(true);
    // çene satırları (kulağın altı): sol ve sağ kenar ortaya eşit uzaklıkta
    const tones: string[] = [P.skin, P.skinSh],
      jaw = seen.filter(([x, y]) => y >= 38 && y < 42 && tones.includes(r.at(x, y)!)).map((p) => p[0]);
    expect(Math.abs((Math.min(...jaw) + Math.max(...jaw)) / 2 - mid)).toBeLessThanOrEqual(1.5);
    for (const side of [-1, 1])
      expect(
        seen.some(([x, y]) => (x - mid) * side > 16 && y >= chin && y <= shoulder + 2 && r.at(x, y) !== INK),
      ).toBe(true);
  });
  it('oran: omuz ~1,68 baş, el 0,7 × 0,31–0,35 baş, kol iki yanda aynı iskelet', () => {
    expect(BONES.shoulder / BONES.head).toBeGreaterThan(1.6);
    expect(BONES.shoulder / BONES.head).toBeLessThanOrEqual(1.7);
    expect(BONES.hand / BONES.head).toBeCloseTo(0.7);
    expect(BONES.palm / BONES.head).toBeGreaterThanOrEqual(0.31);
    expect(BONES.palm / BONES.head).toBeLessThanOrEqual(0.35);
  });
});
