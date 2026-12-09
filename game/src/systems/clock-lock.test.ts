import { describe, expect, it } from 'vitest';
import { ClockLock, LOCKS } from './clock-lock';

describe('clock-lock: tek saat kilidi', () => {
  it('kilit yokken saat akar, dünya donuk değil', () => {
    const c = new ClockLock();
    expect(c.held).toBe(false);
    expect(c.world).toBe(false);
    expect(c.holders()).toEqual([]);
  });

  it('kapsam: giriş kartı dünyayı dondurur; m55/gm/lider yalnız saati', () => {
    const c = new ClockLock();
    c.set('m55', true);
    expect(c.held).toBe(true);
    expect(c.world).toBe(false);
    c.set('intro', true, 7.8);
    expect(c.world).toBe(true);
    expect(LOCKS.intro.scope).toBe('world');
    for (const s of ['boss', 'm55', 'gm', 'lead'] as const) expect(LOCKS[s].scope).toBe('clock'); // F5O: boss sahada
  });

  it('üst üste binme: biri kalkınca öteki sürer; sonuncu kalkınca saat akar', () => {
    const c = new ClockLock();
    c.set('lead', true);
    c.set('m55', true);
    c.set('lead', false); // lider serbest kaldı
    expect(c.held).toBe(true);
    expect(c.holders()).toEqual(['m55']);
    expect(c.why()).toEqual(['Son Dakika Müdürü ayakta']);
    c.set('m55', false);
    expect(c.held).toBe(false);
  });

  it('sahiplik: aynı kaynak iki kez alınca tek kilit; bırakan yalnız kendini bırakır', () => {
    const c = new ClockLock();
    c.set('gm', true);
    c.set('gm', true);
    c.set('lead', true);
    c.set('gm', false);
    expect(c.holders()).toEqual(['lead']);
    c.set('intro', false); // tutmadığı kilidi bırakmak bir şey yapmaz
    expect(c.holders()).toEqual(['lead']);
  });

  it('holders sabit sırada (ekleniş sırasından bağımsız)', () => {
    const c = new ClockLock();
    c.set('lead', true);
    c.set('intro', true, 5);
    c.set('m55', true);
    expect(c.holders()).toEqual(['intro', 'm55', 'lead']);
  });

  it('süreli kilit: süre dolunca kalkar ve tick onu döndürür (eski LockWatch eşiği: >= limit)', () => {
    const c = new ClockLock();
    c.set('intro', true, 1);
    expect(c.tick(0.5)).toEqual([]);
    expect(c.has('intro')).toBe(true);
    expect(c.tick(0.5)).toEqual(['intro']);
    expect(c.has('intro')).toBe(false);
    expect(c.tick(1)).toEqual([]); // bir kez
  });

  it('süreli kilidi yeniden almak süreyi yeniler; süresiz kilitler tick ile kalkmaz', () => {
    const c = new ClockLock();
    c.set('intro', true, 1);
    c.set('m55', true);
    c.tick(0.9);
    c.set('intro', true, 1); // ikinci kart: süre baştan
    expect(c.tick(0.9)).toEqual([]);
    expect(c.tick(0.2)).toEqual(['intro']);
    expect(c.tick(1e9)).toEqual([]);
    expect(c.has('m55')).toBe(true);
  });

  it('bozuk girdi: NaN/0/negatif dt hiçbir şey yapmaz; bozuk ttl kilit almaz (sonsuz kilit yok)', () => {
    const c = new ClockLock();
    c.set('intro', true, 1);
    for (const dt of [NaN, 0, -1]) expect(c.tick(dt)).toEqual([]);
    expect(c.has('intro')).toBe(true);
    c.set('gm', true, NaN);
    c.set('lead', true, 0);
    c.set('m55', true, -3);
    expect(c.holders()).toEqual(['intro']);
  });

  it('clear: run başında hepsi kalkar', () => {
    const c = new ClockLock();
    c.set('intro', true, 3);
    c.set('lead', true);
    c.clear();
    expect(c.held).toBe(false);
  });
});
