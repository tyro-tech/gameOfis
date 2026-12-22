import Phaser from 'phaser';
import { FORM, formRows, pickOf, setPick, type FormRow } from '../systems/form';
import { Save } from '../systems/save';
import { Haptic } from '../platform/haptics';
import { Audio } from '../systems/audio';
import { BTN_H, DEPTH, GAP, PAD, boxOf, escTo, sheet } from './lobby-desk';
import { markModal } from './keys';
import { KIT, num } from './kit-ink';
import { panel, stampImg, type Face } from './kit-parts';
import { DIM_INK, dealRow, leaf } from './kit-sheet';
import { ScrollArea } from './scroll-area';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';

/**
 * Aday Beyan Formu ekranı (survivor-mode.md §8; Cenk onaylı 2026-12-18): Mülakat Günü başında (Personel Dosyası →
 * MESAİYE BAŞLA) kademe seçilir ve imzalanır, "ONAYLANDI" damgası iner, sonra akış sürer. Satırlar K0 + K1..K10: kilitli
 * kademe görünür ama seçilemez, şartı yazılı. Seçim kayıtta mekân başına (`form.pick`). Satır ve düğme dokunma hedefi
 * ≥ 44 px; telefon (402) tek sütun. Klavye: ↑/↓ seçer (kilitliyi atlar), Enter imzalar, Esc vazgeçer.
 */
export interface FormProbe {
  /** satır kutusu: `y` liste içeriğinde (ekran y = `top` + y − `scroll`) */
  rows: { k: number; locked: boolean; box: { x: number; y: number; w: number; h: number } }[];
  /** liste alanının üstü ve kaydırma (her kare güncel) */
  top: number;
  scroll: number;
  sel: number;
  sign: { x: number; y: number; w: number; h: number } | null;
  panel: { x: number; y: number; w: number; h: number } | null;
  stamped: boolean;
}

export interface FormHooks {
  W: number;
  H: number;
  safe: { top: number; bottom: number };
  venue: string;
  persona: string;
  /** imzalandı (damga indikten sonra): seçilen kademe */
  signed: (k: number) => void;
  /** vazgeçildi (Esc, karartma) */
  cancel: () => void;
  probe?: FormProbe;
}

const ROW_MIN = 52,
  STAMP_MS = 650;

export function formSheet(scene: Phaser.Scene, k: FormHooks) {
  const T = FORM.text,
    w = Math.min(k.W - 24, 560),
    h = Math.min(k.H - k.safe.top - k.safe.bottom - 24, 820),
    S = sheet(scene, k.W, k.H, w, h),
    { root } = S,
    dy = Math.round((k.safe.top - k.safe.bottom) / 2),
    probe: FormProbe = k.probe ?? {
      rows: [],
      top: 0,
      scroll: 0,
      sel: 0,
      sign: null,
      panel: null,
      stamped: false,
    };
  root.list.slice(1).forEach((o) => ((o as unknown as { y: number }).y += dy));
  S.y += dy;
  // panelin boş yerine dokunuş vazgeç sayılmaz (yalnız karartma vazgeçer)
  root.add(scene.add.zone(S.x, S.y, w, h).setOrigin(0).setInteractive());
  const inner = w - 2 * PAD,
    x0 = S.x + PAD;
  probe.panel = { x: S.x, y: S.y, w, h };
  probe.stamped = false;

  let y = S.y + PAD;
  const title = scene.add.text(x0, y, T.title, {
    fontFamily: FONT_PIX,
    fontSize: '24px',
    color: COL.paperInk,
  });
  title.setY(y - 4);
  y += Math.ceil(title.height) - 2;
  const sub = scene.add.text(x0, y, T.sub, {
    fontFamily: FONT_BODY,
    fontSize: '13px',
    fontStyle: '700',
    color: COL.paperInk,
    wordWrap: { width: inner, useAdvancedWrap: true },
  });
  y += Math.ceil(sub.height) + 14;
  root.add([title, sub]);

  // altta: risk notu + İmzala
  const signY = S.y + h - PAD - BTN_H / 2,
    risk = scene.add
      .text(x0, signY - BTN_H / 2 - 6, T.risk, {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '700',
        color: COL.paperInk,
        wordWrap: { width: inner, useAdvancedWrap: true },
      })
      .setOrigin(0, 1);
  root.add(risk);
  const areaTop = y,
    areaH = Math.max(80, risk.y - Math.ceil(risk.height) - GAP - 6 - areaTop);
  root.addAt(leaf(scene, S.x, areaTop, w, areaTop + areaH), 2);

  const rows: FormRow[] = Save.apply((sv) => formRows(sv, k.venue, k.persona));
  let sel = Save.apply((sv) => pickOf(sv, k.venue));
  probe.sel = sel;

  const area = new ScrollArea(scene, x0, areaTop, inner, areaH);
  area.content.setDepth(DEPTH + 1);
  probe.top = areaTop;
  const sync = () => (probe.scroll = area.scroll);
  scene.events.on('update', sync);
  root.once('destroy', () => {
    scene.events.off('update', sync);
    area.destroy();
  });
  const marks: { k: number; sel: Face; box: Phaser.GameObjects.Graphics }[] = [];
  const paintSel = () => {
    for (const m of marks) {
      const on = m.k === sel;
      m.sel.setVisible(on);
      // onay kutusu: kâğıtta mürekkep kare; seçili olan kırmızı kalemle işaretli
      m.box
        .clear()
        .fillStyle(num(KIT.ink), 1)
        .fillRect(0, 0, 20, 20)
        .fillStyle(0xffffff, 1)
        .fillRect(2, 2, 16, 16);
      if (on) m.box.fillStyle(num(KIT.red), 1).fillRect(5, 5, 10, 10);
    }
    probe.sel = sel;
  };
  const pick = (r: FormRow) => {
    if (r.locked || stamped) return;
    sel = r.k;
    Haptic.select();
    paintSel();
  };

  let yy = 2;
  probe.rows = [];
  for (const r of rows) {
    const tx = x0 + 40,
      tw = inner - 40 - 12,
      ink = (c: string) => (r.locked ? DIM_INK : c),
      parts: Phaser.GameObjects.GameObject[] = [];
    const head = scene.add.text(tx, yy + 8, r.name ? `${r.label} · ${r.name}` : r.label, {
      fontFamily: FONT_BODY,
      fontSize: '15px',
      fontStyle: '800',
      color: ink(COL.paperInk),
      wordWrap: { width: tw - 64, useAdvancedWrap: true },
    });
    const mult = scene.add
      .text(x0 + inner - 10, yy + 8, r.mult, {
        fontFamily: FONT_PIX,
        fontSize: '16px',
        color: ink(KIT.good),
      })
      .setOrigin(1, 0);
    let ly = yy + 8 + Math.ceil(head.height) + 3;
    parts.push(head, mult);
    const line = (s: string, color: string, size = 13, style = '700') => {
      if (!s) return;
      const t = scene.add.text(tx, ly, s, {
        fontFamily: FONT_BODY,
        fontSize: `${size}px`,
        fontStyle: style,
        color,
        wordWrap: { width: tw, useAdvancedWrap: true },
        lineSpacing: 1,
      });
      parts.push(t);
      ly += Math.ceil(t.height) + 2;
    };
    if (r.decl) line(`“${r.decl}”`, ink(KIT.soft), 13, 'italic 700');
    line(r.eff, r.locked ? '#8a3a49' : KIT.bad);
    if (r.locked) line(`🔒 ${r.lock}`, KIT.link, 12, '800');
    else if (r.first) line(r.first, KIT.good, 12, '800');
    const rh = Math.max(ROW_MIN, ly - yy + 6);
    const bg = dealRow(scene, r.locked ? 'locked' : 'buy', x0, yy, inner, rh);
    bg.setInteractive({ useHandCursor: !r.locked });
    bg.on('pointerup', (p: Phaser.Input.Pointer) => area.tapOk(p) && pick(r));
    const box = scene.add
        .graphics()
        .setPosition(x0 + 11, yy + 10)
        .setAlpha(r.locked ? 0.45 : 1),
      mark = panel(scene, 'sel', x0 - 1, yy - 1, inner + 2, rh + 2);
    area.content.add([bg, box, ...parts, mark]);
    marks.push({ k: r.k, sel: mark, box });
    probe.rows.push({ k: r.k, locked: r.locked, box: { x: x0, y: yy, w: inner, h: rh } });
    yy += rh + 6;
  }
  area.setContentHeight(yy);
  area.fades(num(KIT.paper), DEPTH + 2);
  paintSel();
  // seçili satır görünür olsun (K5 seçiliyken telefonda liste ortasında)
  const cur = probe.rows.find((r) => r.k === sel);
  if (cur) area.scrollTo(Math.max(0, cur.box.y - areaH / 3));
  sync();

  let stamped = false;
  const sign = () => {
    if (stamped) return;
    stamped = true;
    const k0 = Save.apply((sv) => setPick(sv, k.venue, sel));
    Save.write();
    Audio.sfx('stamp');
    Haptic.medium();
    // ONAYLANDI damgası: panelin ortasına yukarıdan iner (×1,9 → ×1), sonra akış
    const st = scene.add.container(S.x + w / 2, S.y + h / 2).setDepth(DEPTH + 5);
    // kaşe ×2, dar panelde ×1 (tam sayı ölçek); listenin üstünde okunsun diye altında ayrı bir kâğıt fiş
    const mark = stampImg(scene, T.stamp, KIT.good);
    if (mark.displayWidth > w - 40) mark.setScale(1);
    st.add([
      mark,
      scene.add
        .text(0, mark.displayHeight / 2 + 4, T.tier.replace('{n}', String(k0)), {
          fontFamily: FONT_BODY,
          fontSize: '13px',
          fontStyle: '800',
          color: '#ffffff',
          backgroundColor: KIT.good,
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5, 0),
    ]);
    const veil = panel(scene, 'note', S.x + w / 2, S.y + h / 2 + 8, w - 26, mark.displayHeight + 68)
      .setOrigin(0.5)
      .setDepth(DEPTH + 4);
    root.once('destroy', () => veil.destroy());
    st.setScale(1.9).setAlpha(0);
    root.once('destroy', () => st.destroy());
    scene.tweens.add({ targets: st, scale: 1, alpha: 1, duration: 130, ease: 'Quad.easeIn' });
    probe.stamped = true;
    scene.time.delayedCall(STAMP_MS, () => {
      root.destroy();
      k.signed(k0);
    });
  };
  // düğme ve damga listenin (DEPTH + 1..2) üstünde: kırpılan liste satırları girdide görünmez değil, düğmeyi örtüyordu
  const btn = button(
    scene,
    Math.round(S.x + w / 2),
    Math.round(signY),
    inner,
    BTN_H,
    T.sign,
    sign,
    true,
  ).setDepth(DEPTH + 3);
  root.once('destroy', () => btn.destroy());
  probe.sign = boxOf(btn, inner, BTN_H);
  markModal(scene, root, btn.list[0] as Phaser.GameObjects.GameObject);

  const cancel = () => {
    if (stamped) return;
    root.destroy();
    k.cancel();
  };
  (root.list[0] as Phaser.GameObjects.Rectangle).on('pointerup', cancel);
  escTo(scene, root, cancel);
  const kb = scene.input.keyboard,
    open = rows.filter((r) => !r.locked).map((r) => r.k),
    keys = (e: KeyboardEvent) => {
      if (e.repeat || stamped) return;
      const i = open.indexOf(sel);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        sel = open[Math.max(0, Math.min(open.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
        paintSel();
        const r = probe.rows.find((x) => x.k === sel);
        if (r) area.reveal(r.box.y, r.box.y + r.box.h, 120);
      } else if (e.key === 'Enter' || e.key === ' ') sign();
    };
  kb?.on('keydown', keys);
  root.once('destroy', () => kb?.off('keydown', keys));
  return { root, sign, pick: (n: number) => rows[n] && pick(rows[n]) };
}
