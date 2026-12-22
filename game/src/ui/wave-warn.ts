import Phaser from 'phaser';
import { addOfficeArtTexture } from '../art/office-art';
import { OUTLINE, PIX_EM } from './bubble-art';
import { FONT_PIX } from './theme';
import {
  ARROW_K,
  WARN_FILL,
  blinkOn,
  placeWarns,
  warnText,
  type Rect,
  type WarnDraw,
  type WarnFrame,
  type WarnOut,
} from './wave-warn-place';

/**
 * E2 grup uyarı rozeti (çizim; yerleşim saf `wave-warn-place.ts`, veri `systems/waves.ts` `warnings`). Sarı zemin,
 * 1 sanat pikseli koyu kontur, 12×12 bölge ikonu (`office` dokusu, `zone_<ikon>_0`) ve tahmini sayı ("×8"); ekran
 * dışında kenarda kaynağa bakan küçük sarı ok (boss oku büyük renkli daire: ayırt edilir). Ses yok. Ok en çok
 * `BLINK_HZ` kez yanıp söner (≤ 3/sn, WCAG 2.3.1); azaltılmış harekette sabit. En çok 3 rozet (havuz).
 */

/** havuz: aynı anda en çok rozet (performans; veri `waves.warnMax` de 3) */
const POOL = 3;
/** belirme süresi (gerçek sn) */
const FADE_S = 0.15;

export class WaveWarnView {
  private g: Phaser.GameObjects.Graphics;
  private icons: Phaser.GameObjects.Image[] = [];
  private texts: Phaser.GameObjects.Text[] = [];
  private shown = false;
  /** son karede çizilen rozetler (headless denetim) */
  last: WarnOut[] = [];

  constructor(
    private scene: Phaser.Scene,
    private depth = 5,
  ) {
    addOfficeArtTexture(scene);
    this.g = scene.add.graphics().setDepth(depth);
  }

  private slot(i: number) {
    if (!this.icons[i]) {
      this.icons[i] = this.scene.add
        .image(0, 0, 'office', 'zone_elevator_0')
        .setOrigin(0)
        .setDepth(this.depth);
      this.texts[i] = this.scene.add
        .text(0, 0, '', { fontFamily: FONT_PIX, fontSize: '16px', color: '#15171c' })
        .setOrigin(0, 0.5)
        .setDepth(this.depth);
    }
    return { icon: this.icons[i], text: this.texts[i] };
  }

  /** Hepsini gizle (uyarı yok). */
  clear() {
    if (!this.shown) return;
    this.shown = false;
    this.last = [];
    this.g.clear();
    for (const o of [...this.icons, ...this.texts]) o.setVisible(false);
  }

  /**
   * Çiz. `u`: sanat pikseli (cihaz px), `k`: arayüz ölçeği (cihaz px / mantıksal px); kutular cihaz px ızgarasında.
   * `o`: oyuncunun ekran noktası (ok yönü), `avoid`: örtülmeyecekler. `still`: azaltılmış hareket.
   */
  draw(
    items: WarnDraw[],
    fr: WarnFrame,
    o: { x: number; y: number },
    avoid: Rect[],
    u: number,
    k: number,
    still: boolean,
  ) {
    if (!items.length) return this.clear();
    const tex = this.scene.textures.get('office'),
      fs = `${(PIX_EM * u) / k}px`,
      n = Math.min(POOL, items.length);
    // ölçü (cihaz px): kontur 1 + iç pay 1 + ikon + 2 + yazı + 2 + kontur 1
    const sizes: { w: number; h: number; iw: number; ih: number }[] = [];
    for (let i = 0; i < n; i++) {
      const it = items[i],
        { icon, text } = this.slot(i),
        fn = tex.has(`zone_${it.icon}_0`) ? `zone_${it.icon}_0` : 'zone_elevator_0';
      if (icon.frame.name !== fn) icon.setFrame(fn);
      const t = warnText(it.n, it.label);
      if (text.text !== t) text.setText(t);
      if (text.style.fontSize !== fs) text.setFontSize(fs);
      const iw = icon.frame.width,
        ih = icon.frame.height,
        tw = Math.ceil(text.width * k),
        w = (1 + 1 + iw + 2 + 2 + 1) * u + tw,
        h = (1 + 1 + ih + 1 + 1) * u;
      sizes.push({ w: w / k, h: h / k, iw, ih });
    }
    const out = placeWarns(
      items.slice(0, n).map((it, i) => ({ sx: it.sx, sy: it.sy, w: sizes[i].w, h: sizes[i].h })),
      fr,
      o,
      avoid,
      POOL,
    );
    const g = this.g,
      q = (v: number) => Math.round(v * k) / k, // cihaz px ızgarası
      p = u / k; // sanat pikseli (mantıksal)
    g.clear();
    this.last = [];
    this.shown = true;
    for (let i = 0; i < this.icons.length; i++) {
      const r = i < n ? out[i] : null,
        { icon, text } = this.slot(i);
      icon.setVisible(!!r);
      text.setVisible(!!r);
      if (!r) continue;
      const it = items[i],
        a = Math.min(1, Math.max(0, it.age) / FADE_S),
        x = q(r.x),
        y = q(r.y),
        { w, h, ih } = sizes[i];
      this.last.push(r);
      if (r.kind === 'edge' && blinkOn(it.age, still)) {
        // küçük üçgen ok: tabanı rozetin kaynağa bakan kenarında, ucu kaynağa doğru (koyu kontur + sarı)
        const c = Math.cos(r.ang),
          s = Math.sin(r.ang),
          L = h * ARROW_K,
          bx = r.ax - c * L,
          by = r.ay - s * L,
          half = L * 0.8,
          tri = (grow: number, col: number) =>
            g
              .fillStyle(col, a)
              .fillTriangle(
                r.ax + c * grow,
                r.ay + s * grow,
                bx - s * (half + grow) - c * grow,
                by + c * (half + grow) - s * grow,
                bx + s * (half + grow) - c * grow,
                by - c * (half + grow) - s * grow,
              );
        tri(p, OUTLINE);
        tri(0, WARN_FILL);
      }
      g.fillStyle(OUTLINE, a).fillRect(x, y, q(w), q(h));
      g.fillStyle(WARN_FILL, a).fillRect(x + p, y + p, q(w) - 2 * p, q(h) - 2 * p);
      icon
        .setScale(p)
        .setPosition(x + 2 * p, y + 2 * p)
        .setAlpha(a);
      text.setPosition(x + (2 + sizes[i].iw + 2) * p, q(y + 2 * p + (ih * p) / 2)).setAlpha(a);
    }
  }

  destroy() {
    this.g.destroy();
    for (const o of [...this.icons, ...this.texts]) o.destroy();
    this.icons = [];
    this.texts = [];
  }
}
