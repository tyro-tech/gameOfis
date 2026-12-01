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

/** Kare sınırını çalışan oyuna uygula (TimeStep adım fonksiyonunu yeniden bağlamak için uyut-uyandır). */
export function applyFps(game: Phaser.Game) {
  const loop = game.loop as Phaser.Core.TimeStep & { _limitRate: number };
  const lim = Perf.saver ? 30 : 0;
  if (loop.fpsLimit === lim) return;
  loop.fpsLimit = lim;
  loop.hasFpsLimit = lim > 0;
  loop._limitRate = lim ? 1000 / lim : 0;
  loop.sleep();
  loop.wake();
}
