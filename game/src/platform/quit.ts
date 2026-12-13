import { Capacitor } from '@capacitor/core';

/**
 * Oyundan çık (T6, Cenk 2026-12-13: "start, option ve quit butonları olmalı ofiş plazada"). Platform farkı yalnız
 * burada (ADR 0014):
 * - Capacitor Android: `App.exitApp()`. `@capacitor/app` paketi projede yok (eklenmedi); yerel tarafta App eklentisi
 *   kayıtlıysa `Capacitor.Plugins.App` üzerinden çağrılır, yoksa veda kartı.
 * - iOS (yerel ya da ana ekran/Safari): Apple programla kapanmayı reddeder (App Store 2.5.x) → veda kartı.
 * - Web/PC: `window.close()` denenir; tarayıcı yalnız betiğin açtığı pencereyi kapatır, kapanmadıysa veda kartı.
 * Karar saf (`quitPlan`, Vitest'li); `quitApp` çalıştırır ve sonucu döndürür. Kayıt çağıran sahnenin işi.
 */
export type QuitPlan = 'native-exit' | 'window-close' | 'farewell';
export type QuitResult = 'exited' | 'farewell';

export interface QuitEnv {
  /** Capacitor yerel kabuğu mu */
  native: boolean;
  /** 'ios' | 'android' | 'web' (Capacitor.getPlatform) */
  platform: string;
  /** yerel App eklentisinin çıkışı (varsa) */
  exitApp?: () => unknown;
  /** tarayıcı penceresini kapat (varsa) */
  closeWindow?: () => void;
  /** pencere kapandı mı (close sonrası) */
  closed?: () => boolean;
}

/** Hangi çıkış denenir. */
export function quitPlan(env: QuitEnv): QuitPlan {
  if (env.platform === 'ios') return 'farewell';
  if (env.native) return env.platform === 'android' && env.exitApp ? 'native-exit' : 'farewell';
  return env.closeWindow ? 'window-close' : 'farewell';
}

/** Planı uygula: uygulama/pencere kapandıysa 'exited', kapanamadıysa 'farewell' (çağıran veda kartını gösterir). */
export function quitApp(env: QuitEnv = quitEnv()): QuitResult {
  const plan = quitPlan(env);
  try {
    if (plan === 'native-exit') {
      const r = env.exitApp?.();
      // eşzamansız reddi yut: kart zaten gösterilmez, uygulama kapanmazsa oyuncu menüde kalır
      if (r && typeof (r as Promise<unknown>).catch === 'function')
        void (r as Promise<unknown>).catch(() => {});
      return 'exited';
    }
    if (plan === 'window-close') {
      env.closeWindow?.();
      return env.closed?.() ? 'exited' : 'farewell';
    }
  } catch {
    // eklenti/pencere hatası: oyuncu takılmasın, veda kartı
  }
  return 'farewell';
}

type AppPlugin = { exitApp?: () => Promise<void> };

/** Çalışan ortam: Capacitor platformu, yerel App eklentisi (kayıtlıysa), tarayıcı penceresi. */
export function quitEnv(): QuitEnv {
  const native = Capacitor.isNativePlatform(),
    platform = Capacitor.getPlatform?.() ?? 'web';
  const app = (Capacitor as unknown as { Plugins?: { App?: AppPlugin } }).Plugins?.App;
  const ios = platform === 'ios' || iosWeb();
  const env: QuitEnv = { native, platform: ios ? 'ios' : platform };
  if (native && app?.exitApp) env.exitApp = () => app.exitApp!();
  if (!native && typeof window !== 'undefined' && typeof window.close === 'function') {
    env.closeWindow = () => window.close();
    env.closed = () => window.closed;
  }
  return env;
}

/** iPhone/iPad tarayıcısı ya da ana ekran uygulaması (iPadOS masaüstü UA: dokunmatik Mac). */
function iosWeb(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent ?? '';
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints ?? 0) > 1);
}
