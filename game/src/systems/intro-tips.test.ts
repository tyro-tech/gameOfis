import { describe, expect, it } from 'vitest';
import { BOSS_ATK } from '../data';
import { INTRO_TIP_MAX, bossAtkTips, introTips } from './intro-tips';

describe('intro-tips (T21: boss ipucu giriş kartında)', () => {
  it('saldırı ipuçları veriden: Bedo ve CEO halka, Hayro kepçe; ipucusuz boss boş', () => {
    expect(bossAtkTips('bedo')).toContain('bossRing');
    expect(bossAtkTips('gm')).toContain('bossRing');
    expect(bossAtkTips('kuyruk')).toContain('kepce');
    expect(bossAtkTips('yok-boyle-boss')).toEqual([]);
  });

  it('önce saldırı ipucu, sonra gündem maddesi; görülmüş atlanır; kısa VS hiç', () => {
    expect(introTips({ type: 'bedo', mod: true })).toEqual(['bossRing', 'bossmod']);
    expect(introTips({ type: 'bedo', mod: false })).toEqual(['bossRing']);
    expect(introTips({ type: 'bedo', mod: true, seen: ['bossmod'] })).toEqual(['bossRing']);
    expect(introTips({ type: 'bedo', mod: true, seen: ['bossRing'] })).toEqual(['bossmod']);
    expect(introTips({ type: 'bedo', mod: true, seen: ['bossmod', 'bossRing'] })).toEqual([]);
    expect(introTips({ type: 'bedo', mod: true, short: true })).toEqual([]);
  });

  it('en çok INTRO_TIP_MAX satır; bilinmeyen tip kimliği atlanır', () => {
    const data = {
      ...BOSS_ATK,
      bosses: {
        x: [
          { ...BOSS_ATK.bosses.bedo[2], id: 'a', tip: 'bossRing' },
          { ...BOSS_ATK.bosses.bedo[2], id: 'b', tip: 'kepce' },
          { ...BOSS_ATK.bosses.bedo[2], id: 'c', tip: 'boyle-ipucu-yok' },
        ],
      },
    } as typeof BOSS_ATK;
    expect(bossAtkTips('x', data)).toEqual(['bossRing', 'kepce']);
    expect(introTips({ type: 'x', mod: true }, data)).toHaveLength(INTRO_TIP_MAX);
  });
});
