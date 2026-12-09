import type Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';

/**
 * R22 Işıklar kapandı: AI Ajan Bedo'nun sistem satırı (`dark.sys`, VT323 16 px, tam sayı). GameScene `lightsOff`
 * olayıyla gelir (onaylı satır yoksa olay hiç atılmaz). F5G: satır bildirim şeridinde (`show` = UIScene şeridi,
 * ui/notice-strip.ts; 3,6 sn), eskiden ekranın %30'unda ayrı kutuydu. HUD ve kartlar bu sahnede (UIScene) olduğu için karanlığın
 * üstünde kalır. Satır Türkçe harfli (ı ş): VT323 latin-ext alt kümesi karartma gününde run başında önyüklenir
 * (Phaser metni font geç gelirse yeniden çizilmez; ui/theme.ts FONT_VHS notu).
 */
export function installDark(s: Phaser.Scene, g: GameScene, show: (tag: string, line: string) => void) {
  if (g.lightsOut && typeof document !== 'undefined' && document.fonts?.load)
    void document.fonts.load('400 16px VT323', 'AZaz09 ıİşŞğĞüÜöÖçÇ').catch(() => {});
  const onLights = (line: string) => show('AI AJAN BEDO · SİSTEM', line);
  g.events.on('lightsOff', onLights);
  s.events.once('shutdown', () => g.events.off('lightsOff', onLights));
}
