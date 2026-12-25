/**
 * Karakter seçiminde imza hareketinin çizelgesi (Cenk 2026-12-25): karaktere geçilince bir kez oynar, son kareden bekleyişin
 * 0. karesine (poz) geçer. Saf: görüntü ve doku `ui/stage-select.ts` / `ui/stage-art.ts`, kareler `npm run game:stage`.
 */
export interface MoveCell {
  /** `stage-<id>-move.png`: n kare yan yana, kendi kutusuna kırpılmış; `foot` figürle aynı nokta */
  n: number;
  w: number;
  h: number;
  foot: [number, number];
  /** kare süreleri ve vuruş karesinin sırası */
  ms: number[];
  hit: number;
}
/** sayfa oturduktan bu kadar sonra başlar: art arda geçişte ara sayfada tek kare görünmesin */
export const MOVE_REST = 120;
/** doku bu süreye yetişmezse hareket oynamaz, karakter pozunda kalır */
export const MOVE_LATE = 1200;

/** `t` ms'de gösterilecek kare; bitince −1. Atlanan vuruş karesi (`shown` ondan önceyse) bir kez araya girer. */
export function moveFrame(t: number, ms: readonly number[], hit: number, shown = -1): number {
  let u = Number.isFinite(t) ? Math.max(0, t) : Infinity,
    f = -1;
  for (let i = 0; i < ms.length; i++)
    if ((u -= ms[i]) < 0) {
      f = i;
      break;
    }
  return shown < hit && hit < ms.length && (f > hit || f < 0) ? hit : f;
}

/** vuruşta sahnenin yatay kayması (css px); 80 ms sonra 0 */
export const joltAt = (t: number) => (t >= 0 && t < 40 ? 2 : t >= 40 && t < 80 ? -1 : 0);

export interface MoveView {
  /** gösterilecek hareket karesi; −1: bekleyiş */
  f: number;
  /** bekleyişin zamanı (f −1 iken); hareketi beklerken ve bittiği anda 0: poz */
  idle: number;
  /** sahnenin yatay kayması */
  jolt: number;
}
/** Bir sayfanın hareketi: geçişte `arrive`, her karede `step`. Yeni `arrive` süreni keser. */
export class MoveRun {
  private phase: 'off' | 'wait' | 'play' = 'off';
  private since = 0;
  private t0 = 0;
  private shown = -1;
  private hitAt = -Infinity;
  constructor(private idle0 = 0) {}

  get playing() {
    return this.phase === 'play';
  }
  /** karaktere geçildi; `has`: oynayacak hareketi var (kayıt, kilit, "hareketi azalt") */
  arrive(has: boolean) {
    this.phase = has ? 'wait' : 'off';
    this.since = NaN;
    this.shown = -1;
    this.hitAt = -Infinity;
  }
  /** `lit`: sayfa yerinde duruyor, figürü ve sahnesi görünüyor; `m`: şeridi hazırsa kaydı */
  step(now: number, lit: boolean, m: Pick<MoveCell, 'ms' | 'hit'> | null): MoveView {
    if (this.phase === 'wait' && lit) {
      if (Number.isNaN(this.since)) this.since = now;
      const t = now - this.since;
      if (t > MOVE_LATE) this.rest(now);
      else if (m && t >= MOVE_REST) {
        this.phase = 'play';
        this.t0 = now;
      }
    }
    let f = -1;
    if (this.phase === 'play') {
      f = m ? moveFrame(now - this.t0, m.ms, m.hit, this.shown) : -1;
      if (f < 0) this.rest(now);
      else {
        if (m && f >= m.hit && this.shown < m.hit) this.hitAt = now;
        this.shown = f;
      }
    }
    return { f, idle: this.phase === 'off' ? now - this.idle0 : 0, jolt: joltAt(now - this.hitAt) };
  }
  private rest(now: number) {
    this.phase = 'off';
    this.idle0 = now;
  }
}
