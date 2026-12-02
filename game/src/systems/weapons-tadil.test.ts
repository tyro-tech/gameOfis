import { describe, expect, it, vi } from 'vitest';

vi.mock('./audio', () => ({ Audio: { sfx: vi.fn() } }));

import { EVOS, F3_TADIL, FAZ2, PERKS, WD } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { F3_ITEMS, f3Gates, f3Loadout } from './faz3-items';
import { pendingMod, rollOptions, type Loadout } from './progression';
import { Rng } from './rng';
import { WEAPONS, modFx, weaponFn } from './weapons';

/**
 * Faz 3 R18 Tadil dilim 1 (docs/design/faz3-systems.md §5): Kartvizit ve Legacy dalları. Sahte GameScene (Phaser
 * yok): `nearest`/`bossNear` GameScene.ts'tekiyle aynı sözleşme (ölü, müttefik, gizli hedef olmaz; boss önce);
 * `query` bilerek ölüleri de verir ki silahın kendi ölü hedef koruması sınansın.
 */
interface E {
  x: number;
  y: number;
  r: number;
  hp: number;
  dead?: boolean;
  ally?: boolean;
  hidden?: boolean;
  boss?: boolean;
  seg?: boolean;
}
const mk = (x: number, y: number, o: Partial<E> = {}): E => ({ x, y, r: 6, hp: 100, ...o });

function scene(en: E[] = [], mod: Record<string, 'a' | 'b'> = {}) {
  const d2 = (e: E, x: number, y: number) => (e.x - x) ** 2 + (e.y - y) ** 2;
  const s = {
    p: { x: 0, y: 0, areaMul: 1, cdMul: 1, face: 1 },
    wt: {} as Record<string, number>,
    f2: { mod },
    rng: new Rng(7),
    en,
    bosses: en.filter((e) => e.boss),
    shots: [] as Record<string, unknown>[],
    puddles: [] as Record<string, unknown>[],
    fx: [] as Record<string, unknown>[],
    hits: [] as { e: E; dmg: number; w: string }[],
    add: {
      sprite: () => {
        const spr = { setDepth: () => spr, setOrigin: () => spr, destroy: () => {} };
        return spr;
      },
    },
    attackAnim: () => {},
    addFx: (f: Record<string, unknown>) => s.fx.push(f),
    hit: (e: E, dmg: number, _kx: number, _ky: number, w: string) => s.hits.push({ e, dmg, w }),
    query: (x: number, y: number, R: number, fn: (e: E) => void) => {
      for (const e of s.en) if (d2(e, x, y + 10) < (R + e.r) ** 2) fn(e);
    },
    bossNear: (x: number, y: number, maxD: number) =>
      s.bosses
        .filter((e) => !e.dead && !e.seg && !e.hidden && d2(e, x, y) <= maxD * maxD)
        .sort((a, b) => d2(a, x, y) - d2(b, x, y))[0],
    nearest: (x: number, y: number, n: number, maxD: number) => {
      const boss = s.bossNear(x, y, maxD),
        out = s.en
          .filter((e) => e !== boss && !e.dead && !e.ally && !e.hidden && d2(e, x, y) <= maxD * maxD)
          .sort((a, b) => d2(a, x, y) - d2(b, x, y));
      if (boss) out.unshift(boss);
      return out.slice(0, n);
    },
  };
  return s;
}
type S = ReturnType<typeof scene>;
const fire = (s: S, id: string, lv = 0) => weaponFn(id)!(s as unknown as GameScene, id, lv, 1 / 60);
const num = (v: unknown, i: number) => (v as number[])[i];
const ang = (sh: Record<string, unknown>) => Math.atan2(sh.vy as number, sh.vx as number);

describe('R18 Tadil verisi (wd.json)', () => {
  it('Kartvizit ve Legacy dalları tasarım tablosundaki fx ile; evrimler dal taşımaz (temelden okur)', () => {
    expect(WD.kartvizit.mods?.a.fx).toEqual({ aim: true, pierceAdd: 1 });
    expect(WD.kartvizit.mods?.b.fx).toEqual({ nMul: 2, dmgMul: 0.9 });
    expect(WD.legacy.mods?.a.fx).toEqual({ lifeMul: 1.8, rMul: 0.8, dmgMul: 0.7 });
    expect(WD.legacy.mods?.b.fx).toEqual({ burst: 1.2, rMul: 2.8, dmgMul: 3 });
    expect(WD.altinkv.mods).toBeUndefined();
    expect(WD.monolit.mods).toBeUndefined();
    const s = scene([], { kartvizit: 'b', legacy: 'a' });
    expect(modFx(s as unknown as GameScene, 'altinkv')).toBe(WD.kartvizit.mods!.b.fx);
    expect(modFx(s as unknown as GameScene, 'monolit')).toBe(WD.legacy.mods!.a.fx);
  });
  it('onaylı dal adları (CEO ikinci göz); perk adlarıyla çakışmaz', () => {
    expect([WD.kartvizit.mods!.a.name, WD.kartvizit.mods!.b.name]).toEqual([
      'Hedefli Network',
      'Toplu Dağıtım',
    ]);
    expect([WD.legacy.mods!.a.name, WD.legacy.mods!.b.name]).toEqual(['Geçici Çözüm', 'Gece Yaması']);
    const perkNames = new Set(
      Object.values(PERKS)
        .filter((v) => typeof v === 'object')
        .flatMap((byId) => Object.values(byId).map((k) => k.name)),
    );
    expect(perkNames.has('Hotfix')).toBe(true); // test duyarlı: çakışma buradan yakalanır
    for (const id of ['kartvizit', 'legacy'])
      for (const br of ['a', 'b'] as const)
        expect(perkNames.has(WD[id].mods![br].name!), id + br).toBe(false);
  });
  it('dilim 1 izin listesinde; kapı kapalıyken Tadil gelmez, açıkken (sevkiyat) ya da ?f3=tadil ile sv3 Kartvizit/Legacy teklif edilir', () => {
    // R18 açıldı (Cenk onayı 2026-12-02); kapalı hâl test içinde kapatılarak sınanır
    expect(F3_TADIL.approved).toBe(true);
    expect(F3_TADIL.weapons).toEqual(expect.arrayContaining(['kartvizit', 'legacy']));
    const shut = { ...F3_ITEMS, tadil: { approved: false } };
    for (const id of ['kartvizit', 'legacy']) {
      const l: Loadout = { w: { [id]: FAZ2.mod.lv }, pas: {}, mod: {}, modOff: {} };
      expect(pendingMod({ ...l, ...f3Loadout(f3Gates('', shut)) }), id).toBeNull();
      expect(pendingMod(l), id).toBeNull(); // izin listesi verilmeyen çağıran = pilot
      for (const on of [
        { ...l, ...f3Loadout(f3Gates('')) },
        { ...l, ...f3Loadout(f3Gates('?f3=tadil', shut)) },
      ]) {
        expect(pendingMod(on), id).toBe(id);
        expect(
          rollOptions(on, new Rng(3), new Set(Object.keys(WD)), 'ibo', { faz2: true }).slice(0, 2),
        ).toEqual([
          { kind: 'mod', id, br: 'a' },
          { kind: 'mod', id, br: 'b' },
        ]);
      }
    }
  });
});

describe('Kartvizit Tadil', () => {
  const W = WD.kartvizit;
  it('dalsız: bugünkü gibi (n kart, ilk kart en yakına, gerisi rastgele yön; hasar/delme/bekleme veriden)', () => {
    const s = scene([mk(50, 0), mk(0, 80)]);
    fire(s, 'kartvizit', 1);
    expect(s.shots).toHaveLength(num(W.n, 1));
    expect(s.shots.every((sh) => sh.dmg === num(W.dmg, 1) && sh.pierce === num(W.pierce, 1))).toBe(true);
    expect(ang(s.shots[0])).toBeCloseTo(Math.atan2(-8 + 12, 50), 5);
    expect(s.wt.kartvizit).toBeCloseTo(num(W.cd, 1));
  });
  it('A Hedefli Network: her kart en yakın farklı hedefe, delme +1, rastgele sayı tüketmez', () => {
    const t1 = mk(40, 0),
      t2 = mk(0, 60),
      t3 = mk(-90, 0),
      s = scene([t3, t2, t1], { kartvizit: 'a' }),
      before = s.rng.next;
    let calls = 0;
    s.rng.next = () => (calls++, before.call(s.rng));
    fire(s, 'kartvizit', 3); // sv4: 4 kart, 3 hedef
    const n = num(W.n, 3);
    expect(s.shots).toHaveLength(n);
    expect(calls).toBe(0);
    for (const sh of s.shots) expect(sh.pierce).toBe(num(W.pierce, 3) + 1);
    const want = [t1, t2, t3].map((e) => Math.atan2(e.y - 8 + 12, e.x));
    expect(ang(s.shots[0])).toBeCloseTo(want[0], 5);
    expect(ang(s.shots[1])).toBeCloseTo(want[1], 5);
    expect(ang(s.shots[2])).toBeCloseTo(want[2], 5);
    // 4. kart (hedeften fazla): ilk hedefin yanına yelpaze, boşa rastgele yöne değil
    expect(Math.abs(ang(s.shots[3]) - want[0])).toBeGreaterThan(0.1);
    expect(Math.abs(ang(s.shots[3]) - want[0])).toBeLessThan(0.3);
  });
  it('A: ölü, müttefik ve gizli düşman hedef olmaz; menzilde boss varsa ilk kart ona', () => {
    const dead = mk(10, 0, { dead: true }),
      ally = mk(12, 0, { ally: true }),
      hid = mk(14, 0, { hidden: true }),
      live = mk(100, 0),
      boss = mk(0, -150, { boss: true }),
      s = scene([dead, ally, hid, live, boss], { kartvizit: 'a' });
    fire(s, 'kartvizit', 0);
    expect(ang(s.shots[0])).toBeCloseTo(Math.atan2(-150 - 12 + 12, 0), 5);
    expect(ang(s.shots[1])).toBeCloseTo(Math.atan2(-8 + 12, 100), 5);
  });
  it('A: menzilde canlı hedef yoksa kart atmaz, kısa bekler (boşa kart yok)', () => {
    const s = scene([mk(10, 0, { dead: true }), mk(400, 0)], { kartvizit: 'a' });
    fire(s, 'kartvizit', 2);
    expect(s.shots).toHaveLength(0);
    expect(s.wt.kartvizit).toBeCloseTo(0.12);
  });
  it('B Toplu Dağıtım: kart sayısı × nMul, hasar × dmgMul, bekleme × cdMul; Altın Kartvizit de dalı taşır', () => {
    const B = W.mods!.b.fx,
      s = scene([mk(30, 0)], { kartvizit: 'b' });
    expect(B.nMul).toBeGreaterThan(1);
    expect(B.dmgMul).toBeLessThan(1); // kart başına zayıf
    fire(s, 'kartvizit', 2);
    expect(s.shots).toHaveLength(Math.round(num(W.n, 2) * B.nMul!));
    expect(s.shots[0].dmg).toBeCloseTo(num(W.dmg, 2) * B.dmgMul!);
    expect(s.shots[0].pierce).toBe(num(W.pierce, 2));
    expect(s.wt.kartvizit).toBeCloseTo(num(W.cd, 2) * (B.cdMul ?? 1));
    const g = scene([mk(30, 0)], { kartvizit: 'b' });
    fire(g, 'altinkv', 0);
    expect(g.shots).toHaveLength(Math.round(num(WD.altinkv.n, 0) * B.nMul!));
    expect(g.shots.every((sh) => sh.boom === true)).toBe(true);
  });
  it('hiç düşman yokken dalsız ve B rastgele yöne atar (bugünkü gibi), çökmez', () => {
    for (const br of [undefined, 'b'] as const) {
      const s = scene([], br ? { kartvizit: br } : {});
      expect(() => fire(s, 'kartvizit', 0)).not.toThrow();
      expect(s.shots.length).toBeGreaterThan(0);
      expect(s.shots.every((sh) => Number.isFinite(ang(sh)))).toBe(true);
    }
  });
});

describe('Legacy Tadil', () => {
  const W = WD.legacy,
    A = W.mods!.a.fx,
    B = W.mods!.b.fx;
  it('dalsız: bugünkü gibi iz (r, ömür, hasar veriden)', () => {
    const s = scene();
    fire(s, 'legacy', 2);
    expect(s.puddles).toHaveLength(1);
    expect(s.puddles[0]).toMatchObject({
      R: num(W.r, 2),
      life: num(W.life, 2),
      dmg: num(W.dmg, 2),
      w: 'legacy',
    });
    expect(s.wt.legacy).toBeCloseTo(num(W.cd, 2));
  });
  it('A Geçici Çözüm: iz × lifeMul yaşar (> 1), yarıçap × rMul, hasar × dmgMul; Monolit de dalı taşır', () => {
    expect(A.lifeMul).toBeGreaterThan(1);
    const s = scene([], { legacy: 'a' });
    fire(s, 'legacy', 4);
    expect(s.puddles).toHaveLength(num(W.n, 4));
    for (const q of s.puddles) {
      expect(q.life).toBeCloseTo(num(W.life, 4) * A.lifeMul!);
      expect(q.R).toBeCloseTo(num(W.r, 4) * A.rMul!);
      expect(q.dmg).toBeCloseTo(num(W.dmg, 4) * A.dmgMul!);
    }
    expect(s.wt.legacy).toBeCloseTo(num(W.cd, 4));
    const m = scene([], { legacy: 'a' });
    fire(m, 'monolit', 0);
    expect(m.puddles).toHaveLength(num(WD.monolit.n, 0));
    expect(m.puddles[0].life).toBeCloseTo(num(WD.monolit.life, 0) * A.lifeMul!);
  });
  it('B Gece Yaması: iz yok; ayak dibinde tek patlama (r × rMul, hasar × dmgMul), burst sn × cdMul bekler', () => {
    const R = num(W.r, 1) * B.rMul!,
      inR = mk(R - 2, 0),
      out = mk(R + 30, 0),
      s = scene([inR, out], { legacy: 'b' });
    s.p.cdMul = 0.92;
    fire(s, 'legacy', 1);
    expect(s.puddles).toHaveLength(0);
    expect(s.hits).toEqual([{ e: inR, dmg: expect.closeTo(num(W.dmg, 1) * B.dmgMul!, 6), w: 'legacy' }]);
    expect(s.fx).toEqual([expect.objectContaining({ k: 'ring', R: expect.closeTo(R, 6) })]);
    expect(s.wt.legacy).toBeCloseTo(B.burst! * 0.92);
    // bekleme bitmeden ikinci patlama yok
    fire(s, 'legacy', 1);
    expect(s.hits).toHaveLength(1);
  });
  it('B: ölü düşmana vurmaz; Monolit evrimi patlamayı kendi hasarı/yarıçapıyla yapar', () => {
    const dead = mk(5, 0, { dead: true }),
      live = mk(-5, 0),
      s = scene([dead, live], { legacy: 'b' });
    fire(s, 'monolit', 0);
    expect(s.hits.map((h) => h.e)).toEqual([live]);
    expect(s.hits[0]).toMatchObject({
      dmg: expect.closeTo(num(WD.monolit.dmg, 0) * B.dmgMul!, 6),
      w: 'monolit',
    });
    expect(s.puddles).toHaveLength(0);
  });
  it('B: çevrede kimse yokken çökmez, yine bekler', () => {
    const s = scene([], { legacy: 'b' });
    expect(() => fire(s, 'legacy', 0)).not.toThrow();
    expect(s.hits).toHaveLength(0);
    expect(s.wt.legacy).toBeCloseTo(B.burst!);
  });
});

describe('dal yokken diğer silahlar etkilenmez', () => {
  it('Kartvizit/Legacy dalı seçili olsa da pilot silahlar ve diğerleri kendi fx’ini okur', () => {
    const s = scene([], { kartvizit: 'a', legacy: 'b' });
    for (const id of ['latte', 'atas', 'faks', 'excel', 'kart', 'kase'])
      expect(modFx(s as unknown as GameScene, id), id).toBeUndefined();
    expect(Object.keys(WEAPONS)).toEqual(expect.arrayContaining(['kartvizit', 'legacy']));
  });
});

describe('evrimler temel silahı gösterir (base)', () => {
  it('her evrimin base alanı tarifteki silah: dispatch ve Tadil dalı (modFx) temelden okunur', () => {
    for (const v of EVOS) {
      expect(WD[v.to].base, v.to).toBe(v.w);
      expect(weaponFn(v.to), v.to).toBe(WEAPONS[v.w] ?? weaponFn(v.w));
    }
    // Semaver eskiden base'siz sarmalayıcıydı: çay dalı evrimde kayboluyordu
    const keep = WD.cay.mods,
      fx = { dmgMul: 2 };
    WD.cay.mods = { a: { fx }, b: { fx: {} } };
    try {
      const s = scene([], { cay: 'a' }) as unknown as GameScene;
      expect(modFx(s, 'semaver')).toBe(fx);
    } finally {
      if (keep) WD.cay.mods = keep;
      else delete WD.cay.mods;
    }
  });
});
