import Phaser from 'phaser';
import { Haptic } from '../platform/haptics';
import { Save } from '../systems/save';
import { VENUES, pickVenue, setVenue, venueFloor, venueName } from '../systems/venue';
import type { Rect } from './layout';
import { focusable, markModal } from './keys';
import { KIT, num } from './kit-ink';
import { panel, tag } from './kit-parts';
import { leaf } from './kit-sheet';
import { BTN_H, DEPTH, PAD, boxOf, escTo, sheet } from './lobby-desk';
import { ScrollArea } from './scroll-area';
import { COL, FONT_BODY, FONT_PIX, button } from './theme';
import { VENUE_GAP as GAP, venueCols } from './venue-place';
import { venueThumb } from './venue-thumb';

/**
 * Survivor'da mekân seçimi (Personel Dosyası → kat düğmesi): seçilebilir her mekân bir kart (o kattan kesit, kat, ad).
 * Dokunuş seçer, kayda yazar ve kapatır; Kapat / Esc / karartma değiştirmeden kapatır. Izgara mekân sayısıyla büyür,
 * sığmayınca kayar. Klavye: oklar gezer, Enter seçer.
 */
export interface VenueProbe {
  open: boolean;
  panel: Rect | null;
  /** kart kutuları: `y` listede (ekran y = `top` + y − `scroll`) */
  cards: { id: string; floor: string; name: string; on: boolean; box: Rect }[];
  top: number;
  areaH: number;
  scroll: number;
  close: Rect | null;
}
export const emptyVenueProbe = (): VenueProbe => ({
  open: false,
  panel: null,
  cards: [],
  top: 0,
  areaH: 0,
  scroll: 0,
  close: null,
});

/** düz işlev etiketleri (metin onayı gerektirmez) */
const HEAD = 'Mekân seç',
  CLOSE = 'Kapat',
  ON = 'Seçili';
/** kartta resmin altındaki iki satırın payı */
const FOOT = 46,
  EDGE = 4;

export function venueSheet(
  scene: Phaser.Scene,
  k: {
    W: number;
    H: number;
    safe: { top: number; bottom: number };
    probe: VenueProbe;
    /** kapandı; `id` seçilen mekân, vazgeçildiyse null */
    closed: (id: string | null) => void;
  },
) {
  const cur = Save.apply(pickVenue),
    { cols, cardW, thumbH } = venueCols(k.W - 24 - 2 * PAD, VENUES.length),
    cardH = thumbH + EDGE + FOOT,
    rows = Math.ceil(VENUES.length / cols),
    listH = rows * (cardH + GAP) - GAP + 4,
    w = cols * (cardW + GAP) - GAP + 2 * PAD,
    headH = 34,
    fixed = PAD + headH + 16 + BTN_H + PAD,
    h = Math.min(fixed + listH, k.H - k.safe.top - k.safe.bottom - 24),
    S = sheet(scene, k.W, k.H, w, h),
    { root } = S,
    dy = Math.round((k.safe.top - k.safe.bottom) / 2),
    P = k.probe;
  root.list.slice(1).forEach((o) => ((o as unknown as { y: number }).y += dy));
  S.y += dy;
  // panelin boş yerine dokunuş vazgeç sayılmaz (yalnız karartma)
  root.add(scene.add.zone(S.x, S.y, w, h).setOrigin(0).setInteractive());
  const x0 = S.x + PAD,
    top = S.y + PAD + headH,
    areaH = h - fixed;
  root.add([
    leaf(scene, S.x, top, w, top + areaH),
    scene.add.text(x0, S.y + PAD - 6, HEAD, { fontFamily: FONT_PIX, fontSize: '24px', color: COL.paperInk }),
  ]);

  const area = new ScrollArea(scene, x0 - 4, top - 2, w - 2 * PAD + 8, areaH + 4);
  area.content.setDepth(DEPTH + 1);
  // liste kaydırma kabında, `root`ta değil: klavye kapsamı ikisini birden görsün diye kap köke bağlanır
  root.add(area.content);
  const sync = () => (P.scroll = area.scroll);
  scene.events.on('update', sync);
  root.once('destroy', () => {
    scene.events.off('update', sync);
    area.destroy();
  });

  let done = false;
  const close = (id: string | null) => {
    if (done) return;
    done = true;
    root.destroy();
    Object.assign(P, emptyVenueProbe());
    k.closed(id);
  };
  const pick = (id: string) => {
    if (done) return;
    Haptic.select();
    Save.apply((sv) => setVenue(sv, id));
    Save.write();
    close(id);
  };

  let first: Phaser.GameObjects.GameObject | undefined;
  P.cards = VENUES.map((id, i) => {
    const x = x0 + (i % cols) * (cardW + GAP),
      y = 4 + Math.floor(i / cols) * (cardH + GAP),
      on = id === cur,
      bg = panel(scene, 'row', x, y, cardW, cardH).setInteractive({ useHandCursor: true }).setName(id),
      pic = scene.add
        .image(x + EDGE, y + EDGE, venueThumb(scene, id, cardW - 2 * EDGE, thumbH - EDGE))
        .setOrigin(0),
      rim = scene.add.rectangle(x + EDGE, y + thumbH, cardW - 2 * EDGE, 2, num(KIT.ink)).setOrigin(0),
      ty = y + thumbH + EDGE + 4,
      floor = scene.add.text(x + 10, ty, venueFloor(id), {
        fontFamily: FONT_PIX,
        fontSize: '16px',
        color: COL.paperInk,
      }),
      name = scene.add.text(x + 10, ty + 18, venueName(id), {
        fontFamily: FONT_BODY,
        fontSize: '13px',
        fontStyle: '800',
        color: KIT.soft,
      });
    if (name.width > cardW - 16) name.setFontSize(12);
    area.content.add([bg, pic, rim, floor, name]);
    if (on) {
      const t = scene.add
        .text(0, 0, ON, { fontFamily: FONT_BODY, fontSize: '12px', fontStyle: '800', color: KIT.ink })
        .setOrigin(0.5);
      const tw = Math.ceil(t.width) + 12;
      t.setPosition(x + cardW - 4 - tw / 2 - 2, y + 14);
      area.content.add([
        panel(scene, 'sel', x - 1, y - 1, cardW + 2, cardH + 2),
        tag(scene, x + cardW - 6 - tw, y + 5, tw, 18, KIT.yellow),
        t,
      ]);
      first = bg;
    }
    bg.on('pointerup', (p: Phaser.Input.Pointer) => area.tapOk(p) && pick(id));
    focusable(scene, bg, () => pick(id), {
      id: `venue:${id}`,
      onFocus: () => area.reveal(y, y + cardH, 120),
    });
    return {
      id,
      floor: floor.text,
      name: name.text,
      on,
      box: { x, y, w: cardW, h: cardH },
    };
  });
  area.setContentHeight(listH + 4);
  if (area.scrollable) area.fades(num(KIT.paper), DEPTH + 2);
  const sel = P.cards.find((c) => c.on);
  if (sel) area.scrollTo(Math.max(0, sel.box.y + cardH - areaH));

  const inner = w - 2 * PAD,
    btn = button(
      scene,
      Math.round(S.x + w / 2),
      Math.round(S.y + h - PAD - BTN_H / 2),
      inner,
      BTN_H,
      CLOSE,
      () => close(null),
      false,
    );
  root.add(btn);
  P.open = true;
  P.panel = { x: S.x, y: S.y, w, h };
  P.top = top - 2;
  P.areaH = areaH + 4;
  P.close = boxOf(btn, inner, BTN_H);
  sync();
  (root.list[0] as Phaser.GameObjects.Rectangle).on('pointerup', () => close(null));
  escTo(scene, root, () => close(null));
  markModal(scene, root, first, true);
  return root;
}
