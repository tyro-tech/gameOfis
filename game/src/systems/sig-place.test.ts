import { describe, expect, it, vi } from 'vitest';

vi.mock('./audio', () => ({ Audio: { sfx: vi.fn() } }));

import { WD } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { AIMS, aimFor, ownPath, validateAims, type AimPromise, type AimSign } from './aim-modes';
import { NOTIFY } from './notify';
import { Rng } from './rng';
import { leadSpot, links, segDist, signFits } from './sig-spots';
import { holdFire } from './weapon-hold';
import { weaponFn } from './weapons';

/**
 * İmza silahı ikinci dalga (Cenk 2026-12-25): saf hesap (`sig-spots.ts`) + silah tarafı (`sig-place.ts`, sahte sahne):
 * Mülakat Günü'nde Hallederiz gecikmeli söz, Sessize Al dikilen levha; diğer modlarda bugünkü yol.
 */
const IV = { mode: 'survivor', iv: true } as const;
const OTHERS = [{ mode: 'story' }, { mode: 'overtime' }, { mode: 'survivor', iv: false }, undefined] as const;
const H = AIMS.skill.hallederiz as AimPromise;
const HE = AIMS.skill.hallettik as AimPromise;
const S = AIMS.skill.sessiz as AimSign;
const SE = AIMS.skill.dnd as AimSign;
const DT = 1 / 60;

interface E {
  x: number;
  y: number;
  r: number;
  hp: number;
  spd: number;
  type: string;
  boss: boolean;
  stun: number;
  slow: number;
  kbx: number;
  kby: number;
  dead?: boolean;
}
const foe = (x: number, y: number, o: Partial<E> = {}): E => ({
  x,
  y,
  r: 6,
  hp: 1e9,
  spd: 0,
  type: 'zombie',
  boss: false,
  stun: 0,
  slow: 0,
  kbx: 0,
  kby: 0,
  ...o,
});
interface Wall {
  sees: (ax: number, ay: number, bx: number, by: number) => boolean;
  wallAt: () => boolean;
  steer: () => null;
}
function scene(cfg: { mode: string; iv?: boolean } | undefined, en: E[], room: Wall | null = null) {
  const s = {
    cfg,
    room,
    p: { x: 0, y: 0, areaMul: 1, cdMul: 1, dx: 1, dy: 0 } as Record<string, number>,
    rt: 10,
    wt: {} as Record<string, number>,
    f2: { mod: {} as Record<string, string>, kmod: {} as Record<string, string[]> },
    perks: {} as Record<string, number>,
    rng: new Rng(7),
    en,
    bosses: [] as E[],
    ebul: [] as { x: number; y: number; dead?: boolean }[],
    shots: [] as unknown[],
    fx: [] as { k: string; x: number; y: number; R?: number }[],
    hits: [] as { e: E; d: number; w: string; t: number }[],
    texts: [] as string[],
    acts: 0,
    now: 0,
    add: { sprite: () => ({ setDepth: () => ({ setOrigin: () => ({}) }) }) },
    attackAnim: () => void s.acts++,
    addFx: (f: { k: string; x: number; y: number }) => s.fx.push(f),
    floatText: (_x: number, _y: number, v: string) => s.texts.push(v),
    hit: (e: E, d: number, _x: number, _y: number, w: string) => s.hits.push({ e, d, w, t: s.now }),
    query: (x: number, y: number, R: number, fn: (e: E) => void) => {
      for (const e of s.en)
        if (
          !e.dead &&
          (e.x - x) ** 2 + (e.y - 6 - y) ** 2 < (R + e.r) ** 2 &&
          (!s.room || s.room.sees(x, y + 6, e.x, e.y))
        )
          fn(e);
    },
    nearest: (x: number, y: number, n: number, maxD: number) =>
      s.en
        .filter((e) => !e.dead && Math.hypot(e.x - x, e.y - y) <= maxD)
        .sort(
          (a, b) =>
            Number(b.boss) - Number(a.boss) || Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y),
        )
        .slice(0, n),
  };
  return s;
}
type Sc = ReturnType<typeof scene>;
const G = (s: Sc) => s as unknown as GameScene;
/** GameScene.step silah döngüsü: bekleme düşer, `holdFire`, silah. */
function run(s: Sc, id: string, i: number, sec: number) {
  for (let k = 0; k < Math.round(sec * 60); k++) {
    s.now += DT;
    s.wt[id] = (s.wt[id] ?? 0) - DT;
    if (s.wt[id] <= 0 && holdFire(G(s), id, i)) s.wt[id] = 1e-3;
    weaponFn(id)!(G(s), id, i, DT);
  }
}
const pops = (s: Sc) => s.fx.filter((f) => f.k === 'brush');

describe('veri (modes.json aims)', () => {
  it('yalnız Mülakat profilinde; diğer modlarda yok; sayılar geçerli', () => {
    expect([H.by, HE.by, S.by, SE.by]).toEqual(['promise', 'promise', 'sign', 'sign']);
    for (const id of ['hallederiz', 'hallettik', 'sessiz', 'dnd']) {
      expect(ownPath(aimFor(IV)[id]), id).toBe(true);
      for (const c of OTHERS) expect(aimFor(c as never)[id], id).toBeUndefined();
    }
    expect(validateAims(Object.keys(WD), (id) => WD[id].coneDeg)).toEqual([]);
    expect(H.miss).toBe(0.2); // bugünkü oran
    expect([S.n, SE.n, S.link]).toEqual([2, 3, 0]);
  });
  it('bozuk sayı yakalanır', () => {
    const sk = AIMS.skill as Record<string, unknown>,
      keep = { ...sk };
    try {
      sk.hallederiz = { ...H, T: 0, miss: 2 };
      sk.dnd = { ...SE, lineW: 0 };
      expect(validateAims(Object.keys(WD))).toEqual([
        'skill.hallederiz.T > 0 değil',
        'skill.hallederiz.miss 0..1 değil',
        'skill.dnd: hat sayıları geçersiz',
      ]);
    } finally {
      Object.assign(sk, keep);
    }
  });
});

describe('saf hesap (sig-spots)', () => {
  it('söz yeri: yürüyüş yönünde hız × süre; kahramana min px’ten yakın değil', () => {
    expect(leadSpot(100, 0, 0, 20, 1.5, 0, 0, 30)).toEqual({ x: 100, y: 30 });
    const at = leadSpot(100, 0, -200, 0, 1.5, 0, 0, 30); // kahramanın içinden geçerdi
    expect(at.x).toBeCloseTo(30);
    expect(at.y).toBeCloseTo(0);
    expect(leadSpot(3, 4, -9, 0, 1, 0, 0, 30)).toEqual({ x: 18, y: 24 }); // zaten içeride: çembere itilir
    expect(leadSpot(0, 0, 0, 0, 1, 0, 0, 30)).toEqual({ x: 30, y: 0 });
    expect(leadSpot(50, 0, NaN, Infinity, 1, 0, 0, 30)).toEqual({ x: 50, y: 0 });
    // yanından geçen yol çembere girmez: tam varış
    expect(leadSpot(-100, 50, 200, 0, 1, 0, 0, 30)).toEqual({ x: 100, y: 50 });
  });
  it('doğru parçasına uzaklık; uçların ötesi uca göre; sıfır boy', () => {
    const a = { x: 0, y: 0 },
      b = { x: 10, y: 0 };
    expect(segDist(5, 3, a, b)).toBe(3);
    expect(segDist(13, 4, a, b)).toBe(5);
    expect(segDist(3, 4, a, a)).toBe(5);
  });
  it('levha yeri: aralıktan yakın hiç; düşman gören levhanın alanına ikincisi yok', () => {
    const one = [{ x: 0, y: 0 }];
    expect(signFits({ x: 10, y: 0 }, one, 50, 20, () => false)).toBe(false);
    expect(signFits({ x: 40, y: 0 }, one, 50, 20, () => false)).toBe(true);
    expect(signFits({ x: 40, y: 0 }, one, 50, 20, () => true)).toBe(false);
    expect(signFits({ x: 60, y: 0 }, one, 50, 20, () => true)).toBe(true);
  });
  it('hat çiftleri: aralık içindekiler; 0 = hat yok', () => {
    const q = [
      { x: 0, y: 0 },
      { x: 50, y: 0 },
      { x: 500, y: 0 },
    ];
    expect(links(q, 0)).toEqual([]);
    expect(links(q, 100)).toEqual([[q[0], q[1]]]);
    expect(links(q, 1000).length).toBe(3);
  });
});

describe('Hallederiz: gecikmeli söz (Mülakat Günü)', () => {
  it('konduğu an vurmaz, T sn sonra patlar; hasar ve kimlik silahınki', () => {
    const e = foe(80, 0),
      s = scene(IV, [e]);
    s.rng.next = () => 0.9; // söz tutulur
    run(s, 'hallederiz', 0, H.T - 0.05);
    expect(s.acts).toBeGreaterThan(0);
    expect(s.hits.length).toBe(0);
    expect(s.shots.length).toBe(0); // uçan balon yok
    run(s, 'hallederiz', 0, 0.1);
    expect(s.hits).toEqual([{ e, d: WD.hallederiz.dmg[0], w: 'hallederiz', t: expect.any(Number) }]);
    expect(pops(s)[0].R).toBeCloseTo((WD.hallederiz.r as number[])[0] * H.rMul);
  });
  it('yürüyen düşmanın varacağı yere konur', () => {
    const e = foe(150, 0, { spd: 40 }),
      s = scene(IV, [e]);
    s.rng.next = () => 0.9;
    for (let k = 0; k < Math.ceil(H.T * 60) + 3; k++) {
      run(s, 'hallederiz', 0, DT);
      e.x -= 40 * DT;
    }
    expect(s.hits.length).toBe(1);
    expect(pops(s)[0].x).toBeCloseTo(150 - 40 * H.T, 0);
  });
  it('"Sonra bakarız": söz başına bir zar, tutulmayan patlamaz', () => {
    const s = scene(IV, [foe(80, 0)]);
    let n = 0;
    s.rng.next = () => (n++, H.miss - 0.01);
    run(s, 'hallederiz', 0, H.T + 0.1);
    expect(s.texts).toEqual(['Sonra bakarız']);
    expect([s.hits.length, pops(s).length, n]).toEqual([0, 0, 1]);
  });
  it('menzilde kimse yokken söz yok; ilk söz boss’a', () => {
    const far = scene(IV, [foe(H.reach + 20, 0)]);
    run(far, 'hallederiz', 0, 4);
    expect([far.acts, pops(far).length]).toEqual([0, 0]);
    const boss = foe(140, 0, { boss: true }),
      s = scene(IV, [foe(-50, 0), boss]);
    s.rng.next = () => 0.9;
    run(s, 'hallederiz', 0, H.T + 0.1);
    expect(s.hits[0].e).toBe(boss);
  });
  it('HALLETTİK: ıska yok, RNG yok; patlayan söz doğurur, kuşak ve sayı tavanlı', () => {
    const s = scene(IV, [foe(80, 0)]);
    s.rng.next = () => {
      throw new Error('zar atıldı');
    };
    run(s, 'hallettik', 0, 0.02);
    s.wt.hallettik = 1e9; // yalnız ilk salvo
    run(s, 'hallettik', 0, HE.T * (HE.chain + 3));
    expect(s.hits.length).toBe(HE.chain + 1);
    expect(s.hits[1].d).toBeCloseTo(WD.hallettik.dmg[0] * HE.chainMul);
    // kalabalıkta aynı anda patlayan söz tavanı aşmaz
    const crowd = scene(
      IV,
      Array.from({ length: 200 }, (_, k) => foe(40 + (k % 20) * 5, Math.floor(k / 20) * 5)),
    );
    run(crowd, 'hallettik', 0, 8);
    const per = new Map<number, number>();
    for (const f of pops(crowd)) per.set(f.x, (per.get(f.x) ?? 0) + 1);
    expect(pops(crowd).length).toBeLessThanOrEqual(HE.cap * Math.ceil(8 / HE.T));
  });
  it('duvar: söz görülmeyen yere konmaz, patlama duvardan geçmez', () => {
    // x > 60 duvarın ardı
    const wall: Wall = {
      sees: (ax, _a, bx) => ax > 60 === bx > 60,
      wallAt: () => false,
      steer: () => null,
    };
    const near = foe(50, 0),
      behind = foe(70, 0),
      s = scene(IV, [near, behind], wall);
    s.rng.next = () => 0.9;
    s.nearest = () => [near];
    run(s, 'hallederiz', 2, H.T + 0.1);
    expect(s.hits.map((h) => h.e)).toEqual([near]);
  });
  it('diğer modlarda bugünkü yol: uçan balon', () => {
    for (const cfg of OTHERS) {
      const s = scene(cfg as never, [foe(80, 0)]);
      run(s, 'hallederiz', 0, DT);
      expect(s.shots.length, JSON.stringify(cfg)).toBe(1);
      expect(s.shots[0]).toMatchObject({ k: 'hbub', dmg: WD.hallederiz.dmg[0], r: 16, life: 1.3 });
    }
  });
});

describe('Sessize Al: dikilen levha (Mülakat Günü)', () => {
  const R0 = (WD.sessiz.r as number[])[0] * S.rMul;
  it('tehdit yakınken aynı karede dikilir ve susturur; boş sahada levha ve nabız yok', () => {
    const e = foe(20, 0),
      s = scene(IV, [e]);
    run(s, 'sessiz', 0, DT);
    expect(s.acts).toBe(1);
    expect(s.hits.length).toBe(1);
    expect(e.slow).toBe(S.slowT);
    const none = scene(IV, [foe(S.near + 30, 0)]);
    run(none, 'sessiz', 0, 5);
    expect([none.acts, none.fx.length]).toEqual([0, 0]);
  });
  it('kahraman uzaklaşınca levha yerinde çalışır; aralık silahın beklemesi, ömrü dolunca biter', () => {
    const e = foe(20, 0),
      s = scene(IV, [e]);
    run(s, 'sessiz', 0, DT);
    s.p.x = 1000;
    run(s, 'sessiz', 0, S.life + 5);
    expect(s.acts).toBe(1);
    const cd = (WD.sessiz.cd as number[])[0];
    expect(s.hits.length).toBe(Math.ceil((S.life - 0.05) / cd));
    expect(s.hits[1].t - s.hits[0].t).toBeCloseTo(cd, 1);
    expect(s.fx.every((f) => f.x === 0)).toBe(true); // merkez levha, kahraman değil
    expect(s.hits.every((h) => h.t <= S.life + 0.1)).toBe(true);
  });
  it('yerinde duran Hale üst üste dikmez; yürüyünce ikinci, üçüncüsü en eskiyi kaldırır', () => {
    const still = scene(IV, [foe(20, 0)]);
    run(still, 'sessiz', 0, S.life - 0.5);
    expect(still.acts).toBe(1);
    const at = [0, 400, 800].map((x) => foe(x + 20, 0)),
      s = scene(IV, at);
    for (const x of [0, 400, 800]) {
      s.p.x = x;
      run(s, 'sessiz', 0, x ? S.every + 0.2 : 0.1);
    }
    expect(s.acts).toBe(3);
    s.hits.length = 0;
    run(s, 'sessiz', 0, 2);
    expect(new Set(s.hits.map((h) => h.e))).toEqual(new Set([at[1], at[2]]));
  });
  it('dallar levhada çalışır: mermi silme (yalnız alanda), bildirim sersemi, sürekli sade nabız', () => {
    const s = scene(IV, []);
    s.f2.mod.sessiz = 'c';
    s.ebul.push({ x: 20, y: 0 }, { x: R0 + 60, y: 0 });
    run(s, 'sessiz', 0, DT);
    expect(s.ebul.map((b) => !!b.dead)).toEqual([true, false]);
    const n = foe(20, 0, { type: [...NOTIFY][0] }),
      z = foe(-20, 0),
      b = scene(IV, [n, z]);
    b.f2.mod.sessiz = 'b';
    run(b, 'sessiz', 0, DT);
    expect([n.stun, z.stun]).toEqual([WD.sessiz.mods!.b!.fx.notifyStun, 0]);
    const a = scene(IV, [foe(20, 0)]),
      plain = scene(IV, [foe(20, 0)]);
    a.f2.mod.sessiz = 'a';
    run(a, 'sessiz', 0, 4);
    run(plain, 'sessiz', 0, 4);
    expect(a.hits.length).toBeGreaterThan(plain.hits.length);
  });
  it('RAHATSIZ ETMEYİN: levhalar arasındaki hatta duran yavaşlar ve hasar alır; duvar hattı keser', () => {
    const go = (room: Wall | null) => {
      const R = (WD.dnd.r as number[])[0] * SE.rMul,
        gap = Math.min(SE.link - 5, 2 * R + 60),
        mid = foe(gap / 2, 0),
        off = foe(gap / 2, 60),
        s = scene(IV, [foe(0, 5), foe(gap, 5), mid, off], room);
      s.nearest = (x) => s.en.filter((e) => Math.abs(e.x - x) < 10);
      run(s, 'dnd', 0, 0.1);
      s.p.x = gap;
      run(s, 'dnd', 0, SE.every + 0.5);
      return { s, mid, off, hits: (e: E) => s.hits.filter((h) => h.e === e) };
    };
    const q = go(null);
    expect(q.s.acts).toBe(2);
    expect(q.hits(q.mid).length).toBeGreaterThan(0);
    expect(q.hits(q.mid)[0].d).toBeCloseTo(WD.dnd.dmg[0] * SE.lineMul);
    expect(q.mid.slow).toBe(SE.slowT);
    expect(q.hits(q.off).length).toBe(0);
    const w = go({ sees: (ax, _a, bx) => ax < 60 === bx < 60, wallAt: () => false, steer: () => null });
    expect(w.hits(w.mid).length).toBe(0);
  });
  it('evrimleşince yerdeki levha kalır; RNG tüketmez', () => {
    const e = foe(20, 0),
      s = scene(IV, [e]);
    run(s, 'sessiz', 2, DT);
    s.p.x = 1000;
    s.hits.length = 0;
    run(s, 'dnd', 0, 1.5);
    expect(s.hits.length).toBeGreaterThan(0);
    expect(s.hits[0].w).toBe('dnd');
    expect(s.rng.next()).toBe(new Rng(7).next());
  });
  it('diğer modlarda bugünkü yol: dalga kahramandan çıkar', () => {
    for (const cfg of OTHERS) {
      const e = foe(20, 0),
        s = scene(cfg as never, [e]);
      run(s, 'sessiz', 0, DT);
      s.p.x = 100;
      e.x = 110;
      run(s, 'sessiz', 0, 2);
      expect(
        s.fx.map((f) => [f.x, f.R]),
        JSON.stringify(cfg),
      ).toEqual([
        [0, 52],
        [100, 52],
      ]);
      expect(s.hits.every((h) => h.d === WD.sessiz.dmg[0])).toBe(true);
    }
  });
});
