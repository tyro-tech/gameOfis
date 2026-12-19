import { describe, expect, it } from 'vitest';
import { VS, vsPlan } from '../systems/encounter';
import { VS_SKIP_KEYS, vsSkipKey, vsSkipLabel } from './vs-skip';

describe('T30 VS geçişi', () => {
  it('Enter, Space, Esc geçer; tekrar ve hareket tuşları geçmez', () => {
    expect(VS_SKIP_KEYS).toEqual(['Enter', ' ', 'Escape']);
    for (const k of ['Enter', ' ', 'Escape']) expect(vsSkipKey(k)).toBe(true);
    for (const k of ['Enter', ' ', 'Escape']) expect(vsSkipKey(k, true)).toBe(false);
    for (const k of [
      'w',
      'a',
      's',
      'd',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'e',
      'p',
      'Tab',
      'k',
    ])
      expect(vsSkipKey(k)).toBe(false);
  });
  it('kilit ~0,4 sn: tuş ve dokunuş aynı anda açılır, kart kendiliğinden kapanmadan önce', () => {
    expect(VS.skipLock).toBe(400);
    for (const short of [false, true]) {
      const p = vsPlan('"Bugün kuru fasulye var!"', 'Okdir.', short);
      expect(p.keyArm).toBe(VS.skipLock);
      expect(p.arm).toBe(VS.skipLock);
      expect(p.keyArm).toBeLessThan(p.holdMs);
    }
  });
  it('etiket yalnız "Geç ▸ Dokun" / "Geç ▸ Enter"', () => {
    expect(vsSkipLabel(true)).toBe('Geç ▸ Dokun');
    expect(vsSkipLabel(false)).toBe('Geç ▸ Enter');
  });
});
