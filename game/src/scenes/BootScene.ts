import Phaser from 'phaser';
import { buildIcons } from '../ui/icons';
import { buildFrames } from '../ui/frames';
import { addFrameAliases } from '../ui/frame-alias';
import { Audio } from '../systems/audio';
import { buildRoster } from '../art/roster';
import { buildBugs } from '../art/bugs';
import { bootAutoFor, bootDone, bootProgress, bootWaitTap } from '../platform/boot-progress';
import { Save } from '../systems/save';
import { AUTO_ADVANCE, continueLabel } from '../systems/opening-flow';
import { prepareParkFor } from '../ui/park-host';

// Atlası yükler ve karakter animasyonlarını üretir.
// Kare adları: <karakter>_<anim>_<i> (FR) ve <sprite>_<i> (SP). Bkz. tools/export-from-prototype.mjs
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  preload() {
    this.load.atlas('sp', 'assets/sprites.png', 'assets/sprites.json');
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
      const anim = k.split('_')[1];
      this.anims.create({
        key: k,
        frames: frames.map((f) => ({ key: 'sp', frame: f })),
        frameRate: fps[anim] ?? 8,
        repeat: anim === 'death' || anim === 'attack' || anim === 'hit' ? 0 : -1,
      });
    }
    buildRoster(this); // IT kadrosu: zombinin rol renkleri (art/roster.ts)
    buildBugs(this); // ofis böcekleri (art/bugs.ts)
    buildIcons(this); // 16×16 pixel ikonlar (ui/icons.ts), emoji yerine
    buildFrames(this); // pixel düğme/panel çerçeveleri (ui/frames.ts)
    bootProgress(0.85);
    // Fontlar pakette (@fontsource, çevrimdışı da çalışır). Tarayıcı fontu ancak kullanılınca yükler;
    // metinler doğru ölçülsün diye kullandığımız ağırlıkları açıkça yükle, sonra başla (en çok 3 sn bekle).
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    const test = /[?&]test\b/.test(location.search),
      cover = /[?&]cover\b/.test(location.search);
    const go = () => {
      bootProgress(1);
      // dolgu gerçek ilerlemeye bağlı ama en az 5 sn ilk açılışta, 1,2 sn sonrakilerde (platform/boot-progress.ts);
      // ?test'te (kapaksız) bekleme yok. İlk açılış dolunca kendiliğinden parka geçer (kart FO4, Cenk 2026-12-03:
      // "sonra otomatik devam etsin"); sonraki açılışlar "Devam için dokun" ile bekler (dokunuş/tıklama/Enter/Space).
      const direct = test && !cover;
      const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
      void (direct ? Promise.resolve() : bootDone())
        .then(() => {
          // açılış parkı (art/opening-v3.ts) çubuk dolunca, dokunuş beklemeden önce kurulur: kurulum iPhone'da
          // birkaç yüz ms; dokunuştan sonra kapakta takılma olmasın (ui/park-host.ts)
          if (!direct) prepareParkFor(this.scale.width, this.scale.height);
          return direct || AUTO_ADVANCE || bootAutoFor(!!Save.data.seenOpening)
            ? undefined
            : bootWaitTap(continueLabel(coarse));
        })
        .then(() => {
          // açılış ekranı yumuşakça söner (index.html #boot.out), sonra kaldırılır
          const boot = document.getElementById('boot');
          boot?.classList.add('out');
          setTimeout(() => boot?.remove(), 250);
          // açılış: kapak (park, fırtına, yıldırım makineye, koşu) → Personel Dosyası. Testler doğrudan Title'ı bekler (?cover ile kapak).
          this.scene.start(test && !cover ? 'Title' : 'Cover');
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
}
