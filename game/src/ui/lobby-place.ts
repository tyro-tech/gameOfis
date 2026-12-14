/**
 * Lobi v2 (T15c, Cenk 2026-12-14: asansör ortada, iki yanı cam, turnikeler karşısında, danışma asansörün sağında, her
 * sırada tek karakter) yerleşimi: sanat kutularını (`art/lobby-v2-art.ts LOBBY_V2_LAYOUT`, sanat pikseli) ekrana
 * (mantıksal piksel) çevirir. Saf: Phaser yok. Birim testi lobby-place.test.ts.
 *
 * - Ölçek: `menuFit` tuvali seçer (dikey → telefon; tuval boyları T33d ile aynı, 320×180 / 130×282). Sanatın CİHAZ
 *   pikseli ölçeği tam sayı (`dev = floor(scale × k)`, k = `uiK`), mantıksal `u = dev / k`; kaymalar cihaz pikselinde.
 * - Yatayda her zaman ortalı (Android 412: tuval 390, iki yanda eşit pay; eski "lobi sola kayıyor" bulgusu).
 * - Telefon: üst koyu bant (sanatta `top` satırı) çentiği + üst kümeyi (≥ 44 pt) alacak kadar değilse sanat aşağı
 *   iner, bant ekran genişliğine uzar; ekranın kalanı tuvalin alt uzatmasıyla dolar (`lobbyV2Art(.., h)`; SE 333).
 * - Dokunma: sıralar, danışma, CTA ≥ 44 pt (`MIN_TAP`); küçükse ortadan büyür. Kart/CTA ev çubuğuna binerse yukarı kayar
 *   (personaların ayağına değmeden).
 */
import type { PersonaId } from '../data';
import {
  LOBBY_V2_LAYOUT,
  SPRITE_FOOT,
  SPRITE_H,
  lobbyV2Art,
  type Box,
  type LobbyKind,
  type LobbyV2Layout,
  type Pt,
} from '../art/lobby-v2-art';
import { MIN_TAP, type MenuMode } from '../systems/mode-menu';
import { menuFit, skyAt } from './menu-art';
import { topFits, topRow, type Insets, type TopOpts, type TopRow } from './menu-place';

export interface LobbyLane {
  mode: MenuMode;
  /** dokunma alanı (lento + kapı + sıra; ≥ 44 pt) */
  tap: Box;
  /** mod adı plakası (sahne metni buraya ortalanır) */
  plate: Box;
  /** persona ayak noktası (sprite 31. satır) */
  feet: Pt;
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
  /** plaka yazılarının yatay sınırı (lento + iki yanda `PLATE_OVER`; yazı plakaya sığmazsa lentoda kayar) */
  plateRow: { x0: number; x1: number };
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

/** Telefon tuvalinin alt uzatmasıyla düzen (yalnız sanat yerleşimi; kare çizimi atılır). */
function layoutFor(kind: LobbyKind, artH: number): LobbyV2Layout {
  if (kind === 'pc' || artH <= LOBBY_V2_LAYOUT.phone.h) return LOBBY_V2_LAYOUT[kind];
  return lobbyV2Art('phone', { sel: 'story', sky: skyAt('story', 'story', 9), t: 0 }, artH).layout;
}

export function lobbyPlace(W: number, H: number, k: number, sa: Insets, opt: TopOpts = {}): LobbyPlace {
  const fit = menuFit(W, H),
    kind: LobbyKind = fit.kind,
    L0 = LOBBY_V2_LAYOUT[kind],
    dev = Math.max(1, Math.floor(fit.scale * k + 1e-6)),
    u = dev / k,
    snap = (v: number) => Math.round(v * k) / k,
    up = (v: number) => Math.ceil(v * k - 1e-6) / k,
    ox = snap((W - L0.w * u) / 2),
    rowH = up(Math.max(MIN_TAP, L0.hud.gear.h * u));
  let oy: number, artH: number;
  if (kind === 'phone') {
    // bant: çentik + satır + iki pay sığmıyorsa sanat aşağı (bandın kendisi uzar)
    oy = snap(Math.max(0, sa.top + rowH + 2 * BAND_PAD + u - L0.top * u));
    artH = Math.max(L0.h, Math.floor((H - oy) / u + 1e-6));
  } else {
    oy = snap((H - L0.h * u) / 2);
    artH = L0.h;
  }
  const L = layoutFor(kind, artH),
    map = (b: Box): Box => ({ x: ox + b.x * u, y: oy + b.y * u, w: b.w * u, h: b.h * u }),
    pt = (p: Pt): Pt => ({ x: ox + p.x * u, y: oy + p.y * u });

  const pitch = (L.lanes[1].plate.x - L.lanes[0].plate.x) * u;
  // dokunma alanı komşu sıraya binmez (sanatın kutusu bir piksel geniş olabilir): en çok sıra aralığı, ortalı
  const lanes: LobbyLane[] = L.lanes.map((l) => ({
    mode: l.mode,
    tap: fitW(grow(map(l.tap), MIN_TAP), Math.max(MIN_TAP, pitch)),
    plate: map(l.plate),
    feet: pt(l.feet[0]),
  }));

  // kart + CTA: aynı satır (PC) ya da üst üste (telefon); CTA ≥ 44 pt, ekran altına binerse yukarı
  let card = map(L.hud.card),
    cta = map(L.hud.cta);
  if (cta.h < MIN_TAP) {
    const d = up(MIN_TAP - cta.h);
    cta = { ...cta, h: cta.h + d };
    if (kind === 'pc') card = { ...card, h: card.h + d };
  }
  const feetBot = Math.max(...lanes.map((l) => l.feet.y)) + (SPRITE_H - SPRITE_FOOT.y) * u,
    over = cta.y + cta.h - (H - sa.bottom - EDGE),
    lift = clamp(over, 0, Math.max(0, card.y - feetBot));
  if (lift > 0) {
    const l = up(lift);
    card = { ...card, y: card.y - l };
    cta = { ...cta, y: cta.y - l };
  }

  // üst küme (T14b davranışı): sağ kenar sanattaki Ayarlar yerinin sağı; telefonda bant içinde dikey ortalı
  const bandBot = oy + L.top * u,
    gear = map(L.hud.gear);
  if (kind === 'phone') {
    const mid = (Math.max(sa.top, 0) + bandBot - u) / 2;
    gear.y = mid - gear.h / 2;
  }
  const strip: Box = { x: ox, y: kind === 'phone' ? 0 : oy, w: L.w * u, h: kind === 'phone' ? bandBot : 0 },
    top = topRow(kind, W, H, k, sa, gear, opt, strip, u),
    band = kind === 'phone' ? (top.band ?? { x: 0, y: 0, w: W, h: bandBot }) : null;

  return {
    kind,
    u,
    art: { x: ox, y: oy, w: L.w * u, h: artH * u },
    artH,
    band,
    lanes,
    plateRow: {
      x0: lanes[0].plate.x - (pitch - lanes[0].plate.w) / 2 - PLATE_OVER,
      x1: lanes[2].plate.x + lanes[2].plate.w + (pitch - lanes[2].plate.w) / 2 + PLATE_OVER,
    },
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
  for (const [n, b] of all) {
    if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > W + 0.5 || b.y + b.h > H + 0.5) err.push(`${n} ekran dışı`);
    if (Math.min(b.w, b.h) < MIN_TAP - 1e-6) err.push(`${n} < ${MIN_TAP} pt`);
  }
  const hit = (A: Box, C: Box) => A.x < C.x + C.w && C.x < A.x + A.w && A.y < C.y + C.h && C.y < A.y + A.h;
  // sıralar komşu: yalnız birbirine binmemeli; kart CTA ile, üst küme sıralarla
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++)
      if (hit(all[i][1], all[j][1])) err.push(`${all[i][0]} × ${all[j][0]}`);
  if (hit(p.card, p.cta)) err.push('kart × cta');
  err.push(...topFits(p.top, W));
  if (p.kind === 'phone' && p.band && p.top.badge.box.y + p.top.h > p.band.y + p.band.h + 0.5)
    err.push('üst küme bant dışı');
  return err;
}

/** plaka yazısı lentonun iki ucundan en çok bu kadar taşar (yazı koyu konturlu) ve iki yazı arası en az */
export const PLATE_OVER = 6,
  PLATE_GAP = 6;

/**
 * Plaka yazılarını sıraya diz (saf): her yazı plakasının ortasında başlar; komşusuna binen sağdaki sağa, sonra satır
 * sınırını aşan sola itilir (ortadaki mümkünse ortada kalır). Sığmazsa null (çağıran daha küçük yazı dener).
 * `w` yazı genişlikleri, `cx` plaka ortaları (soldan sağa), dönen: yazıların sol kenarı.
 */
export function packPlates(
  w: readonly number[],
  cx: readonly number[],
  row: { x0: number; x1: number },
  gap = PLATE_GAP,
): number[] | null {
  if (!w.length || w.length !== cx.length || w.some((v) => !Number.isFinite(v) || v < 0)) return null;
  const left = w.map((v, i) => cx[i] - v / 2);
  left[0] = Math.max(left[0], row.x0);
  for (let i = 1; i < w.length; i++) left[i] = Math.max(left[i], left[i - 1] + w[i - 1] + gap);
  const n = w.length - 1;
  left[n] = Math.min(left[n], row.x1 - w[n]);
  for (let i = n - 1; i >= 0; i--) left[i] = Math.min(left[i], left[i + 1] - gap - w[i]);
  return left[0] >= row.x0 - 1e-6 ? left : null;
}

/**
 * Sıra personaları (Cenk 2026-12-14: Fazla Mesai "Yalnız seçili persona"): Hikâye Pınar (Hikâye yalnız Pınar'la
 * oynanır), Survivor ve Fazla Mesai seçili persona (kayıtta `prefs.persona`, açık değilse ilk açık persona, o da yoksa
 * Pınar). Her sırada tek karakter.
 */
export function lobbyPersonas(
  last: string | null | undefined,
  valid: readonly string[],
): Record<MenuMode, PersonaId> {
  const sel = (last && valid.includes(last) ? last : (valid[0] ?? 'pinar')) as PersonaId;
  return { story: 'pinar', survivor: sel, overtime: sel };
}
