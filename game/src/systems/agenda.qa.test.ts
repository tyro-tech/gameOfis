import { describe, expect, it } from 'vitest';
import { AGENDAS, CURSES, PAY_MAX, PAY_MIN, agendaPay } from './agenda';

/**
 * QA regresyon (T5). Her gündem × lanet çifti için "Ek prim tavanı" satırı yalnız ham toplam gerçekten sınırı
 * aşınca çıkmalı. Köprü Günü (pay 0,85) → 0,85 − 1 = −0,15000000000000002 < PAY_MIN: kayan nokta yüzünden
 * tutanakta sahte "Ek prim tavanı −%15" satırı çıkıyor (agenda.ts agendaPay: `extra !== a + c`).
 * T6'da düzeltildi (PAY_EPS); `it.fails` → `it`.
 */
const EPS = 1e-9;
describe('agendaPay tavan satırı (kayan nokta)', () => {
  it('sınır aşılmadıkça "Ek prim tavanı" satırı çıkmaz', () => {
    for (const ag of [undefined, ...AGENDAS])
      for (const cu of [undefined, ...CURSES])
        for (const win of [true, false]) {
          const a = (ag?.fx.pay ?? 1) - 1,
            c = win ? (cu?.fx.pay ?? 1) - 1 : 0,
            raw = a + c,
            real = raw < PAY_MIN - EPS || raw > PAY_MAX + EPS,
            why = agendaPay(ag?.id, cu?.id, win).why;
          expect(
            why.some((w) => w.startsWith('Ek prim tavanı')),
            `${ag?.id}+${cu?.id} win=${win}`,
          ).toBe(real);
        }
  });
});
