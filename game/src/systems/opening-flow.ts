import { OPENING } from '../data';
import { OP_FEET_MIN, OP_MIN_H, OP_MIN_W, openingLayout, type OpeningLayout } from '../art/opening';
import { V3_MIN_H, V3_MIN_W, V3_T } from '../art/opening-v3';

/**
 * Açılış akışının saf kuralları (scenes/CoverScene.ts kullanır, Vitest'li). Cenk 2026-12-02: açılış = iş hayatının
 * parlak vitrini; yaka kartını turnike okuyucuya sürükleyince maske düşer, yağmurlu gri gerçek, sonra karakter seçimi.
 *
 * Açılış v3 (kart FO5, Cenk 2026-12-03): kart okutma yok; park fırtınada açılır, sekans kendisi oynar (yıldırım
 * makineye düşer, gökte 09:00, Pınar kameraya koşar); sonunda park son karede kalır ve plaza ana menüsü belirir (T6:
 * BAŞLA → Personel Dosyası, `ui/plaza-menu.ts`). İlk 0,5 sn'den sonra dokunuş / tıklama / Enter / Space sekansı
 * menüye atlar (`parkSkip`, tek tetik; menüde yok sayılır). Şimşek: saniyede en çok 3; sakin modda parlama yok.
 *
 * Her açılış aynı (kart FO8, Cenk 2026-12-03: "ya atlamasın kardeşim önbellekte var ise"): kayıt / önbellek / tekrar
 * açılışa göre kısaltma yok; #boot en az 5 sn kendiliğinden geçer, park sekansı baştan (güneşli broşür) oynar. Yalnız
 * oyuncunun kendi dokunuşu ("Geç ›") atlar.
 */
export const OPEN = {
  flashMaxMs: 120,
  flashPerSec: 3,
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
  /** sekansın ilk bu kadar ms'sinde dokunuş atlamaz (#boot'u geçiren dokunuş sızmasın); sonra "Geç ›" ipucu belirir */
  skipAfterMs: 500,
  /**
   * sekans saatinin bir karede en çok ilerlediği süre, ms (kart H4): iPhone'da kapak açılırken ana iş parçacığı
   * takılınca (park kurulumu, ilk doku yüklemesi, JIT) duvar saati güneşli evreyi ve yıldırımı yiyordu; takılma artık
   * en çok bu kadar sayılır. 10 fps'nin üstünde sekans gerçek zamanlı, olay anları (≥ 150 ms arayla) ayrı karede çizilir.
   */
  stepMaxMs: 100,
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

/** Sekansın bittiği an (sekans saati, `parkClock`): her açılışta `V3_T.end` (kart FO8: kısa açılış yok). */
export const PARK_END_MS = V3_T.end;
/**
 * Sekans saati (sahne çizelgesi, openingTimeline ms): her açılış 0'dan (güneşli park), her karede kare süresi kadar
 * ilerler ama en çok `PARK.stepMaxMs` (kart H4). Duvar saati değil: kapak açılışındaki ya da sekans ortasındaki tek bir
 * uzun kare (iPhone'da yüzlerce ms) evre atlatmaz, yalnız sekansı o kadar geciktirir. Geri gitmez; NaN / eksi süre 0.
 */
export function parkClock(prevMs: number, dtMs: number): number {
  const p = Number.isFinite(prevMs) ? Math.max(0, prevMs) : 0,
    d = Number.isFinite(dtMs) ? Math.min(PARK.stepMaxMs, Math.max(0, dtMs)) : 0;
  return p + d;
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
 * (Personel Dosyası'na geçiş); önce ve çıkarken (`leave`) yok sayılır: tek tetik, çift geçiş yok. `ms`: sekans saati
 * (`parkClock`; ekranda gösterilmiş süre, takılma sayılmaz).
 */
export function parkSkip(ms: number, st: string): boolean {
  return st === 'play' && ms >= PARK.skipAfterMs;
}

/** Parktaki ses durumu (T27): `silent` test/sessiz kip, `muted` oyuncu sesi kapattı, `audible` park sesi çalıyor
 *  (`OpeningAudio.on`), `woke` bu açılışta bir dokunuş sesi uyandırmak için harcandı. */
export interface ParkSound {
  silent: boolean;
  muted: boolean;
  audible: boolean;
  woke: boolean;
}
/**
 * Ses henüz uyanmadı mı (T27, Cenk 2026-12-12: "mobil tarayıcıda park sahnesinde ses gelmiyor"): park dokunuşsuz
 * açılır, tarayıcı ses bağlamını ilk jestten önce çalıştırmaz. Sessiz/kapalı seste, ses çalıyorken ya da uyandırma
 * dokunuşu zaten harcandıysa (bağlam hiç açılmasa da oyuncu takılmasın) hayır. "Dokun: ses" ipucu da buna bağlı.
 */
export const parkMute = (s: ParkSound) => !s.silent && !s.muted && !s.audible && !s.woke;
/**
 * Parkta dokunuş / tıklama / Enter / Space ne yapar (T27). Atlama penceresi dışında ('ignore'; `parkSkip`); ses
 * uyumuyorsa ilk jest yalnız sesi uyandırır ('wake': sesi açan dokunuş sahneyi kapatıp müziği kesmesin), sonraki
 * jest ya da ses zaten çalışıyor / kapalıyken jest atlar ('skip'). Karar jestin başında verilir (pointerdown):
 * bırakana kadar bağlam açılıp ses başlasa da aynı dokunuş atlamaz.
 */
export function parkTap(ms: number, st: string, s: ParkSound): 'ignore' | 'wake' | 'skip' {
  if (!parkSkip(ms, st)) return 'ignore';
  return parkMute(s) ? 'wake' : 'skip';
}
