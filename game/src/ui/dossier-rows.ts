import Phaser from 'phaser';
import { PERSONA, WD, type PersonaId } from '../data';
import { dossierOf } from '../systems/dossier';
import { ultiDesc } from '../systems/ulti';
import { view } from '../platform/screen';
import { hasIcon } from './icons';
import { markModal } from './keys';
import { KIT, num } from './kit-ink';
import { glyph, tag } from './kit-parts';
import { BTN_H, GAP, PAD, boxOf, escTo, sheet } from './lobby-desk';
import { bars, effects, roleLine, toolLine } from './persona-info';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';

/**
 * Personel Dosyası künyesi (Cenk 2026-12-23: "karakter seçim ekranları çok kalabalık … gözle rahat seçemiyorum").
 * Seçim ekranında yalnız karar verdiren üç satır durur: silah, ulti, Can/Hız (Can/Hız'ı Cenk geri istedi, aynı akşam);
 * etkiler, hayatta kalma aracı ve dosya satırı "Ayrıntı" kâğıdında (`dossierSheet`). Metinler onaylı veriden; burada
 * yalnız düz arayüz etiketi var.
 */
export const DETAIL_LABEL = 'Ayrıntı';

type Obj = Phaser.GameObjects.GameObject;
export interface RowsOpt {
  /** sol / sağ kenar, ilk satırın üstü, taşılmaz alt sınır, satır boyu */
  L: number;
  R: number;
  y: number;
  bottom: number;
  row: number;
  /** true: bütün satırlar (Ayrıntı); false: silah + ulti + Can/Hız */
  full: boolean;
  /** açıklamalar yazılsın mı (sığmayan yine düşer) */
  desc: boolean;
  /** ad 15, açıklama 13 px (uzun telefon) */
  big?: boolean;
}

/** Form satırları: solda simge/etiket, sağda değer; aralarında ince çizgi. Döner: nesneler ve son satırın altı. */
export function dossierRows(scene: Phaser.Scene, id: PersonaId, o: RowsOpt): { objs: Obj[]; y: number } {
  const P = PERSONA[id],
    { L, R, row } = o,
    BARS = row + 4, // Can/Hız satırı her zaman çizilir; açıklama ancak ondan artan yere yazılır
    LX = L + 46, // değer sütunu
    objs: Obj[] = [],
    NAME = o.big ? 15 : 13,
    SUB = o.big ? 13 : 12;
  let ly = o.y;
  const text = (x: number, y: number, s: string, color: string, size = 13, w = '800') =>
    scene.add
      .text(x, y, s, { fontFamily: FONT_BODY, fontSize: `${size}px`, fontStyle: w, color })
      .setOrigin(0, 0.5);
  const rule = () => objs.push(scene.add.rectangle(L, Math.round(ly), R - L, 1, num(KIT.line)).setOrigin(0));
  const room = (h: number) => ly + h <= o.bottom - BARS;

  // silah(lar)
  {
    const cy = ly + row / 2,
      ws = [P.start, P.start2].filter((s): s is string => !!s);
    let x = L + 5;
    ws.forEach((s, k) => {
      if (hasIcon(scene, s)) {
        objs.push(scene.add.image(x, cy, `ic_${s}`).setOrigin(0, 0.5));
        x += 24;
      }
      if (!k && ws.length === 1) x = LX;
      const t = text(x, cy, WD[s].name, COL.paperInk, NAME);
      objs.push(t);
      x += t.width + 10;
    });
    ly += row;
    if (o.full) {
      const fx = text(LX, ly + row / 2 - 4, effects(P).join('  '), KIT.good, 12);
      fx.setWordWrapWidth(R - LX)
        .setOrigin(0, 0)
        .setY(ly - 3);
      objs.push(fx);
      ly += fx.height + 1;
    }
    rule();
  }
  // ulti ve hayatta kalma aracı: etiket + ad (kalın) + ne yaptığı; tek satıra sığmazsa açıklama alt satıra iner
  const line = (name: string, desc: string, mk: (cy: number) => Obj[]) => {
    if (!room(row)) return;
    const cy = ly + row / 2,
      nt = text(LX, cy, name, COL.paperInk, NAME);
    objs.push(...mk(cy), nt);
    ly += row;
    if (desc) {
      const dt = text(LX + nt.width + 6, cy, desc, KIT.soft, SUB, '600');
      if (dt.x + dt.width > R) {
        dt.setWordWrapWidth(R - LX)
          .setOrigin(0, 0)
          .setPosition(LX, ly - 3);
        if (room(dt.height)) ly += dt.height + 1;
        else dt.setVisible(false);
      }
      objs.push(dt);
    }
    rule();
  };
  const ud = ultiDesc(id);
  if (ud)
    line(ud.name, o.desc ? ud.desc : '', (cy) => [
      tag(scene, L, Math.round(cy - 9), 40, 18, KIT.yellow),
      text(L + 20, cy, 'ULTİ', COL.paperInk, 12).setOrigin(0.5),
    ]);
  const tl = o.full && toolLine(id);
  if (tl)
    line(tl.name, o.desc ? tl.desc : '', (cy) => [
      tag(scene, L, Math.round(cy - 9), 40, 18, tl.c),
      glyph(scene, 'shield', L + 20, cy),
    ]);
  // Can / Hız: beşer kutu, mürekkep konturlu
  {
    const b = bars(P),
      g = scene.add.graphics(),
      cy = Math.round(ly + row / 2 + 2),
      half = Math.floor((R - L) / 2),
      sw = Math.min(20, Math.floor((half - 44) / 5));
    for (const [x, n, lb, c] of [
      [L, b.hp, 'Can', KIT.red],
      [L + half + 6, b.spd, 'Hız', KIT.blue],
    ] as const) {
      objs.push(text(x, cy, lb, COL.paperInk, NAME));
      for (let i = 0; i < 5; i++) {
        const bx = x + (o.big ? 36 : 32) + i * (sw + 1);
        g.fillStyle(num(KIT.ink)).fillRect(bx, cy - 6, sw, 12);
        g.fillStyle(i < n ? num(c) : num(KIT.paperSh)).fillRect(bx + 2, cy - 4, sw - 3, 8);
      }
    }
    objs.push(g);
    ly += BARS;
  }
  return { objs, y: ly };
}

export interface SheetProbe {
  open: 'detail' | 'daily' | null;
  close: { x: number; y: number; w: number; h: number } | null;
}

/** "Ayrıntı": seçili personanın tam künyesi (tek kâğıt, Tamam / Esc / Enter kapatır). */
export function dossierSheet(scene: Phaser.Scene, id: PersonaId, probe: SheetProbe) {
  const { width: W, height: H } = view(scene),
    w = Math.min(W - 32, 380),
    inner = w - PAD * 2,
    P = PERSONA[id],
    body = scene.add.container(0, 0);
  const t = (s: string, px: number, color: string, style: string, font = FONT_BODY) =>
    scene.add.text(0, 0, s, {
      fontFamily: font,
      fontSize: `${px}px`,
      fontStyle: style,
      color,
      wordWrap: { width: inner },
    });
  let y = 0;
  for (const x of [
    t(P.lakap, 24, COL.paperInk, '700', FONT_PIX),
    t(roleLine(P), 13, COL.paperInk, '800'),
    t(dossierOf(id).file, 12, KIT.soft, 'italic 700'),
  ]) {
    body.add(x.setY(y));
    y += x.height + 2;
  }
  const r = dossierRows(scene, id, {
    L: 0,
    R: inner,
    y: y + GAP,
    bottom: Infinity,
    row: 26,
    full: true,
    desc: true,
  });
  body.add(r.objs);
  const h = PAD + r.y + GAP * 2 + BTN_H + PAD,
    sh = sheet(scene, W, H, w, h, 'paper'),
    close = () => {
      sh.root.destroy();
      probe.open = probe.close = null;
    },
    ok = button(scene, sh.x + w / 2, sh.y + h - PAD - BTN_H / 2, inner, BTN_H, 'Tamam', close, false);
  sh.root.add([body.setPosition(sh.x + PAD, sh.y + PAD), ok]);
  probe.open = 'detail';
  probe.close = boxOf(ok, inner, BTN_H);
  markModal(scene, sh.root, ok.list[0] as Obj);
  escTo(scene, sh.root, close);
  return sh.root;
}
