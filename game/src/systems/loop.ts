/**
 * Sabit adımlı simülasyon (docs/engineering/principles.md §1). Kare süresi ne olursa olsun mantık hep STEP ile ilerler;
 * yavaş karede "ölüm sarmalı"na girmemek için kare başına en çok MAX_STEPS adım.
 */
export const STEP = 1 / 60;
const MAX_STEPS = 5;

export class FixedStep {
  private acc = 0;
  /** Geçen gerçek süreyi (ms) biriktirir, gereken sayıda step(STEP) çağırır. Atılan adım sayısını döner. */
  advance(ms: number, step: (dt: number) => void): number {
    this.acc = Math.min(this.acc + ms / 1000, STEP * MAX_STEPS);
    let n = 0;
    while (this.acc >= STEP) {
      step(STEP);
      this.acc -= STEP;
      n++;
    }
    return n;
  }
  reset() {
    this.acc = 0;
  }
}
