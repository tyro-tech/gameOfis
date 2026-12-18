import { describe, expect, it } from 'vitest';
import { ED } from '../data';
import type { Enemy } from '../scenes/GameScene';
import { DASH_CALM_GLOW, dashGlow } from './dasher-fx';
import { newDash } from './dasher';

const type = Object.keys(ED).find((k) => ED[k]?.dash) ?? '';
const mk = (st: 'walk' | 'tele' | 'dash' | 'tired', t: number) =>
  ({ type, dsh: { ...newDash(), st, t } }) as unknown as Enemy;

describe('dasher uyarı parlaması', () => {
  it('veri var', () => expect(type).not.toBe(''));
  it('varsayılan: uyarıda yanıp söner (açık ve kapalı kare birlikte görülür)', () => {
    const seen = new Set<number | null>();
    for (let i = 0; i < 40; i++) seen.add(dashGlow(mk('tele', i / 60)));
    expect(seen.size).toBeGreaterThan(1);
    expect(seen.has(null)).toBe(true);
  });
  it('yanıp sönmeyi azalt: uyarı boyunca sabit, uyarı dışında yok', () => {
    for (let i = 0; i < 40; i++) expect(dashGlow(mk('tele', i / 60), true)).toBe(DASH_CALM_GLOW);
    expect(dashGlow(mk('walk', 0), true)).toBeNull();
    expect(dashGlow(mk('dash', 0), true)).toBeNull();
  });
});
