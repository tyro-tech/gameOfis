/**
 * Terfi ekranı H (T30f): evrim satırında onay zinciri ritüeli. Amir, Müdür, İK parafları sırayla düşer, sonra altın
 * mühür basılır, mühür sonrası satır görünür. Zamanlama `systems/promo-sheet.ts RITUAL` (toplam < 1 sn); `skip()`
 * kalan adımları animasyonsuz bitirip hemen `done` çağırır (dokunuşla atlama). Çizim yalnız Graphics + Text, tam sayı
 * koordinat, ölçek tween'i yok.
 */
import Phaser from 'phaser';
import { FORM, RITUAL, RITUAL_MS } from '../systems/promo-sheet';
import { FONT_BODY } from './theme';
import { EVO_INK } from './choice-card';

const INK = 0x1b1724,
  BLUE = 0x2d4fa8,
  RED = 0xb3202f,
  GOLD = 0xffd84d;

export interface RitualHooks {
  paraf?: (k: number) => void;
  seal?: () => void;
  done: () => void;
}
export interface Ritual {
  skip(): void;
  readonly over: boolean;
}

/** Paraf karalaması: kutu içinde zikzak (k'ya göre biraz farklı; kozmetik, sabit) */
function scribble(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, k: number) {
  const n = 5 + k,
    pts: Phaser.Math.Vector2[] = [];
  for (let j = 0; j <= n; j++) {
    const px = x + 6 + ((w - 12) * j) / n,
      up = j % 2 === 0;
    pts.push(
      new Phaser.Math.Vector2(
        Math.round(px),
        Math.round(y + h / 2 + (up ? -1 : 1) * (h / 2 - 6) * (j === 0 ? 0.3 : 1)),
      ),
    );
  }
  g.lineStyle(2, BLUE, 1).strokePoints(pts);
}

/**
 * Ritüeli `lift` (satır kabı, merkez orijin) içine, `foot` alanına kurar. `phone`: kutular dar, PC'de solda "ONAY
 * ZİNCİRİ" etiketi. `line`: mühür sonrası satır (havuzdan; null ise yok).
 */
export function playRitual(
  s: Phaser.Scene,
  lift: Phaser.GameObjects.Container,
  foot: { x: number; y: number; w: number; h: number },
  phone: boolean,
  line: string | null,
  hooks: RitualHooks,
): Ritual {
  const L = FORM.ui.chain,
    lab = (x: number, y: number, t: string, size = 12) =>
      s.add.text(x, y, t, { fontFamily: FONT_BODY, fontSize: `${size}px`, fontStyle: '800', color: EVO_INK });
  let x0 = Math.round(foot.x);
  const top = Math.round(foot.y + 2);
  if (!phone) {
    const t = lab(x0, top + 2, L.titlePc)
      .setLetterSpacing(0.8)
      .setLineSpacing(0);
    t.setWordWrapWidth(70, true);
    lift.add(t);
    x0 += 82;
  }
  const seal = phone ? 34 : 40,
    gap = 6,
    bh = phone ? 26 : 30,
    room = foot.w - (x0 - foot.x) - seal - gap * 3,
    bw = Math.max(40, Math.min(phone ? 66 : 76, Math.floor(room / 3)));
  const timers: Phaser.Time.TimerEvent[] = [];
  let over = false,
    step = 0;
  const steps: ((anim: boolean) => void)[] = [];
  // paraflar
  L.roles.forEach((role, k) => {
    steps.push((anim) => {
      const bx = x0 + k * (bw + gap),
        box = s.add.rectangle(bx, top, bw, bh, 0xffffff).setOrigin(0).setStrokeStyle(2, INK),
        g = s.add.graphics(),
        t = lab(bx + bw / 2, top + bh + 2, role).setOrigin(0.5, 0);
      scribble(g, bx, top, bw, bh, k);
      const grp = [box, g, t];
      lift.add(grp);
      if (anim) {
        grp.forEach((o) => ((o as unknown as { alpha: number }).alpha = 0));
        g.y = -6;
        s.tweens.add({ targets: grp, alpha: 1, duration: 90 });
        s.tweens.add({ targets: g, y: 0, duration: 90, ease: 'Quad.In' });
        hooks.paraf?.(k);
      }
    });
  });
  // mühür
  steps.push((anim) => {
    const sx = x0 + 3 * (bw + gap),
      sy = top + Math.round((bh - seal) / 2) + (phone ? 0 : 0),
      box = s.add.rectangle(sx, sy, seal, seal, GOLD).setOrigin(0).setStrokeStyle(2, INK),
      g = s.add.graphics(),
      t = lab(sx + seal / 2, sy + seal + 1, L.seal).setOrigin(0.5, 0);
    g.lineStyle(2, RED, 1).strokeRect(sx + 5, sy + 5, seal - 10, seal - 10);
    g.lineStyle(4, RED, 1).beginPath();
    g.moveTo(sx + 9, sy + seal / 2);
    g.lineTo(sx + seal / 2 - 2, sy + seal - 11);
    g.lineTo(sx + seal - 8, sy + 9);
    g.strokePath();
    const grp = [box, g, t];
    lift.add(grp);
    if (anim) {
      grp.forEach((o) => ((o as unknown as { alpha: number }).alpha = 0));
      s.tweens.add({ targets: grp, alpha: 1, duration: 70 });
      // beyaz parlama söner
      const fl = s.add.rectangle(sx - 4, sy - 4, seal + 8, seal + 8, 0xffffff, 0.9).setOrigin(0);
      lift.add(fl);
      s.tweens.add({ targets: fl, alpha: 0, duration: 200, onComplete: () => fl.destroy() });
    }
    hooks.seal?.();
  });
  // mühür sonrası satır
  steps.push((anim) => {
    if (!line) return;
    const t = lab(Math.round(foot.x), top + bh + 22, line, 13);
    t.setWordWrapWidth(Math.max(80, foot.w), true);
    lift.add(t);
    if (anim) {
      t.alpha = 0;
      s.tweens.add({ targets: t, alpha: 1, duration: 120 });
    }
  });
  const at = [...RITUAL.paraf, RITUAL.seal, RITUAL.line];
  const run = (k: number, anim: boolean) => {
    if (k !== step || !lift.active) return;
    step++;
    steps[k](anim);
  };
  const finish = () => {
    if (over) return;
    over = true;
    timers.forEach((t) => t.remove());
    hooks.done();
  };
  at.forEach((ms, k) => timers.push(s.time.delayedCall(ms, () => run(k, true))));
  timers.push(s.time.delayedCall(RITUAL_MS, finish));
  return {
    skip() {
      if (over) return;
      timers.forEach((t) => t.remove());
      while (step < steps.length) run(step, false);
      finish();
    },
    get over() {
      return over;
    },
  };
}
