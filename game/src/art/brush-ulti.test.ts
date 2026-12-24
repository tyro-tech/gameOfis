import { describe, expect, it, vi } from 'vitest';

vi.mock('../systems/audio', () => ({ Audio: { sfx: vi.fn() } }));

import type { Cell } from './brush-fx';
import {
  BANDS,
  BLAST_T,
  FORM_R,
  shadeBlastCell,
  CAST_R,
  GUST_L,
  GUST_W,
  PULL_N,
  SPIN_R,
  SPIN_T,
  ULTI_BRUSH,
  blastCell,
  pullCell,
  ringRuns,
  spinCell,
  ultiJobs,
  type UltiForm,
} from './brush-ulti';
import { galeCell } from './brush-line';
import { BRUSH } from './brush-table';
import { PERSONA, type PersonaId } from '../data';
import { ultiDef } from '../systems/ulti';
import { nearPath, shelf } from '../systems/brush-view';

const reach = (c: Cell) => {
  let m = 0;
  for (let i = 0; i < c.d.length; i++)
    if (c.d[i]) m = Math.max(m, Math.hypot((i % c.w) - c.ax, Math.floor(i / c.w) - c.ay));
  return m;
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const whole = (cell: (h: number) => Cell, n: number) => Math.max(...range(n).map((h) => reach(cell(h))));
const LIST = Object.entries(ULTI_BRUSH);
const def = (id: string) => ultiDef(id as PersonaId) as unknown as Record<string, number>;

describe('ulti fırçası', () => {
  it('on bir karakterin kaydı var, malzemesi kendi silahından, biçimleri ayrı', () => {
    expect(LIST.map(([k]) => k).sort()).toEqual(Object.keys(PERSONA).sort());
    for (const [k, u] of LIST) expect(BRUSH[u!.of], k).toBeTruthy();
    expect(new Set(LIST.map(([, u]) => u!.form)).size).toBe(LIST.length);
  });
  it('bir kez: dönüş ≤ 0,4 sn, dağılma dahil ≤ 1,15 sn; dönüş yarıçapını aşmaz', () => {
    expect(SPIN_T[5]).toBeLessThanOrEqual(0.4);
    expect(SPIN_T[SPIN_T.length - 1]).toBeLessThanOrEqual(1.15);
    expect([...SPIN_T].sort((a, b) => a - b)).toEqual([...SPIN_T]);
    for (const [form, R] of [
      ['swirl', SPIN_R],
      ['enso', SPIN_R],
      ['hush', SPIN_R],
      ['bolt', CAST_R],
      ['gale', CAST_R],
      ['fax', def('mahmut').r],
      ['rewind', def('ibo').r],
      ['rose', def('nuri').r],
      ['shade', 128],
      ['tea', SPIN_R],
    ] as [UltiForm, number][]) {
      expect(FORM_R[form] ?? SPIN_R, form).toBe(R);
      const m = whole((h) => spinCell(form, 4, h), BANDS);
      expect(m, form).toBeGreaterThan(R * 0.85);
      expect(m, form).toBeLessThanOrEqual(R + 12);
    }
  });
  it('Serkan: sarmal çekim yarıçapında başlar, patlama tam hasar yarıçapında', () => {
    const { r, blastR } = def('serkan'),
      first = whole((h) => pullCell(r, 1, h), BANDS);
    expect(first).toBeLessThanOrEqual(r + 0.75);
    expect(first).toBeGreaterThan(r * 0.92);
    expect(whole((h) => pullCell(r, PULL_N - 1, h), BANDS)).toBeLessThan(r * 0.35);
    for (let f = 0; f < BLAST_T.length; f++)
      expect(
        whole((h) => blastCell(blastR, f, h), 2),
        `f${f}`,
      ).toBeLessThanOrEqual(blastR + 0.75);
    expect(whole((h) => blastCell(blastR, 1, h), 2)).toBeGreaterThan(blastR - 2);
  });
  it('alanı olan ulti: şekil o alanın dışına taşmaz (Mahmut itme, İbrahim dondurma, Nuri tarafa geçirme)', () => {
    for (const [form, id] of [
      ['fax', 'mahmut'],
      ['rewind', 'ibo'],
      ['rose', 'nuri'],
    ] as [UltiForm, string][])
      for (let f = 0; f < SPIN_T.length; f++)
        expect(
          whole((h) => spinCell(form, f, h), BANDS),
          `${id} f${f}`,
        ).toBeLessThanOrEqual(def(id).r + 6);
  });
  it('Mehmet: kopyanın dağılışı tam hasar yarıçapında', () => {
    const R = def('mehmet').blastR;
    for (let f = 0; f < BLAST_T.length; f++) {
      const m = whole((h) => shadeBlastCell(R, f, h), 2);
      expect(m, `f${f}`).toBeLessThanOrEqual(R + 0.75);
      if (f > 0 && f < 4) expect(m, `f${f}`).toBeGreaterThan(R - 4);
    }
  });
  it('Erhan: cephe şeridi çapanın (ön çizgi) önüne geçmez', () => {
    const c = galeCell(0, GUST_L, GUST_W, 0, 2);
    let far = -999;
    for (let i = 0; i < c.d.length; i++) if (c.d[i]) far = Math.max(far, (i % c.w) - c.ax);
    expect(far).toBeLessThanOrEqual(1);
    expect(far).toBeGreaterThan(-8);
  });
  it('görüş halkası: satırlar yarıçapta, görüş dışı satır yok', () => {
    const v = [-60, -90, 60, 90] as const,
      r = ringRuns(0, 0, 80, 3, [4, 1], v);
    expect(r.length).toBeGreaterThan(0);
    for (let i = 0; i < r.length;) {
      i++;
      for (let n = r[i++]; n > 0; n--, i += 3) {
        expect(Math.abs(r[i + 1])).toBeLessThanOrEqual(90);
        const m = Math.max(Math.hypot(r[i], r[i + 1]), Math.hypot(r[i] + r[i + 2], r[i + 1]));
        expect(m).toBeLessThanOrEqual(81.5);
        expect(m).toBeGreaterThan(74);
      }
    }
  });
  it('duyuru zinciri aynı hedefleri en kısa yoldan gezer', () => {
    const pts: [number, number][] = [
      [0, 0],
      [50, 0],
      [-10, 0],
      [60, 0],
    ];
    const o = nearPath(pts);
    expect(o).toEqual([pts[0], pts[2], pts[1], pts[3]]);
    expect(nearPath([[1, 2]])).toEqual([[1, 2]]);
    // 24 hedef: hepsi bir kez, toplam yol listedeki sıradan kısa
    const many = range(25).map(
        (i) => [Math.cos(i * 2.4) * i * 7, Math.sin(i * 2.4) * i * 9] as [number, number],
      ),
      len = (q: readonly (readonly [number, number])[]) =>
        q.slice(1).reduce((n, [x, y], i) => n + Math.hypot(x - q[i][0], y - q[i][1]), 0),
      path = nearPath(many);
    expect(path[0]).toBe(many[0]);
    expect(new Set(path).size).toBe(25);
    expect(len(path)).toBeLessThan(len(many) * 0.5);
  });
  it('her karakterin ulti dokusu 1024×1024 içinde; aynı girdi aynı kare', () => {
    for (const [k, u] of LIST) {
      const jobs = ultiJobs(u!.form, def(k).blastR ?? 70, def('serkan').r),
        at = shelf(
          jobs.map(([n, m]) => [n, m()] as const),
          1024,
        );
      expect(at.h, k).toBeLessThanOrEqual(1024);
    }
    expect(spinCell('enso', 3, 1).d).toEqual(spinCell('enso', 3, 1).d);
  });
});
