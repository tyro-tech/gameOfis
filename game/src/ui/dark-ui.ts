import Phaser from 'phaser';
import { view } from '../platform/screen';
import type { GameScene } from '../scenes/GameScene';
import { FONT_VHS } from './theme';

/** Sistem satırı ekranda kalma süresi (ms; giriş/çıkış 300'er ms) */
const HOLD_MS = 3600;

/**
 * R22 Işıklar kapandı: AI Ajan Bedo'nun sistem satırı (`dark.sys`, VT323 16 px, tam sayı). GameScene `lightsOff`
 * olayıyla gelir (onaylı satır yoksa olay hiç atılmaz). HUD ve kartlar bu sahnede (UIScene) olduğu için karanlığın
 * üstünde kalır. Satır Türkçe harfli (ı ş): VT323 latin-ext alt kümesi karartma gününde run başında önyüklenir
 * (Phaser metni font geç gelirse yeniden çizilmez; ui/theme.ts FONT_VHS notu).
 */
export function installDark(s: Phaser.Scene, g: GameScene) {
  if (g.lightsOut && typeof document !== 'undefined' && document.fonts?.load)
    void document.fonts.load('400 16px VT323', 'AZaz09 ıİşŞğĞüÜöÖçÇ').catch(() => {});
  let box: Phaser.GameObjects.Container | null = null;
  const onLights = (line: string) => {
    box?.destroy();
    const { width: W, height: H } = view(s),
      bw = Math.min(360, W - 32);
    const tag = s.add
      .text(-bw / 2 + 10, -14, 'AI AJAN BEDO · SİSTEM', {
        fontFamily: FONT_VHS,
        fontSize: '16px',
        color: '#2fd0ff',
      })
      .setOrigin(0, 0.5);
    const txt = s.add
      .text(-bw / 2 + 10, 6, line, {
        fontFamily: FONT_VHS,
        fontSize: '16px',
        color: '#e8f6ff',
        wordWrap: { width: bw - 20 },
      })
      .setOrigin(0, 0);
    const h = Math.round(txt.height + 36);
    const bg = s.add.rectangle(0, h / 2 - 24, bw, h, 0x05070f, 0.88).setStrokeStyle(1, 0x2fd0ff, 0.7);
    const y = Math.round(H * 0.3);
    box = s.add
      .container(Math.round(W / 2), y, [bg, tag, txt])
      .setDepth(9)
      .setAlpha(0);
    const b = box;
    s.tweens.add({ targets: b, alpha: 1, duration: 300 });
    s.time.delayedCall(HOLD_MS, () =>
      s.tweens.add({ targets: b, alpha: 0, duration: 300, onComplete: () => b.destroy() }),
    );
  };
  g.events.on('lightsOff', onLights);
  s.events.once('shutdown', () => {
    g.events.off('lightsOff', onLights);
    box = null;
  });
}
