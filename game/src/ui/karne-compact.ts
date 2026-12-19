import Phaser from 'phaser';
import { uiInsets } from '../platform/screen';
import { iconImage } from './icons';
import { frame } from './frames';
import { focusable } from './keys';
import { RESULT_FOOT, resultFit } from './result-fit';
import { ScrollArea } from './scroll-area';
import { COL, FONT_BODY, FONT_PIX } from './theme';

/**
 * Sade karne (docs/ux/survivor-karne-simple.md): tek ekran, üç katman, kaydırma yok.
 *  - Üst: form adı, başlık, REDDEDİLDİ/ONAYLANDI damgası, TEK söz satırı.
 *  - Orta: üç büyük rakam (çıkış saati · prim · en iyi) + "Çıkış sebebi" satırı.
 *  - Alt: en verimli silah tek satır (ikon + ad + %), tek ipucu satırı.
 *  - Kâğıdın dibinde "Ayrıntılar" satırı (44 px): gövdeyi Ayrıntılar'a çevirir (üst kısım ve düğmeler yerinde kalır,
 *    kart yüksekliği iki görünümün büyüğüne göre sabit: açılınca hiçbir şey kaymaz).
 * Yalnız `karneRules.<profil>.layout = "compact"` olan modda açılır (UIScene `showOver`); öbür modlar eski kartı çizer.
 * Düğmeler (birincil/ikincil) çağıranda: dönen `top`/`bh` ile kâğıdın dibine koyulur, `c`'nin son iki çocuğu olmalı.
 * Ayrıntılar kaydırma payını kullanır: içerik kısa ekranda sığmazsa yalnız gövde kayar.
 */
export interface CompactStat {
  k: string;
  v: string;
  color?: string;
  /** rakam sayarak artar (UIScene.countUp) */
  count?: { to: number; fmt: (n: number) => string; delay: number };
}
export interface CompactIn {
  W: number;
  H: number;
  cw: number;
  left: number;
  inner: number;
  win: boolean;
  label: string;
  title: string;
  flavour: string;
  stats: CompactStat[];
  cause: { label: string; name: string } | null;
  /** ₺ satırları (Aday Beyan Formu çarpanı, ilk bitiş primi): etiket solda, değer sağda; yok/boş = satır yok */
  payRows?: { label: string; value: string }[];
  best: { caption: string; id: string; icon: string; name: string; share: string } | null;
  hint: string | null;
  /** tek satırlık Sicil rozeti (başarım): kartta yer kaplamasın diye 28 px, ayrıntı Ayrıntılar'da */
  badgeLine: { head: string; title: string } | null;
  tabs: { details: string; summary: string };
  /** Ayrıntılar gövdesi: merkez-tabanlı x (çocuklar `left`'ten başlar), (0,0) kökenli; `height` dolu */
  details: Phaser.GameObjects.Container;
  /** Ayrıntılar satırında kırmızı sayı rozeti (yeni biten hedef) */
  badge: number;
  /** büyük yazı çarpanı (Access.fs) */
  fs: (n: number) => number;
  count: (t: Phaser.GameObjects.Text, to: number, fmt: (n: number) => string, delay: number) => void;
  /** kenar güvenli alanı (test için enjekte; yoksa platform) */
  safe?: { top: number; bottom: number };
}
export interface CompactOut {
  top: number;
  bh: number;
  /** Ayrıntılar ↔ Özet */
  toggle: () => void;
  open: () => boolean;
  /** kartın geometrisi (test) */
  probe: { hdr: number; sum: number; det: number; view: number; scroll: boolean };
}

const MUTED = '#6b6480';
const GAP0 = 12;
const TOGGLE_H = 44;
const PAD_B = 10;
const DET_EXTRA = 170;

const txt = (
  scene: Phaser.Scene,
  x: number,
  y: number,
  s: string,
  size: number,
  color: string,
  weight = '800',
) => scene.add.text(x, y, s, { fontFamily: FONT_BODY, fontSize: `${size}px`, fontStyle: weight, color });

export function karneCompact(scene: Phaser.Scene, c: Phaser.GameObjects.Container, o: CompactIn): CompactOut {
  const { W, H, cw, left, inner } = o,
    ink = COL.paperInk,
    sa0 = o.safe ?? uiInsets();

  // ---- üst: etiket + başlık (damga kart yerleşince) ----
  const head: Phaser.GameObjects.GameObject[] = [];
  let hy = 18;
  const label = txt(scene, left, hy, o.label, 12, MUTED);
  head.push(label);
  hy += label.height + 6;
  const title = scene.add.text(left, hy, o.title, {
    fontFamily: FONT_PIX,
    fontSize: '24px',
    color: ink,
    wordWrap: { width: inner - 90 },
  });
  head.push(title);
  hy += title.height + 8;
  const hdr = hy;

  // ---- özet gövdesi: bloklar yerel y=0'da kurulur, aralık sonra verilir ----
  type Block = { objs: Phaser.GameObjects.GameObject[]; h: number };
  const blocks: Block[] = [];
  const flav = scene.add.text(left, 0, o.flavour, {
    fontFamily: FONT_BODY,
    fontSize: `${o.fs(14)}px`,
    color: '#3c3650',
    lineSpacing: 2,
    wordWrap: { width: inner },
  });
  if (o.flavour) blocks.push({ objs: [flav], h: flav.height });
  else flav.destroy(); // satır kapısı ölüm metni bırakmadıysa (Mülakat) boş blok yer kaplamasın

  // üç rakam: ince dikey ayraçlı üç sütun
  {
    const n = Math.max(1, o.stats.length),
      sw = inner / n,
      objs: Phaser.GameObjects.GameObject[] = [];
    o.stats.forEach((s, i) => {
      const x = left + i * sw + (i ? 10 : 0);
      const k = txt(scene, x, 0, s.k, 12, MUTED, '600');
      const v = scene.add.text(x, 17, s.v, { fontFamily: FONT_PIX, fontSize: '24px', color: s.color ?? ink });
      // sütuna sığmazsa küçült (kesme yok)
      const room = sw - (i ? 10 : 0) - 6;
      if (v.width > room) v.setScale(room / v.width);
      if (s.count) o.count(v, s.count.to, s.count.fmt, s.count.delay);
      objs.push(k, v);
      if (i) objs.push(scene.add.rectangle(left + i * sw, 2, 1, 44, 0xcfc6ae).setOrigin(0));
    });
    blocks.push({ objs, h: 46 });
  }
  if (o.cause) {
    const l = txt(scene, left, 1, o.cause.label, 12, MUTED, '600');
    const nm = txt(scene, left + inner, 0, o.cause.name, o.fs(14), '#a50f26').setOrigin(1, 0);
    blocks.push({ objs: [l, nm], h: 20 });
  }
  for (const r of o.payRows ?? []) {
    const l = txt(scene, left, 1, r.label, 12, MUTED, '600');
    const v = scene.add
      .text(left + inner, 0, r.value, { fontFamily: FONT_PIX, fontSize: '16px', color: '#1d5c37' })
      .setOrigin(1, 0)
      .setName('payRow');
    blocks.push({ objs: [l, v], h: 20 });
  }
  if (o.best) {
    const b = o.best,
      objs: Phaser.GameObjects.GameObject[] = [scene.add.rectangle(left, 0, inner, 1, 0xcfc6ae).setOrigin(0)];
    const cap = txt(scene, left, 10, b.caption.toLocaleUpperCase('tr-TR'), 12, MUTED).setLetterSpacing(1);
    const cell = 38,
      cy = 10 + cap.height + 6 + cell / 2;
    objs.push(
      cap,
      scene.add.rectangle(left + cell / 2, cy, cell, cell, 0x29233a).setStrokeStyle(1, 0x4a4262),
      iconImage(scene, b.id, left + cell / 2, cy, 36, b.icon),
    );
    const share = txt(scene, left + inner, cy, b.share, 16, ink).setOrigin(1, 0.5);
    const nm = txt(scene, left + cell + 10, cy, b.name, o.fs(14), ink).setOrigin(0, 0.5);
    const room = inner - cell - 10 - share.width - 10;
    if (nm.width > room && room > 0) nm.setScale(Math.max(0.7, room / nm.width));
    objs.push(nm, share);
    blocks.push({ objs, h: cy + cell / 2 - 0 });
  }
  if (o.hint) {
    const t = scene.add.text(left, 0, o.hint, {
      fontFamily: FONT_BODY,
      fontSize: `${o.fs(12)}px`,
      fontStyle: '700',
      color: '#5b4a8a',
      lineSpacing: 1,
      wordWrap: { width: inner },
      maxLines: 2,
    });
    blocks.push({ objs: [t], h: t.height });
  }
  if (o.badgeLine) {
    const bl = o.badgeLine,
      h = 28;
    const head = txt(scene, left + 14, h / 2, bl.head, 12, '#ffd84d', '900')
      .setOrigin(0, 0.5)
      .setLetterSpacing(1.5);
    const t = txt(scene, left + inner - 8, h / 2, bl.title, o.fs(12), '#f5f1ff').setOrigin(1, 0.5);
    const room = inner - 14 - head.width - 22;
    if (t.width > room && room > 0) t.setScale(Math.max(0.7, room / t.width));
    blocks.push({
      objs: [
        scene.add.rectangle(left, 0, inner, h, 0x1e1a2b).setOrigin(0),
        scene.add.rectangle(left, 0, 4, h, 0xffd84d).setOrigin(0),
        head,
        t,
      ],
      h,
    });
  }
  const sumRaw = blocks.reduce((a, b) => a + b.h, 0);
  const sumH = sumRaw + GAP0 * (blocks.length - 1);
  const detH = Math.ceil(o.details.height);

  // ---- kart yüksekliği: iki görünümün büyüğü, güvenli alana kısılır ----
  // ayrıntı özetten çok uzunsa kart şişmez: gövde özetin en çok DET_EXTRA (170 px) fazlası, fazlası ayrıntıda kayar
  const bodyH = Math.min(Math.max(sumH, detH), sumH + DET_EXTRA),
    content = hdr + 6 + bodyH + 8 + TOGGLE_H + PAD_B,
    fit = resultFit(H, sa0.top, sa0.bottom, content, RESULT_FOOT),
    { top, bh } = fit,
    bodyView = fit.view - hdr - 6 - 8 - TOGGLE_H - PAD_B,
    y0 = top + hdr + 6;

  // aralığı kalan boşluğa yay (en çok +30 px blok başına); sığmıyorsa taban aralık
  const spare = Math.max(0, bodyView - sumH),
    gap = GAP0 + (blocks.length > 1 ? Math.min(30, Math.floor(spare / (blocks.length - 1))) : 0);
  const sum = scene.add.container(0, 0);
  let yy = 0;
  blocks.forEach((b, i) => {
    for (const ob of b.objs) {
      (ob as Phaser.GameObjects.Text).y += yy;
      sum.add(ob);
    }
    yy += b.h + (i < blocks.length - 1 ? gap : 0);
  });
  const sumUsed = yy;

  // ---- kâğıt, başlık, damga ----
  c.add(frame(scene, 0, top + bh / 2, cw, bh, 'paper'));
  for (const h of head) {
    (h as Phaser.GameObjects.Text).y += top;
    c.add(h);
  }
  const stamp = scene.add
    .text(cw / 2 - 18, top + 40, o.win ? 'ONAYLANDI' : 'REDDEDİLDİ', {
      fontFamily: FONT_PIX,
      fontSize: '16px',
      color: o.win ? '#1f8a4c' : '#d63a52',
      padding: { x: 6, y: 3 },
    })
    .setOrigin(1, 0.5)
    .setAngle(-12);
  const sb = stamp.getBounds();
  c.add(
    scene.add
      .rectangle(stamp.x - sb.width / 2, stamp.y, sb.width + 4, sb.height + 2)
      .setStrokeStyle(2, o.win ? 0x1f8a4c : 0xd63a52)
      .setAngle(-12),
  );
  c.add(stamp);

  // ---- gövde: özet ↔ ayrıntılar (aynı alan) ----
  const needScroll = (h: number) => h > bodyView + 0.5;
  let sa: ScrollArea | null = null,
    isOpen = false;
  const mount = (body: Phaser.GameObjects.Container, h: number) => {
    if (needScroll(h)) {
      // içerik penceresi: gövde alanı; PC: fare tekerleği, sürükleme, PageUp/PageDown/Home/End
      sa = new ScrollArea(scene, W / 2 - cw / 2 + 4, y0, cw - 8, bodyView);
      sa.content.setX(W / 2).setDepth(30);
      body.setPosition(0, 0).setVisible(true);
      sa.content.add(body);
      sa.setContentHeight(h);
      sa.fades(COL.paper, 30);
      const kb = scene.input.keyboard,
        keys = (e: KeyboardEvent) => sa?.key(e.key, false);
      kb?.on('keydown', keys);
      const area = sa;
      c.once('destroy', () => {
        kb?.off('keydown', keys);
        area.destroy();
      });
    } else {
      body.setPosition(0, y0).setVisible(true);
      c.add(body);
    }
  };
  const unmount = (body: Phaser.GameObjects.Container) => {
    if (sa) {
      sa.content.remove(body, false);
      sa.destroy();
      sa = null;
      c.add(body);
    }
    body.setVisible(false);
  };
  c.add([sum, o.details]);
  o.details.setVisible(false);
  mount(sum, sumUsed);

  // ---- Ayrıntılar satırı (44 px, kâğıdın dibinde sabit) ----
  const ty = top + fit.view - PAD_B - TOGGLE_H;
  const row = scene.add.container(0, ty);
  const hit = scene.add
    .rectangle(left - 6, 0, inner + 12, TOGGLE_H, 0xffffff, 0.001)
    .setOrigin(0)
    .setInteractive({ useHandCursor: true });
  const lab = txt(
    scene,
    0,
    TOGGLE_H / 2 + 1,
    o.tabs.details.toLocaleUpperCase('tr-TR'),
    12,
    '#3c3650',
  ).setOrigin(0.5);
  lab.setLetterSpacing(1.5);
  const chev = scene.add.graphics();
  const drawChev = (open: boolean) => {
    chev.clear().fillStyle(0x3c3650, 1);
    const cx = Math.round(lab.x + lab.width / 2 + 14),
      cyy = TOGGLE_H / 2;
    if (open) chev.fillTriangle(cx - 5, cyy + 3, cx + 5, cyy + 3, cx, cyy - 3);
    else chev.fillTriangle(cx - 5, cyy - 3, cx + 5, cyy - 3, cx, cyy + 3);
  };
  drawChev(false);
  row.add([scene.add.rectangle(left, 0, inner, 1, 0xcfc6ae).setOrigin(0), hit, lab, chev]);
  if (o.badge > 0) {
    const bt = scene.add
      .text(0, 0, String(Math.min(99, o.badge)), {
        fontFamily: FONT_BODY,
        fontSize: '12px',
        fontStyle: '900',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0.52);
    const bw = Math.max(20, bt.width + 10),
      bx = left + inner - bw / 2 - 4,
      bg = scene.add.rectangle(bx, TOGGLE_H / 2, bw, 20, 0xd63a52).setStrokeStyle(2, 0x15171c);
    bt.setPosition(bx, TOGGLE_H / 2);
    row.add([bg, bt]);
    row.setData('badge', [bg, bt]);
  }
  c.add(row);
  const toggle = () => {
    isOpen = !isOpen;
    if (isOpen) {
      unmount(sum);
      mount(o.details, detH);
    } else {
      unmount(o.details);
      mount(sum, sumUsed);
    }
    lab.setText((isOpen ? o.tabs.summary : o.tabs.details).toLocaleUpperCase('tr-TR'));
    lab.setLetterSpacing(1.5);
    drawChev(isOpen);
    // rozet yalnız kapalıyken (ayrıntı görüldü)
    for (const b of (row.getData('badge') as Phaser.GameObjects.GameObject[] | undefined) ?? [])
      (b as Phaser.GameObjects.Text).setVisible(!isOpen);
  };
  hit.on('pointerup', toggle);
  focusable(scene, hit, toggle, { box: row, id: 'karne:details' });
  row.setName('karneDetails');

  return {
    top,
    bh,
    toggle,
    open: () => isOpen,
    probe: { hdr, sum: sumUsed, det: detH, view: bodyView, scroll: needScroll(Math.max(sumUsed, detH)) },
  };
}
