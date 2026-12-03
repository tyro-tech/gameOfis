/**
 * Dünya üstü yazı ölçüsü (FB5, Cenk 2026-12-03: "bossun üstünde isim ve baloncuklar çok büyük, boss gözükmüyor";
 * "hem benim hem düşman konuşma baloncukları bir tık küçülsün"). Saf; UIScene çizer.
 *
 * Kök neden: balon ve boss plakası arayüz (mantıksal) pikseliyle sabit boydaydı (13 px), dünya ise kendi zoom'uyla
 * büyür. Dünya birimi başına mantıksal piksel `z = dünya zoom'u / (DPR × s)`: iPhone 17'de 4/3, masaüstünde (FB4 tek
 * piksel kuralı, zoom = DPR × s) 1. Yani PC'de aynı yazı karaktere göre 4/3 kat büyük, ekrana göre daha da büyük
 * görünüyordu. Kural: dünya üstü yazı dünyayla ölçeklenir (telefon tasarımı referans, `WT_REF_Z`), okunurluk tabanı
 * CSS pikseliyle (`WT_MIN_CSS`, docs/ux/2026-12-01-cenk-feedback.md: telefonda mutlak alt sınır 12) korunur.
 */

/** referans: iPhone 17 (402×874@3, dünya zoom'u 4) dünya birimi başına mantıksal piksel */
export const WT_REF_Z = 4 / 3;
/** okunurluk tabanı, CSS px (her cihazda) */
export const WT_MIN_CSS = 12;
/** balon yazısı, telefonda (Access.fs öncesi; eskiden 13: FB5 "bir tık küçük") */
export const BUBBLE_FS = 12;
/** boss adı, telefonda (eskiden 13) */
export const PLATE_FS = 12;

/** Dünya üstü yazı katsayısı: telefon referansına göre (en çok 1; dünya küçükse yazı da küçülür). */
export function worldTextK(z: number): number {
  return Number.isFinite(z) && z > 0 ? Math.min(1, z / WT_REF_Z) : 1;
}

/**
 * Dünya üstü yazı boyu, mantıksal px. `base` mantıksal px (Access.fs uygulanmış), `z` dünya birimi → mantıksal px,
 * `s` arayüz ölçeği (mantıksal → CSS), `k` cihaz px / mantıksal px (uiK). Sonuç tam cihaz pikseline yuvarlanır
 * (yazı keskin), okunurluk tabanının altına inmez, `base`i aşmaz.
 */
export function worldFont(base: number, z: number, s: number, k: number): number {
  const ss = s > 0 && Number.isFinite(s) ? s : 1,
    kk = k > 0 && Number.isFinite(k) ? k : 1,
    f = Math.max(base * worldTextK(z), WT_MIN_CSS / ss);
  return Math.min(base, Math.round(f * kk) / kk);
}

/** Balon kutusu ölçüleri (mantıksal px), yazı boyundan. Eskiden 13 px yazıda h 20, yatay pay 7 (+7). */
export function bubbleBox(f: number) {
  return {
    /** kutu yüksekliği */
    h: Math.round(f * 1.42),
    /** yatay iç pay (her yan) */
    padX: Math.max(3, Math.round(f * 0.42)),
    /** köşe yarıçapı */
    r: Math.max(3, Math.round(f * 0.55)),
    /** kuyruk: yarı genişlik, boy */
    tailW: Math.max(2, Math.round(f * 0.35)),
    tailH: Math.max(3, Math.round(f * 0.42)),
    /** kuyruk ucu ile kafa arası */
    gap: Math.max(3, Math.round(f * 0.5)),
  };
}

export interface PlateIn {
  /** boss'un ekrandaki yatay merkezi ve sprite'ın üst kenarı (mantıksal px) */
  cx: number;
  top: number;
  /** sprite görünür genişliği (mantıksal px) */
  sprW: number;
  /** ad yazısının ölçüsü ve (varsa) durum etiketinin genişliği */
  nameW: number;
  nameH: number;
  tagW: number;
  /** yazı boyu (worldFont) */
  f: number;
  /** plaka kutusunun inebileceği en üst y (HUD altı) */
  minY: number;
}

/**
 * Boss ad plakası: ad (+ durum etiketi) satırı ve altında can çubuğu, sprite'ın ÜSTÜNDE (kutunun altı kafanın 2 px
 * üstü). Çubuk sprite genişliğiyle orantılı; kutu ad ya da çubuktan genişi kadar. Boss HUD'a yaklaşınca kutu HUD'un
 * altına iner (o zaman kafaya biner; ekran kenarında kısa an).
 */
export function bossPlate(i: PlateIn) {
  const p = Math.max(2, Math.round(i.f * 0.25)),
    barH = Math.max(2, Math.round(i.f * 0.28)),
    tagGap = i.tagW > 0 ? Math.round(i.f * 0.4) : 0,
    rowW = i.nameW + tagGap + i.tagW,
    barW = Math.round(Math.max(i.f * 2.5, i.sprW * 0.9)),
    w = Math.round(Math.max(rowW, barW) + 2 * p),
    h = Math.round(p + i.nameH + 1 + barH + p),
    x = Math.round(i.cx - w / 2),
    y = Math.round(Math.max(i.minY, i.top - 2 - h)),
    nameX = Math.round(i.cx - rowW / 2);
  return {
    x,
    y,
    w,
    h,
    r: Math.max(2, Math.round(i.f * 0.4)),
    nameX,
    nameY: y + p,
    tagX: nameX + i.nameW + tagGap,
    barX: Math.round(i.cx - barW / 2),
    barY: y + p + Math.round(i.nameH) + 1,
    barW,
    barH,
  };
}
