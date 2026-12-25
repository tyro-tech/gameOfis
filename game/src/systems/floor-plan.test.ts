import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { officeArtPixels, ZONE_ICON_FRAMES } from '../art/office-art';
import { PARKING_MARKS } from '../art/parking-art';
import {
  BLOCK,
  FLOOR,
  LOBBY,
  ROOM,
  allVariants,
  blockOf,
  corridorOf,
  doorCells,
  doorIcon,
  doorsNear,
  expandVariant,
  fillRatio,
  hasPocket,
  lobbyFloorOf,
  mapOf,
  nearestDoor,
  openKey,
  decorOf,
  planBlock,
  solidItems,
  venueMap,
  zoneAt,
} from './floor-plan';

const SEEDS = Array.from({ length: 500 }, (_, k) => (k * 2654435761 + 12345) >>> 0);
const R = 6; // her tohumda (−6..6)² = 169 blok

describe('kat planı (F6M)', () => {
  it('aynı tohum aynı katı verir, farklı tohum farklı', () => {
    const a = JSON.stringify(planBlock(3, -2, 42)),
      b = JSON.stringify(planBlock(3, -2, 42));
    expect(a).toBe(b);
    const grid = (s: number) =>
      Array.from({ length: 81 }, (_, k) => {
        const p = planBlock((k % 9) - 4, Math.floor(k / 9) - 4, s);
        return `${p.zone}/${p.variant}/${p.mirror}`;
      }).join(',');
    expect(grid(7)).toBe(grid(7));
    expect(grid(7)).not.toBe(grid(8));
  });

  it('merkez blok her run lobi, doğuş noktası (0,0) lobinin içinde', () => {
    for (const s of SEEDS.slice(0, 50)) {
      const p = planBlock(0, 0, s);
      expect(p.zone).toBe(LOBBY);
      expect(p.variant).toBe('lobby');
      expect(p.mirror).toBe(false);
    }
    expect(blockOf(0)).toBe(0);
    expect(blockOf(-160)).toBe(0);
    expect(blockOf(159.9)).toBe(0);
    expect(blockOf(160)).toBe(1);
    const p = planBlock(0, 0, 1);
    expect(p.room.x).toBeLessThan(0);
    expect(p.room.x + p.room.w).toBeGreaterThan(0);
    expect(p.doors.filter((d) => d.kind === 'elevator')).toHaveLength(3);
  });

  it(`${SEEDS.length} tohumda kural ihlali 0: aynı tip yan yana yok, 3×3'te ≤ 1 mutfak / sunucu`, () => {
    let bad = 0;
    for (const s of SEEDS) {
      const z = new Map<string, string>();
      for (let i = -R - 1; i <= R + 1; i++)
        for (let j = -R - 1; j <= R + 1; j++) z.set(`${i},${j}`, zoneAt(i, j, s));
      const at = (i: number, j: number) => z.get(`${i},${j}`)!;
      for (let i = -R; i <= R; i++)
        for (let j = -R; j <= R; j++) {
          if (at(i, j) === at(i + 1, j) || at(i, j) === at(i, j + 1)) bad++;
          for (const k of ['kitchen', 'server']) {
            let n = 0;
            for (let di = -1; di <= 1; di++)
              for (let dj = -1; dj <= 1; dj++) if (at(i + di, j + dj) === k) n++;
            if (n > 1) bad++;
          }
        }
    }
    expect(bad).toBe(0);
  });

  it('her tip görülür, dağılım makul (açık ofis en sık, mutfak seyrek ama var)', () => {
    const n: Record<string, number> = {};
    let tot = 0;
    for (const s of SEEDS.slice(0, 100))
      for (let i = -R; i <= R; i++)
        for (let j = -R; j <= R; j++) {
          const z = zoneAt(i, j, s);
          n[z] = (n[z] ?? 0) + 1;
          tot++;
        }
    for (const id of [...Object.keys(FLOOR.zones), LOBBY]) expect(n[id] ?? 0, id).toBeGreaterThan(0);
    const share = (id: string) => n[id] / tot;
    expect(share('open')).toBeGreaterThan(0.15);
    for (const id of Object.keys(FLOOR.zones))
      if (id !== 'open') expect(share(id), id).toBeLessThan(share('open'));
    expect(share('kitchen')).toBeGreaterThan(0.02);
    expect(share('kitchen')).toBeLessThan(0.08);
  });

  it('her tipin 3–4 varyantı var; her varyant ve aynası: doluluk ≤ %35, 64×64 boş cep, eşya odada', () => {
    for (const [id, z] of Object.entries(FLOOR.zones)) {
      expect(z.variants.length, id).toBeGreaterThanOrEqual(3);
      expect(z.variants.length, id).toBeLessThanOrEqual(4);
    }
    const ids = new Set<string>();
    for (const { v } of allVariants()) {
      expect(ids.has(v.id), `yinelenen varyant ${v.id}`).toBe(false);
      ids.add(v.id);
      for (const mirror of [false, true]) {
        const loc = expandVariant(v, mirror);
        const p = {
          ...planBlock(0, 0, 1),
          ...loc,
          room: { x: 0, y: 0, w: ROOM, h: ROOM },
        };
        expect(fillRatio(p), `${v.id} ${mirror}`).toBeLessThanOrEqual(FLOOR.fillMax);
        expect(hasPocket(p), `${v.id} ${mirror} cep`).toBe(true);
        for (const it of loc.items) {
          expect(it.x, `${v.id} ${it.key}`).toBeGreaterThanOrEqual(0);
          expect(it.x, `${v.id} ${it.key}`).toBeLessThanOrEqual(ROOM);
          expect(it.y, `${v.id} ${it.key}`).toBeGreaterThanOrEqual(0);
          expect(it.y, `${v.id} ${it.key}`).toBeLessThanOrEqual(ROOM);
        }
        for (const pd of loc.pads) expect(FLOOR.styles[pd.style], `${v.id} ${pd.style}`).toBeTruthy();
      }
    }
  });

  it('ayna x → 288 − x; kapı yönü e↔w döner', () => {
    const v = FLOOR.zones.meeting.variants.find((x) => x.id === 'meeting-c')!;
    const a = expandVariant(v, false),
      b = expandVariant(v, true);
    expect(b.items[0].x).toBe(ROOM - a.items[0].x);
    expect(a.doors[0].dir).toBe('e');
    expect(b.doors[0].dir).toBe('w');
    expect(b.doors[0].x).toBe(ROOM - a.doors[0].x);
  });

  it('odalı varyantlarda her odanın kapısı var; kapı noktasında kapı karesi, duvarlar 16 ızgarasında', () => {
    for (const { v } of allVariants()) {
      for (const mirror of [false, true]) {
        const { doors, walls } = expandVariant(v, mirror);
        const want = (v.rooms ?? []).reduce((n, r) => n + (r.doors?.length ?? 0), 0);
        expect(doors.filter((d) => d.room).length, v.id).toBe(want);
        for (const w of walls) {
          expect(w.x % 16, `${v.id} ${w.key}`).toBe(0);
          expect(w.y % 16, `${v.id} ${w.key}`).toBe(0);
        }
        for (const d of doors.filter((d) => d.room)) {
          // E6b: kapı noktası ağzın (span hücre) dış kenar ortası; ağzın her hücresi kapı karesi
          expect(d.span, `${v.id} ağız`).toBeGreaterThanOrEqual(1);
          const horiz = d.dir === 'n' || d.dir === 's',
            inward = d.dir === 's' || d.dir === 'e' ? -8 : 8;
          for (let k = 0; k < d.span; k++) {
            const along = (k - (d.span - 1) / 2) * 16,
              cx = horiz ? d.x + along : d.x + inward,
              cy = horiz ? d.y + inward : d.y + along;
            const cell = walls.find((w) => cx > w.x && cx < w.x + w.w && cy > w.y && cy < w.y + w.h);
            expect(cell?.door, `${v.id} ${mirror} kapı ${d.x},${d.y} hücre ${k}`).toBe(true);
            const pre = cell?.kind === 'glass' ? 'glassdoor' : 'door';
            expect(cell?.key, v.id).toBe(`${pre}_${horiz ? 'h' : 'v'}_0`);
          }
        }
      }
    }
  });

  it('sprite anahtarları atlasta (`sp`) ya da F6N `office` dokusunda, boyları veriyle aynı', () => {
    const raw = JSON.parse(
      readFileSync(new URL('../../public/assets/sprites.json', import.meta.url), 'utf8'),
    );
    const fr = raw.frames ?? raw.textures?.[0]?.frames;
    const list: { filename: string; frame: { w: number; h: number } }[] = Array.isArray(fr)
      ? fr
      : Object.entries(fr).map(([filename, v]) => ({
          filename,
          ...(v as { frame: { w: number; h: number } }),
        }));
    const atlas = new Map(list.map((f) => [f.filename, f.frame]));
    const size = (name: string) => {
      const o = officeArtPixels(name);
      return o ? { w: o.w, h: o.h } : atlas.get(name);
    };
    const keys = new Set<string>(),
      tiles = new Set<string>();
    for (const { v } of [...allVariants(), ...allVariants('modern'), ...allVariants('otopark')])
      // modern kat (Mülakat) ve Otopark kareleri de
      for (const m of [false, true]) {
        const e = expandVariant(v, m);
        for (const it of e.items) keys.add(it.key);
        for (const w of e.walls) tiles.add(w.key);
      }
    for (const k of keys) {
      const f = size(`${k}_0`);
      expect(f, k).toBeTruthy();
      expect(FLOOR.sizes[k], k).toEqual([f!.w, f!.h]);
      for (let n = 1; n < (FLOOR.anim[k] ?? 1); n++) expect(size(`${k}_${n}`), `${k}_${n}`).toBeTruthy();
    }
    for (const t of tiles) expect(officeArtPixels(t), t).toBeTruthy();
    for (const z of [FLOOR.lobby, ...Object.values(FLOOR.zones)])
      if (z.floor.tile) expect(officeArtPixels(`${z.floor.tile}_0`), z.floor.tile).toBeTruthy();
  });

  it('kapı arama (E2 rozeti): lobide asansör kapısı, ikon adları office dokusunda, tohumlu ve sınırlı', () => {
    for (const seed of [1, 7, 99]) {
      const d = nearestDoor(0, -90, seed, 40);
      expect(d?.kind).toBe('elevator');
      expect(d && { x: d.x, y: d.y }).toEqual({ x: 0, y: -96 });
      expect(doorIcon(d!.kind)).toBe('elevator');
    }
    expect(nearestDoor(NaN, 0, 1, 100)).toBeNull();
    expect(nearestDoor(0, -90, 1, 0)).toBeNull();
    for (const icon of Object.values(FLOOR.doorIcon))
      expect(ZONE_ICON_FRAMES, icon).toContain(`zone_${icon}_0`);
    // her bölge kapısının türü ya ikon verir ya da bilinçli boş (açık ofis/dinlenme/boş halı kapısız)
    const kinds = new Set<string>();
    for (const { v } of allVariants()) for (const d of expandVariant(v, false).doors) kinds.add(d.kind);
    for (const k of kinds) expect(doorIcon(k), k).toBeTruthy();
    // aynı tohum aynı kapı, uzak bölgede de
    expect(nearestDoor(5000, 3000, 7, 160)).toEqual(nearestDoor(5000, 3000, 7, 160));
  });

  it('blok ızgarası: blok 320, oda 288, komşu odalar arası 32 koridor', () => {
    const a = planBlock(0, 0, 3),
      b = planBlock(1, 0, 3);
    expect(BLOCK).toBe(320);
    expect(b.room.x - (a.room.x + a.room.w)).toBe(32);
    expect(b.block.x).toBe(a.block.x + BLOCK);
  });
  it('E6b: her odanın ≥ 2 kapısı ayrı kenarda, ağız veriyle (`doorSpan`, ≥ 1 hücre; Cenk: genişletme yok, 1); ayna ağzı simetrik', () => {
    expect(FLOOR.doorSpan).toBeGreaterThanOrEqual(1);
    for (const { v } of allVariants())
      for (const rm of v.rooms ?? []) {
        expect(rm.doors?.length ?? 0, v.id).toBeGreaterThanOrEqual(2);
        expect(new Set(rm.doors!.map((d) => d.side)).size, v.id).toBe(rm.doors!.length);
      }
    for (const { v } of allVariants()) {
      const a = expandVariant(v, false).walls.filter((w) => w.door),
        b = expandVariant(v, true).walls.filter((w) => w.door);
      const key = (w: { x: number; y: number }) => `${w.x},${w.y}`;
      expect(new Set(b.map(key)), v.id).toEqual(new Set(a.map((w) => key({ x: ROOM - w.x - w.w, y: w.y }))));
    }
  });

  it('E6b: kaçış kapısı (`spawn: false`) grup doğuşu adayı değil; aday kapılar odada birer tane', () => {
    let esc = 0;
    for (const seed of SEEDS.slice(0, 10))
      for (let bi = -3; bi <= 3; bi++)
        for (let bj = -3; bj <= 3; bj++) {
          const p = planBlock(bi, bj, seed),
            near = doorsNear(p.room.x + 144, p.room.y + 144, seed, 200).filter(
              (d) => blockOf(d.x) === bi && blockOf(d.y) === bj,
            );
          expect(near.every((d) => d.spawn)).toBe(true);
          for (const d of p.doors.filter((d) => !d.spawn)) {
            esc++;
            expect(near).not.toContainEqual(d);
          }
          expect(near.filter((d) => d.room)).toHaveLength(p.rooms.length);
        }
    expect(esc).toBeGreaterThan(50);
  });

  it('F6S açık kapı: her oda kapısı ağzı kadar (span) kapı hücresine düşer, açık kareleri (`_1`) çizili', () => {
    let n = 0;
    for (const seed of SEEDS.slice(0, 20))
      for (let bi = -3; bi <= 3; bi++)
        for (let bj = -3; bj <= 3; bj++) {
          const p = planBlock(bi, bj, seed);
          for (const d of p.doors) {
            const cs = doorCells(p, d.x, d.y);
            if (!d.room) {
              expect(cs, `işaretli ${d.kind}`).toEqual([]);
              continue;
            }
            n++;
            expect(cs, `${p.variant} ${d.x},${d.y}`).toHaveLength(d.span);
            for (const c of cs) {
              expect(c.door).toBe(true);
              expect(c.key).toMatch(/^(glass)?door_[hv]_0$/);
              expect(officeArtPixels(openKey(c.key)), openKey(c.key)).toBeTruthy();
            }
          }
        }
    expect(n).toBeGreaterThan(100);
    expect(doorCells(planBlock(0, 0, 1), NaN, 0)).toEqual([]);
    expect(doorCells(planBlock(0, 0, 1), 12345, 0)).toEqual([]);
    expect(openKey('glassdoor_v_0')).toBe('glassdoor_v_1');
  });
});

describe('modern kat zemini (Cenk 2026-12-18 seçenek 6)', () => {
  it('modern: lobi koyu meşe, açık ofis/atrium grafit, koridor haritanın; classic bayt bayt eski', () => {
    expect(lobbyFloorOf('modern').tile).toBe('floor_oak');
    expect(corridorOf('modern')).toEqual({ pattern: 'carpet', a: '#4a4c56', b: '#4e505a' });
    expect(planBlock(0, 0, 7, 'modern').floor.tile).toBe('floor_oak');
    for (const z of ['open', 'atrium']) expect(mapOf('modern')!.zones[z].floor.tile).toBe('floor_oak');
    expect(lobbyFloorOf(null)).toBe(FLOOR.lobby.floor);
    expect(corridorOf(null)).toBe(FLOOR.corridor);
    expect(planBlock(0, 0, 7).floor).toBe(FLOOR.lobby.floor);
    expect(FLOOR.lobby.floor.tile).toBe('floor_lobby');
    expect(FLOOR.zones.open.floor.tile).toBe('floor_office');
  });
});

describe('Otopark (kat −3, maps.otopark)', () => {
  const M = mapOf('otopark')!,
    KEYS = new Set(allVariants('otopark').flatMap(({ v }) => (v.items ?? []).map((it) => it[0])));

  it('kanca: yalnız ?test ile ve yalnız haritalı run; bilinmeyen ad bugünkü harita', () => {
    expect(venueMap('modern', '?test&venue=otopark')).toBe('otopark');
    expect(venueMap('modern', '?venue=otopark')).toBe('modern');
    expect(venueMap('modern', '?test')).toBe('modern');
    expect(venueMap('modern', '?test&venue=yok')).toBe('modern');
    expect(venueMap(null, '?test&venue=otopark')).toBeNull();
  });
  it('lobi bugünkü lobiye sadık: üç asansör ve kapıları aynı yerde, duvar aynı', () => {
    const o = planBlock(0, 0, 7, 'otopark'),
      m = planBlock(0, 0, 7, 'modern');
    expect(o.zone).toBe(LOBBY);
    expect(o.doors).toEqual(m.doors);
    expect(o.walls).toEqual(m.walls);
    expect(o.items.filter((i) => i.key === 'elevator')).toEqual(m.items.filter((i) => i.key === 'elevator'));
  });
  it('her tip görülür, en çok bir küçük oda türü; aynı tip yan yana yalnız omurgada', () => {
    const n: Record<string, number> = {};
    let bad = 0;
    for (const s of SEEDS.slice(0, 60))
      for (let i = -R; i <= R; i++)
        for (let j = -R; j <= R; j++) {
          const z = zoneAt(i, j, s, 'otopark');
          n[z] = (n[z] ?? 0) + 1;
          if (z !== M.spine!.zone)
            for (const [a, b] of [
              [i + 1, j],
              [i, j + 1],
            ])
              if (zoneAt(a, b, s, 'otopark') === z) bad++;
        }
    expect(bad).toBe(0);
    for (const id of [...Object.keys(M.zones), LOBBY]) expect(n[id] ?? 0, id).toBeGreaterThan(0);
    expect(Object.values(M.zones).filter((z) => z.variants.some((v) => v.rooms?.length))).toHaveLength(1);
  });
  it('zemin işaretleri çizilebilir, tabela yazıları yalnız kısa kod; doluluk ≤ %35, 64×64 boş cep', () => {
    for (const { v } of allVariants('otopark'))
      for (const mirror of [false, true]) {
        const loc = expandVariant(v, mirror),
          p = { ...planBlock(0, 0, 1), ...loc, room: { x: 0, y: 0, w: ROOM, h: ROOM } };
        expect(fillRatio(p), v.id).toBeLessThanOrEqual(FLOOR.fillMax);
        expect(hasPocket(p), v.id).toBe(true);
        for (const pd of loc.pads) {
          expect(PARKING_MARKS, `${v.id} ${pd.style}`).toContain(pd.style);
          if (pd.style === 'code') expect(pd.t, v.id).toMatch(/^(-3|[A-E][1-4])$/);
          else expect(pd.t).toBeUndefined();
        }
      }
  });
  it('her eşya ya katı ya süs (ikisi birden değil); asansör ikisi de değil', () => {
    for (const k of KEYS) {
      if (k === 'elevator') continue;
      expect(M.solid.includes(k) !== !!decorOf(k, 'otopark'), k).toBe(true);
    }
  });
  it('katılar arası: ya bitişik (≤ 8, aradan kimse geçemez) ya ≥ 44 birim (≥ 3 karakter), komşu blok dahil', () => {
    for (const seed of SEEDS.slice(0, 8)) {
      const all = [];
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) all.push(...solidItems(planBlock(i, j, seed, 'otopark'), 'otopark'));
      for (let a = 0; a < all.length; a++)
        for (let b = a + 1; b < all.length; b++) {
          const A = all[a],
            B = all[b],
            dx = Math.max(A.x - B.x - B.w, B.x - A.x - A.w),
            dy = Math.max(A.y - B.y - B.h, B.y - A.y - A.h),
            gap = Math.max(dx, dy);
          expect(gap, 'üst üste').toBeGreaterThanOrEqual(0);
          expect(gap <= 8 || gap >= 44, `${JSON.stringify([A, B])} ara ${gap}`).toBe(true);
        }
    }
  });
});
