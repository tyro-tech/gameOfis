/**
 * Seed'li rastgelelik (mulberry32). Oyun mantığı Math.random() yerine bunu kullanır:
 * aynı seed + aynı girdi = aynı run (docs/engineering/principles.md §2).
 */
export class Rng {
  private s: number;
  readonly seed: number;
  constructor(seed: number = (Math.random() * 2 ** 32) >>> 0) {
    this.seed = seed >>> 0;
    this.s = this.seed;
  }
  /** iç durum (yarıda bırak / devam et anlık görüntüsü; `systems/run-snap.ts`): aynı durum = aynı sıradaki sayılar */
  get state(): number {
    return this.s;
  }
  set state(v: number) {
    this.s = v >>> 0;
  }
  /** [0, 1) */
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** [0, n) tam sayı */
  int(n: number): number {
    return Math.floor(this.next() * n);
  }
  pick<T>(a: readonly T[]): T {
    return a[this.int(a.length)];
  }
}

/** Yeni rastgele tohum (`Rng` varsayılanıyla aynı); `RunConfig.seed` hep sayı olsun diye (tekrar için yazılabilir). */
export const freshSeed = () => (Math.random() * 2 ** 32) >>> 0;

/** `?seed=123` URL parametresi (test ve hata tekrarı için). */
export function seedFromUrl(): number | undefined {
  const v = new URLSearchParams(location.search).get('seed');
  return v !== null && v !== '' && !Number.isNaN(Number(v)) ? Number(v) >>> 0 : undefined;
}
