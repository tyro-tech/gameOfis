import { describe, expect, it } from 'vitest';
import { SURV, survAbsorb, survGlow, survInit, survKill, survStep, type SurvHost } from './survival';

const host = (persona: string, hp = 100, maxHp = 140): SurvHost & { fx: number; txt: string[] } => {
  const h = {
    persona,
    surv: survInit(),
    invulnT: 0,
    p: { x: 0, y: 0, hp, maxHp },
    fx: 0,
    txt: [] as string[],
    floatText: (_x: number, _y: number, t: string) => void h.txt.push(t),
    addFx: () => void h.fx++,
  };
  return h;
};

describe('FS1 hayatta kalma aracı (survival.json)', () => {
  it("yalnız alt üçlüde; metin taşımaz (onay Narrative'de)", () => {
    expect(Object.keys(SURV.p).sort()).toEqual(['huseyin', 'nuri', 'pinar']);
    for (const c of Object.values(SURV.p)) {
      expect(c.c).toMatch(/^#[0-9a-f]{6}$/);
      for (const [k, v] of Object.entries(c)) if (k !== 'k' && k !== 'c') expect(typeof v, k).toBe('number');
    }
  });
  it('diğer personalarda nötr', () => {
    const h = host('mahmut');
    survStep(h, 1);
    survKill(h);
    expect(survAbsorb(h, 10)).toBe(10);
    expect(h.p.hp).toBe(100);
    expect(survGlow(h)).toBeNull();
  });
  it('Pınar: kalkan dolu başlar, hasarı önce o yer, hasarsız kalınca dolar', () => {
    const h = host('pinar'),
      cap = SURV.p.pinar.cap! * 140;
    survStep(h, 0.01);
    expect(h.surv.sh).toBeCloseTo(cap);
    expect(survAbsorb(h, cap + 5)).toBeCloseTo(5);
    expect(h.fx).toBe(1); // kırıldı halkası
    survStep(h, SURV.p.pinar.delay! - 0.1);
    expect(h.surv.sh).toBe(0); // gecikme dolmadı
    for (let i = 0; i < 200; i++) survStep(h, 0.1);
    expect(h.surv.sh).toBeCloseTo(cap);
  });
  it('Nuri: devirme iyileştirir, saniye tavanlı, sayı gösterir', () => {
    const h = host('nuri', 50);
    for (let i = 0; i < 100; i++) survKill(h);
    expect(h.p.hp).toBeCloseTo(50 + SURV.p.nuri.capPs!);
    survStep(h, 1);
    expect(h.txt).toEqual([`+${SURV.p.nuri.capPs}`]);
    survKill(h);
    expect(h.p.hp).toBeCloseTo(50 + SURV.p.nuri.capPs! + SURV.p.nuri.per!);
  });
  it('Nuri: azami canı aşmaz, ölüyü diriltmez', () => {
    const h = host('nuri', 140);
    survKill(h);
    expect(h.p.hp).toBe(140);
    const d = host('nuri', 0);
    survKill(d);
    expect(d.p.hp).toBe(0);
  });
  it('Hüseyin: tutanak bir darbeyi siler, bağışıklık verir, bekler', () => {
    const h = host('huseyin');
    expect(survAbsorb(h, 30)).toBe(0);
    expect(h.invulnT).toBe(SURV.p.huseyin.inv);
    expect(survAbsorb(h, 30)).toBe(30);
    survStep(h, SURV.p.huseyin.cd!);
    expect(survGlow(h)).not.toBeNull();
    expect(survAbsorb(h, 30)).toBe(0);
  });
});
