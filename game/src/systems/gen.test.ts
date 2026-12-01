import { describe, expect, it } from 'vitest';
import { freshPick, freshness, layerSeed, recentOf, remember, type Hist } from './gen';
import { Rng } from './rng';

const items = ['a', 'b', 'c', 'd'].map((id) => ({ id, w: 1 }));
const pick = (recent: string[], r: number) =>
  freshPick(
    items,
    (t) => t.id,
    (t) => t.w,
    recent,
    r,
  ).id;

describe('dinamik üretim çekirdeği', () => {
  it('katman tohumları bağımsız ve tekrarlanabilir', () => {
    expect(layerSeed('mood', 'pinar', 3, 5)).toBe(layerSeed('mood', 'pinar', 3, 5));
    expect(layerSeed('mood', 'pinar', 3, 5)).not.toBe(layerSeed('intro', 'pinar', 3, 5));
    expect(layerSeed('mood', 'pinar', 3, 5)).not.toBe(layerSeed('mood', 'serkan', 3, 5));
  });
  it('bir önceki seçim hiç gelmez', () => {
    for (let i = 0; i < 200; i++) expect(pick(['b'], i / 200)).not.toBe('b');
  });
  it('tek aday varsa o gelir', () => {
    expect(
      freshPick(
        [{ id: 'x' }],
        (t) => t.id,
        () => 1,
        ['x'],
        0.5,
      ).id,
    ).toBe('x');
  });
  it('tazelik: yeni görülen az, eski görülen daha çok, hiç görülmemiş tam', () => {
    const rec = ['a', 'b', 'c'];
    expect(freshness('b', rec)).toBeLessThan(freshness('c', rec));
    expect(freshness('d', rec)).toBe(1);
  });
  it('uzun koşuda dağılım: geçmişle seçilen hiç üst üste tekrar etmez, hepsi gelir', () => {
    const rng = new Rng(7),
      hist: Hist = {},
      seen = new Map<string, number>();
    let prev = '';
    for (let i = 0; i < 400; i++) {
      const id = pick(recentOf(hist, 'L', 'p'), rng.next());
      expect(id).not.toBe(prev);
      prev = id;
      remember(hist, 'L', 'p', id);
      seen.set(id, (seen.get(id) ?? 0) + 1);
    }
    for (const t of items) expect(seen.get(t.id) ?? 0).toBeGreaterThan(60);
  });
  it('ağırlık sırası korunur (tazelikle birlikte)', () => {
    const W = [
      { id: 'sık', w: 6 },
      { id: 'orta', w: 3 },
      { id: 'nadir', w: 1 },
    ];
    const rng = new Rng(3),
      hist: Hist = {},
      n = new Map<string, number>();
    for (let i = 0; i < 3000; i++) {
      const t = freshPick(
        W,
        (x) => x.id,
        (x) => x.w,
        recentOf(hist, 'L', 'p'),
        rng.next(),
      );
      remember(hist, 'L', 'p', t.id);
      n.set(t.id, (n.get(t.id) ?? 0) + 1);
    }
    expect(n.get('sık')!).toBeGreaterThan(n.get('orta')!);
    expect(n.get('orta')!).toBeGreaterThan(n.get('nadir')!);
  });
  it('geçmiş: en yeni başta, en çok 6, aynı mesaide çift yazmaz', () => {
    const h: Hist = {};
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) remember(h, 'L', 'p', id);
    remember(h, 'L', 'p', 'g');
    expect(recentOf(h, 'L', 'p')).toEqual(['g', 'f', 'e', 'd', 'c', 'b']);
  });
});
