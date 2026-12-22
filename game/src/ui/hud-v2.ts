import HUD_ from '../data/hud.json';
import { CHIP_ROWS } from './effect-chips';
import type { HudRegions, InputMode, Insets, Profile, Rect, UltiPlace } from './layout';

/**
 * HUD v2 (kart F5D, Faz 5 "Hades hissinde HUD"; vizyon §7 "Dikey telefon yerleşimi"; düzen dili docs/ux/layout-system.md §4).
 * Saf yerleşim: ekranın alt %30'u (başparmak bölgesi) hareket için boş, hiçbir HUD öğesi oraya girmez; boss canı üst
 * ortada geniş çubuk (ad + evre); oyuncu canı/seviye/terfi sol üst (köşe kümesi A, bilgi kaybı yok); saat/gün + mola sağ
 * üst; ulti sol kenarda, başparmak bölgesinin hemen üstünde (fare: sol orta). Telefon, tablet ve PC aynı kural, kenar
 * boşluğu ve ölçek bugünkü düzenden (`computeLayout`).
 *
 * BAYRAK: `data/hud.json v2` (varsayılan `true`, F5F) ya da yerel kanca `?hud2` (`?hud2=0` kapatır). Kapalıyken
 * `computeLayout` bu dosyayı çağırmaz: HUD birebir bugünkü (`hud-v2.test.ts` parmak izi).
 */
export interface HudData {
  v2: boolean;
}
export const HUD_DATA: HudData = { v2: (HUD_ as Partial<HudData>).v2 === true };

/** `?hud2` açar, `?hud2=0` kapatır (veri açıkken yerel kapatma); yoksa null. */
export function hud2Hook(search: string): boolean | null {
  const m = /[?&]hud2(?:=([^&]*))?(?:&|$)/.exec(search);
  if (!m) return null;
  return m[1] !== '0';
}
/** HUD v2 açık mı (kanca veriyi ezer). */
export const hud2On = (search = '', d: HudData = HUD_DATA) => hud2Hook(search) ?? d.v2 === true;

/** başparmak bölgesi: ekranın alt bu oranı (vizyon §7) */
export const THUMB = 0.3;
/** boss çubuğu: ad satırı (Büyük yazıda ×1,25), çubuk, iç boşluk; üst satıra sığması için en az genişlik */
export const BOSS_NAME_H = 16,
  BOSS_BAR_H = 10,
  BOSS_PAD = 6,
  BOSS_MAX_W = 640,
  BOSS_MIN_W = 240;
/** Büyük yazı katsayısı (docs/ux/layout-system.md §2.5) */
export const BIG_K = 1.25;
/** F5J dikey durum satırı: çip yazısı 13 px (Büyük yazıda ×1,25) + 10 iç boşluk; satır kimliğin 4 px altında */
export const ROW_FONT = 13,
  ROW_PAD = 10,
  ROW_GAP = 4,
  /** durum satırı ile boss çubuğu (ya da boşken bildirim şeridi) arası */
  ROW_BELOW = 2;
/** dikeyde boss çubuğu sıkı: iç boşluk ve çubuk (üst bant ekranın ~%25'ini aşmasın) */
export const BOSS_PAD_TIGHT = 4,
  BOSS_BAR_H_TIGHT = 8;
/** satır yüksekliği (Büyük yazı dahil) */
export const rowH = (big: boolean) => Math.round(ROW_FONT * (big ? BIG_K : 1)) + ROW_PAD;

export interface HudV2Extra {
  /** boss canı çubuğu (yalnız boss ayaktayken çizilir; yeri hep ayrılı) */
  boss: Rect;
  /** çubuk üst satırda mı (A ile saat arasında) yoksa altında tam genişlikte mi */
  bossRow: 'top' | 'below';
  /** ad satırı yazı boyu (Büyük yazı dahil) */
  bossFont: number;
  /** başparmak bölgesi (alt %30): HUD öğesi yok */
  thumb: Rect;
  /** kompakt kümede unvan satırı (adın altında); geniş kümede null (ad satırında sağa yaslı) */
  title: Rect | null;
  /**
   * F5J durum satırı düzeni: `row` dikeyde kimliğin hemen altında tek satır (küçük gün/lanet/gündem çipleri solda,
   * bilet sağda; Cenk 2026-12-09 "Köprü Günü canların oraya gelsin"), `column` yatayda sol sütunda çip yığını.
   */
  chipMode: 'row' | 'column';
  /** boss çubuğu iç ölçüsü (dikeyde sıkı) */
  bossPad: number;
  bossBarH: number;
  /** sol kenar sütunu: ulti (ve ileride yetenek yuvası) */
  side: Rect;
  big: boolean;
  /**
   * F5L dikey kompakt bant (Cenk 2026-12-09 "hepsini yukarıda düzgün tasarla"): 1. satırın ortak koyu zemini (ekranın
   * üstünden, güvenli alan dahil). Yatayda null (köşe kümeleri kendi panelleriyle).
   */
  band: Rect | null;
  /**
   * Dikey bantta bir boss satırının payı (çubuk + `BAND_GAP`). T20'den beri hiçbir satır bu kadar kaymaz: boss çubuğu
   * çiplerin altına iner (`bandStack`); pay yalnız en dolu hâlin hesabında (forbidden, `hudBottom`). Yatayda 0.
   */
  chipShift: number;
  /** boss çubuğu tek satır (ad + süre + evre çubuğun içinde) */
  bossInline: boolean;
  /**
   * F5L bildirim yığını şeridi: x/genişlik (PC ~`LANE_W`, telefonda ekranın %92'si, ortalı) ve boss yokken üst kenar.
   * Yükseklik kartın kendisinden (0).
   */
  lane: Rect;
  /** F5L kısa yatay pencere (H < `SHORT_H`): kimlik tek satır (ad/unvan yok), çip sütunu kimliğin sağında */
  short: boolean;
  /**
   * F6O telefon (dokunma + PHONE profili, dikey) 2. satırı: tam genişlik şerit [SV + terfi (`xp`)][bilet (`ticket`)],
   * avatarın sol kenarından molanın sağ kenarına. Diğer düzenlerde null (tablet ve PC değişmez).
   */
  stat: Rect | null;
  /** adın satır merkezi (yatay kümede); dikey bantta ve kısa pencerede null (ad yok) */
  nameY: number | null;
  /**
   * T20 eğitim/yolculukta "Eğitimi geç ›" / "Yolu geç ›" düğmesinin yuvası (sağa yaslı; düğme `x + w`'ye yaslanır,
   * yazı bu genişliği aşmaz). Dikeyde üst bandın hemen altı (bant ve 2. satır şeridiyle kesişmez), yatayda sağ kümenin
   * altı. Bildirim şeridi bu kutunun altına iner (`noticeY` engeli).
   */
  skip: Rect;
}

/** kalıcı satırın (çip, boss çubuğu) altıyla bildirim şeridi arası; notice-strip `NOTICE_GAP` ile aynı (test denetler) */
export const NOTICE_BELOW = 8;

/** T20 geç düğmesi yuvası: genişlik (13 px kalın yazı + 2 × 14 iç boşluk, "Eğitimi geç ›" ≈ 112) ve dokunma yüksekliği */
export const SKIP_W = 128,
  SKIP_H = 44;

/**
 * T20 (Cenk 2026-12-17 "boss canı hud kısmında son sırada olmalı, bildirim üstünde olunca gözükmüyor") + T21 ("savaş
 * sırasında bildirim gelmemeli zaten onun can barı daha önemli"): dikey bantta üst HUD yığınının bu karedeki sırası,
 * yukarıdan aşağı: 1. satır (avatar, can, saat, mola) → telefonda 2. satır (SV + terfi + bilet) → çip satır(lar)ı
 * (varsa) → bildirim şeridi (yalnız boss yokken) → **boss çubuğu (varsa) en altta**, aksiyona en yakın. Boss sahadayken
 * bildirim kartı ve ipucu toast'ı hiç çıkmaz (systems/boss-hush.ts); `noticeY` yine de çubuğun `NOTICE_BELOW`
 * altını verir: balon sınırı (UIScene `bandNow` = `noticeY − NOTICE_GAP`) çubuğun alt kenarına iner, balon çubuğa
 * binmez. Hiçbir satır kaymaz; boss çubuğu çip satırlarının altına oturur (çip yokken onların yerinde). Saf;
 * `noticeBox` ve UIScene (`BossBar.moveTo`) aynı sonucu kullanır.
 */
export interface BandStackIn {
  bossOn: boolean;
  chipsOn: boolean;
  /** çip satırı kaç satıra sarıldı (varsayılan 1) */
  chipLines?: number;
  /** sarılan çip satırları arası (notice-strip `CHIP_LINE_GAP`) */
  lineGap?: number;
}
export interface BandStack {
  /** boss çubuğunun üst kenarı (boss yokken de hesaplanır: çubuk gelince buraya çizilir) */
  bossY: number;
  /** bildirim şeridinin üst kenarı (engellerden önce) */
  noticeY: number;
  /** kalıcı satırların (çipler + boss) alt kenarı; ikisi de yoksa bandın altı */
  bottom: number;
}
/** dikey bant yığını (yalnız `v2.band` varken anlamlı; yoksa boss yuvası olduğu gibi) */
export function bandStack(hud: Pick<HudRegions, 'chips'> & { v2?: HudV2Extra }, i: BandStackIn): BandStack {
  const v = hud.v2,
    c = hud.chips;
  if (!v?.band) {
    const b = v ? v.boss : c;
    return {
      bossY: b.y,
      noticeY: i.bossOn ? b.y + b.h + NOTICE_BELOW : b.y,
      bottom: i.bossOn ? b.y + b.h : b.y,
    };
  }
  const n = Math.max(1, Math.floor(i.chipLines ?? 1)),
    chipsB = i.chipsOn ? c.y + n * c.h + (n - 1) * (i.lineGap ?? BAND_GAP) : c.y,
    bossY = i.chipsOn ? chipsB + BAND_GAP : c.y,
    bottom = i.bossOn ? bossY + v.boss.h : chipsB,
    // T21: boss altında bildirim aralığı (balon sınırı çubuğun altında kalsın), çip satırı altında da aynı
    noticeY = i.bossOn ? bottom + NOTICE_BELOW : i.chipsOn ? chipsB + NOTICE_BELOW : c.y;
  return { bossY, noticeY, bottom };
}

/** F6I sağ küme hücreleri arası boşluk (bilet · saat · mola) */
export const RIGHT_GAP = 6;
/** F5L: kısa yatay pencere sınırı (mantıksal px); PC bildirim şeridi genişliği; dikeyde ekran oranı */
export const SHORT_H = 480,
  LANE_W = 520,
  LANE_PORTRAIT = 0.92;
/** F5L çip sütunu: eşit genişlik (en az; kısa pencerede sabit, ikon + kısa ad) */
export const CHIP_COL_MIN = 200,
  CHIP_COL_SHORT = 200;

/** F5P geniş PC kimlik kartı (Cenk 2026-12-09 "avatar ve kartı küçük"): genişlik, yükseklik, avatar yuvası */
export const ID_W = 312,
  ID_H = 96,
  ID_AVATAR = 80,
  /** dar profilde (PHONE/kompakt yatay) geniş kartın en az mantıksal genişliği */
  WIDE_CARD_MIN_W = 900,
  /** F5P farede ulti çapı (eskiden 80) */
  ULTI_D_PC = 56;

/**
 * Ulti altındaki "E" kapağı + ad satırı ölçüsü (farede), çapla orantılı: Ø ≥ 64'te kapak 20, ad 12 px; küçük ultide
 * (Ø56) kapak 16, ad 12 px. `h` halkanın altından toplam yükseklik; UIScene aynı değerlerle çizer.
 */
export function ultiLabel(d: number) {
  const big = d >= 64,
    gap = big ? 8 : 6,
    cap = big ? 20 : 16,
    nameGap = big ? 4 : 3,
    font = 12, // T34A okunurluk tabanı (eskiden küçük ultide 11)
    nameH = big ? 16 : 14;
  return { gap, cap, nameGap, font, nameH, h: gap + cap + nameGap + nameH };
}

const R = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
const rnd = Math.round;

export interface HudV2Input {
  W: number;
  H: number;
  edge: Insets;
  safe: Insets;
  profile: Profile;
  compact: boolean;
  input: InputMode;
  big: boolean;
}

/** HUD v2 bölgeleri (saf). Çıktı köşe düzeni (`kind: 'corners'`): UIScene köşe kümelerini çizer, `v2` ek bölgeleri. */
export function hudV2(i: HudV2Input): HudRegions & { v2: HudV2Extra } {
  const { W, H, edge, profile, compact, input, big } = i;
  const touch = input === 'touch',
    wide = W > H,
    P = 44;
  if (!wide) return hudV2Portrait(i);
  // F5L (Cenk 2026-12-09 PC ekranı: "yazılar üst üste binmiş"): A kümesinde ad, unvan, can, terfi dört ayrı satır
  // (unvan hiçbir ölçüde adın satırına girmez). Kısa pencerede (H < SHORT_H) tek satır: küçük avatar, can + terfi;
  // ad/unvan gizli (Cenk 2026-12-09 "HUD üstte %45 yiyor"). F5P (Cenk 2026-12-09 PC: "avatar tam çıkmalı, kart küçük"):
  // geniş PC kartı 312×96, avatar yuvası 80 (büst kırpılmadan tam sayı ölçekte; `bust-face.ts` tam büst kipi).
  const short = H < SHORT_H,
    tight0 = profile !== 'DESKTOP' || compact,
    // F5P: dar profilde de (960×540 pencere, PHONE profili) yer varsa geniş kart (avatar 80, büst tam)
    tight = tight0 && W < WIDE_CARD_MIN_W,
    cl = short
      ? { w: 220, h: 48, pt: 40, pad: 4, hp: 18, xp: 16, rows: [0, 5, 27] }
      : tight
        ? { w: 256, h: 80, pt: 48, pad: 8, hp: 16, xp: 16, rows: [11, 40, 60] }
        : { w: ID_W, h: ID_H, pt: ID_AVATAR, pad: 8, hp: 18, xp: 18, rows: [14, 44, 68] },
    clockW = short ? 96 : tight0 ? 104 : 136,
    ticketW = tight0 || short ? 72 : 80;
  // sağ küme (F6I, Cenk 2026-12-10 "ticket, saat ve pause'u güzel hizalı simetrik dağıt"): [bilet] [saat] [mola] ayrı
  // hücreler, eşit aralık (`RIGHT_GAP`), eşit yükseklik; bilet ve mola aynı genişlikte (saat ortada). Her hücre iki satır:
  // üstte asıl (TICKET + ikon / saat / II), altta küçük satır (sayı / gün · kat / Esc). Farede `pause` molanın üst kısmı
  // (tıklama), `esc` aynı hücrenin alt satırı (kutusuz küçük yazı).
  const cH = short ? 48 : 56,
    escH = touch ? 0 : 14,
    sideW = Math.max(P, ticketW),
    cell = R(W - edge.r - sideW, edge.t, sideW, cH),
    pause = R(cell.x, edge.t, sideW, cH - (escH ? escH + 2 : 0)),
    clockR = R(cell.x - RIGHT_GAP - clockW, edge.t, clockW, cH),
    ticket = R(clockR.x - RIGHT_GAP - sideW, edge.t, sideW, cH),
    esc = escH ? R(cell.x + 4, edge.t + cH - escH - 2, sideW - 8, escH) : null,
    rightL = ticket.x,
    rightB = edge.t + cH;
  // A: sağ gruba 8 px kalana dek daralır (dar pencerede çubuklar kısalır)
  cl.w = Math.min(cl.w, rightL - 8 - edge.l);
  const A = R(edge.l, edge.t, cl.w, cl.h),
    portrait = R(A.x + cl.pad, A.y + rnd((cl.h - cl.pt) / 2), cl.pt, cl.pt),
    stackX = portrait.x + cl.pt + (short ? 8 : 12),
    stackW = A.x + A.w - cl.pad - stackX;
  // çip sütunu: eşit genişlik; kısa pencerede kimliğin sağında üstten (bant tek satır), yoksa kimliğin altında
  // (yan yana yalnız boss çubuğu da üst satıra sığıyorsa; dar yatay telefonda çipler kimliğin altında)
  const beside0 = short && rightL - 16 - (A.x + A.w + 8 + CHIP_COL_SHORT + 16) >= BOSS_MIN_W,
    chipH = short ? rnd(ROW_FONT * (big ? BIG_K : 1)) + 7 : 24,
    // F5P: sütun genişliği kartla büyümez (orta alan payı; eski kart genişliği 256/304)
    colW = beside0 ? CHIP_COL_SHORT : Math.max(CHIP_COL_MIN, Math.min(A.w, tight0 ? 256 : 304)),
    chipsX = beside0 ? A.x + A.w + 8 : edge.l;
  // boss çubuğu + bildirim şeridi: sol küme (kısa pencerede çip sütunu dahil) ile sağ küme arasında ortalı
  const bossFont = rnd(BOSS_NAME_H * (big ? BIG_K : 1)),
    bossPad = BOSS_PAD,
    bossBarH = BOSS_BAR_H,
    bossH = bossPad + bossFont + 4 + bossBarH + bossPad,
    lo = (beside0 ? chipsX + colW : A.x + A.w) + 16,
    hi = rightL - 16;
  let boss: Rect, bossRow: 'top' | 'below';
  if (hi - lo >= BOSS_MIN_W) {
    const w = Math.min(BOSS_MAX_W, hi - lo),
      x = Math.max(lo, Math.min(rnd(W / 2 - w / 2), hi - w));
    boss = R(x, edge.t, w, bossH);
    bossRow = 'top';
  } else {
    const w = Math.min(BOSS_MAX_W, W - edge.l - edge.r);
    boss = R(rnd(W / 2 - w / 2), Math.max(A.y + A.h, rightB) + 8, w, bossH);
    bossRow = 'below';
  }
  const topB = Math.max(A.y + A.h, bossRow === 'below' ? boss.y + boss.h : edge.t + bossH, rightB);
  // başparmak bölgesi (alt %30, güvenli alan dahil ekranın kendisi)
  const thumbY = Math.floor(H * (1 - THUMB)),
    thumb = R(0, thumbY, W, H - thumbY);
  // sol sütun: çipler (kısa pencerede kimliğin sağında), masaüstü + farede tuş ipuçları onların altında (sola yaslı);
  // sağ sütun (yalnız masaüstü): ilk-kez ipucu kartı sağ grubun altında
  const desk = profile === 'DESKTOP',
    chips = R(chipsX, beside0 ? edge.t : topB + 8, colW, chipH),
    keys = !touch && desk && !short ? R(edge.l, chips.y + CHIP_ROWS * (chipH + 4) + 4, 400, 20) : null,
    nw = Math.max(200, Math.min(360, rnd(W * 0.3))),
    notice = desk ? R(W - edge.r - nw, Math.max(rightB, topB) + 8, nw, 96) : null;
  // bildirim yığını şeridi (F5L): PC'de sabit ~520, boss yuvasının ortasında; sol/sağ kümeye değmez (dar pencerede
  // kümelerin altında)
  const half = Math.min(W / 2 - lo, hi - W / 2),
    beside = bossRow === 'top' && 2 * Math.floor(half) >= BOSS_MIN_W,
    lw = beside ? Math.min(LANE_W, 2 * Math.floor(half)) : Math.min(LANE_W, W - edge.l - edge.r),
    lane = R(rnd(W / 2 - lw / 2), beside ? boss.y : topB + 8, lw, 0);
  // ulti ölçüsü ve iki olası sütunu (sol; Ayarlar "Sağ" aynası `ulti-place.ts`)
  // F5P (Cenk 2026-12-09 "ulti solda kocaman olmamalı"): farede Ø56 (eskiden 80), dokunmada 64, tablet 72
  const d = profile === 'TABLET' ? 72 : touch ? 64 : ULTI_D_PC,
    hit = touch ? (profile === 'TABLET' ? 88 : compact ? 72 : 80) : compact ? d : d + 16,
    cx = edge.l + d / 2,
    cxR = W - i.safe.r - (cx - i.safe.l),
    cols = [cx, cxR].map((c) => [c - hit / 2, c + hit / 2]);
  // toast + ipucu: üstte (Cenk 2026-12-01: altta parmak örtüyordu). Yatayda sol sütun ile bildirim arasında ortalı;
  // yer yoksa (dar yatay) çiplerin altında, iki ulti sütununun arasında
  let leftLim = chips.x + chips.w + 8,
    rightLim = notice ? notice.x - 8 : W - edge.r,
    th = Math.min(W / 2 - leftLim, rightLim - W / 2);
  const tBeside = 2 * Math.floor(th) >= BOSS_MIN_W;
  if (!tBeside) {
    leftLim = cols[0][1] + 8;
    rightLim = Math.min(rightLim, cols[1][0] - 8);
    th = Math.min(W / 2 - leftLim, rightLim - W / 2);
  }
  const colB = chips.y + CHIP_ROWS * (chipH + 4) - 4,
    tw = Math.max(160, Math.min(480, 2 * Math.floor(th))),
    tx = rnd(W / 2 - tw / 2),
    toastY = (tBeside ? topB : Math.max(topB, colB, keys ? keys.y + keys.h : 0)) + 8,
    toast = R(tx, tBeside && keys ? Math.max(toastY, keys.y + keys.h + 8) : toastY, tw, 36),
    // ipucu yalnız eğitimde (systems/tutorial.ts), toast eğitimde hiç çıkmaz: aynı yuvayı paylaşırlar
    hint = R(tx, toast.y, tw, 36);
  // ulti sütunlarıyla kesişen üst öğelerin alt kenarı (farede "E" + ad sığmazsa köşede "E")
  const LABEL = ultiLabel(d).h,
    stackB = Math.max(
      ...[R(chips.x, chips.y, chips.w, colB - chips.y), keys, notice, toast, hint]
        .filter((r): r is Rect => !!r && cols.some(([a, b]) => r.x < b && a < r.x + r.w))
        .map((r) => r.y + r.h),
      topB,
    );
  // F5L (Cenk 2026-12-09 "ulti sol alta doğru olsun"): sol alt köşe; farede altında "E" + ad. Alt %30 kuralının
  // Cenk kararıyla istisnası (joystick ulti alanında başlamaz: GameScene.ultiZone).
  let key = !touch;
  if (key && H - edge.b - LABEL - hit < stackB + 8) key = false;
  const cy = rnd(H - edge.b - (key ? LABEL : 0) - hit / 2),
    ulti: UltiPlace = { d, hit, cx, cy, key, at: 'bottom' };
  const uh = hit + (key ? LABEL : 0),
    side = R(Math.max(0, ulti.cx - hit / 2), cy - rnd(hit / 2), hit, uh);
  return {
    kind: 'corners',
    identity: A,
    portrait,
    clock: clockR,
    ticket,
    pause,
    esc,
    hp: R(stackX, A.y + cl.rows[1], stackW, cl.hp),
    xp: R(stackX, A.y + cl.rows[2], stackW, cl.xp),
    ulti,
    toast,
    hint,
    chips,
    safePlay: null,
    notice,
    keys,
    forbidden: [A, clockR, pause, ticket, boss, R(ulti.cx - hit / 2, side.y, hit, uh)],
    v2: {
      boss,
      bossRow,
      bossFont,
      thumb,
      chipMode: 'column',
      bossPad,
      bossBarH,
      side,
      big,
      title: short ? null : R(stackX, A.y + (tight ? 22 : 24), stackW, 15),
      band: null,
      chipShift: 0,
      bossInline: false,
      lane,
      short,
      nameY: short ? null : A.y + cl.rows[0],
      stat: null,
      // sağ kümenin (ve üst satırdaki boss/çip sütununun) altı; kısa pencerede çipler üstte, düğme yine kümenin altında
      skip: R(W - edge.r - SKIP_W, topB + 8, SKIP_W, SKIP_H),
    },
  };
}

/** F5L dikey bant ölçüleri: 1. satır (normal / kısa ekran), 2–3. satır (boss, çipler) yazı + iç boşluk, satır arası */
export const BAND_ROW1 = 52,
  BAND_ROW1_COMPACT = 46,
  BAND_ROW_PAD = 10,
  BAND_ROW_PAD_COMPACT = 7,
  BAND_GAP = 4,
  /** avatar kenarı (normal / kısa ekran) ve bilet rozeti */
  BAND_AVATAR = 44,
  BAND_AVATAR_COMPACT = 40,
  /** F5V birleşik şeritte bilet hücresi (ikon 18 + "8888" 16 px pixel yazı + iç boşluk) */
  BAND_TICKET_W = 64,
  /** saat sütunu ("88:88" 32 px pixel yazı ≈ 88) */
  BAND_CLOCK_W = 88,
  /** kısa ekranda saat 24 px ("88:88" ≈ 66, "ÇAR · 24. KAT" ≈ 72): sütun dar, can/terfi şeridine yer kalır */
  BAND_CLOCK_W_COMPACT = 76,
  /** F5V: saat ile oyuncu kümesi arası (bilet sağ kümeden çıktı, saat ferahladı) ve saat ile mola arası */
  BAND_CLOCK_GAP = 12,
  BAND_PAUSE_GAP = 10,
  /** ulti: güvenli alanın bu kadar içinde (görsel halka kenarı) */
  ULTI_INSET = 16,
  /**
   * F6O telefon 2. satırı (Cenk 2026-12-10 "mobilde seviye terfi ve ticket barları ayrı bir satır olsun"): şerit
   * yüksekliği (normal / kısa ekran; Büyük yazıda +2), bilet hücresi, 1. satırda yalnız kalan can çubuğunun kalınlığı
   */
  STAT_H = 22,
  STAT_H_COMPACT = 20,
  STAT_TICKET_W = 72,
  /** F6Q: 1. satırda yalnız kalan can çubuğu birincil bilgi, satırın en okunur öğesi (eskiden 20 / 18) */
  STAT_HP_H = 22,
  STAT_HP_H_COMPACT = 20,
  /** F6Q: can çubuğunun üstündeki kalkan şeridi (Pınar, `survival-hud.ts`) ve çubukla arası */
  HP_LINE_H = 3,
  HP_LINE_GAP = 2;

/**
 * F6Q (HUD hizası, CEO 2026-12-10 "best practice"): telefon 1. satırında can bloğu (varsa kalkan şeridi + 2 px + çubuk)
 * tek öğe sayılır ve avatarın dikey merkezine (`axis`) oturur. Şerit yoksa çubuk tek başına ortalanır. Saf; UIScene
 * şeridi `lineY`'ye çizer. `hp`: düzenin can dikdörtgeni (x, w, h buradan; y yeniden hesaplanır).
 */
export function hpBlock(hp: Rect, axis: number, line: boolean): { bar: Rect; lineY: number | null } {
  const h = (line ? HP_LINE_H + HP_LINE_GAP : 0) + hp.h,
    top = rnd(axis - h / 2);
  if (!line) return { bar: R(hp.x, top, hp.w, hp.h), lineY: null };
  return { bar: R(hp.x, top + HP_LINE_H + HP_LINE_GAP, hp.w, hp.h), lineY: top };
}

/**
 * F5L dikey telefon/tablet: tek parça kompakt üst bant, ekranın üstüne yapışık (Cenk 2026-12-09: "saat, ticket, can,
 * seviye, terfi, avatar, pause, boss life, bildirimler, lanetler, etkiler hepsini yukarıda düzgün tasarla; ulti sol alta").
 * F5V (Cenk 2026-12-10 "mobilde seviye terfi ve ticket'ı birleştir, onların üstüne de canı koy"): 1. satır
 * [avatar][can (tam genişlik) / birleşik şerit: SV + terfi + bilet] … [saat + gün·kat][mola]; bilet kimlik kümesinin
 * içinde (`ticket` = `xp`'nin hemen sağı, aynı satır). Ortak koyu zemin. Altında çipler (yalnız çip varken), en altta
 * ince boss çubuğu (yalnız boss varken; T20), sonra bildirim şeridi (`bandStack`).
 * Ad ve unvan dikey bantta yok (avatar kimliği taşır; unvan terfi kartında "Yeni unvan"). Ulti sol alt köşe.
 * F6O (Cenk 2026-12-10 "mobilde seviye terfi ve ticket barları ayrı bir satır olsun"): dokunmatik telefonda 1. satır
 * [avatar][can (ortalı, kalın)] … [saat][mola]; 2. satır tam genişlik şerit `v2.stat` = [SV + terfi][bilet]; çipler,
 * boss satırı ve bildirim şeridi onun altından. Tablet ve fareli dar pencere F5V birleşik şeridiyle kalır.
 */
function hudV2Portrait(i: HudV2Input): HudRegions & { v2: HudV2Extra } {
  const { W, H, edge, safe, profile, compact, input, big } = i;
  const touch = input === 'touch',
    P = 44,
    h1 = compact ? BAND_ROW1_COMPACT : BAND_ROW1,
    av = compact ? BAND_AVATAR_COMPACT : BAND_AVATAR,
    rh = Math.round(ROW_FONT * (big ? BIG_K : 1)) + (compact ? BAND_ROW_PAD_COMPACT : BAND_ROW_PAD),
    y0 = edge.t;
  const pause = R(W - edge.r - P, y0 + rnd((h1 - P) / 2), P, P),
    cw = compact ? BAND_CLOCK_W_COMPACT : BAND_CLOCK_W,
    clock = R(pause.x - BAND_PAUSE_GAP - cw, y0, cw, h1),
    A = R(edge.l, y0, clock.x - BAND_CLOCK_GAP - edge.l, h1),
    portrait = R(A.x, y0 + rnd((h1 - av) / 2), av, av),
    sx = portrait.x + av + 8,
    sw = A.x + A.w - sx,
    barH = 16,
    gap = h1 - 2 * barH > 24 ? 6 : 4,
    hpY = y0 + rnd((h1 - 2 * barH - gap) / 2),
    hp0 = R(sx, hpY, sw, barH),
    // birleşik şerit: [SV][terfi çubuğu] = xp, sağında bitişik bilet hücresi (toplam = can genişliği)
    xp0 = R(sx, hpY + barH + gap, sw - BAND_TICKET_W, barH),
    ticket0 = R(xp0.x + xp0.w, xp0.y, BAND_TICKET_W, barH);
  // F6O: telefonda (dokunma + PHONE) can 1. satırda tek başına (ortalı, kalın); SV + terfi + bilet 2. satırda tam
  // genişlik şerit. Tablet dikey ve dar PC penceresi F5V birleşik şeridiyle kalır.
  const phone = profile === 'PHONE' && touch,
    full = W - edge.l - edge.r,
    row1B = y0 + h1;
  let hp = hp0,
    xp = xp0,
    ticket = ticket0,
    stat: Rect | null = null;
  if (phone) {
    const hh = compact ? STAT_HP_H_COMPACT : STAT_HP_H,
      sh = (compact ? STAT_H_COMPACT : STAT_H) + (big ? 2 : 0);
    // F6Q: çubuk avatarın dikey merkezinde (kalkan şeridi varsa blok olarak: `hpBlock`)
    hp = hpBlock(R(sx, 0, sw, hh), portrait.y + av / 2, false).bar;
    stat = R(edge.l, row1B + BAND_GAP, full, sh);
    xp = R(stat.x, stat.y, full - STAT_TICKET_W, sh);
    ticket = R(xp.x + xp.w, stat.y, STAT_TICKET_W, sh);
  }
  const rowsB = stat ? stat.y + stat.h : row1B,
    base = rowsB + BAND_GAP,
    // T20 (Cenk 2026-12-17 "boss canı hud kısmında son sırada olmalı"): boss çubuğu yığının en altında; yuvası çip
    // satırının yeri (çip yokken), çip varken onların altı (`bandStack`). Hiçbir satır kaymaz (T10 tur 2'de SV + terfi
    // + bilet şeridi boss gelince aşağı kayıyordu: "butonlarda kayma"). Ad hücresi dolgusuz (T10 tur 2) kalır.
    boss = R(edge.l, base, full, rh),
    chips = R(edge.l, base, full, rh),
    chipShift = rh + BAND_GAP,
    band = R(0, 0, W, rowsB + BAND_GAP);
  // başparmak bölgesi (alt %30): yalnız hareket; ulti sol alt köşe (Cenk kararı, istisna)
  const thumbY = Math.floor(H * (1 - THUMB)),
    thumb = R(0, thumbY, W, H - thumbY);
  const d = profile === 'TABLET' ? 72 : 64,
    hit = touch ? (profile === 'TABLET' ? 88 : compact ? 72 : 80) : d + 16,
    LABEL = ultiLabel(d).h,
    key = !touch,
    cx = rnd(safe.l + ULTI_INSET + d / 2),
    cy = rnd(H - safe.b - ULTI_INSET - d / 2 - (key ? LABEL : 0)),
    ulti: UltiPlace = { d, hit, cx, cy, key, at: 'bottom' };
  const uh = hit + (key ? LABEL : 0),
    side = R(Math.max(0, cx - hit / 2), cy - rnd(hit / 2), hit, uh);
  // toast/ipucu: bildirim şeridi yuvası (her kare `noticeBox` yeniden konumlar); burada en alt hâli
  const toast = R(edge.l, base + 2 * chipShift, full, 36),
    hint = R(edge.l, toast.y, full, 36);
  return {
    kind: 'corners',
    identity: A,
    portrait,
    clock,
    ticket,
    pause,
    esc: null,
    hp,
    xp,
    ulti,
    toast,
    hint,
    chips,
    safePlay: null,
    notice: null,
    keys: null,
    forbidden: [band, R(boss.x, boss.y, boss.w, chipShift + rh), R(cx - hit / 2, side.y, hit, uh)],
    v2: {
      boss,
      bossRow: 'below',
      bossFont: Math.round(ROW_FONT * (big ? BIG_K : 1)),
      thumb,
      chipMode: 'row',
      bossPad: 0,
      bossBarH: rh,
      side,
      big,
      title: null,
      band,
      chipShift,
      bossInline: true,
      lane: R(rnd((W - rnd(W * LANE_PORTRAIT)) / 2), base, rnd(W * LANE_PORTRAIT), 0),
      short: false,
      nameY: null,
      stat,
      skip: R(W - edge.r - SKIP_W, base, SKIP_W, SKIP_H),
    },
  };
}
