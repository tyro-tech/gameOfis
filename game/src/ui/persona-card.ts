import Phaser from 'phaser';
import { PERSONA, ROSTER, WD, type AnyPersonaId, type Persona } from '../data';
import { bars, effects, roleLine } from './persona-info';
import { rosterBust } from './rosterArt';
import { COL, FONT_BODY, FONT_PIX } from './theme';

/**
 * Persona seçim kartı (türdeki yaygın düzen: mekanik şablonlu ve kuru, mizah ayrı satırda):
 *   LAKAP                         rol · yaş
 *   🧋 Silah   +%20 XP   −%10 hasar        ← silahlar + etkiler, sığmazsa alt satıra akar
 *   Can ▮▮▯▯▯   Hız ▮▮▮▮▯                  ← personalar arasında göreli (2–5 dolu)
 *   "Alıntı"                               ← yer yoksa gizlenir
 * Etkiler persona verisinden üretilir (elle yazılmaz, sayılar değişince kart da değişir).
 * Kilitli / "Yakında" kartı (kısa): fotoğraf (sprite ya da ui/rosterArt büstü; kilitliyken siluet) üstünde
 * damga, yanında lakap · rol, tek satır tanım, açılma koşulu + ilerleme (Yakında'da alıntı).
 *   open   — oynanabilir ve açık: seçilir
 *   locked — kilitli: koşul + "İK ONAYI BEKLENİYOR"
 *   soon   — açıldı ama henüz oynanamıyor (silah/sprite yok): "YAKINDA", seçilmez
 */
const INK = COL.paperInk,
  SOFT = '#6b6480',
  GOOD = '#1f7a45',
  STAMP_RED = 0xc2384f,
  STAMP_GREEN = 0x1f7a45,
  STAMP_BLUE = 0x3a6fb0;

export type CardState = 'open' | 'locked' | 'soon';

export interface CardOpts {
  id: AnyPersonaId;
  cx: number;
  cy: number;
  w: number;
  h: number;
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
  /** damganın yeri (fotoğrafın alt kısmı) */
  private stampAt: [number, number];
  private t: (
    x: number,
    y: number,
    s: string,
    st: Phaser.Types.GameObjects.Text.TextStyle,
  ) => Phaser.GameObjects.Text;
  constructor(
    private scene: Phaser.Scene,
    readonly o: CardOpts,
  ) {
    const { w, h, state } = o,
      P = o.id in PERSONA ? PERSONA[o.id as keyof typeof PERSONA] : null,
      k = state === 'open' ? (h >= 136 ? 4 : h >= 100 ? 3 : 2) : 2, // büyük kartta sprite büyür
      L = -w / 2 + [0, 0, 84, 108, 124][k], // metin sol kenarı
      picX = -w / 2 + 20 + 10 * k;
    const c = (this.c = scene.add.container(o.cx, o.cy));
    this.bg = scene.add
      .rectangle(0, 0, w, h, state === 'locked' ? 0xd8d1c2 : COL.paper)
      .setStrokeStyle(3, COL.postitN, 0);
    if (P) {
      // Atlas karelerinin pivotu ayakta (y = 31/34; play() her karede geri yükler), konum = ayak.
      // Ayaklar kartın altına otursun; kart sprite'tan kısaysa sprite dikeyde ortalansın.
      const fits = 34 * k <= h - 6;
      this.pic = scene.add
        .sprite(picX, fits ? h / 2 - 4 - 3 * k : 14 * k, 'sp', `${P.spr}_idle_0`)
        .setScale(k)
        .play(`${P.spr}_idle`);
    } else this.pic = scene.add.image(picX, 0, rosterBust(scene, o.id as keyof typeof ROSTER)).setScale(2);
    if (state === 'locked') {
      this.pic.setTint(0x2a2438).setAlpha(0.85);
      if (this.pic instanceof Phaser.GameObjects.Sprite) this.pic.stop();
    }
    this.stampAt = [picX, h / 2 - 15];
    c.add([this.bg, this.pic]);
    this.t = (x, y, s, st) => {
      const t = scene.add.text(x, y, s, { fontFamily: FONT_BODY, fontSize: '11px', color: INK, ...st });
      c.add(t);
      return t;
    };
    if (state === 'open' && P) this.full(P, L);
    else this.brief(L);
    this.bg.setInteractive({ useHandCursor: true }).on('pointerup', (p: Phaser.Input.Pointer) => {
      if (o.gate && !o.gate(p)) return;
      if (state === 'open') o.onTap();
      else this.nope();
    });
  }
  private get lakapName() {
    const id = this.o.id;
    return id in PERSONA ? PERSONA[id as keyof typeof PERSONA] : ROSTER[id as keyof typeof ROSTER];
  }
  /** üst satır: lakap solda, rol · yaş sağda (sığmazsa gizli) */
  private top(L: number, T: number, tight: boolean, soft: boolean) {
    const R = this.o.w / 2 - 10,
      E = this.lakapName;
    const lakap = this.t(L, T + (tight ? 4 : 7), E.lakap, {
      fontFamily: FONT_PIX,
      fontSize: '19px',
      color: soft ? SOFT : INK,
    });
    const role = this.t(R, T + (tight ? 9 : 12), roleLine(E), { color: SOFT }).setOrigin(1, 0);
    if (role.x - role.width < lakap.x + lakap.width + 6) role.setVisible(false);
    return lakap.y + lakap.height + (tight ? 0 : 2);
  }
  /** açık kart: silahlar + etkiler, Can/Hız, alıntı */
  private full(P: Persona, L: number) {
    const { w, h } = this.o,
      R = w / 2 - 10,
      tight = h < 74,
      // içerik ~84 px; büyük kartta dikey ortala
      T = -h / 2 + (h >= 100 ? Math.round((h - 84) / 2) - 7 : 0),
      t = this.t;
    let y = T + (tight ? 4 : 7);
    if (tight) {
      const lakap = t(L, y, P.lakap, { fontFamily: FONT_PIX, fontSize: '19px', color: INK });
      y = lakap.y + lakap.height;
    } else y = this.top(L, T, false, false);
    // silahlar + etkiler, sığmazsa alt satıra akar
    const chips: [string, string, string][] = [P.start, P.start2]
      .filter((id): id is string => !!id)
      .map((id) => [`${WD[id].icon} ${WD[id].name}`, INK, '700']);
    for (const e of effects(P)) chips.push([e, GOOD, '800']);
    let x = L;
    const LINE = 14;
    for (const [s, col, fw] of chips) {
      const ch = t(x, y, s, { color: col, fontStyle: fw });
      if (x > L && x + ch.width > R) {
        x = L;
        y += LINE;
        ch.setPosition(x, y);
      }
      x += ch.width + 9;
    }
    y += LINE + (tight ? 1 : 3);
    // can / hız çubukları
    const b = bars(P),
      g = this.scene.add.graphics();
    this.c.add(g);
    let bx = L;
    for (const [label, n] of [
      ['Can', b.hp],
      ['Hız', b.spd],
    ] as const) {
      const lt = t(bx, y - 1, label, { fontSize: '10px', fontStyle: '800', color: SOFT });
      bx += lt.width + 4;
      for (let i = 0; i < 5; i++) g.fillStyle(i < n ? 0x3c3650 : 0xcfc7b6).fillRect(bx + i * 8, y + 2, 6, 7);
      bx += 5 * 8 + 12;
    }
    y += 13;
    // alıntı (yer varsa)
    const q = t(L, y + 1, P.q, { fontStyle: 'italic', color: SOFT, wordWrap: { width: R - L } });
    if (q.y + q.height > h / 2 - 3) q.destroy();
  }
  /** kilitli / yakında: tek satır tanım + koşul (ya da alıntı), fotoğrafta damga */
  private brief(L: number) {
    const { w, h, state, id } = this.o,
      R = w / 2 - 10,
      t = this.t,
      locked = state === 'locked',
      P = id in PERSONA ? PERSONA[id as keyof typeof PERSONA] : null;
    let y = this.top(L, -h / 2, false, locked);
    // tanım: oynanabilir personada silah · etkiler, açılacaklarda GDD'deki pasif
    const def = P
      ? [P.start, P.start2]
          .filter((s): s is string => !!s)
          .map((s) => `${WD[s].icon} ${WD[s].name}`)
          .concat(effects(P))
          .join(' · ')
      : ROSTER[id as keyof typeof ROSTER].txt;
    const d = t(L, y, def, { color: locked ? '#4a4360' : INK, wordWrap: { width: R - L }, lineSpacing: -1 });
    y = d.y + d.height + 3;
    if (locked)
      t(L, y, `🔒 ${this.o.hint}${this.o.progress ? `  ·  ${this.o.progress}` : ''}`, {
        fontStyle: '800',
        color: '#3c3650',
      });
    else {
      const E = P ?? ROSTER[id as keyof typeof ROSTER];
      t(L, y, E.q, { fontStyle: 'italic', color: SOFT, wordWrap: { width: R - L } });
    }
    if (locked) this.stamp(['İK ONAYI', 'BEKLENİYOR'], STAMP_RED).setAlpha(0.9);
    else this.stamp(['YAKINDA'], STAMP_BLUE);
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
