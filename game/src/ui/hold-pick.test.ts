import { describe, expect, it } from 'vitest';
import { ARM_PC, ARM_TOUCH, HOLD_DEFAULT, HoldPick, SLOP, holdLabel, holdStep } from './hold-pick';

const T0 = 1000,
  ARMED = T0 + ARM_TOUCH;

describe('basılı tutarak kart seçimi', () => {
  it('açılıştan sonraki 0,5 sn dokunuş yok sayılır, PC kilidi 0,35 sn', () => {
    const h = new HoldPick(T0, HOLD_DEFAULT);
    expect(h.down(1, 0, 10, 10, T0 + ARM_TOUCH - 1, true)).toBe(false);
    expect(h.tick(T0 + 5000).pick).toBe(-1);
    expect(h.keyOk(T0 + ARM_PC - 1)).toBe(false);
    expect(h.keyOk(T0 + ARM_PC)).toBe(true);
    expect(h.down(1, 0, 10, 10, ARMED, true)).toBe(true);
  });

  it('0,8 sn basılı tutunca seçer; doluluk zamanla artar', () => {
    const h = new HoldPick(T0, 800);
    h.down(1, 2, 0, 0, ARMED, true);
    expect(h.tick(ARMED + 400)).toEqual({ card: 2, k: 0.5, pick: -1 });
    expect(h.tick(ARMED + 800)).toEqual({ card: 2, k: 1, pick: 2 });
    expect(h.tick(ARMED + 900).pick).toBe(-1); // bir kez
  });

  it('erken bırakma seçmez (basılı tutma modunda up seçim döndürmez)', () => {
    const h = new HoldPick(T0, 800);
    h.down(1, 0, 0, 0, ARMED, true);
    expect(h.up(1, 0)).toBe(-1);
    expect(h.tick(ARMED + 2000).pick).toBe(-1);
  });

  it('joystick parmağı: kartta başlamayan basış kartta kalksa da seçmez', () => {
    const h = new HoldPick(T0, 0);
    expect(h.up(7, 1)).toBe(-1);
    expect(h.enter(7, 1, 0, 0, ARMED)).toBe(false);
    expect(h.tick(ARMED + 3000).pick).toBe(-1);
  });

  it(`${SLOP} px'ten fazla kayma ya da karttan çıkma iptal eder`, () => {
    const h = new HoldPick(T0, 800);
    h.down(1, 0, 0, 0, ARMED, true);
    h.move(1, SLOP, 0);
    expect(h.tick(ARMED + 100).card).toBe(0);
    h.move(1, SLOP + 1, 0);
    expect(h.tick(ARMED + 900)).toEqual({ card: -1, k: 0, pick: -1 });
    h.up(1, -1);
    h.down(1, 1, 0, 0, ARMED + 1000, true);
    h.leave(1, 1);
    expect(h.tick(ARMED + 3000).pick).toBe(-1);
  });

  it('basılıyken başka karta kayınca o kartta sıfırdan başlar', () => {
    const h = new HoldPick(T0, 800);
    h.down(1, 0, 0, 0, ARMED, true);
    h.leave(1, 0);
    expect(h.enter(1, 1, 0, 100, ARMED + 600)).toBe(true);
    expect(h.tick(ARMED + 1000)).toEqual({ card: 1, k: 0.5, pick: -1 });
    expect(h.tick(ARMED + 1400).pick).toBe(1);
  });

  it('ikinci parmak yok sayılır', () => {
    const h = new HoldPick(T0, 800);
    h.down(1, 0, 0, 0, ARMED, true);
    expect(h.down(2, 1, 0, 0, ARMED + 10, true)).toBe(false);
    expect(h.up(2, 1)).toBe(-1);
    expect(h.tick(ARMED + 800).pick).toBe(0);
  });

  it('Dokun modu ve fare: kartta basıp aynı kartta bırakınca anında seçer', () => {
    const t = new HoldPick(T0, 0);
    t.down(1, 2, 0, 0, ARMED, true);
    expect(t.tick(ARMED + 5000).pick).toBe(-1); // süreyle seçmez
    expect(t.up(1, 2)).toBe(2);
    const m = new HoldPick(T0, 2500);
    m.down(0, 1, 0, 0, T0 + ARM_PC, false); // fare: kilit 0,35 sn, basılı tutma yok
    expect(m.up(0, 0)).toBe(-1); // başka kartta bıraktı
    m.down(0, 1, 0, 0, T0 + ARM_PC, false);
    expect(m.up(0, 1)).toBe(1);
  });

  it('ayar adımları ve etiketleri', () => {
    expect(holdLabel(0)).toBe('Dokun (hemen)');
    expect(holdLabel(500)).toBe('Kısa 0,5 sn');
    expect(holdLabel(800)).toBe('Normal 0,8 sn');
    expect(holdLabel(1500)).toBe('Uzun 1,5 sn');
    expect(holdLabel(2500)).toBe('Çok uzun 2,5 sn');
    expect(holdStep(800, 1)).toBe(1500);
    expect(holdStep(0, -1)).toBe(0);
    expect(holdStep(2500, 1)).toBe(2500);
    expect(holdStep(777, -1)).toBe(500);
  });
});
