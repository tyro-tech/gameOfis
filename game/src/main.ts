import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';

// OF!İŞ: Plaza Survivors — Phaser 3 girişi.
// pixelArt: true → tüm dokular en-yakın-komşu ile ölçeklenir; GameScene kamerası tam sayı zoom kullanır.
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#29233a',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  input: { activePointers: 2 },
  fps: { target: 60 },
  scene: [BootScene, TitleScene, GameScene, UIScene],
});

// Headless test kancası: `?test` ile açılınca oyun nesnesi window.__ofis üzerinden erişilebilir (game/tests/).
if (new URLSearchParams(location.search).has('test'))
  (window as unknown as { __ofis: Phaser.Game }).__ofis = game;
