import { describe, expect, it } from 'vitest';
import BOSS_ATK from '../data/boss-attacks.json';
import {
  BEDO_ANIMS,
  BEDO_ATK,
  BEDO_EYES,
  BEDO_FOOT,
  BEDO_FRAMES,
  BEDO_PIVOT,
  BEDO_SIZE,
  bedoFrame,
  bedoLive,
  bedoPose,
} from './bedo-art';

const names = Object.keys(BEDO_FRAMES);
const cache = new Map<string, Uint8ClampedArray>();
const px = (n: string) => {
  if (!cache.has(n)) cache.set(n, BEDO_FRAMES[n]().pixels());
  return cache.get(n)!;
};
const at = (n: string, x: number, y: number) => {
  const d = px(n),
    i = (y * BEDO_SIZE + x) * 4;
  return d[i + 3]
    ? `#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`
    : null;
};

describe('BEDO AI v2 kareleri (art/bedo-art.ts)', () => {
  it('yürüyüşler 8, lazer 9, prompt/halka/çağırma 7, maiyet 5; adlar <anim>_<i>', () => {
    expect(Object.fromEntries(Object.entries(BEDO_ANIMS).map(([k, a]) => [k, a.n]))).toEqual({
      bedo: 8,
      bedoT: 8,
      bedoA: 8,
      bedoL: 9,
      bedoLA: 9,
      bedoP: 7,
      bedoR: 7,
      bedoC: 7,
      bedoCA: 7,
      bedoK: 5,
      bedoKA: 5,
    });
    expect(names).toEqual(
      Object.entries(BEDO_ANIMS).flatMap(([k, a]) => Array.from({ length: a.n }, (_, i) => `${k}_${i}`)),
    );
  });

  it('72×72; kenarda yalnız dış çizgi, yarı saydam piksel yok', () => {
    for (const n of names) {
      const d = px(n);
      expect(d.length, n).toBe(BEDO_SIZE * BEDO_SIZE * 4);
      const e = BEDO_SIZE - 1,
        bad: string[] = [];
      for (let k = 0; k <= e; k++)
        for (const [x, y] of [
          [k, 0],
          [k, e],
          [0, k],
          [e, k],
        ]) {
          const c = at(n, x, y);
          if (c && c !== '#15171c') bad.push(`${n} ${x},${y} ${c}`);
        }
      expect(bad).toEqual([]);
      for (let i = 3; i < d.length; i += 4) if (d[i] !== 0 && d[i] !== 255) throw new Error(`${n} alfa`);
    }
  });

  it('ayak hizası: taban çapanın 3 px üstünde (56×56 atlasında 50 / 53); altında yalnız gölge', () => {
    expect(BEDO_PIVOT - BEDO_FOOT).toBe(53 - 50);
    for (const n of names) {
      const y0 = n === 'bedoR_4' ? BEDO_FOOT - 1 : BEDO_FOOT; // patlarken iki ayak 1 px sıçrar
      expect(
        Array.from({ length: BEDO_SIZE }, (_, x) => at(n, x, y0)),
        n,
      ).toContain('#05060b');
      const low = new Set<string | null>();
      for (let y = BEDO_FOOT + 1; y < BEDO_SIZE; y++)
        for (let x = 0; x < BEDO_SIZE; x++) low.add(at(n, x, y));
      // çağırma vuruşunda yükleniyor halkası zeminde durur
      const ok = [
        null,
        '#15171c',
        '#1a1420',
        ...(/^bedoCA?_5$/.test(n) ? ['#2fd0ff', '#e8fcff', '#0a4562'] : []),
      ];
      for (const c of low) expect(ok, n).toContain(c);
    }
  });

  it('göz verisi: her karede iki yarık bandın içinde ve ışıkla dolu; yürüyüşte satır sabit (baş yerinde kalır)', () => {
    expect(Object.keys(BEDO_EYES)).toEqual(names);
    const light = (c: string | null) => !!c && !['#15171c', '#141826', '#0c0e19'].includes(c);
    for (const n of names) {
      const { slits, row, h } = BEDO_EYES[n];
      for (const [a, b] of slits) {
        let k = 0;
        for (let y = row; y < row + h; y++) for (let x = a; x <= b; x++) if (light(at(n, x, y))) k++;
        expect(k, `${n} ${a}`).toBeGreaterThan(1);
      }
      expect(slits[1][0], n).toBeGreaterThan(slits[0][1]);
    }
    expect(new Set([0, 1, 2, 3, 4, 5, 6, 7].map((i) => BEDO_EYES[`bedo_${i}`].row)).size).toBe(1);
  });

  it('öfke kırmızı yanar, sakin yürüyüşte kırmızı yok', () => {
    const red = (n: string) => {
      for (let y = 0; y < 40; y++)
        for (let x = 0; x < BEDO_SIZE; x++) if (at(n, x, y) === '#ff3b4e') return true;
      return false;
    };
    for (let i = 0; i < 8; i++) {
      expect(red(`bedoA_${i}`)).toBe(true);
      expect(red(`bedo_${i}`)).toBe(false);
    }
  });

  it('öfkede yüz aynı kalır: kaş düz, ağızda beyaz yok, ışık rengi verisi kırmızı', () => {
    for (const n of names) {
      const rage = /^bedo(A|LA|CA|KA|R)_/.test(n),
        { slits, row, h, col } = BEDO_EYES[n];
      expect(col.main, n).toBe(rage ? 0xff3b4e : 0x2fd0ff);
      if (!rage) continue;
      // ızgara gözün 5–12 satır altında, bandın altındaki yüz sütunlarında
      const x0 = slits[0][0];
      for (let y = row + h + 3; y < row + h + 11; y++)
        for (let x = x0; x < x0 + 10; x++)
          expect(['#ffffff', '#fff0ea'], `${n} ${x},${y}`).not.toContain(at(n, x, y));
    }
    // bant titrer: ardışık öfke karelerinde yarıkların dizilişi değişir
    const band = (n: string) => {
      const { slits, row, h } = BEDO_EYES[n];
      let o = '';
      for (let y = row - 1; y <= row + h; y++)
        for (let x = slits[0][0] - 1; x <= slits[1][1]; x++) o += at(n, x, y);
      return o;
    };
    expect(new Set([0, 1, 2].map((i) => band(`bedoA_${i}`))).size).toBe(3);
    expect(new Set([0, 1, 2].map((i) => band(`bedo_${i}`))).size).toBe(1);
  });

  it('saldırılar siluetten ayırt edilir (bekleyiş ve vuruş karelerinde örtüşme < %85)', () => {
    const mask = (n: string) => Array.from({ length: BEDO_SIZE ** 2 }, (_, i) => px(n)[i * 4 + 3] > 0);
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
      ['bedoL_4', 'bedoP_4', 'bedoR_2', 'bedoC_3', 'bedoK_1'],
      ['bedoL_6', 'bedoP_5', 'bedoR_4', 'bedoC_5', 'bedoK_3'],
    ])
      for (let i = 0; i < set.length; i++)
        for (let j = i + 1; j < set.length; j++)
          expect(iou(set[i], set[j]), `${set[i]} / ${set[j]}`).toBeLessThan(0.85);
  });
});

describe('BEDO AI saldırı çizelgesi', () => {
  const list = BOSS_ATK.bosses.bedo as { id: string; tele: number; beam?: number }[],
    tele = (id: string) =>
      id === 'minions' ? BOSS_ATK.minions.bedo.tele : list.find((d) => d.id === id)!.tele;

  it('verideki her saldırının pozu var; uyarı süreleri aynı; vuruş karesi tam uyarı bitince gelir', () => {
    expect(Object.keys(BEDO_ATK).sort()).toEqual([...list.map((d) => d.id), 'minions'].sort());
    for (const [id, a] of Object.entries(BEDO_ATK)) {
      expect(a.tele, id).toBe(tele(id));
      expect(a.keys[0][0], id).toBe(0);
      a.keys.forEach(([t, f], i) => {
        expect(BEDO_FRAMES[f], f).toBeTruthy();
        if (i) expect(t, f).toBeGreaterThan(a.keys[i - 1][0]);
        expect(t, f).toBeLessThan(a.end);
      });
      const p = { id, at: 10 };
      expect(bedoFrame(p, 10 + a.tele / 1000), id).toBe(a.hit);
      expect(bedoFrame(p, 10 + (a.tele - 17) / 1000), id).not.toBe(a.hit);
    }
  });

  it('lazer: ışın boyunca baş önde (vuruş kareleri), sonra toparlanır; öfkede kırmızı kopya', () => {
    const p = { id: 'laser', at: 0 },
      T = BEDO_ATK.laser.tele,
      beam = list.find((d) => d.id === 'laser')!.beam! * 1000;
    for (let t = T; t < T + beam; t += 50) expect(['bedoL_6', 'bedoL_7']).toContain(bedoFrame(p, t / 1000));
    expect(bedoFrame(p, (T + beam) / 1000)).toBe('bedoL_8');
    expect(bedoFrame(p, T / 1000, true)).toBe('bedoLA_6');
    expect(bedoFrame({ id: 'ring', at: 0 }, 0.6, true)).toBe('bedoR_4');
  });

  it('süren uyarılar: sayaç son `tele` ms içindeyse; öfke prompt ↔ halka; maiyet yalnız hazırken', () => {
    const t = { prompts: 0.2, ring: 0.2, minions: 3, lead: 0.5 };
    expect(bedoLive({ t }, { rage: false, lead: false })).toEqual({ prompts: expect.closeTo(0.4) });
    expect(bedoLive({ t }, { rage: true, lead: true })).toEqual({
      ring: expect.closeTo(0.4),
      lead: expect.closeTo(0.1),
    });
    expect(bedoLive({ t: {}, beam: { laser: { t: 1.2 } } }, { rage: false, lead: false })).toEqual({
      laser: 1.2,
    });
  });

  it('lazer öteki pozları keser; vuran poz toparlanır, kesilen uyarı düşer, sonra yürüyüş (null)', () => {
    expect(bedoPose({ id: 'prompts', at: 4.8 }, { prompts: 0.2, laser: 0.05 }, 5)?.id).toBe('laser');
    expect(bedoPose({ id: 'prompts', at: 4.8 }, {}, 5)).toBeNull();
    const p = bedoPose({ id: 'prompts', at: 5 }, {}, 5.7);
    expect(p?.id).toBe('prompts');
    expect(bedoFrame(p!, 5.7)).toBe('bedoP_5');
    expect(bedoPose(p, {}, 5 + BEDO_ATK.prompts.end / 1000 + 0.01)).toBeNull();
    expect(bedoPose(null, { minions: 0.1, prompts: 0.3 }, 1)?.id).toBe('prompts');
    expect(bedoPose(null, { bilinmeyen: 0.1 }, 1)).toBeNull();
  });
});
