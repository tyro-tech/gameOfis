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

/**
 * Plaka yazısı (T15c düzeltme, CEO 2026-12-14): BÜYÜK HARF; İngilizce mod adı (Survivor) düz `toUpperCase` (noktasız
 * I; tr-TR "SURVİVOR" yapıyordu), Türkçe adlar (HİKÂYE, FAZLA MESAİ) `tr-TR`.
 */
export const PLATE_EN: ReadonlySet<MenuMode> = new Set<MenuMode>(['survivor']);
export function plateLabel(mode: MenuMode, name: string): string {
  return PLATE_EN.has(mode) ? name.toUpperCase() : name.toLocaleUpperCase('tr-TR');
}

/** piksel yazı tasarım boyları, büyükten küçüğe (okunurluk sınırı 8) */
export const PLATE_SIZES: readonly number[] = [16, 14, 12, 10, 8];
/** yazı ile plaka kenarı arası en az (yatay, mantıksal px) */
export const PLATE_PAD = 1;
export interface PlateFit {
  size: number;
  /** her plaka için satırlar (1 ya da 2) */
  lines: string[][];
}

/** İki satıra böl: ortaya en yakın boşluktan ("FAZLA MESAİ" → FAZLA / MESAİ). Tek kelime bölünmez (null). */
export function plateSplit(text: string): [string, string] | null {
  const mid = text.length / 2;
  let best = -1;
  for (let i = 0; i < text.length; i++)
    if (text[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  if (best <= 0 || best >= text.length - 1) return null;
  return [text.slice(0, best).trim(), text.slice(best + 1).trim()];
}

/**
 * Plaka yazılarını kendi plakasına sığdır (saf; CEO 2026-12-14: her yazı kendi kapısının plakasında, kapı ortasında,
 * dikmeye binmez; komşuya itme yok). Üçü aynı boy: büyükten küçüğe her boyda önce tek satır, sığmayan yazı iki satır
 * (boşluktan); üçü de plakaya (yatayda `PLATE_PAD` pay, dikeyde `room` yüksekliğine) sığan ilk boy. Hiçbiri sığmazsa
 * null (çağıran en küçük boyu iki satır kullanır; testler bunu kırmızı yakar). `measure(lines, px)` yazı kutusu.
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
  for (const px of sizes) {
    const lines: string[][] = [];
    for (let i = 0; i < labels.length; i++) {
      const one = [labels[i]];
      if (fits(one, px, i)) {
        lines.push(one);
        continue;
      }
      const two = plateSplit(labels[i]);
      if (two && fits(two, px, i)) lines.push(two);
      else break;
    }
    if (lines.length === labels.length) return { size: px, lines };
  }
  return null;
}

/** Kuyruk figüranları (sanat `lobbyV2Sprite`): seçili persona olmayan sırada durur (soldan sağa a, b). */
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
