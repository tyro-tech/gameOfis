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
import { frame, pressable } from './frames';
import { focusable, markModal } from './keys';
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
  ITEM_H = 60;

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
/** karartma + ortalı koyu panel */
export function sheet(scene: Phaser.Scene, W: number, H: number, w: number, h: number): Sheet {
  const root = scene.add.container(0, 0).setDepth(DEPTH),
    x = Math.round((W - w) / 2),
    y = Math.round((H - h) / 2);
  root.add([
    scene.add.rectangle(0, 0, W, H, DIM, 0.82).setOrigin(0).setInteractive(),
    frame(scene, x + w / 2, y + h / 2, w, h, 'dark'),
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
    balH = 64,
    h = PAD + 24 + 10 + balH + 12 + rows * (ITEM_H + GAP) + 4 + BTN_H + PAD,
    S = sheet(scene, W, H, w, h),
    { root } = S;
  let busy = false;
  root.add(
    scene.add
      .text(S.x + PAD, S.y + PAD, deskName(), { fontFamily: FONT_PIX, fontSize: '16px', color: COL.postit })
      .setOrigin(0, 0),
  );
  // balon: kâğıt + kuyruk (başlığa doğru)
  const by = S.y + PAD + 34;
  root.add(frame(scene, S.x + PAD + inner / 2, by + balH / 2, inner, balH, 'paper'));
  root.add(
    scene.add
      .triangle(S.x + PAD + 18, by, 0, 8, 8, 0, 16, 8, Phaser.Display.Color.HexStringToColor('#f4f0e6').color)
      .setOrigin(0.5, 1),
  );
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
  const y0 = by + balH + 12;
  k.probe.items = [];
  let first: Phaser.GameObjects.GameObject | undefined;
  items.forEach((it, i) => {
    const cx = S.x + PAD + (i % cols) * (itemW + GAP) + itemW / 2,
      cy = y0 + Math.floor(i / cols) * (ITEM_H + GAP) + ITEM_H / 2,
      c = scene.add.container(Math.round(cx), Math.round(cy)),
      bg = frame(scene, 0, 0, itemW, ITEM_H, 'btn2'),
      lx = -itemW / 2 + 14;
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
        .text(lx, -9, it.label, { fontFamily: FONT_BODY, fontSize: '16px', fontStyle: '800', color: COL.ink })
        .setOrigin(0, 0.5),
      scene.add
        .text(lx, 12, it.sub, { fontFamily: FONT_BODY, fontSize: '13px', fontStyle: '800', color: COL.muted })
        .setOrigin(0, 0.5),
      scene.add
        .text(itemW / 2 - 14, -1, '›', {
          fontFamily: FONT_BODY,
          fontSize: '22px',
          fontStyle: '800',
          color: COL.muted,
        })
        .setOrigin(1, 0.5),
    ]);
    root.add(c);
    first ??= bg;
    k.probe.items.push({ ...boxOf(c, itemW, ITEM_H), id: it.id });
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

/** sayfa paneli: başlık + gövde alanı + Kapat; gövde kaydırılır */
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
  root.add(
    scene.add.text(S.x + PAD, S.y + PAD, title, {
      fontFamily: FONT_BODY,
      fontSize: '18px',
      fontStyle: '800',
      color: COL.ink,
    }),
  );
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
  return { ...S, close, kap, bodyTop: S.y + PAD + 30, bodyBot: S.y + h - PAD - BTN_H - 10 };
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
      color: COL.muted,
      wordWrap: { width: inner, useAdvancedWrap: true },
      lineSpacing: 2,
    });
    root.add(t);
    y += Math.ceil(t.height) + 10;
  }
  // sekmeler
  const tw = Math.floor((inner - (tabs.length - 1) * GAP) / tabs.length),
    tabY = y + BTN_H / 2,
    tabBtns: Phaser.GameObjects.Container[] = [];
  let tab = tab0,
    area: ScrollArea | null = null;
  const count = scene.add
    .text(P.x + P.w - PAD, P.y + PAD + 4, '', {
      fontFamily: FONT_BODY,
      fontSize: '13px',
      fontStyle: '800',
      color: COL.muted,
    })
    .setOrigin(1, 0);
  root.add(count);
  // seçili sekme: koyu yazı + altında mürekkep çizgi (düğme krem kâğıt, sarı okunmaz)
  const bar = scene.add.rectangle(0, 0, tw - 12, 3, 0x15171c, 1).setOrigin(0);
  const top = y + BTN_H + 10,
    areaH = Math.max(60, P.bodyBot - top);
  const paint = () => {
    area?.destroy();
    tabBtns.forEach((b, i) => {
      const on = tabs[i] === tab;
      (b.list[1] as Phaser.GameObjects.Text).setColor(on ? COL.paperInk : '#4a4258');
      if (on) bar.setPosition(b.x - tw / 2 + 6, b.y + BTN_H / 2 - 6);
    });
    const c = view.count[tab];
    count.setText(`${c.have} / ${c.total}`);
    area = new ScrollArea(scene, P.x + PAD, top, inner, areaH);
    area.content.setDepth(DEPTH + 1);
    const names = drawRows(scene, area, inner, view.tabs[tab]);
    area.fades(0x1e1a2b, DEPTH + 2);
    k.probe.tab = tab;
    k.probe.rows = names;
  };
  k.probe.tabs = [];
  tabs.forEach((t, i) => {
    const cx = Math.round(P.x + PAD + i * (tw + GAP) + tw / 2),
      b = button(
        scene,
        cx,
        Math.round(tabY),
        tw,
        BTN_H,
        TAB_LABEL[t],
        () => {
          if (tab === t) return;
          tab = t;
          paint();
        },
        false,
      );
    // dört sekmede dar telefonda yazı sığmazsa küçülür (12 px'e kadar)
    const lt = b.list[1] as Phaser.GameObjects.Text;
    for (let f = 16; f > 12 && lt.width > tw - 8; f--) lt.setFontSize(f);
    root.add(b);
    tabBtns.push(b);
    k.probe.tabs.push({ ...boxOf(b, tw, BTN_H), id: t });
  });
  root.add(bar);
  scrollKeys(scene, root, () => area);
  root.once('destroy', () => area?.destroy());
  paint();
  markModal(scene, root, tabBtns[Math.max(0, tabs.indexOf(tab))].list[0] as Phaser.GameObjects.GameObject);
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
  const txt = (s: string, size: number, color: string, dy: number, alpha: number, weight = '800') => {
    const t = scene.add
      .text(x, y + dy, s, {
        fontFamily: FONT_BODY,
        fontSize: `${size}px`,
        fontStyle: weight,
        color,
        wordWrap: { width: w - 4, useAdvancedWrap: true },
        lineSpacing: 1,
      })
      .setAlpha(alpha);
    c.add(t);
    return Math.ceil(t.height);
  };
  for (const it of items) {
    if ('head' in it) {
      y += 4;
      y += txt(it.head.toLocaleUpperCase('tr-TR'), 13, COL.postit, 0, 1) + 6;
      continue;
    }
    const a = it.dim ? 0.5 : 1;
    names.push(it.name);
    y += txt(it.name, 16, COL.ink, 0, a) + 2;
    if (it.sub) y += txt(it.sub, 12, COL.muted, 0, a) + 2;
    if (it.body) y += txt(it.body, 14, '#d9d3e8', 0, a, '700') + 2;
    if (it.stat) y += txt(it.stat, 12, COL.mint, 0, a) + 2;
    y += 6;
    c.add(scene.add.rectangle(x, y, w, 1, 0x3a3350, 1).setOrigin(0));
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
    area = new ScrollArea(scene, P.x + PAD, P.bodyTop, inner, Math.max(60, P.bodyBot - P.bodyTop));
  area.content.setDepth(DEPTH + 1);
  const secs = aboutSections(Update.local);
  let y = 2;
  const lines: string[] = [];
  for (const s of secs) {
    const hd = scene.add.text(area.x, y, s.head, {
      fontFamily: FONT_BODY,
      fontSize: '14px',
      fontStyle: '800',
      color: COL.postit,
    });
    area.content.add(hd);
    y += Math.ceil(hd.height) + 4;
    for (const l of s.body) {
      const t = scene.add.text(area.x, y, l, {
        fontFamily: FONT_BODY,
        fontSize: '14px',
        fontStyle: '700',
        color: COL.ink,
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
  area.fades(0x1e1a2b, DEPTH + 2);
  scrollKeys(scene, root, () => area);
  root.once('destroy', () => area.destroy());
  k.probe.open = 'about';
  k.probe.about = [...secs.map((s) => s.head), ...lines];
  markModal(scene, root, P.kap.list[0] as Phaser.GameObjects.GameObject);
  return root;
}
