import { describe, expect, it } from 'vitest';
import { ARM_PC, ARM_TOUCH, SLOP, STAMP_DROP, STAMP_MS, TapPick } from './tap-pick';

const T0 = 1000,
  ARMED = T0 + ARM_TOUCH;

describe('tek dokunuşla kart seçimi (ONAY mührü)', () => {
  it('açılıştan sonraki 0,5 sn dokunuş yok sayılır, PC kilidi 0,35 sn', () => {
    const h = new TapPick(T0);
    expect(h.down(1, 0, 10, 10, T0 + ARM_TOUCH - 1, true)).toBe(false);
    expect(h.up(1, 0)).toBe(-1);
    expect(h.keyOk(T0 + ARM_PC - 1)).toBe(false);
    expect(h.keyOk(T0 + ARM_PC)).toBe(true);
    expect(h.down(1, 0, 10, 10, ARMED, true)).toBe(true);
    expect(h.card).toBe(0);
  });

  it('kartta basıp aynı kartta bırakınca seçer (basılı tutma yok, süre beklemez)', () => {
    const h = new TapPick(T0);
    h.down(1, 2, 0, 0, ARMED, true);
    expect(h.up(1, 2)).toBe(2);
    expect(h.card).toBe(-1);
    const m = new TapPick(T0);
    m.down(0, 1, 0, 0, T0 + ARM_PC, false); // fare: kilit 0,35 sn
    expect(m.up(0, 1)).toBe(1);
  });

  it('joystick parmağı: kartta başlamayan basış kartta kalksa da seçmez', () => {
    const h = new TapPick(T0);
    expect(h.up(7, 1)).toBe(-1);
    // kilit içinde başlayan basış da yok sayılır; kilit geçtikten sonra kalkınca seçmez
    expect(h.down(8, 0, 0, 0, T0 + 100, true)).toBe(false);
    expect(h.up(8, 0)).toBe(-1);
  });

  it(`${SLOP} px'ten fazla kayma ya da karttan çıkma iptal eder`, () => {
    const h = new TapPick(T0);
    h.down(1, 0, 0, 0, ARMED, true);
    h.move(1, SLOP, 0);
    expect(h.card).toBe(0);
    h.move(1, SLOP + 1, 0);
    expect(h.card).toBe(-1);
    h.move(1, 0, 0); // geri gelmek canlandırmaz
    expect(h.up(1, 0)).toBe(-1);
    h.down(1, 1, 0, 0, ARMED + 100, true);
    h.leave(1, 1);
    expect(h.up(1, 1)).toBe(-1);
    h.down(1, 2, 0, 0, ARMED + 200, true);
    h.move(1, NaN, 0); // bozuk koordinat: iptal (seçmez)
    expect(h.up(1, 2)).toBe(-1);
  });

  it('başka kartta bırakma seçmez', () => {
    const h = new TapPick(T0);
    h.down(1, 0, 0, 0, ARMED, true);
    expect(h.up(1, 1)).toBe(-1);
    h.down(1, 0, 0, 0, ARMED, true);
    expect(h.up(1, -1)).toBe(-1);
  });

  it('ikinci parmak yok sayılır', () => {
    const h = new TapPick(T0);
    h.down(1, 0, 0, 0, ARMED, true);
    expect(h.down(2, 1, 0, 0, ARMED + 10, true)).toBe(false);
    expect(h.up(2, 1)).toBe(-1);
    expect(h.up(1, 0)).toBe(0);
  });

  it('cancel basışı bırakır', () => {
    const h = new TapPick(T0);
    h.down(1, 0, 0, 0, ARMED, true);
    h.cancel();
    expect(h.up(1, 0)).toBe(-1);
  });

  it('mühür akışı kısa: iniş toplamın içinde, toplam ≤ 0,4 sn', () => {
    expect(STAMP_DROP).toBeLessThan(STAMP_MS);
    expect(STAMP_MS).toBeLessThanOrEqual(400);
  });
});

describe('basılı tut: ayrıntı (Faz D §3.9)', () => {
  it('HOLD_MS kaymadan basılı → kart; iptal edilince bırakmak seçmez', async () => {
    const { HOLD_MS } = await import('./tap-pick');
    const p = new TapPick(0),
      t0 = ARM_TOUCH + 10;
    expect(p.down(1, 2, 100, 100, t0, true)).toBe(true);
    expect(p.held(t0 + HOLD_MS - 1)).toBe(-1);
    expect(p.held(t0 + HOLD_MS)).toBe(2);
    p.cancel(); // ayrıntı açıldı
    expect(p.up(1, 2)).toBe(-1);
  });
  it('kayan parmak basılı tutma sayılmaz', async () => {
    const { HOLD_MS } = await import('./tap-pick');
    const p = new TapPick(0),
      t0 = ARM_TOUCH + 10;
    p.down(1, 0, 100, 100, t0, true);
    p.move(1, 100 + SLOP + 1, 100);
    expect(p.held(t0 + HOLD_MS + 50)).toBe(-1);
  });
});
