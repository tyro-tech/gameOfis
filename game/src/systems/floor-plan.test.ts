import { ARCHIVE_MARKS } from '../art/archive-art';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { officeArtPixels, ZONE_ICON_FRAMES } from '../art/office-art';
import { CANTEEN_DOORS, CANTEEN_MARKS } from '../art/canteen-art';
import { PARKING_DOORS, PARKING_MARKS, markStyle } from '../art/parking-art';
import { MEETING_DOORS, MEETING_MARKS } from '../art/meeting-art';
import { ROOF_MARKS } from '../art/roof-art';
import { METROBUS_DOORS, METROBUS_MARKS } from '../art/metrobus-art';
import { SERVER_MARKS } from '../art/server-art';
import { VENUE_PAINT } from '../art/venue-paint';
import {
  BLOCK,
  FLOOR,
  LOBBY,
  ROOM,
  allVariants,
  blockCode,
  blockOf,
  corridorOf,
  doorCells,
  doorIcon,
  doorsNear,
  expandVariant,
  fillRatio,
  hasPocket,
  itemRect,
  lobbyFloorOf,
  mapOf,
  nearestDoor,
  openKey,
  shutKey,
  decorOf,
  planBlock,
  solidItems,
  zoneAt,
  type BlockPlan,
  type PlanRect,
} from './floor-plan';

const SEEDS = Array.from({ length: 500 }, (_, k) => (k * 2654435761 + 12345) >>> 0);
/** kendi haritası ve zemin resmi olan Survivor mekânları (veri sırasıyla) */
const VENUES = ['otopark', 'yemekhane', 'sunucu', 'toplanti', 'arsiv', 'cati', 'metrobus'];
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
    // modern kat (Mülakat) ve Survivor mekânlarının kareleri de
    for (const { v } of [null, 'modern', ...VENUES].flatMap((m) => allVariants(m)))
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

describe.each(VENUES)('Survivor mekânı: %s (ortak kurallar)', (map) => {
  const M = mapOf(map)!,
    KEYS = new Set(allVariants(map).flatMap(({ v }) => (v.items ?? []).map((it) => it[0])));

  it('lobi bugünkü lobiye sadık: üç asansör ve kapıları aynı yerde, duvar aynı', () => {
    if (map === 'metrobus') return; // durakta asansör yok, üst geçit merdiveni var (kendi testi aşağıda)
    const o = planBlock(0, 0, 7, map),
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
          const z = zoneAt(i, j, s, map);
          n[z] = (n[z] ?? 0) + 1;
          if (z !== M.spine!.zone)
            for (const [a, b] of [
              [i + 1, j],
              [i, j + 1],
            ])
              if (zoneAt(a, b, s, map) === z) bad++;
        }
    expect(bad).toBe(0);
    for (const id of [...Object.keys(M.zones), LOBBY]) expect(n[id] ?? 0, id).toBeGreaterThan(0);
    expect(Object.values(M.zones).filter((z) => z.variants.some((v) => v.rooms?.length))).toHaveLength(1);
  });
  it('her eşya ya katı ya süs (ikisi birden değil); asansör ve oda gövdesi (`shell`) ikisi de değil', () => {
    for (const k of KEYS) {
      if (k === 'elevator') continue;
      if (M.shell?.includes(k)) {
        expect(M.solid.includes(k) || !!decorOf(k, map), k).toBe(false);
        continue;
      }
      expect(M.solid.includes(k) !== !!decorOf(k, map), k).toBe(true);
    }
  });
  it('katılar arası: ya bitişik (≤ 8, aradan kimse geçemez) ya ≥ 44 birim (≥ 3 karakter), komşu blok dahil', () => {
    for (const seed of SEEDS.slice(0, 8)) {
      const all = [];
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) all.push(...solidItems(planBlock(i, j, seed, map), map));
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

describe('Otopark (kat −3, maps.otopark)', () => {
  it('zemin işaretleri çizilebilir, tabela yazıları yalnız kısa kod; doluluk ≤ %35, 64×64 boş cep', () => {
    for (const { v } of allVariants('otopark'))
      for (const mirror of [false, true]) {
        const loc = expandVariant(v, mirror),
          p = { ...planBlock(0, 0, 1), ...loc, room: { x: 0, y: 0, w: ROOM, h: ROOM } };
        expect(fillRatio(p), v.id).toBeLessThanOrEqual(FLOOR.fillMax);
        expect(hasPocket(p), v.id).toBe(true);
        for (const pd of loc.pads) {
          expect(PARKING_MARKS, `${v.id} ${pd.style}`).toContain(pd.style);
          if (pd.style === 'code')
            expect(pd.t, v.id).toBe('-3'); // blok kodu veride değil, koordinattan
          else expect(pd.t).toBeUndefined();
        }
      }
  });
  it('blok kodu: aynı tohum aynı kod; 3×3 içinde (her 6×6 pencerede) tekrar yok; plan `spot` işaretine yazar', () => {
    for (const s of [...SEEDS.slice(0, 6), 0, 4294967295])
      for (const [i0, j0] of [
        [0, 0],
        [-9, 4],
        [-3, -40],
      ]) {
        const codes = [];
        for (let i = i0; i < i0 + 6; i++) for (let j = j0; j < j0 + 6; j++) codes.push(blockCode(i, j, s));
        expect(new Set(codes).size).toBe(36);
        for (const c of codes) expect(c).toMatch(/^[A-F][1-6]$/);
      }
    let n = 0;
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const p = planBlock(i, j, 7, 'otopark');
        expect(planBlock(i, j, 7, 'otopark')).toEqual(p);
        for (const pd of p.pads)
          if (pd.style === 'spot') {
            n++;
            expect(pd.t).toBe(blockCode(i, j, 7));
          }
      }
    expect(n).toBeGreaterThan(20);
  });
  it('teknik oda kapısı metal (kapalı + açık kare); ofis katlarının kapısı aynı', () => {
    const keys = (map?: string) =>
      new Set(
        allVariants(map).flatMap(({ v }) =>
          expandVariant(v, false, map)
            .walls.filter((w) => w.door)
            .map((w) => w.key),
        ),
      );
    expect([...keys('otopark')].sort()).toEqual(['pk_door_h_0', 'pk_door_v_0']);
    for (const k of keys('otopark')) expect(PARKING_DOORS).toContain(openKey(k));
    for (const m of [undefined, 'modern'])
      for (const k of keys(m)) expect(k).toMatch(/^(door|glassdoor)_[hv]_0$/);
  });
  it('yön okları şeritle tutarlı (trafik sağdan) ve hiçbir şeyin üstüne binmez, komşu blok dahil', () => {
    const hit = (a: PlanRect, b: PlanRect) =>
      a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    for (const seed of SEEDS.slice(0, 6)) {
      const arrows: (PlanRect & { id: string })[] = [],
        things: (PlanRect & { id: string })[] = [];
      for (let i = -3; i <= 3; i++)
        for (let j = -3; j <= 3; j++) {
          const p = planBlock(i, j, seed, 'otopark');
          p.pads.forEach((pd, k) => {
            const id = `${p.variant} ${i},${j} ${k} ${pd.style}`,
              st = markStyle(pd.style, p.mirror),
              cx = pd.x + pd.w / 2 - p.room.x,
              cy = pd.y + pd.h / 2 - p.room.y;
            if (!/^(light|pipe)$/.test(pd.style)) things.push({ ...pd, id });
            if (!/^(arrow-|up$)/.test(pd.style)) return;
            arrows.push({ ...pd, id });
            // yol: üst kenar doğuya, alt kenar batıya; geçit: sol kenar kuzeye, sağ kenar güneye
            if (cy < 0) expect(st, id).toBe('arrow-e');
            else if (cy > ROOM) expect(st, id).toBe('arrow-w');
            else if (cx < 0) expect(st, id).toBe('arrow-n');
            else if (cx > ROOM) expect(st, id).toBe('arrow-s');
            else if (pd.style !== 'up') expect(st, id).toBe(cx < ROOM / 2 ? 'arrow-s' : 'arrow-n');
          });
          for (const w of p.walls) things.push({ x: w.x, y: w.y, w: 16, h: 22, id: 'duvar' });
          for (const it of p.items) {
            const [w, h] = FLOOR.sizes[it.key] ?? [32, 40];
            things.push({ x: it.x - w / 2, y: it.y - h / 2, w, h, id: it.key });
          }
        }
      expect(arrows.length).toBeGreaterThan(20);
      for (const a of arrows)
        for (const t of things) if (t.id !== a.id) expect(hit(a, t), `${a.id} × ${t.id}`).toBe(false);
    }
  });
});

describe('Yemekhane (kat −1, maps.yemekhane)', () => {
  const V = allVariants('yemekhane'),
    M = mapOf('yemekhane')!;

  it('zemin işaretleri çizilebilir ve yazısız; doluluk ≤ %35, 64×64 boş cep', () => {
    for (const { v } of V)
      for (const mirror of [false, true]) {
        const loc = expandVariant(v, mirror),
          p = { ...planBlock(0, 0, 1), ...loc, room: { x: 0, y: 0, w: ROOM, h: ROOM } };
        expect(fillRatio(p), v.id).toBeLessThanOrEqual(FLOOR.fillMax);
        expect(hasPocket(p), v.id).toBe(true);
        for (const pd of loc.pads) {
          expect(CANTEEN_MARKS, `${v.id} ${pd.style}`).toContain(pd.style);
          expect(pd.t, v.id).toBeUndefined();
        }
      }
  });
  it('mutfak kapısı çarpma kapı (kapalı + açık kare)', () => {
    const keys = new Set(
      V.flatMap(({ v }) => expandVariant(v, false, 'yemekhane').walls.filter((w) => w.door)).map(
        (w) => w.key,
      ),
    );
    expect([...keys].sort()).toEqual(['cn_door_h_0', 'cn_door_v_0']);
    for (const k of keys) expect(CANTEEN_DOORS).toContain(openKey(k));
  });
  it('eşya payı ≤ %2 hedefi veride; süste kırılabilir türü yok', () => {
    expect(M.obstacle.areaMax).toBeLessThanOrEqual(0.02);
    for (const k of M.decor!.keys) expect(k).not.toMatch(/bin|cop|sebil|cooler|print|yazici|box|koli/);
  });
  it('ayak izi, sıra ve şerit eşyanın, duvarın ya da başka işaretin üstüne binmez (komşu blok dahil)', () => {
    const hit = (a: PlanRect, b: PlanRect) =>
      a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    for (const seed of SEEDS.slice(0, 6)) {
      const marks: (PlanRect & { id: string })[] = [],
        things: (PlanRect & { id: string })[] = [];
      for (let i = -3; i <= 3; i++)
        for (let j = -3; j <= 3; j++) {
          const p = planBlock(i, j, seed, 'yemekhane');
          p.pads.forEach((pd, k) => {
            const id = `${p.variant} ${i},${j} ${k} ${pd.style}`;
            if (pd.style !== 'lamp') things.push({ ...pd, id });
            if (/^(steps|queue|arrow)-|^(strip|cutlery)$/.test(pd.style)) marks.push({ ...pd, id });
          });
          for (const w of p.walls) things.push({ x: w.x, y: w.y, w: 16, h: 22, id: 'duvar' });
          for (const it of p.items) things.push({ ...itemRect(it), id: it.key });
        }
      expect(marks.length).toBeGreaterThan(20);
      const bad = marks.flatMap((a) =>
        things.filter((t) => t.id !== a.id && hit(a, t)).map((t) => `${a.id} × ${t.id}`),
      );
      expect(bad).toEqual([]);
    }
  });
});

describe('Sunucu Odası (kat 23, maps.sunucu)', () => {
  const V = allVariants('sunucu'),
    M = mapOf('sunucu')!,
    racks = (p: BlockPlan) => p.items.filter((it) => it.key.startsWith('sv_row_')).map(itemRect);

  it('zemin işaretleri çizilebilir ve yazısız; doluluk ≤ %35, 64×64 boş cep; süste kırılabilir türü yok', () => {
    for (const { v } of V)
      for (const mirror of [false, true]) {
        const loc = expandVariant(v, mirror),
          p = { ...planBlock(0, 0, 1), ...loc, room: { x: 0, y: 0, w: ROOM, h: ROOM } };
        expect(fillRatio(p), v.id).toBeLessThanOrEqual(FLOOR.fillMax);
        expect(hasPocket(p), v.id).toBe(true);
        for (const pd of loc.pads) {
          expect(SERVER_MARKS, `${v.id} ${pd.style}`).toContain(pd.style);
          expect(pd.t, v.id).toBeUndefined();
        }
      }
    for (const k of M.decor!.keys) expect(k).not.toMatch(/bin|cop|sebil|cooler|print|yazici|box|koli/);
  });
  it('dikey eksen: raf hatları dünyada 160 birimde bir, sıra dört kabin (96 birim), koridor ≥ 120, sırada geçit', () => {
    expect(M.obstacle.areaMax).toBeLessThanOrEqual(0.03);
    for (const seed of SEEDS.slice(0, 8)) {
      const all: PlanRect[] = [],
        banks: PlanRect[] = [];
      for (let i = -3; i <= 3; i++)
        for (let j = -3; j <= 3; j++) {
          const p = planBlock(i, j, seed, 'sunucu');
          if (p.zone === 'aisle') expect(racks(p).length, p.variant).toBeGreaterThan(0);
          all.push(...racks(p));
          banks.push(...p.items.filter((it) => it.key === 'sv_bank').map(itemRect));
        }
      for (const r of all) {
        expect((((r.x + r.w / 2 - 80) % 160) + 160) % 160, 'hat').toBe(0);
        expect([r.w, r.h]).toEqual([32, 96]);
      }
      // yan yana kabinler de yandaki sıraya koridor bırakır
      for (const b of banks)
        for (const a of all)
          if (a.y < b.y + b.h && b.y < a.y + a.h)
            expect(Math.max(a.x - b.x - b.w, b.x - a.x - a.w), 'koridor').toBeGreaterThanOrEqual(120);
      for (const a of all)
        for (const b of all) {
          if (b.x > a.x) expect(b.x - a.x - a.w, 'koridor').toBeGreaterThanOrEqual(120);
          if (b.x === a.x && b.y > a.y) expect(b.y - a.y - a.h, 'geçit').toBeGreaterThanOrEqual(44);
        }
    }
  });
  it('izleme odası cam ve cam kapılı; yer işareti (kanal, paspas, ızgara) eşyaya ve duvara binmez', () => {
    const rooms = V.filter(({ v }) => v.rooms?.length);
    expect(rooms.map(({ zone }) => zone)).toEqual(['noc']);
    const keys = expandVariant(rooms[0].v, false, 'sunucu').walls.filter((w) => w.door);
    expect([...new Set(keys.map((w) => w.key))].sort()).toEqual(['glassdoor_h_0', 'glassdoor_v_0']);
    const hit = (a: PlanRect, b: PlanRect) =>
      a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    for (const { v } of V) {
      const e = expandVariant(v, false, 'sunucu'),
        things = [
          ...e.walls.map((w) => ({ x: w.x, y: w.y, w: 16, h: 22, id: 'duvar' })),
          ...e.items.map((it) => ({ ...itemRect(it), id: it.key })),
        ];
      for (const pd of e.pads)
        if (/^(duct|mat|vent)$/.test(pd.style))
          for (const t of things) expect(hit(pd, t), `${v.id} ${pd.style} × ${t.id}`).toBe(false);
    }
  });
});

describe('Toplantı Katı (kat 22, maps.toplanti)', () => {
  const V = allVariants('toplanti'),
    M = mapOf('toplanti')!,
    SALONS = V.filter(({ v }) => v.rooms?.length);

  it('zemin işaretleri çizilebilir ve yazısız; doluluk ≤ %35, 64×64 boş cep; süste kırılabilir türü yok', () => {
    for (const { v } of V)
      for (const mirror of [false, true]) {
        const loc = expandVariant(v, mirror),
          p = { ...planBlock(0, 0, 1), ...loc, room: { x: 0, y: 0, w: ROOM, h: ROOM } };
        expect(fillRatio(p), v.id).toBeLessThanOrEqual(FLOOR.fillMax);
        expect(hasPocket(p), v.id).toBe(true);
        for (const pd of loc.pads) {
          expect(MEETING_MARKS, `${v.id} ${pd.style}`).toContain(pd.style);
          expect(pd.t, v.id).toBeUndefined();
        }
      }
    for (const k of M.decor!.keys) expect(k).not.toMatch(/bin|cop|sebil|cooler|print|yazici|koli/);
    expect(M.obstacle.areaMax).toBeLessThanOrEqual(0.03);
  });
  it('salon: cam, karşılıklı iki cam kapı aynı hizada; tek katı masa, dört yanı camdan ≥ 48; kapı ile masa üst üste değil', () => {
    expect(SALONS.map(({ zone }) => zone)).toEqual(['salon', 'salon', 'salon']);
    for (const { v } of SALONS) {
      const [rm] = v.rooms!,
        e = expandVariant(v, false, 'toplanti'),
        ds = e.doors.filter((d) => d.room),
        tables = solidItems(e as unknown as BlockPlan, 'toplanti');
      expect(v.rooms, v.id).toHaveLength(1);
      expect(rm.wall).toBe('glass');
      expect(ds.map((d) => d.dir).sort(), v.id).toEqual(['n', 's']);
      expect(ds[0].x, v.id).toBe(ds[1].x);
      expect(
        e.walls.filter((w) => w.door).map((w) => w.key),
        v.id,
      ).toEqual(['mt_door_h_0', 'mt_door_h_0']);
      expect(tables, v.id).toHaveLength(1);
      const [t] = tables,
        C = FLOOR.cell;
      for (const gap of [
        t.x - rm.x - C,
        rm.x + rm.w - C - t.x - t.w,
        t.y - rm.y - C,
        rm.y + rm.h - C - t.y - t.h,
      ])
        expect(gap, v.id).toBeGreaterThanOrEqual(48);
      // kapıdan kapıya düz geçiş: ağız masanın yanında kalır
      expect(ds[0].x + C / 2 <= t.x || ds[0].x - C / 2 >= t.x + t.w, v.id).toBe(true);
    }
    for (const k of ['mt_door_h_0', 'mt_door_h_1', 'mt_door_h_2']) expect(MEETING_DOORS).toContain(k);
  });
  it('salonlar omurgada değil (lobinin altındaki hariç); blokların payı %12–45 (4 tohum, 25×25 blok)', () => {
    let n = 0,
      all = 0;
    for (const seed of SEEDS.slice(0, 4))
      for (let i = -12; i <= 12; i++)
        for (let j = -12; j <= 12; j++) {
          const z = zoneAt(i, j, seed, 'toplanti');
          all++;
          if (z !== 'salon') continue;
          n++;
          if (i !== M.near!.at[0] || j !== M.near!.at[1]) expect(Math.abs(i) % M.spine!.every).not.toBe(0);
        }
    expect(n / all).toBeGreaterThanOrEqual(0.12);
    expect(n / all).toBeLessThanOrEqual(0.45);
  });
  it('ilk ekran: lobinin altında her tohumda salon; kuzey camı ve kapısı telefon kadrajında (yarı en 160, alt 320)', () => {
    expect(M.near).toEqual({ at: [0, 1], zone: 'salon' });
    const seen = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const p = planBlock(0, 1, seed, 'toplanti');
      expect(p.zone, `${seed}`).toBe('salon');
      seen.add(p.variant);
      const [r] = p.rooms,
        door = p.walls.filter((w) => w.door)[0];
      expect(r.x, p.variant).toBeGreaterThanOrEqual(-160);
      expect(r.x + r.w, p.variant).toBeLessThanOrEqual(160);
      // cam şerit ve odanın içinden ≥ 64 birim görünür
      expect(320 - r.y - FLOOR.cell, p.variant).toBeGreaterThanOrEqual(64);
      expect(door.y, p.variant).toBe(r.y);
      // komşusu salon değil
      for (const [i, j] of [
        [-1, 1],
        [1, 1],
        [0, 2],
        [0, 0],
      ])
        expect(zoneAt(i, j, seed, 'toplanti'), `${seed} ${i},${j}`).not.toBe('salon');
    }
    expect(seen.size).toBe(SALONS.length);
  });
  it('kapı eşiği ve köşe halısı duvara, eşik eşyaya da binmez', () => {
    const hit = (a: PlanRect, b: PlanRect) =>
      a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    for (const { v } of V) {
      const e = expandVariant(v, false, 'toplanti');
      for (const pd of e.pads) {
        if (!/^(step|rug)$/.test(pd.style)) continue;
        for (const w of e.walls)
          expect(hit(pd, { x: w.x, y: w.y, w: 16, h: 22 }), `${v.id} ${pd.style} × duvar`).toBe(false);
        if (pd.style === 'step')
          for (const it of e.items) expect(hit(pd, itemRect(it)), `${v.id} eşik × ${it.key}`).toBe(false);
      }
    }
  });
});

describe('Arşiv Bodrumu (kat −2, maps.arsiv)', () => {
  const V = allVariants('arsiv'),
    M = mapOf('arsiv')!,
    shelf = (k: string) => /^ar_(shelf|side)_/.test(k),
    hit = (a: PlanRect, b: PlanRect) =>
      a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  it('zemin işaretleri çizilebilir ve yazısız; doluluk ≤ %35, 64×64 boş cep; süste kırılabilir türü yok', () => {
    for (const { v } of V)
      for (const mirror of [false, true]) {
        const loc = expandVariant(v, mirror),
          p = { ...planBlock(0, 0, 1), ...loc, room: { x: 0, y: 0, w: ROOM, h: ROOM } };
        expect(fillRatio(p), v.id).toBeLessThanOrEqual(FLOOR.fillMax);
        expect(hasPocket(p), v.id).toBe(true);
        for (const pd of loc.pads) {
          expect(ARCHIVE_MARKS, `${v.id} ${pd.style}`).toContain(pd.style);
          expect(pd.t, v.id).toBeUndefined();
        }
      }
    for (const k of M.decor!.keys) expect(k).not.toMatch(/bin|cop|sebil|cooler|print|yazici|box|koli/);
  });
  it('raf sokakları: iki raf arası ≥ 100 birim (komşu blok dahil); yalnız corner bölgesinde iki raf L yapar', () => {
    expect(M.obstacle.areaMax).toBeLessThanOrEqual(0.03);
    let flat = 0,
      side = 0;
    for (const seed of SEEDS.slice(0, 8)) {
      const all: (PlanRect & { b: string; z: string })[] = [];
      for (let i = -3; i <= 3; i++)
        for (let j = -3; j <= 3; j++) {
          const p = planBlock(i, j, seed, 'arsiv');
          for (const it of p.items)
            if (shelf(it.key)) all.push({ ...itemRect(it), b: `${i},${j}`, z: p.zone });
        }
      flat += all.filter((r) => r.w > r.h).length;
      side += all.filter((r) => r.w <= r.h).length;
      for (let a = 0; a < all.length; a++)
        for (let b = a + 1; b < all.length; b++) {
          const A = all[a],
            B = all[b],
            gap = Math.hypot(
              Math.max(0, A.x - B.x - B.w, B.x - A.x - A.w),
              Math.max(0, A.y - B.y - B.h, B.y - A.y - A.h),
            );
          if (A.b === B.b && A.z === 'corner') expect(gap, 'L bitişik').toBe(0);
          else
            expect(gap, `${A.z} ${A.b} · ${B.z} ${B.b}`).toBeGreaterThanOrEqual(
              A.z === LOBBY || B.z === LOBBY ? 80 : 100,
            );
        }
    }
    // kısmen yatay, kısmen dikey
    expect(Math.min(flat, side) / (flat + side)).toBeGreaterThan(0.3);
  });
  it('lobide raf görünür (kimlik ilk karede), kahramanın çevresi boş', () => {
    const p = planBlock(0, 0, 7, 'arsiv');
    expect(p.items.filter((it) => shelf(it.key))).toHaveLength(2);
    for (const r of solidItems(p, 'arsiv')) expect(hit(r, { x: -44, y: -44, w: 88, h: 88 })).toBe(false);
  });
  it('imza odası duvarlı ve ahşap kapılı; ray, paspas ve yaprak eşyaya ve duvara binmez', () => {
    const rooms = V.filter(({ v }) => v.rooms?.length);
    expect(rooms.map(({ zone }) => zone)).toEqual(['seal']);
    const keys = expandVariant(rooms[0].v, false, 'arsiv').walls.filter((w) => w.door);
    expect([...new Set(keys.map((w) => w.key))].sort()).toEqual(['door_h_0', 'door_v_0']);
    for (const { v } of V) {
      const e = expandVariant(v, false, 'arsiv'),
        things = [
          ...e.walls.map((w) => ({ x: w.x, y: w.y, w: 16, h: 22, id: 'duvar' })),
          ...e.items
            .filter((it) => it.key !== 'ar_compact') // ray, üstünde yürüdüğü rafın altından geçer
            .map((it) => ({ ...itemRect(it), id: it.key })),
        ];
      for (const pd of e.pads)
        if (/^(rail|mat|paper)$/.test(pd.style))
          for (const t of things) expect(hit(pd, t), `${v.id} ${pd.style} × ${t.id}`).toBe(false);
    }
  });
});

describe('Çatı terası (maps.cati)', () => {
  const V = allVariants('cati'),
    M = mapOf('cati')!,
    hit = (a: PlanRect, b: PlanRect) =>
      a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  it('zemin işaretleri çizilebilir ve yazısız; doluluk ≤ %35, 64×64 boş cep; süste kırılabilir türü yok', () => {
    for (const { v } of V)
      for (const mirror of [false, true]) {
        const loc = expandVariant(v, mirror),
          p = { ...planBlock(0, 0, 1), ...loc, room: { x: 0, y: 0, w: ROOM, h: ROOM } };
        expect(fillRatio(p), v.id).toBeLessThanOrEqual(FLOOR.fillMax);
        expect(hasPocket(p), v.id).toBe(true);
        for (const pd of loc.pads) {
          expect(ROOF_MARKS, `${v.id} ${pd.style}`).toContain(pd.style);
          expect(pd.t, v.id).toBeUndefined();
        }
      }
    for (const k of M.decor!.keys) expect(k).not.toMatch(/bin|cop|sebil|cooler|print|yazici|box|koli/);
    expect(M.obstacle.areaMax).toBeLessThanOrEqual(0.03);
  });
  it('mola alanı: her tohumda lobinin altındaki blok; deck, şemsiye ve iki bank var, deck üstünde ≥ 48 boş şerit', () => {
    expect(M.near).toEqual({ at: [0, 1], zone: 'mola' });
    const seen = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const p = planBlock(0, 1, seed, 'cati'),
        deck = p.pads.filter((d) => d.style === 'deck');
      expect(p.zone, `${seed}`).toBe('mola');
      seen.add(p.variant);
      expect(deck).toHaveLength(1);
      expect(p.items.filter((it) => it.key === 'ct_parasol')).toHaveLength(1);
      expect(p.items.filter((it) => it.key === 'ct_bench')).toHaveLength(2);
      const [d] = deck;
      for (const r of solidItems(p, 'cati')) {
        expect(r.x >= d.x && r.x + r.w <= d.x + d.w && r.y >= d.y && r.y + r.h <= d.y + d.h).toBe(true);
      }
      // boydan boya boş şerit: deck üstünde 48 birim yükseklikte bir kuşak
      const free = Array.from({ length: d.h - 48 }, (_, k) => ({ x: d.x, y: d.y + k, w: d.w, h: 48 }));
      expect(free.some((q) => !solidItems(p, 'cati').some((r) => hit(q, r)))).toBe(true);
    }
    expect(seen.size).toBe(2);
  });
  it('lobi: makine dairesi katı, üç asansör kapısı onun dibinde; kahramanın çevresi boş', () => {
    const p = planBlock(0, 0, 7, 'cati'),
      house = p.items.find((it) => it.key === 'ct_lift')!,
      r = itemRect(house);
    expect(p.doors.filter((d) => d.kind === 'elevator')).toHaveLength(3);
    for (const d of p.doors) {
      expect(Math.abs(d.y - r.y - r.h)).toBeLessThanOrEqual(1);
      expect(d.x > r.x && d.x < r.x + r.w).toBe(true);
    }
    for (const s of solidItems(p, 'cati')) expect(hit(s, { x: -44, y: -44, w: 88, h: 88 })).toBe(false);
  });
  it('teknik oda: tek tür, duvarlı, otoparkın metal kapısıyla; klima sık (blokların ≥ %25i), anten seyrek (≤ %8)', () => {
    const rooms = V.filter(({ v }) => v.rooms?.length);
    expect(rooms.map(({ zone }) => zone)).toEqual(['teknik']);
    const keys = expandVariant(rooms[0].v, false, 'cati').walls.filter((w) => w.door);
    expect([...new Set(keys.map((w) => w.key))].sort()).toEqual(['pk_door_h_0', 'pk_door_v_0']);
    // kapıların önü boş: süs de durmaz (engel sanılıyor)
    for (const mirror of [false, true]) {
      const loc = expandVariant(rooms[0].v, mirror, 'cati');
      expect(loc.doors).toHaveLength(2);
      for (const d of loc.doors)
        for (const it of loc.items)
          expect(hit(itemRect(it), { x: d.x - 28, y: d.y - 28, w: 56, h: 56 }), it.key).toBe(false);
    }
    let ac = 0,
      mast = 0,
      n = 0;
    for (const seed of SEEDS.slice(0, 8))
      for (let i = -6; i <= 6; i++)
        for (let j = -6; j <= 6; j++) {
          const it = planBlock(i, j, seed, 'cati').items;
          n++;
          if (it.some((q) => /^ct_ac_/.test(q.key))) ac++;
          if (it.some((q) => q.key === 'ct_mast')) mast++;
        }
    expect(ac / n).toBeGreaterThanOrEqual(0.25);
    expect(mast / n).toBeLessThanOrEqual(0.08);
  });
});

describe('Metrobüs (hat, maps.metrobus)', () => {
  const V = allVariants('metrobus'),
    M = mapOf('metrobus')!,
    C = FLOOR.cell,
    BUSES = V.filter(({ v }) => v.rooms?.length),
    hit = (a: PlanRect, b: PlanRect) =>
      a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  it('zemin işaretleri çizilebilir ve yazısız; doluluk ≤ %35 (araç gövdesi hariç), 64×64 boş cep; süste kırılabilir türü yok', () => {
    for (const { v } of V)
      for (const mirror of [false, true]) {
        const loc = expandVariant(v, mirror, 'metrobus'),
          items = loc.items.filter((it) => !M.shell!.includes(it.key)),
          p = { ...planBlock(0, 0, 1), ...loc, items, room: { x: 0, y: 0, w: ROOM, h: ROOM } };
        expect(fillRatio(p), v.id).toBeLessThanOrEqual(FLOOR.fillMax);
        expect(hasPocket(p), v.id).toBe(true);
        for (const pd of loc.pads) {
          expect(METROBUS_MARKS, `${v.id} ${pd.style}`).toContain(pd.style);
          expect(pd.t, v.id).toBeUndefined();
        }
      }
    for (const k of M.decor!.keys) expect(k).not.toMatch(/bin|cop|sebil|cooler|print|yazici|box|koli/);
    expect(M.obstacle.areaMax).toBeLessThanOrEqual(0.03);
  });
  it('araç: iç genişlik ≥ 100, uzun; iki uzun kenarda karşılıklı çift kanat kapı, kapıdan kapıya yol açık; içeride katı yok', () => {
    expect(BUSES.map(({ zone }) => zone)).toEqual(['bus', 'bus']);
    for (const { v } of BUSES)
      for (const mirror of [false, true]) {
        const [rm] = v.rooms!,
          e = expandVariant(v, mirror, 'metrobus'),
          [r] = e.rooms,
          cells = e.walls.filter((w) => w.door),
          ds = e.doors.filter((d) => d.room);
        expect(v.rooms, v.id).toHaveLength(1);
        expect(rm.w - 2 * C).toBeGreaterThanOrEqual(100);
        expect(rm.h / rm.w).toBeGreaterThan(1.8);
        // ızgaraya oturur (ayna yuvarlaması kaymasın)
        for (const n of [rm.x, rm.y, rm.w, rm.h]) expect(n % C).toBe(0);
        expect(ds.map((d) => d.dir).sort(), v.id).toEqual(['e', 'w']);
        expect(ds[0].y, v.id).toBe(ds[1].y);
        expect(ds.map((d) => d.span)).toEqual([2, 2]);
        expect(ds.filter((d) => d.spawn)).toHaveLength(1);
        // üst hücre `_a`, alt hücre `_b` kanat; açık ve kapalı kareleri çizili
        expect(cells.map((w) => w.key)).toEqual([
          'mb_door_v_a_0',
          'mb_door_v_a_0',
          'mb_door_v_b_0',
          'mb_door_v_b_0',
        ]);
        expect(cells[2].y - cells[0].y).toBe(C);
        for (const { key } of cells)
          for (const k of [key, openKey(key), shutKey(key)]) {
            expect(METROBUS_DOORS).toContain(k);
            expect(officeArtPixels(k), k).toBeTruthy();
          }
        for (const s of solidItems(e as unknown as BlockPlan, 'metrobus'))
          expect(hit(s, { x: r.x + C, y: r.y + C, w: r.w - 2 * C, h: r.h - 2 * C }), v.id).toBe(false);
      }
  });
  it('araç gövdesi duvar hücrelerinin tam üstünde: hücre dolu piksel, kapı ağzı boş, duvar karesi yok', () => {
    for (const { v } of BUSES)
      for (const mirror of [false, true]) {
        const e = expandVariant(v, mirror, 'metrobus'),
          art = e.items
            .filter((it) => M.shell!.includes(it.key) || it.key === 'mb_nose')
            .map((it) => ({ r: itemRect(it), g: officeArtPixels(`${it.key}_0`)! })),
          full = (x: number, y: number) =>
            art.some(({ r, g }) => {
              const i = x - r.x,
                j = y - r.y;
              return i >= 0 && j >= 0 && i < r.w && j < r.h && !!g.px[j * g.w + i];
            });
        expect(art).toHaveLength(2);
        for (const w of e.walls) {
          let n = 0;
          for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) if (full(w.x + x, w.y + y)) n++;
          if (w.door) expect(n, `${v.id} kapı ${w.x},${w.y}`).toBe(0);
          else {
            expect(n / (C * C), `${v.id} gövde ${w.x},${w.y}`).toBeGreaterThan(0.7);
            expect(w.key).toMatch(/^mb_hull_/);
            expect(officeArtPixels(w.key)).toBeNull();
          }
        }
      }
    // başka haritada duvar ve kapı adı değişmez
    const plain = expandVariant(BUSES[0].v, false).walls;
    for (const w of plain) expect(w.key).toMatch(/^glass(door_v)?_/);
  });
  it('ilk ekran: lobide merdiven ve tabela, altında her tohumda araç; komşusu araç değil', () => {
    const o = planBlock(0, 0, 7, 'metrobus');
    expect(o.zone).toBe(LOBBY);
    expect(o.walls).toEqual([]);
    expect(o.items.filter((it) => it.key === 'mb_stairs')).toHaveLength(1);
    expect(new Set(o.doors.map((d) => d.kind))).toEqual(new Set(['stair']));
    for (const r of solidItems(o, 'metrobus')) expect(hit(r, { x: -44, y: -44, w: 88, h: 88 })).toBe(false);
    const seen = new Set<string>();
    for (let seed = 0; seed < 100; seed++) {
      const p = planBlock(0, 1, seed, 'metrobus');
      expect(p.zone, `${seed}`).toBe('bus');
      seen.add(p.variant);
      for (const [i, j] of [
        [-1, 1],
        [1, 1],
        [0, 2],
      ])
        expect(zoneAt(i, j, seed, 'metrobus'), `${seed} ${i},${j}`).not.toBe('bus');
    }
    expect(seen.size).toBe(BUSES.length);
  });
  it('araçların payı %10–30; kabartma şerit omurga dışı her blokta aynı iki hizada, hiçbir şeyin altında kalmaz', () => {
    let n = 0,
      all = 0;
    for (const seed of SEEDS.slice(0, 4))
      for (let i = -12; i <= 12; i++)
        for (let j = -12; j <= 12; j++) {
          all++;
          if (zoneAt(i, j, seed, 'metrobus') === 'bus') n++;
        }
    expect(n / all).toBeGreaterThanOrEqual(0.1);
    expect(n / all).toBeLessThanOrEqual(0.3);
    for (const { zone, v } of V)
      for (const mirror of [false, true]) {
        const e = expandVariant(v, mirror, 'metrobus'),
          strips = e.pads.filter((p) => p.style === 'strip');
        expect(strips.length, v.id).toBe(zone === M.spine!.zone ? 0 : 2);
        if (!strips.length) continue;
        expect(strips.map((s) => s.x).sort((a, b) => a - b)).toEqual([44, 232]);
        for (const s of strips) {
          if (zone !== LOBBY) expect([s.y, s.h]).toEqual([-16, FLOOR.block]);
          expect(s.y + s.h).toBe(ROOM + 16);
          for (const it of e.items)
            if (!M.shell!.includes(it.key)) expect(hit(s, itemRect(it)), `${v.id} ${it.key}`).toBe(false);
          for (const w of e.walls) expect(hit(s, w), v.id).toBe(false);
        }
      }
  });
});

it('mekân zemini kaydı: `paint` alanı olan her haritanın çizimi var, eşya ve kapı kareleri kayıtta', () => {
  const maps = Object.entries(FLOOR.maps).filter(([, m]) => m.paint);
  expect(maps.map(([id]) => id)).toEqual(VENUES);
  for (const [id, m] of maps) {
    const art = VENUE_PAINT[m.paint!];
    expect(art, id).toBeTruthy();
    expect(art.frames, id).toContain(`${m.sign}_0`);
    for (const { v } of allVariants(id))
      for (const it of expandVariant(v, false, id).items)
        for (let n = 0; n < (FLOOR.anim[it.key] ?? 1); n++)
          if (it.key !== 'elevator') expect(art.frames, id).toContain(`${it.key}_${n}`);
  }
});
