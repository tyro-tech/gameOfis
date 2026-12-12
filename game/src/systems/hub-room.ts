import HUB_ from '../data/hub.json';
import type { PersonaId } from '../data';
import type { CalScope } from './calendar';
import type { FlowEvent, HubEntry } from './flow-machine';
import { hitRect } from './hub';
import { MODES, type ModeId } from './mode';
import { isSelfMurat } from './self-murat';
import { backBox, backLabel } from '../ui/back-box';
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

/**
 * Nesne eylemi (kapalı küme): Murat (sahnede söz), Özlük (ShopScene), Sicil (ServiceRecordScene), Devam (çıkış);
 * Hikâye dilimi (F4B, `sliceOn`): pano ipucu şeridi (`clues`), gelen geçen (`visit`), Bedo köşesi (`bedo`), hepsi
 * sahnede söz.
 */
export const ROOM_ACTS = ['talk', 'shop', 'record', 'leave', 'clues', 'visit', 'bedo'] as const;
export type RoomAct = (typeof ROOM_ACTS)[number];
export interface RoomObj {
  id: string;
  act: RoomAct;
  /** sanat pikseli [x, y, w, h]; dokunma kutusu `hitRect` ile ≥ 44 pt */
  rect: [number, number, number, number];
  /**
   * etiket nesnenin altında mı üstünde mi (`none`: etiketsiz). `head`: ayakta duran karakter (ziyaretçi, F4C): etiket
   * başın üstünde, sığmazsa sanatın altında ya da yanında; bacakları örtmez (`tagBox`).
   */
  tag: 'below' | 'above' | 'head' | 'none';
  /**
   * çizim dokusu (ui/hub-art.ts; `sp`: atlas karakteri, kare sahnede) ve sanat pikselinde konumu: sol üst köşe (yoksa
   * `rect` köşesi); dilim karakterlerinde (ziyaretçi, Bedo; F4B) ayak noktası (alt orta)
   */
  tex: string;
  at?: [number, number];
}
export interface RoomData {
  on: boolean;
  /** sanat tuvali (piksel) */
  art: [number, number];
  objects: RoomObj[];
  /**
   * Hikâye dilimi kapısı (F4B): ocakta Hikâye satırları, ziyaretçi, Bedo, pano ipucu; 10:30 "Dinle" ipucu ve Cuma sabit
   * twist'i. Ocağa uğrayan (`hubAfter`) bu modlarda ve personalarda açık. Hikâye modu gelene kadar Survivor + bayrak.
   */
  slice?: { mode: string[]; persona: string[] };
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
  clues: 'Pano',
  visit: '', // ziyaretçinin adı (sahne)
  bedo: 'Bedo',
};

/** `?ocak` açar, `?ocak=0` kapatır (veri açıkken yerel kapatma; testler/bot eski yolu böyle koşar); yoksa null. */
export function HUB_HOOK(search: string): boolean | null {
  const m = /[?&]ocak(?:=([^&]*))?(?:&|$)/.exec(search);
  if (!m) return null;
  return m[1] !== '0';
}
/** Çay ocağı sahnesi açık mı (kanca veriyi ezer). */
export const roomOn = (search = '', d: RoomData = ROOM) => HUB_HOOK(search) ?? d.on === true;

/** Bu mod mesai sonunda ocağa uğrar mı: `hub: true` mod (Hikâye) her zaman; bayrak açıkken takvimli modlar da. */
export function hubAfter(mode: ModeId | undefined, search = '', d: RoomData = ROOM): boolean {
  const m = mode ? MODES[mode] : undefined;
  if (!m) return false;
  return m.hub || (roomOn(search, d) && m.calendar !== null);
}

/**
 * Hikâye dilimi açık mı (F4B): mod ocağa uğruyor (`hubAfter`: Hikâye her zaman, takvimli mod bayrakla) ve veri
 * kapısında (`room.slice` mod + persona). Kapalıyken (bayrak yok) oyun birebir aynı: ipucu, sabit twist, ocak nesneleri yok.
 */
export function sliceOn(mode: ModeId | undefined, persona: string, search = '', d: RoomData = ROOM): boolean {
  const s = d.slice;
  return !!s && !!mode && s.mode.includes(mode) && s.persona.includes(persona) && hubAfter(mode, search, d);
}

/**
 * Takvim kapsamı (F4H, systems/calendar.ts): Hikâye dilimi açık sabah Hikâye takvimiyle oynar, gerisi Survivor'unkiyle.
 * Bayraklar kapalıyken (ocak, mod menüsü) her zaman Survivor: oyun bugünkü gibi tek takvim.
 */
export const calScope = (
  mode: ModeId | undefined,
  persona: string,
  search = '',
  d: RoomData = ROOM,
): CalScope => (sliceOn(mode, persona, search, d) ? 'story' : 'survivor');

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
  // Hikâye (`hub: true`, F5A mod menüsünden) bayraktan bağımsız ocağa uğrar; diğer modlar yalnız bayrak açıkken
  if (!hubAfter(o.mode, search, d)) return { ev: base, label: null };
  return { ev: { ...base, hub: true, win: o.win }, label: TUTANAK_LABEL };
}
/** Bayrak açıkken tutanak birincil düğmesi (yer adı). */
export const TUTANAK_LABEL = 'ÇAY OCAĞI';

/** Nesne → olay (null: sahnede kalır, Murat konuşur). Ekran kapanınca aynı girişle ocağa döner (`back`). */
export function roomEvent(act: RoomAct, e: HubEntry): FlowEvent | null {
  switch (act) {
    case 'talk':
    case 'clues':
    case 'visit':
    case 'bedo':
      return null;
    case 'shop':
      return { type: 'open', screen: 'shop', persona: e.persona, hub: e };
    case 'record':
      return { type: 'open', screen: 'record', persona: e.persona, hub: e };
    case 'leave':
      return { type: 'leaveHub', persona: e.persona, weekEnd: e.weekEnd };
  }
}

/**
 * Özlük "Kapat" olayı (ShopScene): hafta sonu → Pazartesi sabahı (ocaktan geçildiyse kısa, F3C); ocaktan açıldıysa →
 * ocak; menüden → Personel Dosyası (T31). Bayrak kapalıyken `short` hiç gelmez: olay bugünküyle birebir.
 */
export function shopClose(o: {
  weekend: boolean;
  persona: PersonaId;
  hub: HubEntry | null;
  short?: boolean;
}): FlowEvent {
  if (o.weekend)
    return o.short
      ? { type: 'morning', persona: o.persona, short: true }
      : { type: 'morning', persona: o.persona };
  // menüden açıldıysa Personel Dosyası'na (Sicil ile aynı; T31: eskiden `quit` mod ekranını atlıyordu), ocaktan ocağa
  return o.hub ? { type: 'back', hub: o.hub } : { type: 'back' };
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
  /** Devam: tek birincil eylem, kapının etiketi (sanatın içinde, kapının hemen altında) */
  btn: Box;
  /** Ana menü (ikincil, üst sağ) */
  menu: Box;
  /** başlık sol üst */
  title: { x: number; y: number };
  landscape: boolean;
}
const TOP = 56,
  BTN_H = 48,
  BTN_W = 172,
  CAP_H = 84,
  /** yatay (PC): söz + cevap kutusu */
  CAP_LH = 176,
  /** dikey: söz kutusu artan payı yutar (sahne tam sayı ölçekte sabit), en çok bu kadar uzar */
  CAP_MAX = 208,
  /** dikey: söz kutusunun altında bırakılan en çok pay (~1 satır) */
  LINE = 28,
  GAP = 12,
  ART_PAD = 4;

/**
 * Devam düğmesi = kapının etiketi (F3B): kapı nesnesinin hemen altında, sanatın içinde kırpılı. Ayrı alt düğme yok;
 * kapı ve etiketi aynı işi yapan tek hedef. Dikey telefonda kapı tabanı ekranın alt yarısında (başparmak bölgesi).
 */
function doorBtn(art: Box, k: number, d: RoomData): Box {
  const o = d.objects.find((q) => q.act === 'leave'),
    w = Math.min(BTN_W, art.w - 8),
    h = BTN_H,
    cx = o ? art.x + (o.rect[0] + o.rect[2] / 2) * k : art.x + art.w / 2,
    yb = o ? art.y + (o.rect[1] + o.rect[3]) * k + 4 : art.y + art.h - h - 4,
    x = Math.max(art.x + 4, Math.min(Math.round(cx - w / 2), art.x + art.w - w - 4)),
    y = Math.min(Math.round(yb), art.y + art.h - h - 4);
  return { x, y, w, h };
}

/**
 * Yerleşim (mantıksal piksel). Dikey: başlık · sanat (tuval dikey, genişliği doldurur) · hemen altında söz; söz
 * tam sayı ölçeğin bıraktığı dikey payı yutar, altta en çok ~1 satır kalır (F3D). Yatay (PC): sanat solda, sağ
 * sütunda söz (sanatın ortasına hizalı; ikisi birlikte ortalı). Devam kapının etiketi (`doorBtn`). Sanat her zaman tam sayı ölçek, kaydırma yok.
 */
/** Dikey yerleşim sabitleri (test): söz tavanı ve altta kalan en çok pay. */
export const ROOM_FIT = { CAP_H, CAP_MAX, LINE, TOP, GAP } as const;

export function roomLayout(
  W: number,
  H: number,
  sa: { top: number; bottom: number; left: number; right: number } = { top: 0, bottom: 0, left: 0, right: 0 },
  art: [number, number] = ROOM.art,
  d: RoomData = ROOM,
): RoomLayout {
  const [aw, ah] = art,
    l = sa.left + GAP,
    r = W - sa.right - GAP,
    t = sa.top + GAP,
    b = H - sa.bottom - GAP,
    // sol üst ortak Geri düğmesi (ui/back-box.ts; ad "Ana menü"), başlık onun sağında
    menu = backBox(backLabel('Ana menü'), sa),
    title = { x: menu.x + menu.w + GAP, y: t + 10 },
    top = t + TOP,
    landscape = W > H * 1.15;
  if (landscape) {
    const colW = Math.min(360, Math.max(220, Math.floor((r - l) * 0.4))),
      k = Math.max(1, Math.floor(Math.min((r - l - colW - GAP * 2) / aw, (b - top) / ah))),
      w = aw * k,
      h = ah * k,
      // sanat + söz sütunu birlikte yatay ortalı (sağda boş alan kalmasın)
      x = Math.round(l + Math.max(0, (r - l - (w + GAP * 2 + colW)) / 2)),
      y = Math.round(top + (b - top - h) / 2),
      cx = x + w + GAP * 2,
      cw = Math.min(colW, r - cx),
      box = { x, y, w, h };
    return {
      k,
      art: box,
      // söz + cevap (F4B) iki blok: yatayda kutu sanat yüksekliğini aşmadan CAP_LH
      cap: { x: cx, y: Math.round(y + (h - Math.min(CAP_LH, h)) / 2), w: cw, h: Math.min(CAP_LH, h) },
      btn: doorBtn(box, k, d),
      menu,
      title,
      landscape,
    };
  }
  const room = b - top - GAP - CAP_H,
    // sanat kenara daha yakın olabilir (ART_PAD): dikey telefonda ×3 sığsın (402 pt: 360)
    k = Math.max(1, Math.floor(Math.min((W - sa.left - sa.right - ART_PAD * 2) / aw, room / ah))),
    w = aw * k,
    h = ah * k,
    // F3D: sahne başlığın hemen altında, söz sahneye bitişik ve tam sayı ölçeğin bıraktığı payı yutar (≤ CAP_MAX);
    // altta en çok ~1 satır kalır. Söz tavana dayanınca kalan fazla (büyük ekran) blokla birlikte ortalanır.
    rest = Math.max(CAP_H, b - top - h - GAP),
    capH = Math.min(CAP_MAX, Math.max(CAP_H, rest - LINE)),
    spare = Math.max(0, rest - capH - LINE),
    x = Math.round((W - w) / 2),
    y = Math.round(top + spare / 2),
    box = { x, y, w, h };
  return {
    k,
    art: box,
    cap: { x: l, y: y + h + GAP, w: r - l, h: capH },
    btn: doorBtn(box, k, d),
    menu,
    title,
    landscape,
  };
}

const hits = (a: Box, b: Box, pad = 2) =>
  a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;

/**
 * Nesne etiketinin kutusu (mantıksal piksel, sol üst + boyut); `w`×`h` etiket ölçüsü, `screenH` ekranın kullanılabilir
 * alt sınırı. `above`/`below`: nesnenin üstü/altı, sanatın içinde. `head` (F4C): sırayla başın üstü → sanatın altı
 * (ekran dışına ve söz kutusuna taşmadan) → sağ yan → sol yan (baş hizası); Devam düğmesi ve söz kutusuyla çakışan
 * aday atlanır, hiçbiri olmazsa `below`.
 */
export function tagBox(o: RoomObj, L: RoomLayout, w: number, h: number, screenH = Infinity): Box {
  const k = L.k,
    [rx, ry, rw, rh] = o.rect,
    A = L.art,
    cx = Math.round(A.x + (rx + rw / 2) * k),
    clampX = (x: number) => Math.max(A.x + 2, Math.min(x, A.x + A.w - w - 2)),
    at = (x: number, y: number): Box => ({ x: Math.round(x), y: Math.round(y), w, h }),
    above = at(clampX(cx - w / 2), Math.max(A.y + 2, A.y + ry * k - h - 2)),
    below = at(clampX(cx - w / 2), Math.min(A.y + A.h - h - 2, A.y + (ry + rh) * k + 2));
  if (o.tag === 'above') return above;
  if (o.tag !== 'head') return below;
  const top = A.y + ry * k,
    free = (b: Box, inArt: boolean) =>
      !hits(b, L.btn) &&
      !hits(b, L.cap) &&
      b.y + b.h <= screenH &&
      (!inArt || (b.x >= A.x && b.x + b.w <= A.x + A.w && b.y >= A.y)),
    cands: [Box, boolean][] = [
      [at(clampX(cx - w / 2), top - h - 2), true],
      [at(clampX(cx - w / 2), A.y + A.h + 4), false],
      [at(A.x + (rx + rw) * k + 2, top), true],
      [at(A.x + rx * k - w - 2, top), true],
    ];
  return cands.find(([b, inArt]) => free(b, inArt))?.[0] ?? below;
}

/** Nesnenin dokunma kutusu (mantıksal piksel): sanat `rect`i ≥ 44 pt'ye büyür, sanat alanına kırpılmaz. */
export function objHit(o: RoomObj, L: RoomLayout): Box {
  const [x, y, w, h] = hitRect(o.rect, L.k);
  return { x: L.art.x + x * L.k, y: L.art.y + y * L.k, w: w * L.k, h: h * L.k };
}
