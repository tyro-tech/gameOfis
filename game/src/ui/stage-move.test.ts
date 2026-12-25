import { describe, expect, it } from 'vitest';
import { idleFrame } from './stage-idle';
import { joltAt, MOVE_LATE, MOVE_REST, moveFrame, MoveRun } from './stage-move';

const ms = [120, 80, 60, 120, 160, 200, 260],
  hit = 2,
  total = ms.reduce((a, b) => a + b, 0),
  m = { ms, hit };
/** `from`dan `to`ya `dt` adımla: gösterilen kareler (art arda tekrar tek) */
function play(r: MoveRun, from: number, to: number, dt: number, lit = true, cell: typeof m | null = m) {
  const out: number[] = [];
  for (let t = from; t <= to; t += dt) {
    const { f } = r.step(t, lit, cell);
    if (out[out.length - 1] !== f) out.push(f);
  }
  return out;
}

describe('imza hareketinin karesi', () => {
  it('süreler toplamına göre ilerler, bitince −1', () => {
    expect([0, 119, 120, 199, 200, 260, total - 1].map((t) => moveFrame(t, ms, hit, 9))).toEqual([
      0, 0, 1, 1, 2, 3, 6,
    ]);
    expect(moveFrame(total, ms, hit, 6)).toBe(-1);
  });
  it('atlanan vuruş karesi bir kez araya girer, süre uzamaz', () => {
    expect(moveFrame(300, ms, hit, 0)).toBe(hit);
    expect(moveFrame(5000, ms, hit, 0)).toBe(hit);
    expect(moveFrame(300, ms, hit, hit)).toBe(3);
  });
  it('bozuk girdi oynatmaz', () => {
    expect(moveFrame(NaN, ms, hit, 6)).toBe(-1);
    expect(moveFrame(0, [], 0)).toBe(-1);
    expect(moveFrame(-5, ms, hit)).toBe(0);
  });
  it('sarsıntı 2 px, 80 ms', () => {
    expect([-1, 0, 39, 40, 79, 80].map(joltAt)).toEqual([0, 2, 2, -1, -1, 0]);
    expect(joltAt(Infinity)).toBe(0);
  });
});

describe('hareketin akışı', () => {
  it('oturunca bir kez, sırayla; sonra poz (0. kare) ve bekleyiş', () => {
    const r = new MoveRun();
    r.arrive(true);
    expect(play(r, 1000, 1000 + MOVE_REST + total + 50, 16)).toEqual([-1, 0, 1, 2, 3, 4, 5, 6, -1]);
    const end = r.step(1000 + MOVE_REST + total + 60, true, m);
    expect(end.idle).toBeLessThan(100);
    expect(idleFrame(end.idle, 5)).toBe(0);
    expect(play(r, 5000, 9000, 50)).toEqual([-1]);
  });
  it('yavaş cihazda süre aynı kalır, vuruş yine görünür', () => {
    for (const dt of [90, 170, 400, 900]) {
      const r = new MoveRun();
      r.arrive(true);
      const seen: number[] = [];
      let end = 0;
      r.step(0, true, m);
      for (let t = MOVE_REST; !end; t += dt) {
        const { f } = r.step(t, true, m);
        if (f < 0) end = t;
        else seen.push(f);
      }
      expect(seen, `${dt}`).toContain(hit);
      expect(end - MOVE_REST, `${dt}`).toBeLessThanOrEqual(total + 2 * dt);
    }
  });
  it('kayarken başlamaz ve poz durur; art arda geçişte ara sayfada oynamaz', () => {
    const r = new MoveRun(-777);
    for (let k = 0; k < 6; k++) {
      r.arrive(true);
      expect(play(r, k * 300, k * 300 + 220, 16, false)).toEqual([-1]);
      expect(r.step(k * 300 + 221, false, m).idle).toBe(0);
      expect(play(r, k * 300 + 224, k * 300 + 299, 16)).toEqual([-1]);
    }
    expect(play(r, 1800, 2000, 16)).toContain(0);
  });
  it('yeni geçiş süren hareketi keser', () => {
    const r = new MoveRun();
    r.arrive(true);
    play(r, 0, MOVE_REST + 250, 10);
    expect(r.playing).toBe(true);
    r.arrive(true);
    expect(r.playing).toBe(false);
    expect(r.step(MOVE_REST + 260, false, m)).toEqual({ f: -1, idle: 0, jolt: 0 });
  });
  it('hareketi olmayan, kilitli ya da "azalt": bekleyiş kaldığı yerden', () => {
    const r = new MoveRun(100);
    r.arrive(false);
    expect(r.step(1000, true, m)).toEqual({ f: -1, idle: 900, jolt: 0 });
    expect(play(r, 1000, 4000, 16)).toEqual([-1]);
  });
  it('doku geç gelirse oynar, 1,2 sn geçerse pozda kalır', () => {
    const r = new MoveRun();
    r.arrive(true);
    play(r, 0, MOVE_LATE - 100, 20, true, null);
    expect(r.step(MOVE_LATE - 50, true, m).f).toBe(0);
    r.arrive(true);
    play(r, 5000, 5000 + MOVE_LATE + 40, 20, true, null);
    expect(play(r, 5000 + MOVE_LATE + 60, 9000, 20)).toEqual([-1]);
  });
});
