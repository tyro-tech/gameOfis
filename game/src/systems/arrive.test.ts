import { contentPersonas } from './self-murat';
import { describe, expect, it } from 'vitest';
import { ARRIVE, PERSONA } from '../data';
import { arrivePanel } from './arrive';

// gizli Murat Bey'in varış paneli yok (cuts.ts morningShort atlar; self-murat.test.ts)
const personas = contentPersonas(Object.keys(PERSONA));
/** n günlük sabahları sırayla üret (dünkü tür bir sonrakine aktarılır). */
function week(p: string, n: number, runs = 0) {
  let last: string | null = null;
  const out: ReturnType<typeof arrivePanel>[] = [];
  for (let d = 0; d < n; d++) {
    const a = arrivePanel(p, d, runs + d, last);
    last = a.kind;
    out.push(a);
  }
  return out;
}

describe('sabah varışı', () => {
  it('her karakterde tek panel, ≤90 karakter, dünküyle aynı tür üst üste gelmez', () => {
    for (const p of personas) {
      const W = week(p, 40);
      for (let i = 0; i < W.length; i++) {
        const t = W[i].panel.t as string;
        expect(t.length, p).toBeGreaterThan(0);
        if (W[i].kind !== 'murat') expect([...t].length, p).toBeLessThanOrEqual(90);
        if (i) expect(W[i].kind, `${p} gün ${i}`).not.toBe(W[i - 1].kind);
      }
      // ağırlığı olan bütün türler görülür
      const seen = new Set(W.map((a) => a.kind));
      for (const [k, w] of Object.entries(ARRIVE.w[p]))
        if (w > 0) expect(seen.has(k as never), `${p} ${k}`).toBe(true);
    }
  });
  it('karakterin dosyası olasılığı belirler: Mahmut en çok çay ocağında, Nuri en çok lobide', () => {
    const count = (p: string, k: string) => week(p, 400).filter((a) => a.kind === k).length;
    expect(count('mahmut', 'murat')).toBeGreaterThan(count('mahmut', 'masa') * 2);
    expect(count('nuri', 'lobi')).toBeGreaterThan(count('nuri', 'turnike') * 2);
    expect(count('ibo', 'masa')).toBeGreaterThan(count('ibo', 'turnike'));
  });
  it('aynı gün + run + karakter = aynı sabah; farklı karakter farklı sabah', () => {
    expect(arrivePanel('pinar', 3, 5, 'masa')).toEqual(arrivePanel('pinar', 3, 5, 'masa'));
    const texts = new Set(personas.map((p) => arrivePanel(p, 3, 5, null).panel.t));
    expect(texts.size).toBeGreaterThan(personas.length / 2);
  });
  it('her karakterin bütün türlerde kendi paneli var', () => {
    for (const k of ['turnike', 'lobi', 'masa'] as const)
      for (const p of personas) expect(ARRIVE[k][p]?.length, `${k}/${p}`).toBeGreaterThanOrEqual(2);
  });
});
