import HUB_ from '../data/hub.json';
import type { PersonaId } from '../data';
import type { FlowEvent, HubEntry } from './flow-machine';
import { hitRect } from './hub';
import { MODES, type ModeId } from './mode';
import { isSelfMurat } from './self-murat';
import { ARM_TOUCH } from '../ui/tap-pick';

/**
 * Çay ocağı sahnesi F3A (ADR 0019 geçiş adımı 3; yol haritası Faz 3 satırı): tek ekran, mesai sonu tek durak. Saf
 * modül (Phaser yok, `Save` yok); sahne `scenes/HubScene.ts`. Birim testi hub-room.test.ts.
 *
 * BAYRAK: `hub.json room.on` (varsayılan `false`) ya da yerel test kancası `?ocak`. Kapalıyken `shiftNext` tutanağın
 * bugünkü olayını birebir verir (etiket `null` = bugünkü etiket): eski akış aynı.
 * Açıkken Survivor/Hikâye (takvimli mod) mesai sonu: tutanak → çay ocağı → (Özlük | Sicil → geri ocak) → Devam →
 * sabah (hafta sonunda Hafta sonu ekranı). Nesneler bugünkü ekranları açar (ekranlar yeniden yazılmadı).
 * Metin: nesne etiketleri düz işlev adı (veride `label`); Murat Bey yalnız onaylı havuzdan konuşur (sahne seçer).
 */

/** Nesne eylemi (kapalı küme): Murat (sahnede söz), Özlük (ShopScene), Sicil (ServiceRecordScene), Devam (çıkış). */
export const ROOM_ACTS = ['talk', 'shop', 'record', 'leave'] as const;
export type RoomAct = (typeof ROOM_ACTS)[number];
export interface RoomObj {
  id: string;
  act: RoomAct;
  /** sanat pikseli [x, y, w, h]; dokunma kutusu `hitRect` ile ≥ 44 pt */
  rect: [number, number, number, number];
  /** etiket nesnenin altında mı üstünde mi */
  tag: 'below' | 'above';
  /** çizim dokusu (ui/hub-art.ts) ve sanat pikselinde sol üst köşesi (yoksa `rect` köşesi) */
  tex: string;
  at?: [number, number];
}
export interface RoomData {
  on: boolean;
  /** sanat tuvali (piksel) */
  art: [number, number];
  objects: RoomObj[];
}
export const ROOM = (HUB_ as unknown as { room: RoomData }).room;
/**
 * Nesne etiketleri: düz işlev adı, menüdeki düğme adlarıyla aynı (yeni mizah satırı değil). Kodda, çünkü `hub.json`
 * metinsizdir (kapı testi: Türkçe metin yok; hikâye metni Narrative'in onaylı verisinden gelir).
 */
export const ROOM_LABEL: Readonly<Record<RoomAct, string>> = {
  talk: 'Murat Bey',
  shop: 'Özlük',
  record: 'Sicil',
  leave: 'Devam',
};

/** `?ocak`: kapalı çay ocağını yerel testte açar. */
export const HUB_HOOK = (search: string) => /[?&]ocak\b/.test(search);
/** Çay ocağı sahnesi açık mı (bayrak ya da kanca). */
export const roomOn = (search = '', d: RoomData = ROOM) => d.on === true || HUB_HOOK(search);

/** Bu mod mesai sonunda ocağa uğrar mı: `hub: true` mod (Hikâye) her zaman; bayrak açıkken takvimli modlar da. */
export function hubAfter(mode: ModeId | undefined, search = '', d: RoomData = ROOM): boolean {
  const m = mode ? MODES[mode] : undefined;
  if (!m) return false;
  return m.hub || (roomOn(search, d) && m.calendar !== null);
}

/**
 * Tutanak birincil düğmesi: olay + etiket. Bayrak kapalıyken olay bugünküyle birebir aynı, etiket `null` (bugünkü
 * "ERTESİ SABAH" / "AYNI GÜN TEKRAR" / "HAFTA SONU" kalır).
 */
export function shiftNext(
  o: { persona: PersonaId; weekEnd: boolean; win: boolean; mode?: ModeId },
  search = '',
  d: RoomData = ROOM,
): { ev: Extract<FlowEvent, { type: 'next' }>; label: string | null } {
  const base = { type: 'next' as const, persona: o.persona, weekEnd: o.weekEnd, mode: o.mode };
  if (!roomOn(search, d) || !hubAfter(o.mode, search, d)) return { ev: base, label: null };
  return { ev: { ...base, hub: true, win: o.win }, label: TUTANAK_LABEL };
}
/** Bayrak açıkken tutanak birincil düğmesi (yer adı). */
export const TUTANAK_LABEL = 'ÇAY OCAĞI';

/** Nesne → olay (null: sahnede kalır, Murat konuşur). Ekran kapanınca aynı girişle ocağa döner (`back`). */
export function roomEvent(act: RoomAct, e: HubEntry): FlowEvent | null {
  switch (act) {
    case 'talk':
      return null;
    case 'shop':
      return { type: 'open', screen: 'shop', persona: e.persona, hub: e };
    case 'record':
      return { type: 'open', screen: 'record', persona: e.persona, hub: e };
    case 'leave':
      return { type: 'leaveHub', persona: e.persona, weekEnd: e.weekEnd };
  }
}

/** Devam'ın gittiği yer (birincil düğme metni, tutanaktaki bugünkü etiketler). */
export function leaveLabel(e: HubEntry, retry: string): string {
  if (e.weekEnd) return 'HAFTA SONU';
  return e.win ? 'ERTESİ SABAH' : retry.toLocaleUpperCase('tr');
}

/** Murat sahnede mi: oyuncu Murat Bey'i oynuyorsa tezgâh boş (kendi kendine çay vermez). */
export const muratHere = (persona: string) => !isSelfMurat(persona);

/** Atlanabilirlik: Devam girişten en geç bu kadar ms sonra dokunuşa açık (ADR 0019 §4, vizyon §5 "≤ 10 sn"). */
export const HUB_ARM_MS = ARM_TOUCH;
/** Tavan (test): sahne hiçbir koşulda bundan uzun bekletmez. */
export const HUB_MAX_MS = 10_000;

/** Kutu (mantıksal piksel). */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface RoomLayout {
  /** sanat ölçeği (tam sayı, mantıksal piksel / sanat pikseli) */
  k: number;
  art: Box;
  /** Murat'ın sözü (büst + satır) */
  cap: Box;
  /** Devam (birincil) */
  btn: Box;
  /** Ana menü (ikincil, üst sağ) */
  menu: Box;
  /** başlık sol üst */
  title: { x: number; y: number };
  landscape: boolean;
}
const TOP = 56,
  BTN_H = 52,
  MENU_W = 112,
  MENU_H = 44,
  CAP_H = 84,
  GAP = 12,
  ART_PAD = 4;

/**
 * Yerleşim (mantıksal piksel). Dikey: başlık · sanat · söz · Devam (alt başparmak bölgesi). Yatay (PC): sanat solda,
 * sağ sütunda söz + Devam (sanatın altına hizalı). Sanat her zaman tam sayı ölçek, kaydırma yok.
 */
export function roomLayout(
  W: number,
  H: number,
  sa: { top: number; bottom: number; left: number; right: number } = { top: 0, bottom: 0, left: 0, right: 0 },
  art: [number, number] = ROOM.art,
): RoomLayout {
  const [aw, ah] = art,
    l = sa.left + GAP,
    r = W - sa.right - GAP,
    t = sa.top + GAP,
    b = H - sa.bottom - GAP,
    menu = { x: r - MENU_W, y: t, w: MENU_W, h: MENU_H },
    title = { x: l, y: t + 10 },
    top = t + TOP,
    landscape = W > H * 1.15;
  if (landscape) {
    const colW = Math.min(360, Math.max(220, Math.floor((r - l) * 0.4))),
      k = Math.max(1, Math.floor(Math.min((r - l - colW - GAP * 2) / aw, (b - top) / ah))),
      w = aw * k,
      h = ah * k,
      x = Math.round(l + (r - l - colW - GAP * 2 - w) / 2),
      y = Math.round(top + (b - top - h) / 2),
      cx = x + w + GAP * 2,
      cw = Math.min(colW, r - cx);
    return {
      k,
      art: { x, y, w, h },
      cap: { x: cx, y, w: cw, h: CAP_H },
      btn: { x: cx, y: y + h - BTN_H, w: cw, h: BTN_H },
      menu,
      title,
      landscape,
    };
  }
  const btn = { x: l, y: b - BTN_H, w: r - l, h: BTN_H },
    room = btn.y - GAP - CAP_H - GAP - top,
    // sanat kenara daha yakın olabilir (ART_PAD): dikey telefonda ×3 sığsın (402 pt: 384)
    k = Math.max(1, Math.floor(Math.min((W - sa.left - sa.right - ART_PAD * 2) / aw, room / ah))),
    w = aw * k,
    h = ah * k,
    x = Math.round((W - w) / 2),
    // sanat + söz bloğu, başlık ile Devam arasında dikey ortalı
    y = Math.round(top + Math.max(0, (room - h) / 2));
  return {
    k,
    art: { x, y, w, h },
    cap: { x: l, y: y + h + GAP, w: r - l, h: CAP_H },
    btn,
    menu,
    title,
    landscape,
  };
}

/** Nesnenin dokunma kutusu (mantıksal piksel): sanat `rect`i ≥ 44 pt'ye büyür, sanat alanına kırpılmaz. */
export function objHit(o: RoomObj, L: RoomLayout): Box {
  const [x, y, w, h] = hitRect(o.rect, L.k);
  return { x: L.art.x + x * L.k, y: L.art.y + y * L.k, w: w * L.k, h: h * L.k };
}
