import { describe, expect, it } from 'vitest';
import {
  FIGURE_H,
  FIGURE_W,
  PINAR_ANCHOR,
  PINAR_ANIMS,
  PINAR_FIGURE_FACE,
  PINAR_FIGURE_FRAMES,
  PINAR_FOOT,
  PINAR_FRAMES,
  PINAR_H,
  PINAR_W,
  type PinarFrame,
} from './pinar-art';

const shot = (f: () => PinarFrame) => {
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
const field = Object.entries(PINAR_FRAMES);
/** dolu satırlar: [üst, alt] */
const rows = (s: ReturnType<typeof shot>) => {
  const on = Array.from({ length: s.h }, (_, y) => y).filter((y) =>
    Array.from({ length: s.w }, (_, x) => x).some((x) => s.at(x, y)),
  );
  return [on[0], on[on.length - 1]];
};
const count = (s: ReturnType<typeof shot>, c: string[]) => {
  let n = 0;
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (c.includes(s.at(x, y) ?? '')) n++;
  return n;
};

describe('Pınar v2 kareleri (art/pinar-art.ts)', () => {
  it('adlar atlastaki set ile aynı: idle 4, walk 6, attack 7, hit 3, death 7', () => {
    expect(Object.fromEntries(Object.entries(PINAR_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      pinar_idle: 4,
      pinar_walk: 6,
      pinar_attack: 7,
      pinar_hit: 3,
      pinar_death: 7,
    });
    expect(Object.keys(PINAR_FRAMES)).toHaveLength(27);
  });

  it('64×60, yarı saydam piksel yok, kenarda kesilme yok', () => {
    for (const [n, f] of field) {
      const p = shot(f);
      expect([p.w, p.h], n).toEqual([PINAR_W, PINAR_H]);
      for (let i = 3; i < p.d.length; i += 4)
        if (p.d[i] !== 0 && p.d[i] !== 255) throw new Error(`${n} alfa`);
      const edge = [null, '#15171c'];
      for (let x = 0; x < p.w; x++) expect(edge, n).toContain(p.at(x, 0));
      for (let y = 0; y < p.h; y++)
        for (const c of [p.at(0, y), p.at(p.w - 1, y)]) expect(edge, `${n} y${y}`).toContain(c);
    }
  });

  it('ayak hizası sabit: taban çizgisi her karede y=46, çapa eski atlasla aynı dünya noktası', () => {
    for (const [n, f] of field) if (n !== 'pinar_death_3') expect(rows(shot(f))[1], n).toBe(PINAR_FOOT + 1);
    // eski kare 40×34, çapa y 31, taban çizgisi y 33
    expect(PINAR_FOOT + 1 - PINAR_ANCHOR.y * PINAR_H).toBeCloseTo(33 - 31);
  });

  it('irileşmez: ayaktaki kareler en çok 37 px boyunda, bekleyiş 25 px eninde; bacak + bot boyun en az %30u', () => {
    for (const [n, f] of field) {
      const s = shot(f),
        [a, b] = rows(s);
      if (/idle|walk|attack|hit/.test(n)) expect(b - a + 1, n).toBeLessThanOrEqual(37);
      if (!/idle/.test(n)) continue;
      const xs = Array.from({ length: s.w }, (_, x) => x).filter((x) =>
        Array.from({ length: s.h }, (_, y) => y).some((y) => s.at(x, y)),
      );
      expect(xs[xs.length - 1] - xs[0] + 1, n).toBeLessThanOrEqual(25);
      // kotun ilk göründüğü satır (gömlek eteğinin altı)
      const jeans = Array.from({ length: s.h }, (_, y) => y).find((y) =>
        xs.some((x) => ['#3a4f8a', '#5a74b4'].includes(s.at(x, y) ?? '')),
      )!;
      expect((b - jeans) / (b - a), n).toBeGreaterThan(0.3);
    }
  });

  it('latte bekleyişte ve yürüyüşte hep elde; fırlatınca elden çıkar, son karede yenisi gelir', () => {
    // bardağın kendine has tonları: kapak gölgesi + plastik parıltısı
    const cup = (f: () => PinarFrame) => count(shot(f), ['#a9b4cc', '#d9f0fb']);
    for (const [n, f] of field) if (/idle|walk/.test(n)) expect(cup(f), n).toBeGreaterThan(6);
    expect(cup(PINAR_FRAMES.pinar_attack_4)).toBe(0);
    expect(cup(PINAR_FRAMES.pinar_attack_6)).toBeGreaterThan(6);
  });
});

describe('Pınar büyük figür (giriş sahneleri)', () => {
  it('bekleyiş + 4 imza karesi, hepsi aynı boy; yarı saydam piksel yok, alt kenar dolu', () => {
    expect(Object.keys(PINAR_FIGURE_FRAMES)).toEqual([0, 1, 2, 3, 4].map((i) => `pinarf_${i}`));
    for (const [n, f] of Object.entries(PINAR_FIGURE_FRAMES)) {
      const p = shot(f);
      expect([p.w, p.h], n).toEqual([FIGURE_W, FIGURE_H]);
      for (let i = 3; i < p.d.length; i += 4)
        if (p.d[i] !== 0 && p.d[i] !== 255) throw new Error(`${n} alfa`);
      for (let x = 0; x < p.w; x++) expect([null, '#15171c'], n).toContain(p.at(x, 0));
      expect(p.at(60, FIGURE_H - 1), n).not.toBeNull();
    }
    // yüz merkezi her karede ten üstünde
    PINAR_FIGURE_FACE.forEach(([x, y], i) => {
      const c = shot(PINAR_FIGURE_FRAMES[`pinarf_${i}`]).at(Math.round(x), Math.round(y) + 4);
      expect(['#ecb083', '#fbd0a3', '#d58d64', '#ffe8c8'], `pinarf_${i}`).toContain(c);
    });
  });
});
