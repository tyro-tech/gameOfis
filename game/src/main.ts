import Phaser from 'phaser';
import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';
// Fontlar pakette: Google Fonts'a bağlı değil (iPhone uygulaması ve PWA çevrimdışı çalışır)
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/rubik/400.css';
import '@fontsource/rubik/600.css';
import '@fontsource/rubik/800.css';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { CutScene } from './scenes/CutScene';
import { ShopScene } from './scenes/ShopScene';
import { EVENING, EVENING_FRI, MID, MORNING } from './data';
import { cutText } from './systems/cuts';
import { Audio } from './systems/audio';

// OF!İŞ: Plaza Survivors — Phaser 3 girişi.
// pixelArt: true → tüm dokular en-yakın-komşu ile ölçeklenir; GameScene kamerası tam sayı zoom kullanır.
function boot() {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#29233a',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    input: { activePointers: 2 },
    fps: { target: 60 },
    scene: [BootScene, TitleScene, GameScene, UIScene, ShopScene, CutScene],
  });
  // Headless test kancası: `?test` ile açılınca oyun nesnesi window.__ofis üzerinden erişilebilir (game/tests/).
  if (new URLSearchParams(location.search).has('test')) {
    const w = window as unknown as { __ofis: Phaser.Game; __ofisData: object };
    w.__ofis = game;
    w.__ofisData = { MORNING, EVENING, EVENING_FRI, MID, cutText, Audio };
  }
}

// Mobil platform: iPhone/Android uygulamasında durum çubuğunu gizle; web'de (üretim) çevrimdışı için service worker.
if (Capacitor.isNativePlatform()) void StatusBar.hide().catch(() => {});
else if (
  'serviceWorker' in navigator &&
  import.meta.env.PROD &&
  !new URLSearchParams(location.search).has('test')
)
  void navigator.serviceWorker.register('./sw.js').catch(() => {});

// Pencere boyutu 0 iken (arka plan sekmesi, açılmakta olan panel, WebView) WebGL framebuffer'ı
// "Incomplete Attachment" hatasıyla çöküyor ve ekran boş kalıyor → oyunu ancak gerçek bir boyut olunca başlat.
const hasSize = () => window.innerWidth > 0 && window.innerHeight > 0;
if (hasSize()) boot();
else {
  const wait = () => {
    if (!hasSize()) return;
    window.removeEventListener('resize', wait);
    boot();
  };
  window.addEventListener('resize', wait);
}
