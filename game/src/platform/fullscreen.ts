import { Capacitor } from '@capacitor/core';

/**
 * Tam ekran (PC; docs/ux/layout-system.md §9, Cenk 2026-12-03: başlıkta "Tam ekranda oyna" + F tuşu). Tarayıcı
 * kullanıcı jesti ister: yalnız tıklama / tuş olayının içinden çağrılır. iPhone Safari ve uygulama paketinde yok.
 * Değişince düzen yeniden hesaplanır (`platform/layout-host.ts` `fullscreenchange`).
 */
export function canFullscreen() {
  if (typeof document === 'undefined' || Capacitor.isNativePlatform()) return false;
  const de = document.documentElement as HTMLElement & { requestFullscreen?: unknown };
  return !!document.fullscreenEnabled && typeof de.requestFullscreen === 'function';
}
export const isFullscreen = () => typeof document !== 'undefined' && !!document.fullscreenElement;

export function toggleFullscreen() {
  if (!canFullscreen()) return;
  try {
    if (isFullscreen()) void document.exitFullscreen().catch(() => {});
    else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  } catch {
    /* tarayıcı reddetti: yok say */
  }
}

/** F tuşu: her ekranda tam ekran aç/kapa (oyunda F başka işe bağlı değil). */
export function installFullscreenKey() {
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyF' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    toggleFullscreen();
  });
}
