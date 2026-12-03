import { describe, expect, it, vi } from 'vitest';

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => false } }));
const { isFullscreenKey } = await import('./fullscreen');

const k = (
  code: string,
  m: Partial<Record<'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey', boolean>> = {},
) => ({
  code,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  ...m,
});

describe('tam ekran kısayolları', () => {
  it('F, F11 ve Alt+Enter', () => {
    expect(isFullscreenKey(k('KeyF'))).toBe(true);
    expect(isFullscreenKey(k('F11'))).toBe(true);
    expect(isFullscreenKey(k('Enter', { altKey: true }))).toBe(true);
    expect(isFullscreenKey(k('NumpadEnter', { altKey: true }))).toBe(true);
  });
  it('düz Enter, Ctrl/Cmd kombinasyonları ve diğer tuşlar değil', () => {
    expect(isFullscreenKey(k('Enter'))).toBe(false);
    expect(isFullscreenKey(k('KeyF', { ctrlKey: true }))).toBe(false);
    expect(isFullscreenKey(k('KeyF', { metaKey: true }))).toBe(false);
    expect(isFullscreenKey(k('KeyF', { altKey: true }))).toBe(false);
    expect(isFullscreenKey(k('Enter', { altKey: true, ctrlKey: true }))).toBe(false);
    expect(isFullscreenKey(k('Enter', { altKey: true, shiftKey: true }))).toBe(false);
    expect(isFullscreenKey(k('KeyE'))).toBe(false);
    expect(isFullscreenKey(k('F12'))).toBe(false);
  });
});
