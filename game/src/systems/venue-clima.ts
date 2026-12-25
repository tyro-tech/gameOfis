/**
 * Klima bölgeleri, saf kurallar (survivor-mode.md §5 Çatı; `survivor.json venues.<id>.clima`): her klima kümesinin
 * önünde bir leke, sıcak ya da soğuk; `swap` gerçek sn'de bir hepsi yer değiştirir. Sahne `systems/venue-clima-fx.ts`.
 * Phaser yok, oyunun RNG'sine dokunmaz (tür blok + tohum hash'inden).
 *
 * Telefon bütçesi: leke kendi bloğunun içinde kalır (`venue-clima.test.ts`), sorgu yalnız noktanın bloğuna bakar
 * (O(1); blok lekeleri bir kez hesaplanır, son blok ayrıca tutulur).
 */
import type { VenueClima } from '../data';
import { blockOf, hash, itemRect, planCached } from './floor-plan';

/** leke karesinin yarım boyu ve boy/en oranı (`art/roof-art.ts` 128×104; etki `r` görünen kenarda biter) */
const HALF_H = 52,
  ASPECT = HALF_H / 64;
/** lekenin üst kenarı kümenin altına bu kadar girer (karenin saydam payı) */
const LAP = 12;
const SALT = 71,
  KEEP = 64;

export interface ClimaPatch {
  id: number;
  x: number;
  y: number;
  /** tür sırası: lekelerin yarısı ters başlar */
  odd: 0 | 1;
}
const NONE: ClimaPatch[] = [];

/** `t` gerçek sn: değişim sayısı ve şiddet (değişimin iki yanında `fade` sn'de söner ve yeniden dolar). */
export function climaPhase(t: number, C: Pick<VenueClima, 'swap' | 'fade'>): { n: number; amp: number } {
  if (!Number.isFinite(t) || !(C.swap > 0)) return { n: 0, amp: 1 };
  const n = Math.max(0, Math.floor(t / C.swap)),
    s = t - n * C.swap,
    half = Math.max(1e-6, C.fade / 2),
    inn = n ? s / half : 1; // run dolu başlar
  return { n, amp: Math.max(0, Math.min(1, inn, (C.swap - s) / half)) };
}

export class Clima {
  private cache = new Map<number, ClimaPatch[]>();
  private lastK = NaN;
  private lastL = NONE;
  private ph = { n: 0, amp: 1 };

  constructor(
    readonly C: VenueClima,
    readonly seed: number,
    readonly map?: string | null,
  ) {}

  /** Adım başı bir kez: saat (gerçek sn). */
  tick(t: number) {
    this.ph = climaPhase(t, this.C);
  }

  /** Bloğun lekeleri (klima kümesi başına bir). */
  patches(bi: number, bj: number): ClimaPatch[] {
    const k = (bi + 32768) * 65536 + (bj + 32768);
    if (k === this.lastK) return this.lastL;
    let l = this.cache.get(k);
    if (!l) {
      l = planCached(bi, bj, this.seed, this.map)
        .items.filter((it) => this.C.by.includes(it.key))
        .map((it, i) => {
          const r = itemRect(it);
          return {
            id: k * 8 + i,
            x: it.x,
            y: r.y + r.h - LAP + HALF_H,
            odd: ((hash(hash(bi, bj) ^ this.seed, SALT) + i) & 1) as 0 | 1,
          };
        });
      if (!l.length) l = NONE;
      if (this.cache.size >= KEEP) this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(k, l);
    }
    this.lastK = k;
    this.lastL = l;
    return l;
  }

  /** Lekenin şu anki hâli: + sıcak, − soğuk, büyüklük şiddet (0–1). */
  heatOf(q: ClimaPatch): number {
    return (q.odd + this.ph.n) & 1 ? -this.ph.amp : this.ph.amp;
  }

  /** Noktadaki sıcaklık; leke dışında 0. */
  heat(x: number, y: number): number {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
    const r = this.C.r;
    for (const q of this.patches(blockOf(x), blockOf(y))) {
      const dx = (x - q.x) / r,
        dy = (y - q.y) / (r * ASPECT);
      if (dx * dx + dy * dy < 1) return this.heatOf(q);
    }
    return 0;
  }

  /** Sıradan düşmanın hız katı. */
  foe(x: number, y: number): number {
    const h = this.heat(x, y);
    return h > 0 ? 1 + (this.C.hot - 1) * h : h < 0 ? 1 - (this.C.cold.foe - 1) * h : 1;
  }

  /** Oyuncunun hız katı (yalnız soğuk yavaşlatır). */
  hero(x: number, y: number): number {
    const h = this.heat(x, y);
    return h < 0 ? 1 - (this.C.cold.hero - 1) * h : 1;
  }
}
