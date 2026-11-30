import Phaser from 'phaser';
import { PERSONA, ROSTER, WD, type AnyPersonaId } from '../data';
import { bars, effects, nameLine } from './persona-info';
import { rosterBust } from './rosterArt';
import { hasIcon } from './icons';
import { COL, FONT_BODY, FONT_PIX } from './theme';

/**
 * Persona seçim kartı. Açık ve kilitli kartta aynı hiyerarşi (yukarıdan aşağı):
 *   LAKAP                                   (büyük, pixel)
 *   Ad · unvan · yaş                        (küçük, soluk)
 *   ┃ Motto                                 (alıntı bloğu: sol çizgi, kalın, düz, sıcak renk — ara sahnedeki gibi)
 *   🧋 Silah  +%20 XP  −%10 hasar           (silahlar + etkiler veriden; açılacaklarda tek satır pasif)
 *   Can ▮▮▯▯▯   Hız ▮▮▮▮▯                   (oynanabilir personada, göreli 2–5)
 *   🔒 Açılma koşulu · ilerleme             (yalnızca kilitliyken, en altta)
 * Yükseklik içerikten gelir (en az `minH`): küçük ekranda yazı taşmaz, kart uzar, liste kayar.
 * Fotoğraf: oynanabilir personada animasyonlu sprite, açılacaklarda ui/rosterArt büstü; kilitliyken siluet,
 * damga fotoğrafın üstünde ("İK ONAYI BEKLENİYOR" / "YAKINDA" / açılış töreninde "İK ONAYLADI").
 *   open   — oynanabilir ve açık: seçilir
 *   locked — kilitli: koşul + ilerleme
 *   soon   — açıldı ama henüz oynanamıyor (silah/sprite yok): seçilmez
 */
const INK = COL.paperInk,
  SOFT = '#6b6480',
  GOOD = '#1f7a45',
  MOTTO = '#8a4b12',
  MOTTO_BAR = 0xe6b422,
  STAMP_RED = 0xc2384f,
  STAMP_GREEN = 0x1f7a45,
  STAMP_BLUE = 0x3a6fb0;

export type CardState = 'open' | 'locked' | 'soon';

export interface CardOpts {
  id: AnyPersonaId;
  cx: number;
  /** kartın üst kenarı (içerik container'ında) */
  top: number;
  w: number;
  /** en az yükseklik; içerik daha uzunsa kart uzar */
  minH: number;
  state: CardState;
  hint: string;
  progress: string;
  onTap: () => void;
  /** dokunuş geçerli mi (kaydırma alanı: sürükleme değil, alanın içinde) */
  gate?: (p: Phaser.Input.Pointer) => boolean;
}

export class PersonaCard {
  readonly c: Phaser.GameObjects.Container;
  readonly bg: Phaser.GameObjects.Rectangle;
  /** fotoğraf: oynanabilir personada animasyonlu sprite, diğerlerinde büst */
  readonly pic: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
  /** gerçek yükseklik ve merkez (içerikten) */
  readonly h: number;
  readonly cy: number;
  private stampAt: [number, number];
  constructor(
    private scene: Phaser.Scene,
    readonly o: CardOpts,
  ) {
    const { w, state, id } = o,
      P = id in PERSONA ? PERSONA[id as keyof typeof PERSONA] : null,
      E = P ?? ROSTER[id as keyof typeof ROSTER],
      k = P && state === 'open' ? (o.minH >= 136 ? 4 : o.minH >= 100 ? 3 : 2) : 2, // büyük kartta sprite büyür
      L = -w / 2 + [0, 0, 84, 108, 124][k], // metin sol kenarı
      R = w / 2 - 10,
      picX = -w / 2 + 20 + 10 * k,
      locked = state === 'locked';
    // --- metin bloğu (üstten, y = 0) ---
    const inner = scene.add.container(0, 0);
    const t = (x: number, y: number, s: string, st: Phaser.Types.GameObjects.Text.TextStyle) => {
      const o = scene.add.text(x, y, s, { fontFamily: FONT_BODY, fontSize: '11px', color: INK, ...st });
      inner.add(o);
      return o;
    };
    let y = 8;
    // 1) lakap
    const lakap = t(L, y, E.lakap, {
      fontFamily: FONT_PIX,
      fontSize: '19px',
      color: locked ? '#4a4360' : INK,
    });
    y += lakap.height - 1;
    // 2) ad · unvan · yaş
    const nm = t(L, y, nameLine(E), { color: SOFT, wordWrap: { width: R - L } });
    y += nm.height + 6;
    // 3) motto: alıntı bloğu
    const mq = t(L + 9, y, E.q.replace(/^"|"$/g, ''), {
      fontSize: '12px',
      fontStyle: '800',
      color: MOTTO,
      wordWrap: { width: R - L - 9 },
      lineSpacing: 1,
    });
    const bar = scene.add.rectangle(L, y + 1, 3, mq.height - 2, MOTTO_BAR).setOrigin(0);
    inner.add(bar);
    y += mq.height + 7;
    // 4) silah / pasif / istatistik
    if (P) {
      // silah: pixel ikon (ui/icons.ts) + ad; etkiler yeşil
      const chips: [string, string, string, string?][] = [P.start, P.start2]
        .filter((s): s is string => !!s)
        .map((s): [string, string, string, string] => [WD[s].name, INK, '700', s]);
      for (const e of effects(P)) chips.push([e, GOOD, '800']);
      let x = L;
      const LINE = 16;
      for (const [s, col, fw, icon] of chips) {
        const ic =
            icon && hasIcon(scene, icon) ? scene.add.image(0, 0, `ic_${icon}`).setOrigin(0, 0.5) : null,
          iw = ic ? ic.width + 3 : 0,
          ch = t(x + iw, y, s, { color: col, fontStyle: fw });
        if (x > L && x + iw + ch.width > R) {
          x = L;
          y += LINE;
          ch.setPosition(x + iw, y);
        }
        if (ic) {
          ic.setPosition(x - 2, y + ch.height / 2);
          inner.add(ic);
        }
        x += iw + ch.width + 9;
      }
      y += LINE + 1;
      const b = bars(P),
        g = scene.add.graphics();
      inner.add(g);
      let bx = L;
      for (const [label, n] of [
        ['Can', b.hp],
        ['Hız', b.spd],
      ] as const) {
        const lt = t(bx, y - 1, label, { fontSize: '10px', fontStyle: '800', color: SOFT });
        bx += lt.width + 4;
        for (let i = 0; i < 5; i++)
          g.fillStyle(i < n ? 0x3c3650 : 0xcfc7b6).fillRect(bx + i * 8, y + 2, 6, 7);
        bx += 5 * 8 + 12;
      }
      y += 13;
    } else {
      const d = t(L, y, ROSTER[id as keyof typeof ROSTER].txt, {
        wordWrap: { width: R - L },
        lineSpacing: -1,
      });
      y += d.height + 2;
    }
    // 5) kilitliyse: açılma koşulu + ilerleme
    if (locked) {
      y += 3;
      const cnd = t(L, y, `🔒 ${o.hint}${o.progress ? `  ·  ${o.progress}` : ''}`, {
        fontStyle: '800',
        color: '#3c3650',
        wordWrap: { width: R - L },
      });
      y += cnd.height;
    }
    y += 8;
    // --- kart: içerik kadar (en az minH), içerik dikeyde ortalı ---
    const h = (this.h = Math.max(o.minH, Math.ceil(y)));
    this.cy = o.top + h / 2;
    inner.setY(-h / 2 + Math.round((h - y) / 2));
    const c = (this.c = scene.add.container(o.cx, this.cy));
    this.bg = scene.add
      .rectangle(0, 0, w, h, locked ? 0xd8d1c2 : COL.paper)
      .setStrokeStyle(3, COL.postitN, 0);
    if (P) {
      // Atlas karelerinin pivotu ayakta (y = 31/34; play() her karede geri yükler), konum = ayak.
      const fits = 34 * k <= h - 6;
      this.pic = scene.add
        .sprite(picX, fits ? h / 2 - 4 - 3 * k : 14 * k, 'sp', `${P.spr}_idle_0`)
        .setScale(k)
        .play(`${P.spr}_idle`);
    } else this.pic = scene.add.image(picX, 0, rosterBust(scene, id as keyof typeof ROSTER)).setScale(2);
    if (locked) {
      this.pic.setTint(0x2a2438).setAlpha(0.85);
      if (this.pic instanceof Phaser.GameObjects.Sprite) this.pic.stop();
    }
    this.stampAt = [picX, h / 2 - 15];
    c.add([this.bg, this.pic, inner]);
    if (locked) this.stamp(['İK ONAYI', 'BEKLENİYOR'], STAMP_RED).setAlpha(0.9);
    else if (state === 'soon') this.stamp(['YAKINDA'], STAMP_BLUE);
    this.bg.setInteractive({ useHandCursor: true }).on('pointerup', (p: Phaser.Input.Pointer) => {
      if (o.gate && !o.gate(p)) return;
      if (state === 'open') o.onTap();
      else this.nope();
    });
  }
  /** Lastik damga: çerçeveli, eğik; fotoğrafın üstüne basılır. */
  private stamp(lines: string[], color: number, fill = false) {
    const hex = '#' + color.toString(16).padStart(6, '0');
    const txt = this.scene.add
      .text(0, 0, lines.join('\n'), {
        fontFamily: FONT_BODY,
        fontSize: lines.length > 1 ? '9px' : '11px',
        fontStyle: '800',
        color: hex,
        align: 'center',
        lineSpacing: -2,
      })
      .setOrigin(0.5);
    const box = this.scene.add
      .rectangle(0, 0, txt.width + 8, txt.height + 4)
      .setStrokeStyle(2, color)
      .setFillStyle(COL.paper, fill ? 1 : 0.55);
    const s = this.scene.add.container(this.stampAt[0], this.stampAt[1], [box, txt]).setAngle(-9);
    this.c.add(s);
    return s;
  }
  setSelected(on: boolean) {
    this.bg.setStrokeStyle(3, on ? COL.postitN : 0x000000, on ? 1 : 0);
    const P = PERSONA[this.o.id as keyof typeof PERSONA];
    if (this.o.state === 'open' && P && this.pic instanceof Phaser.GameObjects.Sprite)
      this.pic.play(`${P.spr}_${on ? 'walk' : 'idle'}`, true);
  }
  /** Seçilemeyene dokunuldu: kısa sallanma. */
  private nope() {
    this.scene.tweens.add({ targets: this.c, x: this.o.cx + 5, duration: 45, yoyo: true, repeat: 2 });
  }
  /** Açılış töreni: "İK ONAYLADI" damgası fotoğrafa çakılır, sonra söner. */
  celebrate(delay: number, onSlam: () => void) {
    const s = this.stamp(['İK', 'ONAYLADI'], STAMP_GREEN, true).setScale(2.4).setAlpha(0);
    this.scene.tweens.chain({
      targets: s,
      tweens: [
        { scale: 1, alpha: 1, delay, duration: 160, ease: 'Cubic.In', onComplete: onSlam },
        { alpha: 0, delay: 1800, duration: 400 },
      ],
    });
  }
}
