import Phaser from 'phaser';
import { ED, PERSONA, type FiredCard, type PersonaId } from '../data';
import type { Drawable } from '../art/cutscenes.js';
import { ELEV_H, ELEV_W, SLAM_H, SLAM_W, firedElevator, firedSlam, type FiredEnv } from '../art/fired-scene';
import { heroCanvases } from '../art/hero-look';
import { layout } from '../platform/layout-host';
import { uiCamera, uiInsets, uiK } from '../platform/screen';
import { Crash } from '../systems/crash';
import { firedDrawT, firedReady, type FiredFig, type Firing } from '../systems/fired';
import { Access } from '../ui/access';
import { bossBustCanvas } from '../ui/bossArt';
import { KIT, num } from '../ui/kit-ink';
import { panel as part } from '../ui/kit-parts';
import { COL, FONT_BODY } from '../ui/theme';
import { vsReduced } from '../ui/vs-fx';

/**
 * Kovulma sahnesi kaplaması (T25c; T28b oyuncu geçer): ölüm anından (T24) sonra `firedSlam` → `firedElevator`, sonra
 * mesai sonu. Saat GameScene'de (`systems/fired.ts`, simülasyon saniyesi; headless adımda da doğru), bu sahne yalnız
 * çizer: her karede `clock()` okunur, null gelince (sekans bitti) kendini kapatır.
 *
 * - Her sahne animasyonunu oynar, son pozda bekler (Cenk 2026-12-12: "çok hızlı geçiyor… sahneleri enterla ben
 *   geçebilirim"). Dokunuş (her yer), Enter, Space → sonraki sahne; "Geç ›" ya da Esc → bütün sekans. İlk 0,6 sn yok
 *   sayılır (kilit `firedTap`'te); kilit açılınca altta ipucu: dokunmatikte "Dokun: devam", değilse "Enter: devam".
 * - Okunurluk (T28b): pixel font yalnız tuvaldeki kısa başlıklarda (ad plakası, KOVULDUN mührü, gösterge). Kovanın
 *   sözü (balon, kuyruğu kovanın başına) ve fesih gerekçesi (kâğıt şerit) gövde fontuyla Phaser metni.
 * - Tuvaller tam sayı cihaz pikseli ölçekte, yumuşatma yok; metin alanları ölçek seçiminde hesaba katılır.
 */
export interface FiredSceneData {
  persona: PersonaId;
  fig: FiredFig;
  card: FiredCard;
  /** ölüm saati (ışık) */
  hour: number;
  /** kovulma saati (sahne + yerel zaman); null → bitti */
  clock: () => Readonly<Firing> | null;
  /** girdi: false → sonraki sahne, true → bütün sekansı atla */
  tap: (all: boolean) => void;
}

const NEXT_KEYS = new Set(['Enter', ' ']),
  SKIP_KEYS = new Set(['Escape', 'Backspace']);
/** "Geç ›" ve ipucu şeritleri (mantıksal px) */
const TOP_BAR = 44,
  BOT_BAR = 44,
  /** balon kuyruğu, öğeler arası boşluk, iç boşluk */
  TAIL = 10,
  GAP = 10,
  PAD = 10;

interface ElevUi {
  balloon: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  bw: number;
  bh: number;
  panel: Phaser.GameObjects.Container;
  /** son çizilen kuyruk x'i */
  tail: number;
}

export class FiredScene extends Phaser.Scene {
  private d!: FiredSceneData;
  private env!: FiredEnv;
  private slam!: Phaser.Textures.CanvasTexture;
  private elev!: Phaser.Textures.CanvasTexture;
  private slamImg!: Phaser.GameObjects.Image;
  private elevImg!: Phaser.GameObjects.Image;
  private ui!: ElevUi;
  private hint!: Phaser.GameObjects.Text;
  private touch = false;
  private broken = false;
  /** son çizilen sahne ve çizim zamanı (aynısını yeniden çizme) */
  private drawn = '';

  constructor() {
    super('Fired');
  }
  init(d: FiredSceneData) {
    this.d = d;
    this.broken = false;
    this.drawn = '';
  }

  create() {
    const { width: W, height: H } = uiCamera(this),
      sa = uiInsets();
    this.env = this.makeEnv();
    this.slam = canvasTex(this, 'firedSlam', SLAM_W, SLAM_H);
    this.elev = canvasTex(this, 'firedElev', ELEV_W, ELEV_H);
    const bg = this.add.rectangle(0, 0, W, H, 0x0b0910, 1).setOrigin(0).setInteractive();
    bg.on('pointerdown', () => this.d.tap(false));
    const k = uiK(),
      top = sa.top + TOP_BAR,
      availH = H - top - sa.bottom - BOT_BAR,
      availW = W - 24,
      big = W >= 700 && H >= 600,
      fs = Access.fs(big ? 18 : 15);
    /** en büyük tam sayı cihaz pikseli ölçek (n; mantıksal ölçek n / k) */
    const nMax = (w: number, h: number) =>
      Math.max(1, Math.floor(Math.min((availW * k) / w, (availH * k) / h)));
    // ---- slam: ortada
    const ss = nMax(SLAM_W, SLAM_H) / k;
    this.slamImg = this.add.image(Math.round(W / 2), Math.round(top + availH / 2), 'firedSlam').setScale(ss);
    // ---- asansör: balon (üstte) + sahne + gerekçe şeridi (altta); hepsi sığan en büyük tam sayı ölçek
    let n = nMax(ELEV_W, ELEV_H),
      L = this.elevLayout(n / k, availW, fs, big);
    while (n > 1 && L.total > availH) {
      L.destroy();
      n--;
      L = this.elevLayout(n / k, availW, fs, big);
    }
    const es = n / k,
      ew = ELEV_W * es,
      eh = ELEV_H * es,
      y0 = Math.round(top + Math.max(0, (availH - L.total) / 2)),
      ix = Math.round((W - ew) / 2),
      iy = y0 + L.bh + TAIL + GAP;
    this.elevImg = this.add.image(ix, iy, 'firedElev').setOrigin(0).setScale(es).setVisible(false);
    const bx = Math.round(Math.max(12, Math.min(ix, W - 12 - L.bw)));
    L.balloon.setPosition(bx, y0);
    L.panel.setPosition(Math.round((W - L.pw) / 2), iy + Math.round(eh) + GAP);
    this.ui = { balloon: L.balloon, bg: L.bg, bw: L.bw, bh: L.bh, panel: L.panel, tail: -1 };
    for (const im of [this.slamImg, this.elevImg])
      im.setInteractive().on('pointerdown', () => this.d.tap(false));
    // ---- "Geç ›": bütün sekans (dokunma alanı ≥ 44)
    const skip = this.add
      .text(W - 6, sa.top + 2, 'Geç ›', {
        fontFamily: FONT_BODY,
        fontSize: '16px',
        fontStyle: '800',
        color: '#b9b3d0',
      })
      .setPadding(14, 12, 14, 12)
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true });
    skip.on('pointerdown', () => this.d.tap(true));
    // ---- ipucu: kilit açılınca görünür
    this.touch = layout.input === 'touch';
    this.hint = this.add
      .text(Math.round(W / 2), Math.round(H - sa.bottom - BOT_BAR / 2), this.hintText(), {
        fontFamily: FONT_BODY,
        fontSize: Access.fs(big ? 16 : 15),
        fontStyle: '700',
        color: '#d8d2ea',
      })
      .setOrigin(0.5)
      .setAlpha(0);
    const kb = this.input.keyboard;
    if (kb) {
      const h = (e: KeyboardEvent) => {
        if (e.repeat) return;
        if (NEXT_KEYS.has(e.key)) this.d.tap(false);
        else if (SKIP_KEYS.has(e.key)) this.d.tap(true);
      };
      kb.on('keydown', h);
      this.events.once('shutdown', () => kb.off('keydown', h));
    }
    this.draw();
  }

  /** Asansör metin öğeleri (konumsuz): balon (söz) ve gerekçe şeridi; toplam yükseklik ölçek `s` ile. */
  private elevLayout(s: number, availW: number, fs: string, big: boolean) {
    const eh = Math.round(ELEV_H * s),
      pw = Math.round(Math.min(availW, Math.max(ELEV_W * s, 340))),
      maxBw = big ? Math.min(pw, 520) : pw;
    const line = this.add.text(PAD, PAD, this.d.card.s, {
      fontFamily: FONT_BODY,
      fontSize: fs,
      fontStyle: '600',
      color: '#1b1e34',
      lineSpacing: 3,
      wordWrap: { width: maxBw - 2 * PAD, useAdvancedWrap: true },
    });
    const bw = Math.ceil(line.width) + 2 * PAD,
      bh = Math.ceil(line.height) + 2 * PAD,
      bg = this.add.graphics(),
      balloon = this.add.container(0, 0, [bg, line]).setVisible(false);
    // gerekçe şeridi: kâğıt, kırmızı çizgiler, etiket + gövde
    const label = this.add.text(PAD + 2, PAD, 'Fesih gerekçesi', {
      fontFamily: FONT_BODY,
      fontSize: Access.fs(big ? 14 : 12),
      fontStyle: '800',
      color: KIT.bad,
    });
    const body = this.add.text(PAD + 2, PAD + Math.ceil(label.height) + 2, this.d.card.g, {
      fontFamily: FONT_BODY,
      fontSize: fs,
      color: COL.paperInk,
      lineSpacing: 3,
      wordWrap: { width: pw - 2 * PAD - 4, useAdvancedWrap: true },
    });
    const ph = Math.ceil(body.y + body.height) + PAD,
      pg = part(this, 'paper', -3, -3, pw + 9, ph + 11);
    const panel = this.add.container(0, 0, [pg, label, body]).setVisible(false);
    return {
      balloon,
      bg,
      bw,
      bh,
      pw,
      panel,
      total: bh + TAIL + GAP + eh + GAP + ph,
      destroy: () => {
        balloon.destroy();
        panel.destroy();
      },
    };
  }

  /** Balon: koyu kontur, açık zemin, alt gölge; kuyruk kovanın başına doğru (`tx` balona göre x). */
  private drawBalloon(tx: number) {
    const { bg, bw, bh } = this.ui;
    bg.clear();
    bg.fillStyle(0x15171c)
      .fillRect(-1, -3, bw + 2, bh + 6)
      .fillRect(-3, -1, bw + 6, bh + 2)
      .fillRect(1, 1, bw + 5, bh + 5);
    bg.fillStyle(num(KIT.paperHi)).fillRect(0, 0, bw, bh);
    bg.fillStyle(num(KIT.paperSh)).fillRect(0, bh - 2, bw, 2);
    const x = Math.round(Math.max(10, Math.min(bw - 24, tx - 6)));
    for (let i = 0; i < TAIL / 2; i++) {
      const w = 12 - i * 2,
        yy = bh + i * 2;
      bg.fillStyle(0x15171c).fillRect(x + i - 2, yy, w + 4, 2);
      bg.fillStyle(num(KIT.paperHi)).fillRect(x + i, yy, w, 2);
    }
  }

  private hintText() {
    return this.touch ? 'Dokun: devam' : 'Enter: devam';
  }

  update() {
    this.draw();
  }

  /** Saate göre sahneyi çiz; sekans bittiyse kapan. */
  private draw() {
    const f = this.d.clock();
    if (!f) {
      this.scene.stop();
      return;
    }
    // ipucu: kilit açılınca; girdi modu değişirse (dokunmatik ↔ klavye/fare) metin de değişir
    const touch = layout.input === 'touch';
    if (touch !== this.touch) {
      this.touch = touch;
      this.hint.setText(this.hintText());
    }
    this.hint.setAlpha(firedReady(f) ? 1 : 0);
    const slam = f.scene === 'slam',
      t = firedDrawT(f.scene, f.t),
      key = `${f.scene}:${t}`;
    this.slamImg.setVisible(slam);
    this.elevImg.setVisible(!slam);
    this.ui.panel.setVisible(!slam);
    this.ui.balloon.setVisible(!slam && t >= 0.12);
    if (this.broken || key === this.drawn) return;
    this.drawn = key;
    const tex = slam ? this.slam : this.elev;
    try {
      const g = tex.getContext();
      g.imageSmoothingEnabled = false;
      g.save();
      g.clearRect(0, 0, tex.width, tex.height);
      if (slam) firedSlam(g, t, this.env);
      else {
        const head = firedElevator(g, t, this.env),
          tx = Math.round(this.elevImg.x + head.x * this.elevImg.scaleX - this.ui.balloon.x);
        if (tx !== this.ui.tail) {
          this.ui.tail = tx;
          this.drawBalloon(tx);
        }
      }
      g.restore();
      tex.refresh();
    } catch (e) {
      // çizim bozulursa sahne siyah kalır; girdi ve güvenlik süresi GameScene'de, tutanak yine gelir (donma yok)
      this.broken = true;
      Crash.report(e, 'fired');
    }
  }

  /** Atlas/kadro karelerinden çizim ortamı (kovan, kahraman, saat, hareketi azalt). */
  private makeEnv(): FiredEnv {
    const { persona, fig, card, hour } = this.d,
      spr = PERSONA[persona]?.spr ?? persona;
    let killer: Drawable[] = [],
      bust: Drawable | null = null;
    if ('boss' in fig) {
      killer = animFrames(this, ED[fig.boss]?.spr ?? fig.boss);
      bust = bossBustCanvas(this, fig.boss, true);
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
      hero: {
        idle: heroCanvases(this, spr, 'idle') ?? animFrames(this, `${spr}_idle`),
        walk: heroCanvases(this, spr, 'walk') ?? animFrames(this, `${spr}_walk`),
      },
      heroId: persona,
      hour,
      reduce: vsReduced(Access.shake && !Access.noFlash),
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
