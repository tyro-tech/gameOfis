import { describe, expect, it } from 'vitest';
import { HUSEYIN_ANIMS, HUSEYIN_FIGURE_FRAMES, HUSEYIN_FRAMES } from './huseyin-art';
import { HUSEYIN_INK_AVATAR, huseyinAvatar } from './huseyin-ink-avatar';
import { HUSEYIN_INK_FIELD } from './huseyin-ink-field';
import { HUSEYIN_INK_BONES, HUSEYIN_INK_FACE, HUSEYIN_INK_FIGURE, HUSEYIN_PAL } from './huseyin-ink-figure';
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
/** büyük figür bir kez çizilir (kare başına ~100 ms, yüklü makinede saniyeler) */
const FIG = Object.fromEntries(
  Object.entries(HUSEYIN_INK_FIGURE).map(([k, make]) => {
    let f: InkFrame | null = null;
    return [k, () => (f ??= make())];
  }),
);
const all = { ...FIG, ...HUSEYIN_INK_FIELD, ...HUSEYIN_INK_AVATAR };

describe('mürekkep Kurumsal Hüseyin seti', () => {
  it('kare adları ve sırası bugünkü setle aynı', () => {
    expect(Object.keys(HUSEYIN_INK_FIELD)).toEqual(Object.keys(HUSEYIN_FRAMES));
    expect(Object.keys(HUSEYIN_INK_FIGURE)).toEqual(Object.keys(HUSEYIN_FIGURE_FRAMES));
    expect(Object.keys(HUSEYIN_INK_FIELD)).toHaveLength(
      Object.values(HUSEYIN_ANIMS).reduce((a, d) => a + d.n, 0),
    );
    expect(HUSEYIN_INK_FACE).toHaveLength(Object.keys(HUSEYIN_INK_FIGURE).length);
  });
  it.each(Object.entries(all))('%s: yarı saydam yok, renk sınırlı, dış kenar mürekkep', (name, make) => {
    const f = make(),
      { d, at, on } = read(f);
    for (let i = 3; i < d.length; i += 4) expect(d[i] === 0 || d[i] === 255).toBe(true);
    expect(new Set(on.map(([x, y]) => at(x, y))).size).toBeLessThanOrEqual(50);
    if (name === 'huseyin_hit_0') return; // vurulma parlaması: düz siluet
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
  it('büyük figür: 240×184, tuvale sığar; hiçbir şey sağdan 34 px, imza karesi 47 px, onay yağmuru 42 px içeriden taşmaz', () => {
    for (const [k, make] of Object.entries(FIG)) {
      const f = make(),
        r = read(f);
      expect([f.w, f.h], k).toEqual([240, 184]);
      // VS'te (390) figür sol kenara oturur, vuruş anında sahne onu 14 px sağa iter: telefon, balon ve mühür ekranda kalır
      expect(r.x[0], k).toBeGreaterThanOrEqual(18);
      expect(r.x[1], k).toBeLessThan({ huseyinf_4: 193, huseyinf_5: 198 }[k] ?? 206);
      expect(r.y[0], k).toBeGreaterThan(0);
    }
  });
  it('saha: 64×60 tuval, taban y = 45 (altında yalnız kontur ve gölge), hiçbir kare taşmaz', () => {
    for (const [k, make] of Object.entries(HUSEYIN_INK_FIELD)) {
      const f = make(),
        r = read(f);
      expect([f.w, f.h], k).toEqual([64, 60]);
      expect(r.y[1], k).toBeGreaterThanOrEqual(45);
      expect(r.y[1], k).toBeLessThanOrEqual(48);
      expect(r.x[0], k).toBeGreaterThanOrEqual(0);
      expect(r.x[1], k).toBeLessThan(63);
    }
  });
  it('yürüyüşte hep bir ayak tabanda; gövde iner çıkar, telefon yere göre kıpırdamaz', () => {
    const walk = [0, 1, 2, 3, 4, 5].map((i) => read(HUSEYIN_INK_FIELD[`huseyin_walk_${i}`]())),
      screen = (r: ReturnType<typeof read>) =>
        Math.min(...r.on.filter(([x, y]) => x > 42 && r.at(x, y) === HUSEYIN_PAL.page).map((p) => p[1]));
    for (const r of walk) expect(r.on.some(([x, y]) => y === 44 && r.at(x, y) === '#454a5e')).toBe(true);
    const tie = walk.map((r) =>
      Math.min(...r.on.filter(([x, y]) => r.at(x, y) === HUSEYIN_PAL.wine && x > 28).map((p) => p[1])),
    );
    expect(Math.max(...tie) - Math.min(...tie)).toBe(1);
    expect(new Set(walk.map(screen)).size).toBe(1);
  });
  it('avatar: baş, kır şakak, kravat ve takım yakası telefonda görünen pencerede; yüz ortada', () => {
    const f = huseyinAvatar(),
      r = read(f),
      { safe, crown, chin, shoulder, mid } = INK_AVATAR;
    expect([f.w, f.h]).toEqual([64, 72]);
    expect(Math.abs(r.y[0] - crown + 2)).toBeLessThanOrEqual(1);
    const seen = r.on.filter(([x, y]) => x >= safe.x && x < safe.x + safe.w && y < safe.bottom - 1),
      has = (c: string) => seen.some(([x, y]) => r.at(x, y) === c);
    for (const c of [
      HUSEYIN_PAL.hairHi,
      HUSEYIN_PAL.gray,
      HUSEYIN_PAL.wine,
      HUSEYIN_PAL.suit,
      HUSEYIN_PAL.rim,
    ])
      expect(has(c), c).toBe(true);
    // kulakların altı: yanaktan yanağa ten
    const flesh: (string | null)[] = [HUSEYIN_PAL.skin, HUSEYIN_PAL.skinSh, HUSEYIN_PAL.skinHi],
      sx = seen.filter(([x, y]) => y > 37 && y < chin - 3 && flesh.includes(r.at(x, y))).map((p) => p[0]);
    expect(Math.abs((Math.min(...sx) + Math.max(...sx)) / 2 - mid)).toBeLessThanOrEqual(1.5);
    for (const side of [-1, 1])
      expect(
        seen.some(([x, y]) => (x - mid) * side > 16 && y >= chin && y <= shoulder + 2 && r.at(x, y) !== INK),
      ).toBe(true);
  });
  it('oran: omuz 1,6–1,7 baş, el 0,7 × 0,31–0,35 baş; omuzlar yüz ortasına eşit uzak', () => {
    const b = HUSEYIN_INK_BONES;
    expect(b.shoulder / INK_H).toBeGreaterThanOrEqual(1.6);
    expect(b.shoulder / INK_H).toBeLessThanOrEqual(1.7);
    expect(b.upper / INK_H).toBeCloseTo(1.3);
    expect(b.fore / INK_H).toBeCloseTo(1.05);
    expect(b.hand / INK_H).toBeCloseTo(0.7);
    expect(b.palm / INK_H).toBeGreaterThanOrEqual(0.31);
    expect(b.palm / INK_H).toBeLessThanOrEqual(0.35);
    // ellerde ajanda ve telefon: simetri kolları inik avatarda ölçülür
    const r = read(huseyinAvatar()),
      row = r.on.filter(([x, y]) => y === 62 && r.at(x, y) !== INK).map((p) => p[0]),
      cx = INK_AVATAR.mid;
    expect(Math.abs(cx - Math.min(...row) - (Math.max(...row) - cx))).toBeLessThanOrEqual(2);
  });
});
