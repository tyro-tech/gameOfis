import { describe, expect, it } from 'vitest';
import {
  IBO_ANCHOR,
  IBO_ANIMS,
  IBO_FIGURE_FACE,
  IBO_FIGURE_FRAMES,
  IBO_FIGURE_H,
  IBO_FIGURE_ROLES,
  IBO_FIGURE_W,
  IBO_FOOT,
  IBO_FRAMES,
  IBO_H,
  IBO_W,
  type IboFrame,
} from './ibo-art';
import { PINAR_ANCHOR, PINAR_FIGURE_FACE } from './pinar-art';

const shot = (f: () => IboFrame) => {
  const p = f(),
    d = p.pixels();
  return {
    w: p.w,
    h: p.h,
    d,
    at: (x: number, y: number) => {
      const i = (y * p.w + x) * 4;
      return d[i + 3]
        ? `#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`
        : null;
    },
  };
};
type Shot = ReturnType<typeof shot>;
const field = Object.entries(IBO_FRAMES).map(([n, f]) => [n, shot(f)] as const);
const figs = Object.entries(IBO_FIGURE_FRAMES).map(([n, f]) => [n, shot(f)] as const);
const of = (n: string) => [...field, ...figs].find(([k]) => k === n)![1];
const INK = '#15171c',
  /** zemine akan kod ve ekran ışığı */
  CODE = ['#5be0a3', '#c4ffe2', '#2b9c6c', '#12392c'];
/** kodsuz dolu satırlar: [üst, alt] */
const rows = (s: Shot) => {
  const on = Array.from({ length: s.h }, (_, y) => y).filter((y) =>
    Array.from({ length: s.w }, (_, x) => s.at(x, y)).some((c) => c && !CODE.includes(c)),
  );
  return [on[0], on[on.length - 1]];
};
const count = (s: Shot, c: string[]) => {
  let n = 0;
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (c.includes(s.at(x, y) ?? '')) n++;
  return n;
};

describe('İbrahim v2 kareleri (art/ibo-art.ts)', () => {
  it('adlar atlastaki set ile aynı: idle 4, walk 6, attack 7, hit 3, death 7', () => {
    expect(Object.fromEntries(Object.entries(IBO_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      ibo_idle: 4,
      ibo_walk: 6,
      ibo_attack: 7,
      ibo_hit: 3,
      ibo_death: 7,
    });
    expect(field).toHaveLength(27);
  });

  it('64×60, yarı saydam piksel yok, kenarda kesilme yok', () => {
    for (const [n, p] of field) {
      expect([p.w, p.h], n).toEqual([IBO_W, IBO_H]);
      for (let i = 3; i < p.d.length; i += 4)
        if (p.d[i] !== 0 && p.d[i] !== 255) throw new Error(`${n} alfa`);
      for (let x = 0; x < p.w; x++) expect([null, INK], n).toContain(p.at(x, 0));
      for (let y = 0; y < p.h; y++)
        for (const c of [p.at(0, y), p.at(p.w - 1, y)]) expect([null, INK], `${n} y${y}`).toContain(c);
    }
  });

  it('ayak hizası sabit (y=46), çapa Pınar’la aynı; bekleyiş 37–39 px', () => {
    expect(IBO_ANCHOR).toEqual(PINAR_ANCHOR);
    for (const [n, s] of field) {
      const [a, b] = rows(s);
      expect(b, n).toBe(IBO_FOOT + 1);
      if (/idle/.test(n)) expect(b - a + 1, n).toBeGreaterThanOrEqual(37);
      if (/idle|walk|hit/.test(n)) expect(b - a + 1, n).toBeLessThanOrEqual(39);
    }
  });

  it('eski kod yalnız tuşa basınca yere iner; yığılınca ekran yanık kalır', () => {
    const code = (n: string) => count(of(n), CODE);
    for (const [n] of field) if (/idle|walk|hit_[12]/.test(n)) expect(code(n), n).toBeLessThan(8);
    expect(code('ibo_attack_2')).toBeLessThan(60);
    expect(code('ibo_attack_3')).toBeGreaterThan(150);
    expect(code('ibo_attack_4')).toBeGreaterThan(300);
    expect(code('ibo_attack_6')).toBeLessThan(8);
    expect(code('ibo_death_6')).toBeGreaterThan(80);
  });
});

describe('İbrahim büyük figür (giriş sahneleri)', () => {
  it('yedi kare aynı boyda, her karenin bir rolü var; yarı saydam piksel yok, alt kenar dolu', () => {
    expect(figs.map(([n]) => n)).toEqual([0, 1, 2, 3, 4, 5, 6].map((i) => `ibof_${i}`));
    expect(Object.values(IBO_FIGURE_ROLES).flat()).toEqual([0, 1, 2, 3, 4, 5, 6]);
    for (const [n, p] of figs) {
      expect([p.w, p.h], n).toEqual([IBO_FIGURE_W, IBO_FIGURE_H]);
      for (let i = 3; i < p.d.length; i += 4)
        if (p.d[i] !== 0 && p.d[i] !== 255) throw new Error(`${n} alfa`);
      for (let x = 0; x < p.w; x++) expect([null, INK], n).toContain(p.at(x, 0));
      expect(p.at(60, IBO_FIGURE_H - 1), n).not.toBeNull();
    }
  });

  it('yüz merkezi ten üstünde ve Pınar’ınkiyle aynı yerde', () => {
    IBO_FIGURE_FACE.forEach(([x, y], i) => {
      expect(['#ecc09c', '#fbdcbe', '#d29a79', '#fff0dc'], `ibof_${i}`).toContain(
        of(`ibof_${i}`).at(Math.round(x), Math.round(y) + 5),
      );
    });
    expect(IBO_FIGURE_FACE[0]).toEqual(PINAR_FIGURE_FACE[0]);
  });

  it('imza: yüz kıpırdamaz, yalnız çevre değişir (göz ve ağız bekleyişteki gibi)', () => {
    const face = (i: number) => {
      const [x, y] = IBO_FIGURE_FACE[i],
        s = of(`ibof_${i}`),
        out: (string | null)[] = [];
      for (let v = -4; v < 16; v++) for (let u = -11; u < 6; u++) out.push(s.at(x + u, y + v));
      return out;
    };
    expect(face(3)).toEqual(face(0));
    expect(face(4)).toEqual(face(0));
  });
});
