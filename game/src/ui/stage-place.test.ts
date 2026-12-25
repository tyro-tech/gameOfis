import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { STAGE } from '../art/stage-look';
import type { PersonaId } from '../data';
import { ORDER } from '../systems/unlocks';
import { KNEE, stageCx, stagePlace, type StageCell, type StageData, type StageIn } from './stage-place';
import { idleFrame } from './stage-idle';

const ASSETS = path.resolve(import.meta.dirname, '../../public/assets'),
  data = JSON.parse(readFileSync(path.join(ASSETS, 'stage.json'), 'utf8')) as StageData & { hash: string },
  cells = Object.entries(data.who) as [string, StageCell][],
  no = { top: 0, right: 0, bottom: 0, left: 0 };

const VIEWS: Record<string, StageIn> = {
  '402x874': { W: 402, H: 874, k: 3, safe: no, touch: true, wide: false },
  '402x874 ana ekran': {
    W: 402,
    H: 874,
    k: 3,
    safe: { ...no, top: 62, bottom: 34 },
    touch: true,
    wide: false,
  },
  '402x714 Safari': { W: 402, H: 714, k: 3, safe: no, touch: true, wide: false },
  '375x667': { W: 375, H: 667, k: 2, safe: no, touch: true, wide: false },
  '320x568': { W: 320, H: 568, k: 2, safe: no, touch: true, wide: false },
  'yatay 874x402': {
    W: 874,
    H: 402,
    k: 3,
    safe: { top: 0, right: 62, bottom: 21, left: 62 },
    touch: true,
    wide: true,
  },
  'yatay 667x375': { W: 667, H: 375, k: 2, safe: no, touch: true, wide: true },
  'PC 960x540': { W: 960, H: 540, k: 1, safe: no, touch: false, wide: true },
  'PC 1366x768': { W: 1366, H: 768, k: 1, safe: no, touch: false, wide: true },
  'PC 1440x900': { W: 960, H: 600, k: 3, safe: no, touch: false, wide: true },
};

describe('sahneli karakter seçimi yerleşimi', () => {
  it('kadrodaki herkesin gömülü şeridi var (npm run game:stage)', () => {
    for (const id of ORDER) expect(data.who[id as keyof typeof data.who], id).toBeTruthy();
  });

  it('şeritler çizimle aynı sürümde; kırmızıysa: npm run game:stage', { timeout: 60_000 }, async () => {
    const tool = path.resolve(import.meta.dirname, '../../tools/stage-atlas.mjs'),
      { stageHash } = (await import(/* @vite-ignore */ tool)) as { stageHash: () => Promise<string> };
    expect(data.hash, 'npm run game:stage').toBe(await stageHash());
  });

  it('hareket şeritleri kayıtla aynı ve sınırlar içinde (docs/ux/layout-system.md §6.1)', () => {
    for (const [id, c] of cells) {
      const src = STAGE[id as PersonaId]?.move,
        m = c.move;
      expect(!!m, id).toBe(!!src);
      if (!m || !src) continue;
      expect({ n: m.n, ms: m.ms, hit: m.hit }, id).toEqual({
        n: src.frames.length,
        ms: [...src.ms],
        hit: src.hit,
      });
      expect(m.ms.length, id).toBe(m.n);
      expect(m.hit, id).toBeLessThan(m.n);
      const total = m.ms.reduce((a, b) => a + b, 0);
      expect(total, id).toBeGreaterThanOrEqual(900);
      expect(total, id).toBeLessThanOrEqual(1200);
      const png = readFileSync(path.join(ASSETS, `stage-${id}-move.png`));
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], id).toEqual([m.n * m.w, m.h]);
      expect(m.n * m.w, id).toBeLessThanOrEqual(4096);
      expect(m.n * m.w * m.h * 4, id).toBeLessThanOrEqual(3.5 * 1024 * 1024);
      expect(png.length, id).toBeLessThanOrEqual(60 * 1024);
    }
  });

  for (const [name, o] of Object.entries(VIEWS)) {
    const p = stagePlace({ ...o, tallest: Math.max(...cells.map(([, c]) => c.foot[1])) });
    it(`${name}: pano, yüzler ve düğmeler binmez, ekranda kalır`, () => {
      const { panel, faces, text, start, row, gear } = p;
      expect(text.y + text.h).toBeLessThanOrEqual(faces.y);
      expect(text.h).toBeGreaterThan(100);
      expect(faces.y + faces.h).toBeLessThanOrEqual(o.wide ? start.y : panel.y + panel.h);
      if (!o.wide) expect(panel.y + panel.h).toBeLessThan(start.y);
      if (!o.wide) expect(start.y + start.h).toBeLessThan(row.y);
      expect(faces.x).toBeGreaterThanOrEqual(panel.x);
      expect(faces.x + faces.w).toBeLessThanOrEqual(panel.x + panel.w);
      for (const r of [panel, start, row, gear]) {
        expect(r.x).toBeGreaterThanOrEqual(o.safe.left);
        expect(r.x + r.w).toBeLessThanOrEqual(o.W - o.safe.right);
        expect(r.y).toBeGreaterThanOrEqual(o.safe.top);
        expect(r.y + r.h).toBeLessThanOrEqual(o.H - o.safe.bottom);
      }
      if (o.touch) for (const n of [faces.size, start.h, row.h, gear.w]) expect(n).toBeGreaterThanOrEqual(44);
    });
    it(`${name}: kat düğmesi yalnız BAŞLA satırını böler, BAŞLA geniş kalır`, () => {
      const q = stagePlace({ ...o, venue: true, tallest: Math.max(...cells.map(([, c]) => c.foot[1])) }),
        v = q.venue!;
      expect(p.venue).toBeNull();
      expect({ ...q, start: p.start, venue: null }).toEqual(p);
      expect([v.y, v.h, v.x + v.w]).toEqual([p.start.y, p.start.h, p.start.x + p.start.w]);
      expect([q.start.x, q.start.y, q.start.h]).toEqual([p.start.x, p.start.y, p.start.h]);
      expect(q.start.x + q.start.w).toBeLessThan(v.x);
      expect(q.start.w / v.w).toBeGreaterThan(2.2);
      if (o.touch) expect(Math.min(v.w, v.h)).toBeGreaterThanOrEqual(44);
    });
    it(`${name}: figür tam sayı cihaz ölçeğinde, en az dizine kadar görünür`, () => {
      expect(p.a * o.k).toBeCloseTo(Math.round(p.a * o.k), 6);
      for (const [id, c] of cells) {
        const top = p.floor - c.foot[1] * p.a,
          end = o.wide ? o.H : p.start.y;
        expect(top, id).toBeGreaterThanOrEqual(o.safe.top);
        expect((end - top) / (c.foot[1] * p.a), id).toBeGreaterThan(KNEE.tall - 0.01);
        expect(stageCx(p, c, o.W) - c.foot[0] * p.a, id).toBeGreaterThanOrEqual(p.panel.x + p.panel.w - 9);
      }
    });
  }
});

describe('bekleyiş karesi', () => {
  it('beş kareli kayıt dörtlüyü ve kısa göz kırpmayı gezer', () => {
    const seen = new Set<number>();
    for (let t = 0; t < 6000; t += 20) seen.add(idleFrame(t, 5));
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4]);
  });
  it('iki kareli kayıtta 0/1, bozuk zamanda 0', () => {
    expect([0, 950, 1850].map((t) => idleFrame(t, 2))).toEqual([0, 1, 0]);
    expect(idleFrame(NaN, 5)).toBe(0);
    expect(idleFrame(-5, 5)).toBe(0);
    expect(idleFrame(100, 1)).toBe(0);
  });
});
