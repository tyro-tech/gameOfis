import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Math: {}, Scene: class {}, GameObjects: {} } }));
vi.mock('./audio', () => ({ Audio: { sfx: () => {} } }));

import { PICK_FRAMES } from '../art/pickup-art';
import { ED, EVENTS, PERSONA, SURVIVOR } from '../data';
import { floorGap } from './card-pace';
import { FLOOR, blockOf, itemRect, planBlock } from './floor-plan';
import { FlowField } from './flow-field';
import { firstRowT, hm, ivEvents } from './interview';
import { ivEvent, ivTick, newIvRun } from './interview-fx';
import type { Pick } from './pickups';
import { RoomSolid } from './room-solid';
import { venueData } from './venue';
import { FILE_BOX, fetchLeft, fetchPool, fetchSpot } from './venue-fetch';
import { fetchDraw } from './venue-fetch-fx';
import { WallGrid } from './walls';

const V = SURVIVOR.venues.arsiv,
  F = V.fetch!,
  S = venueData('arsiv'),
  MAP = V.map!,
  DT = 1 / 60;
type G = Parameters<typeof ivTick>[0];

/** oyuncunun durabildiği rastgele olmayan noktalar: birkaç blok, koridor ve raf arası */
const stands = (W: WallGrid) => {
  const out: { x: number; y: number }[] = [];
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      const p = { x: i * 410 + 37, y: j * 370 - 21 };
      if (!W.hit(p.x, p.y, W.cfg.hw, W.cfg.hh)) out.push(p);
    }
  return out;
};
const ground = (W: WallGrid, f: FlowField) => ({
  seed: W.seed,
  map: W.map,
  hit: (x: number, y: number, hw: number, hh: number) => W.hit(x, y, hw, hh),
  path: (x: number, y: number) => f.distAt(x, y) * f.cell,
});

function scene(seed = 7, p = { x: 0, y: 0 }) {
  const walls = new WallGrid(seed, FLOOR.collide, undefined, MAP),
    room = new RoomSolid(walls, { enemies: true, shots: true }),
    mk = () => ({ destroy: vi.fn(), setAlpha: vi.fn() });
  const g = {
    en: [] as object[],
    bosses: [] as object[],
    picks: [] as Pick[],
    p: { ...p, dx: 0, dy: 1, level: 8, xp: 10, xpNext: 200 },
    rt: 0,
    t: 125,
    cardClose: 0,
    pendingLv: 0,
    ot: null,
    venue: 'arsiv',
    ivS: S,
    walls,
    room,
    full: () => true,
    banner: vi.fn(),
    dropPick: vi.fn((k: string, x: number, y: number) => {
      const q = { k, x, y, a: 0, spr: mk(), glow: mk() } as unknown as Pick;
      g.picks.push(q);
      return q;
    }),
  };
  room.step(g.p.x, g.p.y, 0);
  const G = g as unknown as G,
    iv = newIvRun(1),
    step = (sec: number) => {
      for (let i = 0; i < Math.round(sec / DT); i++) {
        g.rt += DT;
        ivTick(G, iv, DT, DT);
        g.picks = g.picks.filter((k) => !k.got); // updatePicks
      }
    },
    ask = (i = 0) => ivEvent(G, iv, { t: 0, do: 'iv', id: `f${i}` });
  return { g, G, iv, step, ask, files: () => g.picks.filter((k) => k.k === 'dosya') };
}

beforeEach(() => vi.restoreAllMocks());

describe('Arşiv Bodrumu: çizelge ve veri (venues.arsiv)', () => {
  const ev = ivEvents(1, EVENTS, S, V);
  it('saatler kilitli; olay, elit, bant 5 gerçek sn’den uzak; süre içinde boss saati ve başka istem yok', () => {
    expect(F.at).toEqual(['10:15', '12:10', '14:08', '16:45']);
    const f = ev.filter((e) => /^f\d/.test(e.id ?? ''));
    expect(f.map((e) => e.time)).toEqual(F.at);
    for (const a of f)
      for (const e of ev) {
        if (e === a) continue;
        const gap = (e.t - a.t) / SURVIVOR.scale;
        expect(Math.abs(gap), `${a.time} ${e.do} ${e.time ?? e.q}`).toBeGreaterThanOrEqual(5);
        if (e.do === 'boss' || /^f\d/.test(e.id ?? ''))
          expect(gap < 0 || gap >= F.sec, `${a.time} ${e.do} ${e.time}`).toBe(true);
      }
  });
  it('bant süreyi ve ödülü doğru söyler; açılış bandı mekândan, her personaya', () => {
    expect(F.sub).toContain(`${F.sec} sn`);
    expect(F.title).toBeTruthy();
    expect(ev.find((e) => e.q === 'start')).toMatchObject({ sub: V.start!.sub, subBy: V.start!.subBy });
    expect(Object.keys(V.start!.subBy!).sort()).toEqual(Object.keys(PERSONA).sort());
    expect(F.xp).toBe(0.5);
    expect(PICK_FRAMES).toHaveProperty('dosya_0');
  });
  it('istem yalnız burada; mekân hâlâ kapalı; öteki mekânların olayları aynı', () => {
    expect(V.open).toBeUndefined();
    for (const [id, v] of Object.entries(SURVIVOR.venues))
      if (id !== 'arsiv') {
        expect(v.fetch, id).toBeUndefined();
        expect(venueData(id).events.some((e) => e.form === 'fetch')).toBe(false);
      }
    const cut = (l: typeof ev) =>
      l
        .filter((e) => e.do !== 'banner' && !/^f\d/.test(e.id ?? ''))
        .map((e) => [e.t, e.do, e.do === 'elite' ? '' : e.type]);
    for (const seed of [1, 7, 101])
      expect(cut(ivEvents(seed, EVENTS, S, V))).toEqual(cut(ivEvents(seed, EVENTS)));
  });
  it('karışım: 11:30 öncesi ve sayılar Açık Ofis; onay ve kidemli ağırlıkta, sahmeran satırda yok', () => {
    const bare = (rows: typeof S.rows) => rows.map(({ types: _t, ...r }) => r),
      early = (rows: typeof S.rows) => rows.filter((r) => hm(r.at) < hm('11:30')),
      R = V.mix!.rows!,
      n: Record<string, number> = {};
    expect(bare(S.rows)).toEqual(bare(SURVIVOR.rows));
    expect(early(S.rows)).toEqual(early(SURVIVOR.rows));
    for (const at of Object.keys(R)) expect(SURVIVOR.rows.map((r) => r.at)).toContain(at);
    for (const ty of Object.values(R).flat()) {
      expect(ED[ty], ty).toBeTruthy();
      n[ty] = (n[ty] ?? 0) + 1;
    }
    for (const ty of ['fitne', 'salyangoz', 'zombie']) {
      expect(n[ty], ty).toBeGreaterThan(0);
      expect(Math.min(n.onay, n.kidemli), ty).toBeGreaterThan(n[ty]);
    }
    expect((ED.salyangoz as { cap?: number }).cap).toBe(1);
    expect(n.sahmeran).toBeUndefined();
  });
  it('elit böcek ya da hasarsız değil; olay ve elit tipi önce satırda tanıtılır', () => {
    for (const e of ev.filter((x) => (x.do === 'elite' || x.do === 'iv') && x.type)) {
      expect(ED[e.type!].bug).toBeUndefined();
      expect(ED[e.type!].dmg).toBeGreaterThan(0);
      expect(firstRowT(e.type!, S), `${e.do} ${e.time}`).toBeLessThanOrEqual(e.t);
    }
  });
});

describe('dosyanın yeri (saf)', () => {
  it('her durakta bir yer var: uzaklık aralıkta, duvar ve eşya içinde değil, yürünerek ulaşılır, raf dibinde', () => {
    let n = 0;
    for (const seed of [1, 7, 101, 2026]) {
      const W = new WallGrid(seed, FLOOR.collide, undefined, MAP),
        f = new FlowField(W);
      for (const p of stands(W)) {
        f.reset();
        f.update(p.x, p.y, 0);
        const G0 = ground(W, f),
          l = fetchPool(F, p, G0);
        expect(l.length, `${seed} ${p.x},${p.y}`).toBeGreaterThan(0);
        for (const q of l) {
          n++;
          const d = Math.hypot(q.x - p.x, q.y - p.y);
          expect(d).toBeGreaterThanOrEqual(F.dist[0]);
          expect(d).toBeLessThanOrEqual(F.dist[1]);
          expect(W.hit(q.x, q.y, FILE_BOX.hw, FILE_BOX.hh)).toBe(false);
          // oyuncunun ayak kutusu da oraya sığar; yol bulunur ve süreye rahat yeter
          expect(W.hit(q.x, q.y, W.cfg.hw, W.cfg.hh)).toBe(false);
          expect(f.distAt(q.x, q.y) * f.cell).toBeLessThanOrEqual(F.path);
          const near = [0, -1, 1]
            .flatMap((i) => [0, -1, 1].map((j) => planBlock(blockOf(q.x) + i, blockOf(q.y) + j, seed, MAP)))
            .flatMap((b) => b.items.filter((it) => [...F.by, ...F.or].includes(it.key)).map(itemRect))
            .some(
              (r) => Math.max(r.x - q.x, q.x - r.x - r.w) <= 12 && Math.max(r.y - q.y, q.y - r.y - r.h) <= 12,
            );
          expect(near).toBe(true);
        }
        const a = fetchSpot(F, 0, p, G0);
        expect(l).toContainEqual(a);
        expect(fetchSpot(F, 0, p, G0)).toEqual(a);
      }
    }
    expect(n).toBeGreaterThan(400);
  });
  it('bozuk oyuncu, kapalı yol ve raf yokluğunda istem yok (null)', () => {
    const W = new WallGrid(7, FLOOR.collide, undefined, MAP),
      f = new FlowField(W),
      G0 = ground(W, f);
    expect(fetchSpot(F, 0, { x: 0, y: 0 }, G0)).toBeNull(); // akış alanı kurulmadı: ulaşılamaz
    f.update(0, 0, 0);
    expect(fetchSpot(F, 0, { x: 0, y: 0 }, G0)).not.toBeNull();
    expect(fetchSpot(F, 0, { x: NaN, y: 0 }, G0)).toBeNull();
    expect(fetchSpot({ ...F, by: [], or: [] }, 0, { x: 0, y: 0 }, G0)).toBeNull();
  });
  it('en uzun yol 30 sn’nin yarısından kısa sürede yürünür (en yavaş persona)', () => {
    const slow = Math.min(...Object.values(PERSONA).map((p) => p.spd));
    expect(F.path / slow).toBeLessThan(F.sec / 2);
  });
  it('süre etiketi', () => {
    expect([0, 20.4, 29.5, 30, 31].map((T) => fetchLeft(T, 30))).toEqual([
      '0:30',
      '0:10',
      '0:01',
      '0:00',
      '0:00',
    ]);
  });
});

describe('ıslak imza istemi (sahne)', () => {
  it('tek dosya ve bant; oyunun RNG akışına dokunmaz; alınınca yarım terfilik puan ve ayağa yiyecek', () => {
    const { g, iv, step, ask, files } = scene(),
      r0 = iv.rng.state;
    ask();
    ask(1); // sahada dosya varken ikinci istem gelmez
    expect(files()).toHaveLength(1);
    expect(g.banner.mock.calls).toEqual([[F.title, F.sub]]);
    step(2);
    expect([g.p.xp, iv.fetch?.T.toFixed(1)]).toEqual([10, '2.0']);
    const [k] = files();
    g.p.x = k.x + F.r - 1;
    g.p.y = k.y;
    step(DT);
    expect(files()).toHaveLength(0);
    expect(g.p.xp).toBeCloseTo(10 + F.xp * 200);
    expect(g.cardClose).toBeCloseTo(-F.xp * floorGap(8)); // hız tavanı ödülü yutmaz
    expect(g.dropPick).toHaveBeenLastCalledWith('cay', g.p.x, g.p.y);
    expect(iv.fetch).toBeNull();
    step(5);
    expect(g.p.xp).toBeCloseTo(10 + F.xp * 200); // bir kez
    expect(iv.rng.state).toBe(r0);
  });
  it('yiyecek sırayla çay, simit; sıra günlükten okunur (devam eden run)', () => {
    const { g, step, ask, files } = scene(),
      got: string[] = [];
    for (let i = 0; i < 4; i++) {
      g.p.x = g.p.y = 0;
      g.room.step(0, 0, (g.rt += 1));
      ask(i);
      const [k] = files();
      g.p.x = k.x;
      g.p.y = k.y;
      step(DT);
      got.push(g.dropPick.mock.lastCall![0]);
    }
    expect(got).toEqual(['cay', 'simit', 'cay', 'simit']);
  });
  it('30 sn’de alınmazsa söner: ceza ve ödül yok, sprite temizlenir; son saniyede solar', () => {
    const { g, iv, step, ask, files } = scene();
    ask();
    const [k] = files();
    step(F.sec - 0.5);
    expect(files()).toHaveLength(1);
    expect(vi.mocked(k.spr.setAlpha).mock.lastCall![0]).toBeCloseTo(0.5, 1);
    step(0.6);
    expect(files()).toHaveLength(0);
    expect(k.spr.destroy).toHaveBeenCalledOnce();
    expect(k.glow.destroy).toHaveBeenCalledOnce();
    expect([g.p.xp, g.cardClose, iv.fetch]).toEqual([10, 0, null]);
    expect(g.dropPick).toHaveBeenCalledOnce();
  });
  it('terfi ekranı beklerken puan kaybolmaz: ekran kapanınca ödenir', () => {
    const { g, iv, step, ask, files } = scene();
    ask();
    const [k] = files();
    g.pendingLv = 1;
    g.p.x = k.x;
    g.p.y = k.y;
    step(1);
    expect(g.p.xp).toBe(10);
    expect(iv.fetch).not.toBeNull();
    g.pendingLv = 0;
    step(DT);
    expect(g.p.xp).toBeCloseTo(10 + F.xp * 200);
    expect(iv.fetch).toBeNull();
  });
  it('boss sahadayken istem gelmez; finalde yerdeki dosya kalkar', () => {
    const a = scene();
    a.g.bosses.push({ dead: false });
    a.ask();
    expect([a.iv.fetch, a.g.dropPick.mock.calls.length, a.g.banner.mock.calls.length]).toEqual([null, 0, 0]);
    const b = scene();
    b.ask();
    b.iv.finale = { T: 0, n: 0, clear: 9, sayT: 9 } as never;
    b.step(DT);
    expect([b.iv.fetch, b.files().length]).toEqual([null, 0]);
  });
  it('halka kalan süreyle kısalır; dosya yokken çizilmez', () => {
    const { iv, step, ask } = scene(),
      gr = { lineStyle: vi.fn(), strokeEllipse: vi.fn(), lineBetween: vi.fn() };
    gr.lineStyle.mockReturnValue(gr);
    const segs = () => {
      gr.lineBetween.mockClear();
      fetchDraw(iv, gr as never);
      return gr.lineBetween.mock.calls.length;
    };
    expect(segs()).toBe(0);
    ask();
    const full = segs();
    step(F.sec / 2);
    expect(segs()).toBeCloseTo(full / 2, -0.5);
    expect(segs()).toBeLessThan(full);
  });
});
