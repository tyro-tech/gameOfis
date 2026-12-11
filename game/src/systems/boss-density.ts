/**
 * T7 boss yoğunluğu (Cenk 2026-12-12: "bosslar gelince düşmanlar çok dağılıyor azalıyor, öldürdükten sonra etrafa
 * düşman gelmesi uzun sürüyor; adrenalini azaltıyor"). Saf modül: Phaser yok, rastgelelik yok (Vitest
 * `boss-density.test.ts`). Veri `boss-lead.json density`, sahne yapıştırıcısı `boss-density-fx.ts`.
 *
 * Sayaç tek bir sayı okur: görüş kutusundaki düşman (boss hariç) + yoldaki ikame (`n`). Evreler:
 * - `calm` (boss yok): normal yoğunluk `base` = `n`'in `tau` sn'lik kayan ortalaması. Doğuş yok.
 * - `boss` (canlı boss): `every` sn'de bir `n` < `floor` × `base` ise eksik kadar (en çok `add`) ikame. `base` donar.
 * - `breath` (boss yeni öldü): `breath` sn hiçbir şey (zarf/ödül anı).
 * - `ramp`: `ramp` sn boyunca hedef, başlangıçtaki `n`'den `base`'e doğrusal çıkar; `every` sn'de bir eksik kadar
 *   (en çok `rampAdd`) kapıdan doğar, üstüne `extra` (grup kasasından alınan) eşit dilimlerle eklenir. Sonra `calm`.
 * Boss ramp ya da nefes sırasında gelirse doğrudan `boss` evresine geçer (kalan kasa dilimi boss sonrasına kalır).
 */
import type { DensityCfg } from '../data';

export type DensPhase = 'calm' | 'boss' | 'breath' | 'ramp';

/** Bu adımda doğacaklar: `k` ikame/eksik, `extra` kasadan; `door` true ise kapıdan (geri dönüş dalgası). */
export interface DensOut {
  k: number;
  extra: number;
  door: boolean;
}
const NONE: DensOut = Object.freeze({ k: 0, extra: 0, door: false });

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const pos = (x: unknown, d: number) => (fin(x) && x >= 0 ? x : d);

/** Bozuk/eksik veride güvenli değerler (negatif, NaN yok). */
export function densTune(c: Partial<DensityCfg> | undefined) {
  return {
    on: c?.on === true,
    tau: Math.max(0.1, pos(c?.tau, 8)),
    floor: Math.min(2, pos(c?.floor, 0)),
    every: Math.max(0.05, pos(c?.every, 0.5)),
    add: Math.floor(pos(c?.add, 0)),
    xp: pos(c?.xp, 1),
    dmg: pos(c?.dmg, 1),
    breath: pos(c?.breath, 0),
    ramp: pos(c?.ramp, 0),
    rampAdd: Math.floor(pos(c?.rampAdd, 0)),
    fund: Math.min(1, pos(c?.fund, 0)),
    edge: pos(c?.edge, 20),
  };
}
export type DensTune = ReturnType<typeof densTune>;

export class BossDensity {
  phase: DensPhase = 'calm';
  /** normal yoğunluk (görüşteki düşman, kayan ortalama); ilk ölçümde doğrudan alınır */
  base = 0;
  private seen = false;
  /** evrenin başından beri geçen (sn) */
  private T = 0;
  /** sıradaki denetime kalan (sn) */
  private tick = 0;
  /** ramp başındaki görüş sayısı */
  private from = 0;
  /** ramp'ta dökülecek kasa (toplam) ve dökülmüş + birikmiş pay */
  private extraLeft = 0;
  private extraOwed = 0;
  private extraRate = 0;
  /** sayaçlar (test/ölçüm): ikame, geri dönüş (eksik), kasa */
  readonly n = { fill: 0, ramp: 0, fund: 0, bosses: 0 };

  constructor(readonly c: DensTune) {}

  /**
   * Bir adım (gerçek sn). `bossOn`: canlı boss var; `n`: görüşteki düşman + yoldaki ikame. Ramp başlarken kasadan
   * alınacak miktarı `take()` ile sorar (sahne `WaveDirector`'dan düşer). Dönüş: bu adımda doğacaklar.
   */
  step(dt: number, bossOn: boolean, n: number, take: () => number = () => 0): DensOut {
    if (!this.c.on || !(dt > 0) || !fin(n)) return NONE;
    const C = this.c;
    if (bossOn) {
      if (this.phase !== 'boss') {
        this.phase = 'boss';
        this.T = 0;
        this.tick = C.every; // kaçışlar ve maiyet yerleşsin: ilk denetim bir aralık sonra
        this.n.bosses++;
      }
      this.T += dt;
      if ((this.tick -= dt) > 0) return NONE;
      this.tick = C.every;
      const k = Math.min(C.add, Math.max(0, Math.ceil(C.floor * this.base - n - 1e-9)));
      this.n.fill += k;
      return k > 0 ? { k, extra: 0, door: false } : NONE;
    }
    if (this.phase === 'boss') {
      this.phase = 'breath';
      this.T = 0;
    }
    if (this.phase === 'breath') {
      this.T += dt;
      if (this.T < C.breath) return NONE;
      this.phase = 'ramp';
      this.T = 0;
      this.tick = 0;
      this.from = n;
      const x = Math.max(0, Math.floor(take() + 1e-9));
      this.extraLeft += x; // önceki ramp'ı boss kestiyse kalanı da
      this.extraOwed = 0;
      this.extraRate = C.ramp > 0 ? this.extraLeft / C.ramp : this.extraLeft;
    }
    if (this.phase === 'ramp') {
      this.T += dt;
      const done = this.T >= C.ramp;
      // kasa payı her adımda birikir, denetimde tam sayısı doğar (son adımda kalanın hepsi)
      this.extraOwed = done ? this.extraLeft : Math.min(this.extraLeft, this.extraOwed + this.extraRate * dt);
      if ((this.tick -= dt) > 0 && !done) return NONE;
      this.tick = C.every;
      const f = C.ramp > 0 ? Math.min(1, this.T / C.ramp) : 1,
        target = this.from + (this.base - this.from) * f,
        k = Math.min(C.rampAdd, Math.max(0, Math.ceil(target - n - 1e-9))),
        extra = Math.floor(this.extraOwed + 1e-9);
      this.extraOwed -= extra;
      this.extraLeft -= extra;
      if (done) {
        this.phase = 'calm';
        this.T = 0;
      }
      this.n.ramp += k;
      this.n.fund += extra;
      return k > 0 || extra > 0 ? { k, extra, door: true } : NONE;
    }
    // calm: normal yoğunluğu öğren
    if (!this.seen) {
      this.base = n;
      this.seen = true;
    } else this.base += (n - this.base) * Math.min(1, dt / C.tau);
    return NONE;
  }
}

/**
 * T7 kaçış tavanı: maiyete girmeyenlerden oyuncuya en yakın `max` kişi kaçar (kaçış balonu görünsün), kalanı kalır.
 * `max` sayı değilse hepsi kaçar (eski davranış). Eşit mesafede dizideki sıra korunur; NaN konum kalanlara.
 */
export function capFlee<T extends { x: number; y: number }>(
  p: { x: number; y: number },
  rest: readonly T[],
  max: number | undefined,
): { flee: T[]; stay: T[] } {
  if (!fin(max)) return { flee: [...rest], stay: [] };
  const k = Math.max(0, Math.floor(max)),
    d = (e: T) => {
      const v = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
      return Number.isFinite(v) ? v : Infinity;
    };
  const pick = new Set(
    rest
      .map((e, i) => ({ e, i, d: d(e) }))
      .filter((o) => Number.isFinite(o.d))
      .sort((a, b) => a.d - b.d || a.i - b.i)
      .slice(0, k)
      .map((o) => o.e),
  );
  return { flee: rest.filter((e) => pick.has(e)), stay: rest.filter((e) => !pick.has(e)) };
}
