import { OPENING } from '../data';
import { OP_FEET_MIN, OP_MIN_H, OP_MIN_W, openingLayout, type OpeningLayout } from '../art/opening';
import { V3_MIN_H, V3_MIN_W, V3_T } from '../art/opening-v3';

/**
 * Açılış akışının saf kuralları (scenes/CoverScene.ts kullanır, Vitest'li). Cenk 2026-12-02: açılış = iş hayatının
 * parlak vitrini; yaka kartını turnike okuyucuya sürükleyince maske düşer, yağmurlu gri gerçek, sonra karakter seçimi.
 *
 * Açılış v3 (kart FO5, Cenk 2026-12-03): kart okutma yok; park fırtınada açılır, sekans kendisi oynar (yıldırım
 * makineye düşer, gökte 09:00, Pınar kameraya koşar) ve Personel Dosyası'na geçer. İlk 0,5 sn'den sonra dokunuş /
 * tıklama / Enter / Space atlar (`parkSkip`, tek tetik). Şimşek: saniyede en çok 3; sakin modda parlama yok.
 *
 * Kendiliğinden geçiş (`AUTO_ADVANCE`, data/opening.json `autoAdvance`): Cenk 2026-12-02 "açılışta otomatik geçiyor,
 * onu yapma şimdilik; ben kendim ilerleyeyim, çok hızlı geçiyor" → kapalı. Bugün yalnız tekrar açılışta #boot'un
 * dokunuş beklemesini yönetir (BootScene; ilk açılış FO4 ile 5 sn sonra kendisi geçer). Park sekansı (FO5) kendi
 * süresinde oynayıp geçer, dokunuş atlar.
 */
export const AUTO_ADVANCE = OPENING.autoAdvance === true;

/** Geçiş dokunuş beklerken alttaki nötr etiket: dokunmatikte "dokun", fare/klavyede "tıkla ya da Enter". */
export function continueLabel(coarse: boolean): string {
  return coarse ? OPENING.continue.touch : OPENING.continue.pointer;
}
export const OPEN = {
  flashMaxMs: 120,
  flashPerSec: 3,
  fullMaxMs: 12000,
  shortMaxMs: 1500,
} as const;

/** Şimşek kapısı: kayan 1 sn penceresinde en çok `OPEN.flashPerSec` flaş. */
export class FlashGate {
  private at: number[] = [];
  allow(now: number): boolean {
    this.at = this.at.filter((t) => now - t < 1000);
    if (this.at.length >= OPEN.flashPerSec) return false;
    this.at.push(now);
    return true;
  }
}

/** Okutma anından sonraki zaman çizelgesi (ms, okutma = 0). */
export interface MaskPlan {
  /** şimşek kareleri 0 öncü, 1 tam, 2 iz: başlama anları; `boltEnd` sonra gizlenir */
  bolt: [number, number, number];
  boltEnd: number;
  /** tam ekran OP_FLASH: an ve süre (≤ 120 ms); sakin modda yok (yumuşak solma) */
  flash: { at: number; ms: number } | null;
  /** palet adımları (OP_STEPS: 1/3, 2/3, 1) */
  steps: { at: number; t: number }[];
  rain: number;
  line: number;
  /** kendiliğinden çıkış anı (yalnız `AUTO_ADVANCE`); kapalıyken satırdan sonra dokunuş beklenir */
  leave: number;
  /** "Devam için dokun" etiketinin göründüğü an (satırdan sonra) */
  ready: number;
}
export function maskPlan(short: boolean, calm: boolean): MaskPlan {
  const k = short ? 0.5 : 1;
  const at = (ms: number) => Math.round(ms * k);
  return {
    bolt: [0, at(40), at(100)],
    boltEnd: at(170),
    flash: calm ? null : { at: at(40), ms: short ? 30 : 50 },
    steps: [
      { at: at(220), t: 1 / 3 },
      { at: at(400), t: 2 / 3 },
      { at: at(580), t: 1 },
    ],
    rain: at(400),
    line: at(700),
    leave: short ? 600 : 2600,
    ready: at(700) + 300,
  };
}

/** Maske satırı: ilk açılışta varsayılan ([0]), sonra havuzdan (rnd 0..1). */
export function maskLine(seen: boolean, rnd: number): string {
  const pool = OPENING.maskDrop;
  if (!seen || !pool.length) return pool[0] ?? '';
  return pool[Math.min(pool.length - 1, Math.max(0, Math.floor(rnd * pool.length)))];
}

/** Kapakta paspasın altında yaka kartı + komut için gereken yükseklik (CSS px). */
export const CARD_ZONE = 140;
/**
 * Yatay ekranda (komut kartın solunda) paspasın altında gereken yükseklik: 4 + klips 12 + kart 88 + gölge/pay 12;
 * logonun üstünde broşür satırı payı (CSS px).
 */
export const CARD_ZONE_WIDE = 116,
  BROCHURE_ROOM = 40;
/**
 * Kapak ölçeği: sanat pikseli başına tam sayı cihaz pikseli `k` (en büyüğü), sahne en az OP_MIN_W×OP_MIN_H ve
 * paspasın altında kart bölgesi (CARD_ZONE) kalacak biçimde. `bottom`: alttaki duyuru bandı + güvenli alan (CSS px).
 * Telefon 402×874 (DPR 3) → k 9 (3 CSS px), 134×270. Yatay ekranda ayaklar yukarı alınabilir (FB4): 1080p (960×540
 * mantıksal, k 2 arayüz) → k 4, 480×255; 1280×800 (s 1) → k 3.
 */
export function coverFit(W: number, H: number, dpr: number, bottom: number): { k: number; L: OpeningLayout } {
  const hAvail = Math.max(1, H - bottom);
  for (let k = Math.max(1, Math.floor((W * dpr) / OP_MIN_W)); k >= 1; k--) {
    const w = Math.ceil((W * dpr) / k),
      h = Math.ceil((hAvail * dpr) / k);
    if (h < OP_MIN_H) continue;
    // yatay ekran (PC, FB4 "park sahnesi çok uzak"): komut kartın solunda (CoverScene), kart bölgesi daha alçak
    // (CARD_ZONE_WIDE); kompozisyon gerekirse yukarı alınır, altta çim uzar, logonun üstünde broşür satırına yer
    // kalır. Böylece sahne küçülmeden (büyük k) sığar. Dikeyde (telefon) eski kural aynen.
    if (W > H) {
      const feetMax = Math.floor(h - 5 - (CARD_ZONE_WIDE * dpr) / k),
        feetMin = OP_FEET_MIN + Math.ceil((BROCHURE_ROOM * dpr) / k);
      if (feetMax < feetMin) continue;
      return { k, L: openingLayout(w, h, feetMax, feetMin) };
    }
    const L = openingLayout(w, h);
    if (((h - (L.mat.y + L.mat.h + 2)) * k) / dpr >= CARD_ZONE) return { k, L };
  }
  return { k: 1, L: openingLayout(Math.ceil(W * dpr), Math.ceil(hAvail * dpr)) };
}
/** Paspasın altı (kart bölgesinin üstü), sanat pikseli. */
export const cardZoneTop = (L: OpeningLayout) => L.mat.y + L.mat.h + 2;

// ---------------------------------------------------------------- açılış v3: park (kart FO2 → FO5, Cenk 2026-12-03)
// FO2: "loadingi geçsin sonra parktaki pixel görünüme geç ... güzel hareketli bir sahne olsun". FO5: "kart okuma olayı
// olmasın açılışta yıldırım şimşek sekansı başlasın ve yıldırım makine çaksın makine öyle çalışsın ve o çalıştı an
// gökte gerilimle mesai başlangıç saati belirsin ve pınar o an kalkıp koşmaya başlasın". Rev 2: "yıldırım ilk
// çakışında düşsün makineye. ve 9 yazısı daha gerilimli büyük gelsin süre başladı gibi"; ""Geç" ipucu olsun, ses ilk
// dokunuşla başlasın". FO6: "açılışta parkta güneşli açılışı göremedim yada çok hızlı geçti": önce güneşli broşür
// parkı (~2,5 sn), sonra bulutlar. Sahne çizimi art/opening-v3.ts (Hale), akış scenes/CoverScene.ts.

/** Park sahnesi ölçüsü ve kare hızı. */
export const PARK = {
  /** dikey ekranda hedef sanat genişliği, yatayda hedef sanat yüksekliği (sanat pikseli; Hale'nin önizleme ölçüsü) */
  tallW: 200,
  wideH: 267,
  /** bir karede çizilen en çok sanat pikseli (iPhone'da kare ≤ ~20 ms) */
  maxPx: 150_000,
  /** çizim aralığı, ms (~20 fps; şimşek ve makine anında hemen) */
  frameMs: 50,
  /** kısa (tekrar) açılış: sekans bulutların gelişinden bu kadar sonra başlar (güneş solarken; ~2,95 sn, FO5 kadar kısa) */
  shortFrom: 400,
  /** sekansın ilk bu kadar ms'sinde dokunuş atlamaz (#boot'u geçiren dokunuş sızmasın); sonra "Geç ›" ipucu belirir */
  skipAfterMs: 500,
  /** "Geç ›" ipucunun en küçük dokunma hedefi (UI pt; Apple HIG 44) */
  hintPt: 44,
} as const;

/**
 * Park ölçeği: sanat pikseli başına tam sayı cihaz pikseli `k` ve ekranı tamamen kaplayan sanat boyutu (`w×h`, taşan
 * yarım piksel ortalanıp kırpılır; `ox/oy` cihaz pikseli, ≤ 0). Dikeyde genişlik ≈ 200, yatayda yükseklik ≈ 267
 * sanat pikseli: telefon 402×874 (DPR 2) → k 4, 201×437; iPhone 393×852 (DPR 3) → k 6; PC 1280×800 → k 3, 427×267.
 * Sahne en az `minW×minH` (art/opening-v3.ts V3_MIN_*) ve en çok `PARK.maxPx` sanat pikseli.
 */
export function parkFit(devW: number, devH: number, minW = V3_MIN_W, minH = V3_MIN_H) {
  const dw = Math.max(1, Math.round(devW) || 1),
    dh = Math.max(1, Math.round(devH) || 1);
  const tall = dh > dw * 1.25;
  let k = Math.max(1, Math.round(tall ? dw / PARK.tallW : dh / PARK.wideH));
  const size = (kk: number) => ({ w: Math.ceil(dw / kk), h: Math.ceil(dh / kk) });
  while (k > 1 && (size(k).w < minW || size(k).h < minH)) k--;
  while (size(k).w * size(k).h > PARK.maxPx) k++;
  const { w, h } = size(k);
  const W = Math.max(minW, w),
    H = Math.max(minH, h);
  return { k, w: W, h: H, ox: Math.floor((dw - W * k) / 2), oy: Math.floor((dh - H * k) / 2) };
}

/** Kısa (tekrar) açılış sekansın bu ms'sinden başlar (bulut geçişinin ortası); tam açılış 0'dan (güneşli park). */
export const parkStart = (short: boolean) => (short ? V3_T.cloud + PARK.shortFrom : 0);
/** Sekansın bittiği an (gerçek ms, sahne başından): tam açılışta `V3_T.end`, kısada başlangıç kadar erken. */
export const parkEndMs = (short: boolean) => V3_T.end - parkStart(short);
/** Sahne başından geçen gerçek süre → sahne çizelgesi (openingTimeline) ms; kısa açılış `parkStart`'tan başlar. */
export function parkClock(realMs: number, short: boolean): number {
  const r = Number.isFinite(realMs) ? Math.max(0, realMs) : 0;
  return parkStart(short) + r;
}

export type ParkCue = 'cloud' | 'strike' | 'power' | 'clock' | 'end';
/** olay anı → çizelge ms'si */
export const PARK_CUE_AT: Record<ParkCue, number> = {
  cloud: V3_T.cloud,
  strike: V3_T.strike,
  power: V3_T.power,
  clock: V3_T.clock,
  end: V3_T.end,
};
const CUES = Object.entries(PARK_CUE_AT) as [ParkCue, number][];
/**
 * Çizelgede `prev`'den (hariç) `ms`'ye (dahil) geçilen olay anları, sırayla (ses + titreşim). Yavaş karede birden
 * fazlası aynı anda gelebilir; her biri bir kez (prev < at ≤ ms).
 */
export function parkCues(prev: number, ms: number): ParkCue[] {
  if (!(ms > prev)) return [];
  return CUES.filter(([, at]) => prev < at && at <= ms).map(([c]) => c);
}
/** Şimşek parlaması: sakin modda (sarsıntı kapalı / reduced-motion) yok; şimşek çizgisi ve karanlık kalır. */
export const parkFlash = (flash: number | undefined, calm: boolean) =>
  calm ? 0 : Math.max(0, Math.min(1, flash ?? 0));
/**
 * Parkta dokunuş / tıklama / Enter / Space: sekans oynarken (`play`) ilk `PARK.skipAfterMs`'den sonra atlar
 * (Personel Dosyası'na geçiş); önce ve çıkarken (`leave`) yok sayılır: tek tetik, çift geçiş yok. `realMs`: sahne
 * başından gerçek süre.
 */
export function parkSkip(realMs: number, st: string): boolean {
  return st === 'play' && realMs >= PARK.skipAfterMs;
}
