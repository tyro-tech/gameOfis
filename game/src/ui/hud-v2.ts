import HUD_ from '../data/hud.json';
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
  BOSS_MAX_W = 480,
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
  /** boss ayaktayken çip satırının aşağı kayması (2. satır boss, 3. satır çipler; boşken yer tutmaz). Yatayda 0. */
  chipShift: number;
  /** boss çubuğu tek satır (ad + süre + evre çubuğun içinde) */
  bossInline: boolean;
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
  // A kümesi: masaüstünde geniş ölçü (ad + unvan tek satır), telefon/tablette ve dar ekranda kompakt: ad, unvan, can,
  // terfi dört satır (dar kümede unvan adın yanına sığmıyordu; bugünkü şeritteki bilgi kaybolmaz)
  const tight = profile !== 'DESKTOP' || compact,
    cl = tight
      ? { w: 256, h: 80, pt: 48, pad: 8, hp: 16, xp: 14, rows: [4, 38, 58] }
      : { w: 304, h: 80, pt: 64, pad: 8, hp: 20, xp: 20, rows: [6, 26, 50] },
    clock = { w: tight ? 96 : 136, h: 56 },
    chip = compact || profile !== 'DESKTOP' ? { w: 72, h: 28 } : { w: 80, h: 32 };
  // sağ üst: [bilet][saat][mola] (yatay) ya da [saat][mola] / [bilet] (dikey; bilet saatin altında). F5J: gündem
  // rozeti kalktı (çiplerle aynı bilgi, ikisi de molaya/karta açılıyordu: bilgi tekrarı)
  const pause = R(W - edge.r - P, edge.t, P, P),
    clockR = R(pause.x - 8 - clock.w, edge.t, clock.w, clock.h),
    rh = rowH(big),
    rowY = edge.t + cl.h + ROW_GAP;
  // dikey: bilet saat sütununda saatin altında, durum satırının üstünde biter (satır tüm genişlik çiplere kalır)
  const ticket = wide
    ? R(clockR.x - 8 - chip.w, edge.t + rnd((P - chip.h) / 2), chip.w, chip.h)
    : R(W - edge.r - chip.w, clockR.y + clockR.h + 4, chip.w, rowY - (clockR.y + clockR.h + 4));
  const esc = !touch && wide ? R(pause.x + P / 2 - 16, pause.y + P + 4, 32, 20) : null;
  const rightL = wide ? ticket.x : clockR.x,
    rightB = Math.max(clockR.y + clockR.h, ticket.y + ticket.h, esc ? esc.y + esc.h : 0);
  // A: sağ gruba 8 px kalana dek daralır (dar telefonda ad kısalır, çubuklar kısalır)
  cl.w = Math.min(cl.w, rightL - 8 - edge.l);
  const A = R(edge.l, edge.t, cl.w, cl.h),
    stackX = A.x + cl.pad + cl.pt + 12,
    stackW = A.x + A.w - cl.pad - stackX;
  // boss çubuğu: A ile sağ grup arasında yer varsa üst satır, ortalı; yoksa altında tam genişlik
  const bossFont = rnd(BOSS_NAME_H * (big ? BIG_K : 1)),
    bossPad = wide ? BOSS_PAD : BOSS_PAD_TIGHT,
    bossBarH = wide ? BOSS_BAR_H : BOSS_BAR_H_TIGHT,
    bossH = bossPad + bossFont + 4 + bossBarH + bossPad,
    lo = A.x + A.w + 16,
    hi = rightL - 16;
  let boss: Rect, bossRow: 'top' | 'below';
  if (hi - lo >= BOSS_MIN_W) {
    const w = Math.min(BOSS_MAX_W, hi - lo),
      x = Math.max(lo, Math.min(rnd(W / 2 - w / 2), hi - w));
    boss = R(x, edge.t, w, bossH);
    bossRow = 'top';
  } else {
    // dikey: durum satırının (çipler + bilet) 4 px altında; yatay dar: kümelerin altında
    const w = Math.min(wide ? BOSS_MAX_W : W, W - edge.l - edge.r);
    boss = R(rnd(W / 2 - w / 2), wide ? Math.max(A.y + A.h, rightB) + 8 : rowY + rh + ROW_BELOW, w, bossH);
    bossRow = 'below';
  }
  const topB = Math.max(A.y + A.h, bossRow === 'below' ? boss.y + boss.h : edge.t + bossH, rightB);
  // başparmak bölgesi (alt %30, güvenli alan dahil ekranın kendisi)
  const thumbY = Math.floor(H * (1 - THUMB)),
    thumb = R(0, thumbY, W, H - thumbY);
  // sol sütun: çipler A'nın (ve alttaki boss çubuğunun) altında, masaüstü + farede tuş ipuçları onların altında (sola
  // yaslı); sağ sütun (yalnız masaüstü yatay): bildirim kartı sağ grubun altında
  const desk = profile === 'DESKTOP',
    chips = wide ? R(edge.l, topB + 8, Math.max(160, A.w), 24) : R(edge.l, rowY, W - edge.l - edge.r, rh),
    keys = !touch && wide && desk ? R(edge.l, chips.y + chips.h + 8, 400, 20) : null,
    nw = Math.max(200, Math.min(360, rnd(W * 0.3))),
    notice = wide && desk ? R(W - edge.r - nw, Math.max(rightB, topB) + 8, nw, 96) : null;
  // ulti ölçüsü ve iki olası sütunu (sol; Ayarlar "Sağ" aynası `ulti-place.ts`)
  const d = profile === 'TABLET' ? 72 : touch || compact ? 64 : 80,
    hit = touch ? (profile === 'TABLET' ? 88 : compact ? 72 : 80) : compact ? d : d + 16,
    cx = edge.l + d / 2,
    cxR = W - i.safe.r - (cx - i.safe.l),
    cols = [cx, cxR].map((c) => [c - hit / 2, c + hit / 2]);
  // toast + ipucu: üstte (Cenk 2026-12-01: altta parmak örtüyordu). Yatayda sol sütun ile bildirim arasında ortalı;
  // yer yoksa (dar yatay) çiplerin altında, iki ulti sütununun arasında; dikeyde çiplerin altında tam genişlik
  let leftLim = chips.x + chips.w + 8,
    rightLim = notice ? notice.x - 8 : W - edge.r,
    half = Math.min(W / 2 - leftLim, rightLim - W / 2);
  const beside = wide && 2 * Math.floor(half) >= BOSS_MIN_W;
  if (!beside) {
    leftLim = wide ? cols[0][1] + 8 : edge.l;
    rightLim = Math.min(rightLim, wide ? cols[1][0] - 8 : W - edge.r);
    half = Math.min(W / 2 - leftLim, rightLim - W / 2);
  }
  const tw = Math.max(160, Math.min(480, 2 * Math.floor(half))),
    tx = rnd(W / 2 - tw / 2),
    toastY = (beside ? topB : Math.max(topB, chips.y + chips.h, keys ? keys.y + keys.h : 0)) + 8,
    toast = R(tx, beside && keys ? Math.max(toastY, keys.y + keys.h + 8) : toastY, tw, 36),
    // ipucu yalnız eğitimde (systems/tutorial.ts), toast eğitimde hiç çıkmaz: aynı yuvayı paylaşırlar
    hint = R(tx, toast.y, tw, 36);
  // ulti sütunlarıyla kesişen üst öğelerin alt kenarı (farede "E" + ad sığmazsa köşede "E")
  const LABEL = 8 + 20 + 4 + 16,
    stackB = Math.max(
      ...[chips, keys, notice, toast, hint]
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
    portrait: R(A.x + cl.pad, A.y + cl.pad, cl.pt, cl.pt),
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
      chipMode: wide ? 'column' : 'row',
      bossPad,
      bossBarH,
      side,
      big,
      title: tight ? R(stackX, A.y + 22, stackW, 12) : null,
      band: null,
      chipShift: 0,
      bossInline: false,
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
  BAND_TICKET_W = 60,
  /** saat sütunu ("88:88" 32 px pixel yazı ≈ 88) */
  BAND_CLOCK_W = 88,
  /** ulti: güvenli alanın bu kadar içinde (görsel halka kenarı) */
  ULTI_INSET = 16;

/**
 * F5L dikey telefon/tablet: tek parça kompakt üst bant, ekranın üstüne yapışık (Cenk 2026-12-09: "saat, ticket, can,
 * seviye, terfi, avatar, pause, boss life, bildirimler, lanetler, etkiler hepsini yukarıda düzgün tasarla; ulti sol alta").
 * 1. satır: [avatar][can / SV + terfi] … [bilet][saat + gün·kat][mola]; ortak koyu zemin. 2. satır: ince boss çubuğu
 * (yalnız boss varken). 3. satır: çipler (yalnız çip varken; boss varken `chipShift` kadar aşağı). 4: bildirim şeridi.
 * Ad ve unvan dikey bantta yok (avatar kimliği taşır; unvan terfi kartında "Yeni unvan"). Ulti sol alt köşe.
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
    clock = R(pause.x - 8 - BAND_CLOCK_W, y0, BAND_CLOCK_W, h1),
    ticket = R(clock.x - 6 - BAND_TICKET_W, y0 + rnd((h1 - 24) / 2), BAND_TICKET_W, 24),
    A = R(edge.l, y0, ticket.x - 8 - edge.l, h1),
    portrait = R(A.x, y0 + rnd((h1 - av) / 2), av, av),
    sx = portrait.x + av + 8,
    sw = A.x + A.w - sx,
    barH = 16,
    gap = h1 - 2 * barH > 24 ? 6 : 4,
    hpY = y0 + rnd((h1 - 2 * barH - gap) / 2),
    hp = R(sx, hpY, sw, barH),
    xp = R(sx, hpY + barH + gap, sw, barH);
  const row1B = y0 + h1,
    base = row1B + BAND_GAP,
    full = W - edge.l - edge.r,
    boss = R(edge.l, base, full, rh),
    chips = R(edge.l, base, full, rh),
    chipShift = rh + BAND_GAP,
    band = R(0, 0, W, row1B + BAND_GAP);
  // başparmak bölgesi (alt %30): yalnız hareket; ulti sol alt köşe (Cenk kararı, istisna)
  const thumbY = Math.floor(H * (1 - THUMB)),
    thumb = R(0, thumbY, W, H - thumbY);
  const d = profile === 'TABLET' ? 72 : 64,
    hit = touch ? (profile === 'TABLET' ? 88 : compact ? 72 : 80) : d + 16,
    LABEL = 8 + 20 + 4 + 16,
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
    },
  };
}
