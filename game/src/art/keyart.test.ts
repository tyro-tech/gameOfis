import { describe, expect, it } from 'vitest';
import { KA_FEET, KA_MIN_W, KA_SIGN_Y, keyArtLayout } from './keyart';

describe('keyArtLayout', () => {
  it('aynı genişlik = aynı resim (deterministik)', () => {
    expect(keyArtLayout(240)).toEqual(keyArtLayout(240));
  });
  it('en dar genişlik KA_MIN_W, kompozisyon ortadan', () => {
    const L = keyArtLayout(120);
    expect(L.w).toBe(KA_MIN_W);
    expect(L.c).toBe(KA_MIN_W / 2);
  });
  it('24. kat en son yanar ve tabela hizasında', () => {
    const { windows } = keyArtLayout(200);
    const first24 = windows.findIndex((w) => w.k24);
    expect(first24).toBeGreaterThan(10);
    expect(windows.slice(first24).every((w) => w.k24)).toBe(true);
    for (const w of windows.filter((x) => x.k24)) expect(w.y).toBeGreaterThan(KA_SIGN_Y);
  });
  it('dört kahraman sırt sırta: soldakiler sola, sağdakiler sağa; zombiler içe bakar', () => {
    const L = keyArtLayout(200);
    expect(L.heroes.map((h) => h.flip)).toEqual([true, true, false, false]);
    expect(L.heroes.every((h) => h.feet === KA_FEET)).toBe(true);
    for (const z of L.zombies) expect(z.flip).toBe(z.x > L.c);
  });
});
