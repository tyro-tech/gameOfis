import Phaser from 'phaser';
import { PERSONA, WD, type Persona, type PersonaId } from '../data';
import { COL, FONT_BODY, FONT_PIX } from './theme';

/**
 * Persona seçim kartı (türdeki yaygın düzen: mekanik şablonlu ve kuru, mizah ayrı satırda):
 *   LAKAP                         rol · yaş
 *   🧋 Silah   +%20 XP   −%10 hasar        ← silahlar + etkiler, sığmazsa alt satıra akar
 *   Can ▮▮▯▯▯   Hız ▮▮▮▮▯                  ← personalar arasında göreli (2–5 dolu)
 *   "Alıntı"                               ← yer yoksa gizlenir
 * Etkiler persona verisinden üretilir (elle yazılmaz, sayılar değişince kart da değişir).
 * Kilitli kart: siluet, "İK ONAYI BEKLENİYOR" damgası ve açılma koşulu.
 */
const INK = COL.paperInk,
  SOFT = '#6b6480',
  GOOD = '#1f7a45',
  STAMP_RED = 0xc2384f,
  STAMP_GREEN = 0x1f7a45;

/** "Pınar · yeni mezun (23)" → "yeni mezun · 23" */
export function roleLine(P: Persona) {
  const role = P.name.split(' · ').slice(1).join(' · ');
  return role.replace(/\s*\((\d+)\)\s*$/, ' · $1');
}
/** Persona verisinden kısa etki etiketleri (hepsi artı yönlü). */
export function effects(P: Persona) {
  const out: string[] = [];
  const pct = (v: number) => Math.round(Math.abs(v) * 100);
  if (P.xpMul > 1) out.push(`+%${pct(P.xpMul - 1)} XP`);
  if (P.dmgTaken < 1) out.push(`−%${pct(1 - P.dmgTaken)} hasar`);
  if (P.cdMul && P.cdMul < 1) out.push(`+%${pct(1 - P.cdMul)} atış hızı`);
  if (P.magnet && P.magnet > 1) out.push(`+%${pct(P.magnet - 1)} toplama menzili`);
  if (P.revive) out.push(P.revive > 1 ? `${P.revive} kez ölmez` : '1 kez ölmez');
  return out;
}
/** Can ve hız: personalar arasında göreli 2–5 çubuk. */
export function bars(P: Persona) {
  const all = Object.values(PERSONA);
  const rel = (v: number, xs: number[]) => {
    const lo = Math.min(...xs),
      hi = Math.max(...xs);
    return hi === lo ? 3 : 2 + Math.round((3 * (v - lo)) / (hi - lo));
  };
  return {
    hp: rel(
      P.hp,
      all.map((p) => p.hp),
    ),
    spd: rel(
      P.spd,
      all.map((p) => p.spd),
    ),
  };
}

export interface CardOpts {
  id: PersonaId;
  cx: number;
  cy: number;
  w: number;
  h: number;
  locked: boolean;
  hint: string;
  progress: string;
  onTap: () => void;
  /** dokunuş geçerli mi (kaydırma alanı: sürükleme değil, alanın içinde) */
  gate?: (p: Phaser.Input.Pointer) => boolean;
}

export class PersonaCard {
  readonly c: Phaser.GameObjects.Container;
  readonly bg: Phaser.GameObjects.Rectangle;
  readonly spr: Phaser.GameObjects.Sprite;
  constructor(
    private scene: Phaser.Scene,
    readonly o: CardOpts,
  ) {
    const P = PERSONA[o.id],
      { w, h, locked } = o,
      k = h >= 136 ? 4 : h >= 100 ? 3 : 2, // büyük kartta (ilk ekranı dolduran açık personalar) sprite büyür
      L = -w / 2 + [0, 0, 84, 108, 124][k], // metin sol kenarı
      R = w / 2 - 10,
      tight = h < 74,
      // içerik ~84 px; büyük kartta dikey ortala
      T = -h / 2 + (h >= 100 ? Math.round((h - 84) / 2) - 7 : 0);
    const c = (this.c = scene.add.container(o.cx, o.cy));
    this.bg = scene.add
      .rectangle(0, 0, w, h, locked ? 0xd8d1c2 : COL.paper)
      .setStrokeStyle(3, COL.postitN, 0);
    // Atlas karelerinin pivotu ayakta (y = 31/34; play() her karede geri yükler), konum = ayak.
    // Ayaklar kartın altına otursun; kart sprite'tan kısaysa sprite dikeyde ortalansın.
    const fits = 34 * k <= h - 6;
    this.spr = scene.add
      .sprite(-w / 2 + 20 + 10 * k, fits ? h / 2 - 4 - 3 * k : 14 * k, 'sp', `${P.spr}_idle_0`)
      .setScale(k)
      .play(`${P.spr}_idle`);
    if (locked) this.spr.setTint(0x2a2438).setAlpha(0.85).stop();
    c.add([this.bg, this.spr]);
    const t = (x: number, y: number, s: string, st: Phaser.Types.GameObjects.Text.TextStyle) => {
      const o = scene.add.text(x, y, s, { fontFamily: FONT_BODY, fontSize: '11px', color: INK, ...st });
      c.add(o);
      return o;
    };
    // 1) lakap + rol · yaş
    const lakap = t(L, T + (tight ? 4 : 7), P.lakap, {
      fontFamily: FONT_PIX,
      fontSize: '19px',
      color: locked ? SOFT : INK,
    });
    let y = lakap.y + lakap.height + (tight ? 0 : 2);
    if (!tight || locked) {
      const role = t(R, T + (tight ? 9 : 12), roleLine(P), { color: SOFT });
      role.setOrigin(1, 0);
      if (role.x - role.width < lakap.x + lakap.width + 6) role.setVisible(false);
    }
    if (locked) {
      t(L, y + 2, `🔒 ${o.hint}${o.progress ? `  ${o.progress}` : ''}`, {
        fontStyle: '600',
        color: '#3c3650',
      });
      this.stamp('İK ONAYI BEKLENİYOR', STAMP_RED, R - 4, h / 2 - 14).setAlpha(0.85);
    } else {
      // 2) silahlar + etkiler, sığmazsa alt satıra akar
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
      // 3) can / hız çubukları
      const b = bars(P),
        g = scene.add.graphics();
      c.add(g);
      let bx = L;
      for (const [label, n] of [
        ['Can', b.hp],
        ['Hız', b.spd],
      ] as const) {
        const lt = t(bx, y - 1, label, { fontSize: '10px', fontStyle: '800', color: SOFT });
        bx += lt.width + 4;
        for (let i = 0; i < 5; i++) {
          g.fillStyle(i < n ? 0x3c3650 : 0xcfc7b6).fillRect(bx + i * 8, y + 2, 6, 7);
        }
        bx += 5 * 8 + 12;
      }
      y += 13;
      // 4) alıntı (yer varsa)
      const q = t(L, y + 1, P.q, { fontStyle: 'italic', color: SOFT, wordWrap: { width: R - L } });
      if (q.y + q.height > h / 2 - 3) q.destroy();
    }
    this.bg.setInteractive({ useHandCursor: true }).on('pointerup', (p: Phaser.Input.Pointer) => {
      if (o.gate && !o.gate(p)) return;
      if (locked) this.nope();
      else o.onTap();
    });
  }
  /** Lastik damga: çerçeveli, eğik. */
  private stamp(label: string, color: number, right: number, cy: number, fill = false) {
    const hex = '#' + color.toString(16).padStart(6, '0');
    const txt = this.scene.add
      .text(0, 0, label, { fontFamily: FONT_BODY, fontSize: '11px', fontStyle: '800', color: hex })
      .setOrigin(0.5);
    const box = this.scene.add
      .rectangle(0, 0, txt.width + 12, txt.height + 6)
      .setStrokeStyle(2, color)
      .setFillStyle(COL.paper, fill ? 1 : 0);
    const s = this.scene.add.container(right - box.width / 2, cy, [box, txt]).setAngle(-7);
    this.c.add(s);
    return s;
  }
  setSelected(on: boolean) {
    this.bg.setStrokeStyle(3, on ? COL.postitN : 0x000000, on ? 1 : 0);
    if (!this.o.locked) this.spr.play(`${PERSONA[this.o.id].spr}_${on ? 'walk' : 'idle'}`, true);
  }
  /** Kilitliye dokunuldu: kısa sallanma. */
  private nope() {
    this.scene.tweens.add({ targets: this.c, x: this.o.cx + 5, duration: 45, yoyo: true, repeat: 2 });
  }
  /** Açılış töreni: "İK ONAYLADI" damgası çakılır, sonra söner. */
  celebrate(delay: number, onSlam: () => void) {
    const s = this.stamp('İK ONAYLADI', STAMP_GREEN, this.o.w / 2 - 14, this.o.h / 2 - 14, true)
      .setScale(2.4)
      .setAlpha(0);
    this.scene.tweens.chain({
      targets: s,
      tweens: [
        { scale: 1, alpha: 1, delay, duration: 160, ease: 'Cubic.In', onComplete: onSlam },
        { alpha: 0, delay: 1800, duration: 400 },
      ],
    });
  }
}
