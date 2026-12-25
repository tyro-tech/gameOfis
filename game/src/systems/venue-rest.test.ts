import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({ default: { Math: {}, Scene: class {}, GameObjects: {} } }));
vi.mock('./audio', () => ({ Audio: { sfx: () => {} } }));

import { ED, EVENTS, PERSONA, SURVIVOR } from '../data';
import { FLOOR, planBlock, type PlanRect } from './floor-plan';
import { firstRowT, hm, ivEvents } from './interview';
import { ivTick, newIvRun } from './interview-fx';
import { RoomSolid } from './room-solid';
import { venueData } from './venue';
import { deckAt, depthIn, restOut, restReady } from './venue-rest';
import { restDraw, restHold, restSafe } from './venue-rest-fx';
import { ENEMY_BOX, WallGrid, slide } from './walls';

const V = SURVIVOR.venues.cati,
  R = V.rest!,
  S = venueData('cati'),
  MAP = V.map!,
  DT = 1 / 60;
type G = Parameters<typeof ivTick>[0];
interface Foe {
  x: number;
  y: number;
  [k: string]: unknown;
}

/** her mola varyantından (aynasız ve aynalı) lobinin altındaki blok */
const DECKS: { seed: number; id: string; deck: PlanRect }[] = [];
for (let seed = 1; seed < 80; seed++) {
  const p = planBlock(0, 1, seed, MAP),
    id = `${p.variant}/${p.mirror}`;
  if (!DECKS.some((d) => d.id === id)) DECKS.push({ seed, id, deck: p.pads.find((q) => q.style === R.pad)! });
}
/** deck'in alt orta bölgesinde boş durak (iki varyantta da eşyasız) */
const stand = (d: PlanRect) => ({ x: d.x + d.w * 0.6, y: d.y + d.h - 22 });

function scene(en: Foe[] = [], at = DECKS[0], p = stand(at.deck)) {
  const walls = new WallGrid(at.seed, FLOOR.collide, undefined, MAP),
    room = new RoomSolid(walls, { enemies: true, shots: true }),
    g = {
      en,
      bosses: [] as object[],
      p: { ...p, dx: 0, dy: 1 },
      rt: 0,
      t: 100,
      ot: null,
      venue: 'cati',
      ivS: S,
      walls,
      room,
      full: () => true,
      banner: vi.fn(),
      floatText: vi.fn(),
    } as unknown as G,
    iv = newIvRun(1);
  g.iv = iv;
  /** bir adım: mola kuralı → oyuncu (vx, vy birim/sn) → düşmanlar oyuncuya → itme (GameScene.step sırası) */
  const step = (sec: number, vx = 0, vy = 0, each?: () => void) => {
    for (let i = 0; i < Math.round(sec / DT); i++) {
      g.rt += DT;
      g.t += DT * SURVIVOR.scale;
      ivTick(g, iv, DT, DT);
      slide(walls, g.p, vx * DT, vy * DT);
      room.step(g.p.x, g.p.y, g.rt);
      for (const e of en) {
        if (e.stun) continue;
        const to = room.steer(e.x, e.y) ?? g.p,
          L = Math.hypot(to.x - e.x, to.y - e.y) || 1,
          ox = e.x,
          oy = e.y,
          v = (e.v as number) ?? 40;
        e.x += ((to.x - e.x) / L) * v * DT;
        e.y += ((to.y - e.y) / L) * v * DT;
        room.move(e as never, ox, oy);
      }
      if (iv.rest) restHold(g, iv.rest, DT);
      each?.();
    }
  };
  return { g, iv, walls, step, deck: at.deck };
}
const inside = (d: PlanRect, e: { x: number; y: number }) => depthIn(d, e.x, e.y) > 0;
const south = (d: PlanRect, n = 60): Foe => ({ x: d.x + d.w * 0.6, y: d.y + d.h + n });

beforeEach(() => vi.restoreAllMocks());

describe('Çatı: veri ve karışım (venues.cati)', () => {
  const ev = ivEvents(1, EVENTS, S, V);
  it('sayılar kilitli; bant süreyi ve hakkı doğru söyler; açılış bandı mekândan, her personaya; mekân kapalı', () => {
    expect([R.max, R.sec, R.gap, R.near]).toEqual([3, 5, 60, 90]);
    expect(R.title).toBeTruthy();
    expect(R.sub).toContain(`${R.sec} sn`);
    expect(R.sub).toContain(`${R.max} hak`);
    expect(ev.find((e) => e.q === 'start')).toMatchObject({ sub: V.start!.sub, subBy: V.start!.subBy });
    expect(Object.keys(V.start!.subBy!).sort()).toEqual(Object.keys(PERSONA).sort());
    expect(V.open).toBeUndefined();
  });
  it('kural yalnız burada; öteki mekânların verisi ve çizelgesi aynı', () => {
    for (const [id, v] of Object.entries(SURVIVOR.venues))
      if (id !== 'cati') expect([v.rest, v.clima], id).toEqual([undefined, undefined]);
    expect(venueData('acik')).toBe(SURVIVOR);
    expect(S.events).toBe(SURVIVOR.events); // mola ve klima çizelgeye olay eklemez
    const cut = (l: typeof ev) =>
      l.filter((e) => e.do !== 'banner').map((e) => [e.t, e.do, e.do === 'elite' ? '' : e.type]);
    for (const seed of [1, 7, 101])
      expect(cut(ivEvents(seed, EVENTS, S, V))).toEqual(cut(ivEvents(seed, EVENTS)));
  });
  it('karışım: 11:30 öncesi ve sayılar Açık Ofis; dakika ve yalaka ağırlıkta, çeşit artar', () => {
    const bare = (rows: typeof S.rows) => rows.map(({ types: _t, ...r }) => r),
      early = (rows: typeof S.rows) => rows.filter((r) => hm(r.at) < hm('11:30')),
      M = V.mix!.rows!,
      n: Record<string, number> = {};
    expect(bare(S.rows)).toEqual(bare(SURVIVOR.rows));
    expect(early(S.rows)).toEqual(early(SURVIVOR.rows));
    for (const at of Object.keys(M)) expect(SURVIVOR.rows.map((r) => r.at)).toContain(at);
    for (const ty of Object.values(M).flat()) {
      expect(ED[ty], ty).toBeTruthy();
      n[ty] = (n[ty] ?? 0) + 1;
    }
    for (const ty of ['fitne', 'sinek', 'zombie']) {
      expect(n[ty], ty).toBeGreaterThan(0);
      expect(Math.min(n.dakika, n.yalaka), ty).toBeGreaterThan(n[ty]);
    }
    expect(new Set(M['11:30']).size).toBeLessThan(new Set(M['17:00']).size);
  });
  it('elit böcek ya da hasarsız değil; olay ve elit tipi önce satırda tanıtılır', () => {
    for (const e of ev.filter((x) => (x.do === 'elite' || x.do === 'iv') && x.type)) {
      expect(ED[e.type!].bug, `${e.do} ${e.time}`).toBeUndefined();
      expect(ED[e.type!].dmg).toBeGreaterThan(0);
      expect(firstRowT(e.type!, S), `${e.do} ${e.time}`).toBeLessThanOrEqual(e.t);
    }
  });
});

describe('mola zemini ve çıkış (saf)', () => {
  it('dört yerleşim de örneklendi; zemin yalnız deck’in üstünde', () => {
    expect(DECKS).toHaveLength(4);
    for (const { seed, deck } of DECKS) {
      const s = stand(deck);
      expect(deckAt(s.x, s.y, seed, MAP, R.pad)).toEqual(deck);
      expect(deckAt(s.x, deck.y + deck.h + 1, seed, MAP, R.pad)).toBeNull();
      expect(deckAt(0, 0, seed, MAP, R.pad)).toBeNull(); // doğuş noktası mola değil
    }
    expect(deckAt(NaN, 0, 1, MAP, R.pad)).toBeNull();
  });
  it('deck’in her boş noktasından eşyaya değmeden kenara çıkılır; kenar boş', () => {
    const h = ENEMY_BOX;
    for (const { seed, deck, id } of DECKS) {
      const W = new WallGrid(seed, FLOOR.collide, undefined, MAP),
        hit = (x: number, y: number) => W.hit(x, y, h.hw, h.hh);
      let n = 0;
      for (let x = deck.x + 1; x < deck.x + deck.w; x += 5)
        for (let y = deck.y + 1; y < deck.y + deck.h; y += 5) {
          if (hit(x, y)) continue;
          n++;
          const o = restOut(deck, x, y, hit);
          expect(Math.abs(o.ux) + Math.abs(o.uy)).toBe(1);
          for (; depthIn(deck, o.x, o.y) > 0; o.x += o.ux, o.y += o.uy)
            if (hit(o.x, o.y)) expect.fail(`${id} ${x},${y}`);
          expect(hit(o.x, o.y)).toBe(false);
        }
      expect(n).toBeGreaterThan(800);
    }
  });
  it('hak ve ara: en çok `max`; sonraki, bitişten `gap` gerçek sn sonra', () => {
    const k = SURVIVOR.scale;
    expect(restReady(R, [], 0, k)).toBe(true);
    expect(restReady(R, [100], 100 + (R.sec + R.gap) * k - 1, k)).toBe(false);
    expect(restReady(R, [100], 100 + (R.sec + R.gap) * k, k)).toBe(true);
    expect(restReady(R, [1, 2, 3], 9999, k)).toBe(false);
  });
});

describe('mola (sahne)', () => {
  const D0 = DECKS[0].deck;
  it('yalnız deck’te ve sıradan düşman yakınken başlar; kalan hak uçar; oyunun RNG akışına dokunmaz', () => {
    const far = scene([south(D0, 300)]);
    far.step(DT);
    expect(far.iv.rest).toBeNull();
    const off = scene([south(D0)], DECKS[0], { x: D0.x + 80, y: D0.y + D0.h + 20 });
    off.step(DT);
    expect(off.iv.rest).toBeNull();
    for (const k of ['dead', 'latched', 'ally']) {
      const q = scene([{ ...south(D0), [k]: true }]);
      q.step(DT);
      expect(q.iv.rest, k).toBeNull();
    }
    const { g, iv, step } = scene([south(D0)]),
      r0 = iv.rng.state;
    step(DT);
    expect(iv.rest).not.toBeNull();
    expect(vi.mocked(g.floatText).mock.calls.map((c) => c[2])).toEqual(['2/3']);
    expect(iv.log.map((l) => l.id)).toEqual(['rest']);
    expect(iv.rng.state).toBe(r0);
  });
  it('bant yalnız günün ilk molasında; metin yoksa bant yok', () => {
    const old = { title: R.title, sub: R.sub };
    try {
      R.title = 'B';
      R.sub = 'A';
      const a = scene([south(D0)]);
      a.step(R.sec * 2 + R.gap + 1);
      expect(a.iv.log).toHaveLength(2);
      expect(vi.mocked(a.g.banner).mock.calls).toEqual([['B', 'A']]);
      delete R.title;
      delete R.sub;
      const b = scene([south(D0)]);
      b.step(DT);
      expect(b.iv.rest).not.toBeNull();
      expect(b.g.banner).not.toHaveBeenCalled();
    } finally {
      Object.assign(R, old);
    }
  });
  it('içeridekiler yumuşakça çıkar, eşyaya girmez; yenisi (atılan dâhil) giremez; süre bitince girer', () => {
    for (const at of DECKS) {
      const d = at.deck,
        W = new WallGrid(at.seed, FLOOR.collide, undefined, MAP),
        en: Foe[] = [];
      for (let x = d.x + 4; x < d.x + d.w; x += 14)
        for (let y = d.y + 4; y < d.y + d.h; y += 14)
          if (!W.hit(x, y, ENEMY_BOX.hw, ENEMY_BOX.hh)) en.push({ x, y });
      en.push({ ...en[3], stun: 9 }); // donuk olan da itilir
      const late = [south(d, 30), { ...south(d, 80), v: 200 }, { x: d.x - 40, y: d.y + 60, v: 90 }];
      en.push(...late);
      const { step, iv, walls, g } = scene(en, at),
        prev = new Map(en.map((e) => [e, { x: e.x, y: e.y }]));
      step(2, 0, 0, () => {
        for (const e of en) {
          expect(walls.hit(e.x, e.y, ENEMY_BOX.hw, ENEMY_BOX.hh)).toBe(false);
          const q = prev.get(e)!,
            lim = late.includes(e) ? 12 : 3; // sıçrama yok
          expect(Math.hypot(e.x - q.x, e.y - q.y)).toBeLessThanOrEqual(lim);
          prev.set(e, { x: e.x, y: e.y });
        }
        for (const e of late) expect(inside(d, e), at.id).toBe(false);
      });
      expect(en.filter((e) => inside(d, e))).toEqual([]);
      expect(restSafe(g)).toBe(true);
      step(R.sec - 2 - 2 * DT, 0, 0, () => expect(en.some((e) => inside(d, e))).toBe(false));
      expect(iv.rest).not.toBeNull();
      step(1);
      expect(iv.rest).toBeNull();
      expect(restSafe(g)).toBe(false);
      expect(en.some((e) => inside(d, e))).toBe(true);
    }
  });
  it('mola sırasında zeminin içinde beliren (kapıdan doğan) da itilir', () => {
    const { g, step } = scene([south(D0)]);
    step(1);
    const e: Foe = { x: D0.x + 30, y: D0.y + D0.h - 40 };
    g.en.push(e as never);
    step(1);
    expect(inside(D0, e)).toBe(false);
  });
  it('en çok üç mola, bitişten başa en az 60 gerçek sn; devam eden run sayaçtan sürer', () => {
    const { g, iv, step } = scene([south(D0)]),
      at: number[] = [];
    let on = false;
    step(300, 0, 0, () => {
      if (!!iv.rest !== on) at.push(g.rt);
      on = !!iv.rest;
    });
    expect(at).toHaveLength(6);
    for (let i = 0; i < 6; i += 2) expect(at[i + 1] - at[i]).toBeCloseTo(R.sec, 1);
    for (let i = 2; i < 6; i += 2) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(R.gap - 0.05);
    expect(vi.mocked(g.floatText).mock.calls.map((c) => c[2])).toEqual(['2/3', '1/3', '0/3']);
    const r = scene([south(D0)]);
    r.iv.log = structuredClone(iv.log);
    r.g.t = g.t + 500;
    r.step(1);
    expect(r.iv.rest).toBeNull();
  });
  it('boss sahadayken başlamaz; sürerken boss ya da final gelirse biter', () => {
    const a = scene([south(D0)]);
    a.g.bosses.push({ dead: false } as never);
    a.step(1);
    expect([a.iv.rest, a.iv.log.length]).toEqual([null, 0]);
    const b = scene([south(D0)]);
    b.step(1);
    b.g.bosses.push({ dead: false } as never);
    b.step(DT);
    expect(b.iv.rest).toBeNull();
    b.step(2);
    expect(inside(D0, b.g.en[0])).toBe(true); // düşman yeniden girer
    const c = scene([south(D0)]);
    c.step(1);
    c.iv.finale = { T: 0, n: 0, clear: 9, sayT: 9 } as never;
    c.step(DT);
    expect(c.iv.rest).toBeNull();
  });
  it('boss, taraf değiştiren ve yapışan itilmez', () => {
    const s = stand(D0),
      l = ['boss', 'ally', 'latched', 'sizi'].map((k) => ({ ...s, y: s.y - 20, stun: 9, [k]: true })),
      { step, iv } = scene([south(D0), ...l]);
    step(2);
    expect(iv.rest).not.toBeNull();
    for (const e of l) expect([e.x, e.y]).toEqual([s.x, s.y - 20]);
  });
  it('oyuncu sıkışmaz: molada deck’ten serbestçe çıkar ve girer; koruma yalnız deck’in üstünde', () => {
    const { g, step, iv } = scene([south(D0, 20), { ...south(D0, 24), stun: 9 }]);
    step(0.5);
    const y0 = g.p.y;
    step(0.6, 0, 90);
    expect(g.p.y - y0).toBeCloseTo(54, 0);
    expect([!!iv.rest, inside(D0, g.p), restSafe(g)]).toEqual([true, false, false]);
    step(0.6, 0, -90);
    expect([!!iv.rest, restSafe(g)]).toEqual([true, true]);
  });
  it('kenar ışığı kalan süreyle kısalır; mola yokken çizilmez', () => {
    const { iv, step } = scene([south(D0)]),
      gr = { lineStyle: vi.fn(), lineBetween: vi.fn() },
      len = () => {
        gr.lineBetween.mockClear();
        restDraw(iv, gr as never);
        const c = gr.lineBetween.mock.lastCall as number[] | undefined;
        return c ? c[3] - c[1] : 0;
      };
    expect(len()).toBe(0);
    step(DT);
    expect(len()).toBeCloseTo(D0.h, -1);
    step(R.sec / 2);
    expect(len()).toBeCloseTo(D0.h / 2, -1);
  });
});
