import Phaser from 'phaser';
import { ED, PERSONA, type FiredCard, type PersonaId } from '../data';
import type { Drawable } from '../art/cutscenes.js';
import { ELEV_H, ELEV_W, SLAM_H, SLAM_W, firedElevator, firedSlam, type FiredEnv } from '../art/fired-scene';
import { uiCamera, uiInsets, uiK } from '../platform/screen';
import { Crash } from '../systems/crash';
import { firedPhase, type FiredFig } from '../systems/fired';
import { Access } from '../ui/access';
import { bossBust } from '../ui/bossArt';
import { FONT_BODY } from '../ui/theme';
import { vsReduced } from '../ui/vs-fx';

/**
 * Kovulma sahnesi kaplaması (T25c): ölüm anından (T24) sonra `firedSlam` → `firedElevator`, sonra mesai sonu. Saat
 * GameScene'de (`systems/fired.ts`, simülasyon saniyesi; headless adımda da doğru), bu sahne yalnız çizer: her karede
 * `clock()` okunur, null gelince (süre doldu ya da geçildi) kendini kapatır. Dokunuş (her yer) ya da Enter/Space/Esc
 * `tap()`: ilk 0,4 sn yok sayılır (kilit `firedTap`'te). Tuvaller tam sayı cihaz pikseli ölçekte, yumuşatma yok.
 */
export interface FiredSceneData {
  persona: PersonaId;
  fig: FiredFig;
  card: FiredCard;
  /** ölüm saati (ışık) */
  hour: number;
  /** sahne saati (sn, slam + asansör); null → bitti */
  clock: () => number | null;
  tap: () => void;
}

const KEYS = new Set(['Enter', ' ', 'Escape', 'Backspace']);

export class FiredScene extends Phaser.Scene {
  private d!: FiredSceneData;
  private env!: FiredEnv;
  private slam!: Phaser.Textures.CanvasTexture;
  private elev!: Phaser.Textures.CanvasTexture;
  private slamImg!: Phaser.GameObjects.Image;
  private elevImg!: Phaser.GameObjects.Image;
  private broken = false;
  /** son çizilen sahne zamanı (aynı t'yi yeniden çizme) */
  private drawn = -1;

  constructor() {
    super('Fired');
  }
  init(d: FiredSceneData) {
    this.d = d;
    this.broken = false;
    this.drawn = -1;
  }

  create() {
    const { width: W, height: H } = uiCamera(this),
      sa = uiInsets();
    this.env = this.makeEnv();
    this.slam = canvasTex(this, 'firedSlam', SLAM_W, SLAM_H);
    this.elev = canvasTex(this, 'firedElev', ELEV_W, ELEV_H);
    const bg = this.add.rectangle(0, 0, W, H, 0x0b0910, 1).setOrigin(0).setInteractive();
    bg.on('pointerdown', () => this.d.tap());
    // tam sayı cihaz pikseli ölçek: telefonda ekran genişliği, PC'de yükseklik sınırlar
    const k = uiK(),
      fit = (w: number, h: number) =>
        Math.max(1, Math.floor(Math.min(((W - 16) * k) / w, ((H - sa.top - sa.bottom - 56) * k) / h))) / k,
      cy = sa.top + (H - sa.top - sa.bottom) / 2;
    this.slamImg = this.add.image(W / 2, cy, 'firedSlam').setScale(fit(SLAM_W, SLAM_H));
    this.elevImg = this.add
      .image(W / 2, cy, 'firedElev')
      .setScale(fit(ELEV_W, ELEV_H))
      .setVisible(false);
    for (const im of [this.slamImg, this.elevImg]) im.setInteractive().on('pointerdown', () => this.d.tap());
    const skip = this.add
      .text(W - 16, 14 + sa.top, 'Geç ›', {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        fontStyle: '800',
        color: '#b9b3d0',
      })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    skip.on('pointerdown', () => this.d.tap());
    const kb = this.input.keyboard;
    if (kb) {
      const h = (e: KeyboardEvent) => {
        if (!e.repeat && KEYS.has(e.key)) this.d.tap();
      };
      kb.on('keydown', h);
      this.events.once('shutdown', () => kb.off('keydown', h));
    }
    this.draw();
  }

  update() {
    this.draw();
  }

  /** Saate göre sahneyi çiz; saat bittiyse kapan. */
  private draw() {
    const t = this.d.clock();
    if (t === null) {
      this.scene.stop();
      return;
    }
    if (this.broken || t === this.drawn) return;
    this.drawn = t;
    const ph = firedPhase(t),
      slam = ph.scene === 'slam',
      tex = slam ? this.slam : this.elev;
    this.slamImg.setVisible(slam);
    this.elevImg.setVisible(!slam);
    try {
      const g = tex.getContext();
      g.imageSmoothingEnabled = false;
      g.save();
      g.clearRect(0, 0, tex.width, tex.height);
      (slam ? firedSlam : firedElevator)(g, ph.t, this.env);
      g.restore();
      tex.refresh();
    } catch (e) {
      // çizim bozulursa sahne siyah kalır; saat GameScene'de akar, tutanak yine gelir (donma yok)
      this.broken = true;
      Crash.report(e, 'fired');
    }
  }

  /** Atlas/kadro karelerinden çizim ortamı (kovan, kahraman, metin, saat, hareketi azalt). */
  private makeEnv(): FiredEnv {
    const { persona, fig, card, hour } = this.d,
      spr = PERSONA[persona]?.spr ?? persona;
    let killer: Drawable[] = [],
      bust: Drawable | null = null;
    if ('boss' in fig) {
      killer = animFrames(this, ED[fig.boss]?.spr ?? fig.boss);
      bust = bossBust(fig.boss, true)?.canvas ?? null;
    } else {
      const key = fig.anims.find((a) => this.anims.exists(a));
      if (key) {
        const all = animFrames(this, key);
        // insan yürüyüşü yerinde sayar gibi durmasın: idle ya da küçük ikon döngüsü, yoksa ilk kare
        killer = key.endsWith('_idle') || (all[0]?.height ?? 99) < 24 ? all : all.slice(0, 1);
      }
    }
    return {
      killer,
      bust,
      name: card.w,
      hero: { idle: animFrames(this, `${spr}_idle`), walk: animFrames(this, `${spr}_walk`) },
      heroId: persona,
      line: card.s,
      reason: card.g,
      hour,
      reduce: vsReduced(Access.shake),
    };
  }
}

function canvasTex(scene: Phaser.Scene, key: string, w: number, h: number) {
  const t = scene.textures.exists(key) ? scene.textures.get(key) : scene.textures.createCanvas(key, w, h);
  return t as Phaser.Textures.CanvasTexture;
}

/** kare tuvali önbelleği (doku + kare adı → tuval; kırpılmış kare kaynak boyutuna açılır) */
const frameCache = new Map<string, HTMLCanvasElement>();
function frameCanvas(f: Phaser.Textures.Frame) {
  const id = `${f.texture.key}/${f.name}`;
  let c = frameCache.get(id);
  if (c) return c;
  // kırpılmış karede `x`/`y` kırpma payı (Phaser Frame.setTrim), değilse 0
  const src = f.source.image as CanvasImageSource;
  c = document.createElement('canvas');
  c.width = f.realWidth;
  c.height = f.realHeight;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(src, f.cutX, f.cutY, f.cutWidth, f.cutHeight, f.x, f.y, f.cutWidth, f.cutHeight);
  frameCache.set(id, c);
  return c;
}
/** Animasyonun kareleri tuval olarak (animasyon yoksa boş). */
function animFrames(scene: Phaser.Scene, key: string): Drawable[] {
  const a = scene.anims.exists(key) ? scene.anims.get(key) : null;
  if (!a) return [];
  return a.frames
    .map((af) => af.frame)
    .filter((f): f is Phaser.Textures.Frame => !!f)
    .map(frameCanvas);
}
