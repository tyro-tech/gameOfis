import { describe, expect, it } from 'vitest';
import {
  HUSEYIN_ANCHOR,
  HUSEYIN_ANIMS,
  HUSEYIN_FIGURE_FACE,
  HUSEYIN_FIGURE_FRAMES,
  HUSEYIN_FIGURE_H,
  HUSEYIN_FIGURE_USE,
  HUSEYIN_FIGURE_W,
  HUSEYIN_FOOT,
  HUSEYIN_FRAMES,
  HUSEYIN_H,
  HUSEYIN_W,
  type HuseyinFrame,
} from './huseyin-art';

const shot = (f: () => HuseyinFrame) => {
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
const field = Object.entries(HUSEYIN_FRAMES);
/** `ok` renklerinin kutusu: [sol, üst, sağ, alt] (renk verilmezse dolu piksel) */
const box = (s: Shot, ok?: string[]) => {
  let [l, t, r, b] = [s.w, s.h, -1, -1];
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const c = s.at(x, y);
      if (c && (!ok || ok.includes(c)))
        [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x), Math.max(b, y)];
    }
  return [l, t, r, b];
};
const count = (s: Shot, c: string[]) => {
  let n = 0;
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (c.includes(s.at(x, y) ?? '')) n++;
  return n;
};
const opaque = (s: Shot, n: string) => {
  for (let i = 3; i < s.d.length; i += 4)
    if (s.d[i] !== 0 && s.d[i] !== 255) throw new Error(`${n}: yarı saydam piksel`);
};

describe('Hüseyin v2 saha kareleri (art/huseyin-art.ts)', () => {
  it('adlar ve kare sayıları atlastaki set ile aynı', () => {
    expect(Object.fromEntries(Object.entries(HUSEYIN_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      huseyin_idle: 4,
      huseyin_walk: 6,
      huseyin_attack: 6,
      huseyin_hit: 3,
      huseyin_death: 7,
    });
    expect(Object.keys(HUSEYIN_FRAMES)).toHaveLength(26);
  });

  it('64×60, yarı saydam piksel yok, kenarda kesilme yok', () => {
    const edge = [null, '#15171c'];
    for (const [n, f] of field) {
      const s = shot(f);
      expect([s.w, s.h], n).toEqual([HUSEYIN_W, HUSEYIN_H]);
      opaque(s, n);
      for (let x = 0; x < s.w; x++) expect(edge, `${n} x${x}`).toContain(s.at(x, 0));
      for (let y = 0; y < s.h; y++)
        for (const c of [s.at(0, y), s.at(s.w - 1, y)]) expect(edge, `${n} y${y}`).toContain(c);
    }
  });

  it('ayak hizası sabit, çapa Pınar v2 ile aynı dünya noktası (eski atlas 31/34)', () => {
    for (const [n, f] of field)
      if (n !== 'huseyin_death_3') expect(box(shot(f))[3], n).toBe(HUSEYIN_FOOT + 1);
    expect(HUSEYIN_FOOT + 1 - HUSEYIN_ANCHOR.y * HUSEYIN_H).toBeCloseTo(33 - 31);
  });

  it('irileşmez: bekleyiş en çok 38 px boy, 27 px en', () => {
    for (const [n, f] of field) {
      if (!/idle|walk|attack_[0145]/.test(n)) continue;
      const [l, t, r, b] = box(shot(f));
      expect(b - t + 1, n).toBeLessThanOrEqual(38);
      if (/idle/.test(n)) expect(r - l + 1, n).toBeLessThanOrEqual(27);
    }
  });

  it('yürürken telefon hiç oynamaz (hiçbir şey onu yavaşlatmaz)', () => {
    const at = Array.from({ length: 6 }, (_, i) =>
      box(shot(HUSEYIN_FRAMES[`huseyin_walk_${i}`]), ['#fff1d8']).join(),
    );
    expect(new Set(at).size).toBe(1);
  });

  it('Gruba Yaz: zincir (nane yeşili) yalnız gönderirken; yığılınca bilgilendirme gider (mühür)', () => {
    for (const [n] of field)
      expect(count(shot(HUSEYIN_FRAMES[n]), ['#5be0a3']) > 0, n).toBe(/attack_[23]|death_6/.test(n));
    expect(count(shot(HUSEYIN_FRAMES.huseyin_death_6), ['#c9641c'])).toBeGreaterThan(4);
    expect(count(shot(HUSEYIN_FRAMES.huseyin_death_4), ['#c9641c'])).toBe(0);
  });
});

describe('Hüseyin büyük figür (karakter seçimi, giriş, boss sahnesi)', () => {
  const names = Object.keys(HUSEYIN_FIGURE_FRAMES);

  it('9 kare, hepsi aynı boy; kenarlar temiz, alt kenar dolu, yüz merkezi ten üstünde', () => {
    expect(names).toEqual(Array.from({ length: 9 }, (_, i) => `huseyinf_${i}`));
    expect(Object.values(HUSEYIN_FIGURE_USE).flat()).toEqual(names.map((_, i) => i));
    names.forEach((n, i) => {
      const s = shot(HUSEYIN_FIGURE_FRAMES[n]);
      expect([s.w, s.h], n).toEqual([HUSEYIN_FIGURE_W, HUSEYIN_FIGURE_H]);
      opaque(s, n);
      for (let x = 0; x < s.w; x++) expect([null, '#15171c'], `${n} x${x}`).toContain(s.at(x, 0));
      for (let y = 0; y < s.h - 8; y++)
        for (const c of [s.at(0, y), s.at(s.w - 1, y)]) expect([null, '#15171c'], `${n} y${y}`).toContain(c);
      expect(s.at(52, s.h - 1), n).not.toBeNull();
      const [fx, fy] = HUSEYIN_FIGURE_FACE[i];
      expect(['#efb990', '#fdd6b0', '#d08d68', '#ffecd4'], `${n} yüz`).toContain(
        s.at(Math.round(fx), Math.round(fy) + 7),
      );
    });
  });

  it('onay mührü: "herkese iletildi" karesi mühürle dolar, sonra yakada biri kalır', () => {
    // mührün çizgi tonu yalnız mühürde (ve ilet tuşunda) geçer
    const seals = names.map((n) => count(shot(HUSEYIN_FIGURE_FRAMES[n]), ['#8f3f12', '#b85418', '#de7424']));
    expect(Math.max(...seals)).toBe(seals[5]);
    for (const i of [6, 7, 8]) expect(seals[i], `kare ${i}`).toBeGreaterThan(0);
    for (const i of [0, 1, 2]) expect(seals[i], `kare ${i}`).toBe(0);
  });
});
