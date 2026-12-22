import Phaser from 'phaser';
import { banOf } from '../systems/mode-ban';
import { aboutSections } from '../systems/about';
import { seenOf } from '../systems/catalog';
import { recentOf, remember } from '../systems/gen';
import {
  handbookTabs,
  TAB_LABEL,
  handbookView,
  type HandbookItem,
  type HandbookTab,
} from '../systems/handbook';
import {
  DESK,
  DESK_WHO,
  deskItemLine,
  deskLayer,
  deskName,
  deskItems,
  deskPick,
  type DeskItemId,
  type DeskPool,
} from '../systems/lobby-desk';
import type { Box } from '../systems/mode-menu';
import { ivOn } from '../systems/interview';
import { Save } from '../systems/save';
import { ORDER, isUnlocked, unlockHint } from '../systems/unlocks';
import { at, stageRows } from '../systems/achievements';
import { lootBook } from '../systems/loot';
import { Update } from '../platform/update';
import { pressable } from './frames';
import { iconImage } from './icons';
import { focusable, markModal } from './keys';
import { KIT, num } from './kit-ink';
import { panel } from './kit-parts';
import { DIM_INK, dossier, leaf, tabStrip } from './kit-sheet';
import { ScrollArea } from './scroll-area';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';

/**
 * Lobi danışma bankosu (T15c): Açık Rıza'nın menüsü, Personel El Kitabı ve Hakkımızda panelleri. Metin yalnız
 * `data/lobby-desk.json` (onaylı) + mevcut veri (persona, düşman, silah adları/açıklamaları) + düz arayüz etiketi;
 * yeni mizah satırı yok. Paneller modal (`markModal`: arkadaki lobi klavyeyle gezilmez, Esc lobiden çıkmaz), karartma
 * dokunuşu yutar; `backdrop-filter` yok. Dokunma hedefleri ≥ 44 pt.
 */

/** öğeye basınca satırın balonda kalma süresi (ms), sonra öğe açılır */
export const ITEM_MS = 700;
/** kapanış satırının balonda kalma süresi (ms) */
export const CLOSE_MS = 650;
export const DEPTH = 60,
  PAD = 16,
  GAP = 8,
  BTN_H = 44;
const DIM = 0x0d0b14,
  ITEM_H = 60,
  /** kısa ekran (320×568): satır sıkışır, dokunma alanı 44'ün altına inmez */
  ITEM_MIN = 46;
/** öğe ikonları (`ui/icons.ts`) */
const ITEM_ICON: Partial<Record<DeskItemId, string>> = {
  offer: 'zimmet',
  ach: 'kidem',
  settings: 'gear',
  record: 'folder',
  handbook: 'excel',
  about: 'kart',
};

/** test kancası: açık panel, balondaki satır, tıklanabilir kutular (mantıksal px) */
export interface DeskProbe {
  open: 'desk' | 'handbook' | 'about' | 'offer' | null;
  line: string | null;
  items: (Box & { id: DeskItemId })[];
  close: Box | null;
  tab: HandbookTab | null;
  tabs: (Box & { id: HandbookTab })[];
  rows: string[];
  intro: string | null;
  about: string[];
  panel: Box | null;
  /** Teklif Paketi sayfası (ui/offer-panel.ts) */
  offer?: import('./offer-panel').OfferProbe;
}
export const emptyDeskProbe = (): DeskProbe => ({
  open: null,
  line: null,
  items: [],
  close: null,
  tab: null,
  tabs: [],
  rows: [],
  intro: null,
  about: [],
  panel: null,
});

/** havuzdan taze satır + geçmişe yaz (kozmetik zar `Math.random`; oyun RNG'sine dokunmaz) */
function pickLine(pool: DeskPool): string | null {
  return Save.apply((sv) => {
    const p = deskPick(pool, recentOf(sv.hist, deskLayer(pool), DESK_WHO), Math.random());
    if (p) sv.hist = remember(sv.hist ?? {}, deskLayer(pool), DESK_WHO, p.id);
    return p?.text ?? null;
  });
}

export interface Sheet {
  root: Phaser.GameObjects.Container;
  x: number;
  y: number;
  w: number;
  h: number;
}
/** karartma + ortalı karton dosya (`paper`: küçük soru kartı, tek kâğıt) */
export function sheet(
  scene: Phaser.Scene,
  W: number,
  H: number,
  w: number,
  h: number,
  kind: 'folder' | 'paper' = 'folder',
): Sheet {
  const root = scene.add.container(0, 0).setDepth(DEPTH),
    x = Math.round((W - w) / 2),
    y = Math.round((H - h) / 2);
  root.add([
    scene.add.rectangle(0, 0, W, H, DIM, 0.82).setOrigin(0).setInteractive(),
    kind === 'folder' ? dossier(scene, x, y, w, h) : panel(scene, 'paper', x, y, w + 3, h + 4),
  ]);
  return { root, x, y, w, h };
}
export const boxOf = (c: Phaser.GameObjects.Container, w: number, h: number): Box => ({
  x: Math.round(c.x - w / 2),
  y: Math.round(c.y - h / 2),
  w,
  h,
});

/** Esc → fn (yalnız bu panel; sahne kapanınca ya da panel yok olunca dinleme kalkar) */
export function escTo(scene: Phaser.Scene, root: Phaser.GameObjects.Container, fn: () => void) {
  const kb = scene.input.keyboard,
    born = performance.now();
  // panelden önce basılmış tuş yok sayılır: El Kitabı'nı kapatan Esc, aynı karede açılan danışmayı da kapatıyordu
  // (Phaser tuşları sonraki karede kuyruktan dağıtır; olay zamanı panelin doğuşundan eski)
  const h = (e: KeyboardEvent) => {
    if (e.repeat || e.timeStamp < born) return;
    if (e.key === 'Escape' || e.key === 'Backspace') fn();
  };
  kb?.on('keydown', h);
  root.once('destroy', () => kb?.off('keydown', h));
}

export interface DeskHooks {
  W: number;
  H: number;
  safe: { top: number; bottom: number };
  probe: DeskProbe;
  /** öğe açılınca (panel kapandıktan sonra) */
  open: (id: DeskItemId) => void;
  /** panel tümüyle kapandı (kapanış satırından sonra) */
  closed: () => void;
}

/**
 * Danışma menüsü: başlık (danışman adı), selam balonu, dört öğe (ad + alt başlık), Kapat. Öğeye basınca o öğenin
 * satırı `ITEM_MS` balonda, sonra panel kapanır ve `open(id)`. Kapat/Esc/karartma: kapanış satırı `CLOSE_MS`, sonra
 * `closed()`. Satır onaysızsa (veri `approved: false`) balon düz başlıkla kalır, gecikme yok.
 */
export function deskPanel(scene: Phaser.Scene, k: DeskHooks) {
  const { W, H } = k,
    avail = H - k.safe.top - k.safe.bottom - 16,
    cols = avail < 520 ? 2 : 1,
    w = Math.min(W - 24, cols === 2 ? 600 : 420),
    inner = w - 2 * PAD,
    itemW = cols === 2 ? Math.floor((inner - GAP) / 2) : inner,
    items = deskItems(ivOn(location.search)),
    rows = Math.ceil(items.length / cols),
    room = avail - (PAD + 24 + 10 + 64 + 18 + 12 + BTN_H + PAD),
    // sığmıyorsa önce satır, sonra balon kısalır
    itemH = Math.max(ITEM_MIN, Math.min(ITEM_H, Math.floor(room / rows) - GAP + 2)),
    gap = itemH < ITEM_H ? GAP - 2 : GAP,
    balH = room < rows * (ITEM_MIN + gap) ? 48 : 64,
    h = PAD + 24 + 10 + balH + 18 + rows * (itemH + gap) - gap + 18 + BTN_H + PAD,
    S = sheet(scene, W, H, w, h),
    { root } = S;
  let busy = false;
  root.add(
    scene.add
      .text(S.x + PAD, S.y + PAD - 2, deskName(), {
        fontFamily: FONT_PIX,
        fontSize: '24px',
        color: COL.paperInk,
      })
      .setOrigin(0, 0),
  );
  // balon: kâğıt + kuyruk (başlığa doğru)
  const by = S.y + PAD + 34;
  const tail = scene.add.graphics();
  for (let i = 0; i < 9; i++) {
    tail.fillStyle(num(KIT.ink), 1).fillRect(S.x + PAD + 27 - i, by - 7 + i, 2 * i + 4, 1);
    if (i > 2) tail.fillStyle(num(KIT.paperHi), 1).fillRect(S.x + PAD + 32 - i, by - 7 + i, 2 * i - 6, 1);
  }
  root.add(panel(scene, 'note', S.x + PAD, by, inner, balH));
  root.add(tail);
  const bal = scene.add
    .text(S.x + PAD + 14, by + balH / 2, '', {
      fontFamily: FONT_BODY,
      fontSize: '16px',
      fontStyle: '800',
      color: COL.paperInk,
      wordWrap: { width: inner - 28, useAdvancedWrap: true },
      lineSpacing: 2,
    })
    .setOrigin(0, 0.5);
  root.add(bal);
  const say = (s: string | null) => {
    bal.setText(s ?? deskName());
    for (let f = 16; f > 12 && bal.height > balH - 8; f--) bal.setFontSize(f);
    k.probe.line = s;
  };
  say(pickLine('greet'));

  // öğeler: iki satırlı düğme (ad + alt başlık), ok sağda
  const y0 = by + balH + 18;
  root.add(leaf(scene, S.x, y0, w, y0 + rows * (itemH + gap) - gap));
  k.probe.items = [];
  let first: Phaser.GameObjects.GameObject | undefined;
  items.forEach((it, i) => {
    const cx = S.x + PAD + (i % cols) * (itemW + GAP) + itemW / 2,
      cy = y0 + Math.floor(i / cols) * (itemH + gap) + itemH / 2,
      c = scene.add.container(Math.round(cx), Math.round(cy)),
      bg = panel(scene, 'row', 0, 0, itemW - 4, itemH).setOrigin(0.5),
      small = itemH < 54,
      ic = ITEM_ICON[it.id],
      lx = -itemW / 2 + (cols === 1 && ic ? 48 : 14);
    bg.setInteractive({ useHandCursor: true }).setName(it.label);
    const fire = () => {
      if (busy) return;
      const line = deskItemLine(it.id);
      busy = true;
      say(line);
      const go = () => {
        if (!root.active) return;
        root.destroy();
        k.probe.open = null;
        k.open(it.id);
      };
      if (line) scene.time.delayedCall(ITEM_MS, go);
      else go();
    };
    bg.on('pointerup', fire);
    pressable(c, bg);
    focusable(scene, bg, fire, { box: c, id: `desk:${it.id}` });
    c.add([
      bg,
      scene.add
        .text(lx, small ? -8 : -9, it.label, {
          fontFamily: FONT_BODY,
          fontSize: '16px',
          fontStyle: '800',
          color: COL.paperInk,
        })
        .setOrigin(0, 0.5),
      scene.add
        .text(lx, small ? 11 : 12, it.sub, {
          fontFamily: FONT_BODY,
          fontSize: small ? '12px' : '13px',
          fontStyle: '700',
          color: KIT.soft,
        })
        .setOrigin(0, 0.5),
      scene.add
        .text(itemW / 2 - 14, -1, '›', {
          fontFamily: FONT_BODY,
          fontSize: '22px',
          fontStyle: '800',
          color: COL.paperInk,
        })
        .setOrigin(1, 0.5),
    ]);
    if (cols === 1 && ic) c.add(iconImage(scene, ic, -itemW / 2 + 25, 0, itemH >= 54 ? 36 : 18));
    root.add(c);
    first ??= bg;
    k.probe.items.push({ ...boxOf(c, itemW, itemH), id: it.id });
  });

  const close = () => {
    if (busy) return;
    busy = true;
    const line = pickLine('close');
    say(line);
    const done = () => {
      if (!root.active) return;
      root.destroy();
      k.probe.open = null;
      k.probe.line = null;
      k.closed();
    };
    if (line) scene.time.delayedCall(CLOSE_MS, done);
    else done();
  };
  const cy = S.y + h - PAD - BTN_H / 2,
    kap = button(scene, Math.round(S.x + w / 2), Math.round(cy), inner, BTN_H, 'Kapat', close, false);
  root.add(kap);
  (root.list[0] as Phaser.GameObjects.Rectangle).on('pointerup', close);
  escTo(scene, root, close);
  markModal(scene, root, first);
  k.probe.open = 'desk';
  k.probe.close = boxOf(kap, inner, BTN_H);
  k.probe.panel = { x: S.x, y: S.y, w, h };
  return root;
}

export interface PageHooks {
  W: number;
  H: number;
  safe: { top: number; bottom: number };
  probe: DeskProbe;
  closed: () => void;
}

/** sayfa paneli: karton dosya, başlık + kâğıt yaprakta gövde (`sheetFrom(y)` yaprağı koyar) + Kapat; gövde kaydırılır */
export function page(scene: Phaser.Scene, k: PageHooks, title: string, maxW: number) {
  const { W, H } = k,
    w = Math.min(W - 24, maxW),
    h = Math.min(H - k.safe.top - k.safe.bottom - 24, 760),
    S = sheet(scene, W, H, w, h),
    { root } = S;
  // panel güvenli alanın ortasında
  const dy = Math.round((k.safe.top - k.safe.bottom) / 2);
  root.list.slice(1).forEach((o) => ((o as unknown as { y: number }).y += dy));
  S.y += dy;
  const head = scene.add.text(S.x + PAD, S.y + PAD - 4, title, {
    fontFamily: FONT_PIX,
    fontSize: '24px',
    color: COL.paperInk,
  });
  // dar ekranda sağ üstteki sayaçla çakışmasın
  if (head.width > w - 2 * PAD - 64) head.setFontSize(16).setY(S.y + PAD + 2);
  root.add(head);
  let gone = false;
  const close = () => {
    if (gone) return;
    gone = true;
    root.destroy();
    k.probe.open = null;
    k.closed();
  };
  const kap = button(
    scene,
    Math.round(S.x + w / 2),
    Math.round(S.y + h - PAD - BTN_H / 2),
    w - 2 * PAD,
    BTN_H,
    'Kapat',
    close,
    false,
  );
  root.add(kap);
  (root.list[0] as Phaser.GameObjects.Rectangle).on('pointerup', close);
  escTo(scene, root, close);
  k.probe.close = boxOf(kap, w - 2 * PAD, BTN_H);
  k.probe.panel = { x: S.x, y: S.y, w, h };
  const bodyTop = S.y + PAD + 30,
    bodyBot = S.y + h - PAD - BTN_H - 14;
  /** kâğıt yaprak: içeriği `top`'tan `bot`'a kadar (dosyanın hemen üstüne, yazıların altına girer) */
  const sheetFrom = (top: number, bot = bodyBot) => {
    const o = leaf(scene, S.x, top, w, bot);
    root.addAt(o, 2);
    return o;
  };
  return { ...S, close, kap, bodyTop, bodyBot, sheetFrom };
}

/** Yukarı/Aşağı, PageUp/PageDown, Home/End panel açıkken kaydırır (lobinin ok gezinmesi panelle birlikte döner) */
export function scrollKeys(
  scene: Phaser.Scene,
  root: Phaser.GameObjects.Container,
  area: () => ScrollArea | null,
) {
  const prev = scene.data.get('scrollKeys'),
    kb = scene.input.keyboard;
  scene.data.set('scrollKeys', true);
  const h = (e: KeyboardEvent) => area()?.key(e.key);
  kb?.on('keydown', h);
  root.once('destroy', () => {
    kb?.off('keydown', h);
    scene.data.set('scrollKeys', prev);
  });
}

/**
 * Personel El Kitabı: üç sekme (Personel / Düşmanlar / Silahlar), kapakta onaylı giriş satırı (havuzdan taze),
 * kaydırılan liste. Veri `systems/handbook.ts handbookView` (açılmış persona, görülen düşman/silah; kilitli ad gizli).
 */
export function handbookPanel(scene: Phaser.Scene, k: PageHooks, tab0: HandbookTab = 'staff') {
  const label = DESK.items.find((i) => i.id === 'handbook')?.label ?? 'El Kitabı',
    P = page(scene, k, label, 560),
    { root } = P,
    inner = P.w - 2 * PAD,
    stagesOn = ivOn(location.search),
    tabs = handbookTabs(stagesOn),
    view = Save.apply((sv) =>
      handbookView({
        unlocked: ORDER.filter((id) => isUnlocked(id, sv)),
        seen: seenOf(sv),
        recipes: sv,
        hint: unlockHint,
        ...(stagesOn
          ? {
              stages: stageRows(sv),
              stageSub: { live: at('live'), soon: at('soon') },
              loot: lootBook(),
              ban: banOf({ mode: 'survivor', iv: true })?.w,
            }
          : {}),
      }),
    ),
    intro = pickLine('intro');
  k.probe.open = 'handbook';
  k.probe.intro = intro;
  let y = P.bodyTop;
  if (intro) {
    const t = scene.add.text(P.x + PAD, y, intro, {
      fontFamily: FONT_BODY,
      fontSize: '14px',
      fontStyle: '700',
      color: KIT.ink,
      wordWrap: { width: inner, useAdvancedWrap: true },
      lineSpacing: 2,
    });
    root.add(t);
    y += Math.ceil(t.height) + 8;
  }
  let tab = tab0,
    area: ScrollArea | null = null;
  const count = scene.add
    .text(P.x + P.w - PAD, P.y + PAD + 4, '', {
      fontFamily: FONT_BODY,
      fontSize: '14px',
      fontStyle: '800',
      color: COL.paperInk,
    })
    .setOrigin(1, 0);
  root.add(count);
  // dosya sekmeleri: seçili olan sarı kenarlı ve altındaki kâğıtla birleşik (ui/kit-sheet.ts tabStrip)
  const top = y + 44 + 10,
    areaH = Math.max(60, P.bodyBot - top),
    strip = tabStrip(
      scene,
      P.x + 12,
      top - 8,
      P.w - 27,
      tabs.map((t) => ({ id: t, label: TAB_LABEL[t] })),
      (i) => {
        if (tab === tabs[i]) return;
        tab = tabs[i];
        paint();
      },
    );
  root.add(strip.off);
  root.add(leaf(scene, P.x, top, P.w, P.bodyBot));
  root.add([strip.on, strip.top]);
  const paint = () => {
    area?.destroy();
    strip.paint(tabs.indexOf(tab));
    const c = view.count[tab];
    count.setText(`${c.have} / ${c.total}`);
    area = new ScrollArea(scene, P.x + PAD, top, inner, areaH);
    area.content.setDepth(DEPTH + 1);
    const names = drawRows(scene, area, inner, view.tabs[tab]);
    area.fades(num(KIT.paper), DEPTH + 2);
    k.probe.tab = tab;
    k.probe.rows = names;
  };
  k.probe.tabs = strip.items.map((it, i) => ({ ...it.box, id: tabs[i] }));
  strip.items.forEach((it, i) =>
    focusable(
      scene,
      it.hit,
      () => {
        if (tab === tabs[i]) return;
        tab = tabs[i];
        paint();
      },
      { id: `hbtab:${it.id}` },
    ),
  );
  scrollKeys(scene, root, () => area);
  root.once('destroy', () => area?.destroy());
  paint();
  markModal(scene, root, strip.items[Math.max(0, tabs.indexOf(tab))].hit);
  return root;
}

/** liste satırları: bölüm başlığı / ad + alt satır + açıklama + sayı; soluk satır alfa 0,5. Dönen: çizilen adlar. */
function drawRows(
  scene: Phaser.Scene,
  area: ScrollArea,
  w: number,
  items: readonly HandbookItem[],
): string[] {
  const c = area.content,
    x = area.x,
    names: string[] = [];
  let y = 4;
  const txt = (s: string, size: number, color: string, dy: number, weight = '800') => {
    const t = scene.add.text(x, y + dy, s, {
      fontFamily: FONT_BODY,
      fontSize: `${size}px`,
      fontStyle: weight,
      color,
      wordWrap: { width: w - 4, useAdvancedWrap: true },
      lineSpacing: 1,
    });
    c.add(t);
    return Math.ceil(t.height);
  };
  for (const it of items) {
    if ('head' in it) {
      y += 4;
      // bölüm başlığı: karton şerit
      c.add(scene.add.rectangle(x, y - 3, w - 4, 24, num(KIT.kraftHi)).setOrigin(0));
      y += txt(it.head.toLocaleUpperCase('tr-TR'), 13, COL.paperInk, 0) + 10;
      const h = c.list[c.list.length - 1] as Phaser.GameObjects.Text;
      h.setX(x + 8);
      continue;
    }
    // kilitli satır soluk mürekkep (saydamlık yok: 12 px yazı ≥ 4,5:1 kalır)
    const dim = !!it.dim;
    names.push(it.name);
    y += txt(it.name, 16, dim ? DIM_INK : COL.paperInk, 0) + 2;
    if (it.sub) y += txt(it.sub, 12, dim ? DIM_INK : KIT.soft, 0) + 2;
    if (it.body) y += txt(it.body, 14, dim ? DIM_INK : '#2b2740', 0, '700') + 2;
    if (it.stat) y += txt(it.stat, 12, dim ? DIM_INK : KIT.good, 0) + 2;
    y += 6;
    c.add(scene.add.rectangle(x, y, w - 4, 1, num(KIT.line), 1).setOrigin(0));
    y += 8;
  }
  area.setContentHeight(y);
  return names;
}

/** Hakkımızda: oyun adı + sürüm, krediler, gizlilik, destek (düz bilgi metni; `systems/about.ts`). */
export function aboutPanel(scene: Phaser.Scene, k: PageHooks) {
  const label = DESK.items.find((i) => i.id === 'about')?.label ?? 'Hakkımızda',
    P = page(scene, k, label, 480),
    { root } = P,
    inner = P.w - 2 * PAD,
    top = P.bodyTop + 8,
    area = new ScrollArea(scene, P.x + PAD, top, inner, Math.max(60, P.bodyBot - top));
  P.sheetFrom(top);
  area.content.setDepth(DEPTH + 1);
  const secs = aboutSections(Update.local);
  let y = 2;
  const lines: string[] = [];
  for (const s of secs) {
    const hd = scene.add.text(area.x, y, s.head, {
      fontFamily: FONT_BODY,
      fontSize: '14px',
      fontStyle: '800',
      color: KIT.link,
    });
    area.content.add(hd);
    y += Math.ceil(hd.height) + 4;
    for (const l of s.body) {
      const t = scene.add.text(area.x, y, l, {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        fontStyle: '700',
        color: COL.paperInk,
        wordWrap: { width: inner - 4, useAdvancedWrap: true },
        lineSpacing: 2,
      });
      area.content.add(t);
      y += Math.ceil(t.height) + 4;
      lines.push(l);
    }
    y += 10;
  }
  area.setContentHeight(y);
  area.fades(num(KIT.paper), DEPTH + 2);
  scrollKeys(scene, root, () => area);
  root.once('destroy', () => area.destroy());
  k.probe.open = 'about';
  k.probe.about = [...secs.map((s) => s.head), ...lines];
  markModal(scene, root, P.kap.list[0] as Phaser.GameObjects.GameObject);
  return root;
}
