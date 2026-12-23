import Phaser from 'phaser';
import { DPR, uiK } from './platform/screen';
import { layout, needsRebuild } from './platform/layout-host';
import { installFullscreenKey } from './platform/fullscreen';
import { dedupeKeyboard } from './platform/keyboard-dedupe';
import { applyFps } from './platform/perf';
import { measure, watchViewport, type Size } from './platform/viewport';
import { Capacitor } from '@capacitor/core';
import { StatusBar } from '@capacitor/status-bar';
// Fontlar pakette: Google Fonts'a bağlı değil (iPhone uygulaması ve PWA çevrimdışı çalışır)
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/rubik/400.css';
import '@fontsource/rubik/600.css';
import '@fontsource/rubik/800.css';
import '@fontsource/vt323/400.css'; // VHS mola / sistem satırı (ui/theme.ts FONT_VHS); unicode-range: yalnız gereken alt küme iner
import rakamUrl from './assets/fonts/of-digits.ttf?url'; // elle çizilmiş 4×5 rakamlar (ui/digit-font.ts)
import rakamExtUrl from '@fontsource/tiny5/files/tiny5-latin-ext-400-normal.woff2?url';
import pixUrl from '@fontsource/pixelify-sans/files/pixelify-sans-latin-400-normal.woff2?url';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { CutScene } from './scenes/CutScene';
import { FiredScene } from './scenes/FiredScene';
import { ShopScene } from './scenes/ShopScene';
import { ServiceRecordScene } from './scenes/ServiceRecordScene';
import { HeroIntroScene } from './scenes/HeroIntroScene';
import { AgendaScene } from './scenes/AgendaScene';
import { UpdateScene } from './scenes/UpdateScene';
import { HubScene } from './scenes/HubScene';
import { ModeScene } from './scenes/ModeScene';
import { Update } from './platform/update';
import { ED, EVENING, EVENING_FRI, MID, MORNING, OPENING, PERSONA } from './data';
import { cutText } from './systems/cuts';
import { Audio } from './systems/audio';
import { Crash } from './systems/crash';
import { Funnel } from './systems/funnel';
import { bootProgress } from './platform/boot-progress';
import { installPixelRounding } from './systems/pixel-cam';
import { Flow } from './systems/flow-director';
import * as Kit from './ui/kit-parts';

// Hata kaydı (son hata localStorage.of_lastErr) + döngü koruması (systems/crash.ts). Oyundan önce kurulur.
Crash.install();
// açılış hunisi (yerel, of_funnel): bu açılış bir koşu; #boot asansörü modül yüklenince gerçek ilerlemeye geçer
Funnel.begin();
bootProgress(0.35);

// "OF Rakam" (ui/theme.ts FONT_PIX'in ilk ailesi): rakamlar + ":" kendi 4×5 glif fontumuzdan (ui/digit-font.ts; Pixelify'da
// 5=S, 2=Z; Tiny5'in 3×5 rakamlarında 3/8/9 karışıyordu: UX 2026-12-02 P1). ₺ yine Tiny5 latin-ext. Kalın (700)
// istekte C/Ç de normal Pixelify'dan gelir: kalın Pixelify'da C kapanıp O okunuyordu ("IOE LATTE").
// Kapsamadığı karakterler sıradaki aileye, Pixelify Sans'a düşer.
// ₺ (U+20BA) Pixelify'da yok, sistem fontuna düşüyordu ("+₺520"): Tiny5'in latin-ext dosyasından (Ar-Ge T2 §7).
const RAKAM = 'U+0030-003A',
  TL = 'U+20BA';
for (const f of [
  new FontFace('OF Rakam', `url(${rakamUrl})`, { unicodeRange: RAKAM, weight: '400' }),
  new FontFace('OF Rakam', `url(${rakamUrl})`, { unicodeRange: RAKAM, weight: '700' }),
  new FontFace('OF Rakam', `url(${rakamExtUrl})`, { unicodeRange: TL, weight: '400' }),
  new FontFace('OF Rakam', `url(${rakamExtUrl})`, { unicodeRange: TL, weight: '700' }),
  new FontFace('OF Rakam', `url(${pixUrl})`, { unicodeRange: 'U+0043, U+00C7', weight: '700' }),
])
  document.fonts?.add(f);

// Yükleme ekranı (index.html #boot): sloganın altında sahte sistem satırları (data/opening.json `boot`),
// 700 ms'de bir, karışık ve tekrarsız. BootScene #boot'u kaldırınca durur. (docs/ux/opening-and-character-select.md §3.1)
(() => {
  const el = document.querySelector('#boot small');
  if (!el) return;
  const lines = [...OPENING.boot].sort(() => Math.random() - 0.5);
  let i = 0;
  el.textContent = lines[0];
  const t = setInterval(() => {
    if (!document.getElementById('boot')) return clearInterval(t);
    el.textContent = lines[++i % lines.length];
  }, 700);
})();

// OF!İŞ: Survivors — Phaser 4 girişi.
// pixelArt: true → tüm dokular en-yakın-komşu ile ölçeklenir; GameScene kamerası tam sayı zoom kullanır.
// Yazılar cihaz çözünürlüğünde (DPR × arayüz ölçeği) üretilsin; aksi halde yakınlaştırmalı kamerada bulanık/kırık
// görünür. Ölçek değişince arayüz sahneleri yeniden kurulur (platform/layout-host.ts), yeni yazılar yeni çözünürlükte.
const addText = Phaser.GameObjects.GameObjectFactory.prototype.text;
Phaser.GameObjects.GameObjectFactory.prototype.text = function (
  this: Phaser.GameObjects.GameObjectFactory,
  x: number,
  y: number,
  t: string | string[],
  style?: Phaser.Types.GameObjects.Text.TextStyle,
) {
  return addText.call(this, x, y, t, { resolution: uiK(), ...style });
};

// Phaser 4 köşe yuvarlaması (ADR 0020): zoom tam sayıyken sprite/yazı köşeleri cihaz pikseline (v3 renderRoundPixels)
installPixelRounding(Phaser.GameObjects.GameObject.prototype as never);

const isTest = new URLSearchParams(location.search).has('test');
/** düzen değişince yeniden kurulan menü sahneleri (HUD ve oyun hariç) */
const MENU_SCENES = ['Title', 'HeroIntro', 'Shop', 'Sicil', 'Cut', 'Agenda', 'Hub', 'Modes'];
// T21: sunucuda yeni sürüm var mı (platform/update.ts); kapalıysa ağ isteği de yok
const updates = Update.start();

function boot(start: Size) {
  // Phaser 4.2.1: aynı karedeki tuş olayları yeniden oynatılıyordu (platform/keyboard-dedupe.ts, T18)
  dedupeKeyboard(Phaser.Input.Keyboard.KeyboardPlugin.prototype as unknown as { update: () => void });
  layout.init(start); // düzen (ui/layout.ts): profil, arayüz ölçeği, bölgeler
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#29233a',
    pixelArt: true,
    roundPixels: true,
    // tuval cihaz çözünürlüğünde, CSS'te #game kutusu boyutunda gösterilir (platform/screen.ts, platform/viewport.ts)
    scale: {
      mode: Phaser.Scale.NONE,
      width: start.w * DPR,
      height: start.h * DPR,
      zoom: 1 / DPR,
    },
    input: { activePointers: 2 },
    fps: { target: 60 },
    // döngü başlamadan game.step'i sar: tek bir hata oyunu dondurmasın (üretimde; ?test'te hata fırlar)
    callbacks: {
      postBoot: (g) => {
        Crash.wrapStep(g);
        // T21 yeni sürüm bildirimi: test/sessiz kipte, geliştirmede ve uygulamada kapalı (sahne de başlamaz)
        if (updates) Flow.update(g);
        // huni: oyunun (mesainin) ilk başladığı an; GameScene'e dokunmadan sahnenin create olayından
        // (postBoot READY'den sonra çağrılır: sahneler kurulu)
        g.scene.getScene('Game')?.sys.events.once(Phaser.Scenes.Events.CREATE, () => {
          Funnel.mark('game');
          if (isTest) console.info('[funnel]', JSON.stringify(Funnel.summary()));
        });
      },
    },
    scene: [
      BootScene,
      TitleScene,
      HeroIntroScene,
      GameScene,
      UIScene,
      ShopScene,
      ServiceRecordScene,
      CutScene,
      FiredScene, // kovulma (T25c): ölüm anından sonra, tutanaktan önce
      AgendaScene,
      HubScene, // çay ocağı (F3A, bayrak arkasında)
      ModeScene, // mod menüsü (F5A, bayrak arkasında)
      UpdateScene, // en sonda: tüm sahnelerin üstünde çizilir
    ],
  });
  applyFps(game); // Ayarlar: pil tasarrufu (30 fps)
  installFullscreenKey(); // F: tam ekran (PC)
  // düzen değişince (ölçek, profil; masaüstünde her boyut) açık menü sahneleri aynı veriyle yeniden kurulur
  // (docs/ux/layout-system.md §9). UI (HUD) kendi zamanında yeniden kurulur (UIScene), Game yalnız zoom'u günceller.
  layout.subscribe((l, prev) => {
    if (!needsRebuild(prev, l)) return;
    for (const k of MENU_SCENES)
      // bekleyen: yükleme ekranının altında hazır duran menü (BootScene.openMenu)
      if (game.scene.isActive(k) || game.scene.isPaused(k)) {
        const sc = game.scene.getScene(k);
        Flow.refresh(sc, sc.sys.settings.data as object | undefined);
      }
  });
  // boyut #game kutusundan; iOS PWA'da innerHeight açılışta kısa gelip resize gelmeyebiliyor (platform/viewport.ts)
  watchViewport(gameEl, start, (s) => {
    game.scale.resize(s.w * DPR, s.h * DPR);
    layout.setSize(s); // sessizlik sonrası yayın: dünya zoom'u, HUD ve menüler yeniden kurulur
  });
  // Headless test kancası: `?test` ile açılınca oyun nesnesi window.__ofis üzerinden erişilebilir (game/tests/).
  if (new URLSearchParams(location.search).has('test')) {
    const w = window as unknown as {
      __ofis: Phaser.Game;
      __ofisData: object;
      __codex: () => Promise<string>;
      __funnel: () => object;
    };
    w.__funnel = () => Funnel.summary();
    (w as unknown as { __ofisUpdate: typeof Update }).__ofisUpdate = Update;
    w.__ofis = game;
    (window as unknown as { __flow: typeof Flow }).__flow = Flow; // akış izi (`__flow.trace`, `__flow.state`)
    (window as unknown as { __layout: typeof layout }).__layout = layout; // düzen (tests, tools/layout-shots.mjs)
    w.__ofisData = { MORNING, EVENING, EVENING_FRI, MID, PERSONA, ED, cutText, Audio };
    // oyun kataloğu (tools/codex.mjs): ayrı parça, yalnız testte yüklenir
    w.__codex = () => import('./codex/build').then((m) => m.buildCodex(game));
    (window as unknown as { __kit: typeof Kit }).__kit = Kit; // arayüz parçaları (tools/playtests ui-v3-parts)
  }
}

// Mobil platform: iPhone/Android uygulamasında durum çubuğunu gizle; web'de (üretim) çevrimdışı için service worker.
if (Capacitor.isNativePlatform()) void StatusBar.hide().catch(() => {});
else if (
  'serviceWorker' in navigator &&
  import.meta.env.PROD &&
  !new URLSearchParams(location.search).has('test')
)
  void navigator.serviceWorker
    .register('./sw.js')
    .then((reg) => Update.watchSw(reg))
    .catch(() => {});

// Pencere boyutu 0 iken (arka plan sekmesi, açılmakta olan panel, WebView) WebGL framebuffer'ı
// "Incomplete Attachment" hatasıyla çöküyor ve ekran boş kalıyor → oyunu ancak gerçek bir boyut olunca başlat.
const gameEl = document.getElementById('game');
const sized = () => {
  const s = measure(gameEl);
  return s.w > 0 && s.h > 0 ? s : null;
};
const first = sized();
if (first) boot(first);
else {
  const wait = () => {
    const s = sized();
    if (!s) return;
    window.removeEventListener('resize', wait);
    boot(s);
  };
  window.addEventListener('resize', wait);
}
