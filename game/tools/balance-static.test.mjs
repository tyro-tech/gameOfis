import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { analyze, dpsAt } from './balance-static.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const WD = JSON.parse(readFileSync(path.join(here, '../src/data/wd.json'), 'utf8'));

const w = (dmg, cd, n) => ({ name: 'x', dmg, cd, n });

describe('balance-static (statik denge ön kontrolü)', () => {
  it('DPS = hasar × adet / bekleme; bekleme yoksa ölçülmez', () => {
    expect(dpsAt(w([10], [2], [3]), 0)).toBe(15);
    expect(dpsAt({ dmg: [10] }, 0)).toBeNull();
  });
  it('bant içi veri PASS', () => {
    const wd = {
      a: w([10, 20, 50], [1, 1, 1]),
      b: w([12, 24, 60], [1, 1, 1]),
      c: w([8, 16, 40], [1, 1, 1]),
      ae: { ...w([100], [1]), evo: 1, base: 'a' },
    };
    expect(analyze(wd).verdict).toBe('PASS');
  });
  it('kademede düşen hasar ve son kademeden zayıf evrim FAIL', () => {
    const r = analyze({
      a: w([10, 8, 50], [1, 1, 1]),
      b: w([10, 20, 50], [1, 1, 1]),
      be: { ...w([40], [1]), evo: 1, base: 'b' },
    });
    expect(r.verdict).toBe('FAIL');
    expect(r.findings.filter((f) => f.level === 'FAIL').map((f) => f.id)).toEqual(['a', 'be']);
  });
  it('ölçülemeyen tek veri sahte yeşil vermez: NOT ASSESSED', () => {
    expect(analyze({ a: { name: 'alan', dmg: [3, 6, 10], r: [24, 32, 42] } }).verdict).toBe('NOT ASSESSED');
  });
  it('gerçek wd.json taranır, veri hatası (FAIL) yok', () => {
    const r = analyze(WD);
    expect(r.rows.length).toBeGreaterThan(10);
    expect(r.findings.filter((f) => f.level === 'FAIL')).toEqual([]);
  });
});
