import { describe, expect, it } from 'vitest';
import BOSS_ATK from '../data/boss-attacks.json';
import OT from '../data/overtime.json';
import {
  CEO_ANIMS,
  CEO_ATK,
  CEO_FOOT,
  CEO_FRAMES,
  CEO_PIVOT,
  CEO_SIZE,
  CEO_SKINS,
  ceoFrame,
  ceoLive,
  ceoPose,
} from './ceo-art';
import type { BossPose } from './boss-pose';

const S = CEO_SIZE,
  names = Object.keys(CEO_FRAMES),
  shots = new Map<string, Uint8ClampedArray>();
const px = (n: string) => {
  let d = shots.get(n);
  if (!d) shots.set(n, (d = CEO_FRAMES[n]().pixels()));
  return d;
};
const at = (n: string, x: number, y: number) => {
  const d = px(n),
    i = (y * S + x) * 4;
  return d[i + 3]
    ? `#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`
    : null;
};

describe('CEO v2 kareleri (art/ceo-art.ts)', () => {
  it('her kıyafette aynı set: yürüyüş 8, konuşma 8, saldırılar; adlar <kıyafet><ek>_<i>', () => {
    const want = { '': 8, A: 8, M: 7, R: 6, D: 10, G: 3, L: 7, Y: 8 };
    for (const skin of Object.keys(CEO_SKINS))
      for (const [s, n] of Object.entries(want)) {
        expect(CEO_ANIMS[skin + s].n, skin + s).toBe(n);
        for (let i = 0; i < n; i++) expect(CEO_FRAMES[`${skin}${s}_${i}`]).toBeTruthy();
      }
    expect(names).toHaveLength(Object.keys(CEO_SKINS).length * 57);
  });

  it('kıyafetler: CEO ve Fazla Mesai Yönetim Kurulu (overtime.json boardSkins)', () => {
    expect(Object.keys(CEO_SKINS)).toEqual(['gm', ...OT.tune.boardSkins]);
  });

  it('72×72; kenarda yalnız dış çizgi, yarı saydam piksel yok', () => {
    for (const n of names) {
      const d = px(n);
      expect(d.length, n).toBe(S * S * 4);
      for (let k = 0; k < S; k++)
        for (const c of [at(n, k, 0), at(n, k, S - 1), at(n, 0, k), at(n, S - 1, k)])
          expect([null, '#15171c'], n).toContain(c);
      for (let i = 3; i < d.length; i += 4) if (d[i] !== 0 && d[i] !== 255) throw new Error(`${n} alfa`);
    }
  });

  it('ayak tabanı y=65, kare çapası ayakta; altında yalnız gölge', () => {
    expect(CEO_PIVOT).toEqual([0.5, CEO_FOOT / S]);
    for (const n of names.filter((q) => q.startsWith('gm') && !q.startsWith('gmk') && !q.includes('G_'))) {
      const sole = Array.from({ length: S }, (_, x) => at(n, x, CEO_FOOT));
      // frende topuk üstünde: düz taban çizgisi yok, ayak yine yerde
      expect(
        sole.some((c) => c && c !== '#1a1420' && c !== '#15171c'),
        n,
      ).toBe(true);
      for (let y = CEO_FOOT + 1; y < S; y++)
        for (let x = 0; x < S; x++)
          expect(
            [null, '#15171c', '#1a1420', ...(/^gmL_[45]$/.test(n) ? ['#ffffff', '#ff7b81'] : [])], // yerdeki halka
            n,
          ).toContain(at(n, x, y));
    }
  });

  it('beş saldırı siluetten ayırt edilir (hazırlık ve vuruş karelerinde örtüşme < %80)', () => {
    const mask = (n: string) => Array.from({ length: S * S }, (_, i) => px(n)[i * 4 + 3] > 0);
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
      ['gmM_2', 'gmR_2', 'gmD_3', 'gmL_2', 'gmY_2'],
      ['gmM_4', 'gmR_3', 'gmD_4', 'gmL_4', 'gmY_5'],
    ])
      set.forEach((a, i) =>
        set.slice(i + 1).forEach((b) => expect(iou(a, b), `${a} / ${b}`).toBeLessThan(0.8)),
      );
  });
});

describe('CEO saldırı çizelgesi', () => {
  const list = BOSS_ATK.bosses.gm;

  it('uyarı süreleri boss-attacks.json ile aynı; vuruş karesi tam uyarı bitince gelir', () => {
    expect(Object.keys(CEO_ATK).sort()).toEqual([...list.map((d) => d.id), 'minions'].sort());
    for (const [id, a] of Object.entries(CEO_ATK)) {
      const d = list.find((q) => q.id === id);
      expect(a.tele, id).toBe(d ? d.tele : BOSS_ATK.minions.gm.tele);
      expect(a.end, id).toBeGreaterThan(a.tele + (a.dash ?? 0));
      expect(a.keys[0][0], id).toBe(0);
      a.keys.forEach(([t, f], i) => {
        expect(CEO_FRAMES[`gm${f}`], f).toBeTruthy();
        if (i) expect(t, f).toBeGreaterThan(a.keys[i - 1][0]);
        expect(t, f).toBeLessThan(a.end);
      });
      const p: BossPose = { id, at: 10 };
      expect(ceoFrame(p, 10 + a.tele / 1000), id).toBe(`gm${a.hit}`);
      expect(ceoFrame(p, 10 + (a.tele - 17) / 1000), id).not.toBe(`gm${a.hit}`);
    }
  });

  it('atılma: koşu kareleri dash süresince, bitince fren', () => {
    const d = list.find((q) => q.id === 'dash')!,
      a = CEO_ATK.dash,
      p: BossPose = { id: 'dash', at: 0 };
    expect(a.dash).toBe(d.dash! * 1000);
    for (let ms = a.tele; ms < a.tele + a.dash!; ms += 10)
      expect(ceoFrame(p, ms / 1000)).toMatch(/^gmD_[4-7]$/);
    expect(ceoFrame(p, (a.tele + a.dash!) / 1000, 'gmk2')).toBe('gmk2D_8');
  });

  it('ceoLive: sayaçtan geçen süre; atılmada hazırlık ve koşu tek saat', () => {
    expect(ceoLive({ atk: { t: { mail: 0.2, minions: 3, dash: 1 } } }).mail).toBeCloseTo(0.4);
    expect(ceoLive({ atk: { t: { mail: 2, minions: 3 } } })).toEqual({});
    expect(ceoLive({ atk: { t: { ring: 0.3 } } }, () => false)).toEqual({});
    expect(ceoLive({ atk: { t: {}, busy: 'dash' }, wind: 0.5, dash: 0 }).dash).toBeCloseTo(0.3);
    expect(ceoLive({ atk: { t: {}, busy: 'dash' }, wind: 0, dash: 0.6 }).dash).toBeCloseTo(0.8);
    expect(ceoLive({ atk: { t: {}, busy: 'dash' }, wind: 0, dash: 0.1 }).dash).toBeCloseTo(1.3);
    expect(ceoLive({})).toEqual({});
  });

  it('poz: önce vuracak oynar, vuruştan sonra toparlanır, koşu her pozu keser, sonra yürüyüş (null)', () => {
    let p = ceoPose(null, { mail: 0.1 }, 5);
    expect(p?.at).toBeCloseTo(4.9);
    p = ceoPose(p, { mail: 0.3, minions: 0.3 }, 5.2);
    expect(p?.id).toBe('mail');
    expect(ceoPose(p, { mail: 0.3, dash: 0 }, 5.2)?.id).toBe('mail');
    expect(ceoPose(p, { mail: 0.3, dash: 0.9 }, 5.2)?.id).toBe('dash'); // koşuyor
    p = ceoPose(p, {}, 5.5);
    expect(ceoFrame(p!, 5.5)).toBe('gmM_4');
    expect(ceoPose(p, {}, 4.9 + CEO_ATK.mail.end / 1000 + 0.01)).toBeNull();
    // ilk seçim önce vuracak olan; bilinmeyen kimlik yürüyüşü bozmaz
    expect(ceoPose(null, { mail: 0.1, minions: 0.7 }, 3)?.id).toBe('minions');
    expect(ceoPose(null, { baska: 0.2 }, 1)).toBeNull();
  });
});
