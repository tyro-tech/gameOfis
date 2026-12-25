import { describe, expect, it, vi } from 'vitest';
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
  POP_T,
  SEAL_GEN,
  SEAL_T,
  ARCS,
  arcCell,
  bitsCell,
  bladeCell,
  dashLen,
  dirAng,
  dirOf,
  fixedJobs,
  frameAt,
  popCell,
  popVariants,
  radialJobs,
  radialOf,
  ringCell,
  sealCell,
  stampCell,
  wakeCell,
  type BrushSpec,
} from '../art/brush-table';
import { GALE_T, bolt, boltW, gale, type Runs } from '../art/brush-line';
import { WD } from '../data';
import {
  BrushView,
  HOT_GAP,
  KEEP,
  LOW_CAP,
  MARK_CAP,
  TICK_GAP,
  TICK_MAX,
  TOP_CAP,
  brushTick,
  hitDepth,
  hotOk,
  paperFloor,
  shelf,
} from './brush-view';

/** çapadan en uzak dolu piksel (px) */
const reach = (c: Cell) => {
  let m = 0;
  for (let y = 0, i = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++, i++) if (c.d[i]) m = Math.max(m, Math.hypot(x - c.ax, y - c.ay));
  return m;
};
/** satır listesinin pikselleri */
const dots = (r: Runs) => {
  const o: [number, number][] = [];
  for (let i = 0; i < r.length;) {
    i++;
    for (let n = r[i++]; n > 0; n--, i += 3) for (let k = 0; k < r[i + 2]; k++) o.push([r[i] + k, r[i + 1]]);
  }
  return o;
};
const has = (c: Cell, v: number) => c.d.includes(v);
const SPECS = Object.entries(BRUSH) as [string, BrushSpec][];
const radii = (id: string) => (WD[id].r as number[]).flatMap((r) => [r, Math.round(r * 1.45)]);

describe('fırça efektleri: kayıt', () => {
  it('on bir karakterin silahları (evrimleriyle) kayıtlı; rampa beş ayrı renk, parlaktan koyuya', () => {
    expect(SPECS.map(([id]) => id).sort()).toEqual(
      ['avuc', 'tekders', 'sessiz', 'dnd', 'latte', 'venti', 'grup', 'herkese', 'lodos', 'poyraz']
        .concat(['kartvizit', 'altinkv', 'hallederiz', 'hallettik', 'faks', 'telgraf', 'legacy', 'monolit'])
        .concat(['kopya', 'ajans', 'gul', 'buket', 'tepsitur', 'cayocagi'])
        .sort(),
    );
    // evrim kendi silahının şeklini taşır, dokusu ayrıysa `rich`
    for (const [id, s] of SPECS) if (WD[id].base) expect(BRUSH[WD[id].base!]!.shape, id).toBe(s.shape);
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
      for (const h of [...s.ramp, ...(s.accent ?? [])]) {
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
  it('sıçrama, balon, faks, kod, gölge: dış kenar tam hasar yarıçapı; sıvıda tek başına piksel yok', () => {
    for (const id of SPECS.filter(([, s]) => radialOf(s) === 'pop').map(([k]) => k))
      for (const R of radii(id))
        for (let v = 0; v < BRUSH[id]!.variants; v++)
          for (let f = 0; f < POP_T.length; f++) {
            const c = popCell(BRUSH[id]!, R, v, f),
              m = reach(c);
            expect(m, `${id} R${R} v${v} f${f}`).toBeLessThanOrEqual(R + 0.75);
            if (f >= 1 && f <= 2) expect(m, `${id} R${R} v${v} f${f}`).toBeGreaterThan(R * 0.88 - 1.5);
            if (BRUSH[id]!.shape !== 'latte') continue;
            for (let i = 0; i < c.d.length; i++) {
              if (!c.d[i]) continue;
              const x = i % c.w,
                y = Math.floor(i / c.w);
              let n = 0;
              for (let b = -1; b <= 1; b++)
                for (let a = -1; a <= 1; a++)
                  if ((a || b) && x + a >= 0 && x + a < c.w && y + b >= 0 && y + b < c.h)
                    n += c.d[(y + b) * c.w + x + a] ? 1 : 0;
              expect(n, `${id} R${R} v${v} f${f} yalnız piksel`).toBeGreaterThan(0);
            }
          }
  });
  it('söz mührü: yaylar tam yarıçap × kuşak payında, dışına taşmaz; damga kuşakla küçülür', () => {
    for (const R of [29, 48, 70])
      for (let g = 0; g < SEAL_GEN.length; g++)
        for (let f = 0; f < SEAL_T.length; f++) {
          const m = reach(sealCell(R, g, f));
          expect(m, `R${R} g${g} f${f}`).toBeLessThanOrEqual(R * SEAL_GEN[g] + 0.75);
          if (f === 2) expect(m, `R${R} g${g} f${f}`).toBeGreaterThan(R * SEAL_GEN[g] - 2);
        }
    const area = [0, 1, 2].map((g) => stampCell(true, g, 2).d.filter((v) => v > 0).length);
    expect(area[1]).toBeLessThan(area[0]);
    expect(area[2]).toBeLessThan(area[1]);
    expect(SEAL_T[SEAL_T.length - 1]).toBeLessThanOrEqual(0.36);
  });
  it('rüzgâr: ucu tam menzil, yanı tam en; hiçbir karede hasar şeridinin dışına taşmaz', () => {
    for (const [L, W, rich] of [
      [80, 32, false],
      [96 * 1.45, 36 * 1.45, false],
      [150, 56, true],
    ] as const)
      for (const a of [0, 0.4, -1.3, 2.5])
        for (let v = 0; v < 3; v++)
          for (let f = 0; f < GALE_T.length; f++) {
            const ux = Math.cos(a),
              uy = Math.sin(a);
            let tip = 0,
              near = 1e9,
              side = 0;
            for (const [x, y] of dots(gale(500, 400, ux, uy, L, W, 18, v, f, rich))) {
              const u = (x - 500) * ux + (y - 400) * uy;
              tip = Math.max(tip, u);
              side = Math.max(side, Math.abs(-(x - 500) * uy + (y - 400) * ux));
              near = Math.min(near, u);
            }
            expect(near).toBeGreaterThan(16);
            expect(tip).toBeLessThanOrEqual(L + 1);
            expect(side).toBeLessThanOrEqual(W / 2 + 1);
            if (f >= 1 && f <= 2) {
              expect(tip, `L${L} a${a} v${v} f${f}`).toBeGreaterThan(L - 4);
              expect(side).toBeGreaterThan(W / 2 - 2.5);
            }
          }
  });
  it('şimşek iki düşmanı uç uca bağlar; her iletilişte kalınlaşır', () => {
    for (const [x, y] of [
      [70, -20],
      [-3, 44],
      [-60, -60],
    ])
      for (let k = 0; k < 3; k++) {
        const P = dots(bolt(10, 20, 10 + x, 20 + y, 3, 5, k)),
          near = (a: number, b: number) => Math.min(...P.map(([q, w]) => Math.hypot(q - a, w - b)));
        expect(near(10, 20)).toBeLessThan(2);
        expect(near(10 + x, 20 + y)).toBeLessThan(2);
      }
    const w = Array.from({ length: 7 }, (_, j) => boltW(j, true, false));
    for (let j = 1; j < w.length; j++) expect(w[j]).toBeGreaterThanOrEqual(w[j - 1]);
    expect(w[4]).toBeGreaterThan(w[0]);
  });
  it('piksel yalnız rampa indisi; aynı girdi aynı kare; boş takım karesi yok', () => {
    for (const [, s] of SPECS)
      for (const [name, make] of [...fixedJobs(s), ...(radialOf(s) ? radialJobs(s, radialOf(s)!, 26) : [])]) {
        const c = make();
        expect(
          c.d.every((v) => v <= INK + (s.accent?.length ?? 0)),
          name,
        ).toBe(true);
        expect(c.d.length).toBe(c.w * c.h);
        if (!/^(bits|blot)/.test(name))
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
  it('sık tikte (kod izi, kopya) çizim sınırlı: 0,3 sn’de en çok 3', () => {
    const fx: unknown[] = [],
      s = { p: {}, rt: 0, addFx: (f: unknown) => fx.push(f) };
    for (let i = 0; i < 120; i++) {
      s.rt = i / 60;
      for (let k = 0; k < 8; k++) brushTick(s as never, 'legacy', 0, 0, 23);
    }
    expect(fx.length).toBeGreaterThan(TICK_MAX * 4);
    expect(fx.length).toBeLessThanOrEqual(TICK_MAX * (2 / TICK_GAP + 1));
  });
  it('üretim bütçesi: kalan süreye sığmayacak iş sonraki kareye kalır, kuyruk yine biter', () => {
    let now = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
    const made: number[] = [],
      job = (ms: number) => [
        'x',
        () => ((now += ms), made.push(now), { w: 1, h: 1, ax: 0, ay: 0, d: new Uint8Array(1) }),
      ],
      view = Object.create(BrushView.prototype) as {
        queue: unknown[];
        bake(ms: number): void;
        paint(): boolean;
      };
    view.paint = () => true;
    view.queue = [
      { key: 'k', ramp: [], jobs: Array.from({ length: 30 }, () => job(3)), done: [], W: 64, cost: 0 },
    ];
    let worst = 0,
      n = 0;
    for (; view.queue.length && n < 99; n++) {
      const t = now;
      view.bake(8);
      worst = Math.max(worst, now - t);
    }
    clock.mockRestore();
    expect(made.length).toBe(30);
    expect(worst).toBeLessThanOrEqual(8);
    expect(n).toBeGreaterThan(10);
  });
  it('düz uçan tepsinin izi hep arkada: uçuş yönünün önüne piksel düşmez', () => {
    for (let d = 0; d < DIRS; d++)
      for (const rich of [false, true]) {
        const c = wakeCell(d, d % 3, rich),
          a = dirAng(d);
        let far = 0;
        for (let q = 0; q < c.d.length; q++) {
          if (!c.d[q]) continue;
          const u = ((q % c.w) - c.ax) * Math.cos(a) + (Math.floor(q / c.w) - c.ay) * Math.sin(a);
          expect(u).toBeLessThan(0);
          far = Math.min(far, u);
        }
        expect(far).toBeLessThan(-34);
        expect(far).toBeGreaterThan(-66);
      }
  });
  it('tepsi yayı bardağın gerisinde kalır; büyük alanda tek çizim', () => {
    for (let i = 0; i < ARCS; i += 5)
      for (const k of [0, 1]) {
        const a = (i / ARCS) * Math.PI * 2,
          c = arcCell(i, k, false);
        for (let q = 0; q < c.d.length; q++) {
          if (!c.d[q]) continue;
          // teğet yönündeki pay: çapanın (bardağın) önüne geçmez
          const x = (q % c.w) - c.ax,
            y = Math.floor(q / c.w) - c.ay;
          expect(-x * Math.sin(a) + y * Math.cos(a) * 0.8).toBeLessThan(3);
        }
      }
    expect(popVariants(BRUSH.telgraf!, 74)).toBe(BRUSH.telgraf!.variants);
    expect(popVariants(BRUSH.telgraf!, 110)).toBe(1);
  });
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
      const kind = radialOf(s);
      if (!kind) {
        expect(px(1024, fixedJobs(s)), id).toBeLessThan(1024 * 1024);
        continue;
      }
      const R = Math.round(Math.max(...(WD[id].r as number[])) * 1.3),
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

describe('okunurluk düzeltmeleri (Cenk 2026-12-25 "kusurlar basitse düzelt")', () => {
  it('faks kâğıdı boss sahadayken yere serilir; başka malzeme ve bosssuz saha değişmez', () => {
    expect(paperFloor('fax', [{}])).toBe(true);
    expect(paperFloor('fax', [])).toBe(false);
    expect(paperFloor('fax', [{ dead: true }, { seg: {} }])).toBe(false);
    expect(paperFloor('rose', [{}])).toBe(false);
  });
  it('evrim gülünün goncası vurulan düşmanı kapatmaz: dolu alan ≤ 1050 px² (eskiden 1356), erişimi (kurdele) normalden uzun', () => {
    const at = (id: string) =>
      fixedJobs(BRUSH[id]!)
        .filter(([n]) => /^cut_0_\d_[12]$/.test(n))
        .map(([, make]) => make());
    const area = (c: Cell) => c.d.reduce((n: number, v) => n + (v ? 1 : 0), 0);
    for (const c of at('buket')) expect(area(c)).toBeLessThanOrEqual(1050);
    expect(Math.max(...at('buket').map(reach))).toBeGreaterThan(Math.max(...at('gul').map(reach)));
  });
});
