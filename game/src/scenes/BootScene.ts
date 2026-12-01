import Phaser from 'phaser';
import { buildIcons } from '../ui/icons';
import { buildFrames } from '../ui/frames';
import { Audio } from '../systems/audio';
import { buildRoster } from '../art/roster';
import { buildBugs } from '../art/bugs';

// Atlası yükler ve karakter animasyonlarını üretir.
// Kare adları: <karakter>_<anim>_<i> (FR) ve <sprite>_<i> (SP). Bkz. tools/export-from-prototype.mjs
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }
  preload() {
    this.load.atlas('sp', 'assets/sprites.png', 'assets/sprites.json');
    Audio.preload(this); // ElevenLabs dosyaları (varsa)
  }
  create() {
    Audio.attach(this.game);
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
    // Fontlar pakette (@fontsource, çevrimdışı da çalışır). Tarayıcı fontu ancak kullanılınca yükler;
    // metinler doğru ölçülsün diye kullandığımız ağırlıkları açıkça yükle, sonra başla (en çok 3 sn bekle).
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    const go = () => {
      // kapak en az ~2,5 sn görünsün (yükleme çubuğu dolsun); oyun daha hızlı yüklenirse bekle. ?test'te bekleme yok.
      const MIN = /[?&]test\b/.test(location.search) ? 0 : 2600,
        left = MIN - performance.now();
      if (left > 0) return void setTimeout(go, left);
      // açılış ekranı yumuşakça söner (index.html #boot.out), sonra kaldırılır
      const boot = document.getElementById('boot');
      boot?.classList.add('out');
      setTimeout(() => boot?.remove(), 300);
      // açılış: kapak (logo çakılır, "KARTINI OKUT") → Personel Dosyası. Testler doğrudan Title'ı bekler (?cover ile kapak).
      if (/[?&]test\b/.test(location.search) && !/[?&]cover\b/.test(location.search))
        this.scene.start('Title');
      else this.scene.start('Cover');
    };
    if (!fonts) return go();
    const want = [
      '400 16px "Pixelify Sans"',
      '700 16px "Pixelify Sans"',
      '400 16px Rubik',
      '600 16px Rubik',
      '800 16px Rubik',
    ];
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
