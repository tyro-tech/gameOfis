import type { EntranceSpec } from '../art/entrance-art';
import { VS_BH, VS_BW, vsFrame, type Pt, type Rect, type VsIn, type VsLayout } from './vs-layout';

/** Boss giriş sahnesinin yerleşimi (ui/boss-entrance.ts). Saf: Vitest entrance-layout.test.ts. */

/** `sc`'ye en yakın, onu aşmayan ölçek: figürün kendi pikseli de cihazda tam sayı (birim başına `px` piksel). */
export function unitScale(a: Pick<EntranceSpec, 'px'>, inp: Pick<VsIn, 's' | 'dpr'>, sc: number) {
  const px = a.px ?? 1,
    dev = (inp.dpr > 0 ? inp.dpr : 1) * (inp.s > 0 ? inp.s : 1);
  return (Math.max(1, Math.floor((sc * dev) / px + 1e-6)) * px) / dev;
}
/** VS yarısında figürün oturduğu büst kutusu: ölçek küçülürse kutunun alt ortası yerinde kalır. */
export function vsSeat(
  a: Pick<EntranceSpec, 'px'>,
  L: Pick<VsLayout, 'boss' | 'sc'>,
  inp: Pick<VsIn, 's' | 'dpr'>,
) {
  const sc = unitScale(a, inp, L.sc),
    d = L.sc - sc;
  return { sc, boss: { x: L.boss.x + (VS_BW / 2) * d, y: L.boss.y + VS_BH * d } };
}

/** VS yarısında figürün merkezi: 64×72 büst kutusunun sol üstü `boss`, büst pikseli `sc`. */
export function entranceSeat(a: EntranceSpec, boss: Pt, sc: number): Pt {
  return {
    x: Math.round(boss.x + (a.w / 2 - a.vs.at[0]) * sc),
    y: Math.round(boss.y + (a.h / 2 - a.vs.at[1]) * sc),
  };
}

/** Karedeki kutu (x, y, w, h) VS yarısında ekranın neresinde. */
export const seatRect = (
  a: EntranceSpec,
  L: Pick<VsLayout, 'boss' | 'sc'>,
  [x, y, w, h]: readonly [number, number, number, number],
): Rect => ({
  x: L.boss.x + (x - a.vs.at[0]) * L.sc,
  y: L.boss.y + (y - a.vs.at[1]) * L.sc,
  w: w * L.sc,
  h: h * L.sc,
});

/** VS duruşunun dolu sütunları ve ilk satırı (`rest`, kare pikseli) → büst kutusuna göre birim: yan aksesuar taşmasın. */
export function figureReach(a: EntranceSpec, [x0, x1, y0]: readonly [number, number, number]) {
  const p = a.px ?? 1;
  return { x0: x0 / p - a.vs.at[0], x1: x1 / p - a.vs.at[0], y0: y0 / p - a.vs.at[1] };
}

/**
 * VS damgasının yeri: figürün aksesuarına (`vs.keep`) biniyorsa en kısa yoldan (sola ya da aşağı) kaçar; `keep` yoksa
 * ya da çakışmıyorsa olduğu yerde kalır. Aşağıda kahramanın ad plakasına değecekse (dar ekran) araya sığacak kadar küçülür.
 */
export function clearStamp(
  a: EntranceSpec,
  L: Pick<VsLayout, 'boss' | 'sc' | 'vs' | 'heroCol'>,
): VsLayout['vs'] {
  if (!a.vs.keep) return L.vs;
  const [x, y, w, h] = a.vs.keep,
    x0 = L.boss.x + (x - a.vs.at[0]) * L.sc,
    y0 = L.boss.y + (y - a.vs.at[1]) * L.sc,
    { size } = L.vs,
    // eğik damganın kutusu (yazı + kalın kontur)
    hw = size * 0.75,
    hh = size * 0.55,
    left = L.vs.x + hw - x0,
    down = y0 + h * L.sc - (L.vs.y - hh);
  if (left <= 0 || down <= 0 || L.vs.x - hw >= x0 + w * L.sc || L.vs.y + hh <= y0) return L.vs;
  if (left <= down) return { ...L.vs, x: Math.floor(L.vs.x - left) };
  const top = y0 + h * L.sc,
    fit = Math.min(size, Math.floor((L.heroCol.y - 4 - top) / 1.1)),
    // aralık okunmayacak kadar darsa punto korunur (eski davranış)
    s = fit >= size * 0.7 ? fit : size;
  return { ...L.vs, size: s, y: Math.ceil(top + s * 0.55) };
}

/** donan pozda figür yerinin bu kadar birim sağındadır (en az, en çok; ui/boss-entrance.ts `drift`); kenar payı (mantıksal px) */
export const HOLD_DRIFT = [3, 5] as const;
const EDGE = 3;
/**
 * Sahnedeki figürün yeri: ekrana sığan en büyük ölçek (figür pikseli cihazda tam sayı), ayak tabanı. `hold` (donan pozun
 * dolu sütunları, kare pikseli) verilirse telefonda figür, uzanan eli kenarda kesilmeyecek kadar yana kayar; poz
 * ekrandan genişse yüz ve ana aksesuar ortalanır. Saf (test).
 */
export function stageFit(a: EntranceSpec, inp: VsIn, hold?: readonly [number, number]) {
  const phone = inp.W <= inp.H,
    px = a.px ?? 1,
    dev = (inp.dpr > 0 ? inp.dpr : 1) * (inp.s > 0 ? inp.s : 1),
    fits = (sc: number) => a.core * sc <= inp.W * 1.02 && a.foot * sc <= inp.H * (phone ? 0.74 : 0.92),
    /** ince pikselde yalnız `px`'e bölünen basamaklar */
    whole = (k: number) => vsFrame(inp, k).kDev % px === 0;
  let k = 2;
  for (let n = 3; n <= 14 && fits(vsFrame(inp, n).sc); n++) if (whole(n)) k = n;
  // PC: bölünen basamak figürü kesitin üstünde bırakıyorsa (ayakları VS'te havada görünür) ve başı sığıyorsa bir üstü
  if (!phone && px > 1) {
    const tall = (n: number, top: number) => (a.foot - top) * vsFrame(inp, n).sc,
      n = [k + 1, k + 2].find(whole);
    if (n && tall(k, 12) < inp.H * 0.62 && tall(n, a.main[1]) <= inp.H * 0.95) k = n;
  }
  let sc = vsFrame(inp, k).sc,
    up = vsFrame(inp, k + 1).sc;
  if (px > 1) {
    // telefonda CSS basamağı aranır (×3'te 9 cihaz pikseli ikiye bölünmez), bölünen en yakın cihaz pikseline iner
    if (phone) while (k < 14 && fits(vsFrame(inp, k + 1).sc)) k++;
    sc = unitScale(a, inp, vsFrame(inp, k).sc);
    up = sc + px / dev;
  }
  const foot = Math.round(inp.H * (phone ? 0.79 : 0.965));
  let x = Math.round(inp.W * (phone ? 0.5 : 0.64));
  if (phone && hold) {
    // sığmayan pozda taşma iki kenara paylaşılır, ama yüz ve ana aksesuar kesilmez
    const X = (u: number) => x + (u - a.w / 2) * sc,
      lo = EDGE - X(hold[0] / px + HOLD_DRIFT[0]),
      hi = inp.W - EDGE - X(hold[1] / px + HOLD_DRIFT[1]),
      [mx, , mw] = a.main,
      mLo = EDGE - X(mx + HOLD_DRIFT[0]),
      mHi = inp.W - EDGE - X(mx + mw + HOLD_DRIFT[1]),
      want = lo <= hi ? Math.min(hi, Math.max(lo, 0)) : a.lean ? lo : (lo + hi) / 2;
    x += Math.round(mLo <= mHi ? Math.min(mHi, Math.max(mLo, want)) : (mLo + mHi) / 2);
  }
  return { k, sc, x, foot, y: Math.round(foot - (a.foot - a.h / 2) * sc), up };
}
/**
 * Vuruş anının yakınlaşması (ilk 70 ms): ayak yerinde, `main` kutusu ekranda kalan en büyük ölçek (figür pikseli cihazda
 * tam sayı, en çok bir basamak); sığması için figür yana kayabilir. Hiçbiri sığmıyorsa normal ölçek.
 */
export function punchFit(a: EntranceSpec, inp: VsIn, F: ReturnType<typeof stageFit>, x: number) {
  const step = (a.px ?? 1) / ((inp.dpr > 0 ? inp.dpr : 1) * (inp.s > 0 ? inp.s : 1)),
    [mx, my, mw] = a.main,
    M = 4;
  for (let i = Math.round((F.up - F.sc) / step); i > 0; i--) {
    const sc = F.sc + i * step,
      x0 = x + (mx - a.w / 2) * sc,
      x1 = x0 + mw * sc;
    if (x1 - x0 > inp.W - 2 * M || F.foot - (a.foot - my) * sc < 0) continue;
    const dx = x0 < M ? M - x0 : x1 > inp.W - M ? inp.W - M - x1 : 0;
    return { sc, x: Math.round(x + dx), y: Math.round(F.foot - (a.foot - a.h / 2) * sc) };
  }
  return { sc: F.sc, x, y: F.y };
}

/** Kutu (merkez, boy; ekran) donan pozun `main` kutusuna biniyor mu. */
export function hidesMain(
  a: EntranceSpec,
  F: { x: number; y: number; sc: number },
  c: Pt,
  w: number,
  h: number,
) {
  const x0 = F.x + (a.main[0] - a.w / 2) * F.sc,
    y0 = F.y + (a.main[1] - a.h / 2) * F.sc;
  return (
    c.x + w / 2 > x0 &&
    c.x - w / 2 < x0 + a.main[2] * F.sc &&
    c.y + h / 2 > y0 &&
    c.y - h / 2 < y0 + a.main[3] * F.sc
  );
}
