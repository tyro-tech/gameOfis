/**
 * Sahneli karakter seçiminin yerleşimi (docs/ux/layout-system.md §6.1; Cenk 2026-12-24 "Telefon A"). Saf: ekran ölçüsü →
 * kutular, figürün ölçeği ve yeri (Vitest `stage-place.test.ts`). Birim mantıksal px; `a` = bir çizim pikselinin mantıksal
 * boyu, `a × uiK` her zaman tam sayı (piksel bozulmaz).
 *
 * - `tall` (dikey): solda dar cam pano, sağda figür; altta tam genişlik BAŞLA, onun altında Vaka / Özlük / Sicil.
 * - `wide` (yatay telefon, PC): pano solda, BAŞLA panonun içinde, küçük düğmeler sağ üstte.
 * - Figür sığmıyorsa ölçek küçülmez, ayakları BAŞLA'nın (yatayda ekranın) altında kalır; dizden yukarısı kesilecekse
 *   (`KNEE`) bir küçük tam sayı ölçeğe iner. Bütün karakterler aynı zeminde, aynı ölçekte.
 */
import type { Rect } from './layout';
import type { MoveCell } from './stage-move';

/** `assets/stage.json who[id]` (npm run game:stage) */
export interface StageCell {
  n: number;
  /** kare boyu (çizim pikseli) ve karenin içinde [eksen sütunu, taban satırı] */
  w: number;
  h: number;
  foot: [number, number];
  /** eksenin telefon A'daki sütunu (402 geniş) */
  cx: number;
  rim: string;
  /** `stage-sil.png` içindeki yarım boy siluet: x, y, w, h */
  sil: [number, number, number, number];
  /** imza hareketi (`stage-<id>-move.png`); yoksa yalnız bekleyiş */
  move?: MoveCell;
}
export interface StageData {
  hash: string;
  who: Record<string, StageCell>;
}

/** görünen boy bu oranın altına inerse ölçek küçülür (diz ≈ 0,73) */
export const KNEE = { tall: 0.75, wide: 0.85 } as const;
/** en uzun figür (çizim pikseli): kayıt yokken varsayılan */
export const TALLEST = 582;
/** kadro ızgarası: 11 yüz + Ayrıntı gözü */
export const CELLS = 12;

export interface StageIn {
  W: number;
  H: number;
  /** cihaz pikseli / mantıksal px */
  k: number;
  safe: { top: number; bottom: number; left: number; right: number };
  touch: boolean;
  wide: boolean;
  /** en uzun figürün boyu (çizim pikseli) */
  tallest?: number;
  /** BAŞLA'nın sağında kat düğmesi (Survivor mekân seçimi) */
  venue?: boolean;
}
export interface StagePlace {
  wide: boolean;
  panel: Rect;
  /** panonun iç payı: metin sütunu panel.x + pad … */
  pad: number;
  /** yüz ızgarası: `cols` sütun, kare kenarı, aralık, sol üst ve boy */
  faces: Rect & { cols: number; size: number; gap: number };
  /** metin bloğunun yeri (ızgaranın üstü) */
  text: Rect;
  start: Rect;
  /** kat düğmesi: BAŞLA satırının sağ ucu (`start` o kadar daralır); yoksa null */
  venue: Rect | null;
  /** Vaka / Özlük / Sicil satırı (kutular eşit bölünür) */
  row: Rect;
  gear: Rect;
  /** çizim pikselinin mantıksal boyu; figürün ekseni ve tabanı */
  a: number;
  cx: number;
  floor: number;
  /** figürün görünen alt sınırı */
  bottom: number;
  /** figürün üstünde sayaç satırına yer var mı */
  head: boolean;
}

/** BAŞLA satırını böler: solda geniş BAŞLA, sağda `w` enli kat düğmesi */
const split = (r: Rect, w: number, gap: number, on?: boolean): Pick<StagePlace, 'start' | 'venue'> =>
  on
    ? { start: { ...r, w: r.w - w - gap }, venue: { x: Math.round(r.x + r.w - w), y: r.y, w, h: r.h } }
    : { start: r, venue: null };

export function stagePlace(o: StageIn): StagePlace {
  const { W, H, k, safe, touch } = o,
    T = o.tallest ?? TALLEST;
  /** en büyük tam sayı cihaz ölçeği: `room` yükseklikte figürün en az `min`i, `w` genişlikte gövdesi */
  const scale = (room: number, w: number, min: number) => {
    for (let q = Math.max(1, Math.floor(3 * k)); q > 1; q--) {
      const a = q / k;
      if (room >= T * a * min && 196 * a <= w) return a;
    }
    return 1 / k;
  };
  if (!o.wide) {
    const low = H - safe.top - safe.bottom < 640,
      m = W >= 390 ? 10 : W >= 360 ? 8 : 4,
      rowH = low ? 44 : 46,
      sh = low ? 48 : 58,
      gap = low ? 6 : 9,
      rowY = Math.round(H - Math.max(safe.bottom + 1, 8) - rowH),
      startY = rowY - gap - sh,
      // tablet: pano ve düğmeler genişler, yüzler dört sütun
      big = W >= 520,
      pw = big ? Math.min(264, Math.round(W * 0.42)) : Math.max(152, Math.min(182, Math.round(W * 0.4525))),
      cols = big ? 4 : 3,
      pad = W >= 360 ? 12 : 7,
      fg = W >= 360 ? 4 : 2,
      size = Math.min(big ? 56 : 50, Math.floor((pw - 2 * pad - (cols - 1) * fg) / cols)),
      rows = CELLS / cols,
      py = safe.top + 8 + 44 + (low ? 6 : 12),
      ph = startY - (low ? 6 : 12) - py,
      fh = rows * size + (rows - 1) * fg,
      fw = cols * size + (cols - 1) * fg,
      fy = py + ph - (low ? pad : 25) - fh,
      panel = { x: m, y: py, w: pw, h: ph },
      right = m + pw,
      a = scale(startY - safe.top - 6, W - right + 34, KNEE.tall),
      // ayaklar BAŞLA'nın 24 px üstünde; üstte yer yetmiyorsa figür aşağı kayar, ayakları düğmenin arkasında kalır
      floor = Math.max(startY - 24, Math.round(safe.top + 6 + T * a));
    return {
      wide: false,
      panel,
      pad,
      faces: { x: Math.round(m + (pw - fw) / 2), y: fy, w: fw, h: fh, cols, size, gap: fg },
      text: {
        x: m + pad,
        y: py + (low ? 10 : 16),
        w: pw - 2 * pad,
        h: fy - (low ? 6 : 14) - py - (low ? 10 : 16),
      },
      ...split(
        { x: m, y: startY, w: W - 2 * m, h: sh },
        big ? 120 : W >= 360 ? 92 : 80,
        low ? 6 : 8,
        o.venue,
      ),
      row: { x: m, y: rowY, w: W - 2 * m, h: rowH },
      gear: { x: W - 12 - 44, y: safe.top + 8, w: 44, h: 44 },
      a,
      cx: Math.round(right + 92 * a),
      floor,
      bottom: startY,
      head: floor - T * a >= safe.top + 8 + 16,
    };
  }
  const phone = touch && H < 480,
    mx = 12, // Geri düğmesiyle aynı hiza (ui/back-box.ts)
    pad = phone ? 12 : 14,
    cols = 6,
    fg = phone ? 3 : 4,
    // parmakta yüz ≥ 44; farede panoyla büyür
    pw = phone
      ? 2 * pad + cols * 44 + (cols - 1) * fg
      : Math.max(touch ? 324 : 310, Math.min(380, Math.round(W * 0.25))),
    size = Math.min(56, Math.floor((pw - 2 * pad - (cols - 1) * fg) / cols)),
    fh = 2 * size + fg,
    fw = cols * size + (cols - 1) * fg,
    x = safe.left + mx,
    bh = touch ? 44 : 32,
    ty = safe.top + 8 + 22 - bh / 2,
    py = safe.top + 8 + 44 + (phone ? 6 : 10),
    foot = Math.max(phone ? 6 : 24, safe.bottom + 2),
    ph = Math.min(H - foot - py, Math.max(460, Math.min(540, Math.round(H * 0.7)))),
    sh = phone ? 44 : 49,
    startY = py + ph - (phone ? 10 : 18) - sh,
    fy = startY - (phone ? 8 : 16) - fh,
    right = x + pw,
    // figür ekranın altına iner: üstte 4 px pay
    a = scale(H - 4, W - safe.right - right, KNEE.wide),
    floor = Math.max(H - Math.max(17, Math.round((H - 600) * 0.2)), Math.round(4 + T * a)),
    gw = 32 + 12;
  // sağ üstteki satır: üç düğme + dişli
  const rw = Math.min(3 * (phone ? 78 : 88) + 2 * 4, W - safe.right - mx - gw - 6 - (right + 8)),
    rx = W - safe.right - mx - gw - 6 - rw,
    // baş düğmelerin hizasına çıkıyorsa figür sola kayar (saç ve kulaklık düğmenin altında kalmasın)
    mid = Math.round(right + (W - safe.right - right) * 0.444),
    clear = Math.round(rx - 58 * a - 4),
    cx = floor - T * a < ty + bh + 4 ? Math.max(Math.round(right + 96 * a), Math.min(mid, clear)) : mid;
  return {
    wide: true,
    panel: { x, y: py, w: pw, h: ph },
    pad,
    faces: { x: Math.round(x + (pw - fw) / 2), y: fy, w: fw, h: fh, cols, size, gap: fg },
    text: {
      x: x + pad,
      y: py + (phone ? 8 : 15),
      w: pw - 2 * pad,
      h: fy - (phone ? 6 : 12) - py - (phone ? 8 : 15),
    },
    ...split({ x: x + pad - 2, y: startY, w: pw - 2 * pad + 6, h: sh }, 84, 4, o.venue),
    row: { x: rx, y: ty, w: rw, h: bh },
    gear: { x: W - safe.right - mx - gw, y: ty, w: gw, h: bh },
    a,
    cx,
    floor,
    bottom: H,
    head: false,
  };
}

/** Karakterin ekseni: kayıttaki sütun (402'lik telefonda), figür ekranın sağından taşmasın, panonun altına az girsin. */
export function stageCx(p: StagePlace, c: Pick<StageCell, 'w' | 'foot' | 'cx'>, W: number): number {
  const base = p.wide ? p.cx : p.cx + (c.cx - 284) * p.a,
    lo = p.panel.x + p.panel.w - (p.wide ? 0 : 8) + c.foot[0] * p.a,
    hi = W - 3 - (c.w - c.foot[0]) * p.a;
  // ikisi birden olmuyorsa sol kenar (yüz ve eldeki eşya) önce gelir, sağdan dirsek kesilir
  return Math.round(Math.max(lo, Math.min(hi, base)));
}
