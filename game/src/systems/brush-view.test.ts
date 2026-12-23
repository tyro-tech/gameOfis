import { describe, expect, it } from 'vitest';
import { HOT, INK, hsh, type Cell } from '../art/brush-fx';
import {
  BITS_N,
  BLOT_T,
  BRUSH,
  DASH_L,
  DIRS,
  HUSH_LOW,
  HUSH_T,
  PALM_T,
  bitsCell,
  bladeCell,
  dashLen,
  dirAng,
  dirOf,
  fixedJobs,
  frameAt,
  radialJobs,
  radialOf,
  ringCell,
  type BrushSpec,
} from '../art/brush-table';
import { WD } from '../data';
import { HOT_GAP, KEEP, LOW_CAP, MARK_CAP, TOP_CAP, hitDepth, hotOk, shelf } from './brush-view';

/** çapadan en uzak dolu piksel (px) */
const reach = (c: Cell) => {
  let m = 0;
  for (let y = 0, i = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++, i++) if (c.d[i]) m = Math.max(m, Math.hypot(x - c.ax, y - c.ay));
  return m;
};
const has = (c: Cell, v: number) => c.d.includes(v);
const SPECS = Object.entries(BRUSH) as [string, BrushSpec][];
const radii = (id: string) => (WD[id].r as number[]).flatMap((r) => [r, Math.round(r * 1.45)]);

describe('fırça efektleri: kayıt', () => {
  it('Hale ve Timur (evrimleriyle) kayıtlı; rampa beş ayrı renk, parlaktan koyuya', () => {
    expect(SPECS.map(([id]) => id).sort()).toEqual(['avuc', 'dnd', 'sessiz', 'tekders']);
    const lum = (h: string) =>
      0.3 * parseInt(h.slice(1, 3), 16) +
      0.59 * parseInt(h.slice(3, 5), 16) +
      0.11 * parseInt(h.slice(5, 7), 16);
    for (const [, s] of SPECS) {
      const L = s.ramp.map(lum);
      for (let i = 1; i < L.length; i++) expect(L[i]).toBeLessThan(L[i - 1]);
      expect(s.variants).toBeGreaterThanOrEqual(2);
    }
  });
  it('dost rengi: hiçbir ton boss uyarısı kırmızısına yakın değil', () => {
    for (const [, s] of SPECS)
      for (const h of s.ramp) {
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
        expect(r > 150 && g < r * 0.55 && b < r * 0.62, h).toBe(false);
      }
  });
});

describe('fırça efektleri: çizim', () => {
  it('halkanın dış kenarı tam hasar yarıçapı; hiçbir karede dışına taşmaz', () => {
    for (const id of ['sessiz', 'dnd'])
      for (const R of radii(id))
        for (let v = 0; v < 2; v++)
          for (let f = 1; f < HUSH_T.length; f++) {
            const m = reach(ringCell(R, v, f));
            expect(m, `${id} R${R} v${v} f${f}`).toBeLessThanOrEqual(R + 0.75);
            if (f <= HUSH_LOW) expect(m, `${id} R${R} v${v} f${f}`).toBeGreaterThan(R - 1.5);
          }
  });
  it('hilal ve yıldız sıçrama yarıçapını aşmaz, renk karelerinde ona değer', () => {
    for (const id of ['avuc', 'tekders'])
      for (const R of radii(id))
        for (const d of [0, 6, 9])
          for (let v = 0; v < 3; v++)
            for (let f = 0; f < PALM_T.length; f++) {
              const m = reach(bladeCell(R, d, v, f));
              expect(m).toBeLessThanOrEqual(R + 0.75);
              if (f === 2) expect(m).toBeGreaterThan(R - 1.6);
            }
  });
  it('piksel yalnız rampa indisi; aynı girdi aynı kare; boş takım karesi yok', () => {
    for (const [, s] of SPECS)
      for (const [name, make] of [...fixedJobs(s), ...radialJobs(s, radialOf(s), 26)]) {
        const c = make();
        expect(
          c.d.every((v) => v <= INK),
          name,
        ).toBe(true);
        expect(c.d.length).toBe(c.w * c.h);
        if (!name.startsWith('bits'))
          expect(
            c.d.some((v) => v > 0),
            name,
          ).toBe(true);
      }
    expect(ringCell(62, 0, 2).d).toEqual(ringCell(62, 0, 2).d);
  });
  it('patlama karesi en sıcak kare; varyantlar aynı kare değil', () => {
    const hot = (c: Cell) => c.d.filter((v) => v === HOT).length;
    for (let v = 0; v < 3; v++) {
      const n = PALM_T.map((_, f) => hot(bladeCell(22, 6, v, f)));
      expect(Math.max(...n)).toBe(n[1]);
      expect(n[5]).toBeLessThan(n[1] * 0.1);
    }
    const pic = [0, 1, 2].map((v) => String(bladeCell(22, 6, v, 2).d));
    expect(new Set(pic).size).toBe(3);
    expect(String(ringCell(62, 0, 2).d)).not.toBe(String(ringCell(62, 1, 2).d));
  });
  it('parçacık şeritten uzun yaşar ve malzemenin rengini taşır', () => {
    expect(has(bitsCell('ink', 2, 0, 6), INK)).toBe(true);
    expect(PALM_T[PALM_T.length - 1]).toBeLessThan(0.033 + 6 * 0.05);
  });
});

describe('fırça efektleri: zaman ve yön', () => {
  it('kareler artan sırada; patlama tek kare (≤ 60 ms), şerit ≤ 0,3 sn, leke ≤ 0,65 sn', () => {
    for (const T of [PALM_T, HUSH_T, BLOT_T])
      for (let i = 1; i < T.length; i++) expect(T[i]).toBeGreaterThan(T[i - 1]);
    expect(PALM_T[1] - PALM_T[0]).toBeLessThanOrEqual(0.06);
    expect(PALM_T[PALM_T.length - 1]).toBeLessThanOrEqual(0.3);
    expect(BLOT_T[BLOT_T.length - 1]).toBeLessThanOrEqual(0.65);
    expect(frameAt(PALM_T, 0)).toBe(0);
    expect(frameAt(PALM_T, 0.05)).toBe(1);
    expect(frameAt(PALM_T, 9)).toBe(-1);
  });
  it('yön: sol yarı aynalanır, sapma en çok yarım adım', () => {
    for (let k = -180; k < 180; k++) {
      const a = (k * Math.PI) / 180,
        { i, flip } = dirOf(a),
        b = dirAng(i),
        got = flip ? Math.PI - b : b,
        off = Math.abs(Math.atan2(Math.sin(got - a), Math.cos(got - a)));
      expect(i >= 0 && i < DIRS).toBe(true);
      expect(off).toBeLessThanOrEqual(Math.PI / 24 + 1e-9);
    }
  });
  it('hat kahramana binmez: boyu hedef uzaklığından kısa', () => {
    for (let d = 0; d < 140; d++) {
      const l = dashLen(d);
      if (l >= 0) expect(DASH_L[l]).toBeLessThanOrEqual(d + 9);
    }
  });
});

describe('fırça efektleri: bütçe', () => {
  it('geniş patlama karesi saniyede en çok 3', () => {
    const s = { p: {}, rt: 0 };
    let n = 0;
    for (let i = 0; i < 600; i++) {
      s.rt = i / 60;
      if (hotOk(s)) n++;
    }
    expect(n).toBeLessThanOrEqual(30);
    expect(HOT_GAP).toBeGreaterThan(1 / 3);
  });
  it('dokular küçük: ortak takım + üç yarıçap ≤ 2048² içinde; havuzlar sınırlı', () => {
    for (const [id, s] of SPECS) {
      const px = (W: number, jobs: ReturnType<typeof fixedJobs>) => {
        const r = shelf(
          jobs.map(([n, m]) => [n, m()] as const),
          W,
        );
        expect(r.h, id).toBeLessThanOrEqual(2048);
        for (const c of r.at)
          expect(c.x + c.cell.w <= Math.max(W, c.cell.w) && c.y + c.cell.h <= r.h).toBe(true);
        return r.w * r.h;
      };
      const R = Math.round(Math.max(...(WD[id].r as number[])) * 1.3),
        kind = radialOf(s),
        W = kind === 'ring' ? Math.min(2048, (R * 2 + 4) * 4) : 1024;
      expect(px(1024, fixedJobs(s)) + KEEP * px(W, radialJobs(s, kind, R)), id).toBeLessThan(2048 * 2048);
    }
    expect(TOP_CAP + LOW_CAP + MARK_CAP).toBeLessThanOrEqual(64);
    expect(BITS_N * 0.05).toBeLessThan(0.62);
  });
  it('derinlik: iz kahramanın arkasında; boss kahramanın önündeyse iz boss’un önünde', () => {
    expect(hitDepth(false, 100, 120, true)).toBeUndefined();
    expect(hitDepth(true, 100, 120, false)).toBeLessThan(100);
    expect(hitDepth(true, 100, 120, true)).toBeGreaterThan(120);
    expect(hitDepth(true, 100, 80, true)).toBeGreaterThan(80);
    expect(hitDepth(true, 100, 80, true)).toBeLessThan(100);
  });
  it('tohumlu karma oyunun RNG’sinden ayrı ve sabit', () => {
    expect(hsh(1, 2, 3)).toBe(hsh(1, 2, 3));
    expect(hsh(1, 2, 3)).not.toBe(hsh(1, 2, 4));
  });
});
