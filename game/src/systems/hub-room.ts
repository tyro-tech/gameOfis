import HUB_ from '../data/hub.json';
import type { PersonaId } from '../data';
import type { CalScope } from './calendar';
import type { FlowEvent, HubEntry } from './flow-machine';
import { hitRect } from './hub';
import { MODES, type ModeId } from './mode';
import { isSelfMurat } from './self-murat';
import { backBox, backLabel } from '../ui/back-box';
import { ARM_TOUCH } from '../ui/tap-pick';
import { HUB_LAYOUT, type HubForm, type HubStationId, type Pt, type Rect } from '../art/hub-room-art';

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
  /**
   * sanattaki yeri (T32c): `HUB_LAYOUT[form].stations` istasyonu ya da `visitor` (gelen geçen: atlas karakteri,
   * düzenin `visitor` ayak noktasında; Timur ziyaretçiyse kanepedeki Timur). Kutu, etiket, balon ucu oradan.
   */
  station: HubStationId | 'visitor';
}
export interface RoomData {
  on: boolean;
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
  /** sanat düzeni (T32c): geniş ekran `pc` (320×180), dikey ekran `phone` (130×282) */
  form: HubForm;
  /** sanat ölçeği (tam sayı, mantıksal piksel / sanat pikseli) */
  k: number;
  /** sanat tuvalinin ekrandaki kutusu (sol üst `ofs`; ekrandan taşabilir, taşan yalnız tavan/zemin) */
  art: Box;
  /** güvenli alan (etiket, balon, düğme bunun içinde kalır) */
  safe: Box;
  /**
   * Devam: tek birincil eylem. PC'de asansörün `tag` noktasında (üst orta); telefonda başparmak bölgesinde (alt şerit,
   * güvenli alanın üstünde, tam genişliğe yakın, ≥ 52 pt). Asansöre dokunmak da Devam.
   */
  btn: Box;
  /** Telefon: alt şeritte ortak diyalog paneli (Devam'ın hemen üstü; sahne bunun üstünde biter). PC'de yok. */
  panel: Box | null;
  /** Ana menü (ikincil, üst sağ) */
  menu: Box;
  /** başlık: PC'de Ana menü'nün sağında (sol hizalı); telefonda sağ üst köşe (sağ hizalı, asansörün üstüne binmez) */
  title: { x: number; y: number; right: boolean };
}
const TOP = 56,
  BTN_H = 48,
  BTN_W = 172,
  GAP = 12,
  /** dikey (telefon): tuvalin altından kırpılabilen zemin şeridi (sanat pikseli; Bedo'nun ayağının altı) */
  PHONE_FLOOR_CROP = 12,
  /** telefon: tavandan en çok buraya kadar kırpılır (sanat pikseli; asansör ≥ 44 sanat px görünür kalır) */
  PHONE_CEIL_MAX = 76,
  /** telefon Devam: yükseklik (≥ 52 pt), güvenli alt kenardan boşluk, en geniş hâli (tablet) */
  DOOR_H = 54,
  DOOR_PAD = 8,
  DOOR_MAX_W = 480,
  /** telefon diyalog paneli: ad sekmesi + 3 satır (konuşan 2 + cevap 1), Devam'la arası, en geniş hâli */
  PANEL_H = 92,
  PANEL_GAP = 8,
  PANEL_MAX_W = 560,
  /** istasyon etiketi yüksekliği (mantıksal px; HubScene `tag`) */
  TAG_H = 22;
/** Yerleşim sabitleri (test). */
export const ROOM_FIT = {
  TOP,
  GAP,
  BTN_H,
  MIN_PT: 44,
  PHONE_FLOOR_CROP,
  PHONE_CEIL_MAX,
  DOOR_H,
  PANEL_H,
  TAG_H,
} as const;

/** Form: geniş ekran (yatay, PC) `pc`, dikey ekran (telefon) `phone`. */
export const roomForm = (W: number, H: number): HubForm => (W > H ? 'pc' : 'phone');

/** Sanat pikseli → mantıksal piksel (tuvalin sol üstü `L.art`). */
export const artPt = (L: RoomLayout, p: Pt) => ({ x: L.art.x + p[0] * L.k, y: L.art.y + p[1] * L.k });
const artBox = (L: RoomLayout, r: Rect): Box => ({
  x: L.art.x + r[0] * L.k,
  y: L.art.y + r[1] * L.k,
  w: r[2] * L.k,
  h: r[3] * L.k,
});
const overlaps = (a: Box, b: Box, pad = 0) =>
  a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, Math.max(lo, hi)));

/** Atlas karakterinin (40×34, ayak (20,31)) görünen gövdesi, ayak noktasından (sanat pikseli). */
const CHAR_BOX = { w: 18, h: 31 };
/** Nesnenin sanattaki yeri (sanat pikseli): görünen kutu, etiket üst-orta, balon ucu (başın üstü), parıltı. */
export interface ObjArt {
  box: Rect;
  tag: Pt;
  bubble: Pt;
  spark: Pt;
}
/** Atlas karakteri (ziyaretçi, kahraman) ayak noktasından: kutu, etiket ayağın altında, balon başın üstünde. */
export function charArt(foot: Pt): ObjArt {
  const [x, y] = foot,
    box: Rect = [x - Math.floor(CHAR_BOX.w / 2), y - CHAR_BOX.h, CHAR_BOX.w, CHAR_BOX.h];
  return { box, tag: [x, y + 2], bubble: [x, box[1] - 1], spark: [box[0] + box[2] - 1, box[1] + 1] };
}
/**
 * Nesnenin istasyonu (T32b `HUB_LAYOUT`). Ziyaretçi bir istasyon değil, ayak noktası (`visitor`); Sensei Timur
 * ziyaretçiyse kanepedeki Timur istasyonu konuşur (odada ikinci Timur yok).
 */
export function objArt(o: RoomObj, form: HubForm, visitor: string | null = null): ObjArt {
  const L = HUB_LAYOUT[form];
  if (o.station === 'visitor') {
    if (visitor === 'timur') return L.stations.timur;
    return charArt(L.visitor);
  }
  return L.stations[o.station];
}

/**
 * Yerleşim (mantıksal piksel). Sanat tam sayı ölçekle ekranı doldurur (PC 1280×720 ×4, 1080p mantıksal 960×540 ×3,
 * telefon 390 pt ×3): genişlik güvenli alana sığar. PC: tuval ortalanır, Devam asansörün etiket noktasında (başka bir
 * nesnenin dokunma kutusunu örtmesin diye yatayda kayabilir). Telefon: alt şerit başparmağa (Devam tam genişliğe yakın,
 * üstünde ortak diyalog paneli); sahne panelin üstünde biter, yer yetmezse ölçek küçülmez, tavan kırpılır (en çok
 * `PHONE_CEIL_MAX`; tavan güvenli alanın, hatta ekranın dışına taşabilir). Kaydırma yok.
 */
export function roomLayout(
  W: number,
  H: number,
  sa: { top: number; bottom: number; left: number; right: number } = { top: 0, bottom: 0, left: 0, right: 0 },
  d: RoomData = ROOM,
): RoomLayout {
  const form = roomForm(W, H),
    A = HUB_LAYOUT[form],
    [aw, ah] = A.size,
    sw = W - sa.left - sa.right,
    sh = H - sa.top - sa.bottom,
    safe = { x: sa.left, y: sa.top, w: sw, h: sh },
    t = sa.top + GAP,
    // sol üst ortak Geri düğmesi (T31, ui/back-box.ts; ad "Ana menü"), başlık onun sağında
    menu = backBox(backLabel('Ana menü'), sa),
    title = { x: menu.x + menu.w + GAP, y: t + 10, right: false };
  if (form === 'phone') {
    const bw = Math.min(sw - 24, DOOR_MAX_W),
      btn = {
        x: Math.round(sa.left + (sw - bw) / 2),
        y: H - sa.bottom - DOOR_PAD - DOOR_H,
        w: bw,
        h: DOOR_H,
      },
      pw = Math.min(sw - 12, PANEL_MAX_W),
      panel = { x: Math.round(sa.left + (sw - pw) / 2), y: btn.y - PANEL_GAP - PANEL_H, w: pw, h: PANEL_H },
      floor = panel.y - 2, // sahnenin (zemin şeridi) en alt sınırı
      keepBot = ah - PHONE_FLOOR_CROP,
      fits = (k: number) => (keepBot - PHONE_CEIL_MAX) * k <= floor - sa.top;
    let k = Math.max(1, Math.floor(sw / aw));
    while (k > 1 && !fits(k)) k--;
    const x = Math.round(sa.left + (sw - aw * k) / 2),
      y = Math.round(clamp((H - ah * k) / 2, sa.top - PHONE_CEIL_MAX * k, floor - keepBot * k));
    return {
      form,
      k,
      art: { x, y, w: aw * k, h: ah * k },
      safe,
      btn,
      panel,
      menu,
      title: { x: sa.left + sw - GAP, y: t + 14, right: true },
    };
  }
  const keepTop = A.safeTop,
    keepBot = ah,
    k = Math.max(1, Math.floor(Math.min(sw / aw, sh / (keepBot - keepTop)))),
    x = Math.round(sa.left + (sw - aw * k) / 2),
    lo = sa.top - keepTop * k,
    hi = H - sa.bottom - keepBot * k,
    y = Math.round(clamp((H - ah * k) / 2, lo, hi)),
    L: RoomLayout = {
      form,
      k,
      art: { x, y, w: aw * k, h: ah * k },
      safe,
      btn: { x: 0, y: 0, w: 0, h: 0 },
      panel: null,
      menu,
      title,
    };
  L.btn = doorBtn(L, d);
  return L;
}

/** Sahnenin görünen, dokunulabilir bandı (mantıksal y): güvenli alanın üstü → telefonda diyalog panelinin üstü. */
const sceneBand = (L: RoomLayout) => ({
  top: L.safe.y,
  bot: L.panel ? L.panel.y - 2 : L.safe.y + L.safe.h,
});

/**
 * Devam düğmesi: asansörün `tag` noktası düğmenin üst ortası (T32c). Güvenli alana kıstırılır; başka bir nesnenin
 * dokunma kutusunu örterse yatayda en yakın boş yere kayar (asansörden kopmadan, en çok yarım düğme). Dar ekranda
 * (iPhone SE ×2) boş yer yoksa en az örten yer seçilir: örtülen kutuda ≥ 44 pt'lik açık şerit kalır (`hitFree`) ve
 * kişi (Murat, ziyaretçi, Bedo) yerine eşya örtülür.
 */
function doorBtn(L: RoomLayout, d: RoomData): Box {
  const door = d.objects.find((o) => o.act === 'leave'),
    tag = door ? artPt(L, objArt(door, L.form).tag) : { x: L.art.x + L.art.w / 2, y: L.art.y + L.art.h / 2 },
    w = Math.min(BTN_W, L.safe.w - 8),
    h = BTN_H,
    x0 = L.safe.x + 4,
    x1 = L.safe.x + L.safe.w - w - 4,
    y = Math.round(clamp(tag.y, L.safe.y + TOP, L.safe.y + L.safe.h - h - 4)),
    others = d.objects
      .filter((o) => o.act !== 'leave')
      .map((o) => ({ hit: objHit(o, L), who: o.act === 'talk' || o.act === 'visit' || o.act === 'bedo' })),
    at = (dx: number): Box => ({ x: Math.round(clamp(tag.x - w / 2 + dx, x0, x1)), y, w, h });
  let best = at(0),
    cost = Infinity;
  for (let i = 0; i <= w / 2; i += 2)
    for (const dx of i ? [i, -i] : [0]) {
      const b = at(dx);
      let c = 0;
      for (const o of others) {
        if (!overlaps(o.hit, b)) continue;
        if (!hitFree(o.hit, b)) c += 1e9;
        c += area(cut(o.hit, b)) * (o.who ? 4 : 1);
      }
      if (c === 0) return b;
      if (c < cost) {
        best = b;
        cost = c;
      }
    }
  return best;
}
const area = (b: Box) => Math.max(0, b.w) * Math.max(0, b.h);
/** İki kutunun kesişimi. */
function cut(a: Box, b: Box): Box {
  const x = Math.max(a.x, b.x),
    y = Math.max(a.y, b.y);
  return { x, y, w: Math.min(a.x + a.w, b.x + b.w) - x, h: Math.min(a.y + a.h, b.y + b.h) - y };
}
/** `hit` kutusunun `cover` dışında kalan, ≥ 44 pt'lik açık bir şeridi var mı (dokunma hedefi yaşar). */
export function hitFree(hit: Box, cover: Box, min = 44): boolean {
  if (!overlaps(hit, cover)) return true;
  const top = cover.y - hit.y,
    bot = hit.y + hit.h - (cover.y + cover.h),
    left = cover.x - hit.x,
    right = hit.x + hit.w - (cover.x + cover.w);
  return (Math.max(top, bot) >= min && hit.w >= min) || (Math.max(left, right) >= min && hit.h >= min);
}

/** Nesnenin dokunma kutusu (mantıksal piksel): görünen sanat kutusu ≥ 44 pt'ye büyür (`hitRect`). */
export function objHit(o: RoomObj, L: RoomLayout, visitor: string | null = null): Box {
  const b = artBox(L, hitRect(objArt(o, L.form, visitor).box, L.k)),
    { top, bot } = sceneBand(L),
    y0 = Math.max(b.y, top),
    y1 = Math.min(b.y + b.h, bot);
  // telefonda tavan kırpılınca (asansör) görünen bandın dışı dokunmaz; panel ve Devam'ın altına inmez
  return { x: b.x, y: y0, w: b.w, h: Math.max(0, y1 - y0) };
}

/** Kahramanın görünen gövdesi (mantıksal piksel; etiketler bunu örtmez). */
export const heroBox = (L: RoomLayout): Box => artBox(L, charArt(HUB_LAYOUT[L.form].hero).box);

/**
 * Etiket kutusu (mantıksal piksel): üst ortası nesnenin `tag` noktası (nesnenin altı). Devam düğmesini, telefonun
 * diyalog panelini ve kahramanın başını örtmez: önce yatayda en yakın boş yere kayar (en çok etiket genişliği), olmazsa nesnenin üstüne (`bubble`)
 * çıkar; güvenli alanın altına taşarsa da üste. Yatayda güvenli alana kıstırılır.
 */
export function tagBox(o: RoomObj, L: RoomLayout, w: number, h: number, visitor: string | null = null): Box {
  const a = objArt(o, L.form, visitor),
    p = artPt(L, a.tag),
    q = artPt(L, a.bubble),
    block = [L.btn, heroBox(L), ...(L.panel ? [L.panel] : [])].filter((b) => b.w > 0),
    lo = L.safe.x + 2,
    hi = L.safe.x + L.safe.w - w - 2,
    bottom = sceneBand(L).bot - (L.panel ? 0 : 2),
    at = (x: number, y: number): Box => ({ x: Math.round(clamp(x, lo, hi)), y: Math.round(y), w, h }),
    free = (b: Box) => b.y >= L.safe.y && b.y + b.h <= bottom && !block.some((k) => overlaps(k, b));
  for (const y of [p.y, q.y - h - 2])
    for (let i = 0; i <= w; i += 2)
      for (const dx of i ? [-i, i] : [0]) {
        const b = at(p.x - w / 2 + dx, y);
        if (free(b)) return b;
      }
  return p.y + h <= bottom ? at(p.x - w / 2, p.y) : at(p.x - w / 2, q.y - h - 2);
}

/** Konuşma balonu: kutu (mantıksal piksel) ve kuyruğun yönü (`down`: balon başın üstünde, kuyruk aşağı). */
export interface BubbleBox extends Box {
  down: boolean;
}
/** Engelden kaçan balonun başa en çok uzaklığı (mantıksal px; daha uzağı konuşandan kopuk görünür). */
export const BUBBLE_REACH = 40;
/**
 * Balonu ucun (`tip`, başın üstü) üstüne koy: yatayda uca ortalı, `area`ya kıstırılı. `gap` kuyruk + ad sekmesi
 * payı. `avoid` (Devam düğmesi, önceki balon) örtülmez; sıra: ucun üstü → engel ile baş arasındaki boşluk → engelin
 * üstü (başa `BUBBLE_REACH` içinde) → ayağın altı (`foot`, kuyruk yukarı) → engelin altı (aynı sınır). Hiçbiri olmazsa
 * bugünkü kural (üst, yoksa alt; alana kıstırılı).
 */
export function placeBubble(
  tip: { x: number; y: number },
  w: number,
  h: number,
  area: Box,
  gap: number,
  avoid: Box[] = [],
  foot = tip.y,
): BubbleBox {
  const x = Math.round(clamp(tip.x - w / 2, area.x, area.x + area.w - w)),
    yLo = area.y,
    yHi = area.y + area.h - h,
    top = tip.y - gap, // balonun altı en çok burada (baş üstü)
    bot = foot + gap, // ayak altı: balonun üstü en az burada
    ok = (y: number) => y >= yLo && y <= yHi && !avoid.some((o) => overlaps(o, { x, y, w, h })),
    cand: { y: number; down: boolean }[] = [{ y: top - h, down: true }];
  for (const o of avoid)
    if (o.y + o.h <= tip.y) cand.push({ y: Math.min(o.y + o.h + 2, top - h), down: true });
  for (const o of avoid) {
    const y = Math.min(top, o.y - 2) - h;
    if (top - (y + h) <= BUBBLE_REACH) cand.push({ y, down: true });
  }
  cand.push({ y: bot, down: false });
  for (const o of avoid) {
    const y = Math.max(bot, o.y + o.h + 2);
    if (y - bot <= BUBBLE_REACH) cand.push({ y, down: false });
  }
  for (const c of cand) if (ok(c.y)) return { x, y: Math.round(c.y), w, h, down: c.down };
  if (top - h >= area.y) return { x, y: Math.round(top - h), w, h, down: true };
  return { x, y: Math.round(Math.min(tip.y + gap, yHi)), w, h, down: false };
}
/**
 * İki balon (konuşan + kahramanın cevabı) üst üste binerse alanı ikiye böl: soldaki uç sol şeridi, sağdaki sağ
 * şeridi alır (sınır iki ucun ortası, kıstırılı). Dönen şeritler `[a'nınki, b'ninki]`.
 */
export function bubbleLanes(a: { x: number }, b: { x: number }, area: Box, gap: number): [Box, Box] {
  const mid = Math.round(clamp((a.x + b.x) / 2, area.x + area.w * 0.3, area.x + area.w * 0.7)),
    left: Box = { x: area.x, y: area.y, w: mid - gap / 2 - area.x, h: area.h },
    right: Box = { x: mid + gap / 2, y: area.y, w: area.x + area.w - mid - gap / 2, h: area.h };
  return a.x <= b.x ? [left, right] : [right, left];
}
export { overlaps as boxOverlap };

/**
 * Pano kart yuvaları (sanat pikseli, pano karesinin sol üstünden; 7×7, `hub-room-art.ts pano()`): haftanın ipuçları
 * bunların üstüne çizilir (5 gün = 5 yuva). Test sanattaki yuvalarla aynı yerde olduklarını denetler.
 */
export const PANO_SLOT = 7;
export const PANO_SLOTS: Pt[] = Array.from({ length: 5 }, (_, i) => [
  5 + (i % 3) * 9,
  5 + Math.floor(i / 3) * 9,
]);
