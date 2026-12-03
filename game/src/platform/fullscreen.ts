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

/**
 * Tam ekran kısayolu mu (saf): F (değiştiricisiz), F11 (tarayıcının kendi tam ekranı yerine) ve Alt+Enter (Windows
 * oyun alışkanlığı). Ctrl/Cmd'li kombinasyonlar tarayıcınındır, dokunulmaz.
 */
export function isFullscreenKey(
  e: Pick<KeyboardEvent, 'code' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'>,
) {
  if (e.ctrlKey || e.metaKey) return false;
  if (e.code === 'Enter' || e.code === 'NumpadEnter') return e.altKey && !e.shiftKey;
  if (e.altKey) return false;
  return e.code === 'KeyF' || e.code === 'F11';
}

/**
 * F / F11 / Alt+Enter: her ekranda tam ekran aç/kapa (docs/ux/layout-system.md §9). Pencerenin yakalama aşamasında
 * dinlenir: Alt+Enter oyuna Enter olarak geçmez (odaktaki düğmeyi seçmesin), F11'de tarayıcının kendi tam ekranı
 * yerine Fullscreen API (oyun `fullscreenchange` ile düzeni yeniden hesaplar). Tam ekran desteklenmiyorsa (iPhone
 * Safari, uygulama paketi) tuşlara dokunulmaz.
 */
export function installFullscreenKey() {
  window.addEventListener(
    'keydown',
    (e) => {
      if (!isFullscreenKey(e) || !canFullscreen()) return;
      if (e.code !== 'KeyF') {
        e.preventDefault();
        e.stopPropagation();
      }
      if (!e.repeat) toggleFullscreen();
    },
    { capture: true },
  );
}
