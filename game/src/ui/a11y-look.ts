/**
 * T34C görme yardımı (docs/ux/2026-12-20-accessibility-audit.md madde 2; GAG Basic "yalnız renkle bilgi verme",
 * Intermediate "kontrast ayarı"). Saf: çizim parametreleri; Phaser yok, birim testi `a11y-look.test.ts`.
 *
 * İki anahtar, ikisi de varsayılan kapalı; kapalıyken her fonksiyon bugünkü çizimin parametresini verir (ek iz yok):
 * - Yüksek kontrast (`hc`): kalınlık + koyu altlık (mürekkep `#15171c`): ince renkli çizgi zeminden ayrışır.
 * - Renk körü yardımı (`cb`): biçim ve desen; aynı renk ayrımını ikinci bir taşıyıcı da verir.
 *
 * Biçim sözlüğü (tek yer; öğe başına bir desen, birbirine benzemez):
 * - boss zemin halkası: dışa 4 çentik (artı, nişangâh); öfkeli boss 8 çentik (yıldız). Öfke yalnız kırmızı değil.
 * - tehlike alanı / telgraf: içi çapraz tarama (alan), atılma şeridinde enine basamak (merdiven), konide ışın.
 * - kırılabilir halkası: dört köşe parantezi (hedef çerçevesi).
 * - XP kristali: kademe köşe sayısıyla: küçük 3 (üçgen), orta 4 (karo), büyük 6 (altıgen).
 */
import type { GemTier } from '../systems/gem-drop';

export interface Look {
  /** Yüksek kontrast */
  hc: boolean;
  /** Renk körü yardımı */
  cb: boolean;
}
export const LOOK_OFF: Look = { hc: false, cb: false };
/** Koyu altlık rengi (pixel art dış çizgisi, kök CLAUDE.md görsel kuralı) */
export const INK = 0x15171c;

/** Çizgi kalınlığı çarpanı: yüksek kontrastta 2 (taban `w` hiç incelmez). */
export const lineW = (w: number, L: Look) => (L.hc ? w * 2 : w);
/** Koyu altlık çizilsin mi (renkli çizginin altında `w + 2` mürekkep). */
export const underlay = (L: Look) => L.hc;

/** Boss zemin halkası: çizgi kalınlığı, altlık, çentik sayısı (0 = bugünkü halka). */
export function bossRingLook(L: Look, rage: boolean) {
  return { w: L.hc ? 2 : 1, under: L.hc, ticks: L.cb ? (rage ? 8 : 4) : 0, alphaMin: L.hc ? 0.85 : 0.45 };
}

/** Çentik uçları: elips (rx, ry) üstünde `n` eşit açı, dışa `len` uzunluk (ilki tepede). */
export function ringTicks(cx: number, cy: number, rx: number, ry: number, n: number, len: number) {
  const out: [number, number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a);
    out.push([cx + c * rx, cy + s * ry, cx + c * (rx + len), cy + s * (ry + len * (ry / Math.max(rx, 1)))]);
  }
  return out;
}

/** Tehlike alanı / telgraf ek izi: altlık, kalınlık, tarama (cb). Kapalıyken hiçbiri. */
export function tellLook(L: Look) {
  return { under: L.hc, wMul: L.hc ? 2 : 1, hatch: L.cb, hatchGap: 7 };
}

/**
 * Elipsin içinde 45° çapraz tarama: (cx, cy) merkezli, yarı eksen a, b; çizgiler arası `gap` px. Uçlar elipsin
 * üstünde (taşmaz). Boş/bozuk girdide boş liste.
 */
export function hatchSegs(cx: number, cy: number, a: number, b: number, gap: number) {
  const out: [number, number, number, number][] = [];
  if (!(a > 0 && b > 0 && gap > 0)) return out;
  // y = x + c doğrusu: x²/a² + (x + c)²/b² = 1 → (1/a² + 1/b²) x² + (2c/b²) x + (c²/b² − 1) = 0
  const A = 1 / (a * a) + 1 / (b * b),
    lim = Math.sqrt(a * a + b * b);
  for (let c = -lim + gap / 2; c < lim; c += gap) {
    const B = (2 * c) / (b * b),
      C = (c * c) / (b * b) - 1,
      D = B * B - 4 * A * C;
    if (D <= 0) continue;
    const r = Math.sqrt(D),
      x0 = (-B - r) / (2 * A),
      x1 = (-B + r) / (2 * A);
    out.push([cx + x0, cy + x0 + c, cx + x1, cy + x1 + c]);
  }
  return out;
}

/** Atılma şeridi basamakları: şerit boyunca her `gap` px'te enine çizgi (0..L, uçlar hariç). */
export function laneRungs(L: number, gap = 10) {
  const out: number[] = [];
  if (!(L > 0)) return out;
  for (let k = gap; k < L; k += gap) out.push(k);
  return out;
}

/** Kırılabilir halkası: çizgi kalınlığı, en düşük saydamlık, köşe parantezi (cb). */
export function breakLook(L: Look) {
  return { w: L.hc ? 2 : 1, alphaMin: L.hc ? 0.9 : 0.55, brackets: L.cb };
}

/** Kademe köşe sayısı (renk körü yardımı): küçük 3, orta 4, büyük 6. */
export const GEM_CORNERS: Record<GemTier, number> = { small: 3, mid: 4, big: 6 };

/**
 * XP kristali işareti: kapalıyken null (bugünkü sprite, ek iz yok). cb: kademe köşeli çokgen; yalnız hc: koyu
 * altlık halkası (köşe 0 = daire).
 */
export function gemMark(tier: GemTier, L: Look) {
  if (!L.cb && !L.hc) return null;
  return { corners: L.cb ? GEM_CORNERS[tier] : 0, w: L.hc ? 2 : 1 };
}

/** Düzgün çokgen köşeleri (ilki tepede), tam sayıya yuvarlı (pixel art). */
export function polyPts(cx: number, cy: number, r: number, n: number) {
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    out.push({ x: Math.round(cx + Math.cos(a) * r), y: Math.round(cy + Math.sin(a) * r) });
  }
  return out;
}

/**
 * Oyun hızı (T34C, GAG "oyun hızını ayarla"): %100 / %90 / %80, varsayılan %100. Zorluk seçimi değil: bütün
 * simülasyon aynı oranda yavaşlar (GameScene.step, slow-mo ile aynı yer). Günün Vakası'nda hep %100 (skor adil).
 * Kayıt: `of_speed` '100' / '90' / '80'; tanınmayan değer %100.
 */
export const SPEED_STEPS = [1, 0.9, 0.8] as const;
export const parseSpeed = (v: string | null): number =>
  SPEED_STEPS.find((s) => String(Math.round(s * 100)) === v) ?? 1;
export const speedLabel = (s: number) => `%${Math.round(s * 100)}`;
/** Basamak listesinde `dir` kadar ilerle (+1 daha yavaş; uçlarda durur). */
export function stepSpeed(cur: number, dir: 1 | -1) {
  const i = SPEED_STEPS.findIndex((s) => s === cur);
  return SPEED_STEPS[Math.max(0, Math.min(SPEED_STEPS.length - 1, (i < 0 ? 0 : i) + dir))];
}
/** Koşunun hız çarpanı: Günün Vakası'nda 1, yoksa ayar. Bozuk değerde 1. */
export function runSpeed(setting: number, daily: boolean) {
  if (daily) return 1;
  return (SPEED_STEPS as readonly number[]).includes(setting) ? setting : 1;
}
