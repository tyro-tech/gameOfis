import type Phaser from 'phaser';

/**
 * İmleç gizleme (docs/ux/layout-system.md §9): oyun içinde katman yokken son girdi klavyeyse ve fare `IDLE_MS`
 * kıpırdamadıysa imleç gizlenir; fare hareketinde hemen döner. Menü, terfi, mola, Ayarlar'da (`idle()` false) hep
 * görünür. Dokunmatikte etkisi yok (imleç yok). Sahne kapanınca imleç geri gelir.
 */
export const IDLE_MS = 1500;

/** saf karar (birim testli): gizlensin mi */
export function hideCursor(now: number, lastMove: number, lastKey: number, idle: boolean) {
  return idle && lastKey > lastMove && now - lastMove >= IDLE_MS;
}

export function installCursorHide(scene: Phaser.Scene, idle: () => boolean) {
  const canvas = scene.game.canvas;
  let lastMove = performance.now(),
    lastKey = 0,
    hidden = false;
  const onMove = () => {
    lastMove = performance.now();
  };
  const onKey = () => {
    lastKey = performance.now();
  };
  window.addEventListener('mousemove', onMove, { passive: true });
  window.addEventListener('keydown', onKey, { passive: true });
  const tick = () => {
    const h = hideCursor(performance.now(), lastMove, lastKey, idle());
    if (h === hidden) return;
    hidden = h;
    canvas.style.cursor = h ? 'none' : '';
  };
  scene.events.on('update', tick);
  scene.events.once('shutdown', () => {
    scene.events.off('update', tick);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('keydown', onKey);
    if (hidden) canvas.style.cursor = '';
  });
}
