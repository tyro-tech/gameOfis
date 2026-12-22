import { describe, expect, it } from 'vitest';
import BOSS_ATK from '../data/boss-attacks.json';
import { IK_ANIMS, IK_ATK, IK_FOOT, IK_FRAMES, IK_SIZE, ikFrame, ikLive, ikPose, ikTip } from './ik-art';
import type { BossPose } from './boss-pose';

const names = Object.keys(IK_FRAMES);
const cache: Record<string, ReturnType<typeof read>> = {};
function read(n: string) {
  const p = IK_FRAMES[n](),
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
}
const shot = (n: string) => (cache[n] ??= read(n));

describe('İK v2 kareleri (art/ik-art.ts)', () => {
  it('yürüyüş 8, konuşarak 8, not 7, bant 10, çağırma 7; adlar <anim>_<i>', () => {
    expect(Object.fromEntries(Object.entries(IK_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      ik: 8,
      ikA: 8,
      ikN: 7,
      ikB: 10,
      ikM: 7,
    });
    expect(names).toEqual(
      Object.entries(IK_ANIMS).flatMap(([k, a]) => Array.from({ length: a.n }, (_, i) => `${k}_${i}`)),
    );
  });

  it('72×72; kare kenarında yalnız dış çizgi (figür kesilmez), yarı saydam piksel yok', () => {
    for (const n of names) {
      const p = shot(n);
      expect([p.w, p.h], n).toEqual([IK_SIZE, IK_SIZE]);
      for (let k = 0; k < IK_SIZE; k++)
        for (const c of [p.at(k, 0), p.at(k, IK_SIZE - 1), p.at(0, k), p.at(IK_SIZE - 1, k)])
          expect([null, '#15171c'], `${n} ${k}`).toContain(c);
      for (let i = 3; i < p.d.length; i += 4)
        if (p.d[i] !== 0 && p.d[i] !== 255) throw new Error(`${n} alfa`);
    }
  });

  it('ayak tabanı her karede y=58 (Mute Bey v2 ile aynı dünya yeri)', () => {
    expect(IK_FOOT - IK_SIZE / 2).toBe(22);
    for (const n of names) {
      const p = shot(n);
      expect(
        Array.from({ length: p.w }, (_, x) => p.at(x, IK_FOOT)),
        n,
      ).toContain('#0b0709');
    }
  });

  it('kalem ucu: not uyarısı boyunca uç pikselinin çevresinde kırmızı var (nişan yıldızı uca oturur)', () => {
    const red = ['#bf2440', '#e83a54', '#ff7a80', '#ffd3c8'];
    for (const n of ['ik_0', 'ikN_0', 'ikN_1', 'ikN_2']) {
      const [x, y] = ikTip(n)!,
        p = shot(n),
        near = [-1, 0, 1].flatMap((b) => [-1, 0, 1].map((a) => p.at(x + a, y + b)));
      expect(
        near.some((c) => red.includes(c ?? '')),
        n,
      ).toBe(true);
    }
    expect(ikTip('can_0')).toBeNull();
  });

  it('saldırılar siluetten ayırt edilir (bekleyiş ve vuruşta örtüşme < %80)', () => {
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
      ['ikN_2', 'ikB_4', 'ikM_2'],
      ['ikN_4', 'ikB_7', 'ikM_4'],
    ])
      for (const [a, b] of [
        [0, 1],
        [0, 2],
        [1, 2],
      ])
        expect(iou(set[a], set[b]), `${set[a]} / ${set[b]}`).toBeLessThan(0.8);
  });
});

describe('İK saldırı çizelgesi', () => {
  const tele = (id: string) =>
    id === 'minions' ? BOSS_ATK.minions.can.tele : BOSS_ATK.bosses.can.find((d) => d.id === id)!.tele;

  it('her saldırı (+ maiyet çağırma) çizelgede; uyarı süresi veriyle aynı, vuruş karesi tam uyarı bitince', () => {
    expect(Object.keys(IK_ATK)).toEqual([...BOSS_ATK.bosses.can.map((d) => d.id), 'minions']);
    for (const [id, a] of Object.entries(IK_ATK)) {
      expect(a.tele, id).toBe(tele(id));
      expect(a.end, id).toBeGreaterThan(a.tele);
      expect(a.keys[0][0], id).toBe(0);
      a.keys.forEach(([t, f], i) => {
        expect(IK_FRAMES[f], f).toBeTruthy();
        if (i) expect(t, f).toBeGreaterThan(a.keys[i - 1][0]);
        expect(t, f).toBeLessThan(a.end);
      });
      const p: BossPose = { id, at: 10 };
      expect(ikFrame(p, 10 + a.tele / 1000), id).toBe(a.hit);
      expect(ikFrame(p, 10 + (a.tele - 17) / 1000), id).not.toBe(a.hit);
    }
  });

  it('uyarı → vuruş → toparlanma → yürüyüş (null)', () => {
    let p = ikPose(null, { grades: 0.1 }, 5);
    expect(p).toEqual({ id: 'grades', at: 4.9 });
    p = ikPose(p, {}, 5.5);
    expect(ikFrame(p!, 5.5)).toBe('ikN_4');
    expect(ikPose(p, {}, 4.9 + IK_ATK.grades.end / 1000 + 0.01)).toBeNull();
    expect(ikPose(null, { baska: 0.2 }, 9)).toBeNull();
  });

  it('üst üste binen uyarılar: önce vuracak oynar, vuruş karesi görünür, öteki kendi anından sürer', () => {
    // bant 0,5 sn'dir uyarıda, not yeni başladı (0,6 sn sonra vurur): not oynar
    let p = ikPose({ id: 'band', at: 2 }, { band: 0.5, grades: 0.02 }, 2.5);
    expect(p?.id).toBe('grades');
    // not vurdu, bant sürüyor: vuruş karesi bir an kalır
    p = ikPose(p, { band: 1.1 }, 3.1);
    expect(ikFrame(p!, 3.1)).toBe('ikN_4');
    p = ikPose(p, { band: 1.3 }, 3.3);
    expect(p?.id).toBe('band');
    expect(p!.at).toBeCloseTo(2);
    expect(ikFrame(p!, 3.5)).toBe('ikB_7');
  });

  it('ikLive: sayaç uyarı süresinin altına inince; bant yalnız İK bandı ve vurmadan önce', () => {
    expect(ikLive({ lead: 1, grades: 2, minions: 4 }, [])).toEqual({});
    expect(ikLive({ grades: 0.25 }, [{ src: 'mute', t: 1 }]).grades).toBeCloseTo(0.35);
    expect(ikLive({}, [{ src: 'can', t: 0.4 }])).toEqual({ band: 0.4 });
    expect(ikLive({}, [{ src: 'can', t: 1.5, hit: true }])).toEqual({});
  });
});
