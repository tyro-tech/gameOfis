import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BOOT_FLOORS,
  BOOT_MIN_MS,
  BOOT_OPEN_MS,
  BOOT_WALL,
  bootFloor,
  bootLeaves,
  bootLift,
  LIFT_MS,
} from './boot-progress';

/** 16 ms'lik adımlarla koşu: `real(t)` gerçek ilerleme; her adımda [an, kat] ve geçiş anı */
function run(real: (t: number) => number, stepMs = 16) {
  let k = 0,
    openAt: number | null = null;
  const floors: [number, number][] = [];
  for (let t = 0; t < 60000; t += stepMs) {
    k = bootLift(k, real(t), t, stepMs);
    floors.push([t, bootFloor(k)]);
    if (k >= 1 && openAt === null) openAt = t;
    if (bootLeaves(openAt, t)) return { floors, openAt: openAt!, leaveAt: t };
  }
  throw new Error('geçiş yok');
}
const rises = (f: [number, number][]) => f.every(([, n], i) => !i || n >= f[i - 1][1]);

describe('#boot asansörü', () => {
  it('kat 1..24; 24 yalnız ilerleme tamken', () => {
    expect(bootFloor(0)).toBe(1);
    expect(bootFloor(0.5)).toBe(12);
    expect(bootFloor(0.999)).toBe(BOOT_FLOORS - 1);
    expect(bootFloor(1)).toBe(BOOT_FLOORS);
    expect(bootFloor(-1)).toBe(1);
    expect(bootFloor(2)).toBe(BOOT_FLOORS);
  });
  it('gerçek ilerlemeyi ve süreyi geçmez, geri gitmez, NaN güvenli', () => {
    expect(bootLift(0, 1, 0, 9999)).toBe(0);
    expect(bootLift(0, 1, LIFT_MS / 2, 9999)).toBeCloseTo(0.5);
    expect(bootLift(0.3, 0.4, 9000, 9999)).toBe(0.4);
    expect(bootLift(0.4, 0.2, 9000, 16)).toBe(0.4);
    expect(bootLift(0.4, NaN, 9000, 16)).toBe(0.4);
  });
  it('her açılış en az 5 sn (kart FO4, FO8): kapı 5 sn içinde açılır, süre uzamaz', () => {
    expect(BOOT_MIN_MS).toBe(5000);
    const r = run(() => 1);
    expect(r.openAt).toBeGreaterThanOrEqual(LIFT_MS);
    expect(r.openAt).toBeLessThanOrEqual(LIFT_MS + 32);
    expect(r.leaveAt).toBeGreaterThanOrEqual(BOOT_MIN_MS);
    expect(r.leaveAt).toBeLessThanOrEqual(BOOT_MIN_MS + 64);
    expect(rises(r.floors)).toBe(true);
    expect(new Set(r.floors.map(([, n]) => n)).size).toBe(BOOT_FLOORS); // kat atlamaz
  });
  it('yavaş bağlantı: gerçek ilerlemede bekler, sıçramayı sayarak çıkar, kapı yine ≥ 0,9 sn açık kalır', () => {
    const r = run((t) => (t < 3000 ? 0.3 : t < 9000 ? 0.35 : 1));
    expect(r.floors.find(([t]) => t >= 8000)![1]).toBe(bootFloor(0.35));
    expect(r.openAt).toBeGreaterThan(9000);
    expect(r.openAt).toBeLessThan(10000);
    expect(r.leaveAt - r.openAt).toBeGreaterThanOrEqual(BOOT_OPEN_MS);
    expect(BOOT_OPEN_MS).toBeGreaterThanOrEqual(900);
    expect(rises(r.floors)).toBe(true);
    expect(new Set(r.floors.map(([, n]) => n)).size).toBe(BOOT_FLOORS);
  });
  it('index.html ile eş: varış süresi, duvar rengi; #boot içinde canlı SVG süzgeci yok (iPhone 2 fps)', () => {
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    expect(html).toContain(`performance.now() / ${LIFT_MS}`);
    const css = `#${BOOT_WALL.toString(16)}`;
    expect(html).toMatch(new RegExp(`#boot \\{[^}]*background: ${css};`));
    expect(html).not.toMatch(/feTurbulence|feDisplacementMap|<filter|filter=|[^-]filter:|mix-blend-mode/);
  });
});
