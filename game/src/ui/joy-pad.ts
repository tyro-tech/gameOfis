import type Phaser from 'phaser';
import { DPR } from '../platform/dpr';
import { layout } from '../platform/layout-host';
import { uiK } from '../platform/screen';
import { joyVec, knobOffset, type Joy } from '../systems/joystick';
import { Access } from './access';
import { aimIndex, aimPixels, padPixels, type PadPixels } from './joy-pad-art';
import { PAD, padPlace, type PadPlace } from './play-zones';

/** GameScene'in joystick'e açtığı yüz (döngüsel içe aktarma yok) */
export interface PadHost {
  joy: Joy | null;
  /** UIScene her kare yazar: görünür tabanın yeri (mantıksal px) ya da null (gizli: fare/klavye, katman açık) */
  padZone: PadPlace | null;
}

/** bırakınca: topuz yaylanarak (Back.Out) merkeze, taban dinlenme yerine süzülür (ms) */
const KNOB_BACK_MS = 200,
  BASE_BACK_MS = 240,
  /** basılıyken parlama geçişi (ms) */
  LIT_MS = 90,
  /** dururken topuzun saydamlığı: altından geçen düşman seçilir, basınca dolu */
  KNOB_REST = 0.72;

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeOutBack = (t: number) => {
  const c1 = 1.70158,
    c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};

function texture(scene: Phaser.Scene, key: string, art: () => PadPixels) {
  if (scene.textures.exists(key)) return key;
  const p = art(),
    cv = document.createElement('canvas');
  cv.width = p.w;
  cv.height = p.h;
  const g = cv.getContext('2d')!,
    img = g.createImageData(p.w, p.h);
  img.data.set(p.px);
  g.putImageData(img, 0, 0);
  scene.textures.addCanvas(key, cv);
  return key;
}

/**
 * F5S görünür joystick (yalnız dokunmatik; Cenk 2026-12-10). UIScene'de çizilir, girdi GameScene'de (`padZone`):
 * - Dinlenirken ulti'nin karşı alt köşesinde (play-zones `padPlace`), yarı saydam taban + topuz.
 * - Parmak tabanda / sağ alt bölgede: taban yerinde, topuz parmağı izler. Başka yerde başlayan sürükleme: taban
 *   parmağın altına gelir. Bırakınca topuz yaylanarak merkeze, taban dinlenme yerine süzülür.
 * - Basılıyken halka ve topuz dolar, yürünen yönde sarı yay + ok yanar (ölü bölgede yok). Fare/klavye girdisinde ya da katman (terfi kartı, mola, VS kartı, ara sahne, mesai
 *   sonu) açıkken gizli; gizliyken `padZone` null, dokunuş eski (parmağın altında) joystick'e düşer.
 * Ölçek tam sayı: sanat pikseli `PAD.art` mantıksal px, mantıksal px tam sayı cihaz pikseli (`uiK`).
 */
export class JoyPad {
  private c: Phaser.GameObjects.Container;
  private base: Phaser.GameObjects.Image;
  private lit: Phaser.GameObjects.Image;
  private knob: Phaser.GameObjects.Image;
  /** yürünen yön (16 yön); dokusu o yöne ilk gidişte çizilir */
  private aim: Phaser.GameObjects.Image;
  private place: PadPlace | null = null;
  private placeKey = '';
  /** son basılı kare: taban ve topuz (mantıksal px, topuz tabana göre) */
  private hold: { bx: number; by: number; kx: number; ky: number } | null = null;
  /** bırakılış anı ve oradaki hâl */
  private rel: { t: number; bx: number; by: number; kx: number; ky: number } | null = null;
  private litA = 0;
  private lastT = 0;

  constructor(
    scene: Phaser.Scene,
    private host: PadHost,
    /** katman açık mı (gizle) */
    private blocked: () => boolean,
    depth = 7,
  ) {
    const a = PAD.art;
    const img = (key: string, art: () => PadPixels) =>
      scene.add.image(0, 0, texture(scene, key, art)).setScale(a);
    this.base = img('joy_base', () => padPixels('base'));
    this.lit = img('joy_lit', () => padPixels('lit')).setAlpha(0);
    this.aim = img('joy_aim_0', () => aimPixels(0)).setVisible(false);
    this.knob = img('joy_knob', () => padPixels('knob')).setAlpha(KNOB_REST);
    this.c = scene.add.container(0, 0, [this.base, this.lit, this.aim, this.knob]).setDepth(depth);
    this.c.setVisible(false);
    scene.events.once('shutdown', () => {
      this.host.padZone = null;
    });
  }

  /** görünür tabanın kutusu (balon yerleşimi engeli); gizliyken null */
  get rect() {
    return this.c.visible && this.place ? this.place.rect : null;
  }

  update(now: number) {
    const dt = Math.max(0, Math.min(100, now - (this.lastT || now)));
    this.lastT = now;
    const L = layout.current,
      show = L.input === 'touch' && !this.blocked();
    const side = Access.ultiSide,
      key = `${L.W}x${L.H}:${L.safe.l},${L.safe.r},${L.safe.b}:${side}`;
    if (key !== this.placeKey) {
      this.placeKey = key;
      this.place = padPlace(L.W, L.H, L.safe, side);
    }
    const P = this.place!;
    this.host.padZone = show ? P : null;
    this.c.setVisible(show);
    if (!show) {
      this.hold = this.rel = null;
      this.litA = 0;
      return;
    }
    const j = this.host.joy,
      c2l = DPR / uiK(); // CSS px → mantıksal px
    let bx: number, by: number, kx: number, ky: number;
    if (j) {
      const o = knobOffset(j, PAD.travel / c2l);
      bx = j.ox * c2l;
      by = j.oy * c2l;
      kx = o.x * c2l;
      ky = o.y * c2l;
      if (!Number.isFinite(bx + by + kx + ky)) {
        bx = P.cx;
        by = P.cy;
        kx = ky = 0;
      }
      this.hold = { bx, by, kx, ky };
      this.rel = null;
    } else {
      if (this.hold) {
        this.rel = { t: now, ...this.hold };
        this.hold = null;
      }
      const r = this.rel;
      if (r) {
        const tb = Math.min(1, (now - r.t) / BASE_BACK_MS),
          tk = Math.min(1, (now - r.t) / KNOB_BACK_MS),
          eb = easeOutCubic(tb),
          ek = 1 - easeOutBack(tk);
        bx = r.bx + (P.cx - r.bx) * eb;
        by = r.by + (P.cy - r.by) * eb;
        kx = r.kx * ek;
        ky = r.ky * ek;
        if (tb >= 1 && tk >= 1) this.rel = null;
      } else {
        bx = P.cx;
        by = P.cy;
        kx = ky = 0;
      }
    }
    // tam sayı mantıksal px (sanat pikseli cihaz pikseline oturur)
    const X = Math.round(bx),
      Y = Math.round(by);
    this.c.setPosition(X, Y);
    this.knob.setPosition(Math.round(kx), Math.round(ky));
    const want = j ? 1 : 0,
      step = dt / LIT_MS;
    this.litA = want > this.litA ? Math.min(want, this.litA + step) : Math.max(want, this.litA - step);
    this.lit.setAlpha(this.litA);
    this.base.setAlpha(1 - this.litA); // çapraz geçiş: basılıyken halka parlar
    this.knob.setAlpha(KNOB_REST + (1 - KNOB_REST) * this.litA);
    const v = joyVec(j),
      go = v.x !== 0 || v.y !== 0;
    this.aim.setVisible(go);
    if (go) {
      const i = aimIndex(v.x, v.y);
      this.aim.setTexture(texture(this.c.scene, `joy_aim_${i}`, () => aimPixels(i)));
    }
  }

  destroy() {
    this.host.padZone = null;
    this.c.destroy();
  }
}
