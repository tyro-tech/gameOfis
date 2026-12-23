import Phaser from 'phaser';
import { buildIcons } from '../ui/icons';
import { buildFrames } from '../ui/frames';
import { addFrameAliases } from '../ui/frame-alias';
import { Audio } from '../systems/audio';
import { HERO_TEX, keepAtlasAnims } from '../art/hero-look';
import { buildEnemies, EN_TEX } from '../art/enemy-look';
import { buildLoot } from '../art/loot-art';
import { buildS2 } from '../art/s2-weapon-art';
import { bootDone, bootProgress } from '../platform/boot-progress';
import { Flow } from '../systems/flow-director';
import { buildPxfx, loadPxfx } from '../art/pxfx';
import { buildBosses } from '../art/boss-look';
import { preloadBosses } from '../art/boss-pages';

/** açılışın gittiği ana menü: mod seçimi ya da (`?modes=0`) Personel Dosyası */
const MENU = ['Modes', 'Title'];
const UNVEIL_MS = 4000;

// Atlası yükler ve karakter animasyonlarını üretir.
// Kare adları: <karakter>_<anim>_<i> (FR) ve <sprite>_<i> (SP). Bkz. tools/export-from-prototype.mjs
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  preload() {
    this.load.atlas('sp', 'assets/sprites.png', 'assets/sprites.json');
    this.load.atlas(EN_TEX, 'assets/enemies.png', 'assets/enemies.json'); // düşman v2 (npm run game:enemies)
    this.load.multiatlas(HERO_TEX, 'assets/heroes.json', 'assets'); // mürekkep kahramanlar (npm run game:heroes)
    preloadBosses(this); // ince piksel bosslar: saha + büst sayfaları (npm run game:bosses, art/boss-pages.ts)
    loadPxfx(this); // PixelLab efekt şeritleri (art/pxfx.ts), create'te tek `pxfx` dokusu
    // ses dosyaları burada değil: decode açılışı yavaşlatmasın, Personel Dosyası'nda yüklenir (Audio.loadMusic)
    this.load.on('progress', (p: number) => bootProgress(0.35 + 0.4 * p));
  }
  create() {
    Audio.attach(this.game);
    addFrameAliases(this); // Murat Bey: NPC yürüyüşünden kahraman kareleri (ui/frame-alias.ts)
    const names = this.textures.get('sp').getFrameNames();
    const groups = new Map<string, string[]>();
    for (const n of names) {
      const k = n.replace(/_\d+$/, '');
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(n);
    }
    const fps: Record<string, number> = { idle: 6, walk: 10, attack: 16, hit: 12, death: 12 };
    for (const [k, frames] of groups) {
      frames.sort((a, b) => +a.split('_').pop()! - +b.split('_').pop()!);
      const anim = k.slice(k.lastIndexOf('_') + 1); // son ek: `yazilimci_a_death` → death
      this.anims.create({
        key: k,
        frames: frames.map((f) => ({ key: 'sp', frame: f })),
        frameRate: fps[anim] ?? 8,
        repeat: anim === 'death' || anim === 'attack' || anim === 'hit' ? 0 : -1,
      });
    }
    keepAtlasAnims(this); // kapak eski kahraman karelerini kullanır (art/hero-look.ts)
    buildBosses(this); // saha boss'larının dokusu ve animasyonları (art/boss-look.ts); atlas animasyonlarından sonra
    buildEnemies(this); // düşman v2 atlası: aynı adlı animasyonların yerine (art/enemy-look.ts); hepsinden sonra
    buildLoot(this); // C: kırılabilir dekor + zemin eşyası geçici kareleri (art/loot-art.ts)
    buildS2(this); // S2: Mülakat evrim mermileri + Gül kalbi (art/s2-weapon-art.ts)
    buildIcons(this); // 16×16 pixel ikonlar (ui/icons.ts), emoji yerine
    buildFrames(this); // pixel düğme/panel çerçeveleri (ui/frames.ts)
    buildPxfx(this); // PixelLab efektleri: latte/post/viral/ölüm/GM maili (art/pxfx.ts)
    bootProgress(0.85);
    // Fontlar pakette (@fontsource, çevrimdışı da çalışır). Tarayıcı fontu ancak kullanılınca yükler;
    // metinler doğru ölçülsün diye kullandığımız ağırlıkları açıkça yükle, sonra başla (en çok 3 sn bekle).
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    // ?test beklemeden menüye; ?test&cover yükleme ekranını tam oynatır (tests/opening.mjs, tools/boot-shots.mjs)
    const direct = /[?&]test\b/.test(location.search) && !/[?&]cover\b/.test(location.search);
    const go = () => {
      bootProgress(1);
      // asansör gerçek ilerlemeyle 24. kata çıkar, kapı açılır; en az 5 sn, her açılışta (platform/boot-progress.ts; kart
      // FO8: kayda göre kısaltma yok). Sonra kendiliğinden plaza lobisindeki mod seçimi (Cenk 2026-12-23: park yok).
      void (direct ? Promise.resolve() : bootDone()).then(() => {
        this.unveil();
        Flow.send(this, { type: 'bootDone' });
      });
    };
    if (!fonts) return go();
    const want = [
      '400 16px "Pixelify Sans"',
      '700 16px "Pixelify Sans"',
      '400 16px Rubik',
      '600 16px Rubik',
      '800 16px Rubik',
    ];
    // VT323 (VHS mola, ui/theme.ts FONT_VHS): açılışı bekletmez, ilk moladan önce iner (yalnız latin alt kümesi)
    void fonts.load('400 16px VT323', 'KAYIT DURDU TOPLANTI 0123456789:·').catch(() => {});
    void Promise.race([
      Promise.all([
        ...want.map((f) => fonts.load(f, 'ÇĞİÖŞÜçğıöşü')),
        fonts.load('400 16px "OF Rakam"', '0123456789:₺'),
        fonts.load('700 16px "OF Rakam"', '0123456789:CÇ₺'),
      ]),
      new Promise((r) => setTimeout(r, 3000)),
    ])
      .catch(() => {})
      .then(go);
  }
  /**
   * Yükleme ekranı menünün İLK karesi çizilince söner (index.html #boot.out), sonra kalkar: lobinin kurulumu telefonda
   * birkaç yüz ms, hemen sönse arada boş tuval görünürdü. `UNVEIL_MS` yalnız güvenlik: menü kurulamazsa ekran takılı
   * kalmasın.
   */
  private unveil() {
    const g = this.game,
      post = Phaser.Core.Events.POST_RENDER;
    let done = false;
    const off = () => {
      if (done) return;
      done = true;
      g.events.off(post, drawn);
      const boot = document.getElementById('boot');
      boot?.classList.add('out');
      setTimeout(() => boot?.remove(), 350);
    };
    const drawn = () => {
      if (MENU.some((k) => g.scene.isActive(k))) off();
    };
    g.events.on(post, drawn);
    setTimeout(off, UNVEIL_MS);
  }
}
