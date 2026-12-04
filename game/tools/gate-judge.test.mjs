import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { judge, sentinelOf, SENTINEL_SKIP } from './gate-judge.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const TG = JSON.parse(readFileSync(path.join(here, '../src/data/balance.json'), 'utf8')).targets;

describe('judge (denge kapısı yargısı)', () => {
  const hard = { tol: 0.15, red: true };
  it('aralık içi OK, sınırsız uç her değeri kabul eder', () => {
    expect(judge(20, [15, 25], hard)).toBe('OK');
    expect(judge(15, [15, 25], hard)).toBe('OK');
    expect(judge(999, [3, null], hard)).toBe('OK');
    expect(judge(-5, [null, 0.2], hard)).toBe('OK');
  });
  it('tolerans içi UYARI, dışı KIRMIZI (alt ve üst uç)', () => {
    expect(judge(13, [15, 25], hard)).toBe('UYARI'); // %13 altta
    expect(judge(12, [15, 25], hard)).toBe('KIRMIZI'); // %20 altta
    expect(judge(28, [15, 25], hard)).toBe('UYARI'); // %12 üstte
    expect(judge(29, [15, 25], hard)).toBe('KIRMIZI'); // %16 üstte
  });
  it('KIRMIZI veremeyen ölçü en çok UYARI', () => {
    expect(judge(1, [15, 25], { tol: 0.15, red: false })).toBe('UYARI');
  });
  it('veri yoksa VERİ YOK (null, NaN)', () => {
    expect(judge(null, [15, 25], hard)).toBe('VERİ YOK');
    expect(judge(Number.NaN, [15, 25], hard)).toBe('VERİ YOK');
  });
  it('nöbetçi tolerans × 2: %15–30 arası UYARI, %30 dışı KIRMIZI', () => {
    const s = { tol: TG.tol * sentinelOf(TG).tolMul, red: true };
    expect(judge(12, [15, 25], s)).toBe('UYARI'); // %20 altta: hızlı kapıda KIRMIZI, nöbetçide değil
    expect(judge(10, [15, 25], s)).toBe('KIRMIZI'); // %33 altta
    expect(judge(32, [15, 25], s)).toBe('UYARI'); // %28 üstte
    expect(judge(33, [15, 25], s)).toBe('KIRMIZI'); // %32 üstte
  });
});

describe('nöbetçi kapsamı (balance.json targets ile tutarlı)', () => {
  const S = sentinelOf(TG);
  it('satırlar mevcut profil ve gün; kısa mesai 16 koşu', () => {
    for (const [p, d] of S.rows) {
      expect(TG.profiles[p]).toBeTruthy();
      expect(TG.days[d]).not.toBeUndefined();
    }
    expect(S.rows.length * S.n * 4).toBe(16);
  });
  it('ölçüler hard altkümesi, floorPm hariç, her biri iki satır için hızlı bandı tanımlı', () => {
    expect(S.metrics.length).toBeGreaterThan(0);
    for (const id of S.metrics) expect(TG.hard).toContain(id);
    for (const id of SENTINEL_SKIP) expect(S.metrics).not.toContain(id);
    for (const id of S.metrics)
      for (const [p] of S.rows) {
        const t = TG.metrics[id];
        const key = Object.keys(t).find((k) => !k.startsWith('_') && k.split(',').includes(p));
        expect(key, `${id} ${p}`).toBeTruthy();
        const v = t[key].pzt1 ?? t[key];
        expect(Array.isArray(v.quick), `${id} ${p} quick`).toBe(true);
      }
  });
});
