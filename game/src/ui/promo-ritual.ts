/**
 * Terfi ekranı H: evrim satırı seçilince onay zinciri ritüeli (T30f; T12 okunur sürüm, Cenk 2026-12-13). Formun
 * altında (seçilmeyen, sönük satırların üstünde) kendi paneli: Amir, Müdür, İK parafı alt alta düşer, her biri kendi
 * havuz satırıyla (Amir/Müdür küçük, İK büyük; Pınar'ın önerisi), sonra altın mühür ve mühür satırı (büyük). Zamanlama
 * ve dokunuş kuralı saf modülde (`systems/promo-sheet.ts RITUAL`, `ritualTap`, `ritualEnd`). Boş havuzun yuvası
 * çizilmez. Hareketi azalt: her şey baştan görünür, süre aynı. Çizim yalnız Graphics + Text, tam sayı koordinat,
 * ölçek tween'i yok.
 */
import Phaser from 'phaser';
import { FORM, RITUAL, ritualEnd, ritualTap, type RitualClock } from '../systems/promo-sheet';
import { FONT_BODY } from './theme';

const INK = 0x1b1724,
  INK_S = '#1b1724',
  /** küçük not (Amir/Müdür): kâğıt üstünde 4,5:1'in rahat üstü */
  SOFT_S = '#3d3550',
  BLUE = 0x2d4fa8,
  RED = 0xb3202f,
  GOLD = 0xffd84d,
  PAPER = 0xf7f1df,
  HEAD = 0x1b1724;

export interface RitualHooks {
  paraf?: (k: number) => void;
  seal?: () => void;
  done: () => void;
}
export interface RitualLines {
  /** paraf satırları (Amir, Müdür, İK); null = havuz boş, yuva yok */
  paraf: (string | null)[];
  /** mühür satırı; null = yuva yok */
  seal: string | null;
}
export interface Ritual {
  /** dokunuş / Enter / Esc: ilk kez kalan adımları gösterir, mühürden 400 ms sonra kapatır */
  tap(): void;
  readonly over: boolean;
  /** görünen adım sayısı (0–5: Amir, Müdür, İK, mühür, mühür satırı; test) */
  readonly shown: number;
  /** panel (test ve yerleşim) */
  readonly c: Phaser.GameObjects.Container;
  readonly h: number;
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
 * Ritüel paneli: genişlik `w`, yükseklik içerikten. `place(h)` panelin sol üstünü döndürür (çağıran yer seçer:
 * seçilen satırın altı/üstü). `calm`: hareketi azalt.
 */
export function playRitual(
  s: Phaser.Scene,
  parent: Phaser.GameObjects.Container,
  w: number,
  place: (h: number) => { x: number; y: number },
  phone: boolean,
  lines: RitualLines,
  hooks: RitualHooks,
  calm: boolean,
): Ritual {
  const L = FORM.ui.chain,
    c = s.add.container(0, 0),
    pad = phone ? 12 : 16,
    headH = phone ? 32 : 34,
    bw = phone ? 58 : 66,
    bh = phone ? 30 : 34,
    seal = phone ? 46 : 50,
    tx = pad + Math.max(bw, seal) + (phone ? 12 : 16),
    room = w - tx - pad,
    txt = (x: number, y: number, t: string, size: number, color: string, weight = '800') =>
      s.add.text(x, y, t, {
        fontFamily: FONT_BODY,
        fontSize: `${size}px`,
        fontStyle: weight,
        color,
        lineSpacing: 3,
      });
  // gövde: kâğıt + koyu başlık şeridi (tek çerçeve; kutu gürültüsü yok)
  const bg = s.add.rectangle(0, 0, w, 10, PAPER).setOrigin(0).setStrokeStyle(2, INK),
    head = s.add.rectangle(0, 0, w, headH, HEAD).setOrigin(0),
    title = txt(pad, headH / 2, L.titlePc, phone ? 14 : 15, '#f5f1ff')
      .setOrigin(0, 0.5)
      .setLetterSpacing(1);
  c.add([bg, head, title]);
  const steps: ((anim: boolean) => void)[] = [];
  const fade = (objs: Phaser.GameObjects.GameObject[], anim: boolean, ms: number) => {
    if (!anim) return;
    objs.forEach((o) => ((o as unknown as { alpha: number }).alpha = 0));
    s.tweens.add({ targets: objs, alpha: 1, duration: ms });
  };
  let y = headH + (phone ? 12 : 14);
  // paraf satırları: kutu (karalama) + rol etiketi solda, havuz satırı sağda; İK büyük
  L.roles.forEach((role, k) => {
    const big = k === L.roles.length - 1,
      line = lines.paraf[k] ?? null,
      note = line
        ? txt(
            tx,
            y,
            line,
            big ? (phone ? 17 : 18) : phone ? 14 : 15,
            big ? INK_S : SOFT_S,
            big ? '800' : '600',
          )
        : null;
    note?.setWordWrapWidth(room, true);
    const lab = txt(pad + bw / 2, y + bh + 2, role, 13, INK_S).setOrigin(0.5, 0),
      rowH = Math.max(bh + 2 + Math.ceil(lab.height), note ? Math.ceil(note.height) : 0),
      by = y;
    if (note) note.setY(y + Math.max(0, Math.round((bh - (big ? 24 : 20)) / 2)));
    const box = s.add.rectangle(pad, by, bw, bh, 0xffffff).setOrigin(0).setStrokeStyle(2, INK),
      g = s.add.graphics();
    scribble(g, pad, by, bw, bh, k);
    const grp: Phaser.GameObjects.GameObject[] = [box, g, lab, ...(note ? [note] : [])];
    grp.forEach((o) => (o as unknown as { setVisible: (v: boolean) => void }).setVisible(false));
    c.add(grp);
    steps.push((anim) => {
      grp.forEach((o) => (o as unknown as { setVisible: (v: boolean) => void }).setVisible(true));
      fade(grp, anim, 140);
      if (anim) {
        g.y = -6;
        s.tweens.add({ targets: g, y: 0, duration: 120, ease: 'Quad.In' });
      }
      hooks.paraf?.(k);
    });
    y += rowH + (phone ? 10 : 12);
  });
  // mühür: altın kutu + kırmızı çerçeve ve tik; "Mühür" etiketi altında; mühür satırı sağda (büyük)
  const sx = pad + Math.round((Math.max(bw, seal) - seal) / 2),
    sy = y,
    sbox = s.add.rectangle(sx, sy, seal, seal, GOLD).setOrigin(0).setStrokeStyle(2, INK),
    sg = s.add.graphics(),
    slab = txt(sx + seal / 2, sy + seal + 2, L.seal, 13, INK_S).setOrigin(0.5, 0);
  sg.lineStyle(2, RED, 1).strokeRect(sx + 5, sy + 5, seal - 10, seal - 10);
  sg.lineStyle(4, RED, 1).beginPath();
  sg.moveTo(sx + 10, sy + seal / 2);
  sg.lineTo(sx + seal / 2 - 2, sy + seal - 12);
  sg.lineTo(sx + seal - 9, sy + 10);
  sg.strokePath();
  const sealGrp: Phaser.GameObjects.GameObject[] = [sbox, sg, slab];
  sealGrp.forEach((o) => (o as unknown as { setVisible: (v: boolean) => void }).setVisible(false));
  c.add(sealGrp);
  const sl = lines.seal ? txt(tx, sy + 4, lines.seal, phone ? 17 : 18, INK_S, '800') : null;
  if (sl) {
    sl.setWordWrapWidth(room, true).setVisible(false);
    c.add(sl);
  }
  y = sy + Math.max(seal + 2 + Math.ceil(slab.height), sl ? 4 + Math.ceil(sl.height) : 0) + pad;
  const H = Math.ceil(y);
  bg.setSize(w, H);
  const at = place(H);
  c.setPosition(Math.round(at.x), Math.round(at.y));
  parent.add(c);
  const clock: RitualClock = { start: s.time.now, sealAt: null };
  steps.push((anim) => {
    sealGrp.forEach((o) => (o as unknown as { setVisible: (v: boolean) => void }).setVisible(true));
    clock.sealAt = s.time.now;
    if (anim) {
      fade(sealGrp, anim, 90);
      // beyaz parlama söner
      const fl = s.add.rectangle(sx - 4, sy - 4, seal + 8, seal + 8, 0xffffff, 0.9).setOrigin(0);
      c.add(fl);
      s.tweens.add({ targets: fl, alpha: 0, duration: 220, onComplete: () => fl.destroy() });
    }
    hooks.seal?.();
  });
  steps.push((anim) => {
    if (!sl) return;
    sl.setVisible(true);
    fade([sl], anim, 160);
  });
  const timers: Phaser.Time.TimerEvent[] = [];
  let over = false,
    step = 0;
  const run = (k: number, anim: boolean) => {
    if (k !== step || !c.active) return;
    step++;
    steps[k](anim);
  };
  const reveal = () => {
    timers.forEach((t) => t.remove());
    timers.length = 0;
    while (step < steps.length) run(step, false);
  };
  const finish = () => {
    if (over) return;
    over = true;
    timers.forEach((t) => t.remove());
    hooks.done();
  };
  if (calm) reveal();
  else
    [...RITUAL.paraf, RITUAL.seal, RITUAL.line].forEach((ms, k) =>
      timers.push(s.time.delayedCall(ms, () => run(k, true))),
    );
  let endT = s.time.delayedCall(ritualEnd(clock) - clock.start, finish);
  return {
    tap() {
      if (over) return;
      const a = ritualTap(clock, s.time.now);
      if (a === 'reveal') {
        reveal();
        endT.remove();
        endT = s.time.delayedCall(Math.max(0, ritualEnd(clock) - s.time.now), finish);
      } else if (a === 'close') {
        endT.remove();
        finish();
      }
    },
    get over() {
      return over;
    },
    get shown() {
      return step;
    },
    c,
    h: H,
  };
}
