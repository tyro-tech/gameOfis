import { describe, expect, it } from 'vitest';
import {
  POP_T,
  SURV,
  survAbsorb,
  survCard,
  survGlow,
  survInit,
  survKill,
  survStep,
  survView,
  type SurvData,
  type SurvHost,
} from './survival';
import { toolLine } from '../ui/persona-info';
import QUIP from '../data/quip.json';

type Host = SurvHost & { fx: number; txt: string[]; quips: string[] };
const host = (persona: string, hp = 100, maxHp = 140): Host => {
  const h: Host = {
    persona,
    surv: survInit(),
    invulnT: 0,
    p: { x: 0, y: 0, hp, maxHp },
    fx: 0,
    txt: [],
    quips: [],
    floatText: (_x, _y, t) => void h.txt.push(t),
    addFx: () => void h.fx++,
    survQuip: (k) => void h.quips.push(k),
  };
  return h;
};
/** onaysız kopya (kapı testi) */
const SHUT: SurvData = { ...SURV, approved: false };
const OFF: SurvData = { ...SURV, on: 0 };

describe('hayatta kalma aracı (survival.json)', () => {
  it('yalnız alt üçlüde; sayılar sayı, renk #rrggbb', () => {
    expect(Object.keys(SURV.p).sort()).toEqual(['huseyin', 'nuri', 'pinar']);
    for (const c of Object.values(SURV.p)) {
      expect(c.c).toMatch(/^#[0-9a-f]{6}$/);
      for (const k of ['cap', 'delay', 'regen', 'per', 'capPs', 'cd', 'inv'] as const)
        if (k in c) expect(typeof c[k], k).toBe('number');
    }
    expect(SURV.quip).toBeGreaterThan(0);
    expect(SURV.quip).toBeLessThanOrEqual(1);
  });
  it('onaylı metin: ad ≤ 14, kart satırı ≤ 40, kısa yazı ≤ 14; replik havuzu 4', () => {
    for (const c of Object.values(SURV.p)) {
      expect(c.name!.length).toBeLessThanOrEqual(14);
      expect(c.desc!.length).toBeLessThanOrEqual(40);
      for (const s of [c.brk, c.hit]) if (s) expect(s.length).toBeLessThanOrEqual(14);
    }
    const Q = QUIP as Record<string, Record<string, string[]>>;
    expect(Q.pinar.brk).toHaveLength(4);
    expect(Q.huseyin.ward).toHaveLength(4);
  });
  it('diğer personalarda nötr', () => {
    const h = host('mahmut');
    survStep(h, 1);
    survKill(h);
    expect(survAbsorb(h, 10)).toBe(10);
    expect(h.p.hp).toBe(100);
    expect(survGlow(h)).toBeNull();
    expect(survView(h)).toBeNull();
    expect(toolLine('mahmut')).toBeNull();
  });
  it('on 0: araç yok (Pınar hasarı olduğu gibi alır)', () => {
    const h = host('pinar');
    survStep(h, 0.1, OFF);
    expect(survAbsorb(h, 10, OFF)).toBe(10);
    expect(survView(h, OFF)).toBeNull();
    expect(survCard('pinar', OFF)).toBeNull();
  });
  it('sınır durumları: 0, negatif, NaN hasar dokunmaz', () => {
    const h = host('pinar');
    survStep(h, 0.01);
    const sh = h.surv.sh;
    expect(survAbsorb(h, 0)).toBe(0);
    expect(survAbsorb(h, -5)).toBe(-5);
    expect(survAbsorb(h, NaN)).toBeNaN();
    expect(h.surv.sh).toBe(sh);
  });
  it('Pınar: kalkan dolu başlar, hasarı önce o yer, kırılır, hasarsız kalınca dolar', () => {
    const h = host('pinar'),
      cap = SURV.p.pinar.cap! * 140;
    survStep(h, 0.01);
    expect(h.surv.sh).toBeCloseTo(cap);
    expect(survView(h)).toMatchObject({ k: 'shield', f: 1 });
    expect(survAbsorb(h, cap + 5)).toBeCloseTo(5);
    expect(h.surv.abs).toBeCloseTo(cap);
    expect(h.fx).toBe(1); // kırıldı halkası
    expect(h.txt).toEqual([SURV.p.pinar.brk]);
    expect(h.quips).toEqual(['brk']);
    expect(survView(h)).toMatchObject({ k: 'shield', f: 0 });
    survStep(h, SURV.p.pinar.delay! - 0.1);
    expect(h.surv.sh).toBe(0); // gecikme dolmadı
    for (let i = 0; i < 200; i++) survStep(h, 0.1);
    expect(h.surv.sh).toBeCloseTo(cap);
  });
  it('Pınar: azami can artınca kalkan tavanı da artar (dolum yeni tavana)', () => {
    const h = host('pinar');
    survStep(h, 0.01);
    h.p.maxHp = 200;
    for (let i = 0; i < 200; i++) survStep(h, 0.1);
    expect(h.surv.sh).toBeCloseTo(SURV.p.pinar.cap! * 200);
  });
  it('onaysızken kırılma yazısı ve replik yok, halka ve HUD kalır; kartta satır yok', () => {
    const h = host('pinar');
    survStep(h, 0.01, SHUT);
    survAbsorb(h, 999, SHUT);
    expect(h.fx).toBe(1);
    expect(h.txt).toEqual([]);
    expect(h.quips).toEqual([]);
    expect(survView(h, SHUT)).toMatchObject({ k: 'shield' });
    expect(survCard('pinar', SHUT)).toBeNull();
  });
  it('Nuri: devirme iyileştirir, saniye tavanlı, HUD "+N" bir süre gösterir', () => {
    const h = host('nuri', 50);
    for (let i = 0; i < 100; i++) survKill(h);
    expect(h.p.hp).toBeCloseTo(50 + SURV.p.nuri.capPs!);
    expect(survView(h)).toMatchObject({ k: 'leech', n: 0 });
    survStep(h, 1);
    expect(survView(h)).toMatchObject({ k: 'leech', n: SURV.p.nuri.capPs, a: 1 });
    expect(h.txt).toEqual([]); // floatText yağmuru yok
    survKill(h);
    expect(h.p.hp).toBeCloseTo(50 + SURV.p.nuri.capPs! + SURV.p.nuri.per!);
    survStep(h, POP_T);
    expect(survView(h)).toMatchObject({ k: 'leech', n: 0 });
  });
  it('Nuri: azami canı aşmaz, ölüyü diriltmez', () => {
    const h = host('nuri', 140);
    survKill(h);
    expect(h.p.hp).toBe(140);
    const d = host('nuri', 0);
    survKill(d);
    expect(d.p.hp).toBe(0);
  });
  it('Hüseyin: tutanak bir darbeyi siler, bağışıklık verir, bekler; HUD dolumu', () => {
    const h = host('huseyin');
    expect(survView(h)).toMatchObject({ k: 'ward', ready: true, f: 1 });
    expect(survAbsorb(h, 30)).toBe(0);
    expect(h.surv.abs).toBe(30);
    expect(h.invulnT).toBe(SURV.p.huseyin.inv);
    expect(h.txt).toEqual([SURV.p.huseyin.hit]);
    expect(h.quips).toEqual(['ward']);
    expect(survView(h)).toMatchObject({ k: 'ward', ready: false, f: 0 });
    expect(survAbsorb(h, 30)).toBe(30);
    survStep(h, SURV.p.huseyin.cd! / 2);
    expect((survView(h) as { f: number }).f).toBeCloseTo(0.5);
    survStep(h, SURV.p.huseyin.cd! / 2);
    expect(survGlow(h)).not.toBeNull();
    expect(survAbsorb(h, 30)).toBe(0);
  });
  it('kart satırı: onaylı ad + satır, aracın rengi', () => {
    for (const id of ['pinar', 'nuri', 'huseyin'])
      expect(toolLine(id)).toEqual({ name: SURV.p[id].name, desc: SURV.p[id].desc, c: SURV.p[id].c });
  });
});
