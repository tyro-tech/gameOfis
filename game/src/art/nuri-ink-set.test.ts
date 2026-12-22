import { describe, expect, it } from 'vitest';
import { INK, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';
import { NURI_ANIMS, NURI_FIGURE_FRAMES, NURI_FIGURE_USE, NURI_FRAMES } from './nuri-art';
import { NURI_INK_AVATAR, nuriAvatar } from './nuri-ink-avatar';
import { NURI_INK_FIELD } from './nuri-ink-field';
import {
  NURI_INK_BONES as BONES,
  NURI_INK_FACE,
  NURI_INK_FIGURE,
  NURI_INK_PAL as P,
} from './nuri-ink-figure';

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
    ys = on.map((p) => p[1]),
    of = (...c: string[]) => on.filter(([x, y]) => c.includes(at(x, y)!));
  return { d, at, on, of, x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)] };
};
/** büyük figür bir kez çizilir */
const FIG = Object.fromEntries(
  Object.entries(NURI_INK_FIGURE).map(([k, make]) => {
    let f: InkFrame | null = null;
    return [k, () => (f ??= make())];
  }),
);
const all = { ...FIG, ...NURI_INK_FIELD, ...NURI_INK_AVATAR };
const ROSE = [P.rose, P.roseSh, P.roseHi];

describe('mürekkep Nuri seti', () => {
  it('kare adları ve sırası bugünkü setle aynı', () => {
    expect(Object.keys(NURI_INK_FIELD)).toEqual(Object.keys(NURI_FRAMES));
    expect(Object.keys(NURI_INK_FIGURE)).toEqual(Object.keys(NURI_FIGURE_FRAMES));
    expect(Object.keys(NURI_INK_FIELD)).toHaveLength(Object.values(NURI_ANIMS).reduce((a, d) => a + d.n, 0));
    expect(NURI_INK_FACE).toHaveLength(Object.keys(NURI_INK_FIGURE).length);
  });
  it.each(Object.entries(all))('%s: yarı saydam yok, renk sınırlı, dış kenar mürekkep', (name, make) => {
    const f = make(),
      { d, at, on } = read(f);
    for (let i = 3; i < d.length; i += 4) expect(d[i] === 0 || d[i] === 255).toBe(true);
    expect(new Set(on.map(([x, y]) => at(x, y))).size).toBeLessThanOrEqual(50);
    if (name === 'nuri_hit_0') return; // vurulma parlaması: düz siluet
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
  it('büyük figür: 240×184, kenara değmez, sağdan en az 12 px içeride; imza kareleri daha da içeride', () => {
    for (const [k, make] of Object.entries(FIG)) {
      const f = make(),
        r = read(f);
      expect([f.w, f.h], k).toEqual([240, 184]);
      expect(r.x[0], k).toBeGreaterThan(0);
      expect(r.x[1], k).toBeLessThanOrEqual(227);
      expect(r.y[0], k).toBeGreaterThan(0);
    }
    // vuruş anında sahne figürü sağa iter: gül, eller ve yapraklar kadrajda kalır
    for (const i of NURI_FIGURE_USE.move)
      expect(read(FIG[`nurif_${i}`]()).x[1], `nurif_${i}`).toBeLessThanOrEqual(210);
  });
  it('gül: bekleyiş, koklama, uzatma ve sözde elinde; uzatırken en büyük', () => {
    const n = (i: number) => read(FIG[`nurif_${i}`]()).of(...ROSE).length;
    for (const i of [0, 3, 4, ...NURI_FIGURE_USE.talk]) expect(n(i), `nurif_${i}`).toBeGreaterThan(350);
    for (const i of NURI_FIGURE_USE.listen) expect(n(i), `nurif_${i}`).toBe(0);
    expect(n(4)).toBeGreaterThan(n(3) * 1.4);
    // taç yaprağı iki ton + sert gölge
    for (const c of ROSE) expect(read(FIG.nurif_4()).of(c).length, c).toBeGreaterThan(40);
  });
  it('yüz okunur: gül, el ve telefon gözleri ve bıyığın yakın ucunu örtmez', () => {
    for (const [i, [cx, cy]] of NURI_INK_FACE.entries()) {
      const r = read(FIG[`nurif_${i}`]()),
        near = r
          .of(P.stache, P.stacheHi)
          .filter(([x, y]) => Math.abs(x - cx) < 26 && Math.abs(y - cy - 18) < 14);
      expect(near.length, `nurif_${i} bıyık`).toBeGreaterThan(110);
      expect(
        r.of(...ROSE, P.phone).filter(([x, y]) => Math.abs(x - cx) < 26 && y > cy - 30 && y < cy + 10),
        `nurif_${i} gözün önü`,
      ).toEqual([]);
    }
  });
  it('bıyık ince ve ortadan ayrık, uçları ortasından yukarıda (Murat Bey’in dolgun bıyığından ayrılır)', () => {
    const r = read(FIG.nurif_0()),
      [cx, cy] = NURI_INK_FACE[0],
      s = r.of(P.stache, P.stacheHi).filter(([, y]) => y > cy + 8 && y < cy + 26),
      top = (a: number, b: number) =>
        Math.min(...s.filter(([x]) => x - cx - 1 >= a && x - cx - 1 <= b).map((p) => p[1]));
    expect(top(-21, -17)).toBeLessThan(top(-9, -5) - 5);
    expect(top(17, 21)).toBeLessThan(top(5, 9) - 5);
    // ağız kenarına kadar iner ama kalınlaşmaz: sütun başına en çok 7 px
    for (let u = -12; u <= 12; u++) expect(s.filter(([x]) => x === cx + 1 + u).length).toBeLessThanOrEqual(7);
  });
  it('pembe gömlek koyu zeminde güçlü: her karede geniş, açık yüzey', () => {
    for (const [k, make] of Object.entries(FIG))
      expect(read(make()).of(P.pink, P.pinkHi, P.collar).length, k).toBeGreaterThan(2200);
  });
  it('saha: 64×60 tuval, dikey karelerde ayak tabanda (y = 45)', () => {
    for (const [k, make] of Object.entries(NURI_INK_FIELD)) {
      const f = make(),
        r = read(f);
      expect([f.w, f.h], k).toEqual([64, 60]);
      expect(r.y[1], k).toBeLessThanOrEqual(48);
      if (k !== 'nuri_death_3') expect(r.y[1], k).toBeGreaterThanOrEqual(45);
      expect(r.x[1], k).toBeLessThan(63);
      expect(r.x[0], k).toBeGreaterThan(0);
    }
    expect(read(NURI_INK_FIELD.nuri_idle_0()).y).toEqual([9, 47]);
  });
  it('yürüyüşte bacaklar altı ayrı karede oynar', () => {
    const legs = [0, 1, 2, 3, 4, 5].map((i) => {
      const r = read(NURI_INK_FIELD[`nuri_walk_${i}`]());
      return r.on
        .filter(([, y]) => y >= 38)
        .map(([x, y]) => `${x},${y},${r.at(x, y)}`)
        .join(' ');
    });
    expect(new Set(legs).size).toBe(6);
  });
  it('saldırı: gül 2. karede sağda uçar, vuruş karesinde (3) elinde yok', () => {
    const rose = (i: number) => read(NURI_INK_FIELD[`nuri_attack_${i}`]()).of(...ROSE);
    expect(Math.max(...rose(2).map((p) => p[0]))).toBeGreaterThan(55);
    expect(rose(3).length).toBeLessThan(rose(2).length);
    expect(Math.min(...rose(1).map((p) => p[0]))).toBeLessThan(20);
  });
  it('avatar: kel baş, bıyık, yaka ve omuz başı telefonda görünen pencerede; yüz ortada, eşya yok', () => {
    const f = nuriAvatar(),
      r = read(f),
      { safe, crown, chin, shoulder, mid } = INK_AVATAR;
    expect([f.w, f.h]).toEqual([64, 72]);
    expect(r.y[0]).toBeLessThanOrEqual(crown);
    const seen = r.on.filter(([x, y]) => x >= safe.x && x < safe.x + safe.w && y < safe.bottom - 1),
      has = (c: string) => seen.some(([x, y]) => r.at(x, y) === c);
    for (const c of [P.shine, P.stache, P.pink, P.collar, P.gold, P.rimSkin]) expect(has(c), c).toBe(true);
    expect(r.of(...ROSE)).toEqual([]);
    // çene satırları (kulağın altı): sol ve sağ kenar ortaya eşit uzaklıkta
    const tones: string[] = [P.skin, P.skinSh],
      jaw = seen.filter(([x, y]) => y >= 38 && y < 42 && tones.includes(r.at(x, y)!)).map((p) => p[0]);
    expect(Math.abs((Math.min(...jaw) + Math.max(...jaw)) / 2 - mid)).toBeLessThanOrEqual(1.5);
    for (const side of [-1, 1])
      expect(
        seen.some(([x, y]) => (x - mid) * side > 16 && y >= chin && y <= shoulder + 2 && r.at(x, y) !== INK),
      ).toBe(true);
  });
  it('oran: omuz ~1,62 baş, el 0,7 × 0,31–0,35 baş, kol iki yanda aynı iskelet', () => {
    expect(BONES.shoulder / BONES.head).toBeGreaterThan(1.6);
    expect(BONES.shoulder / BONES.head).toBeLessThanOrEqual(1.7);
    expect(BONES.hand / BONES.head).toBeCloseTo(0.7);
    expect(BONES.palm / BONES.head).toBeGreaterThanOrEqual(0.31);
    expect(BONES.palm / BONES.head).toBeLessThanOrEqual(0.35);
  });
});
