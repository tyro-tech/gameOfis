import { BOSS_ATK } from '../data';
import { attacksOf, type BossAtkData } from './boss-attacks';
import { F2_HINT_IDS, HINT_IDS, hintSeen, type HintId } from './hints';
import {
  VS_K_MIN,
  VS_SPIKE,
  bubBox,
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
 * `bossRing`, `kepce`, `bedoLaser`) dövüş sırasında toast olarak çıkmaz (boss varken bildirim yok), dövüş sonrasına da kalmaz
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
/** oyuncu ipucu (gri) ile boss ipuçları (sarı) arası dikey pay (sütunda da altta da) */
export const INTRO_LEAD_GAP = 6;
export interface IntroFit {
  /** son yerleşim (ipucu alta indiyse kahraman yığını için yer ayrılmış hâli) */
  L: VsLayout;
  /** kahraman balonunun çizilecek kutusu (yükseklik gerçek balon; sıkışık ekranda `L.heroBub`'dan yukarıda) */
  heroBub: Rect & { tip: { x: number; y: number } };
  /** kahraman ad bloğunun alt sınırı (sıkışık ekranda balonun üstü; yoksa null = `L.heroCol`) */
  heroColBottom: number | null;
  /** gündem plakası (sol üst + genişlik + yükseklik; ekranın içinde) */
  plate: Rect | null;
  /** T24: oyuncu ipucu (gri satır, söz sonrası; "Kuyruğu kes, şefi vur.") */
  lead: IntroTipBox | null;
  /** boss ipuçları (sarı); altta ise oyuncu ipucunun altında */
  tips: IntroTipBox | null;
  /** kahraman tarafı yığınının alt kenarı (balon, plaka, alttaki ipucu; "Dokun" satırı denetimi) */
  low: number;
  /** PC, dar sütun: gündem plakası kahramanın ad plakasının yerinde (ad balonun etiketinde) */
  noHeroPlate?: boolean;
}

/** Kahraman büstünün ya da büyük figürün kutusu (rim konturu bir büst pikseli dışarı taşar) */
export const heroBox = (L: VsLayout): Rect => {
  const b = L.heroFig?.box ?? { ...L.hero, w: L.bw, h: L.bh },
    p = L.heroFig?.sc ?? L.sc;
  return { x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p };
};

/**
 * Büyük figürün çizilebileceği en alt satır: altta duran ipucu figürün eteğine biniyorsa (320×568, kahramanın lafı yok)
 * figür onun üstünde biter. PC'de ipucu figürün sağındadır, figürü kesmez (2026-12-22: 1440×900'de figür görünmüyordu).
 */
export function figLow(fit: Pick<IntroFit, 'L' | 'lead' | 'tips'>): number {
  const hb = heroBox(fit.L);
  return Math.min(
    ...[fit.lead, fit.tips].map((b) =>
      b?.at === 'below' && b.x < hb.x + hb.w && hb.x < b.x + b.w ? b.y - 6 : Infinity,
    ),
  );
}

/**
 * Telefonda büyük figürün ad plakası (`h` boyunda): kahraman yığınının (balon, gündem, ipucu) altında, solda; figürün
 * elindeki eşyayı örtmez (Cenk 2026-12-22). Ekranın içinde yer yoksa null: ad zaten balonun etiketinde.
 */
export function heroPlateY(inp: VsIn, fit: IntroFit, h: number): number | null {
  const hb = heroBox(fit.L),
    y = Math.round(Math.max(fit.low, fit.heroBub.h > 0 ? 0 : hb.y + hb.h) + 4);
  return y + h <= fin(inp.H, 1) - fin(inp.safe.bottom, 0) - 4 ? y : null;
}

/** yerleşimdeki iki metin bloğu: oyuncu ipucu (gri) ve boss ipuçları (sarı) */
type Part = 'lead' | 'tips';

/**
 * T22/T23/T24 (CEO 2026-12-17): VS kartında oyuncu ipucu (gri), gündem plakası ve ilk-kez boss ipuçları (sarı) her
 * ekranda sığar (320×568 dahil), hepsi gösterilir, punto 12'nin altına inmez ve hiçbir şeyin üstüne binmez: ayırıcı şeride
 * (şimşek + parıltı + dallar, `vsBand`) ve kahraman büstüne değmez. Saf: metin ölçümü çağırandan (`leadH`, `tipsH`,
 * `plate`), yerleşim `vsLayout`. Sıra: önce gri, sonra sarı (sütunda da altta da). İlk uyan seçilir:
 * 1. İkisi boss sütununda: ad bloğunun altından ayırıcı şeridin üstüne dek (sütun genişliğinde satır kırar; punto önce
 *    kendi, sonra 12). Gündem plakası telefonda kahraman balonunun altında, genişliği güvenli alanın içinde
 *    (`INTRO_EDGE`); yığının boyu `vsLayout`'a kahraman balonu boyu olarak verilir: yer yoksa büst bir basamak küçülür.
 * 2. Gri sütunda, sarı yığının altında (plaka genişliğinde, kahraman büstünün altında).
 * 3. İkisi yığının altında (T24; 320'de gri sütuna sığmaz): önce gri, sonra sarı. Alt sınır önce "Dokun" satırının
 *    üstü, sonra ekranın içi.
 * 4. Telefonda 1–3 büst ölçeği kural tabanının (×3) bir basamak altında (×2, `VS_K_MIN`).
 * 5. Sıkışık (en küçük büstte bile sığmaz): yığın ekranın altına yaslanır, kahraman balonu onun üstüne çıkar, ad bloğu
 *    balonun üstünde kalır (`heroColBottom`; çağıran puntoyu küçültür); ikisi yığında, 12 puntoda.
 * PC'de yerleşim şişirilmez (yer bol): sütuna sığmayan blok plakanın (yoksa plaka yuvasının) altına iner.
 */
export function introFit(
  inp: VsIn,
  o: {
    sayH: number;
    repH: number;
    /** gündem plakasını `w` genişliğinde kurup yüksekliğini verir (yoksa null) */
    plate: ((w: number) => number) | null;
    /** boss sütununda ipucu bloğunun başlayacağı y (ad plakası + alt yazının altı) */
    colTop: (L: VsLayout) => number;
    /** PC: boss balonunun ve ad plakasının solunda boş kalan köşe (altı ayırıcı şerit); sütuna sığmayan ipucu buraya */
    colSide?: (L: VsLayout) => { x: number; y: number; w: number } | null;
    /** oyuncu ipucunun `w` genişliğinde, `px` puntoda yüksekliği (yoksa null/verilmez) */
    leadH?: ((w: number, px: number) => number) | null;
    /** boss ipucu bloğunun `w` genişliğinde, `px` puntoda yüksekliği (ipucu yoksa null) */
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
    LG = INTRO_LEAD_GAP,
    scr = H - sb - 4; // yığının (plaka, alttaki ipucu) inebileceği en alt
  const clampW = (x: number, w: number) =>
    Math.max(1, Math.min(w, W - sr - INTRO_EDGE - x, W - sl - 2 * INTRO_EDGE));
  const L0 = vsLayout(inp, o.sayH, repH),
    // PC figürlü yerleşim: plaka kahraman balonunun sağında; sığmıyorsa onun üstünde (ad plakasının yerinde)
    pcFig = !phone && !!inp.fig,
    over = pcFig && L0.plate.w < 180;
  const plateW = over ? Math.min(280, L0.heroCol.w) : clampW(L0.plate.x, phone ? f.heroBubW : L0.plate.w),
    plateH = o.plate ? Math.max(0, fin(o.plate(plateW), 0)) : 0;
  const meas = { lead: o.leadH ?? null, tips: o.tipsH };
  const hOf = (k: Part, w: number, px: number) => {
    const m = meas[k];
    return m ? Math.max(0, fin(m(w, px), 0)) : 0;
  };
  const parts = (['lead', 'tips'] as const).filter((k) => meas[k]);
  /** blokların üst üste boyu (aralarında `LG`) */
  const stackH = (ks: readonly Part[], w: number, px: number) =>
    ks.reduce((h, k, i) => h + (i ? LG : 0) + hOf(k, w, px), 0);
  /** telefonda kahraman yığını (balon + diken + pay → plaka → alttaki ipucu) için yer ayrılmış yerleşim; `minK`: büst
   * en çok bu basamağa dek küçülür */
  const stackL = (extra: number, minK?: number) => {
    if (!phone || extra <= 0) return minK == null ? L0 : vsLayout(inp, o.sayH, repH, minK);
    // vsLayout balonun altına diken payı ekler: yığının alt kenarı = heroBubY + hB + VS_SPIKE
    return vsLayout(inp, o.sayH, repH > 0 ? repH + G + extra : Math.max(1, extra - VS_SPIKE), minK);
  };
  const colOf = (L: VsLayout) => L.tipCol ?? (phone ? L.bossCol : L.bossBub);
  type Placed = Partial<Record<Part, { x: number; w: number; y: number; h: number; px: number }>>;
  /** `bubY`: kahraman balonunun üstü (sıkışık kipte yukarı alınmış); `col`: sütundaki bloklar (y'li), `below`: alttakiler */
  const build = (
    L: VsLayout,
    col: Placed,
    below: { ks: readonly Part[]; px: number },
    bubY = L.heroBub.y,
    colBottom: number | null = null,
  ): IntroFit => {
    const y0 = phone ? bubY + (repH > 0 ? repH + VS_SPIKE + G : 0) : L.plate.y,
      plate = plateH > 0 ? { x: L.plate.x, y: Math.round(y0), w: plateW, h: plateH } : null;
    let low = phone && repH > 0 ? bubY + repH + VS_SPIKE : 0;
    if (plate) low = Math.max(low, plate.y + plate.h);
    const box: Record<Part, IntroTipBox | null> = { lead: null, tips: null };
    for (const k of parts) {
      const c = col[k];
      if (c)
        box[k] = {
          at: 'col',
          ...c,
        };
    }
    let y = plate ? plate.y + plate.h + G : Math.round(y0);
    for (const k of below.ks) {
      const h = hOf(k, plateW, below.px);
      box[k] = { at: 'below', x: L.plate.x, y, w: plateW, h, px: below.px };
      low = Math.max(low, y + h);
      y += h + LG;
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
      lead: box.lead,
      tips: box.tips,
      low,
    };
  };
  /** yığın sınırın içinde; alttaki bloklar kahraman büstüne değmez */
  const ok = (fit: IntroFit, limit = scr) => {
    const hb = heroBox(fit.L);
    return fit.low <= limit && ![fit.lead, fit.tips].some((b) => b?.at === 'below' && overlap(b, hb));
  };
  /** boss sütununda bloklar (sırayla, aynı punto): ad bloğunun altından ayırıcı şeridin (ve kahraman büstünün) üstüne
   * dek; sığmazsa null */
  const inCol = (L: VsLayout, ks: readonly Part[], at?: { x: number; y: number; w: number } | null) => {
    if (!ks.length) return {};
    if (at === null) return null;
    const y = Math.round(fin(at ? at.y : o.colTop(L), Infinity)),
      { x, w } = at ?? colOf(L),
      hb = heroBox(L),
      bottom = Math.min(
        L.bossCol.bottom,
        Math.floor(vsBand(L, x, x + w).top),
        hb.x < x + w && x < hb.x + hb.w ? hb.y : Infinity,
      );
    for (const px of pxs) {
      if (y + stackH(ks, w, px) > bottom) continue;
      const out: Placed = {};
      let yy = y;
      for (const k of ks) {
        const h = hOf(k, w, px);
        out[k] = { x, w, y: yy, h, px };
        yy += h + LG;
      }
      return out;
    }
    return null;
  };
  /** `colKs` sütunda, kalanı yığının altında; alt sınır önce "Dokun" satırının üstü, sonra ekranın içi */
  const attempt = (colKs: readonly Part[], minK?: number): IntroFit | null => {
    const belowKs = parts.filter((k) => !colKs.includes(k));
    if (!belowKs.length) {
      const L = stackL(plateH, minK),
        col = inCol(L, colKs);
      if (!col) return null;
      const fit = build(L, col, { ks: [], px: pxs[0] });
      return ok(fit) || !phone ? fit : null;
    }
    for (const lim of ['hint', 'scr'] as const)
      for (const px of pxs) {
        const h = stackH(belowKs, plateW, px),
          L = stackL(plateH > 0 ? plateH + G + h : h, minK),
          col = inCol(L, colKs);
        if (!col) continue;
        const fit = build(L, col, { ks: belowKs, px });
        if (ok(fit, lim === 'hint' ? L.hintTop - 4 : scr)) return fit;
      }
    return null;
  };
  if (pcFig) {
    // önce plaka balonun üstünde, sonra yanında (balonun altında ipuçlarına yer açılır); sığmayan ipucu çizilmez (görüldü
    // sayılmaz, sonraki karşılaşmada yeniden denenir)
    const tries: Part[][] = [parts, parts.filter((k) => k === 'lead'), parts.filter((k) => k === 'tips'), []],
      sides = [L0, vsLayout({ ...inp, side: true }, o.sayH, repH)];
    let last: IntroFit | null = null;
    for (const colKs of tries)
      for (const L of sides) {
        const col = inCol(L, colKs);
        if (!col) continue;
        const ks = parts.filter((k) => !colKs.includes(k));
        for (const px of pxs) {
          const fit = build(L, col, { ks: over ? [] : ks, px }),
            low = fit.low <= L.hintTop - 2;
          if (over && fit.plate) {
            fit.plate.x = L.heroBub.x;
            fit.plate.y = Math.round((repH > 0 ? L.heroBub.y - 16 : scr) - plateH);
            fit.noHeroPlate = true;
          }
          if ((!ks.length || !over) && low) return fit;
          last ??= build(L, col, { ks: [], px });
          if (last.plate && fit.noHeroPlate) Object.assign(last, { plate: fit.plate, noHeroPlate: true });
        }
      }
    // hepsi sığmadı: düşen ipucu balonun solundaki boş köşeye (Hayro'nun geniş balonu; 1440×900)
    const placed = (f: IntroFit | null) => (f ? [f.lead, f.tips].filter(Boolean).length : 0);
    for (const L of sides)
      for (const sideKs of tries.slice(0, 3)) {
        const rest = parts.filter((k) => !sideKs.includes(k)),
          corner = sideKs.length ? inCol(L, sideKs, o.colSide?.(L) ?? null) : null;
        if (!corner) continue;
        const col = inCol(L, rest) ?? {},
          fit = build(L, { ...col, ...corner }, { ks: [], px: pxs[0] });
        if (fit.low > L.hintTop - 2 || placed(fit) <= placed(last)) continue;
        if (last?.noHeroPlate) Object.assign(fit, { plate: last.plate, noHeroPlate: true });
        last = fit;
      }
    if (last!.plate) last!.plate.y = Math.min(last!.plate.y, Math.round(scr - plateH));
    return last!;
  }
  if (!parts.length) {
    const fit = build(stackL(plateH), {}, { ks: [], px: pxs[0] });
    if (ok(fit) || !phone) return fit;
    return tight(false);
  }
  // sütunda kalanlar: ikisi, yalnız gri, hiçbiri (tekrarsız)
  const splits: Part[][] = [];
  for (const s of [parts, parts.filter((k) => k === 'lead'), []] as Part[][])
    if (!splits.some((x) => x.join() === s.join())) splits.push(s);
  for (const minK of phone ? [undefined, VS_K_MIN] : [undefined])
    for (const s of splits) {
      const fit = attempt(s, minK);
      if (fit) return fit;
    }
  if (!phone) return build(L0, {}, { ks: parts, px: INTRO_TIP_PX.min });
  // sıkışık: hepsi yığında, en küçük büst ve puntoda
  return tight(true);

  /** yığın ekranın altına yaslanır, kahraman balonu üstüne çıkar */
  function tight(withTips: boolean): IntroFit {
    const px = INTRO_TIP_PX.min,
      ks = withTips ? parts : [],
      th = stackH(ks, plateW, px),
      stack = plateH + (th > 0 ? (plateH > 0 ? G : 0) + th : 0),
      L = withTips ? stackL(stack, VS_K_MIN) : stackL(plateH),
      top = scr - stack,
      // plaka ekranın içinde kalır (kesin); balon gerekirse çeneye biner
      bubY = Math.min(L.heroBub.y, Math.round(repH > 0 ? top - G - VS_SPIKE - repH : top));
    // ad bloğu balonun kuyruğunun üstünde kalsın (yalnız balon yukarı çıktıysa)
    const colBottom = bubY < L.heroBub.y ? bubY - VS_SPIKE - 6 : null;
    return build(L, {}, { ks, px }, bubY, colBottom);
  }
}

const fin = (v: number, d: number) => (Number.isFinite(v) ? v : d);

/**
 * T30: VS kartını geçme etiketinin ("Geç ▸ Enter" / "Geç ▸ Dokun", `ui/vs-skip.ts`) kutusu: sağ alt köşe, güvenli alanın
 * `INTRO_EDGE` içinde, eski "Dokun" satırının yüksekliğinde (`L.hint.y`, yerleşim o satırı zaten ayırır). İpuçlarına
 * (gri/sarı), gündem plakasına, iki balona, iki büste ve ayırıcı şeride (`vsBand`) değerse null: çizilmez, kart yine
 * geçilir. `w`, `h`: ölçülen etiket. `repH`: kahraman balonu boyu (yoksa 0). Saf (intro-tips.test).
 */
export function skipHintBox(inp: VsIn, fit: IntroFit, repH: number, w: number, h: number): Rect | null {
  const W = fin(inp.W, 1),
    sr = fin(inp.safe.right, 0),
    L = fit.L,
    bw = Math.max(1, fin(w, 1)),
    bh = Math.max(1, fin(h, 1)),
    box: Rect = {
      x: Math.round(W - sr - INTRO_EDGE - bw),
      y: Math.round(fin(L.hint.y, 0) - bh / 2),
      w: bw,
      h: bh,
    };
  if (box.x < fin(inp.safe.left, 0) + INTRO_EDGE) return null;
  const rects: (Rect | null)[] = [
    fit.plate,
    fit.lead,
    fit.tips,
    repH > 0 ? { ...fit.heroBub, h: repH + VS_SPIKE } : null,
    L.bossBub.h > 0 ? bubBox(L.bossBub) : null,
    heroBox(L),
    { x: L.boss.x - L.sc, y: L.boss.y - L.sc, w: L.bw + 2 * L.sc, h: L.bh + 2 * L.sc },
  ];
  if (rects.some((q) => q && overlap(box, q, 2))) return null;
  const band = vsBand(L, box.x, box.x + box.w);
  return box.y + box.h < band.top || box.y > band.bottom ? box : null;
}
