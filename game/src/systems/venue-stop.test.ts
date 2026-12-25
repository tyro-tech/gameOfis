import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Math: {}, Scene: class {}, GameObjects: {} } }));
vi.mock('./audio', () => ({ Audio: { sfx: () => {} } }));

import { ED, EVENTS, PERSONA, SURVIVOR, type DayEvent } from '../data';
import { EventTimeline } from './events';
import { FLOOR } from './floor-plan';
import { firstRowT, hm, ivEvents } from './interview';
import { ivEvent, ivGap, ivSpawnN, ivTick, ivType, ivWarnings, newIvRun, rowAt } from './interview-fx';
import { RoomSolid } from './room-solid';
import { spawnDist } from './spawn-ring';
import { venueData } from './venue';
import {
  STOP_CLEAR,
  busDoor,
  busesNear,
  exitTo,
  inBus,
  stepOff,
  stopAt,
  stopTimes,
  type Bus,
} from './venue-stop';
import { stopCovers, stopDoors, stopDraw, stopEnter } from './venue-stop-fx';
import { WallGrid } from './walls';
import { makeWaves, wavesFeed, wavesStep } from './waves-fx';
import { Rng } from './rng';

const V = SURVIVOR.venues.metrobus,
  D = V.stop!,
  S = venueData('metrobus'),
  MAP = V.map!,
  DT = 1 / 60,
  SEEDS = [1, 7, 101, 301];
type G = Parameters<typeof ivTick>[0];
type E = {
  type: string;
  x: number;
  y: number;
  t: number;
  dead: boolean;
  hp: number;
  xp: number;
  exit?: object;
  near?: boolean;
  spr: { alpha: number; setAlpha: (a: number) => void };
};

const stands = (W: WallGrid) => {
  const out: { x: number; y: number }[] = [];
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      const p = { x: i * 410 + 37, y: j * 370 - 21 };
      if (!W.hit(p.x, p.y, W.cfg.hw, W.cfg.hh)) out.push(p);
    }
  return out;
};

/** Sahne: `spawnRing` sırası, doğuş bloğu ve grup kasası; düşman `kill` gerçek sn yaşar (yürüyüş ayrı testte). */
function scene(o: { seed?: number; p?: { x: number; y: number }; t?: number; kill?: number } = {}) {
  const seed = o.seed ?? 7,
    walls = new WallGrid(seed, FLOOR.collide, undefined, MAP),
    room = new RoomSolid(walls, { enemies: true, shots: true }),
    rng = new Rng(seed),
    all: E[] = [],
    at = (a: number, r: number): [number, number] => {
      const R = spawnDist(402, 874, a) + r;
      return [g.p.x + Math.cos(a) * R, g.p.y + Math.sin(a) * R];
    },
    g = {
      en: [] as E[],
      bosses: [] as object[],
      p: { x: 0, y: 0, dx: 0, dy: 1, face: 1, ...o.p },
      rt: 0,
      t: o.t ?? 0,
      ot: null,
      flow: null,
      venue: 'metrobus',
      ivS: S,
      iv: null as ReturnType<typeof newIvRun> | null,
      rng,
      walls,
      room,
      waves: makeWaves(seed, false, false, S.scale),
      timeline: new EventTimeline(
        ivEvents(seed, EVENTS, S, V).filter((e) => e.do !== 'boss' && e.t > (o.t ?? 0)),
      ),
      ws: { spawn: 1 },
      dfx: { spawn: 1 },
      mom: { spawnMul: 1 },
      form: { shoot: null, group: 1, doors: 1 },
      view: () => ({ w: 402, h: 874 }),
      onScreen: (e: E) => !!e.near,
      full: (cap = 260) => g.en.length >= cap,
      waveType: () => 'zombie',
      banner: vi.fn(),
      spawn: (type: string, x: number, y: number) => {
        const spr = { alpha: 1, setAlpha: (a: number) => (spr.alpha = a) },
          e: E = { type, x, y, t: g.t, dead: false, hp: 1, xp: 1, spr };
        g.en.push(e);
        all.push(e);
        return e;
      },
      // GameScene ile aynı sıra: halkada doğar, durak açıksa araca taşınır
      spawnRing: (type: string) => {
        const a = rng.next() * Math.PI * 2;
        return stopEnter(G, g.iv, g.spawn(type, ...at(a, 0)) as never);
      },
      spawnGate: (type: string, b: number, r: number) => g.spawn(type, ...at(b, rng.next() * r)),
    };
  const G = g as unknown as G,
    iv = (g.iv = newIvRun(1));
  let spawnT = 0.6,
    max = 0;
  /** bir adım: olaylar (yalnız durak) → doğuş bloğu → grup → `ivTick` (GameScene.step sırası) */
  const step = (sec: number, each?: () => void) => {
    for (let i = 0; i < Math.round(sec / DT); i++) {
      g.rt += DT;
      g.t += DT * S.scale;
      for (const ev of g.timeline.due(g.t)) if (/^b\d/.test(ev.id ?? '')) ivEvent(G, iv, ev);
      if ((spawnT -= DT) <= 0) {
        const row = rowAt(g.t, S);
        for (let n = wavesFeed(G, g.waves!, ivSpawnN(G, row), false); n > 0 && !g.full(220); n--)
          g.spawnRing(ivType(G, row!, false).replace('sinek', 'zombie'));
        spawnT = ivGap(G, row);
      }
      wavesStep(G, g.waves!, 220);
      ivTick(G, iv, DT, DT);
      each?.();
      max = Math.max(max, g.en.length);
      if (o.kill) g.en = g.en.filter((e) => !(e.dead = g.t - e.t > o.kill! * S.scale));
    }
  };
  const go = (i = 0) => ivEvent(G, iv, { t: 0, do: 'iv', id: `b${i}` });
  return { g, G, iv, all, step, go, max: () => max };
}

describe('Metrobüs: çizelge ve veri (venues.metrobus)', () => {
  const ev = ivEvents(1, EVENTS, S, V),
    stops = ev.filter((e) => /^b\d/.test(e.id ?? ''));
  it('saatler kilitli: ~45 gerçek sn’de bir; olay, elit, bant 5 gerçek sn’den uzak, ortasına boss ve 18:00 düşmez', () => {
    expect([D.every, D.warn, D.open, D.buses, D.r]).toEqual([45, 2, 5, 2, [160, 520]]);
    expect(stops.map((e) => e.time)).toMatchInlineSnapshot(`
      [
        "09:48",
        "10:42",
        "11:36",
        "12:36",
        "13:24",
        "14:18",
        "15:12",
        "16:06",
        "17:06",
        "17:51",
      ]
    `);
    for (const a of stops)
      for (const e of ev) {
        if (e === a) continue;
        const gap = (e.t - a.t) / S.scale;
        expect(Math.abs(gap), `${a.time} ${e.do} ${e.time ?? e.q}`).toBeGreaterThanOrEqual(STOP_CLEAR - 0.01);
        if (e.do === 'boss' || e.do === 'end') expect(gap < 0 || gap >= D.warn + D.open, a.time).toBe(true);
      }
    stops.slice(1).forEach((e, i) => {
      const gap = (e.t - stops[i].t) / S.scale;
      expect(gap, e.time).toBeGreaterThan(D.every * 0.75);
      expect(gap, e.time).toBeLessThan(D.every * 1.25);
    });
    for (const seed of SEEDS)
      expect(ivEvents(seed, EVENTS, S, V).filter((e) => /^b\d/.test(e.id ?? ''))).toEqual(stops);
  });
  it('dolu ana düşen durak en yakın boş dakikaya kayar; boş an yoksa düşer; bozuk aralık boş', () => {
    const at = (day: Pick<DayEvent, 't' | 'do'>[]) => stopTimes(D, day, 2)[0];
    expect(at([])).toBe(D.first);
    expect(at([{ t: hm(D.first), do: 'iv' }])).toBe('09:54');
    const wall = Array.from({ length: 30 }, (_, k) => ({ t: hm(D.first) - 60 + k * 4, do: 'iv' as const }));
    expect(hm(at(wall))).toBeGreaterThan(hm(D.first) + 60);
    expect(stopTimes({ ...D, every: 0 }, [])).toEqual([]);
    expect(stopAt(0, D)).toEqual({ warn: 0, open: false, done: false });
    expect(stopAt(D.warn, D)).toEqual({ warn: 1, open: true, done: false });
    expect(stopAt(D.warn + D.open, D).done).toBe(true);
  });
  it('durak yalnız burada; öteki mekânların olayları aynı; mekân kapalı', () => {
    for (const [id, v] of Object.entries(SURVIVOR.venues))
      if (id !== 'metrobus') {
        expect(v.stop, id).toBeUndefined();
        expect(venueData(id).events.some((e) => e.form === 'stop')).toBe(false);
      }
    expect(venueData('acik')).toBe(SURVIVOR);
    expect(V.open).toBeUndefined();
    const cut = (l: typeof ev) =>
      l
        .filter((e) => e.do !== 'banner' && !/^b\d/.test(e.id ?? ''))
        .map((e) => [e.t, e.do, e.do === 'elite' ? '' : e.type]);
    for (const seed of SEEDS) expect(cut(ivEvents(seed, EVENTS, S, V))).toEqual(cut(ivEvents(seed, EVENTS)));
  });
  it('metin: açılış bandı mekândan, her personaya; durak bandında sayı yok (aralık ölçümde değişebilir)', () => {
    expect(ev.find((e) => e.q === 'start')).toMatchObject({ sub: V.start!.sub, subBy: V.start!.subBy });
    expect(Object.keys(V.start!.subBy!).sort()).toEqual(Object.keys(PERSONA).sort());
    expect(D.title).toBeTruthy();
    expect(D.sub).not.toMatch(/\d/);
  });
  it('karışım: 11:30 öncesi ve sayılar Açık Ofis; zombie, wa, mail, sinek ağırlıkta; atıcı yok; tipler tanıtılır', () => {
    const bare = (rows: typeof S.rows) => rows.map(({ types: _t, ...r }) => r),
      early = (rows: typeof S.rows) => rows.filter((r) => hm(r.at) < hm('11:30')),
      R = V.mix!.rows!,
      l = Object.values(R).flat(),
      main = ['zombie', 'wa', 'mail', 'sinek'];
    expect(bare(S.rows)).toEqual(bare(SURVIVOR.rows));
    expect(early(S.rows)).toEqual(early(SURVIVOR.rows));
    for (const at of Object.keys(R)) expect(SURVIVOR.rows.map((r) => r.at)).toContain(at);
    for (const ty of main) expect(l).toContain(ty);
    expect(l.filter((ty) => main.includes(ty)).length / l.length).toBeGreaterThan(0.85);
    for (const ty of l) expect(['bot', 'dasher'], ty).not.toContain(ty);
    for (const e of ev.filter((x) => (x.do === 'elite' || x.do === 'iv') && x.type)) {
      expect(ED[e.type!].bug).toBeUndefined();
      expect(ED[e.type!].dmg).toBeGreaterThan(0);
      expect(firstRowT(e.type!, S), `${e.do} ${e.time}`).toBeLessThanOrEqual(e.t);
    }
  });
});

describe('araç seçimi ve iniş noktası (saf)', () => {
  it('kapısı 160–520 birimde en yakın iki araç; içinde durulan seçilmez; noktaların çoğunda araç var', () => {
    let n = 0,
      any = 0;
    for (const seed of SEEDS) {
      const W = new WallGrid(seed, FLOOR.collide, undefined, MAP);
      for (const p of stands(W)) {
        const l = busesNear(p, seed, MAP, D),
          d = l.map((b) => busDoor(b, p).d);
        n++;
        if (l.length) any++;
        expect(l.length).toBeLessThanOrEqual(2);
        expect([...d].sort((a, b) => a - b)).toEqual(d);
        for (const x of d) {
          expect(x).toBeGreaterThanOrEqual(D.r[0]);
          expect(x).toBeLessThanOrEqual(D.r[1]);
        }
        for (const b of l) {
          expect(b.doors).toHaveLength(2);
          expect(inBus(b, p)).toBe(false);
        }
      }
    }
    expect(any / n).toBeGreaterThan(0.8);
    expect(busesNear({ x: NaN, y: 0 }, 1, MAP, D)).toEqual([]);
    expect(busesNear({ x: 0, y: 0 }, 1, 'modern', D)).toEqual([]);
  });
  it('oyuncu aracın içindeyken o araç hiç seçilmez (en az uzaklık sıfır olsa da)', () => {
    const [b] = busesNear({ x: 0, y: 0 }, 7, MAP, D),
      p = { x: b.room.x + b.room.w / 2, y: b.room.y + b.room.h / 2 },
      l = busesNear(p, 7, MAP, { ...D, r: [0, 520], buses: 9 });
    expect(l.length).toBeGreaterThan(0);
    for (const o of l) expect(o.room).not.toEqual(b.room);
  });
  it('inen aracın içinde, oyuncuya yakın kapının ardında; duvarda ya da eşyada değil', () => {
    for (const seed of SEEDS) {
      const W = new WallGrid(seed, FLOOR.collide, undefined, MAP);
      for (const p of stands(W))
        for (const b of busesNear(p, seed, MAP, D))
          for (let k = 0; k < 60; k++) {
            const q = stepOff(b, p, k),
              { door } = busDoor(b, p);
            expect(inBus(b, q)).toBe(true);
            expect(W.hit(q.x, q.y, 4, 3), `${seed} ${k}`).toBe(false);
            expect(Math.hypot(q.x - door.x, q.y - door.y)).toBeLessThan(65);
          }
    }
  });
});

describe('durak (sahne)', () => {
  /** araçtan inenler (kapıya yürüme hedefi var) ve yerleri */
  const off = (c: ReturnType<typeof scene>) => c.all.filter((e) => e.exit);
  const within = (l: Bus[], e: E) => l.some((b) => inBus(b, e));

  it('uyarıda kimse inmez; açıkken doğan herkes araçtan iner (en az `group`), sonra halkaya döner', () => {
    const c = scene({ t: 90 });
    for (let i = 0; i < 30; i++) c.g.spawn('zombie', 900 + i, 0);
    c.g.timeline = new EventTimeline([]);
    c.go();
    const B = c.iv.stop!;
    expect(c.g.banner).toHaveBeenCalledWith(D.title, D.sub);
    expect(ivWarnings(c.G, c.iv)).toHaveLength(B.buses.length);
    expect(ivWarnings(c.G, c.iv)[0].n * B.buses.length).toBeGreaterThanOrEqual(D.group);
    expect(stopDoors(c.iv)).toEqual([]);
    c.step(D.warn - 0.05);
    expect(off(c)).toEqual([]);
    const born = c.all.length;
    c.step(0.1);
    expect(stopDoors(c.iv)).toHaveLength(B.buses.length * 2);
    expect(ivWarnings(c.G, c.iv)).toEqual([]);
    c.step(D.open - 0.2);
    expect(B.n).toBe(off(c).length);
    expect(B.n).toBeGreaterThanOrEqual(D.group);
    for (const e of c.all.slice(born)) expect(within(B.buses, e)).toBe(true);
    c.step(0.3);
    expect(c.iv.stop).toBeNull();
    for (const e of c.all) expect(e.spr.alpha).toBe(1);
    const after = c.all.length;
    c.step(6);
    expect(c.all.length).toBeGreaterThan(after);
    for (const e of c.all.slice(after)) expect(e.exit).toBeUndefined();
  });
  it('bütün gün: doğuşun sayısı, anı ve tipi kuralsız koşuyla birebir aynı; her durakta en az `group` iner', () => {
    const run = (on: boolean, seed: number, kill: number) => {
      const c = scene({ seed, kill }),
        n: number[] = [];
      if (!on) c.g.timeline = new EventTimeline([]);
      let B = c.iv.stop;
      c.step(445, () => {
        if (B && !c.iv.stop) n.push(B.n);
        B = c.iv.stop;
      });
      return { born: c.all.map((e) => `${e.t.toFixed(2)} ${e.type}`), n, state: c.g.rng.state, max: c.max() };
    };
    for (const [seed, kill] of [
      [7, 20],
      [101, 30],
    ]) {
      const a = run(true, seed, kill),
        b = run(false, seed, kill);
      expect(a.born).toEqual(b.born);
      expect(a.state).toBe(b.state);
      expect(a.n.length).toBeGreaterThanOrEqual(7);
      for (const n of a.n) expect(n).toBeGreaterThanOrEqual(D.group);
      expect(b.n).toEqual([]);
      expect(a.max).toBeLessThanOrEqual(220);
    }
  });
  it('ne doğan ne ekran dışında düşman varsa rozet yok', () => {
    const c = scene({ t: hm('16:06') });
    c.go(); // nefes satırı: doğuş 0
    expect(c.iv.stop).not.toBeNull();
    expect(ivWarnings(c.G, c.iv)).toEqual([]);
  });
  it('durak açıkken dökülecek grup kendi kapısında rozet göstermez', () => {
    const c = scene({ t: 90 });
    expect(stopCovers(c.G, 0)).toBe(false);
    c.go();
    expect([0, D.warn + 0.1, D.warn + D.open + 0.1].map((s) => stopCovers(c.G, s))).toEqual([
      false,
      true,
      false,
    ]);
  });
  it('oyuncu iniş sırasında araca girerse o araçtan inen olmaz; başka araç yoksa doğuş halkadan sürer', () => {
    for (const buses of [2, 1]) {
      const c = scene({ t: 130 });
      c.g.timeline = new EventTimeline([]);
      c.go();
      const B = c.iv.stop!,
        [b] = (B.buses = B.buses.slice(0, buses));
      c.step(D.warn + 1);
      c.g.p.x = b.room.x + b.room.w / 2;
      c.g.p.y = b.room.y + b.room.h / 2;
      const n = c.all.length;
      c.step(D.open - 1.1);
      const late = c.all.slice(n);
      expect(late.length).toBeGreaterThan(0);
      for (const e of late) {
        expect(inBus(b, e)).toBe(false);
        expect(!!e.exit).toBe(buses === 2);
      }
    }
  });
  it('araç yoksa, boss sahadaysa durak başlamaz (bant da yok); boss gelirse biter; bant günde bir; tavanda da iner', () => {
    const far = scene();
    far.g.walls = new WallGrid(7, FLOOR.collide, undefined, 'modern');
    far.go();
    expect([far.iv.stop, far.g.banner.mock.calls.length, far.iv.log.length]).toEqual([null, 0, 0]);
    const c = scene({ t: 90 });
    c.g.timeline = new EventTimeline([]);
    c.g.bosses = [{ dead: false }];
    c.go();
    expect(c.iv.stop).toBeNull();
    c.g.bosses = [];
    c.go();
    c.step(D.warn + 1);
    c.g.bosses = [{ dead: false }];
    c.step(DT);
    expect(c.iv.stop).toBeNull();
    for (const e of c.all) expect(e.spr.alpha).toBe(1);
    c.g.bosses = [];
    while (c.g.en.length < 220) c.g.spawn('zombie', 9e4, 9e4);
    for (const e of c.all) delete e.exit;
    c.go(1);
    expect(ivWarnings(c.G, c.iv)[0].n).toBe(D.group / c.iv.stop!.buses.length);
    expect(c.g.banner).toHaveBeenCalledTimes(1);
    c.step(D.warn + D.open);
    expect(c.g.en).toHaveLength(220);
    expect(off(c)).toHaveLength(D.group);
  });
  it('araca yalnız ekran dışındaki sıradan düşman alınır: elit, boss, formasyon ve ekrandaki yerinde kalır', () => {
    const c = scene({ t: 90 }),
      keep = [{ elite: true }, { boss: true }, { form: {} }, { line: {} }, { near: true }].map((o, i) =>
        Object.assign(c.g.spawn('zombie', 2000 + i, 0), o),
      );
    c.g.timeline = new EventTimeline([]);
    c.go();
    c.step(D.warn + D.open);
    for (const [i, e] of keep.entries()) expect([e.x, e.exit]).toEqual([2000 + i, undefined]);
  });
  it('inenler araçtan çıkar, duvarda kalmaz: her tohumda 12 sn içinde hepsi dışarıda, kapıda takılan yok', () => {
    for (const seed of SEEDS) {
      const W = new WallGrid(seed, FLOOR.collide, undefined, MAP);
      for (const p of stands(W).slice(0, 12)) {
        const l = busesNear(p, seed, MAP, D),
          room = new RoomSolid(W, { enemies: true, shots: true });
        room.step(p.x, p.y, 0);
        for (const b of l)
          for (let k = 0; k < 6; k++) {
            const e = stepOff(b, p, k);
            let out = Infinity;
            for (let i = 0; i < 12 / DT && out === Infinity; i++) {
              const to = exitTo(b, busDoor(b, p).door, e, p) ?? room.steer(e.x, e.y) ?? p,
                L = Math.hypot(to.x - e.x, to.y - e.y) || 1,
                ox = e.x,
                oy = e.y;
              e.x += ((to.x - e.x) / L) * 16 * DT;
              e.y += ((to.y - e.y) / L) * 16 * DT;
              room.move(e, ox, oy);
              if (!inBus(b, e)) out = i * DT;
            }
            expect(out, `${seed} ${p.x},${p.y} ${k}`).toBeLessThan(12);
            expect(W.hit(e.x, e.y, 4, 3)).toBe(false);
            // araçtan çıkınca ya da oyuncu araca girince her zamanki kovalama
            const { door } = busDoor(b, p),
              mid = { x: b.room.x + b.room.w / 2, y: b.room.y + b.room.h / 2 };
            expect(exitTo(b, door, { x: 2 * door.x - mid.x, y: door.y }, p)).toBeNull();
            expect(exitTo(b, door, stepOff(b, p, k), mid)).toBeNull();
          }
      }
    }
  });
  it('çizim: seçilen araçların iki kapısının dörder hücresinde ışık; durak yokken çizim yok', () => {
    const c = scene({ t: 90 }),
      gr = { fillStyle: vi.fn(), fillRect: vi.fn() };
    gr.fillStyle.mockReturnValue(gr);
    gr.fillRect.mockReturnValue(gr);
    stopDraw(c.G, c.iv, gr as never);
    expect(gr.fillRect).not.toHaveBeenCalled();
    c.go();
    c.step(1);
    stopDraw(c.G, c.iv, gr as never);
    expect(gr.fillRect).toHaveBeenCalledTimes(c.iv.stop!.buses.length * 2 * 2 * 2);
  });
});
