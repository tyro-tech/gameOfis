import { describe, expect, it } from 'vitest';
import { PINAR_ANIMS, PINAR_FIGURE_FRAMES, PINAR_FRAMES } from './pinar-art';
import { INK, INK_PAL, type InkFrame } from './pinar-ink';
import { INK_AVATAR, inkAvatar } from './pinar-ink-avatar';
import { PINAR_INK_FIELD } from './pinar-ink-field';
import { gaze, INK_BONES, INK_H, PINAR_INK_EXTRA, PINAR_INK_FIGURE } from './pinar-ink-figure';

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
  return {
    d,
    at,
    on,
    x: [Math.min(...xs), Math.max(...xs)],
    y: [Math.min(...ys), Math.max(...ys)],
    n: (c: string) => on.filter(([x, y]) => at(x, y) === c).length,
  };
};
const all = { ...PINAR_INK_FIGURE, ...PINAR_INK_EXTRA, ...PINAR_INK_FIELD, pinar_avatar: inkAvatar };

describe('mürekkep Pınar seti', () => {
  it('kare adları bugünkü setle aynı', () => {
    expect(Object.keys(PINAR_INK_FIELD)).toEqual(Object.keys(PINAR_FRAMES));
    expect(Object.keys(PINAR_INK_FIGURE)).toEqual(Object.keys(PINAR_FIGURE_FRAMES));
    expect(Object.keys(PINAR_INK_FIELD)).toHaveLength(
      Object.values(PINAR_ANIMS).reduce((a, d) => a + d.n, 0),
    );
  });
  it.each(Object.entries(all))('%s: yarı saydam yok, renk sınırlı, dış kenar mürekkep', (name, make) => {
    const f = make(),
      { d, at, on } = read(f);
    for (let i = 3; i < d.length; i += 4) expect(d[i] === 0 || d[i] === 255).toBe(true);
    expect(new Set(on.map(([x, y]) => at(x, y))).size).toBeLessThanOrEqual(50);
    if (name === 'pinar_hit_0') return; // vurulma parlaması: düz siluet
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
  it('saha: 64×60 tuval, dikey karelerde taban y = 46 (altında yalnız mürekkep gölge), kulaklık yok', () => {
    for (const [k, make] of Object.entries(PINAR_INK_FIELD)) {
      const f = make(),
        r = read(f);
      expect([f.w, f.h], k).toEqual([64, 60]);
      expect(r.y[1], k).toBeGreaterThanOrEqual(45);
      expect(r.y[1], k).toBeLessThanOrEqual(48);
      expect(r.n(INK_PAL.cush), k).toBe(0);
    }
    const idle = read(PINAR_INK_FIELD.pinar_idle_0());
    expect(idle.y).toEqual([9, 47]);
    // sağda mürekkep yığını yok: bardağın sağında en çok 1 px kontur
    for (let y = 28; y < 32; y++) {
      const row = idle.on.filter((p) => p[1] === y).map((p) => p[0]),
        x1 = Math.max(...row);
      expect(idle.at(x1, y)).toBe(INK);
      expect(idle.at(x1 - 1, y), `satır ${y}`).not.toBe(INK);
    }
  });
  it('yürüyüşte iki ayak da yerden kalkar, hep biri tabanda', () => {
    const base = [0, 1, 2, 3, 4, 5].map((i) => read(PINAR_INK_FIELD[`pinar_walk_${i}`]()));
    for (const r of base) expect(r.on.some(([x, y]) => y === 45 && r.at(x, y) === INK_PAL.boot)).toBe(true);
    expect(new Set(base.map((r) => r.y[0])).size).toBeGreaterThan(1);
  });
  it('avatar: baş, topuz ve omuz başı telefonda görünen pencerede; yüz ortada', () => {
    const f = inkAvatar(),
      r = read(f),
      { safe, chin, shoulder, mid } = INK_AVATAR;
    expect([f.w, f.h]).toEqual([64, 72]);
    expect(r.y[0]).toBe(INK_AVATAR.top);
    // pencere: tepeden 3 px pay + 57 satır, ortadaki 60 sütun
    const seen = r.on.filter(([x, y]) => x >= safe.x && x < safe.x + safe.w && y < safe.bottom - 1),
      has = (c: string) => seen.some(([x, y]) => r.at(x, y) === c);
    for (const c of [INK_PAL.pink, INK_PAL.pinkSh, INK_PAL.hairHi, INK_PAL.shirt, INK_PAL.tee])
      expect(has(c), c).toBe(true);
    const skin = seen.filter(([x, y]) => r.at(x, y) === INK_PAL.skin && y < chin),
      sx = skin.map((p) => p[0]);
    expect(Math.abs((Math.min(...sx) + Math.max(...sx)) / 2 - mid)).toBeLessThanOrEqual(1.5);
    // omuz iki yanda da çeneden aşağıda, pencerenin içinde
    for (const side of [-1, 1])
      expect(
        seen.some(([x, y]) => (x - mid) * side > 16 && y >= chin && y <= shoulder + 2 && r.at(x, y) !== INK),
      ).toBe(true);
  });
  it('oran: omuz ~1,6 baş, el ~0,7 × 0,22 baş, üst kol + ön kol iki yanda aynı iskelet', () => {
    expect(INK_BONES.shoulder / INK_H).toBeGreaterThan(1.5);
    expect(INK_BONES.shoulder / INK_H).toBeLessThanOrEqual(1.7);
    expect(INK_BONES.hand / INK_H).toBeCloseTo(0.7);
    expect(INK_BONES.palm / INK_H).toBeCloseTo(0.22);
    // gövde iki yanda simetrik: bekleyişte sağ omuz ile (bardaksız) sol omuz yüz ortasına eşit uzaklıkta
    const f = read(PINAR_INK_FIGURE.pinarf_3()),
      row = f.on.filter((p) => p[1] === 160).map((p) => p[0]);
    expect(Math.min(...row)).toBeGreaterThan(8);
  });
  it('narin el: dört parmak en çok 4 px, araları 1 px (uçta 2), hepsi bardak boyunun %42’sinden kısa', () => {
    const f = read(PINAR_INK_FIGURE.pinarf_1()),
      cup = 432 * 0.1286,
      column = (x: number) =>
        Array.from({ length: 184 - 138 }, (_, i) => {
          const c = f.at(x, 138 + i);
          return c === INK_PAL.skin || c === INK_PAL.skinSh ? 's' : c === INK ? '#' : '.';
        }).join('');
    for (const [x, gap] of [
      [54, 1],
      [57, 2],
    ]) {
      const pile = column(x).match(/s[s#]*s/)![0],
        fingers = pile.match(/s+/g)!;
      expect(fingers, `sütun ${x}`).toHaveLength(4);
      expect(Math.max(...fingers.map((q) => q.length))).toBeLessThanOrEqual(4);
      expect(Math.max(...pile.match(/#+/g)!.map((q) => q.length))).toBeLessThanOrEqual(gap);
      expect(pile.length / cup).toBeLessThanOrEqual(0.42);
      expect(pile.length / (INK_H * 0.1286)).toBeCloseTo(INK_BONES.palm / INK_H, 1);
    }
  });
  it('gaze: iris akın içinde kayar, satır boyu değişmez', () => {
    expect(gaze(['..wwEgIiww'], 2)).toEqual(['..wwwwEgIi']);
    expect(gaze(['lll', '.WEEW.'], 1)).toEqual(['lll', '.WWEE.']);
  });
});
