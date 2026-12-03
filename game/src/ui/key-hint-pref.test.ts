import { describe, expect, it } from 'vitest';
import {
  KEY_HINT_DEFAULT,
  KEY_HINT_LABEL,
  KEY_HINT_RUNS,
  keyHintsShown,
  parseKeyHintMode,
  stepKeyHintMode,
} from './key-hint-pref';

describe('tuş ipuçları tercihi', () => {
  it('varsayılan bugünkü kural: İlk 3 mesai', () => {
    expect(KEY_HINT_DEFAULT).toBe('first3');
    expect(parseKeyHintMode(null)).toBe('first3');
    expect(parseKeyHintMode('saçma')).toBe('first3');
    expect(parseKeyHintMode('off')).toBe('off');
    expect(KEY_HINT_LABEL.first3).toBe('İlk 3 mesai');
  });
  it('İlk 3 mesai: oyun içinde 3 mesai, menüde hep', () => {
    expect(KEY_HINT_RUNS).toBe(3);
    expect(keyHintsShown('first3', 'hud', 0)).toBe(true);
    expect(keyHintsShown('first3', 'hud', 2)).toBe(true);
    expect(keyHintsShown('first3', 'hud', 3)).toBe(false);
    expect(keyHintsShown('first3', 'hud', NaN)).toBe(true);
    expect(keyHintsShown('first3', 'menu', 50)).toBe(true);
  });
  it('Hep / Kapalı her yerde', () => {
    expect(keyHintsShown('always', 'hud', 99)).toBe(true);
    expect(keyHintsShown('off', 'hud', 0)).toBe(false);
    expect(keyHintsShown('off', 'menu', 0)).toBe(false);
  });
  it('◀ ▶ uçlarda durur', () => {
    expect(stepKeyHintMode('always', -1)).toBe('always');
    expect(stepKeyHintMode('always', 1)).toBe('first3');
    expect(stepKeyHintMode('first3', 1)).toBe('off');
    expect(stepKeyHintMode('off', 1)).toBe('off');
  });
});
