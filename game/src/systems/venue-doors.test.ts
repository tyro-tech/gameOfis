import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Math: {}, Scene: class {}, GameObjects: {} } }));
vi.mock('./audio', () => ({ Audio: { sfx: () => {} } }));

import { ED, EVENTS, PERSONA, SURVIVOR } from '../data';
import {
  FLOOR,
  allVariants,
  planBlock,
  roomAt,
  solidItems,
  type BlockPlan,
  type PlanRect,
} from './floor-plan';
import { firstRowT, hm, ivEvents } from './interview';
import { ivEvent, ivTick, newIvRun, type IvRun } from './interview-fx';
import { ENEMY_CFG, RoomSolid } from './room-solid';
import { venueData } from './venue';
import { doorsDraw } from './venue-doors-fx';
import { doorTimes, doorsAt, ejectFrom, ejectStep, insideRoom, treatSpot } from './venue-doors';
import { ENEMY_BOX, WallGrid, slide } from './walls';

const V = SURVIVOR.venues.toplanti,
  D = V.doors!,
  S = venueData('toplanti'),
  MAP = V.map!,
  SEED = 7,
  DT = 1 / 60,
  C = FLOOR.cell;

/** her salon varyantından (aynasız ve aynalı) birer blok */
const SALONS: {
  plan: BlockPlan;
  room: PlanRect;
  n: { x: number; y: number };
  s: { x: number; y: number };
}[] = [];
for (let bi = -9; bi <= 9; bi++)
  for (let bj = -9; bj <= 9; bj++) {
    const plan = planBlock(bi, bj, SEED, MAP);
    if (
      !plan.rooms.length ||
      SALONS.some((q) => q.plan.variant === plan.variant && q.plan.mirror === plan.mirror)
    )
      continue;
    const cells = plan.walls.filter((w) => w.door).map((w) => ({ x: w.x + C / 2, y: w.y + C / 2 }));
    SALONS.push({ plan, room: plan.rooms[0], n: cells[0], s: cells[1] });
  }

type G = Parameters<typeof ivTick>[0];
interface Foe {
  x: number;
  y: number;
  [k: string]: unknown;
}
function scene(p: { x: number; y: number }, en: Foe[] = []) {
  const walls = new WallGrid(SEED, FLOOR.collide, undefined, MAP),
    room = new RoomSolid(walls, { enemies: true, shots: true }),
    g = {
      en,
      bosses: [] as object[],
      p: { ...p, dx: 0, dy: 1 },
      rt: 0,
      t: 400,
      ot: null,
      venue: 'toplanti',
      ivS: S,
      walls,
      room,
      full: () => true,
      banner: vi.fn(),
      dropPick: vi.fn(),
    } as unknown as G,
    iv = newIvRun(1);
  /** bir adım: kapı kuralı → oyuncu (vx, vy birim/sn) → akış alanı → düşmanlar oyuncuya (GameScene.step sırası) */
  const step = (sec: number, vx = 0, vy = 0, each?: () => void) => {
    for (let i = 0; i < Math.round(sec / DT); i++) {
      g.rt += DT;
      ivTick(g, iv, DT, DT);
      slide(walls, g.p, vx * DT, vy * DT);
      room.step(g.p.x, g.p.y, g.rt);
      for (const e of en) {
        const to = room.steer(e.x, e.y) ?? g.p,
          L = Math.hypot(to.x - e.x, to.y - e.y) || 1,
          ox = e.x,
          oy = e.y;
        e.x += ((to.x - e.x) / L) * 40 * DT;
        e.y += ((to.y - e.y) / L) * 40 * DT;
        room.move(e as never, ox, oy);
      }
      each?.();
    }
  };
  const close = (i = 0) => ivEvent(g, iv, { t: 0, do: 'iv', id: `d${i}` });
  return { g, iv, walls, room, step, close };
}
/** uyarı + itme payı: kapılar kapandı ve eşik boş */
const SHUT = D.warn + 0.3;

beforeEach(() => vi.restoreAllMocks());

describe('Toplantı Katı: çizelge ve veri (venues.toplanti)', () => {
  const ev = ivEvents(1, EVENTS, S, V);
  it('saatler kilitli: 09:20’den 60 gerçek sn’de bir; ortasına boss düşen (12:56) yok, hepsi 18:00’den önce biter', () => {
    const at = doorTimes(D),
      len = (D.warn + D.shut) * SURVIVOR.scale,
      boss = [...SURVIVOR.bosses.at, SURVIVOR.bosses.finalAt].map(hm);
    expect(at).toEqual(['09:20', '10:32', '11:44', '14:08', '15:20', '16:32', '17:44']);
    for (const a of at) {
      const n = (hm(a) - hm(at[0])) / SURVIVOR.scale / D.every;
      expect(Math.abs(n - Math.round(n)), a).toBeLessThan(0.01);
      expect(hm(a) + len).toBeLessThan(900);
      for (const b of boss) expect(b < hm(a) || b >= hm(a) + len, a).toBe(true);
    }
    expect(ev.filter((e) => /^d\d/.test(e.id ?? '')).map((e) => e.time)).toEqual(at);
    expect(doorTimes({ ...D, every: 0 })).toEqual([]);
  });
  it('ilk kapanış (bantlı) başka banttan en az 5 gerçek sn, imza olaydan en az 5 sn uzak', () => {
    const t = hm(D.first);
    for (const e of ev)
      if (e.do === 'banner' || (e.do === 'iv' && e.id !== 'd0'))
        expect(Math.abs(e.t - t) / SURVIVOR.scale, `${e.do} ${e.q ?? e.id}`).toBeGreaterThanOrEqual(5);
  });
  it('kapı kuralı yalnız burada; öteki mekânların verisi ve çizelgesi aynı', () => {
    for (const [id, v] of Object.entries(SURVIVOR.venues))
      if (id !== 'toplanti') {
        expect([v.doors, v.treat], id).toEqual([undefined, undefined]);
        expect(
          venueData(id).events.some((e) => e.form === 'doors'),
          id,
        ).toBe(false);
      }
    expect(venueData('acik')).toBe(SURVIVOR);
    const cut = (l: typeof ev) =>
      l
        .filter((e) => e.do !== 'banner' && !/^d\d/.test(e.id ?? ''))
        .map((e) => [e.t, e.do, e.do === 'elite' ? '' : e.type]);
    expect(cut(ev)).toEqual(cut(ivEvents(1, EVENTS)));
  });
  it('bant metni kapalı kalma süresini doğru söyler; açılış bandı kendi katını', () => {
    expect(D.sub).toContain(`${D.shut} sn kilitli`);
    expect(ev.find((e) => e.q === 'start')!.sub).toBe(V.start!.sub);
    expect(V.start!.sub).toContain('kat 22');
    for (const id of Object.keys(V.start!.subBy!)) expect(Object.keys(PERSONA)).toContain(id);
  });
  it('karışım: 11:30 öncesi ve sayılar Açık Ofis ile aynı; beş tip ağırlıkta, çeşit artar', () => {
    const bare = (rows: typeof S.rows) => rows.map(({ types: _t, ...r }) => r),
      early = (rows: typeof S.rows) => rows.filter((r) => hm(r.at) < hm('11:30')),
      R = V.mix!.rows!,
      all = Object.values(R).flat(),
      main = ['cal', 'dakika', 'fikir', 'yalaka', 'onay'];
    expect(bare(S.rows)).toEqual(bare(SURVIVOR.rows));
    expect(early(S.rows)).toEqual(early(SURVIVOR.rows));
    for (const at of Object.keys(R)) expect(SURVIVOR.rows.map((r) => r.at)).toContain(at);
    for (const ty of all) expect(ED[ty], ty).toBeTruthy();
    for (const ty of main) expect(all, ty).toContain(ty);
    expect(all.filter((ty) => main.includes(ty)).length / all.length).toBeGreaterThan(0.85);
    expect(new Set(R['11:30']).size).toBeLessThan(new Set(R['17:00']).size);
  });
  it('elit böcek ya da hasarsız değil; olay ve elit tipi önce satırda tanıtılır', () => {
    for (const e of ev.filter((x) => (x.do === 'elite' || x.do === 'iv') && x.type)) {
      expect(ED[e.type!].bug).toBeUndefined();
      expect(ED[e.type!].dmg).toBeGreaterThan(0);
      expect(firstRowT(e.type!, S), `${e.do} ${e.time}`).toBeLessThanOrEqual(e.t);
    }
  });
});

describe('evreler ve itme (saf)', () => {
  it('uyarı tek yönlü dolar, sonra kapalı, sonra biter', () => {
    let prev = -1;
    for (let T = 0; T <= D.warn + D.shut + 0.5; T += 0.05) {
      const s = doorsAt(T, D);
      expect(s.warn).toBeGreaterThanOrEqual(prev);
      prev = s.warn;
      expect(s.shut).toBe(T >= D.warn && T < D.warn + D.shut);
      expect(s.done).toBe(T >= D.warn + D.shut);
    }
  });
  it('salon varyantlarının hepsi örneklendi', () => {
    const ids = allVariants(MAP)
      .filter(({ v }) => v.rooms?.length)
      .map(({ v }) => v.id);
    expect([...new Set(SALONS.map((q) => q.plan.variant))].sort()).toEqual(ids.sort());
    expect(SALONS.length).toBe(ids.length * 2);
  });
  it('eşikteki en yakın tarafa çıkar; tam ortadaki yürüdüğü yöne; değmeyen itilmez; çıkış duvarsız', () => {
    const W = new WallGrid(SEED, FLOOR.collide, undefined, MAP),
      box = FLOOR.collide;
    for (const q of SALONS)
      for (const c of [q.n, q.s])
        for (let oy = -11; oy <= 11; oy++)
          for (const ox of [-3, 0, 3])
            for (const dy of [-1, 1]) {
              W.shut = false;
              const j = ejectFrom(W, c.x + ox, c.y + oy, box, { x: 0, y: dy })!;
              expect(j.ax).toBe(1);
              expect(j.side).toBe(oy ? Math.sign(oy) : dy);
              W.shut = true;
              let n = 0;
              while (!ejectStep(W, j, box, 1) && n < 40) n++;
              expect(n).toBeLessThanOrEqual(12);
              expect(W.hit(j.x, j.y, box.hw, box.hh)).toBe(false);
            }
    W.shut = false;
    expect(ejectFrom(W, SALONS[0].n.x, SALONS[0].n.y + 13, box, { x: 0, y: 1 })).toBeNull();
    expect(ejectFrom(W, NaN, 0, box, { x: 0, y: 1 })).toBeNull();
  });
  it('ikram: odanın içinde, boş yerde, masanın dibinde, oyuncunun uzağındaki uçta', () => {
    const W = new WallGrid(SEED, FLOOR.collide, undefined, MAP);
    for (const { plan, room, n } of SALONS) {
      const t = solidItems(plan, MAP)[0],
        p = { x: n.x, y: n.y + 24 },
        q = treatSpot(room, t, p, (x, y) => W.hit(x, y, 8, 6));
      expect(insideRoom(room, q.x, q.y), plan.variant).toBe(true);
      expect(W.hit(q.x, q.y, 8, 6), plan.variant).toBe(false);
      expect(Math.hypot(q.x - p.x, q.y - p.y)).toBeGreaterThan(30);
      const gap = Math.max(t.x - q.x, q.x - t.x - t.w, t.y - q.y, q.y - t.y - t.h);
      expect(gap).toBeGreaterThan(8);
      expect(gap).toBeLessThanOrEqual(16);
    }
    expect(treatSpot(SALONS[0].room, undefined, { x: 1, y: 2 }, () => false)).toEqual({ x: 1, y: 2 });
  });
});

describe('kapanan kapılar (sahne)', () => {
  const q = SALONS[0],
    inside = { x: q.n.x, y: q.n.y + 30 },
    outside = { x: q.n.x, y: q.n.y - 30 };
  it('uyarıda geçilir; kapalıyken oyuncu, düşman, mermi ve görüş geçmez; sonra hepsi geçer', () => {
    const foe: Foe = { ...outside },
      { walls, room, step, close, g, iv } = scene(inside, [foe]);
    expect(room.sees(outside.x, outside.y, inside.x, inside.y)).toBe(true);
    close();
    step(D.warn - 0.1);
    expect(walls.shut).toBe(false);
    foe.x = outside.x;
    foe.y = outside.y;
    step(0.2);
    expect(walls.shut).toBe(true);
    expect(room.sees(outside.x, outside.y, g.p.x, g.p.y)).toBe(false);
    expect(room.wallAt(q.n.x, q.n.y)).toBe(true);
    // oyuncu iki kapıya da yüklenir, düşman dışarıda kalır
    step(4, 0, -90, () => expect(insideRoom(q.room, g.p.x, g.p.y)).toBe(true));
    step(5, 0, 90, () => {
      expect(insideRoom(q.room, g.p.x, g.p.y)).toBe(true);
      expect(foe.y < q.room.y + 1 || !insideRoom(q.room, foe.x, foe.y)).toBe(true);
    });
    step(1.2);
    expect(walls.shut).toBe(false);
    expect(iv.doors).toBeNull();
    expect(room.wallAt(q.n.x, q.n.y)).toBe(false);
    g.p.x = inside.x;
    g.p.y = inside.y;
    step(4);
    expect(insideRoom(q.room, foe.x, foe.y)).toBe(true); // akış alanı yeniden kuruldu: düşman kapıdan girer
    step(1, 0, -90);
    expect(g.p.y).toBeLessThan(q.room.y);
  });
  it('eşikte duran ezilmez, sıçramadan itilir; yürüyüşü itmeyi bozmaz', () => {
    for (const s of SALONS)
      for (const c of [s.n, s.s])
        for (const oy of [-7, -2, 2, 7])
          for (const vy of [-90, 0, 90]) {
            const foe: Foe = { x: c.x + 2, y: c.y + oy, stun: 9 },
              { g, iv, step, close, walls } = scene({ x: c.x, y: c.y + oy });
            g.en.push(foe as never);
            close();
            iv.doors!.T = D.warn - DT;
            g.p.x = foe.x = c.x;
            g.p.y = foe.y = c.y + oy;
            let py = g.p.y;
            step(0.35, 0, vy, () => {
              expect(Math.abs(g.p.y - py)).toBeLessThanOrEqual(4);
              py = g.p.y;
            });
            expect(walls.shut).toBe(true);
            const out = (y: number, h: number) =>
              oy < 0 ? y <= c.y - C / 2 - h + 1e-6 : y >= c.y + C / 2 + h - 1e-6;
            expect(out(g.p.y, walls.cfg.hh), `${s.plan.variant} ${oy} ${vy}`).toBe(true);
            expect(out(foe.y, ENEMY_BOX.hh)).toBe(true);
            expect(walls.hit(g.p.x, g.p.y, walls.cfg.hw, walls.cfg.hh)).toBe(false);
          }
  });
  it('kapalıyken eşiğin içinde doğan düşman da içeri sızmaz, dışarı çıkar', () => {
    const { g, step, close, walls } = scene(inside);
    close();
    step(SHUT);
    const foe: Foe = { x: q.n.x, y: q.n.y - 3 };
    g.en.push(foe as never);
    step(0.4);
    expect(foe.y).toBeLessThanOrEqual(q.room.y);
    expect(walls.hit(foe.x, foe.y, ENEMY_CFG.hw, ENEMY_CFG.hh)).toBe(false);
  });
  it('boss sahadayken atlanır; kapalıyken boss gelirse kapılar hemen açılır', () => {
    const a = scene(inside);
    a.g.bosses.push({ dead: false } as never);
    a.close();
    expect(a.iv.doors).toBeNull();
    a.step(SHUT);
    expect(a.walls.shut).toBe(false);
    expect(a.g.banner).not.toHaveBeenCalled();
    expect(a.g.dropPick).not.toHaveBeenCalled();
    const b = scene(inside);
    b.close();
    b.step(SHUT);
    expect(b.walls.shut).toBe(true);
    b.g.bosses.push({ dead: false } as never);
    b.step(DT);
    expect([b.walls.shut, b.iv.doors]).toEqual([false, null]);
  });
  it('bant yalnız günün ilk kapanışında; ikram yalnız salondayken, sırayla, en çok `max`', () => {
    const { g, iv, step, close } = scene(outside),
      cycle = (i: number) => {
        close(i);
        step(D.warn + D.shut + 0.1);
        expect(g.walls!.shut).toBe(false);
      };
    cycle(0);
    expect(g.dropPick).not.toHaveBeenCalled();
    g.p.x = inside.x;
    g.p.y = inside.y;
    for (let i = 1; i < 7; i++) cycle(i);
    expect(g.banner).toHaveBeenCalledTimes(1);
    expect(g.banner).toHaveBeenCalledWith(D.title, D.sub);
    const got = vi.mocked(g.dropPick).mock.calls;
    expect(got.map((c) => c[0])).toEqual(['cay', 'simit', 'cay']);
    expect(got).toHaveLength(V.treat!.max);
    for (const [, x, y] of got) expect(roomAt(x, y, SEED, MAP)?.room).toEqual(q.room);
    // devam eden run: sayaç kayıttaki günlükten (`run-snap` iv.log), tavan ve bant yeniden başlamaz
    const r = scene(inside);
    r.iv.log = structuredClone(iv.log);
    r.close(6);
    r.step(SHUT);
    expect(r.g.dropPick).not.toHaveBeenCalled();
    expect(r.g.banner).not.toHaveBeenCalled();
  });
  it('kilitli kalınmaz: her salonda 10 sn sonra kapı açık, oyuncu iki kapıdan da çıkar', () => {
    for (const s of SALONS)
      for (const [c, vy] of [
        [s.n, -90],
        [s.s, 90],
      ] as const) {
        const { g, step, close, walls, iv } = scene({ x: c.x, y: s.room.y + s.room.h / 2 });
        close();
        iv.doors!.T = D.warn - DT;
        step(D.shut + 0.1, 0, vy);
        expect([walls.shut, iv.doors]).toEqual([false, null]);
        step(1.5, 0, vy);
        expect(insideRoom(s.room, g.p.x, g.p.y), s.plan.variant).toBe(false);
        expect(vy < 0 ? g.p.y < s.room.y : g.p.y > s.room.y + s.room.h, s.plan.variant).toBe(true);
      }
  });
  it('uyarı çizimi: yalnız uyarıda, görünen kapılarda; kanatlar ve ışık tek yönlü büyür', () => {
    const { g, iv, close } = scene(inside),
      { x, y } = q.plan.block;
    (g as unknown as { cameras: object }).cameras = {
      main: { worldView: { x, y, right: x + 320, bottom: y + 320 } },
    };
    close();
    const draw = (T: number) => {
      const rects: number[][] = [],
        alpha: number[] = [],
        gr = {
          fillStyle: (_c: number, a: number) => (alpha.push(a), gr),
          fillRect: (...r: number[]) => (rects.push(r), gr),
        };
      iv.doors!.T = T;
      doorsDraw(g, iv, gr as never);
      for (const v of rects.flat()) expect(Number.isFinite(v)).toBe(true);
      return { n: rects.length, w: rects.length ? rects[4][2] : 0, a: alpha[0] ?? 0 };
    };
    let prev = draw(0);
    expect(prev.n).toBe(12); // iki kapı: iki ışık, iki gölge, iki kanat
    for (let T = 0.1; T < D.warn; T += 0.1) {
      const d = draw(T);
      expect(d.w).toBeGreaterThanOrEqual(prev.w);
      expect(d.a).toBeGreaterThan(prev.a);
      prev = d;
    }
    expect(draw(D.warn + 1).n).toBe(0);
  });
  it('18:00 finali başlayınca kapılar açılır', () => {
    const { g, iv, walls, step, close, room } = scene(inside);
    close();
    step(SHUT);
    (iv as IvRun).finale = { T: 0, n: 99, clear: 9, sayT: 9 } as never;
    step(DT);
    expect(walls.shut).toBe(false);
    expect(room.wallAt(q.n.x, q.n.y)).toBe(false);
    expect(g.p.x).toBeCloseTo(inside.x);
  });
});
