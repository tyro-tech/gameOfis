import { describe, expect, it } from 'vitest';
import BOSS_ATK from '../data/boss-attacks.json';
import {
  HAYRO_ANIMS,
  HAYRO_ATK,
  HAYRO_FOOT,
  HAYRO_FRAMES,
  HAYRO_PIVOT,
  HAYRO_SIZE,
  hayroFrame,
  hayroLive,
  hayroPose,
} from './hayro-art';
import type { BossPose } from './boss-pose';

const names = Object.keys(HAYRO_FRAMES);
const shot = (n: string) => {
  const p = HAYRO_FRAMES[n](),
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

describe('Hayro Şef v2 kareleri (art/hayro-art.ts)', () => {
  it('yürüyüş 8, kepçe 8, tepsi 7, porsiyon 8, çağrı 5; adlar <anim>_<i>', () => {
    expect(Object.fromEntries(Object.entries(HAYRO_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      kuyruk: 8,
      kuyrukA: 8,
      kuyrukT: 7,
      kuyrukP: 8,
      kuyrukC: 5,
    });
    expect(names).toEqual(
      Object.entries(HAYRO_ANIMS).flatMap(([k, a]) => Array.from({ length: a.n }, (_, i) => `${k}_${i}`)),
    );
  });

  it('72×72; kenarda yalnız dış çizgi (taşan parça yok), yarı saydam piksel yok', () => {
    for (const n of names) {
      const p = shot(n);
      expect([p.w, p.h], n).toEqual([HAYRO_SIZE, HAYRO_SIZE]);
      for (let k = 0; k < p.w; k++)
        for (const c of [p.at(k, 0), p.at(k, p.h - 1), p.at(0, k), p.at(p.w - 1, k)])
          expect([null, '#15171c'], n).toContain(c);
      for (let i = 3; i < p.d.length; i += 4)
        if (p.d[i] !== 0 && p.d[i] !== 255) throw new Error(`${n} alfa`);
    }
  });

  it('ayak tabanı her karede y=67 ve pivot onun alt kenarı (atlastaki 66×62 karede y=59 ile aynı yer)', () => {
    expect(HAYRO_PIVOT.y * HAYRO_SIZE).toBeCloseTo(HAYRO_FOOT + 1, 9);
    expect(HAYRO_PIVOT.x).toBe(0.5);
    for (const n of names) {
      const p = shot(n);
      expect(
        Array.from({ length: p.w }, (_, x) => p.at(x, HAYRO_FOOT)),
        n,
      ).toContain('#0b0709');
    }
  });

  it('dört saldırı siluetten ayırt edilir (bekleyiş ve vuruş karelerinde örtüşme < %80)', () => {
    const mask = (n: string) => {
      const { d } = shot(n);
      return Array.from({ length: d.length / 4 }, (_, i) => d[i * 4 + 3] > 0);
    };
    const iou = (a: string, b: string) => {
      const A = mask(a),
        B = mask(b);
      let n = 0,
        u = 0;
      A.forEach((v, i) => {
        if (v && B[i]) n++;
        if (v || B[i]) u++;
      });
      return n / u;
    };
    for (const set of [
      ['kuyrukA_3', 'kuyrukT_3', 'kuyrukP_3'],
      ['kuyrukA_5', 'kuyrukT_5', 'kuyrukP_5', 'kuyrukC_3'],
    ])
      for (let i = 0; i < set.length; i++)
        for (let j = i + 1; j < set.length; j++)
          expect(iou(set[i], set[j]), `${set[i]} / ${set[j]}`).toBeLessThan(0.8);
  });
});

describe('Hayro saldırı çizelgesi', () => {
  it('uyarı süreleri boss-attacks.json ile aynı; vuruş karesi tam uyarı bitince gelir', () => {
    const list = BOSS_ATK.bosses.kuyruk;
    expect(Object.keys(HAYRO_ATK).sort()).toEqual(list.map((d) => d.id).sort());
    for (const [id, a] of Object.entries(HAYRO_ATK)) {
      expect(a.tele, id).toBe(list.find((d) => d.id === id)!.tele);
      expect(a.end, id).toBeGreaterThan(a.tele);
      expect(a.keys[0][0], id).toBe(0);
      a.keys.forEach(([t, f], i) => {
        expect(HAYRO_FRAMES[f], f).toBeTruthy();
        if (i) expect(t, f).toBeGreaterThan(a.keys[i - 1][0]);
        expect(t, f).toBeLessThan(a.end);
      });
      const p: BossPose = { id, at: 10 };
      expect(hayroFrame(p, 10 + a.tele / 1000), id).toBe(a.hit);
      expect(hayroFrame(p, 10 + (a.tele - 17) / 1000), id).not.toBe(a.hit);
    }
  });

  it('uyarı sürerken poz tutulur, vuruştan sonra toparlanır, sonra yürüyüş (null)', () => {
    let p = hayroPose(null, { ladle: 0.1 }, 5);
    expect(p).toEqual({ id: 'ladle', at: 4.9 });
    p = hayroPose(p, {}, 5.5); // kepçe vurdu: toparlanma
    expect(hayroFrame(p!, 5.5)).toBe('kuyrukA_5');
    expect(hayroPose(p, {}, 4.9 + HAYRO_ATK.ladle.end / 1000 + 0.01)).toBeNull();
    expect(hayroPose(null, {}, 9)).toBeNull();
  });

  it('kepçe sürerken tepsinin sayacı bekler, pozu da; bitince kaldığı yerden sürer', () => {
    const atk = { t: { tray: 0.3 }, busy: 'ladle', zone: {} },
      p = hayroPose({ id: 'tray', at: 2.7 }, hayroLive(atk, 0.55, false), 3);
    expect(p?.id).toBe('ladle');
    expect(hayroPose(p, { tray: 0.3 }, 3.6)?.id).toBe('ladle'); // vuruş karesi
    const q = hayroPose(p, { tray: 0.3 }, 3.75);
    expect(q?.id).toBe('tray');
    expect(hayroFrame(q!, 3.75)).toBe('kuyrukT_2'); // 300 ms
  });

  it('iki uyarı birden: önce vuracak oynar; bilinmeyen kimlik yürüyüşü bozmaz', () => {
    expect(hayroPose(null, { portion: 0.1, tray: 0.1 }, 3)?.id).toBe('tray');
    expect(hayroPose({ id: 'portion', at: 2.5 }, { portion: 0.5, tray: 0.1 }, 3)?.id).toBe('portion');
    expect(hayroPose(null, { grades: 0.2 }, 1)).toBeNull();
  });

  it('saldırı durumundan süren uyarılar: kepçe wind, porsiyon alanı, tepsi/çağrı sayacı', () => {
    const L = hayroLive(
      { t: { tray: 0.2, ladle: 5, lead: 0.5 }, busy: 'ladle', zone: { portion: { t: 0.3 } } },
      0.45,
      true,
    );
    expect(L.ladle).toBeCloseTo(0.15);
    expect(L.portion).toBe(0.3);
    expect(L.tray).toBeUndefined(); // kepçe sürerken bekler
    expect(hayroLive({ t: { tray: 0.2 }, zone: {} }, 0, false).tray).toBeCloseTo(0.4);
    expect(L.lead).toBeCloseTo(0.1);
    expect(hayroLive({ t: { tray: 3, ladle: 0, lead: 0.5 }, zone: {} }, 0, false)).toEqual({});
  });
});
