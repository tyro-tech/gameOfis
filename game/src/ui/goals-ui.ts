import Phaser from 'phaser';
import { F3_GOALS, type GoalCat, type GoalDef } from '../data';
import { goalTitle, goalsOf, gt, reqName, unlockName, type GoalView } from '../systems/goals';
import type { SaveData } from '../systems/save';
import { ICON_N, goalIconKey, sealKey } from './goals-art';
import { KIT, num } from './kit-ink';
import { panel, tag } from './kit-parts';
import { FONT_BODY, FONT_PIX } from './theme';

/**
 * Faz 3 R16 Yıllık Hedefler ekran parçaları (docs/ux/faz3-goals-screens.md; Sicil Hedefler sekmesi, terfi kilitli
 * şeridi + baloncuk, tutanak "HEDEF TAMAM" bloğu, başlıkta Sicil rozeti). Çizim burada, karar `systems/goals.ts`'te.
 * Kategori simgeleri 12×12, mühür damgaları 15×15 (`ui/goals-art.ts`, tam sayı ölçek); ✓/kilit 8×8 glyph.
 * Metinler `gt()`: onaylı anahtar yoksa nötr yer tutucu.
 */
export const INK = '#1b1724',
  /** kâğıt/kutucuk üstünde 5,3–5,9:1 (UX: eski MUTED 4,42:1 idi) */
  MUTED2 = '#5f5873',
  OK_GREEN = '#1d5c37',
  BAR = 0x3a66d6,
  BAR_BG = 0xd2cab8,
  DASH = 0x6b6478;

/** Hedef/başarım satırının zemini: form hücresi (`ui/kit-parts.ts` row); biten nane tonlu, kilitli kum */
export function goalCell(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  st: 'open' | 'done' | 'locked',
) {
  const c = panel(scene, 'row', x, y, w, h);
  if (c instanceof Phaser.GameObjects.NineSlice && st !== 'open')
    c.setTint(st === 'done' ? 0xd6f0dc : 0xece2cc);
  return c;
}
/** kategori rengi (renk körü güvenli: simge ve ad da taşır) */
export const CAT_COL: Record<GoalCat, number> = {
  persona: 0xffb3c8,
  trade: 0xc9c1f5,
  mod: 0xffd84d,
  upg: 0x8fb8ff,
  contract: 0x9fe3c0,
  seal: 0xffa24d,
};
const GLYPH: Record<string, string[]> = {
  check: ['.......#', '......##', '.....##.', '#...##..', '##.##...', '.###....', '..#.....', '........'],
  lock: ['..####..', '.##..##.', '.#....#.', '########', '###..###', '###..###', '########', '########'],
};
/** 8×8 pixel simge (ölçek tam sayı) */
export function glyph(scene: Phaser.Scene, name: string, cx: number, cy: number, color: number, s = 2) {
  const g = scene.add.graphics().fillStyle(color, 1),
    rows = GLYPH[name] ?? [],
    x0 = Math.round(cx - 4 * s),
    y0 = Math.round(cy - 4 * s);
  rows.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) if (r[i] === '#') g.fillRect(x0 + i * s, y0 + j * s, s, s);
  });
  return g;
}
/** kategori kutusu: renkli kare + 12×12 pixel simge (tam sayı ölçek; 30–34 px kutuda ×2) */
export function catBox(scene: Phaser.Scene, cat: GoalCat, x: number, y: number, size: number) {
  const c = scene.add.container(x, y),
    s = Math.max(1, Math.floor((size - 4) / ICON_N));
  c.add(scene.add.rectangle(0, 0, size, size, CAT_COL[cat]).setOrigin(0).setStrokeStyle(1, 0x1b1724, 0.6));
  c.add(
    scene.add
      .image(
        Math.round((size - ICON_N * s) / 2),
        Math.round((size - ICON_N * s) / 2),
        goalIconKey(scene, cat),
      )
      .setOrigin(0)
      .setScale(s),
  );
  return c;
}
/** mühür damgası (15×15 kırmızı mürekkep, merkez kökenli, ×`s`) */
export const sealImage = (scene: Phaser.Scene, id: string, x: number, y: number, s = 2) =>
  scene.add.image(x, y, sealKey(scene, id)).setScale(s);
/** biten mühür hedefinin damgası (yoksa null) */
const sealOf = (def: GoalDef) => (def.cat === 'seal' ? (def.unlock.seal ?? null) : null);

/**
 * Sicil Karne başlığı: kazanılan mühürler küçük damgalar olarak (×2, 30 px) yan yana, altında mühür adı (kırmızı,
 * büyük harf; `goals.json` text `seal.<id>`, onaylı ad yoksa yalnız damga). Hiç mühür yoksa çizmez (h 0).
 */
export function sealBand(scene: Phaser.Scene, sv: Pick<SaveData, 'goals'>, x: number, y: number, w: number) {
  const gs = goalsOf(sv),
    done = new Set(gs?.done ?? []),
    ids = F3_GOALS.seals.filter((id) => F3_GOALS.goals.some((g) => g.unlock.seal === id && done.has(g.id))),
    objs: Phaser.GameObjects.GameObject[] = [];
  if (!ids.length) return { objs, h: 0 };
  const slot = Math.floor(w / F3_GOALS.seals.length);
  let h = 0;
  ids.forEach((id, i) => {
    const cx = x + slot * i + slot / 2,
      dy = i % 2 ? 2 : 0; // elle basılmış: hafif kaçık
    objs.push(sealImage(scene, id, Math.round(cx), y + 15 + dy));
    const name = F3_GOALS.text?.[`seal.${id}`];
    let th = 0;
    if (typeof name === 'string' && name.trim()) {
      const t = scene.add
        .text(Math.round(cx), y + 34 + dy, name.toLocaleUpperCase('tr'), {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '900',
          color: '#d63a52',
          align: 'center',
          wordWrap: { width: slot - 6 },
          maxLines: 2,
        })
        .setOrigin(0.5, 0);
      objs.push(t);
      th = t.height + 4;
    }
    h = Math.max(h, 34 + dy + th);
  });
  return { objs, h };
}
/** 2 px kesik çerçeve (kilitli satır, kilitli şerit) */
export function dash2(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  color = DASH,
) {
  g.fillStyle(color, 1);
  for (let i = 0; i < w; i += 10) {
    g.fillRect(x + i, y, Math.min(6, w - i), 2);
    g.fillRect(x + i, y + h - 2, Math.min(6, w - i), 2);
  }
  for (let i = 0; i < h; i += 10) {
    g.fillRect(x, y + i, 2, Math.min(6, h - i));
    g.fillRect(x + w - 2, y + i, 2, Math.min(6, h - i));
  }
  return g;
}
/** koyu küçük çip ("8/25", "YENİ", "Nasıl?") */
export function chip(scene: Phaser.Scene, x: number, y: number, s: string, bg = '#1b1724', fg = '#f5f1ff') {
  return scene.add.text(x, y, s, {
    fontFamily: FONT_BODY,
    fontSize: '12px',
    fontStyle: '900',
    color: fg,
    backgroundColor: bg,
    padding: { x: 5, y: 2 },
  });
}

/**
 * Hedef satırı (Sicil "Sıradaki 3" ve akordeon içi). Hâller: sürüyor (mavi çubuk), yakın (2 px koyu çerçeve), bitmiş
 * (açık yeşil zemin, ✓, "TAMAM" / yeni "YENİ"), kilitli (kesik çerçeve, kilit, sayaç yok, "Önce: <ön koşul>").
 * Başlık en çok 2 satır, kesilmez; satır en az 64 px, içerik kadar uzar. Dönen: nesneler + yükseklik.
 */
export function goalRow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  v: GoalView,
  o: { near?: boolean; fresh?: boolean } = {},
) {
  const objs: Phaser.GameObjects.GameObject[] = [],
    box = 34,
    tx = x + 8 + box + 10,
    cntW = v.locked || v.done ? 0 : 64,
    tw = x + w - 10 - cntW - tx;
  const title = scene.add.text(tx, y + 9, goalTitle(v.def), {
    fontFamily: FONT_BODY,
    fontSize: '14px',
    fontStyle: '800',
    color: v.locked ? MUTED2 : INK,
    // satır sayısı sınırı yok: dar sütunda (PC 1366 ızgarası, iPhone SE) başlık kesilmez, satır uzar
    wordWrap: { width: tw - (v.done ? 50 : 0) },
  });
  const sub = scene.add.text(
    tx,
    title.y + title.height + 3,
    v.locked
      ? `${gt('req')} ${reqName(v.def.req ?? '')}`
      : `${gt(v.done ? 'done' : 'opens')} ${unlockName(v.def)}`,
    {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      fontStyle: v.done ? '600' : '400',
      color: v.done ? OK_GREEN : MUTED2,
      wordWrap: { width: tw },
    },
  );
  const h = Math.max(64, sub.y + sub.height + (v.done || v.locked ? 10 : 18) - y);
  objs.push(goalCell(scene, x, y, w, h, v.done ? 'done' : v.locked ? 'locked' : 'open'));
  if (v.locked) objs.push(dash2(scene.add.graphics(), x, y, w, h));
  else if (o.near && !v.done)
    objs.push(
      scene.add
        .rectangle(x + 1, y + 1, w - 2, h - 2)
        .setOrigin(0)
        .setStrokeStyle(2, 0x1b1724),
    );
  // sol kutu: kategori / ✓ / kilit
  const by = y + Math.round((h - box) / 2);
  const seal = v.done ? sealOf(v.def) : null;
  if (seal) objs.push(sealImage(scene, seal, x + 8 + box / 2, by + box / 2));
  else if (v.done) {
    objs.push(tag(scene, x + 8, by, box, box, KIT.good));
    objs.push(glyph(scene, 'check', x + 8 + box / 2, by + box / 2, 0xffffff));
  } else if (v.locked) {
    objs.push(tag(scene, x + 8, by, box, box, '#d2cab8'));
    objs.push(glyph(scene, 'lock', x + 8 + box / 2, by + box / 2, 0x5f5873));
  } else objs.push(catBox(scene, v.def.cat, x + 8, by, box));
  objs.push(title, sub);
  if (v.done) {
    const c = o.fresh ? chip(scene, x + w - 10, y + 8, gt('newChip')) : null;
    if (c) objs.push(c.setOrigin(1, 0));
    else
      objs.push(
        scene.add
          .text(x + w - 10, y + 10, gt('okChip'), {
            fontFamily: FONT_BODY,
            fontSize: '12px',
            fontStyle: '900',
            color: OK_GREEN,
          })
          .setOrigin(1, 0),
      );
  } else if (!v.locked) {
    objs.push(
      scene.add
        .text(x + w - 10, y + 10, v.count, {
          fontFamily: FONT_BODY,
          fontSize: '12px',
          fontStyle: '800',
          color: INK,
        })
        .setOrigin(1, 0),
    );
    const bw = w - 10 - (tx - x),
      bx = tx,
      bby = y + h - 13;
    objs.push(scene.add.rectangle(bx, bby, bw, 8, BAR_BG).setOrigin(0));
    objs.push(scene.add.rectangle(bx, bby, Math.max(2, (bw * v.have) / v.need), 8, BAR).setOrigin(0));
  }
  return { objs, h };
}

/**
 * Terfi ekranı kilitli B şeridi (UX §2): 56 px, nötr kilit simgesi, "B · Kilitli · 212/250", hedef adı, sağ üstte
 * koyu "Nasıl?" çipi, altta 4 px ilerleme. Kart değil: numara, kısayol, mühür yok. `cw` kart genişliği.
 */
export function lockedStrip(scene: Phaser.Scene, cx: number, cy: number, cw: number, v: GoalView, h = 56) {
  const c = scene.add.container(cx, cy),
    l = -cw / 2,
    t = -h / 2;
  c.add(scene.add.rectangle(0, 0, cw, h, 0xb9b5c7));
  c.add(dash2(scene.add.graphics(), l, t, cw, h, 0x4a4458));
  c.add(glyph(scene, 'lock', l + 26, 0, 0x2a2438, 3));
  const tx = l + 50,
    q = chip(scene, cw / 2 - 8, t + 7, gt('q'), '#15171c').setOrigin(1, 0);
  const t1 = scene.add.text(tx, t + 8, `B · ${gt('locked')} · ${v.have}/${v.need}`, {
    fontFamily: FONT_BODY,
    fontSize: '14px',
    fontStyle: '800',
    color: INK,
  });
  const t2 = scene.add.text(tx, t + 28, goalTitle(v.def), {
    fontFamily: FONT_BODY,
    fontSize: '12px',
    fontStyle: '600',
    color: INK,
    wordWrap: { width: cw / 2 - 8 - q.width - 8 - tx + cw / 2 },
    maxLines: 1,
  });
  // dar ekran (iPhone SE, 44 px şerit): tek satır, hedef adı baloncukta
  if (h < 50) {
    t1.setY(-t1.height / 2 - 2);
    q.setY(-q.height / 2 - 2);
    t2.setVisible(false);
  }
  const bw = cw - 60;
  c.add([
    t1,
    t2,
    q,
    scene.add.rectangle(tx, h / 2 - 8, bw, 4, 0x8a85a0).setOrigin(0),
    scene.add.rectangle(tx, h / 2 - 8, Math.max(2, (bw * v.have) / v.need), 4, 0x1b1724).setOrigin(0),
  ]);
  return c;
}

/**
 * "Nasıl açılır" baloncuğu (UX §2): karartma + kuyruklu kâğıt balon şeridin altında. Kapanış: herhangi bir dokunuş,
 * Esc/Enter/Space ya da 4 sn; ilk dokunuş yalnız kapatır (alttaki kart seçilmez; karartma tüm ekranı tutar).
 * `stripY` şeridin alt kenarı (ekran koordinatı). Kapanınca `onClose`.
 */
export function tipBalloon(
  scene: Phaser.Scene,
  W: number,
  H: number,
  cx: number,
  stripTop: number,
  stripBottom: number,
  cw: number,
  v: GoalView,
  onClose: () => void,
  /** karartmanın üstünde kalacak şerit (açıkken bu katmana taşınır, kapanınca yerine döner) */
  lift?: Phaser.GameObjects.Container,
) {
  const c = scene.add.container(0, 0);
  const dim = scene.add.rectangle(0, 0, W, H, 0x0a0814, 0.62).setOrigin(0).setInteractive();
  c.add(dim);
  const home = lift?.parentContainer ?? null;
  if (lift) {
    home?.remove(lift);
    c.add(lift);
  }
  // şerit yukarıda kalır: sarı 3 px çerçeve
  c.add(
    scene.add
      .rectangle(cx, (stripTop + stripBottom) / 2, cw + 4, stripBottom - stripTop + 4)
      .setStrokeStyle(3, 0xffd84d),
  );
  const bw = Math.min(cw, 340),
    bx = cx - bw / 2,
    by = stripBottom + 14,
    P = 12;
  const lab = scene.add.text(bx + P, by + P, gt('how').toLocaleUpperCase('tr'), {
    fontFamily: FONT_BODY,
    fontSize: '12px',
    fontStyle: '900',
    color: MUTED2,
  });
  lab.setLetterSpacing(1);
  const tt = scene.add.text(bx + P, lab.y + lab.height + 4, goalTitle(v.def), {
    fontFamily: FONT_BODY,
    fontSize: '15px',
    fontStyle: '800',
    color: INK,
    wordWrap: { width: bw - P * 2 },
    maxLines: 2,
  });
  const ly = tt.y + tt.height + 6;
  const link = scene.add.text(bx + P, ly, gt('link'), {
    fontFamily: FONT_BODY,
    fontSize: '13px',
    fontStyle: '800',
    color: INK,
  });
  const cnt = scene.add
    .text(bx + bw - P, ly, `${v.have}/${v.need}`, { fontFamily: FONT_PIX, fontSize: '16px', color: INK })
    .setOrigin(1, 0);
  const barY = ly + 22,
    bbw = bw - P * 2;
  const tap = scene.add
    .text(bx + bw - P, barY + 14, gt('tap'), { fontFamily: FONT_BODY, fontSize: '12px', color: MUTED2 })
    .setOrigin(1, 0);
  const bh = tap.y + tap.height + P - by;
  const paper = panel(scene, 'note', bx, by, bw + 2, bh + 3);
  const tail = scene.add.triangle(cx, by - 8, 0, 10, 10, 0, 20, 10, num(KIT.paperHi)).setOrigin(0.5, 0);
  c.add([
    paper,
    tail,
    lab,
    tt,
    link,
    cnt,
    scene.add.rectangle(bx + P, barY, bbw, 8, BAR_BG).setOrigin(0),
    scene.add.rectangle(bx + P, barY, Math.max(2, (bbw * v.have) / v.need), 8, BAR).setOrigin(0),
    tap,
  ]);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    timer.remove();
    kb?.off('keydown', key);
    if (lift?.active) {
      c.remove(lift);
      if (home?.active) home.add(lift);
    }
    c.destroy();
    onClose();
  };
  dim.on('pointerup', close);
  const timer = scene.time.delayedCall(4000, close);
  const kb = scene.input.keyboard;
  const key = (e: KeyboardEvent) => {
    if (!e.repeat && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) {
      e.stopImmediatePropagation?.();
      close();
    }
  };
  kb?.on('keydown', key);
  c.once('destroy', () => {
    timer.remove();
    kb?.off('keydown', key);
  });
  c.alpha = 0;
  scene.tweens.add({ targets: c, alpha: 1, duration: 120 });
  return { c, close };
}

/**
 * Tutanak "HEDEF TAMAM" satırı (UX §3): açık yeşil zemin, sol 4 px yeşil şerit, 30 px ✓ kutusu (damga animasyonu için
 * `check` ayrı container, merkez kökenli; mühür hedefinde kırmızı damga), hedef adı 14/800, "Açıldı: <ad>" 12/600 yeşil.
 */
export function doneRow(scene: Phaser.Scene, x: number, y: number, w: number, def: GoalDef) {
  const tx = x + 8 + 30 + 10,
    tw = x + w - 8 - tx;
  const title = scene.add.text(tx, y + 6, goalTitle(def), {
    fontFamily: FONT_BODY,
    fontSize: '14px',
    fontStyle: '800',
    color: INK,
    wordWrap: { width: tw },
    maxLines: 2,
  });
  const sub = scene.add.text(tx, title.y + title.height + 2, `${gt('done')} ${unlockName(def)}`, {
    fontFamily: FONT_BODY,
    fontSize: '12px',
    fontStyle: '600',
    color: OK_GREEN,
    wordWrap: { width: tw },
  });
  const h = Math.max(44, sub.y + sub.height + 6 - y);
  const check = scene.add.container(x + 8 + 15, y + h / 2);
  // mühür hedefi: ✓ yerine kırmızı damga basılır (aynı animasyon)
  const seal = sealOf(def);
  if (seal) check.add(sealImage(scene, seal, 0, 0));
  else check.add([tag(scene, -15, -15, 30, 30, KIT.good), glyph(scene, 'check', 0, 0, 0xffffff)]);
  const objs: Phaser.GameObjects.GameObject[] = [goalCell(scene, x, y, w, h, 'done'), check, title, sub];
  return { objs, h, check };
}

/** Kırmızı sayı rozeti (UX: 20 px, `#d63a52`, beyaz rakam, 2 px koyu çerçeve) */
export function badge(scene: Phaser.Scene, x: number, y: number, n: number) {
  const s = n > 99 ? '99+' : String(n),
    c = scene.add.container(x, y),
    t = scene.add
      .text(0, 0, s, { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '900', color: '#ffffff' })
      .setOrigin(0.5, 0.52),
    w = Math.max(20, t.width + 10);
  c.add([tag(scene, -Math.round(w / 2), -11, w, 22, KIT.red), t]);
  return c;
}
