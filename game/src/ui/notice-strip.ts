import { bandStack } from './hud-v2';
import type { HudRegions, Rect } from './layout';

/**
 * Bildirim şeridi (kart F5G, Cenk 2026-12-09: "bildirimler ve lanetler oyunun ortasına gelmiş, görüşü ve oynanışı
 * bozuyor; HUD'un altına düzgünce koymak lazım"). Oyun akarken çıkan bütün duyurular (OF!İŞ · BİLDİRİM bandı:
 * gün içi olay/twist, lanet, gündem, boss, evrim, fazla mesai duyurusu; ilk-kez ipucu toast'ı; Bedo sistem satırı;
 * eğitim ipucu satırı) tek yuvada: HUD'un hemen altında, HUD genişliğinde, kompakt (başlık + 1–2 satır), yarı saydam.
 * Aynı anda tek kart; gerisi kuyrukta (üst üste yığılmaz). Oyunu durduran tören kartları (Mesai Kartı, boss girişi,
 * terfi, mola, tutanak) bu yuvaya girmez.
 *
 * Saf: sahne bilmez (birim testli `notice-strip.test.ts`). UIScene yuvayı ister (`noticeBox`), yazıyı ölçüp punto seçer
 * (`pickNoticeFont`), engellerin altına iter (`noticeY`).
 *
 * Yer: HUD v2'de boss çubuğu yuvası (x/genişlik aynı); boss ayaktaysa çubuğun altı, yoksa yuvanın kendisi (boşken yer
 * tutmaz). Eski HUD (`?hud2=0`): telefon şeridinin altı; masaüstü köşe düzeninde üst orta, saatin altı (güvenli oyun
 * bölgesine girmez). Kural: şerit HUD'la çakışmaz, oyuncunun ekrandaki merkezinin en az `NOTICE_PLAYER_GAP` üstünde
 * biter; ekranın üst `NOTICE_TOP` payını mümkünse aşmaz (önce punto küçülür, metin kısalmaz).
 */

/** oyuncu merkezi ile şeridin alt kenarı arasındaki en az boşluk (mantıksal px) */
export const NOTICE_PLAYER_GAP = 80;
/** şeridin hedeflediği üst pay (ekran yüksekliği oranı) */
export const NOTICE_TOP = 0.25;
/** HUD / boss çubuğu ile şerit arası */
export const NOTICE_GAP = 8;
/** dikey durum satırı sarınca satırlar arası (play-zones `CHIP_GAP`) */
export const CHIP_LINE_GAP = 4;
/** en geniş şerit; bundan dar yuvada (eski masaüstü, dar pencere) HUD kümelerinin altına iner */
export const NOTICE_MAX_W = 520,
  NOTICE_MIN_W = 240;
/** iç boşluk ve sol renk şeridi */
export const NOTICE_PAD = { x: 10, y: 6 },
  NOTICE_ACCENT = 3;
/** kart renkleri (F5L okunurluk: koyu yarı saydam zeminde ≥ 4,5:1, `hud-contrast.test.ts`): uygulama/saat, alt satır,
 * Bedo sistem satırı; zemin ve alfası */
export const NOTICE_INK = {
    app: '#8fb8ff',
    danger: '#ff8f9c',
    sub: '#d9d3ea',
    sys: '#2fd0ff',
    sysSub: '#e8f6ff',
  } as const,
  NOTICE_BG = 0x0e0c16,
  NOTICE_BG_A = 0.86;
/** yazı boyları (mantıksal px): başlık, alt satır; en küçük TYPE.cap (12). Büyük yazıda hepsi ×1,25. */
export const NOTICE_FONT = { title: 14, sub: 13, min: 12 } as const;
/** alt satır en çok bu kadar satıra sarar (daha uzunsa önce punto küçülür; metin kısaltılmaz) */
export const NOTICE_LINES = 2;
/** bekleyen kart sınırı (en eski tehlikesiz kart düşer) ve bekleyen varken bir kartın ekranda kalma tavanı (ms) */
export const NOTICE_QUEUE_MAX = 3,
  NOTICE_BUSY_MS = 2400;

export interface NoticeIn {
  W: number;
  H: number;
  hud: HudRegions;
  /** HUD v2: boss çubuğu görünür mü */
  bossOn: boolean;
  /** F5L dikey bant: çip satırı var mı (yoksa yer tutmaz) */
  chipsOn?: boolean;
  /** F6I dikey bant: çip satırı kaç satıra sarıldı (varsayılan 1) */
  chipLines?: number;
  /** eski telefon şeridinin alt kenarı (UIScene.hudBottom; çentik payı dahil) */
  hudBottom: number;
  /** oyuncunun ekrandaki y'si (mantıksal px); bilinmiyorsa H/2 */
  playerY: number;
}
export interface NoticeBox {
  x: number;
  /** üst kenar (engeller hariç; `noticeY` iter) */
  y: number;
  w: number;
  /** üst paya (`NOTICE_TOP`) sığan yükseklik; yer yoksa 0 */
  softH: number;
  /** oyuncuya `NOTICE_PLAYER_GAP` kalana dek yükseklik (sert sınır) */
  maxH: number;
}

const rnd = Math.round;
const bottomOf = (r: Rect | null | undefined) => (r ? r.y + r.h : 0);

/** Şerit yuvası (saf). */
export function noticeBox(i: NoticeIn): NoticeBox {
  const { W, H, hud } = i;
  let x: number, w: number, y: number;
  if (hud.v2?.band) {
    // F5L dikey bant: [1. satır][boss?][çipler?] altında, satırlar arası aynı boşluk; boşken satır yer tutmaz
    // F5L yığın: ekranın %92'si, ortalı (`v2.lane`)
    // T20: yığın [1. satır][2. satır şerit][çipler?][boss?]; şerit en alttaki satırın altından (`bandStack`)
    const v = hud.v2;
    x = v.lane.x;
    w = v.lane.w;
    y = bandStack(hud, {
      bossOn: i.bossOn,
      chipsOn: !!i.chipsOn,
      chipLines: i.chipLines,
      lineGap: CHIP_LINE_GAP,
    }).noticeY;
  } else if (hud.v2) {
    // F5L: PC'de sabit genişlik (~520) üst ortada; boss ayaktaysa çubuğun altı
    const b = hud.v2.boss,
      ln = hud.v2.lane;
    x = ln.x;
    w = ln.w;
    y = i.bossOn ? Math.max(ln.y, b.y + b.h + NOTICE_GAP) : ln.y;
  } else if (hud.kind === 'strip') {
    x = hud.toast.x;
    w = hud.toast.w;
    y = rnd(i.hudBottom);
  } else {
    // eski masaüstü köşe düzeni: üst orta, saatin altında; A kümesi ile bilet/Esc arasında
    const A = hud.identity,
      lo = A.x + A.w + 16,
      hi = Math.min(hud.ticket.x, hud.esc ? hud.esc.x : Infinity) - 16,
      half = Math.min(W / 2 - lo, hi - W / 2);
    w = Math.min(NOTICE_MAX_W, 2 * Math.floor(half));
    y = hud.clock.y + hud.clock.h + NOTICE_GAP;
    if (w < NOTICE_MIN_W) {
      // dar pencere: bütün üst kümelerin altında, ortada
      w = Math.min(NOTICE_MAX_W, W - 2 * A.x);
      y = Math.max(bottomOf(A), bottomOf(hud.clock), bottomOf(hud.pause), bottomOf(hud.esc)) + NOTICE_GAP;
    }
    x = rnd(W / 2 - w / 2);
  }
  if (!hud.v2) w = Math.min(w, NOTICE_MAX_W);
  const py = Number.isFinite(i.playerY) ? i.playerY : H / 2,
    sp = hud.safePlay,
    hard = Math.min(py - NOTICE_PLAYER_GAP, sp ? sp.y : Infinity);
  return {
    x,
    y,
    w,
    softH: Math.max(0, Math.floor(H * NOTICE_TOP) - y),
    maxH: Math.max(0, Math.floor(hard) - y),
  };
}

const hits = (x: number, y: number, w: number, h: number, r: Rect) =>
  x < r.x + r.w && r.x < x + w && y < r.y + r.h && r.y < y + h;

/**
 * Engellerin (eğitimde "Eğitimi geç" düğmesi, fazla mesai iş yükü çubuğu) altına it: şerit kesişen her engelin
 * 4 px altına iner. Engel yoksa yuvanın kendisi.
 */
export function noticeY(b: Pick<NoticeBox, 'x' | 'y' | 'w'>, h: number, avoid: readonly Rect[]): number {
  let y = b.y;
  for (let k = 0; k <= avoid.length; k++) {
    const r = avoid.find((a) => a.w > 0 && a.h > 0 && hits(b.x, y, b.w, h, a));
    if (!r) break;
    y = Math.ceil(r.y + r.h + 4);
  }
  return y;
}

export interface NoticeFont {
  title: number;
  sub: number;
}
/** ölçüm: verilen puntoda kartın yüksekliği ve alt satırın satır sayısı */
export type NoticeMeasure = (f: NoticeFont) => { h: number; lines: number };

/**
 * Punto seç (saf; ölçüm sahneden). Taban puntodan 1'er küçülterek sırayla ilk uyan: (1) alt satır ≤ 2 satır ve üst
 * paya sığar, (2) ≤ 2 satır ve oyuncuya yer kalır (Büyük yazıda bu ikisi Büyük yazı tabanının altına inmez), (3) aynısı
 * TYPE.cap'e (12) dek; hiçbiri olmazsa en küçük (en kısa kart). Metin hiçbir zaman kısaltılmaz.
 */
export function pickNoticeFont(big: boolean, box: Pick<NoticeBox, 'softH' | 'maxH'>, measure: NoticeMeasure) {
  const k = big ? 1.25 : 1,
    floor = rnd(NOTICE_FONT.min * k),
    s0 = rnd(NOTICE_FONT.sub * k),
    t0 = rnd(NOTICE_FONT.title * k),
    list: NoticeFont[] = [];
  for (let s = s0; s >= NOTICE_FONT.min; s--) list.push({ sub: s, title: Math.max(s, t0 - (s0 - s)) });
  const ms = list.map((f) => ({ f, ...measure(f) })),
    two = (m: (typeof ms)[number]) => m.lines <= NOTICE_LINES,
    pref = (m: (typeof ms)[number]) => m.f.sub >= floor;
  return (
    ms.find((m) => pref(m) && two(m) && m.h <= box.softH) ??
    ms.find((m) => pref(m) && two(m) && m.h <= box.maxH) ??
    ms.find((m) => two(m) && m.h <= box.maxH) ??
    ms[ms.length - 1]
  );
}

export interface NoticeMsg {
  title: string;
  sub: string;
  danger?: boolean;
  /** Bedo sistem satırı (R22) */
  sys?: boolean;
  /** boss akışı kartı (boss süre dolup kalktı, Son Dakika Müdürü toplantıya girdi): boss ayaktayken de görünür */
  boss?: boolean;
}

/**
 * T10 (Cenk 2026-12-13 "boss çıktığında bildirimler çıkmasın"): boss ayaktayken yalnız tehlike kartı, Bedo sistem
 * satırı ve boss akışı kartı geçer; gün olayı, twist, lanet, gündem, evrim kartı düşer (kuyruğa girmez). Düşme,
 * bekletmekten temiz: olay kartı o anki dalgayı duyurur (düşmanlar zaten sahada), boss ölünce 30–60 sn eski kartların
 * art arda akması bayat bilgi ve boss sonrası tempo için gürültü olurdu. Mekanik etki (olay, dalga) değişmez; yalnız
 * kart gizlenir. Fazla Mesai'de bu kural F5'ten beri vardı (UX 2026-12-02 P2-3); artık her modda.
 */
export const passesBoss = (m: NoticeMsg) => !!(m.danger || m.sys || m.boss);

/**
 * Bekleyen kartlar (saf). Ekranda kart varken gelen kart sıraya girer; tehlike (kırmızı) kartı öne geçer; aynı kart
 * (başlık + alt satır) bekliyorsa ya da ekrandaysa yeniden eklenmez; dolu kuyrukta en eski tehlikesiz kart düşer.
 */
export class NoticeQueue<T extends NoticeMsg> {
  private q: T[] = [];
  get size() {
    return this.q.length;
  }
  /** `shown`: ekrandaki kart (yoksa undefined). Dönen: eklendi mi. */
  push(m: T, shown?: NoticeMsg): boolean {
    const same = (a: NoticeMsg) => a.title === m.title && a.sub === m.sub;
    if ((shown && same(shown)) || this.q.some(same)) return false;
    if (m.danger) {
      const i = this.q.findIndex((a) => !a.danger);
      this.q.splice(i < 0 ? this.q.length : i, 0, m);
    } else this.q.push(m);
    while (this.q.length > NOTICE_QUEUE_MAX) {
      const i = this.q.findIndex((a) => !a.danger);
      this.q.splice(i < 0 ? 0 : i, 1);
    }
    return true;
  }
  next(): T | undefined {
    return this.q.shift();
  }
  clear() {
    this.q = [];
  }
  /** yalnız koşulu tutan kartlar kalır (T10: boss gelince bekleyen olay kartları düşer) */
  keep(f: (m: T) => boolean) {
    this.q = this.q.filter(f);
  }
}

/** kartın ekranda kalma süresi: bekleyen varsa `NOTICE_BUSY_MS` tavanı */
export const noticeMs = (base: number, waiting: number) =>
  waiting > 0 ? Math.min(base, NOTICE_BUSY_MS) : base;

/**
 * F5L bildirim yığını (Cenk 2026-12-09: "bildirim biraz daha aşağıdan açılmalı ve üste doğru diğer bildirimlerin
 * üstüne gelmeli; arkasında hafif ucundan diğer bildirimlerin biriktiği görülür"). Yeni kart `NOTICE_SLIDE` px aşağıdan
 * `NOTICE_ANIM_MS` ms'de (ease-out) kayarak gelir ve öndeki kartın üstüne biner; eskiler arkasında, her biri
 * `NOTICE_PEEK` px aşağıda, biraz küçük ve soluk, yalnız alt ucu görünür. Ön kart `NOTICE_FRESH_MS` sonra yığına düşer,
 * yığındaki `NOTICE_STACK_MS` sonra kaybolur; en çok `NOTICE_LAYERS` katman. Tehlike kartı önde `NOTICE_DANGER_MS`
 * kalır ve öncelikli: o öndeyken gelen normal kart sırada bekler. Azaltılmış harekette kayma yok, yalnız solma.
 */
export const NOTICE_FRESH_MS = 4000,
  NOTICE_DANGER_MS = 6000,
  NOTICE_STACK_MS = 8000,
  NOTICE_LAYERS = 3,
  NOTICE_PEEK = 5,
  NOTICE_SLIDE = 20,
  NOTICE_ANIM_MS = 180;

/** yığında k. katmanın (1 = ön kartın hemen arkası) görünüşü: aşağı kayma, ölçek, alfa */
export function stackLook(k: number) {
  const n = Math.max(0, Math.min(NOTICE_LAYERS - 1, Math.floor(k)));
  return { dy: NOTICE_PEEK * n, scale: 1 - 0.04 * n, alpha: [1, 0.7, 0.45][n] };
}

/** yeni kart öndekinin üstüne mi biner (yoksa sırada bekler): önde tehlike kartı varken normal kart bekler */
export const noticeStacks = (front: NoticeMsg | undefined, m: NoticeMsg) =>
  !front || !front.danger || !!m.danger;

/**
 * F6I ilk konum (Cenk 2026-12-10: "ilk bildirim düştüğünde okuyamıyoruz, çok yukarı düşüyor, aksiyon ortada; etkileri
 * hizasında ortaya düşsün, sonra yukarı doğru kaysın, bildirim kutusu gibi üstte kat kat dursun"). Yeni kart önce
 * ekranın ortasında (yatay), PC'de etki çiplerinin hizasında, dikeyde ekranın `NOTICE_HERO_PORTRAIT` yüksekliğinde
 * belirir; `NOTICE_HERO_MS` okunur, sonra `NOTICE_RISE_MS`'de yığının yuvasına (üst) kayar. Oyuncunun ekrandaki
 * merkezine `NOTICE_PLAYER_GAP` kalır (karakteri örtmez); yer yoksa doğrudan yuvada.
 */
export const NOTICE_HERO_MS = 1800,
  NOTICE_RISE_MS = 280,
  NOTICE_HERO_PORTRAIT = 0.22;

export interface NoticeHeroIn {
  /** yığın yuvasının üst kenarı (`noticeY` sonrası) ve kartın yüksekliği */
  slotY: number;
  h: number;
  H: number;
  /** dikey (telefon) bant mı */
  portrait: boolean;
  /** PC: ilk etki çipinin üst kenarı (çip yoksa null: kimlik kartının altı) */
  chipsY: number | null;
  /** kimlik/üst kümelerin alt kenarı (çip yokken hedef) */
  hudBottom: number;
  /** oyuncunun ekrandaki merkezi y'si */
  playerY: number;
  /** dünyadaki boss çubuğunun üst kenarı (görünürse): kart onu örtmez, üstünde kalır */
  bossBarY?: number | null;
}

/** Kartın ilk konumunun üst kenarı (saf). `slotY`'den büyük değilse kayma yok. */
export function noticeHeroY(i: NoticeHeroIn): number {
  const py = Number.isFinite(i.playerY) ? i.playerY : i.H / 2,
    want = i.portrait
      ? Math.round(i.H * NOTICE_HERO_PORTRAIT)
      : Math.round(i.chipsY ?? i.hudBottom + NOTICE_GAP),
    bb = i.bossBarY != null && Number.isFinite(i.bossBarY) ? i.bossBarY - NOTICE_GAP - i.h : Infinity,
    max = Math.floor(Math.min(py - NOTICE_PLAYER_GAP - i.h, bb));
  return Math.max(i.slotY, Math.min(want, max));
}
