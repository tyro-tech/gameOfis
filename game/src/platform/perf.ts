import type Phaser from 'phaser';

/**
 * Pil tasarrufu (Ayarlar): kare hızını 30'a sınırlar. Simülasyon sabit adımlı (systems/loop.ts), oyun aynı hızda
 * akar; yalnız çizim seyrekleşir. Tercih `of_fps30`; açılışta main.ts, değişince Ayarlar uygular.
 */
export const Perf = {
  get saver() {
    try {
      return localStorage.getItem('of_fps30') === '1';
    } catch {
      return false;
    }
  },
  set saver(v: boolean) {
    try {
      localStorage.setItem('of_fps30', v ? '1' : '0');
    } catch {
      /* özel mod */
    }
  },
};

/** Kare sınırını çalışan oyuna uygula (Phaser 4.2 `TimeStep#setFPSLimit`: türetilmiş alanlar ve rAF yeniden bağlanır). */
export function applyFps(game: Phaser.Game) {
  const lim = Perf.saver ? 30 : 0;
  if (game.loop.fpsLimit === lim) return;
  game.loop.setFPSLimit(lim);
}
