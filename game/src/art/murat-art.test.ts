import { describe, expect, it } from 'vitest';
import {
  MURAT_ANCHOR,
  MURAT_ANIMS,
  MURAT_FIGURE_FACE,
  MURAT_FIGURE_FRAMES,
  MURAT_FIGURE_H,
  MURAT_FIGURE_SEQ,
  MURAT_FIGURE_W,
  MURAT_FOOT,
  MURAT_FRAMES,
  MURAT_H,
  MURAT_W,
  muratCounter,
  type MuratFrame,
} from './murat-art';

const shot = (f: () => MuratFrame) => {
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
const field = Object.entries(MURAT_FRAMES);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** rengi `c` olan (yoksa dolu) satırlar: [üst, alt] */
const rows = (s: Shot, c?: string[]) => {
  const on = range(s.h).filter((y) =>
    range(s.w).some((x) => (c ? c.includes(s.at(x, y) ?? '') : s.at(x, y))),
  );
  return [on[0], on[on.length - 1]];
};
const count = (s: Shot, c: string[]) =>
  range(s.w * s.h).filter((i) => c.includes(s.at(i % s.w, Math.floor(i / s.w)) ?? '')).length;
const NO_ALPHA = (s: Shot, n: string) => {
  for (let i = 3; i < s.d.length; i += 4) if (s.d[i] !== 0 && s.d[i] !== 255) throw new Error(`${n} alfa`);
};
/** saha bardağındaki çay */
const TEA = ['#dd4a24', '#97220f'];

describe('Murat v2 kareleri (art/murat-art.ts)', () => {
  it('adlar kadro düzeninde: idle 4, walk 6, attack 8, hit 3, death 7', () => {
    expect(Object.fromEntries(Object.entries(MURAT_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      murat_idle: 4,
      murat_walk: 6,
      murat_attack: 8,
      murat_hit: 3,
      murat_death: 7,
    });
    expect(Object.keys(MURAT_FRAMES)).toHaveLength(28);
  });

  it('64×60, yarı saydam piksel yok, kenarda kesilme yok', () => {
    const edge = [null, '#15171c'];
    for (const [n, f] of field) {
      const p = shot(f);
      expect([p.w, p.h], n).toEqual([MURAT_W, MURAT_H]);
      NO_ALPHA(p, n);
      for (const x of range(p.w)) expect(edge, n).toContain(p.at(x, 0));
      for (const y of range(p.h))
        for (const c of [p.at(0, y), p.at(p.w - 1, y)]) expect(edge, `${n} y${y}`).toContain(c);
    }
  });

  it('ayak hizası sabit: taban çizgisi y=46, çapa eski atlasla aynı dünya noktası', () => {
    for (const [n, f] of field) if (n !== 'murat_death_3') expect(rows(shot(f))[1], n).toBe(MURAT_FOOT + 1);
    expect(MURAT_FOOT + 1 - MURAT_ANCHOR.y * MURAT_H).toBeCloseTo(33 - 31);
  });

  it('kadroyla aynı boy: bekleyiş 36–39 px boyunda, tepsiyle en çok 33 px eninde', () => {
    for (const [n, f] of field) {
      if (!/idle/.test(n)) continue;
      const s = shot(f),
        [a, b] = rows(s),
        xs = range(s.w).filter((x) => range(s.h).some((y) => s.at(x, y)));
      expect(b - a + 1, n).toBeGreaterThanOrEqual(36);
      expect(b - a + 1, n).toBeLessThanOrEqual(39);
      expect(xs[xs.length - 1] - xs[0] + 1, n).toBeLessThanOrEqual(33);
    }
  });

  it('bir damla dökülmez: yürürken gövde iner çıkar, çay hiç oynamaz; her karede iki bardak dolu', () => {
    const lv = field.filter(([n]) => /idle|walk/.test(n)).map(([, f]) => rows(shot(f), TEA).join());
    expect(new Set(lv).size).toBe(1);
    // attack_5: tepsi yolda; hit_0: beyaz siluet
    for (const [n, f] of field)
      if (n !== 'murat_attack_5' && n !== 'murat_hit_0') expect(count(shot(f), TEA), n).toBeGreaterThan(20);
    expect(count(shot(MURAT_FRAMES.murat_attack_5), TEA)).toBe(0);
  });
});

describe('Murat çay ocağında (tezgâh arkası, hub_murat_*)', () => {
  // tezgâh üst çizgisi satır 21 (HUB_MURAT_COUNTER_ROW)
  const cups = range(7).map((i) => shot(() => muratCounter(i)));
  const tea = (p: Shot, y0: number, y1: number) =>
    range(p.w).some((x) => range(y1 - y0).some((y) => p.at(x, y0 + y) === '#97220f'));

  it('40×34, saha figürüyle aynı baş; tepede kontur ve vurgu halkası payı', () => {
    const face = (p: Shot, x0: number, y0: number) =>
      range(8).flatMap((y) => range(8).map((x) => p.at(x0 + x, y0 + y)));
    const field = shot(MURAT_FRAMES.murat_idle_0);
    for (const [i, p] of cups.entries()) {
      expect([p.w, p.h], `${i}`).toEqual([40, 34]);
      NO_ALPHA(p, `${i}`);
      for (const x of range(40)) expect(p.at(x, 0), `${i}`).toBeNull();
    }
    expect(face(cups[0], 15, 5)).toEqual(face(field, 27, 14));
  });

  it('çay yalnız koyuş ve ikramda; dolu bardak tezgâhın üstünde kalır', () => {
    expect(cups.map((p) => tea(p, 0, 21))).toEqual([false, false, false, true, true, true, true]);
    for (const p of cups) expect(tea(p, 21, 34)).toBe(false);
  });
});

describe('Murat büyük figür (giriş sahneleri)', () => {
  it('bekleyiş + dinleme + 3 imza + söz karesi, hepsi aynı boy; alt kenar dolu, üst kenar boş', () => {
    expect(Object.keys(MURAT_FIGURE_FRAMES)).toEqual(range(6).map((i) => `muratf_${i}`));
    expect(MURAT_FIGURE_SEQ).toEqual({ idle: 0, listen: 1, sign: [2, 3, 4], say: 5 });
    for (const [n, f] of Object.entries(MURAT_FIGURE_FRAMES)) {
      const p = shot(f);
      expect([p.w, p.h], n).toEqual([MURAT_FIGURE_W, MURAT_FIGURE_H]);
      NO_ALPHA(p, n);
      for (const x of range(p.w)) expect([null, '#15171c'], n).toContain(p.at(x, 0));
      expect(p.at(55, MURAT_FIGURE_H - 1), n).not.toBeNull();
    }
  });

  it('yüz merkezi her karede ten üstünde; göz ışığı yalnız "bakış" karesinde söner', () => {
    const skin = ['#eeb68c', '#fcd6ac', '#d58f69', '#ffebcf'];
    MURAT_FIGURE_FACE.forEach(([x, y], i) => {
      const s = shot(MURAT_FIGURE_FRAMES[`muratf_${i}`]);
      expect(skin, `muratf_${i}`).toContain(s.at(Math.round(x), Math.round(y) + 4));
    });
    // iris kahvesi (sıcak ton) bakış karesinde yok
    const iris = (i: number) => count(shot(MURAT_FIGURE_FRAMES[`muratf_${i}`]), ['#7a4a22']);
    expect(iris(MURAT_FIGURE_SEQ.idle)).toBeGreaterThan(4);
    expect(iris(MURAT_FIGURE_SEQ.say)).toBeGreaterThan(4);
    expect(iris(MURAT_FIGURE_SEQ.sign[0])).toBe(0);
  });
});
