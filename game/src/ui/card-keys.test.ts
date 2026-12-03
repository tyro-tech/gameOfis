import { describe, expect, it } from 'vitest';
import { CARD_KEYS, MOVE_KEYS, cardKey } from './card-keys';

describe('terfi ekranı tuşları (FK2)', () => {
  it('Atla K; S artık hiçbir şey yapmaz', () => {
    expect(CARD_KEYS.skip).toBe('K');
    expect(cardKey('k')).toEqual({ act: 'skip' });
    expect(cardKey('K')).toEqual({ act: 'skip' });
    expect(cardKey('s')).toBeNull();
    expect(cardKey('S')).toBeNull();
  });
  it('hareket tuşları (WASD + oklar) hiçbir eyleme bağlı değil', () => {
    for (const k of MOVE_KEYS) expect(cardKey(k), k).toBeNull();
    for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'W', 'A', 'D'])
      expect(cardKey(k), k).toBeNull();
    const caps = Object.values(CARD_KEYS).map((c) => c.toLowerCase());
    for (const k of MOVE_KEYS) expect(caps).not.toContain(k);
  });
  it('eylem tuşları tekil; Backspace/Esc (geri) eylem değil', () => {
    const caps = Object.values(CARD_KEYS);
    expect(new Set(caps).size).toBe(caps.length);
    expect(cardKey('Backspace')).toBeNull();
    expect(cardKey('Escape')).toBeNull();
  });
  it('R / X / I ve 1–9', () => {
    expect(cardKey('r')).toEqual({ act: 'reroll' });
    expect(cardKey('x')).toEqual({ act: 'kapsam' });
    expect(cardKey('i')).toEqual({ act: 'detail' });
    expect(cardKey('1')).toEqual({ pick: 0 });
    expect(cardKey('9')).toEqual({ pick: 8 });
    expect(cardKey('0')).toBeNull();
  });
});
