/**
 * Lobi v2 (T15c, Cenk 2026-12-14: asansör ortada, iki yanı cam, turnikeler karşısında, danışma asansörün sağında, her
 * sırada tek karakter) yerleşimi: sanat kutularını (`art/lobby-layout.ts LOBBY_LAYOUT`, sanat pikseli) ekrana
 * (mantıksal piksel) çevirir. Saf: Phaser yok. Birim testi lobby-place.test.ts.
 *
 * - Ölçek: `menuFit` tuvali seçer (dikey → telefon; tuval boyları T33d ile aynı, 320×180 / 130×282). Sanatın CİHAZ
 *   pikseli ölçeği tam sayı (`dev = floor(scale × k)`, k = `uiK`), mantıksal `u = dev / k`; kaymalar cihaz pikselinde.
 * - Yatayda her zaman ortalı (Android 412: tuval 390, iki yanda eşit pay; eski "lobi sola kayıyor" bulgusu).
 * - Telefon: üst koyu bant (sanatta `top` satırı) çentiği + üst kümeyi (≥ 44 pt) alacak kadar değilse sanat aşağı
 *   iner, bant ekran genişliğine uzar; ekranın kalanı tuvalin alt uzatmasıyla dolar (`LobbyPainter`; SE 333).
 * - Dokunma: sıralar, danışma, CTA ≥ 44 pt (`MIN_TAP`); küçükse ortadan büyür. Kart/CTA ev çubuğuna binerse yukarı kayar
 *   (personaların ayağına değmeden).
 * - Telefon kartı (T17): yükseklik içerik kadar (`LobbyOpts.cardNeed`, ModeScene gerçek yazıyla ölçer); sığmazsa CTA ev
 *   çubuğu payına iner, sahne yukarı kayar, en son kart kısalır; kısalan kartın artan alanının üçte biri sahneyi aşağı
 *   kaydırır, kalanı ayak ile kart arasında zemin olur.
 * - Turnike sırası (T29): turnike sayısı veriden (`modes.json menu.lanes`, 2 ya da 3), geçit genişliği ekran genişliğine
 *   yayılır (`gateRow`: dolgu dahil, kenarda `GATE_EDGE` pay) ve plaka yazısını tek satır ≥ 12 px alır (`plateNeed`).
 */
import type { PersonaId } from '../data';
import {
  LOBBY_LAYOUT,
  FOOT_ROOM,
  gateRow,
  lobbyLayout,
  type Box,
  type GateRow,
  type LobbyKind,
  type LobbyLayout,
  type Pt,
} from '../art/lobby-layout';
import { MIN_TAP, type MenuMode } from '../systems/mode-menu';
import { LANE_MODES, menuFit } from './menu-art';
import { topFits, topRow, type Insets, type TopOpts, type TopRow } from './menu-place';

export interface LobbyLane {
  mode: MenuMode;
  /** dokunma alanı (lento + kapı + sıra; ≥ 44 pt) */
  tap: Box;
  /** mod adı plakası (sahne metni buraya ortalanır) */
  plate: Box;
  /** persona ayak noktası ve yanındaki ziyaretçininki */
  feet: Pt;
  mate: Pt;
}
export interface LobbyPlace {
  kind: LobbyKind;
  /** mantıksal piksel / sanat pikseli (cihazda `u × k` tam sayı) */
  u: number;
  /** sanat tuvalinin ekrandaki kutusu ve tuvalin satır sayısı (telefonda ≥ 282: alt uzatma) */
  art: Box;
  artH: number;
  /** telefon üst bandı (ekran genişliği; sanat bandıyla aynı renk); PC'de null */
  band: Box | null;
  lanes: LobbyLane[];
  /** turnike sırası (T29; sanat çiziminde aynısı: `LobbyPainter`) */
  row: GateRow;
  /** personaların (gölge dahil) en alt çizgisi; kart bunun altında */
  feetBot: number;
  /** danışma dokunma alanı (≥ 44 pt), sanattaki "?" balonu, danışmanın ayak noktası */
  desk: Box;
  bubble: Box;
  clerk: Pt;
  /** persona kartı ve BAŞLA (CTA ≥ 44 pt) */
  card: Box;
  cta: Box;
  /** üst küme ₺ · Eve dön · Ayarlar (T14b davranışı; kutular `top.*.box`) */
  top: TopRow;
  badge: Box;
  quitHit: Box;
  gearHit: Box;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** kutuyu en az `m` boyuna ortadan büyüt */
const grow = (b: Box, m: number): Box => {
  const w = Math.max(b.w, m),
    h = Math.max(b.h, m);
  return { x: b.x - (w - b.w) / 2, y: b.y - (h - b.h) / 2, w, h };
};
/** kutuyu en çok `w` genişliğe ortadan daralt */
const fitW = (b: Box, w: number): Box => (b.w <= w ? b : { ...b, x: b.x + (b.w - w) / 2, w });
/** üst kümenin bant içindeki dikey payı (çentiğin altı ve bandın dış çizgisinin üstü) */
const BAND_PAD = 4;
/** CTA'nın ekran (güvenli alan) altına en az uzaklığı */
const EDGE = 4;

/** Telefon tuvalinin alt uzatması ve turnike sırasıyla düzen (yalnız yerleşim; kare çizilmez). */
function layoutFor(kind: LobbyKind, artH: number, row: GateRow): LobbyLayout {
  return lobbyLayout(kind, artH, row);
}

/** Lobi yerleşim seçenekleri: üst küme (`TopOpts`) + persona kartının içerik yüksekliği. */
export interface LobbyOpts extends TopOpts {
  /**
   * Telefon: kart içeriğinin (dikey paylar dahil) istediği yükseklik, mantıksal px; üç modun en büyüğü (seçim değişince
   * kart zıplamaz). Verilirse kart buna göre boylanır (T17). Verilmezse sanat kutusu. PC'de yok sayılır.
   */
  cardNeed?: number;
  /** turnikeler soldan sağa (T29; varsayılan veriden `LANE_MODES`, 2 ya da 3) */
  modes?: readonly MenuMode[];
  /**
   * T29: en uzun plaka yazısının tek satır, `PLATE_MIN` boyda genişliği (mantıksal px; ModeScene gerçek fontla ölçer).
   * Geçit en az bu yazıyı (iki yanda `PLATE_PAD`) alacak kadar geniş olur. Verilmezse yalnız ekran genişliği.
   */
  plateNeed?: number;
}

/** kartın üstü ile personaların alt çizgisi (gölge dahil) arasında en az pay (mantıksal px) */
export const CARD_FLOOR_MIN = 4;
/** telefon: kart içeriğe göre kısalınca ayak ile kart arasında bırakılan zemin; fazlası sahneyi aşağı kaydırır */
export const CARD_FLOOR_GAP = 24;

/**
 * Telefonda ölçek seçimi için varsayılan kart içeriği (mantıksal px): T17'de ölçülen en büyük `cardNeed` (320/SE 80).
 * Seçim gerçek `cardNeed`'den bağımsızdır: ModeScene'in iki yerleşimi (`P0`, `P`) hep aynı `u`yu alır.
 */
export const PHONE_CARD_NEED = 80;

/** telefonda güvenli alanın içinde en az bu kadar sanat satırı görünür (`phoneCap`) */
export const PHONE_ROWS = 310;
/**
 * Telefon ölçek tavanı (Cenk 2026-12-23: ana ekrana eklenince "mod seçim ekranı da çok zoom oluyor, tarayıcıda daha
 * güzel"): sahne, araç çubuklu tarayıcıdaki oranını tam ekranda da korur. Tarayıcıda 402×714 → 2, ana ekran
 * uygulamasında 402×874 → 2,33 (eskiden 3). Tam sayı cihaz pikseli; 2'nin altına inmez. Tablet (≥ 600) sınırsız.
 */
export function phoneCap(W: number, H: number, k: number, sa: Insets): number {
  if (W >= 600) return Infinity;
  return Math.max(2, Math.floor(((H - sa.top - sa.bottom) / PHONE_ROWS) * k + 1e-6) / k);
}

/**
 * T28 (Cenk 2026-12-18 "mod seçim ana ekranı küçülmüş, etrafı siyah"): `menuFit` telefonda ölçeği boydan da sınırlar
 * (282 satır × ölçek ≤ H). Sanat aşağı uzadığı ve bandın fazlası ekran üstünden taşabildiği için bu gereksiz katı:
 * Safari sekmesinde (araç çubuklu, H < 844) iPhone 402 genişlikte 3× yerine 2× seçiliyor, sanat 260 px kalıp iki
 * yanda ~70 px siyah çerçeve bırakıyordu. Telefonda `menuFit` ölçeğinin bir üstü (genişlik izin veriyorsa) denenir;
 * yerleşim (`lobbyFits`, kart ≥ `PHONE_CARD_NEED`) tutarsa o alınır, tutmazsa `menuFit`in ölçeği (bugünkü kural).
 */
export function lobbyPlace(W: number, H: number, k: number, sa: Insets, opt: LobbyOpts = {}): LobbyPlace {
  const fit = menuFit(W, H);
  if (fit.kind === 'phone') {
    const L0 = LOBBY_LAYOUT.phone,
      cap = phoneCap(W, H, k, sa);
    if (cap < fit.scale) return placeAt(W, H, k, sa, opt, 'phone', cap);
    // en çok bir adım (tablet bugünkü ölçeğinde kalır); kart içeriği verilmediyse varsayılanla (ilk yerleşim de tutar)
    // tavan (`phoneCap`) bir üst adımı da sınırlar: 2 ile 3 arası cihaz pikseli adımı olabilir (DPR 3'te 2,33)
    for (let s = Math.min(fit.scale + 1, Math.floor(W / L0.w + 1e-6), cap); s > fit.scale + 1e-6; s--) {
      const probe = placeAt(W, H, k, sa, { ...opt, cardNeed: PHONE_CARD_NEED }, 'phone', s);
      if (lobbyFits(probe, W, H).length === 0 && probe.card.h >= PHONE_CARD_NEED - 1e-6)
        return opt.cardNeed === undefined ? probe : placeAt(W, H, k, sa, opt, 'phone', s);
    }
  }
  return placeAt(W, H, k, sa, opt, fit.kind, fit.scale);
}

function placeAt(
  W: number,
  H: number,
  k: number,
  sa: Insets,
  opt: LobbyOpts,
  kind: LobbyKind,
  scale: number,
): LobbyPlace {
  const fit = { scale },
    L0 = LOBBY_LAYOUT[kind],
    dev = Math.max(1, Math.floor(fit.scale * k + 1e-6)),
    u = dev / k,
    snap = (v: number) => Math.round(v * k) / k,
    up = (v: number) => Math.ceil(v * k - 1e-6) / k,
    down = (v: number) => Math.floor(v * k + 1e-6) / k,
    ox = snap((W - L0.w * u) / 2),
    // T29: turnike sırası ekran genişliğine yayılır (sanat pikseli; sanat ortalı, dolgu dahil); plaka yazısı isterse
    // geçit en az yazı + iki pay + plaka kenarı (2 sanat px)
    pn = opt.plateNeed,
    lwNeed =
      pn !== undefined && Number.isFinite(pn) && pn > 0 ? Math.ceil((pn + 2 * PLATE_PAD) / u - 1e-6) + 2 : 0,
    row = gateRow(kind, opt.modes?.length ? opt.modes : LANE_MODES, W / u, lwNeed),
    rowH = up(Math.max(MIN_TAP, L0.hud.gear.h * u)),
    // telefon bandı: çentik + satır + iki pay (+ dış çizgi); sanat bandı bundan uzunsa fazlası ekran üstünden taşabilir
    oyBand = snap(sa.top + rowH + 2 * BAND_PAD + u - L0.top * u);
  const build = (oy: number) => {
    const artH = kind === 'phone' ? Math.max(L0.h, Math.floor((H - oy) / u + 1e-6)) : L0.h,
      L = layoutFor(kind, artH, row),
      map = (b: Box): Box => ({ x: ox + b.x * u, y: oy + b.y * u, w: b.w * u, h: b.h * u }),
      pt = (p: Pt): Pt => ({ x: ox + p.x * u, y: oy + p.y * u }),
      pitch = L.lanes.length > 1 ? (L.lanes[1].plate.x - L.lanes[0].plate.x) * u : Infinity;
    // dokunma alanı komşu sıraya binmez (sanatın kutusu bir piksel geniş olabilir): en çok sıra aralığı, ortalı
    const lanes: LobbyLane[] = L.lanes.map((l) => ({
      mode: l.mode,
      tap: fitW(grow(map(l.tap), MIN_TAP), Math.max(MIN_TAP, pitch)),
      plate: map(l.plate),
      feet: pt(l.feet[0]),
      mate: pt(l.mate),
    }));
    const feetBot = Math.max(...lanes.map((l) => l.feet.y)) + FOOT_ROOM * u;
    return { oy, artH, L, map, pt, lanes, feetBot };
  };

  // bant sığmıyorsa sanat aşağı (bandın kendisi uzar); PC'de dikey ortalı
  let A = build(kind === 'phone' ? Math.max(0, oyBand) : snap((H - L0.h * u) / 2));

  // kart + CTA: aynı satır (PC) ya da üst üste (telefon); CTA ≥ 44 pt, ekran altına binerse yukarı
  const cardArt = A.map(A.L.hud.card),
    ctaArt = A.map(A.L.hud.cta);
  let card = cardArt,
    cta = ctaArt;
  if (cta.h < MIN_TAP) {
    const d = up(MIN_TAP - cta.h);
    cta = { ...cta, h: cta.h + d };
    if (kind === 'pc') card = { ...card, h: card.h + d };
  }
  const limit = H - sa.bottom - EDGE,
    over = cta.y + cta.h - limit,
    // telefon + içerik kartı (T28): kart aşağıda yeniden yerleşir, CTA ekranın altına sınırsız kalkar (sahne gerekirse
    // yukarı kayar); öteki durumlarda kart personalara binmesin diye kaldırma sınırlı (bugünkü kural)
    phoneCard =
      kind === 'phone' && opt.cardNeed !== undefined && Number.isFinite(opt.cardNeed) && opt.cardNeed > 0,
    lift = phoneCard ? Math.max(0, over) : clamp(over, 0, Math.max(0, card.y - A.feetBot));
  if (lift > 0) {
    const l = up(lift);
    card = { ...card, y: card.y - l };
    cta = { ...cta, y: cta.y - l };
  }

  // T17 telefon: kart içeriğe göre boylanır, CTA'nın hemen üstünde (sanattaki aralıkla). Sığmazsa sırayla: CTA ev çubuğu
  // payına iner, sahne yukarı kayar (bandın fazlası ekran üstünden taşar; üst küme yine bantta), en son kart kalan
  // yere kısalır (yazı küçülür, ModeScene). Kart kısalıp zemin artarsa fazlanın üçte biri sahneyi aşağı kaydırır (üst
  // bant uzar), kalanı ayak ile kart arasında zemin olur: boşluk tek yerde toplanmaz, sahne ekranın çoğunu tutar.
  if (phoneCard) {
    const gap = Math.max(EDGE, ctaArt.y - (cardArt.y + cardArt.h));
    let need = up(opt.cardNeed!),
      top = cta.y - gap - need;
    const short = () => A.feetBot + CARD_FLOOR_MIN - top;
    if (short() > 0) {
      const d = Math.min(down(limit - (cta.y + cta.h)), up(short()));
      if (d > 0) {
        cta = { ...cta, y: cta.y + d };
        top += d;
      }
    }
    if (short() > 0 && A.oy > oyBand) A = build(Math.max(oyBand, A.oy - up(short())));
    if (short() > 0) {
      need = down(cta.y - gap - (A.feetBot + CARD_FLOOR_MIN));
      top = cta.y - gap - need;
    } else {
      const slack = top - A.feetBot - CARD_FLOOR_GAP;
      if (slack > 0) A = build(A.oy + down(slack / 3));
    }
    card = { ...card, y: top, h: need };
  }
  const { oy, artH, L, map, pt } = A,
    // kısa ekranda yukarı uzayan CTA şeridin dokunma alanına binmez (alan alttan kısalır)
    lanes = A.lanes.map((l) =>
      l.tap.x + l.tap.w > cta.x && l.tap.x < cta.x + cta.w && l.tap.y + l.tap.h > cta.y
        ? { ...l, tap: { ...l.tap, h: cta.y - l.tap.y } }
        : l,
    );

  // üst küme (T14b davranışı): PC'de ekranın sağ üstü; telefonda bant içinde dikey ortalı
  const bandBot = oy + L.top * u,
    gear = map(L.hud.gear);
  if (kind === 'phone') {
    const mid = (Math.max(sa.top, 0) + bandBot - u) / 2;
    gear.y = mid - gear.h / 2;
  } else gear.x = Math.max(gear.x, W - Math.max(sa.right, 0) - 2 * EDGE - gear.w); // ekranın sağ kenarı
  const strip: Box = { x: ox, y: kind === 'phone' ? 0 : oy, w: L.w * u, h: kind === 'phone' ? bandBot : 0 },
    top = topRow(kind, W, H, k, sa, gear, opt, strip, u),
    band = kind === 'phone' ? (top.band ?? { x: 0, y: 0, w: W, h: bandBot }) : null;
  // PC: ₺ telefondaki gibi solda, düğmeler sağda; ortadaki OF!İŞ panosu açık kalır
  if (kind === 'pc') {
    const dx = Math.max(sa.left, 0) + 2 * EDGE - top.badge.box.x;
    top.badge.box.x += dx;
    top.badge.label.x += dx;
  }

  return {
    kind,
    u,
    art: { x: ox, y: oy, w: L.w * u, h: artH * u },
    artH,
    band,
    lanes,
    row,
    feetBot: A.feetBot,
    desk: grow(map(L.deskTap), MIN_TAP),
    bubble: map(L.bubble),
    clerk: pt(L.clerk),
    card,
    cta,
    top,
    badge: top.badge.box,
    quitHit: top.quit.box,
    gearHit: top.settings.box,
  };
}

/**
 * T28b kenar dolgusu (Cenk 2026-12-18: "çevresi siyah ekran kalın pencere gibi"): sanat tam sayı ölçekte ortalı kalır,
 * arka katman her yöne bu kadar sanat pikseli uzar (cam bant, tavan, zemin karosu yatayda sürer; üstte asma tavan,
 * altta zemin). Yerleşim ve perspektif değişmez; dolgu ekranı (0..W, 0..H) tamamen kaplar. Çıktı tam sayı, ≥ 0.
 */
export function lobbyFill(
  p: LobbyPlace,
  W: number,
  H: number,
): { l: number; r: number; t: number; b: number } {
  const u = p.u,
    span = (gap: number) => Math.max(0, Math.ceil(gap / u - 1e-6));
  return {
    l: span(p.art.x),
    r: span(W - p.art.x - p.art.w),
    t: span(p.art.y),
    b: span(H - p.art.y - p.art.h),
  };
}

/** Dokunma hedefleri ekranda mı, ≥ 44 pt mi, birbirine biniyor mu; kart CTA'ya, üst küme sanata binmiyor mu. */
export function lobbyFits(p: LobbyPlace, W: number, H: number): string[] {
  const err: string[] = [];
  const all: [string, Box][] = [
    ...p.lanes.map((l, i) => [`sıra${i}`, l.tap] as [string, Box]),
    ['danışma', p.desk],
    ['cta', p.cta],
    ['ayarlar', p.gearHit],
    ['eve dön', p.quitHit],
  ];
  // T29: plakalar ekranda (yazı plakaya ortalanır)
  for (const [i, l] of p.lanes.entries())
    if (l.plate.x < -0.5 || l.plate.x + l.plate.w > W + 0.5) err.push(`plaka${i} ekran dışı`);
  for (const [n, b] of all) {
    if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > W + 0.5 || b.y + b.h > H + 0.5) err.push(`${n} ekran dışı`);
    if (Math.min(b.w, b.h) < MIN_TAP - 1e-6) err.push(`${n} < ${MIN_TAP} pt`);
  }
  // kayan nokta payı: kenar kenara değen komşu kutular (sanat kaymasında 1/3 px artık) binmiş sayılmaz
  const e = 1e-6,
    hit = (A: Box, C: Box) =>
      A.x < C.x + C.w - e && C.x < A.x + A.w - e && A.y < C.y + C.h - e && C.y < A.y + A.h - e;
  // sıralar komşu: yalnız birbirine binmemeli; kart CTA ile, üst küme sıralarla
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++)
      if (hit(all[i][1], all[j][1])) err.push(`${all[i][0]} × ${all[j][0]}`);
  if (hit(p.card, p.cta)) err.push('kart × cta');
  if (p.card.y < p.feetBot - 1e-6) err.push('kart × ayaklar');
  err.push(...topFits(p.top, W));
  if (p.kind === 'phone' && p.band && p.top.badge.box.y + p.top.h > p.band.y + p.band.h + 0.5)
    err.push('üst küme bant dışı');
  return err;
}

/**
 * Plaka yazısı (T15c düzeltme, CEO 2026-12-14): BÜYÜK HARF; İngilizce mod adı (Survivor) düz `toUpperCase` (noktasız
 * I; tr-TR "SURVİVOR" yapıyordu), Türkçe adlar (HİKÂYE, FAZLA MESAİ) `tr-TR`.
 */
export const PLATE_EN: ReadonlySet<MenuMode> = new Set<MenuMode>(['survivor']);
export function plateLabel(mode: MenuMode, name: string): string {
  return PLATE_EN.has(mode) ? name.toUpperCase() : name.toLocaleUpperCase('tr-TR');
}

/**
 * piksel yazı tasarım boyları, büyükten küçüğe. T29 (Cenk 2026-12-18): okunurluk sınırı 12 (`PLATE_MIN`), yazı tek
 * satır; sığmazsa yazı küçülmez, geçit genişler (`LobbyOpts.plateNeed`).
 */
export const PLATE_MIN = 12;
export const PLATE_SIZES: readonly number[] = [16, 14, PLATE_MIN];
/** yazı ile plaka kenarı arası en az (yatay, mantıksal px) */
export const PLATE_PAD = 1;
export interface PlateFit {
  size: number;
  /** her plaka için satırlar (T29: hep tek satır) */
  lines: string[][];
}

/**
 * Plaka yazılarını kendi plakasına sığdır (saf; CEO 2026-12-14: her yazı kendi kapısının plakasında, kapı ortasında,
 * dikmeye binmez; komşuya itme yok). Hepsi aynı boy, TEK SATIR (T29, Cenk 2026-12-18: "FAZLA MESAİ" iki satıra
 * sıkışmaz): büyükten küçüğe, hepsi plakaya (yatayda `PLATE_PAD` pay, dikeyde `room` yüksekliğine) sığan ilk boy.
 * `PLATE_MIN` altına inmez: sığmazsa null (geçit dar; `LobbyOpts.plateNeed` ile genişler, testler kırmızı yakar).
 * `measure(lines, px)` yazı kutusu.
 */
export function plateFit(
  labels: readonly string[],
  plates: readonly { w: number; room: number }[],
  measure: (lines: string[], px: number) => { w: number; h: number },
  sizes: readonly number[] = PLATE_SIZES,
): PlateFit | null {
  if (!labels.length || labels.length !== plates.length) return null;
  const fits = (lines: string[], px: number, i: number) => {
    const m = measure(lines, px);
    return (
      Number.isFinite(m.w) &&
      Number.isFinite(m.h) &&
      m.w <= plates[i].w - 2 * PLATE_PAD + 1e-6 &&
      m.h <= plates[i].room + 1e-6
    );
  };
  for (const px of sizes)
    if (px >= PLATE_MIN && labels.every((l, i) => fits([l], px, i)))
      return { size: px, lines: labels.map((l) => [l]) };
  return null;
}

/** Kuyruk figüranları (çizimi moda göre `art/lobby-people.ts LANE_VISITORS`): seçili persona olmayan sırada durur (soldan sağa a, b). */
export type CrowdKey = 'lobby_crowd_a_0' | 'lobby_crowd_b_0';
export const CROWD_KEYS: readonly CrowdKey[] = ['lobby_crowd_a_0', 'lobby_crowd_b_0'];
export type LaneWho = { persona: PersonaId } | { crowd: CrowdKey };

/**
 * Sıralarda kim duruyor (CEO 2026-12-14, klon persona yok): Hikâye sırasında Pınar; seçili persona yalnız bir sırada:
 * Fazla Mesai seçiliyse Fazla Mesai sırasında, değilse (Survivor ya da Hikâye seçili) Survivor sırasında. Öteki sırada
 * figüran, aynı ayak noktasında. Seçili persona Pınar'sa iki Pınar yan yana durmaz: Pınar yalnız seçili sırada (Hikâye
 * seçiliyken Hikâye sırasında), kalan iki sırada figüran.
 */
export function laneCast(sel: MenuMode, persona: PersonaId): Record<MenuMode, LaneWho> {
  const at: Partial<Record<MenuMode, PersonaId>> =
    persona === 'pinar'
      ? { [sel]: 'pinar' }
      : { story: 'pinar', [sel === 'overtime' ? 'overtime' : 'survivor']: persona };
  let c = 0;
  const who = (m: MenuMode): LaneWho => {
    const p = at[m];
    return p ? { persona: p } : { crowd: CROWD_KEYS[Math.min(c++, CROWD_KEYS.length - 1)] };
  };
  const story = who('story'),
    survivor = who('survivor'),
    overtime = who('overtime');
  return { story, survivor, overtime };
}

/**
 * Modun personası (kart künyesi; Cenk 2026-12-14: Fazla Mesai "Yalnız seçili persona"): Hikâye Pınar (Hikâye yalnız
 * Pınar'la oynanır), Survivor ve Fazla Mesai seçili persona (kayıtta `prefs.persona`, açık değilse ilk açık persona, o
 * da yoksa Pınar). Sırada kimin durduğu `laneCast` (seçili persona tek sırada).
 */
export function lobbyPersonas(
  last: string | null | undefined,
  valid: readonly string[],
): Record<MenuMode, PersonaId> {
  const sel = (last && valid.includes(last) ? last : (valid[0] ?? 'pinar')) as PersonaId;
  return { story: 'pinar', survivor: sel, overtime: sel };
}
