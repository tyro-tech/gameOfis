import { describe, expect, it, vi } from 'vitest';

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false, getPlatform: () => 'web' },
}));
const { quitApp, quitPlan } = await import('./quit');

describe('ÇIKIŞ planı (T6)', () => {
  it('iOS her zaman veda kartı (yerel ya da tarayıcı)', () => {
    expect(quitPlan({ native: true, platform: 'ios', exitApp: () => {} })).toBe('farewell');
    expect(quitPlan({ native: false, platform: 'ios', closeWindow: () => {} })).toBe('farewell');
  });
  it('Android yerel: App eklentisi varsa çıkış, yoksa veda kartı', () => {
    expect(quitPlan({ native: true, platform: 'android', exitApp: () => {} })).toBe('native-exit');
    expect(quitPlan({ native: true, platform: 'android' })).toBe('farewell');
  });
  it('web/PC: pencere kapatma denenir', () => {
    expect(quitPlan({ native: false, platform: 'web', closeWindow: () => {} })).toBe('window-close');
    expect(quitPlan({ native: false, platform: 'web' })).toBe('farewell');
  });
});

describe('quitApp', () => {
  it('Android: exitApp çağrılır, reddedilen söz yutulur', async () => {
    const exitApp = vi.fn(() => Promise.reject(new Error('yok')));
    expect(quitApp({ native: true, platform: 'android', exitApp })).toBe('exited');
    expect(exitApp).toHaveBeenCalledOnce();
    await Promise.resolve();
  });
  it('tarayıcı pencereyi kapatmazsa veda kartı', () => {
    const closeWindow = vi.fn();
    expect(quitApp({ native: false, platform: 'web', closeWindow, closed: () => false })).toBe('farewell');
    expect(closeWindow).toHaveBeenCalledOnce();
  });
  it('pencere kapandıysa çıkıldı', () => {
    expect(quitApp({ native: false, platform: 'web', closeWindow: () => {}, closed: () => true })).toBe(
      'exited',
    );
  });
  it('platform hatası oyuncuyu takmaz: veda kartı', () => {
    const closeWindow = () => {
      throw new Error('izin yok');
    };
    expect(quitApp({ native: false, platform: 'web', closeWindow })).toBe('farewell');
  });
  it('iOS: hiçbir şey çağrılmaz', () => {
    const exitApp = vi.fn(),
      closeWindow = vi.fn();
    expect(quitApp({ native: true, platform: 'ios', exitApp, closeWindow })).toBe('farewell');
    expect(exitApp).not.toHaveBeenCalled();
    expect(closeWindow).not.toHaveBeenCalled();
  });
});
