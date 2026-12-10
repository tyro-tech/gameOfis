import type { HudRegions, Insets, Rect } from './layout';
import { noticeBox } from './notice-strip';

/**
 * Oyun içi bölge haritası (kart F5J, Cenk 2026-12-09: "üstteki barlar, HUD ne nerede duracak; oynanışımı bozmamalı,
 * ekranın ortasına düşmemeli, karakterimi, düşmanı ve yazıları rahatça görebilmeliyim"; docs/ux/layout-system.md
 * "Oyun içi bölge haritası"). Saf: sahne bilmez (birim testli `play-zones.test.ts`); UIScene çip genişliklerini ölçüp
 * buradan yer ister.
 *
 * Üç bölge (HUD v2):
 * - ÜST BANT: oyuncu kümesi (can, SV, terfi) + saat/mola; dikeyde kimliğin hemen altında DURUM SATIRI (küçük
 *   gün/lanet/gündem çipleri solda, bilet sağda), altında boss çubuğu (yalnız boss ayaktayken), altında bildirim
 *   şeridi (geçici). Yatayda (PC) aynı mantık kenarlarda: kimlik + çip yığını sol sütun, boss + bildirim üst orta,
 *   saat/bilet/mola sağ üst.
 * - ORTA: yalnız oyun (karakter, düşman, mermi, hasar sayısı, karakter üstü balon). Oyun akarken kutu/kart/panel inmez.
 * - ALT %30 (başparmak): hareket; F5L ulti sol alt köşede (Cenk kararı, istisna; joystick ulti alanında başlamaz).
 *   F5S yalnız dokunmatikte görünür joystick tabanı ulti'nin karşı alt köşesinde (`padPlace`).
 */

/** çipler arası boşluk (mantıksal px) */
export const CHIP_GAP = 4;
/** dikey durum satırında çip adının en geniş hâli; uzun ad "…" ile biter (tam metin dokununca şeritte) */
export const ROW_NAME_MAX = 110;
/** üst bandın (kalıcı: HUD + durum satırı + boss çubuğu) sınırı: güvenli alanın bu oranı */
export const BAND_MAX = 0.25;
/** F5L dikey telefon: kalıcı bant (1–3. satır) güvenli alan dışında ekranın bu oranını aşmaz */
export const BAND_MAX_ROW = 0.16;
/**
 * F6O telefon 2. satırı (SV + terfi + bilet şeridi, Cenk 2026-12-10 onayı) bandı ~24 px uzatır: en dolu hâli (iki
 * satır çip, Büyük yazı, 375×667) %16'yı aşar; telefonda sınır bu oran.
 */
export const BAND_MAX_STAT = 0.2;
/** dikeyde bildirim şeridinin (geçici) alt sınırı: ekranın bu oranı */
export const NOTICE_BAND_MAX = 0.4;
/** PC: orta bölgenin yatay payı (kenar sütunları dışarıda) */
export const MID_SIDE = 0.3;

export interface ChipFlow {
  /** gösterilen çiplerin kutuları (sırayla) */
  rects: Rect[];
  /** gizlenen çip sayısı ("+N etki"); 0 ise yok */
  more: number;
  moreRect: Rect | null;
  /** kullanılan satır sayısı (dikey durum satırı alta sarınca 2; sütunda 1) */
  lines: number;
}

/** F6I dikey durum satırı en çok bu kadar satıra sarar (Cenk 2026-12-10 "+2 yazma, hepsi sığsın") */
export const ROW_LINES = 2;

const R = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });

/**
 * Durum satırı (dikey): çipler soldan sağa; sığmayan çip alttaki satıra sarar (F6I: en çok `lines` satır, satır arası
 * `CHIP_GAP`). Son satıra da sığmayanlar "+N" çipinde toplanır (dokununca mola; pratikte 2 satır yeter). Her çipin
 * genişliği satırı aşamaz (UIScene adı `ROW_NAME_MAX`'ta keser).
 */
export function flowRow(
  row: Rect,
  widths: readonly number[],
  moreW: (n: number) => number,
  lines = ROW_LINES,
): ChipFlow {
  const n = widths.length,
    w = widths.map((x) => Math.min(Math.max(0, x), row.w)),
    rects: Rect[] = [],
    L = Math.max(1, lines);
  let i = 0,
    line = 0,
    x = row.x;
  const y = () => row.y + line * (row.h + CHIP_GAP),
    end = row.x + row.w;
  while (i < n) {
    const last = line === L - 1,
      rest = n - i - 1,
      need = w[i] + (last && rest > 0 && !fitsAll(w.slice(i), x, end) ? CHIP_GAP + moreW(rest) : 0);
    if (x + need <= end) {
      rects.push(R(x, y(), w[i], row.h));
      x += w[i] + CHIP_GAP;
      i++;
    } else if (!last) {
      line++;
      x = row.x;
    } else break;
  }
  const more = n - i;
  return {
    rects,
    more,
    moreRect: more ? R(x, y(), Math.min(moreW(more), end - x), row.h) : null,
    lines: n ? line + 1 : 0,
  };
}
/** kalan çiplerin hepsi bu satıra sığar mı */
const fitsAll = (w: readonly number[], x: number, end: number) =>
  x + w.reduce((a, b) => a + b, 0) + Math.max(0, w.length - 1) * CHIP_GAP <= end;

/** Sol sütun (yatay/PC): yukarıdan aşağı hepsi (F6I: "+N etki" satırı yok; çipler kompakt, hepsi sığar). */
export function flowColumn(
  col: Rect,
  widths: readonly number[],
  h: number,
  _moreW?: (n: number) => number,
): ChipFlow {
  const step = h + CHIP_GAP,
    rects = widths.map((w, i) => R(col.x, col.y + i * step, Math.min(w, col.w), h));
  return { rects, more: 0, moreRect: null, lines: rects.length ? 1 : 0 };
}

export interface ZoneIn {
  W: number;
  H: number;
  hud: HudRegions;
  safe: Insets;
  /** çiplerin ölçülmüş genişlikleri (sırayla), satır/sütun yüksekliği ve "+N" çipinin genişliği */
  chipW: readonly number[];
  chipH: number;
  moreW: (n: number) => number;
  /** bildirim şeridinin yüksekliği (yoksa 0) */
  noticeH?: number;
  /** oyuncunun ekrandaki y'si (mantıksal px); bilinmiyorsa ekran ortası */
  playerY?: number;
}

export interface Zones {
  chips: ChipFlow;
  /** kalıcı üst bandın alt kenarı (HUD, durum satırı/çip yığını; F6I boss çubuğu dünyada, bantta değil) */
  band: number;
  /** bandın sınırı (güvenli alanın `BAND_MAX` oranı) */
  bandMax: number;
  /** bildirim şeridinin kutusu (noticeH > 0 ise) */
  notice: Rect | null;
  /** orta oyun alanı: HUD kutusu/kartı girmez (ulti sol kenar sütununda, istisna) */
  mid: Rect;
  /** başparmak bölgesi (alt %30) */
  thumb: Rect;
  /** üst bandın adlı öğeleri (çakışma denetimi) */
  top: [string, Rect][];
}

const bottom = (r: Rect) => r.y + r.h;
/** a tümüyle b'nin içinde mi */
export const inside = (a: Rect, b: Rect) =>
  a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;

/** Bölge haritası (saf). Yalnız HUD v2 (`hud.v2`); eski HUD'da null. */
export function playZones(i: ZoneIn): Zones | null {
  const { W, H, hud, safe } = i,
    v = hud.v2;
  if (!v) return null;
  // F6I: boss çubuğu dünyada (boss'un üstünde); dikey durum satırı kaymaz, en çok iki satıra sarar
  const chips =
    v.chipMode === 'row'
      ? flowRow(hud.chips, i.chipW, i.moreW)
      : flowColumn(hud.chips, i.chipW, i.chipH, i.moreW);
  const top: [string, Rect][] = [
    ['kimlik', hud.identity],
    ['saat', hud.clock],
    ['mola', hud.pause],
  ];
  // F5V: dikey bantta bilet kimlik kümesinin içinde (SV + terfi ile birleşik şerit); ayrı öğe değil
  if (!inside(hud.ticket, hud.identity)) top.push(['bilet', hud.ticket]);
  // F6O: telefonda SV + terfi 2. satırda (kimliğin altında, tam genişlik)
  if (!inside(hud.xp, hud.identity)) top.push(['terfi', hud.xp]);
  if (hud.esc) top.push(['esc', hud.esc]);
  chips.rects.forEach((r, k) => top.push([`çip${k}`, r]));
  if (chips.moreRect) top.push(['çip+', chips.moreRect]);
  const nh = i.noticeH ?? 0;
  let notice: Rect | null = null;
  if (nh > 0) {
    const nb = noticeBox({
      W,
      H,
      hud,
      bossOn: false,
      chipsOn: chips.rects.length + (chips.moreRect ? 1 : 0) > 0,
      chipLines: chips.lines,
      hudBottom: bottom(hud.identity),
      playerY: i.playerY ?? H / 2,
    });
    notice = R(nb.x, nb.y, nb.w, nh);
    top.push(['bildirim', notice]);
  }
  // kalıcı bant: dikeyde tüm genişlik (kimlik, durum satırı); yatayda orta sütundaki öğeler (boss) + üst
  // kümeler; sol sütun çip yığını kenarda kalır (orta serbest)
  const row = v.chipMode === 'row',
    persist = top.filter(([n]) => n !== 'bildirim').map(([, r]) => r),
    band = Math.max(...persist.filter((r) => row || r.y < bottom(hud.identity)).map(bottom)),
    bandMax = Math.floor(
      safe.t + (v.stat ? BAND_MAX_STAT : row ? BAND_MAX_ROW : BAND_MAX) * (H - safe.t - safe.b),
    ),
    midTop = Math.max(band, notice ? bottom(notice) : 0),
    side = row ? 0 : Math.round(W * MID_SIDE),
    mid = R(side, midTop, W - 2 * side, Math.max(0, v.thumb.y - midTop));
  return { chips, band, bandMax, notice, mid, thumb: v.thumb, top };
}

/**
 * F5S görünür joystick (Cenk 2026-12-10: "sağ altta parmakla joystick gibi… premium yuvarlak"; yalnız dokunmatik).
 * Mantıksal px: taban çapı `d` (32 sanat pikseli × `art`), topuz `knob`, topuzun en çok kayması `travel`, güvenli alan
 * içindeki kenar payı `inset` (ulti ile aynı), `grab`: tabanın çevresinde dokunuşu yakalayan pay.
 */
export const PAD = { d: 128, knob: 56, travel: 36, inset: 16, grab: 12, art: 4 } as const;

export interface PadPlace {
  /** dinlenme merkezi */
  cx: number;
  cy: number;
  /** taban yarıçapı */
  r: number;
  /** tabanın kutusu (çakışma denetimi) */
  rect: Rect;
  /** dokunuşu tabana bağlayan bölge: tabanın çevresi + ekran köşesine kadar ("sağ alt bölge") */
  zone: Rect;
}

/**
 * Joystick tabanının yeri: ulti'nin karşı alt köşesi (ulti solda → sağ alt; Ayarlar "Ulti: Sağ" → sol alt), güvenli
 * alanın `inset` içinde. Saf (birim testli).
 */
export function padPlace(W: number, H: number, safe: Insets, ultiSide: 'L' | 'R'): PadPlace {
  const r = PAD.d / 2,
    right = ultiSide !== 'R',
    cx = right ? Math.floor(W - safe.r - PAD.inset - r) : Math.ceil(safe.l + PAD.inset + r),
    cy = Math.floor(H - safe.b - PAD.inset - r),
    g = r + PAD.grab,
    zx = right ? cx - g : 0,
    zy = cy - g;
  return {
    cx,
    cy,
    r,
    rect: R(cx - r, cy - r, PAD.d, PAD.d),
    zone: R(zx, zy, right ? W - zx : cx + g, H - zy),
  };
}

/** (x, y) tabanın bölgesinde mi (mantıksal px) */
export const inPad = (p: Pick<PadPlace, 'zone'>, x: number, y: number) =>
  x >= p.zone.x && x <= p.zone.x + p.zone.w && y >= p.zone.y && y <= p.zone.y + p.zone.h;
