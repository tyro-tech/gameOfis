import { describe, expect, it } from 'vitest';
import BOSS_ATK from '../data/boss-attacks.json';
import {
  KILIT_ANIMS,
  KILIT_ATK,
  KILIT_FOOT,
  KILIT_FRAMES,
  KILIT_PIVOT,
  KILIT_SIZE,
  kilitFrame,
  kilitPose,
} from './kilitcioglu-art';
import type { BossPose } from './boss-pose';
import { MUTE_FRAMES } from './mute-art';

const names = Object.keys(KILIT_FRAMES);
const shot = (n: string) => {
  const p = (KILIT_FRAMES[n] ?? MUTE_FRAMES[n])(),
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
const count = (n: string, hex: string) => {
  const p = shot(n);
  let k = 0;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.at(x, y) === hex) k++;
  return k;
};
const iou = (a: string, b: string) => {
  const A = shot(a).d,
    B = shot(b).d;
  let n = 0,
    u = 0;
  for (let i = 3; i < A.length; i += 4) {
    if (A[i] && B[i]) n++;
    if (A[i] || B[i]) u++;
  }
  return n / u;
};

describe('Kilitçioğlu v2 kareleri (art/kilitcioglu-art.ts)', () => {
  it('yürüyüş 8, konuşarak yürüyüş 8, maiyet 8, çağrı 9, iş saati 12; adlar <anim>_<i>', () => {
    expect(Object.fromEntries(Object.entries(KILIT_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      kilit: 8,
      kilitA: 8,
      kilitL: 8,
      kilitC: 9,
      kilitR: 12,
    });
    expect(names).toEqual(
      Object.entries(KILIT_ANIMS).flatMap(([k, a]) => Array.from({ length: a.n }, (_, i) => `${k}_${i}`)),
    );
  });

  it('72×72; kenarda yalnız dış çizgi (taşan parça yok), yarı saydam piksel yok', () => {
    for (const n of names) {
      const p = shot(n);
      expect([p.w, p.h], n).toEqual([KILIT_SIZE, KILIT_SIZE]);
      for (let k = 0; k < KILIT_SIZE; k++)
        for (const c of [p.at(k, 0), p.at(k, KILIT_SIZE - 1), p.at(0, k), p.at(KILIT_SIZE - 1, k)])
          expect([null, '#15171c'], n).toContain(c);
      for (let i = 3; i < p.d.length; i += 4)
        if (p.d[i] !== 0 && p.d[i] !== 255) throw new Error(`${n} alfa`);
    }
  });

  it('ayak tabanı her karede y=58; köken eski 56×56 atlas karesiyle aynı dünya ayağı (taban 3 px yukarıda)', () => {
    expect(KILIT_PIVOT[0]).toBe(0.5);
    expect(KILIT_PIVOT[1] * KILIT_SIZE - KILIT_FOOT).toBeCloseTo(53 - 50);
    for (const n of names) {
      const p = shot(n);
      expect(
        Array.from({ length: p.w }, (_, x) => p.at(x, KILIT_FOOT)),
        n,
      ).toContain('#050507');
      // tabanın altında yalnız gölge ve dış çizgi; iş saati vuruşunda ayrıca saat kasası ve kıvılcım
      if (['kilitR_8', 'kilitR_9', 'kilitR_10'].includes(n)) continue;
      for (let y = KILIT_FOOT + 1; y < p.h; y++)
        for (let x = 0; x < p.w; x++) expect([null, '#15171c', '#1a1420'], n).toContain(p.at(x, y));
    }
  });

  it('saniye ibresi yürüyüşün her karesinde yer değiştirir', () => {
    const hand = (n: string) => {
      const p = shot(n);
      let s = '';
      for (let y = 0; y < p.h; y++)
        for (let x = 0; x < p.w; x++) if (p.at(x, y) === '#e0262e') s += `${x},${y} `;
      return s;
    };
    const all = Array.from({ length: 8 }, (_, i) => hand(`kilit_${i}`));
    for (const h of all) expect(h).not.toBe('');
    expect(new Set(all).size).toBe(8);
  });

  it('üç saldırı birbirinden siluetle ayrılır (bekleyiş ve vuruş karelerinde örtüşme < %80)', () => {
    for (const set of [
      ['kilitL_3', 'kilitC_4', 'kilitR_5'],
      ['kilitL_5', 'kilitC_6', 'kilitR_8'],
    ])
      for (const [a, b] of [
        [0, 1],
        [0, 2],
        [1, 2],
      ])
        expect(iou(set[a], set[b]), `${set[a]} / ${set[b]}`).toBeLessThan(0.8);
  });

  it('Mute Bey ile karışmaz: yürüyüş siluetleri farklı, altın kasa yalnız Kilitçioğlu’nda', () => {
    for (let i = 0; i < 8; i++) expect(iou(`kilit_${i}`, `mute_${i}`), `${i}`).toBeLessThan(0.78);
    // kasanın dört altın tonu
    const gold = (n: string) =>
      ['#864a10', '#bf7a18', '#eab02e', '#ffdb62'].reduce((k, c) => k + count(n, c), 0);
    expect(gold('kilit_0')).toBeGreaterThan(40);
    expect(gold('mute_0')).toBe(0);
  });
});

describe('Kilitçioğlu saldırı çizelgesi', () => {
  it('uyarı süreleri boss-attacks.json ile aynı; vuruş karesi tam uyarı bitince gelir', () => {
    const tele: Record<string, number> = {
      ...Object.fromEntries(BOSS_ATK.bosses.m55.map((d) => [d.id, d.tele])),
      minions: BOSS_ATK.minions.m55.tele,
    };
    expect(Object.keys(KILIT_ATK).sort()).toEqual(Object.keys(tele).sort());
    for (const [id, a] of Object.entries(KILIT_ATK)) {
      expect(a.tele, id).toBe(tele[id]);
      expect(a.end, id).toBeGreaterThan(a.tele);
      expect(a.keys[0][0], id).toBe(0);
      a.keys.forEach(([t, f], i) => {
        expect(KILIT_FRAMES[f], f).toBeTruthy();
        if (i) expect(t, f).toBeGreaterThan(a.keys[i - 1][0]);
        expect(t, f).toBeLessThan(a.end);
      });
      const p: BossPose = { id, at: 10 };
      expect(kilitFrame(p, 10 + a.tele / 1000), id).toBe(a.hit);
      expect(kilitFrame(p, 10 + (a.tele - 17) / 1000), id).not.toBe(a.hit);
    }
  });

  it('uyarı sürerken poz tutulur, vuruştan sonra toparlanır, sonra yürüyüş (null)', () => {
    let p = kilitPose(null, { rush: 0.1 }, 5);
    expect(p).toEqual({ id: 'rush', at: 4.9 });
    p = kilitPose(p, {}, 5.85); // alan kalktı (vurdu): toparlanma
    expect(p?.id).toBe('rush');
    expect(kilitFrame(p!, 5.85)).toBe('kilitR_8');
    expect(kilitPose(p, {}, 4.9 + KILIT_ATK.rush.end / 1000 + 0.01)).toBeNull();
    expect(kilitPose(null, {}, 9)).toBeNull();
  });

  it('iki uyarı birden: önce vuracak oynar, vuruş karesi bir an kalır, sonra öteki kendi anından', () => {
    expect(kilitPose(null, { rush: 0.2, minions: 0.3 }, 3)?.id).toBe('minions');
    const p = kilitPose({ id: 'rush', at: 2 }, { rush: 0.8, minions: 0.5 }, 2.8);
    expect(p?.id).toBe('rush');
    expect(kilitPose(p, { minions: 0.7 }, 3)?.id).toBe('rush');
    const q = kilitPose(p, { minions: 0.77 }, 3.07); // çağrının vuruşu da kaçmaz
    expect(q?.id).toBe('minions');
    expect(q!.at).toBeCloseTo(2.3);
  });

  it('bilinmeyen saldırı kimliği yürüyüşü bozmaz', () => {
    expect(kilitPose(null, { davet: 0.2 }, 1)).toBeNull();
  });
});
