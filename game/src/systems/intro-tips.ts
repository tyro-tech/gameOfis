import { BOSS_ATK } from '../data';
import { attacksOf, type BossAtkData } from './boss-attacks';
import { F2_HINT_IDS, HINT_IDS, hintSeen, type HintId } from './hints';
import {
  VS_K_MIN,
  VS_SPIKE,
  overlap,
  vsBand,
  vsFrame,
  vsLayout,
  type Rect,
  type VsIn,
  type VsLayout,
} from '../ui/vs-layout';

/**
 * T21 düzeltme turu (CEO 2026-12-17): boss'a ait ilk-kez ipuçları (`bossmod` gündem maddesi, saldırı `tip`'i:
 * `bossRing`, `kepce`) dövüş sırasında toast olarak çıkmaz (boss varken bildirim yok), dövüş sonrasına da kalmaz
 * (anlamı kalmaz): boss'un ilk karşılaşmasında giriş kartına (VS) iliştirilir ve görüldü sayılır. Saf: sahne bilmez;
 * UIScene `showBossIntro` metni plakaya yazar, kayda bayrağı düşer.
 */

/** giriş kartına en çok bu kadar ipucu satırı (plaka büyüyüp kartın ipucu satırını itmesin) */
export const INTRO_TIP_MAX = 2;
/** ipucu puntosu: PC, telefon, alt sınır (okunur metin tabanı 12) */
export const INTRO_TIP_PX = { pc: 15, phone: 13, min: 12 } as const;
/** kahraman balonu → gündem plakası → ipucu arası dikey pay (balon dikeninden sonra) */
export const INTRO_STACK_GAP = 8;
/** gündem plakasının ekran kenarına payı (telefonda balon hizası: sol 14, sağ 14) */
export const INTRO_EDGE = 14;

const KNOWN: readonly string[] = [...HINT_IDS, ...F2_HINT_IDS];

/** Bu boss'un etkin saldırılarındaki ilk-kez ipuçları (veri sırasıyla, tekrarsız; bilinmeyen kimlik atlanır). */
export function bossAtkTips(type: string, data: BossAtkData = BOSS_ATK): HintId[] {
  const out: HintId[] = [];
  for (const d of attacksOf(data, type, data.v2)) {
    const id = d.tip;
    if (id && KNOWN.includes(id) && !out.includes(id as HintId)) out.push(id as HintId);
  }
  return out;
}

/**
 * Giriş kartına iliştirilecek ipuçları: önce saldırı ipuçları, gündem maddesi varsa sonra `bossmod`; görülmüşler ve
 * kısa VS'de (2. karşılaşmadan sonra) hiçbiri; en çok `INTRO_TIP_MAX`.
 */
export function introTips(
  o: { type: string; mod: boolean; short?: boolean; seen?: readonly string[] },
  data: BossAtkData = BOSS_ATK,
): HintId[] {
  if (o.short) return [];
  // önce saldırı ipucu (hayatta kalma), sonra gündem maddesi; dar kartta baştakiler sığar
  const ids: HintId[] = [...bossAtkTips(o.type, data), ...(o.mod ? (['bossmod'] as const) : [])];
  return ids.filter((id) => !hintSeen(o.seen, id)).slice(0, INTRO_TIP_MAX);
}

/** İpucu bloğunun yeri: boss sütununda, ayırıcı şeridin üstünde (`col`) ya da kahraman balonu + gündem plakasının
 * altında (`below`). */
export interface IntroTipBox extends Rect {
  at: 'col' | 'below';
  /** punto (≥ `INTRO_TIP_PX.min`) */
  px: number;
}
export interface IntroFit {
  /** son yerleşim (ipucu alta indiyse kahraman yığını için yer ayrılmış hâli) */
  L: VsLayout;
  /** kahraman balonunun çizilecek kutusu (yükseklik gerçek balon; sıkışık ekranda `L.heroBub`'dan yukarıda) */
  heroBub: Rect & { tip: { x: number; y: number } };
  /** kahraman ad bloğunun alt sınırı (sıkışık ekranda balonun üstü; yoksa null = `L.heroCol`) */
  heroColBottom: number | null;
  /** gündem plakası (sol üst + genişlik + yükseklik; ekranın içinde) */
  plate: Rect | null;
  tips: IntroTipBox | null;
  /** kahraman tarafı yığınının alt kenarı (balon, plaka, alttaki ipucu; "Dokun" satırı denetimi) */
  low: number;
}

/** Kahraman büstünün kutusu (rim konturu bir büst pikseli dışarı taşar) */
export const heroBox = (L: VsLayout): Rect => ({
  x: L.hero.x - L.sc,
  y: L.hero.y - L.sc,
  w: L.bw + 2 * L.sc,
  h: L.bh + 2 * L.sc,
});

/**
 * T22/T23 (CEO 2026-12-17): VS kartında gündem plakası ve ilk-kez ipuçları her ekranda sığar (320×568 dahil) ve hiçbir
 * şeyin üstüne binmez: ipucu ayırıcı şeride (şimşek + parıltı + dallar, `vsBand`) ve kahraman büstüne değmez. Saf:
 * metin ölçümü çağırandan (`tipsH`, `plate`), yerleşim `vsLayout`. İlk uyan seçilir:
 * 1. İpucu boss sütununda: ad bloğunun altından ayırıcı şeridin üstüne dek (sütun genişliğinde satır kırar; punto önce
 *    kendi, sonra 12). Gündem plakası telefonda kahraman balonunun altında, genişliği güvenli alanın içinde
 *    (`INTRO_EDGE`); yığının boyu `vsLayout`'a kahraman balonu boyu olarak verilir: yer yoksa büst bir basamak küçülür.
 * 2. İpucu yığının altında (plaka genişliğinde, kahraman büstünün altında): önce "Dokun" satırının üstünde, sonra
 *    ekranın içinde.
 * 3. Telefonda aynısı, büst ölçeği kural tabanının (×3) bir basamak altına inebilir (×2, `VS_K_MIN`; 320×568).
 * 4. Sıkışık (en küçük büstte bile sığmaz): yığın ekranın altına yaslanır, kahraman balonu onun üstüne çıkar, ad bloğu
 *    balonun üstünde kalır (`heroColBottom`; çağıran puntoyu küçültür); ipucu yığında. İpucu her zaman gösterilir
 *    (sonraki karşılaşmaya kalmaz), punto 12'nin altına inmez, ayırıcıyı hiçbir adımda geçmez.
 * PC'de yerleşim şişirilmez (yer bol): sütuna sığmayan ipucu plakanın (yoksa plaka yuvasının) altına iner.
 */
export function introFit(
  inp: VsIn,
  o: {
    sayH: number;
    repH: number;
    /** gündem plakasını `w` genişliğinde kurup yüksekliğini verir (yoksa null) */
    plate: ((w: number) => number) | null;
    /** ipucu varsa: boss sütununda ipucunun başlayacağı y (ad plakası + oyuncu ipucu altı) */
    colTop: (L: VsLayout) => number;
    /** ipucu bloğunun `w` genişliğinde, `px` puntoda yüksekliği (ipucu yoksa null) */
    tipsH: ((w: number, px: number) => number) | null;
  },
): IntroFit {
  const W = fin(inp.W, 1),
    H = fin(inp.H, 1),
    sl = fin(inp.safe.left, 0),
    sr = fin(inp.safe.right, 0),
    sb = fin(inp.safe.bottom, 0),
    repH = Math.max(0, fin(o.repH, 0)),
    f = vsFrame(inp),
    phone = f.mode === 'phone',
    pxs = [phone ? INTRO_TIP_PX.phone : INTRO_TIP_PX.pc, INTRO_TIP_PX.min],
    G = INTRO_STACK_GAP,
    scr = H - sb - 4; // yığının (plaka, alttaki ipucu) inebileceği en alt
  const clampW = (x: number, w: number) =>
    Math.max(1, Math.min(w, W - sr - INTRO_EDGE - x, W - sl - 2 * INTRO_EDGE));
  const L0 = vsLayout(inp, o.sayH, repH);
  const plateW = clampW(L0.plate.x, phone ? f.heroBubW : L0.plate.w),
    plateH = o.plate ? Math.max(0, fin(o.plate(plateW), 0)) : 0;
  const tipsH = (w: number, px: number) => (o.tipsH ? Math.max(0, fin(o.tipsH(w, px), 0)) : 0);
  /** telefonda kahraman yığını (balon + diken + pay → plaka → alttaki ipucu) için yer ayrılmış yerleşim; `minK`: büst
   * en çok bu basamağa dek küçülür */
  const stackL = (extra: number, minK?: number) => {
    if (!phone || extra <= 0) return minK == null ? L0 : vsLayout(inp, o.sayH, repH, minK);
    // vsLayout balonun altına diken payı ekler: yığının alt kenarı = heroBubY + hB + VS_SPIKE
    return vsLayout(inp, o.sayH, repH > 0 ? repH + G + extra : Math.max(1, extra - VS_SPIKE), minK);
  };
  /** `bubY`: kahraman balonunun üstü (sıkışık kipte yukarı alınmış) */
  const build = (
    L: VsLayout,
    tips: { h: number; px: number; at: 'col' | 'below'; y?: number } | null,
    bubY = L.heroBub.y,
    colBottom: number | null = null,
  ): IntroFit => {
    const y0 = phone ? bubY + (repH > 0 ? repH + VS_SPIKE + G : 0) : L.plate.y,
      plate = plateH > 0 ? { x: L.plate.x, y: Math.round(y0), w: plateW, h: plateH } : null;
    let low = phone && repH > 0 ? bubY + repH + VS_SPIKE : 0;
    if (plate) low = Math.max(low, plate.y + plate.h);
    let box: IntroTipBox | null = null;
    if (tips?.at === 'col')
      box = {
        at: 'col',
        x: phone ? L.bossCol.x : L.bossBub.x,
        y: tips.y ?? 0,
        w: phone ? L.bossCol.w : L.bossBub.w,
        h: tips.h,
        px: tips.px,
      };
    else if (tips) {
      const y = plate ? plate.y + plate.h + G : Math.round(y0);
      box = { at: 'below', x: L.plate.x, y, w: plateW, h: tips.h, px: tips.px };
      low = Math.max(low, y + tips.h);
    }
    const dy = bubY - L.heroBub.y;
    return {
      L,
      heroBub: {
        x: L.heroBub.x,
        y: bubY,
        w: L.heroBub.w,
        h: repH,
        tip: { x: L.heroBub.tip.x, y: L.heroBub.tip.y + Math.min(0, dy) },
      },
      heroColBottom: colBottom,
      plate,
      tips: box,
      low,
    };
  };
  const L1 = stackL(plateH);
  /** yığın sınırın içinde; alttaki ipucu kahraman büstüne değmez */
  const ok = (fit: IntroFit, limit = scr) =>
    fit.low <= limit && !(fit.tips?.at === 'below' && overlap(fit.tips, heroBox(fit.L)));
  /** boss sütununda ipucu: ad bloğunun altından ayırıcı şeridin (ve kahraman büstünün) üstüne dek */
  const inCol = (L: VsLayout) => {
    const y = Math.round(fin(o.colTop(L), Infinity)),
      x = phone ? L.bossCol.x : L.bossBub.x,
      w = phone ? L.bossCol.w : L.bossBub.w,
      hb = heroBox(L),
      bottom = Math.min(
        L.bossCol.bottom,
        Math.floor(vsBand(L, x, x + w).top),
        hb.x < x + w && x < hb.x + hb.w ? hb.y : Infinity,
      );
    for (const px of pxs) {
      const h = tipsH(w, px);
      if (y + h <= bottom) return { h, px, at: 'col' as const, y };
    }
    return null;
  };
  /** yığının altı: önce "Dokun" satırının üstünde, sonra ekranın içinde (satır gizlenir) */
  const below = (minK?: number) => {
    for (const lim of ['hint', 'scr'] as const)
      for (const px of pxs) {
        const h = tipsH(plateW, px),
          L = stackL(plateH > 0 ? plateH + G + h : h, minK),
          fit = build(L, { h, px, at: 'below' });
        if (ok(fit, lim === 'hint' ? L.hintTop - 4 : scr)) return fit;
      }
    return null;
  };
  if (!o.tipsH) {
    const fit = build(L1, null);
    if (ok(fit) || !phone) return fit;
    return tight(false);
  }
  // 1) boss sütunu
  const c1 = inCol(L1);
  if (c1) {
    const fit = build(L1, c1);
    if (ok(fit) || !phone) return fit;
  }
  // 2) yığının altı
  const b2 = below();
  if (b2) return b2;
  if (!phone) {
    const h = tipsH(plateW, INTRO_TIP_PX.min);
    return build(L0, { h, px: INTRO_TIP_PX.min, at: 'below' });
  }
  // 3) büst bir basamak küçük (×2), ipucu yığının altında
  const b3 = below(VS_K_MIN);
  if (b3) return b3;
  // 4) sıkışık: ipucu yığında, en küçük büst ve puntoda
  return tight(true);

  /** yığın ekranın altına yaslanır, kahraman balonu üstüne çıkar */
  function tight(withTips: boolean): IntroFit {
    const px = INTRO_TIP_PX.min,
      th = withTips ? tipsH(plateW, px) : 0,
      stack = plateH + (th > 0 ? (plateH > 0 ? G : 0) + th : 0),
      L = withTips ? stackL(stack, VS_K_MIN) : L1,
      top = scr - stack,
      // plaka ekranın içinde kalır (kesin); balon gerekirse çeneye biner
      bubY = Math.min(L.heroBub.y, Math.round(repH > 0 ? top - G - VS_SPIKE - repH : top)),
      tips = withTips ? { h: th, px, at: 'below' as const } : null;
    // ad bloğu balonun kuyruğunun üstünde kalsın (yalnız balon yukarı çıktıysa)
    const colBottom = bubY < L.heroBub.y ? bubY - VS_SPIKE - 6 : null;
    return build(L, tips, bubY, colBottom);
  }
}

const fin = (v: number, d: number) => (Number.isFinite(v) ? v : d);
