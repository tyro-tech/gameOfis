import { describe, expect, it } from 'vitest';
import {
  MAHMUT_ANCHOR,
  MAHMUT_ANIMS,
  MAHMUT_FIGURE_FACE,
  MAHMUT_FIGURE_FRAMES,
  MAHMUT_FIGURE_H,
  MAHMUT_FIGURE_SEQ,
  MAHMUT_FIGURE_W,
  MAHMUT_FOOT,
  MAHMUT_FRAMES,
  MAHMUT_H,
  MAHMUT_W,
  type MahmutFrame,
} from './mahmut-art';

const shot = (f: () => MahmutFrame) => {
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
const field = Object.entries(MAHMUT_FRAMES);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** dolu satırlar: [üst, alt] */
const rows = (s: Shot) => {
  const on = range(s.h).filter((y) => range(s.w).some((x) => s.at(x, y)));
  return [on[0], on[on.length - 1]];
};
const count = (s: Shot, c: string[]) =>
  range(s.w * s.h).filter((i) => c.includes(s.at(i % s.w, Math.floor(i / s.w)) ?? '')).length;
const NO_ALPHA = (s: Shot, n: string) => {
  for (let i = 3; i < s.d.length; i += 4) if (s.d[i] !== 0 && s.d[i] !== 255) throw new Error(`${n} alfa`);
};

describe('Mahmut v2 kareleri (art/mahmut-art.ts)', () => {
  it('adlar atlastaki set ile aynı: idle 4, walk 6, attack 8, hit 3, death 7', () => {
    expect(Object.fromEntries(Object.entries(MAHMUT_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      mahmut_idle: 4,
      mahmut_walk: 6,
      mahmut_attack: 8,
      mahmut_hit: 3,
      mahmut_death: 7,
    });
    expect(Object.keys(MAHMUT_FRAMES)).toHaveLength(28);
  });

  it('64×60, yarı saydam piksel yok, kenarda kesilme yok', () => {
    const edge = [null, '#15171c'];
    for (const [n, f] of field) {
      const p = shot(f);
      expect([p.w, p.h], n).toEqual([MAHMUT_W, MAHMUT_H]);
      NO_ALPHA(p, n);
      for (const x of range(p.w)) expect(edge, n).toContain(p.at(x, 0));
      for (const y of range(p.h))
        for (const c of [p.at(0, y), p.at(p.w - 1, y)]) expect(edge, `${n} y${y}`).toContain(c);
    }
  });

  it('ayak hizası sabit: taban çizgisi y=46, çapa eski atlasla aynı dünya noktası', () => {
    for (const [n, f] of field) if (n !== 'mahmut_death_3') expect(rows(shot(f))[1], n).toBe(MAHMUT_FOOT + 1);
    expect(MAHMUT_FOOT + 1 - MAHMUT_ANCHOR.y * MAHMUT_H).toBeCloseTo(33 - 31);
  });

  it('kadroyla aynı boy: bekleyiş 35–39 px boyunda, gazeteyle en çok 32 px eninde', () => {
    for (const [n, f] of field) {
      if (!/idle/.test(n)) continue;
      const s = shot(f),
        [a, b] = rows(s),
        xs = range(s.w).filter((x) => range(s.h).some((y) => s.at(x, y)));
      expect(b - a + 1, n).toBeGreaterThanOrEqual(35);
      expect(b - a + 1, n).toBeLessThanOrEqual(39);
      expect(xs[xs.length - 1] - xs[0] + 1, n).toBeLessThanOrEqual(32);
    }
  });

  it('göbek siluetten okunur: bacağın önüne 4–7 px taşar (kanon: kilolu, abartısız)', () => {
    for (const [n, f] of field) {
      if (!/idle/.test(n)) continue;
      const s = shot(f),
        front = (y: number) => Math.max(...range(s.w).filter((x) => s.at(x, y)));
      // gazetenin altı ile kemer arası (31–33) en dolgun satır, diz üstüyle karşılaştırılır
      const over = Math.max(front(31), front(32), front(33)) - front(38);
      expect(over, n).toBeGreaterThanOrEqual(4);
      expect(over, n).toBeLessThanOrEqual(7);
    }
  });

  it('gazete bekleyişte ve yürüyüşte elde; faks yalnız saldırıda çıkar, son karede gazete döner', () => {
    const fax = (f: () => MahmutFrame) => count(shot(f), ['#37e08a', '#626d8c']),
      news = (f: () => MahmutFrame) => count(shot(f), ['#45434e']);
    for (const [n, f] of field)
      if (/idle|walk/.test(n)) {
        expect(news(f), n).toBeGreaterThan(8);
        expect(fax(f), n).toBe(0);
      }
    for (const i of [0, 1, 2, 3, 4, 5])
      expect(fax(MAHMUT_FRAMES[`mahmut_attack_${i}`]), `${i}`).toBeGreaterThan(10);
    expect(fax(MAHMUT_FRAMES.mahmut_attack_7)).toBe(0);
    expect(news(MAHMUT_FRAMES.mahmut_attack_7)).toBeGreaterThan(8);
  });
});

describe('Mahmut büyük figür (giriş sahneleri)', () => {
  it('bekleyiş + dinleme + 3 imza + söz karesi, hepsi aynı boy; alt kenar dolu, üst kenar boş', () => {
    expect(Object.keys(MAHMUT_FIGURE_FRAMES)).toEqual(range(6).map((i) => `mahmutf_${i}`));
    expect(MAHMUT_FIGURE_SEQ).toEqual({ idle: 0, listen: 1, sign: [2, 3, 4], say: 5 });
    for (const [n, f] of Object.entries(MAHMUT_FIGURE_FRAMES)) {
      const p = shot(f);
      expect([p.w, p.h], n).toEqual([MAHMUT_FIGURE_W, MAHMUT_FIGURE_H]);
      NO_ALPHA(p, n);
      for (const x of range(p.w)) expect([null, '#15171c'], n).toContain(p.at(x, 0));
      expect(p.at(60, MAHMUT_FIGURE_H - 1), n).not.toBeNull();
    }
  });

  it('yüz merkezi her karede ten üstünde; gazetenin üstünden bakarken ağız örtülü', () => {
    const skin = ['#eeb68c', '#fcd6ac', '#d58f69', '#ffebcf'];
    MAHMUT_FIGURE_FACE.forEach(([x, y], i) => {
      const s = shot(MAHMUT_FIGURE_FRAMES[`mahmutf_${i}`]);
      expect(skin, `mahmutf_${i}`).toContain(s.at(Math.round(x), Math.round(y) + 4));
      const mouth = count(s, ['#6e2c2c']);
      if (i === MAHMUT_FIGURE_SEQ.listen) expect(mouth).toBe(0);
      else expect(mouth, `mahmutf_${i} ağız`).toBeGreaterThan(4);
    });
  });
});
