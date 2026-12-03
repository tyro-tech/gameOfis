import { OPENING, PERSONA, type PersonaId } from '../data';
import { OP_FEET_MIN, OP_MIN_H, OP_MIN_W, openingLayout, type OpeningLayout } from '../art/opening';
import { V3_MIN_H, V3_MIN_W, V3_T } from '../art/opening-v3';

/**
 * Açılış akışının saf kuralları (scenes/CoverScene.ts kullanır, Vitest'li). Cenk 2026-12-02: açılış = iş hayatının
 * parlak vitrini; yaka kartını turnike okuyucuya sürükleyince maske düşer, yağmurlu gri gerçek, sonra karakter seçimi.
 *
 * - İlk açılış tam sekans: 400 ms dokunuş kalkanı; 4 sn hareketsizlikte ipucu (+ kart yoklar);
 *   3. sn'den sonra kartın dışına dokunmak atlar (kart kısa yoldan okunur).
 * - Sonraki açılışlar kısa: tek şimşek, hızlı çizelge; dokunuş kartı hemen okutur.
 * - Şimşek: saniyede en çok 3, parlak kısmı ≤ 120 ms; "sarsıntı kapalı" ya da reduced-motion'da yumuşak solma.
 *
 * Kendiliğinden geçiş (`AUTO_ADVANCE`, data/opening.json `autoAdvance`): Cenk 2026-12-02 "açılışta otomatik geçiyor,
 * onu yapma şimdilik; ben kendim ilerleyeyim, çok hızlı geçiyor" → kapalı. Kapalıyken #boot → vitrin, vitrin → okutma
 * ve maske satırı → Personel Dosyası yalnız dokunuş/tıklama/Enter/Space ile geçer (kısa açılış dahil); animasyonlar
 * (şimşek, solma, yağmur) kendi süresinde oynar, dokunuşla atlama aynı kalır. Geri açmak: JSON'da `true` (o zaman
 * 8 sn'de kart kendisi okunur, kısa açılışta hemen; maske satırından sonra kendiliğinden geçer; tam ≤ 12 sn, kısa ≤ 1,5 sn).
 */
export const AUTO_ADVANCE = OPENING.autoAdvance === true;

/** Geçiş dokunuş beklerken alttaki nötr etiket: dokunmatikte "dokun", fare/klavyede "tıkla ya da Enter". */
export function continueLabel(coarse: boolean): string {
  return coarse ? OPENING.continue.touch : OPENING.continue.pointer;
}
export const OPEN = {
  shieldMs: 400,
  skipAfterMs: 3000,
  hintMs: 4000,
  autoMs: 8000,
  /** kart okuyucuya bu kadar yaklaşınca okunur (başlangıç mesafesine oranla) */
  readAt: 0.7,
  flashMaxMs: 120,
  flashPerSec: 3,
  fullMaxMs: 12000,
  shortMaxMs: 1500,
  /** broşür satırı değişimi */
  brochureMs: 1800,
} as const;

interface Pt {
  x: number;
  y: number;
}
/** Kartın okuyucuya yaklaşma oranı: başlangıçta 0, okuyucunun üstünde 1 (uzaklaşınca 0'da kalır). */
export function dragProgress(start: Pt, pos: Pt, target: Pt): number {
  const d0 = Math.hypot(target.x - start.x, target.y - start.y);
  if (!(d0 > 0)) return 1;
  const d = Math.hypot(target.x - pos.x, target.y - pos.y);
  const p = 1 - d / d0;
  return Number.isFinite(p) ? Math.max(0, Math.min(1, p)) : 0;
}

export type TapAct = 'ignore' | 'scan' | 'skip' | 'hint';
/**
 * Sürüklemeden kalkan dokunuş ne yapar. Kalkan (ilk 400 ms) her şeyi yutar. Kısa açılışta her dokunuş kartı okutur
 * (kendiliğinden geçiş açıkken kart zaten kendisi okunur, dokunuş atlar). Kartın üstünde: "Tek dokunuşla okut" açıksa
 * okutur, değilse sürükleme ipucunu gösterir. Kartın dışında: 3. sn'den sonra atlar, önce yok sayılır.
 */
export function tapAction(o: {
  ms: number;
  onBadge: boolean;
  tapScan: boolean;
  short: boolean;
  auto?: boolean;
}): TapAct {
  if (!(o.ms >= OPEN.shieldMs)) return 'ignore';
  if (o.short) return (o.auto ?? AUTO_ADVANCE) ? 'skip' : 'scan';
  if (o.onBadge) return o.tapScan ? 'scan' : 'hint';
  return o.ms >= OPEN.skipAfterMs ? 'skip' : 'ignore';
}

/** Hareketsizlik (son etkileşimden beri): 4 sn ipucu; 8 sn'de kart kendiliğinden okunur (yalnız `auto` açıkken). */
export function idleAction(idleMs: number, auto = AUTO_ADVANCE): 'none' | 'hint' | 'auto' {
  if (auto && idleMs >= OPEN.autoMs) return 'auto';
  if (idleMs >= OPEN.hintMs) return 'hint';
  return 'none';
}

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

/** Vitrindeki broşür satırı (sırayla döner). */
export function brochureAt(ms: number): string {
  const b = OPENING.brochure;
  if (!b.length) return '';
  return b[Math.floor(Math.max(0, ms) / OPEN.brochureMs) % b.length];
}

/** Yabancı kökenli lakap kelimeleri Türkçe büyük harfte "İ" almasın (ICE, SENSEI). */
const FOREIGN = new Set(['Ice', 'Sensei']);
const upper = (s: string) =>
  s
    .split(' ')
    .map((w) => (FOREIGN.has(w) ? w.toUpperCase() : w.toLocaleUpperCase('tr')))
    .join(' ');

/**
 * Yaka kartı satırları: persona yoksa "YENİ PERSONEL / Unvan: Atanmadı"; varsa lakap büyük harf ve unvan
 * (`persona.name` içinde "·" sonrası, yaş olmadan: "yeni mezun").
 */
export function badgeLines(persona: PersonaId | null) {
  const b = OPENING.badge,
    P = persona ? PERSONA[persona] : undefined;
  if (!P) return { ...b };
  const role = (P.name.split('·')[1] ?? '').replace(/\s*\(\d+\)\s*$/, '').trim();
  const title = b.title.split(':')[0];
  return { ...b, name: upper(P.lakap), title: role ? `${title}: ${role}` : b.title };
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

// ---------------------------------------------------------------- açılış v3: park (kart FO2, Cenk 2026-12-03)
// "loadingi geçsin sonra parktaki pixel görünüme geç ... güzel hareketli bir sahne olsun hafif rüzgar esintisi ...
// ben kartı okuttuğumda sahne otomatik ilerlesin ve karakter seçim ekranına gitsin ... karanlık geçişi net görelim
// gökyüzünde yıldırım şimşekler çaksın". Sahne çizimi art/opening-v3.ts (Hale), akış scenes/CoverScene.ts.

/** Park sahnesi ölçüsü ve kare hızı. */
export const PARK = {
  /** dikey ekranda hedef sanat genişliği, yatayda hedef sanat yüksekliği (sanat pikseli; Hale'nin önizleme ölçüsü) */
  tallW: 200,
  wideH: 267,
  /** bir karede çizilen en çok sanat pikseli (iPhone'da kare ≤ ~20 ms) */
  maxPx: 150_000,
  /** bekleme (rüzgâr) ve okutma sonrası çizim aralığı, ms */
  idleMs: 83,
  scanMs: 50,
  /** kısa (tekrar) açılış: çizelge ilk şimşeğe kadar 2 kat hızlı, ilk şimşekten sonra bu kadar ms ile biter */
  shortTail: 700,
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

/** Kısa açılışın bittiği an (gerçek ms) ve tam açılışınki. */
export const parkEndMs = (short: boolean) => (short ? V3_T.bolt1 / 2 + PARK.shortTail : (V3_T.end as number));
/**
 * Okutmadan beri geçen gerçek süre → sahne çizelgesi (openingTimeline) ms. Tam açılışta aynı; kısa açılışta ilk
 * şimşeğe kadar 2 kat hızlı, sonra gerçek hız (ikinci şimşeğe gelmeden biter: ≤ 3 flaş/sn kuralı hızlanmaz).
 */
export function parkClock(realMs: number, short: boolean): number {
  const r = Number.isFinite(realMs) ? Math.max(0, realMs) : 0;
  if (!short) return r;
  const knee = V3_T.bolt1 / 2;
  return r < knee ? r * 2 : V3_T.bolt1 + (r - knee);
}

export type ParkCue = 'reach' | 'ok' | 'dark' | 'rain' | 'bolt1' | 'bolt2' | 'end';
/** yağmurun başladığı an (openingTimeline: rain > 0) */
export const PARK_RAIN_MS = V3_T.bolt1 - 300;
const CUES: [ParkCue, number][] = [
  ['reach', V3_T.reach],
  ['ok', V3_T.ok],
  ['dark', V3_T.dark],
  ['rain', PARK_RAIN_MS],
  ['bolt1', V3_T.bolt1],
  ['bolt2', V3_T.bolt2],
  ['end', V3_T.end],
];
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
 * Parkta dokunuş/Enter: yalnız beklerken ve kalkandan sonra (400 ms; #boot'u geçiren dokunuş sızmasın) okutur.
 * Okutmadan sonra her girdi yok sayılır (çift tetik yok); sahne kendisi karakter seçimine geçer.
 */
export function parkTap(ms: number, st: string): 'scan' | 'ignore' {
  return st === 'wait' && ms >= OPEN.shieldMs ? 'scan' : 'ignore';
}
