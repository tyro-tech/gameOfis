import { describe, expect, it } from 'vitest';
import BOSS_ATK from '../data/boss-attacks.json';
import {
  MUTE_ANIMS,
  MUTE_ATK,
  MUTE_FOOT,
  MUTE_FRAMES,
  MUTE_SIZE,
  muteFrame,
  mutePose,
  type MutePose,
} from './mute-art';

const names = Object.keys(MUTE_FRAMES);
const shot = (n: string) => {
  const p = MUTE_FRAMES[n](),
    d = p.pixels();
  return {
    ...p,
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

describe('Mute Bey v2 kareleri (art/mute-art.ts)', () => {
  it('yürüyüş 8, konuşarak yürüyüş 8, davet 7, paylaşım 9, sessize 8, davet kartı 6; adlar <anim>_<i>', () => {
    expect(Object.fromEntries(Object.entries(MUTE_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      mute: 8,
      muteA: 8,
      muteD: 7,
      muteP: 9,
      muteS: 8,
      invite: 6,
    });
    expect(names).toEqual(
      Object.entries(MUTE_ANIMS).flatMap(([k, a]) => Array.from({ length: a.n }, (_, i) => `${k}_${i}`)),
    );
  });

  it('boss 72×72, maiyet 20×20; kenarda yalnız dış çizgi, yarı saydam piksel yok', () => {
    for (const n of names) {
      const p = shot(n),
        want = n.startsWith('invite') ? 20 : MUTE_SIZE;
      expect([p.w, p.h], n).toEqual([want, want]);
      for (let k = 0; k < want; k++)
        for (const c of [p.at(k, 0), p.at(k, want - 1), p.at(0, k), p.at(want - 1, k)])
          expect([null, '#15171c'], n).toContain(c);
      for (let i = 3; i < p.d.length; i += 4)
        if (p.d[i] !== 0 && p.d[i] !== 255) throw new Error(`${n} alfa`);
    }
  });

  it('ayak tabanı her karede y=58 (sprite ortasından 22 px: 56×56 karedeki y=50 ile aynı dünya yeri)', () => {
    expect(MUTE_FOOT - MUTE_SIZE / 2).toBe(50 - 56 / 2);
    for (const n of names.filter((q) => !q.startsWith('invite'))) {
      const p = shot(n),
        // muteP_2: dizüstünü kaldırırken iki ayak 1 px sıçrar
        y0 = n === 'muteP_2' ? MUTE_FOOT - 1 : MUTE_FOOT,
        sole = Array.from({ length: p.w }, (_, x) => p.at(x, y0));
      expect(sole, n).toContain('#0b0709');
      for (let y = MUTE_FOOT + 1; y < p.h; y++)
        for (let x = 0; x < p.w; x++) expect([null, '#15171c', '#1a1420'], n).toContain(p.at(x, y));
    }
  });

  it('kayıt noktası yürüyüşte yanıp söner', () => {
    const red = (n: string) => {
      const p = shot(n);
      // cep çevresi (ekrandaki kırmızılar değil)
      for (let y = 30; y < 44; y++) for (let x = 20; x < 36; x++) if (p.at(x, y) === '#ff3b4a') return true;
      return false;
    };
    expect(red('mute_0')).toBe(true);
    expect(red('mute_4')).toBe(false);
  });

  it('üç saldırı siluetten ayırt edilir (bekleyiş ve vuruş karelerinde örtüşme < %80)', () => {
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
      ['muteD_3', 'muteP_4', 'muteS_2'],
      ['muteD_4', 'muteP_6', 'muteS_5'],
    ])
      for (const [a, b] of [
        [0, 1],
        [0, 2],
        [1, 2],
      ])
        expect(iou(set[a], set[b]), `${set[a]} / ${set[b]}`).toBeLessThan(0.8);
  });
});

describe('Mute Bey saldırı çizelgesi', () => {
  it('uyarı süreleri boss-attacks.json ile aynı; vuruş karesi tam uyarı bitince gelir', () => {
    const list = BOSS_ATK.bosses.mute;
    expect(Object.keys(MUTE_ATK)).toEqual(
      list.filter((d) => d.shape === 'zone' || d.shape === 'band').map((d) => d.id),
    );
    for (const [id, a] of Object.entries(MUTE_ATK)) {
      expect(a.tele, id).toBe(list.find((d) => d.id === id)!.tele);
      expect(a.end, id).toBeGreaterThan(a.tele);
      expect(a.keys[0][0], id).toBe(0);
      a.keys.forEach(([t, f], i) => {
        expect(MUTE_FRAMES[f], f).toBeTruthy();
        if (i) expect(t, f).toBeGreaterThan(a.keys[i - 1][0]);
        expect(t, f).toBeLessThan(a.end);
      });
      const p: MutePose = { id, at: 10 };
      expect(muteFrame(p, 10 + a.tele / 1000), id).toBe(a.hit);
      expect(muteFrame(p, 10 + (a.tele - 17) / 1000), id).not.toBe(a.hit);
    }
  });

  it('uyarı sürerken poz tutulur, vuruştan sonra toparlanır, sonra yürüyüş (null)', () => {
    let p = mutePose(null, { davet: 0.1 }, 5);
    expect(p).toEqual({ id: 'davet', at: 4.9 });
    p = mutePose(p, {}, 5.9); // alan kalktı (vurdu): toparlanma
    expect(p?.id).toBe('davet');
    expect(muteFrame(p!, 5.9)).toBe('muteD_5');
    expect(mutePose(p, {}, 4.9 + MUTE_ATK.davet.end / 1000 + 0.01)).toBeNull();
    expect(mutePose(null, {}, 9)).toBeNull();
  });

  it('iki uyarı birden: süren kalır, biter bitmez öteki kendi anından; ilk seçim önce vuracak olan', () => {
    expect(mutePose(null, { paylas: 0.2, sessize: 0.1 }, 3)?.id).toBe('sessize');
    const p = mutePose({ id: 'paylas', at: 2 }, { paylas: 1.2, sessize: 0.5 }, 3.2);
    expect(p?.id).toBe('paylas');
    const q = mutePose(p, { sessize: 0.7 }, 3.4);
    expect(q?.id).toBe('sessize');
    expect(q!.at).toBeCloseTo(2.7);
  });

  it('bilinmeyen saldırı kimliği yürüyüşü bozmaz', () => {
    expect(mutePose(null, { lead: 0.2 }, 1)).toBeNull();
  });
});
