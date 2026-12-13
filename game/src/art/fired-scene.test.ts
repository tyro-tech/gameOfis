import { describe, expect, it } from 'vitest';
import type { Drawable } from './cutscenes.js';
import {
  ELEV_DUR,
  ELEV_H,
  ELEV_W,
  SHOCK_PINAR,
  SLAM_DUR,
  SLAM_H,
  SLAM_W,
  firedElevator,
  firedSlam,
  hourKey,
  firedText,
  textW,
  type FiredEnv,
} from './fired-scene';

/** Sahte 2D bağlam: çizim çağrılarının sayısal argümanları tam sayı mı, anında denetler (ilk hatayı tutar). */
function mockCtx() {
  let fills = 0,
    depth = 0,
    bad = '';
  const chk =
    (op: string) =>
    (...a: unknown[]) => {
      if (!bad && a.some((x) => typeof x === 'number' && !Number.isInteger(x)))
        bad = `${op}(${a.join(', ')})`;
    };
  const g = {
    fillStyle: '',
    globalAlpha: 1,
    fillRect: (...a: number[]) => {
      fills++;
      chk('fillRect')(...a);
    },
    drawImage: chk('drawImage'),
    translate: chk('translate'),
    scale: () => {},
    rect: chk('rect'),
    moveTo: chk('moveTo'),
    lineTo: chk('lineTo'),
    save: () => depth++,
    restore: () => depth--,
    beginPath: () => {},
    closePath: () => {},
    clip: () => {},
  };
  return {
    g: g as unknown as CanvasRenderingContext2D,
    fills: () => fills,
    depth: () => depth,
    bad: () => bad,
  };
}
const fr = (w: number, h: number) => ({ width: w, height: h }) as unknown as Drawable;
const hero = { idle: [fr(40, 34), fr(40, 34)], walk: [fr(40, 34), fr(40, 34), fr(40, 34)] };
const base: FiredEnv = {
  killer: [fr(56, 56), fr(56, 56)],
  hero,
  hour: 17,
};
const envs: [string, FiredEnv][] = [
  ['boss büstü', { ...base, bust: fr(64, 72), name: 'BEDO AI' }],
  ['düşman sprite', { ...base, killer: [fr(40, 34)], name: 'Plaza Zombisi', hour: 9 }],
  ['küçük ikon', { ...base, killer: [fr(16, 15), fr(16, 15)], hour: 13 }],
  ['kovan yok', { ...base, killer: [] }],
  ['başka persona', { ...base, heroId: 'mahmut' }],
  ['hareketi azalt', { ...base, reduce: true }],
  ['uzun ad', { ...base, name: 'Kilitçioğlu, Toplantı Sahibi…' }],
];

describe('fired-scene (T25b kovulma anı + asansör)', () => {
  for (const [name, env] of envs)
    for (const [fn, dur] of [
      ['slam', SLAM_DUR],
      ['elevator', ELEV_DUR],
    ] as const)
      it(`${fn}: ${name}, t = 0..son ve durak (T28b) hatasız, tam sayı koordinat`, () => {
        const steps = Math.round(dur * 30);
        // son pozda bekleme: sahne süresinden sonra da çizilir (slam yavaş akış, asansör döngü)
        for (let i = 0; i <= steps * 2; i++) {
          const t = (i / steps) * dur,
            m = mockCtx();
          (fn === 'slam' ? firedSlam : firedElevator)(m.g, t, env);
          expect(m.fills(), `${fn} t=${t}`).toBeGreaterThan(50);
          expect(m.depth(), 'save/restore dengeli').toBe(0);
          expect(m.bad(), `t=${t}`).toBe('');
        }
      });

  it('tuval boyutları tam sayı ve telefon dikeyine uygun', () => {
    expect([SLAM_W, SLAM_H, ELEV_W, ELEV_H].every(Number.isInteger)).toBe(true);
    expect(SLAM_H).toBeGreaterThan(SLAM_W);
  });

  it('Pınar şok yüzü dikdörtgen harita, lacivert kontur karakteri var', () => {
    expect(SHOCK_PINAR.every((r) => r.length === SHOCK_PINAR[0].length)).toBe(true);
    expect(SHOCK_PINAR.join('')).toContain('o');
  });

  it('saat anahtarı ve pixel başlık metni', () => {
    expect([hourKey(9), hourKey(12), hourKey(17)]).toEqual(['sabah', 'ogle', 'aksam']);
    expect(firedText('Bekle…')).toBe('Bekle...');
    expect(textW('AB')).toBe(7);
  });

  it('asansör kovanın baş noktasını döner (balon kuyruğu, T28b), tuval içinde', () => {
    for (const [name, env] of envs) {
      const h = firedElevator(mockCtx().g, ELEV_DUR, env);
      expect(Number.isInteger(h.x) && Number.isInteger(h.y), name).toBe(true);
      expect(h.x >= 0 && h.x <= ELEV_W && h.y >= 0 && h.y <= ELEV_H, name).toBe(true);
    }
  });
});
