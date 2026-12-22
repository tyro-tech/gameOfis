import { describe, expect, it } from 'vitest';
import { TIMUR_ANIMS, TIMUR_FIGURE_FRAMES, TIMUR_FRAMES } from './timur-art';
import { TIMUR_INK_AVATAR, timurAvatar } from './timur-ink-avatar';
import { TIMUR_INK_FIELD } from './timur-ink-field';
import { TIMUR_INK_BONES, TIMUR_INK_FACE, TIMUR_INK_FIGURE, TIMUR_PAL } from './timur-ink-figure';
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
  Object.entries(TIMUR_INK_FIGURE).map(([k, make]) => {
    let f: InkFrame | null = null;
    return [k, () => (f ??= make())];
  }),
);
const all = { ...FIG, ...TIMUR_INK_FIELD, ...TIMUR_INK_AVATAR };

describe('mürekkep Sensei Timur seti', () => {
  it('kare adları ve sırası bugünkü setle aynı', () => {
    expect(Object.keys(TIMUR_INK_FIELD)).toEqual(Object.keys(TIMUR_FRAMES));
    expect(Object.keys(TIMUR_INK_FIGURE)).toEqual(Object.keys(TIMUR_FIGURE_FRAMES));
    expect(Object.keys(TIMUR_INK_FIELD)).toHaveLength(
      Object.values(TIMUR_ANIMS).reduce((a, d) => a + d.n, 0),
    );
    expect(TIMUR_INK_FACE).toHaveLength(Object.keys(TIMUR_INK_FIGURE).length);
  });
  it.each(Object.entries(all))('%s: yarı saydam yok, renk sınırlı, dış kenar mürekkep', (name, make) => {
    const f = make(),
      { d, at, on } = read(f);
    for (let i = 3; i < d.length; i += 4) expect(d[i] === 0 || d[i] === 255).toBe(true);
    expect(new Set(on.map(([x, y]) => at(x, y))).size).toBeLessThanOrEqual(50);
    if (name === 'timur_hit_0') return; // vurulma parlaması: düz siluet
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
  it('büyük figür: 240×184, tuvale sığar; imza karesi sağdan 45 px, öbürleri 34 px içeride', () => {
    for (const [k, make] of Object.entries(FIG)) {
      const f = make(),
        r = read(f);
      expect([f.w, f.h], k).toEqual([240, 184]);
      // VS'te (390) figür sol kenara oturur, vuruş anında sahne onu 14 px sağa iter: avuç ve ezilen söz ekranda kalır
      expect(r.x[0], k).toBeGreaterThanOrEqual(28);
      expect(r.x[1], k).toBeLessThan(k === 'timurf_5' ? 196 : 207);
      expect(r.y[0], k).toBeGreaterThan(0);
    }
  });
  it('imza: avuç çıkar, beden ve fincan yerinden oynamaz', () => {
    const [a, b] = [4, 5].map((i) => read(FIG[`timurf_${i}`]()));
    // sol omuz, fincan ve altlık (x < 90, y > 150) iki karede aynı piksel
    for (let y = 150; y < 184; y++)
      for (let x = 0; x < 88; x++) expect(b.at(x, y), `${x},${y}`).toBe(a.at(x, y));
  });
  it('saha: 64×60 tuval, taban y = 45 (altında yalnız kontur ve gölge), hiçbir kare taşmaz', () => {
    for (const [k, make] of Object.entries(TIMUR_INK_FIELD)) {
      const f = make(),
        r = read(f);
      expect([f.w, f.h], k).toEqual([64, 60]);
      expect(r.y[1], k).toBeGreaterThanOrEqual(45);
      expect(r.y[1], k).toBeLessThanOrEqual(48);
      expect(r.x[0], k).toBeGreaterThanOrEqual(0);
      expect(r.x[1], k).toBeLessThan(63);
    }
  });
  it('saha oranı: ceket 34. satırdan önce biter, bacak (12) gövdeden (8) uzun; sakal göğüs ortasını geçmez', () => {
    for (const k of ['timur_idle_0', 'timur_walk_0', 'timur_walk_3', 'timur_attack_0']) {
      const r = read(TIMUR_INK_FIELD[k]()),
        // gövde sütunları: kollar ve çıkan el dışarıda
        rows = (...c: string[]) =>
          r.on.filter(([x, y]) => x > 26 && x < 36 && c.includes(r.at(x, y)!)).map((p) => p[1]);
      expect(Math.max(...rows(TIMUR_PAL.coat, TIMUR_PAL.coatSh)), k).toBe(33);
      expect(Math.max(...rows(TIMUR_PAL.white, TIMUR_PAL.whiteHi, TIMUR_PAL.whiteSh)), k).toBeLessThanOrEqual(
        29,
      );
      expect(r.y, k).toEqual([5, 46]);
    }
  });
  it('yürüyüşte hep bir ayak tabanda; saldırıda ayaklar hiç kıpırdamaz', () => {
    const sole = (k: string) => {
      const r = read(TIMUR_INK_FIELD[k]());
      return r.on.filter(([x, y]) => y === 44 && r.at(x, y) === '#6b5048').map((p) => p[0]);
    };
    for (let i = 0; i < 6; i++) expect(sole(`timur_walk_${i}`).length).toBeGreaterThan(0);
    for (let i = 0; i < 6; i++) expect(sole(`timur_attack_${i}`)).toEqual(sole('timur_idle_0'));
  });
  it('avatar: baş, topuz bağı, ak sakal ve keten yaka telefonda görünen pencerede; yüz ortada', () => {
    const f = timurAvatar(),
      r = read(f),
      { safe, crown, chin, shoulder, mid } = INK_AVATAR;
    expect([f.w, f.h]).toEqual([64, 72]);
    // tepe, topuzun altındaki baştır: boyalı eni 16 px'i geçen ilk satır; topuz tuvalden taşmaz
    const wide = (y: number) => r.on.filter((p) => p[1] === y).length >= 16;
    expect(Math.abs([...Array(72).keys()].findIndex(wide) - crown)).toBeLessThanOrEqual(2);
    expect(r.y[0]).toBeGreaterThan(0);
    const seen = r.on.filter(([x, y]) => x >= safe.x && x < safe.x + safe.w && y < safe.bottom - 1),
      has = (c: string) => seen.some(([x, y]) => r.at(x, y) === c);
    for (const c of [TIMUR_PAL.white, TIMUR_PAL.whiteSh, TIMUR_PAL.tie, TIMUR_PAL.coat, TIMUR_PAL.rim])
      expect(has(c), c).toBe(true);
    // alın: saçtan saça ten (yanaklar sakalın altında, sağ kulak bütünüyle ışıkta)
    const flesh: (string | null)[] = [TIMUR_PAL.skin, TIMUR_PAL.skinSh, TIMUR_PAL.skinHi],
      sx = seen.filter(([x, y]) => y > 18 && y < 25 && flesh.includes(r.at(x, y))).map((p) => p[0]);
    expect(Math.abs((Math.min(...sx) + Math.max(...sx)) / 2 - mid)).toBeLessThanOrEqual(1.5);
    for (const side of [-1, 1])
      expect(
        seen.some(([x, y]) => (x - mid) * side > 16 && y >= chin && y <= shoulder + 2 && r.at(x, y) !== INK),
      ).toBe(true);
  });
  it('oran: omuz 1,6–1,7 baş, el 0,7 × 0,31–0,35 baş; omuzlar yüz ortasına eşit uzak', () => {
    const b = TIMUR_INK_BONES;
    expect(b.shoulder / INK_H).toBeGreaterThanOrEqual(1.6);
    expect(b.shoulder / INK_H).toBeLessThanOrEqual(1.7);
    expect(b.upper / INK_H).toBeCloseTo(1.3);
    expect(b.fore / INK_H).toBeCloseTo(1.05);
    expect(b.hand / INK_H).toBeCloseTo(0.7);
    expect(b.palm / INK_H).toBeGreaterThanOrEqual(0.31);
    expect(b.palm / INK_H).toBeLessThanOrEqual(0.35);
    // elde fincan: simetri kolları inik avatarda ölçülür
    const r = read(timurAvatar()),
      row = r.on.filter(([x, y]) => y === 62 && r.at(x, y) !== INK).map((p) => p[0]),
      cx = INK_AVATAR.mid;
    expect(Math.abs(cx - Math.min(...row) - (Math.max(...row) - cx))).toBeLessThanOrEqual(2);
  });
});
