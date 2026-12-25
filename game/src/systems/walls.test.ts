import { describe, expect, it } from 'vitest';
import { FLOOR, ROOM, allVariants, expandVariant, roomX0 } from './floor-plan';
import { WallGrid, makeWalls, slide, wallsOn, type WallCfg } from './walls';

const CFG: WallCfg = FLOOR.collide;
const C = FLOOR.cell;
/** sentetik ızgara: verilen dünya hücreleri katı */
const grid = (cells: [number, number][], cfg: WallCfg = CFG) => new WallGrid(0, cfg, () => cells);
const run = (g: WallGrid, b: { x: number; y: number }, dx: number, dy: number, n: number, cfg = CFG) => {
  let blocked = 0;
  for (let i = 0; i < n; i++) blocked |= slide(g, b, dx, dy, cfg);
  return blocked;
};
const range = (a: number, z: number) => Array.from({ length: z - a + 1 }, (_, i) => a + i);
/** ayak kutusunun alt kenarı (dünya) */
const feet = (b: { y: number }) => b.y + CFG.foot + CFG.hh;

describe('açma bayrağı', () => {
  it('?walls=1 açar, ?walls=0 kapatır, yoksa veri bayrağı', () => {
    const on = { ...FLOOR.collide, player: 1 },
      off = { ...FLOOR.collide, player: 0 };
    expect(wallsOn('', off)).toBe(false);
    expect(wallsOn('', on)).toBe(true);
    expect(wallsOn('?test&walls=1', off)).toBe(true);
    expect(wallsOn('?walls=0&test', on)).toBe(false);
    expect(wallsOn('?walls=10', off)).toBe(false); // tam eşleşme
    expect(makeWalls(7, undefined, '?walls=1')).toBeInstanceOf(WallGrid);
    expect(makeWalls(7, undefined, '?walls=0')).toBeUndefined();
  });
  it('T5: Hikâye (ve eğitim) duvarsız, Survivor / Fazla Mesai / Vaka duvarlı; ?walls her modu ezer', () => {
    expect(CFG.player).toBe(1);
    expect(wallsOn('', CFG, 'story')).toBe(false);
    expect(wallsOn('', CFG, 'tutorial')).toBe(false);
    for (const m of ['survivor', 'overtime', 'daily', undefined]) expect(wallsOn('', CFG, m)).toBe(true);
    expect(wallsOn('?walls=1', CFG, 'story')).toBe(true);
    expect(wallsOn('?walls=0', CFG, 'survivor')).toBe(false);
    expect(wallsOn('', { ...CFG, player: 0 }, 'survivor')).toBe(false);
    expect(makeWalls(7, 'story', '')).toBeUndefined();
    expect(makeWalls(7, 'survivor', '')).toBeInstanceOf(WallGrid);
    expect(makeWalls(7, 'story', '?test&walls=1')).toBeInstanceOf(WallGrid);
  });
});

describe('WallGrid', () => {
  it('veri: kutu kapı hücresinden dar, alt adım hücreden küçük, türler planda var', () => {
    expect(2 * CFG.hw).toBeLessThan(C);
    expect(2 * CFG.hh).toBeLessThan(C);
    expect(CFG.step).toBeGreaterThan(0);
    expect(CFG.step).toBeLessThan(C);
    expect(CFG.nudge).toBeGreaterThanOrEqual(0);
    for (const k of CFG.kinds) expect(Object.keys(FLOOR.walls)).toContain(k);
  });

  it('hücre ve kutu sorgusu; kenar teması değmez; bozuk girdi false', () => {
    const g = grid([[2, 0]]);
    expect(g.solid(2, 0)).toBe(true);
    expect(g.solid(1, 0)).toBe(false);
    expect(g.solidAt(40, 8)).toBe(true);
    expect(g.hit(32 - 5, 8, 5, 4)).toBe(false); // sağ kenar tam 32: değmez
    expect(g.hit(32 - 4.9, 8, 5, 4)).toBe(true);
    for (const v of [NaN, Infinity, -Infinity]) {
      expect(g.hit(v, 0, 5, 4)).toBe(false);
      expect(g.solidAt(v, 0)).toBe(false);
    }
  });

  it('blok sınırları ve negatif hücreler doğru bloğa düşer', () => {
    const cells: [number, number][] = [
      [-11, -11],
      [-10, -10],
      [9, 9],
      [10, 10],
      [-31, 29],
    ];
    const g = grid(cells);
    for (const [x, y] of cells) expect(g.solid(x, y)).toBe(true);
    for (const [x, y] of cells) expect(g.solid(x + 1, y)).toBe(false);
  });

  it('kat planından: kapı hücresi geçilir, duvar ve cam katı, lobinin ortası boş; blok bir kez kurulur', () => {
    const g = new WallGrid(7);
    expect(g.hit(0, CFG.foot, CFG.hw, CFG.hh)).toBe(false); // doğuş noktası
    for (let i = 0; i < 1000; i++) g.solidAt((i % 50) * 3, (i % 37) * 4);
    expect(g.built).toBe(1);
    // lobi üst şeridi (lines: x 64..224, y 0) katı
    expect(g.solidAt(roomX0(0) + 64 + 8, roomX0(0) + 8)).toBe(true);
  });
});

describe('slide (oyuncu)', () => {
  // x 32..48 dikey duvar, y −160..160
  const wallV = grid(range(-10, 9).map((gy): [number, number] => [2, gy]));

  it('duvara çarpar: kutunun sağ kenarı duvarın soluna yaslanır', () => {
    const b = { x: 0, y: 0 };
    expect(run(wallV, b, 2, 0, 60)).toBe(1);
    expect(b.x).toBe(32 - CFG.hw);
  });

  it('büyük adımda tünellemez', () => {
    const b = { x: 0, y: 0 };
    slide(wallV, b, 200, 0);
    expect(b.x).toBe(32 - CFG.hw);
  });

  it('çapraz yürüyüşte duvar boyunca kayar (dik hız kaybolmaz)', () => {
    const b = { x: 20, y: 0 };
    run(wallV, b, 2, 2, 30);
    expect(b.x).toBe(32 - CFG.hw);
    expect(b.y).toBeCloseTo(60, 6);
  });

  // y 0..16 yatay duvar, x −80..96, gx = 0 kapı (x 0..16)
  const door = grid(
    range(-5, 5)
      .filter((gx) => gx !== 0)
      .map((gx): [number, number] => [gx, 0]),
  );

  it('kapıdan geçer (ortadan)', () => {
    const b = { x: 8, y: 40 };
    expect(run(door, b, 0, -2, 60)).toBe(0);
    expect(feet(b)).toBeLessThan(0);
  });

  it('kapı ağzına yönlendirir: kaçık yaklaşım nudge içinde süzülür, nudge 0 iken takılır', () => {
    for (const off of [-7, -4, 4, 7]) {
      const b = { x: 8 + off, y: 40 };
      run(door, b, 0, -2, 80);
      expect(feet(b), `kayma ${off}`).toBeLessThan(0);
    }
    const stuck = { x: 8 + 6, y: 40 };
    const cfg0 = { ...CFG, nudge: 0 };
    run(
      grid(
        range(-5, 5)
          .filter((gx) => gx !== 0)
          .map((gx): [number, number] => [gx, 0]),
        cfg0,
      ),
      stuck,
      0,
      -2,
      80,
      cfg0,
    );
    expect(stuck.y + CFG.foot - CFG.hh).toBe(16); // kutu üstü duvarın altında
  });

  it('kapıdan çok kaçıkken süzülmez (duvarın içinden yol yok)', () => {
    const b = { x: 40, y: 40 };
    run(door, b, 0, -2, 80);
    expect(b.y + CFG.foot - CFG.hh).toBe(16);
    expect(b.x).toBe(40);
  });

  it('duvar ucunda köşeye takılmaz: uca az binen kutu dönüp geçer', () => {
    // y 0..16 yatay duvar, x ≤ 16 (gx ≤ 0); kutu ucun 3 px içinde
    const end = grid(range(-9, 0).map((gx): [number, number] => [gx, 0]));
    const b = { x: 16 + CFG.hw - 3, y: 40 };
    run(end, b, 0, -2, 80);
    expect(feet(b)).toBeLessThan(0);
    expect(b.x).toBeGreaterThanOrEqual(16 + CFG.hw);
  });

  it('dik girdi güçlüyken yönlendirme yapılmaz (oyuncunun yönü ezilmez)', () => {
    const b = { x: 8 + 6, y: 40 };
    run(door, b, 1.5, -2, 80); // sağa-yukarı: x kayar, kapıya geri çekilmez
    expect(b.x).toBeGreaterThan(8 + 6 + 30);
  });

  it('kutu duvarın içindeyse (ışınlama) serbest yürür, dışarı çıkar', () => {
    const b = { x: 40, y: -CFG.foot };
    expect(wallV.hit(b.x, b.y + CFG.foot, CFG.hw, CFG.hh)).toBe(true);
    run(wallV, b, 2, 0, 20);
    expect(b.x).toBe(80);
    run(wallV, b, -2, 0, 30);
    expect(b.x).toBe(48 + CFG.hw); // dışarı çıktıktan sonra yine çarpar
  });

  it('bozuk adımda yerinde kalır', () => {
    const b = { x: 3, y: 4 };
    expect(slide(wallV, b, NaN, 1)).toBe(0);
    expect(slide(wallV, b, 1, Infinity)).toBe(0);
    expect(b).toEqual({ x: 3, y: 4 });
  });
});

/** ayak kutusu S'lik kafeste yürür: (sx, sy)'den taşkın (blok −160..160), erişilen kafes noktaları */
function flood(g: WallGrid, sx: number, sy: number, S = 4) {
  const x0 = -160 + CFG.hw,
    x1 = 160 - CFG.hw,
    n = Math.floor((x1 - x0) / S) + 1,
    free = (i: number, j: number) => !g.hit(x0 + i * S, x0 + j * S, CFG.hw, CFG.hh),
    seen = new Uint8Array(n * n),
    i0 = Math.round((sx - x0) / S),
    j0 = Math.round((sy - x0) / S),
    q: number[] = [];
  if (free(i0, j0)) {
    seen[j0 * n + i0] = 1;
    q.push(j0 * n + i0);
  }
  while (q.length) {
    const c = q.pop()!,
      i = c % n,
      j = (c - i) / n;
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const a = i + di,
        b = j + dj;
      if (a < 0 || b < 0 || a >= n || b >= n || seen[b * n + a] || !free(a, b)) continue;
      seen[b * n + a] = 1;
      q.push(b * n + a);
    }
  }
  return { seen, n, x0, S, free };
}

const VENUES = ['otopark', 'yemekhane', 'sunucu', 'toplanti', 'arsiv', 'cati', 'metrobus'];
const VARS = [...allVariants(), ...VENUES.flatMap((m) => allVariants(m))];

describe('kat planı geçilebilirliği (tüm varyantlar × ayna)', () => {
  it('E6b: her odadan iki yoldan çıkılır (herhangi bir kapı kapansa da koridora ulaşılır), ağız ≥ 1 hücre', () => {
    let rooms = 0;
    for (const { v } of VARS)
      for (const mirror of [false, true]) {
        const loc = expandVariant(v as never, mirror),
          ox = roomX0(0),
          solid = loc.walls.filter((w) => !w.door && CFG.kinds.includes(w.kind));
        for (const rm of v.rooms ?? []) {
          const rx = (mirror ? ROOM - rm.x - rm.w : rm.x) + ox,
            ry = rm.y + ox,
            on = (x: number, y: number) =>
              (x >= rx && x <= rx + rm.w && (y === ry || y === ry + rm.h)) ||
              (y >= ry && y <= ry + rm.h && (x === rx || x === rx + rm.w)),
            mine = loc.doors.filter((d) => d.room && on(d.x + ox, d.y + ox)),
            tag = `${v.id}${mirror ? ' ayna' : ''} oda ${rm.x},${rm.y}`;
          rooms++;
          expect(mine.length, `${tag}: kapı sayısı`).toBeGreaterThanOrEqual(2);
          expect(new Set(mine.map((d) => d.dir)).size, `${tag}: kapılar ayrı kenarda`).toBeGreaterThanOrEqual(
            2,
          );
          for (const d of mine) expect(d.span * C, `${tag}: ağız`).toBeGreaterThanOrEqual(C); // 2 × hw < 16: geçilir
          // her kapıyı sırayla kapat: oda ortasından koridora (blok köşesi) yine yol var
          for (const shut of mine) {
            const half = (shut.span * C) / 2,
              horiz = shut.dir === 'n' || shut.dir === 's',
              plug = loc.walls.filter(
                (w) =>
                  w.door &&
                  (horiz
                    ? shut.y >= w.y &&
                      shut.y <= w.y + w.h &&
                      w.x >= shut.x - half &&
                      w.x + w.w <= shut.x + half
                    : shut.x >= w.x &&
                      shut.x <= w.x + w.w &&
                      w.y >= shut.y - half &&
                      w.y + w.h <= shut.y + half),
              );
            expect(plug.length, `${tag}: kapı hücresi`).toBe(shut.span);
            const g = grid(
                [...solid, ...plug].map((w): [number, number] => [(w.x + ox) / C, (w.y + ox) / C]),
              ),
              f = flood(g, rx + rm.w / 2, ry + rm.h / 2);
            expect(f.seen[0], `${tag}: ${shut.dir} kapısı kapalıyken çıkış yok`).toBe(1);
          }
        }
      }
    expect(rooms).toBeGreaterThan(40);
  });

  // ayak kutusu 4'lük kafeste yürür; bloğun her boş noktası koridordan erişilebilir olmalı (kapalı cep yok)
  it('her boş nokta koridordan erişilir, her oda kapısından girilir', () => {
    const S = 4;
    for (const { zone, v } of VARS)
      for (const mirror of [false, true]) {
        const loc = expandVariant(v as never, mirror),
          ox = roomX0(0),
          cells = loc.walls
            .filter((w) => !w.door && CFG.kinds.includes(w.kind))
            .map((w): [number, number] => [(w.x + ox) / C, (w.y + ox) / C]),
          g = grid(cells),
          x0 = -160 + CFG.hw,
          x1 = 160 - CFG.hw,
          n = Math.floor((x1 - x0) / S) + 1,
          free = (i: number, j: number) => !g.hit(x0 + i * S, x0 + j * S, CFG.hw, CFG.hh),
          seen = new Uint8Array(n * n),
          q: number[] = [0];
        seen[0] = 1;
        while (q.length) {
          const c = q.pop()!,
            i = c % n,
            j = (c - i) / n;
          for (const [di, dj] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const a = i + di,
              b = j + dj;
            if (a < 0 || b < 0 || a >= n || b >= n || seen[b * n + a] || !free(a, b)) continue;
            seen[b * n + a] = 1;
            q.push(b * n + a);
          }
        }
        let lost = 0;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (free(i, j) && !seen[j * n + i]) lost++;
        expect(lost, `${zone}/${v.id}${mirror ? ' ayna' : ''}: erişilmeyen nokta`).toBe(0);
        for (const d of loc.doors.filter((d) => d.room)) {
          const dx = d.x + ox,
            dy = d.y + ox,
            i = Math.round((dx - x0) / S),
            j = Math.round((dy - x0) / S);
          const ok = [-1, 0, 1].some((u) => [-1, 0, 1].some((w) => seen[(j + w) * n + (i + u)]));
          expect(ok, `${v.id}${mirror ? ' ayna' : ''} kapı ${d.x},${d.y}`).toBe(true);
        }
      }
  });

  it.each(VENUES)(
    '%s: katı eşya dahil oyuncu kutusu hiçbir yerde sıkışmaz (3×3 blok, lobiden erişilir)',
    (map) => {
      const S = 4,
        n = 960 / S;
      for (const seed of [1, 7, 101]) {
        const g = new WallGrid(seed, CFG, undefined, map),
          free = new Uint8Array(n * n),
          seen = new Uint8Array(n * n);
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++)
            free[j * n + i] = g.hit(-480 + i * S, -480 + j * S, CFG.hw, CFG.hh) ? 0 : 1;
        const s0 = (n * n) / 2 + n / 2,
          q = [s0];
        expect(free[s0], 'doğuş noktası').toBe(1);
        seen[s0] = 1;
        while (q.length) {
          const c = q.pop()!,
            i = c % n;
          for (const [k, ok] of [
            [c + 1, i < n - 1],
            [c - 1, i > 0],
            [c + n, c < n * (n - 1)],
            [c - n, c >= n],
          ] as const)
            if (ok && free[k] && !seen[k]) {
              seen[k] = 1;
              q.push(k);
            }
        }
        let lost = 0;
        for (let k = 0; k < n * n; k++) if (free[k] && !seen[k]) lost++;
        expect(lost, `tohum ${seed}`).toBe(0);
      }
    },
  );
});
