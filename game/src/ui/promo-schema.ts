/**
 * Terfi ekranı H (T30f): ince org şeması. Telefonda üstte yatay şerit (≤ 100 px: başlık satırı 24 + kutular),
 * PC'de solda dikey sütun. Kahraman kutusu + silah kutuları (kademe çubuğu), boş kadro. Durum saf modülden
 * (`systems/promo-sheet.ts schemaView`); burada yalnız çizim. Odak değişince yalnız değişen kutu yeniden kurulur.
 */
import Phaser from 'phaser';
import type { PersonaId } from '../data';
import { FORM, type Badge, type BoxView, type SchemaBox, type SchemaView } from '../systems/promo-sheet';
import { bustImage } from './bust-face';
import { FONT_BODY, FONT_PIX } from './theme';

export const SCHEMA_PHONE_H = 100,
  /** yer yoksa telefonda yalnız başlık satırı */
  SCHEMA_PHONE_MIN = 24,
  SCHEMA_PC_W = 250;
const BG = 0x1e1a2b,
  HEAD = 0x15121f,
  EDGE = 0x3a3354,
  BOX = 0x2c2640,
  BOX_HOT = 0x40375e,
  RING = 0x4a4166,
  SEG = 0x8fb8ff,
  GOLD = 0xffd84d,
  DIMGOLD = 0xa07a1c,
  INK = 0x1b1724,
  MUTED = '#a79fbd';

export interface SchemaSpec {
  mode: 'phone' | 'pc';
  x: number;
  y: number;
  w: number;
  /** PC sütun yüksekliği (form ile aynı boy); telefonda yok sayılır */
  h?: number;
  /** telefonda yer yoksa yalnız başlık satırı (+ küçük şema şeridi: stepFrom → stepTo) */
  slim?: boolean;
  /** slim şerit: önceki / yeni unvan (yeni yoksa tek kutu) */
  stepFrom?: string;
  stepTo?: string | null;
  head: string;
  headColor: string;
  /** "1/2" sayacı (Danışman) */
  pick?: string;
  /** telefon başlık sağı: "{a} → {b}" */
  step: string;
  persona: PersonaId;
  heroName: string;
  /** PC kahraman alt satırı: "{unvan} · SV n" */
  heroLine: string;
  boxes: SchemaBox[];
  name: (id: string) => string;
  icon: (id: string, x: number, y: number, px: number) => Phaser.GameObjects.GameObject;
}
export interface SchemaHandle {
  c: Phaser.GameObjects.Container;
  h: number;
  apply(v: SchemaView): void;
  /** evrim töreni: kutu altın, "★ TERFİ", ad/ikon evrim */
  promote(i: number, id: string): void;
  setStep(t: string): void;
}

const txt = (
  s: Phaser.Scene,
  x: number,
  y: number,
  t: string,
  size: number,
  color: string,
  weight = '800',
  font = FONT_BODY,
) => s.add.text(x, y, t, { fontFamily: font, fontSize: `${size}px`, fontStyle: weight, color });

const badgeText = (b: Badge) =>
  b === 'max'
    ? FORM.ui.schema.badgeMax
    : b === 'new'
      ? FORM.ui.schema.badgeNew
      : b === 'up'
        ? FORM.ui.schema.badgeUp
        : b === 'evo'
          ? FORM.ui.schema.badgeEvo
          : '';

/** Rozet: kutunun sağ üst köşesine taşan küçük etiket (sağ kenar `xr`, üst `y`) */
function badge(s: Phaser.Scene, b: Badge, xr: number, y: number, gold: boolean) {
  const t = txt(s, 0, 0, badgeText(b), 12, gold ? '#ffd84d' : '#1b1724').setOrigin(1, 0.5),
    w = Math.ceil(t.width) + 10,
    bg = s.add
      .rectangle(xr, y, w, 18, gold ? INK : GOLD)
      .setOrigin(1, 0.5)
      .setStrokeStyle(2, gold ? GOLD : INK);
  t.setPosition(xr - 5, y);
  return [bg, t];
}

/** Kademe çubuğu: `seg` parçaları, merkez x `cx`, üst `y`; parça genişliği sığana göre (en çok `max`) */
function bar(
  s: Phaser.Scene,
  v: BoxView,
  cx: number,
  y: number,
  room: number,
  segH: number,
  max: number,
  gold: boolean,
  evolved: boolean,
) {
  const n = v.seg.length,
    gap = 2,
    sw = Math.max(3, Math.min(max, Math.floor((room - (n - 1) * gap) / n))),
    w0 = n * sw + (n - 1) * gap,
    g = s.add.graphics();
  let x = Math.round(cx - w0 / 2);
  for (const sg of v.seg) {
    const on = sg === 'on';
    g.fillStyle(gold ? INK : on ? (evolved ? GOLD : SEG) : sg === 'next' ? 0xfff3c4 : RING, 1).fillRect(
      x,
      y,
      sw,
      segH,
    );
    if (sg === 'next') g.lineStyle(2, GOLD, 1).strokeRect(x - 1, y - 1, sw + 2, segH + 2);
    x += sw + gap;
  }
  return g;
}

/** Kesik çerçeve (boş kadro) */
function dashed(s: Phaser.Scene, x: number, y: number, w: number, h: number) {
  const g = s.add.graphics().lineStyle(2, RING, 1);
  for (let k = 0; k < w; k += 8) {
    g.lineBetween(x + k, y + 1, x + Math.min(k + 4, w), y + 1);
    g.lineBetween(x + k, y + h - 1, x + Math.min(k + 4, w), y + h - 1);
  }
  for (let k = 0; k < h; k += 8) {
    g.lineBetween(x + 1, y + k, x + 1, y + Math.min(k + 4, h));
    g.lineBetween(x + w - 1, y + k, x + w - 1, y + Math.min(k + 4, h));
  }
  return g;
}

export function drawSchema(s: Phaser.Scene, sp: SchemaSpec): SchemaHandle {
  const phone = sp.mode === 'phone',
    c = s.add.container(sp.x, sp.y),
    W = sp.w,
    slim = phone && !!sp.slim,
    H = phone ? (slim ? SCHEMA_PHONE_MIN : SCHEMA_PHONE_H) : Math.max(260, sp.h ?? 480),
    headH = phone ? 24 : 42;
  c.add([
    s.add.rectangle(0, 3, W, H, 0x000000, 0.45).setOrigin(0),
    s.add.rectangle(0, 0, W, H, BG).setOrigin(0).setStrokeStyle(2, EDGE),
    s.add.rectangle(1, 1, W - 2, headH - 1, HEAD).setOrigin(0),
  ]);
  // başlık: TERFİ! (pixel) + ORG ŞEMASI; telefonda sağda unvan adımı
  const ht = txt(
    s,
    phone ? 8 : 12,
    headH / 2,
    sp.head,
    phone ? 16 : 32,
    sp.headColor,
    '400',
    FONT_PIX,
  ).setOrigin(0, 0.5);
  if (!phone && ht.width > W - 24 - 90) ht.setFontSize(24);
  c.add(ht);
  let hx = ht.x + ht.width + 8;
  if (sp.pick) {
    const pk = txt(s, hx, headH / 2, sp.pick, 16, '#1b1724', '400', FONT_PIX)
      .setOrigin(0, 0.5)
      .setBackgroundColor('#ffd84d')
      .setPadding(4, 1, 4, 1);
    c.add(pk);
    hx += pk.width + 8;
  }
  if (slim) {
    // yer dar: "ORG ŞEMASI" düşer, yerine küçük tek satır şema şeridi: [önceki] → [yeni] unvan kutuları
    const room = W - 8 - hx,
      seg = (t: string, hot: boolean) =>
        txt(s, 0, 0, t, 12, hot ? '#1b1724' : '#e9e4ff')
          .setOrigin(0, 0.5)
          .setBackgroundColor(hot ? '#ffd84d' : '#2c2640')
          .setPadding(4, 1, 4, 1),
      from = sp.stepFrom,
      to = sp.stepTo ?? sp.stepFrom ?? sp.step,
      arrow = txt(s, 0, 0, '→', 12, '#8fb8ff').setOrigin(0, 0.5),
      a = from && sp.stepTo ? seg(from, false) : null,
      b = seg(to, !!sp.stepTo);
    // sığmazsa önce önceki kutu düşer, sonra yeni kutu kısalır (…); hiçbir şey başlığın üstüne taşmaz
    if (a && a.width + 6 + arrow.width + 6 + b.width > room) a.setVisible(false);
    if (b.width > room) {
      let t = to;
      while (t.length > 3 && b.width > room) {
        t = t.slice(0, -1);
        b.setText(`${t}…`);
      }
    }
    const showA = !!a && a.visible,
      total = (showA ? a!.width + 6 + arrow.width + 6 : 0) + b.width;
    let x = W - 8 - total;
    if (showA) {
      a!.setPosition(x, headH / 2);
      x += a!.width + 6;
      arrow.setPosition(x, headH / 2);
      x += arrow.width + 6;
    } else {
      arrow.setVisible(false);
      a?.destroy();
    }
    b.setPosition(x, headH / 2);
    c.add([...(showA ? [a!, arrow] : []), b]);
  }
  // T12: telefonda "ORG ŞEMASI" yazmaz, yer "ne oluyor" satırına (unvan adımı X → Y, 14 px) kalır
  const org = txt(s, phone ? hx : W - 12, headH / 2, FORM.ui.schema.title, 12, '#c9c1f5')
    .setOrigin(phone ? 0 : 1, 0.5)
    .setLetterSpacing(0.8)
    .setVisible(!slim && !phone);
  c.add(org);
  let stepT: Phaser.GameObjects.Text | null = null;
  const fitStep = () => {
    if (!stepT) return;
    const room = W - 8 - (phone ? hx : org.x + org.width + 10);
    for (let fs = 14; stepT.width > room && fs > 12; fs--) stepT.setFontSize(fs);
    stepT.setVisible(stepT.width <= room);
  };
  if (phone && !slim) {
    stepT = txt(s, W - 8, headH / 2, sp.step, 14, '#f5f1ff').setOrigin(1, 0.5);
    c.add(stepT);
    fitStep();
  }
  // kutu yerleşimi
  const n = sp.boxes.length,
    rects: { x: number; y: number; w: number; h: number }[] = [];
  let hero: { x: number; y: number; w: number; h: number };
  if (phone) {
    const by = headH + 12,
      bh = H - by - 10,
      heroW = 64,
      gap = 6,
      bw = Math.floor((W - 16 - heroW - 12 - (n - 1) * gap) / Math.max(1, n));
    hero = { x: 8, y: by, w: heroW, h: bh };
    for (let k = 0; k < n; k++) rects.push({ x: 8 + heroW + 12 + k * (bw + gap), y: by, w: bw, h: bh });
  } else {
    const top = headH + 14,
      heroH = 62,
      foot = 30,
      bx = 36,
      bw = W - bx - 12,
      room = H - top - heroH - 14 - foot,
      gap = 12,
      bh = Math.max(48, Math.min(76, Math.floor((room - (n - 1) * gap) / Math.max(1, n))));
    hero = { x: 12, y: top, w: W - 24, h: heroH };
    for (let k = 0; k < n; k++) rects.push({ x: bx, y: top + heroH + 14 + k * (bh + gap), w: bw, h: bh });
  }
  if (!slim) {
    // bağ çizgileri (organizasyon şeması): telefonda yatay, PC'de dikey ağaç
    const g = s.add.graphics().fillStyle(SEG, 1);
    if (phone && rects.length) {
      const ly = Math.round(hero.y + hero.h / 2 - 1);
      g.fillRect(
        hero.x + hero.w,
        ly,
        rects[rects.length - 1].x + rects[rects.length - 1].w / 2 - hero.x - hero.w,
        2,
      );
    } else if (rects.length) {
      const lx = 22,
        last = rects[rects.length - 1];
      g.fillRect(lx, hero.y + hero.h, 2, last.y + last.h / 2 - hero.y - hero.h + 1);
      for (const r of rects) g.fillRect(lx, Math.round(r.y + r.h / 2), r.x - lx, 2);
    }
    c.add(g);
    if (!phone) {
      // alt not bağlamıyla: "Org şeması · güncel değil" (onaylı iki parça; tek başına "güncel değil" havada kalıyordu)
      const t = FORM.ui.schema.title,
        stale = `${t[0]}${t.slice(1).toLocaleLowerCase('tr')} · ${FORM.ui.schema.stalePc}`;
      c.add(txt(s, 12, H - 10, stale, 12, MUTED, '600').setOrigin(0, 1));
    }
  }
  // kahraman kutusu
  const heroC = s.add.container(0, 0);
  c.add(heroC);
  let heroHot = false,
    heroBadge: Badge = null;
  const drawHero = () => {
    heroC.removeAll(true);
    if (slim) return;
    const r = hero;
    heroC.add(
      s.add
        .rectangle(r.x, r.y, r.w, r.h, heroHot ? BOX_HOT : BOX)
        .setOrigin(0)
        .setStrokeStyle(2, heroHot ? 0xffffff : SEG),
    );
    if (heroHot)
      heroC.add(
        s.add
          .rectangle(r.x - 3, r.y - 3, r.w + 6, r.h + 6)
          .setOrigin(0)
          .setStrokeStyle(2, GOLD),
      );
    if (phone) {
      const b = 28;
      heroC.add(bustImage(s, sp.persona, Math.round(r.x + r.w / 2 - b / 2), r.y + 5, b, b));
      const t = txt(s, r.x + r.w / 2, r.y + r.h - 4, sp.heroName, 13, '#f5f1ff').setOrigin(0.5, 1);
      for (let f = 12; t.width > r.w - 4 && f >= 12; f--) t.setFontSize(f);
      heroC.add(t);
    } else {
      const b = 40;
      heroC.add(bustImage(s, sp.persona, r.x + 10, Math.round(r.y + r.h / 2 - b / 2), b, b));
      const nm = txt(s, r.x + 60, r.y + r.h / 2 - 2, sp.heroName, 14, '#f5f1ff').setOrigin(0, 1),
        ln = txt(s, r.x + 60, r.y + r.h / 2 + 2, sp.heroLine, 12, MUTED, '600');
      for (const t of [nm, ln]) if (t.width > r.w - 70) t.setWordWrapWidth(r.w - 70, true);
      if (ln.height > 16) ln.setY(r.y + r.h / 2);
      heroC.add([nm, ln]);
    }
    if (heroBadge) heroC.add(badge(s, heroBadge, r.x + r.w + 6, r.y, false));
  };
  // silah kutuları: her biri kendi container'ı (odak değişince yalnız değişen yeniden kurulur)
  const boxes = sp.boxes.map((b) => ({ ...b })),
    boxC = rects.map(() => s.add.container(0, 0)),
    last: string[] = rects.map(() => ''),
    gold = rects.map(() => false);
  boxC.forEach((b) => c.add(b));
  const drawBox = (i: number, v: BoxView) => {
    const key = JSON.stringify(v) + gold[i] + boxes[i].id;
    if (slim || last[i] === key) return;
    last[i] = key;
    const bc = boxC[i],
      r = rects[i],
      b = boxes[i],
      gd = gold[i],
      empty = !b.id && !v.ghost;
    bc.removeAll(true);
    if (empty) {
      bc.add(s.add.rectangle(r.x, r.y, r.w, r.h, 0x1e1a2b).setOrigin(0));
      bc.add(dashed(s, r.x, r.y, r.w, r.h));
      const L = phone ? FORM.ui.schema.emptyPhone : FORM.ui.schema.emptyPc,
        t = txt(
          s,
          phone ? r.x + r.w / 2 : r.x + 14,
          r.y + r.h / 2,
          L.join('\n'),
          phone ? 12 : 13,
          '#8a82a6',
          '700',
        )
          .setOrigin(phone ? 0.5 : 0, 0.5)
          .setAlign(phone ? 'center' : 'left')
          .setLineSpacing(1);
      if (t.width > r.w - 6) t.setWordWrapWidth(r.w - 6, true);
      bc.add(t);
      return;
    }
    const fill = gd ? GOLD : v.hot ? BOX_HOT : b.evolved || v.badge === 'max' ? 0x3a3050 : BOX,
      ring = gd ? INK : v.hot ? 0xffffff : b.evolved || v.badge === 'max' ? DIMGOLD : RING;
    bc.add(s.add.rectangle(r.x, r.y, r.w, r.h, fill).setOrigin(0).setStrokeStyle(2, ring));
    if (v.hot || gd)
      bc.add(
        s.add
          .rectangle(r.x - 3, r.y - 3, r.w + 6, r.h + 6)
          .setOrigin(0)
          .setStrokeStyle(gd ? 3 : 2, GOLD),
      );
    const id = (b.id ?? v.ghost)!;
    if (phone) {
      const ic = s.add.container(0, 0, [sp.icon(id, Math.round(r.x + r.w / 2), r.y + 16, 18)]);
      if (!b.id) ic.setAlpha(0.7);
      bc.add(ic);
      bc.add(bar(s, v, r.x + r.w / 2, r.y + r.h - 13, r.w - 12, 6, 12, gd, b.evolved));
    } else {
      const ic = s.add.container(0, 0, [sp.icon(id, r.x + 28, Math.round(r.y + r.h / 2), 36)]);
      if (!b.id) ic.setAlpha(0.7);
      bc.add(ic);
      const nm = txt(s, r.x + 56, r.y + r.h / 2 - 3, sp.name(id), 14, gd ? '#1b1724' : '#f5f1ff').setOrigin(
        0,
        1,
      );
      if (nm.width > r.w - 64) nm.setFontSize(13);
      if (nm.width > r.w - 64) nm.setWordWrapWidth(r.w - 64, true);
      bc.add(nm);
      const room = Math.min(r.w - 64, 5 * 24);
      bc.add(bar(s, v, r.x + 56 + room / 2, r.y + r.h / 2 + 4, room, 8, 22, gd, b.evolved));
    }
    if (v.badge) bc.add(badge(s, v.badge, r.x + r.w + (phone ? 6 : 8), r.y, gd));
  };
  const goldView = (i: number): BoxView => ({
    badge: 'evo',
    hot: false,
    seg: Array.from({ length: boxes[i].tiers }, () => 'on' as const),
  });
  const apply = (v: SchemaView) => {
    if (v.hero.hot !== heroHot || v.hero.badge !== heroBadge || !heroC.length) {
      heroHot = v.hero.hot;
      heroBadge = v.hero.badge;
      drawHero();
    }
    v.boxes.forEach((bv, i) => i < rects.length && drawBox(i, gold[i] ? goldView(i) : bv));
  };
  drawHero();
  return {
    c,
    h: H,
    apply,
    promote(i: number, id: string) {
      if (i < 0 || i >= boxes.length) return;
      boxes[i] = { id, lv: boxes[i].tiers, tiers: boxes[i].tiers, evolved: true };
      gold[i] = true;
      drawBox(i, goldView(i));
      // parlama: beyaz kutu söner (ölçek tween'i yok: tam sayı ölçek kuralı)
      const r = rects[i],
        fl = s.add.rectangle(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 0xffffff, 0.85).setOrigin(0);
      boxC[i].add(fl);
      s.tweens.add({ targets: fl, alpha: 0, duration: 180, onComplete: () => fl.destroy() });
    },
    setStep(t: string) {
      if (!stepT) return;
      stepT.setText(t);
      fitStep();
    },
  };
}
