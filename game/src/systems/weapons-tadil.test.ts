import { describe, expect, it, vi } from 'vitest';

vi.mock('./audio', () => ({ Audio: { sfx: vi.fn() } }));

import { EVOS, F3_TADIL, FAZ2, PERKS, WD } from '../data';
import { TAGS } from './tags';
import type { GameScene } from '../scenes/GameScene';
import { F3_ITEMS, f3Gates, f3Loadout } from './faz3-items';
import { pendingMod, rollOptions, type Loadout } from './progression';
import { Rng } from './rng';
import { readFileSync } from 'node:fs';
import { gateDmg } from './boss-gate';
import { WEAPONS, inkMul, modFx, weaponFn } from './weapons';

/**
 * Faz 3 R18 Tadil dilim 1 (Kartvizit, Legacy) ve dilim 2 (Kaşe, Çay, Yaka Kartı) dalları (docs/design/faz3-systems.md §5). Sahte GameScene (Phaser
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
  stun?: number;
  slow?: number;
  dsl?: number;
  dslT?: number;
  ink?: number;
  inkT?: number;
}
const mk = (x: number, y: number, o: Partial<E> = {}): E => ({ x, y, r: 6, hp: 100, ...o });

function scene(en: E[] = [], mod: Record<string, 'a' | 'b'> = {}) {
  const d2 = (e: E, x: number, y: number) => (e.x - x) ** 2 + (e.y - y) ** 2;
  const s = {
    p: { x: 0, y: 0, areaMul: 1, cdMul: 1, face: 1 },
    rt: 10,
    onScreen: () => true,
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
const fire = (s: S, id: string, lv = 0, dt = 1 / 60) => weaponFn(id)!(s as unknown as GameScene, id, lv, dt);
const num = (v: unknown, i: number) => (v as number[])[i];
const ang = (sh: Record<string, unknown>) => Math.atan2(sh.vy as number, sh.vx as number);

describe('R18 Tadil verisi (wd.json)', () => {
  it('Kartvizit ve Legacy dalları tasarım tablosundaki fx ile; evrimler dal taşımaz (temelden okur)', () => {
    expect(WD.kartvizit.mods?.a.fx).toEqual({ aim: true, pierceAdd: 1 });
    expect(WD.kartvizit.mods?.b.fx).toEqual({ nMul: 2, dmgMul: 0.9 });
    expect(WD.legacy.mods?.a.fx).toEqual({ lifeMul: 1.8, rMul: 0.8, dmgMul: 0.7 });
    expect(WD.legacy.mods?.b.fx).toEqual({ burst: 0.8, rMul: 3.2, dmgMul: 5 }); // FD-B ayarı (character-kits §8)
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
    fire(s, 'kartvizit', 2); // son kademe: 5 kart, 3 hedef
    const n = num(W.n, 2);
    expect(s.shots).toHaveLength(n);
    expect(calls).toBe(0);
    for (const sh of s.shots) expect(sh.pierce).toBe(num(W.pierce, 2) + 1);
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
    fire(s, 'legacy', 1);
    expect(s.puddles).toHaveLength(1);
    expect(s.puddles[0]).toMatchObject({
      R: num(W.r, 1),
      life: num(W.life, 1),
      dmg: num(W.dmg, 1),
      w: 'legacy',
    });
    expect(s.wt.legacy).toBeCloseTo(num(W.cd, 1));
  });
  it('A Geçici Çözüm: iz × lifeMul yaşar (> 1), yarıçap × rMul, hasar × dmgMul; Monolit de dalı taşır', () => {
    expect(A.lifeMul).toBeGreaterThan(1);
    const s = scene([], { legacy: 'a' });
    fire(s, 'legacy', 2);
    expect(s.puddles).toHaveLength(num(W.n, 2));
    for (const q of s.puddles) {
      expect(q.life).toBeCloseTo(num(W.life, 2) * A.lifeMul!);
      expect(q.R).toBeCloseTo(num(W.r, 2) * A.rMul!);
      expect(q.dmg).toBeCloseTo(num(W.dmg, 2) * A.dmgMul!);
    }
    expect(s.wt.legacy).toBeCloseTo(num(W.cd, 2));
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
    // çizilen patlama tam hasar yarıçapında (fırça: brush-table.ts)
    expect(s.fx).toEqual([
      expect.objectContaining({
        k: 'brush',
        R: expect.closeTo(R, 6),
        br: expect.objectContaining({ kind: 'pop' }),
      }),
    ]);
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
    for (const id of ['latte', 'atas', 'faks', 'excel', 'kart', 'kase', 'cay', 'postit'])
      expect(modFx(s as unknown as GameScene, id), id).toBeUndefined();
    expect(Object.keys(WEAPONS)).toEqual(expect.arrayContaining(['kartvizit', 'legacy']));
  });
});

describe('R18 Tadil dilim 2 verisi', () => {
  it('Kaşe, Çay, Yaka Kartı dalları (tasarım §5, bot ölçümüyle ayarlı); Semaver çayın evrimi (base) ve dalı taşır', () => {
    expect(WD.kase.mods?.a.fx).toEqual({ n: 1, rMul: 2.2, stunAdd: 0.5, dmgMul: 1.6, cdMul: 1 });
    expect(WD.kase.mods?.b.fx).toEqual({ mark: 0.3, markT: 3 });
    expect(WD.cay.mods?.a.fx).toEqual({ pulse: 3, pulseMul: 2.2, pulseR: 1.7, dmgMul: 0.5 });
    expect(WD.cay.mods?.b.fx).toEqual({ rMul: 1, dmgMul: 2.2, slow: 0.4 });
    expect(WD.kart.mods?.a.fx).toEqual({ ring: true, rMul: 1.05, dmgMul: 0.8, cdMul: 1.1 });
    expect(WD.kart.mods?.b.fx).toEqual({ rMul: 1.6, stunFirst: 1, cdMul: 1.15 });
    expect(WD.semaver.base).toBe('cay');
    expect(weaponFn('semaver')).toBe(WEAPONS.cay);
    for (const ev of ['semaver', 'vipkart']) expect(WD[ev].mods, ev).toBeUndefined();
    const s = scene([], { cay: 'a', kart: 'b' }) as unknown as GameScene;
    expect(modFx(s, 'semaver')).toBe(WD.cay.mods!.a.fx);
    expect(modFx(s, 'vipkart')).toBe(WD.kart.mods!.b.fx);
  });
  it('dilim 2 izin listesinde; dal adları perk ve departman bonusu adlarıyla çakışmaz', () => {
    expect(F3_TADIL.weapons).toEqual(expect.arrayContaining(['kase', 'cay', 'kart']));
    const taken = new Set([
      ...Object.values(PERKS)
        .filter((v) => typeof v === 'object')
        .flatMap((byId) => Object.values(byId).map((k) => k.name)),
      ...Object.values(TAGS).map((t) => t.bonus?.name),
    ]);
    // onaylı dal adları (CEO ikinci göz, 2026-12-03)
    expect(['kase', 'cay', 'kart'].flatMap((id) => [WD[id].mods!.a.name, WD[id].mods!.b.name])).toEqual([
      'Toplu Red',
      'Mürekkep İzi',
      'Demlik',
      'Koyu Dem',
      'Döner Kapı',
      'Turnike',
    ]);
    expect(taken.has('Islak İmza')).toBe(true); // İdari departman bonusu: Kaşe B'nin tasarım adı buna çarpıyordu
    const all = Object.values(WD).flatMap((w) => (w.mods ? [w.mods.a.name, w.mods.b.name] : []));
    expect(new Set(all).size).toBe(all.length);
    for (const id of ['kase', 'cay', 'kart'])
      for (const br of ['a', 'b'] as const) expect(taken.has(WD[id].mods![br].name!), id + br).toBe(false);
    for (const id of ['kase', 'cay', 'kart']) {
      const on = {
        w: { [id]: FAZ2.mod.lv },
        pas: {},
        mod: {},
        modOff: {},
        ...f3Loadout(f3Gates('?f3=tadil')),
      };
      expect(pendingMod(on), id).toBe(id);
      if (!F3_TADIL.approved) expect(pendingMod({ ...on, ...f3Loadout(f3Gates('')) }), id).toBeNull();
    }
  });
});

describe('Kaşe Tadil', () => {
  const W = WD.kase,
    A = W.mods!.a.fx,
    B = W.mods!.b.fx;
  it('dalsız: bugünkü gibi (n damga, hasar ve sersemletme veriden, işaret yok)', () => {
    const e = mk(0, 0),
      s = scene([e]);
    fire(s, 'kase', 2);
    expect(s.fx).toHaveLength(num(W.n, 2));
    expect(s.hits.every((h) => h.dmg === num(W.dmg, 2) && h.w === 'kase')).toBe(true);
    expect(e.stun).toBe(num(W.stun, 2));
    expect(e.ink).toBeUndefined();
    expect(s.wt.kase).toBeCloseTo(num(W.cd, 2));
  });
  it('A Toplu Red: tek damga, alan × rMul, hasar × dmgMul, sersemletme + stunAdd (boss’a ek yok), bekleme × cdMul', () => {
    const e = mk(0, 0),
      boss = mk(2, 0, { boss: true }),
      s = scene([e, boss], { kase: 'a' });
    fire(s, 'kase', 2); // son kademe: normalde 3 damga
    expect(s.fx).toEqual([
      expect.objectContaining({ k: 'stamp', R: expect.closeTo(num(W.r, 2) * A.rMul!, 6) }),
    ]);
    expect(s.hits[0].dmg).toBeCloseTo(num(W.dmg, 2) * A.dmgMul!);
    expect(e.stun).toBeCloseTo(num(W.stun, 2) + A.stunAdd!);
    expect(boss.stun).toBeCloseTo(num(W.stun, 2));
    expect(s.wt.kase).toBeCloseTo(num(W.cd, 2) * A.cdMul!);
  });
  it('B: damgalanan markT sn işaretli; ölü işaretlenmez; inkMul süre içinde 1 + mark, sonra 1', () => {
    const e = mk(0, 0),
      dead = mk(1, 0, { dead: true }),
      s = scene([e, dead], { kase: 'b' });
    fire(s, 'kase', 0);
    expect(e.ink).toBe(B.mark);
    expect(e.inkT).toBeCloseTo(s.rt + B.markT!);
    expect(dead.ink).toBeUndefined();
    expect(inkMul(e, s.rt + B.markT! - 0.01)).toBeCloseTo(1 + B.mark!);
    expect(inkMul(e, s.rt + B.markT!)).toBe(1);
    expect(inkMul({}, 0)).toBe(1);
    expect(inkMul({ ink: 0.3 }, 0)).toBe(1); // bitişsiz bozuk kayıt: çarpan yok
    // hasar ve bekleme dalsızla aynı (B yalnız işaret)
    expect(s.hits[0].dmg).toBe(num(W.dmg, 0));
    expect(s.wt.kase).toBeCloseTo(num(W.cd, 0));
  });
  it('B: işaret çarpanı boss kalkanından önce (GameScene.hit sırası); kalkan işaretli hasarı da kırpar', () => {
    const src = readFileSync(new URL('../scenes/GameScene.ts', import.meta.url), 'utf8'),
      body = src.slice(src.indexOf('  hit(e: Enemy'), src.indexOf('  floatText('));
    expect(body.indexOf('inkMul(e, this.rt)')).toBeGreaterThan(0);
    expect(body.indexOf('inkMul(e, this.rt)')).toBeLessThan(body.indexOf('gateDmg('));
    // eşiğe 50 kala taze boss: işaretli 130 hasarın eşik altı kısmı kırpılır (50 + 80 × k); ters sıra
    // (önce kalkan, sonra ×1,3) kırpılmış hasarı da büyütüp kalkanı delerdi
    const k = (gateDmg(500, 1000, 10, 1) / 10) as number,
      inked = gateDmg(550, 1000, 100 * inkMul({ ink: 0.3, inkT: 5 }, 1), 1);
    expect(inked).toBeCloseTo(50 + 80 * k);
    expect(inked).toBeLessThan(gateDmg(550, 1000, 100, 1) * 1.3);
  });
  it('ekranda kimse yokken damga yok, çökmez, kısa bekler', () => {
    for (const br of [undefined, 'a', 'b'] as const) {
      const s = scene([mk(0, 0, { dead: true })], br ? { kase: br } : {});
      expect(() => fire(s, 'kase', 2)).not.toThrow();
      expect(s.hits).toHaveLength(0);
      expect(s.wt.kase).toBeCloseTo(0.3);
    }
  });
});

describe('Çay Tadil', () => {
  const W = WD.cay,
    A = W.mods!.a.fx,
    B = W.mods!.b.fx;
  it('dalsız: alan tiki (r, hasar veriden), 0,5 sn bekler, oranlı yavaşlatma yok', () => {
    const e = mk(10, 0),
      far = mk(num(W.r, 2) + 30, 0),
      s = scene([e, far]);
    fire(s, 'cay', 2);
    expect(s.hits).toEqual([{ e, dmg: num(W.dmg, 2), w: 'cay' }]);
    expect(e.dslT).toBeUndefined();
    expect(s.wt.cay).toBeCloseTo(0.5);
  });
  it('A Demlik: tik × dmgMul; pulse sn’de bir dışa dalga (r × pulseR, temel hasar × pulseMul), arada dalga yok', () => {
    const near = mk(10, 0),
      mid = mk(num(W.r, 2) * 1.5, 0),
      s = scene([near, mid], { cay: 'a' });
    const dt = 0.25, // ikinin kuvveti: kayan nokta birikmesin
      waves = () => s.hits.filter((h) => h.dmg === num(W.dmg, 2) * A.pulseMul!),
      tick = () => {
        s.rt += dt;
        s.wt.cay = (s.wt.cay ?? 0) - dt;
        fire(s, 'cay', 2, dt);
      };
    fire(s, 'cay', 2); // ilk çağrı: dalga bir `pulse` sonra
    for (let k = 1; k < A.pulse! / dt; k++) tick();
    expect(waves()).toHaveLength(0);
    expect(s.hits.every((h) => h.e === near && h.dmg === num(W.dmg, 2) * A.dmgMul!)).toBe(true);
    s.wt.cay = 1; // tik beklerken de dalga gelir
    s.rt += dt;
    fire(s, 'cay', 2, dt);
    expect(waves().map((h) => h.e)).toEqual([near, mid]);
    expect(s.fx).toEqual([
      expect.objectContaining({ k: 'ring', R: expect.closeTo(num(W.r, 2) * A.pulseR!, 6) }),
    ]);
    tick();
    expect(waves()).toHaveLength(2);
    // yeni run (rt sıfırlandı): eski run'ın dalga anı taşınmaz, dalga yine bir `pulse` sonra
    s.rt = 0;
    fire(s, 'cay', 2);
    for (let k = 1; k < A.pulse! / dt; k++) tick();
    expect(waves()).toHaveLength(2);
    tick();
    expect(waves()).toHaveLength(4);
  });
  it('B Koyu Dem: alan × rMul, hasar × dmgMul, içindekini oranlı yavaşlatır; Semaver dalı taşır', () => {
    const R = num(W.r, 2) * B.rMul!,
      inR = mk(R - 8, 0),
      out = mk(R + 12, 0),
      s = scene([inR, out], { cay: 'b' });
    fire(s, 'cay', 2);
    expect(s.hits).toEqual([{ e: inR, dmg: expect.closeTo(num(W.dmg, 2) * B.dmgMul!, 6), w: 'cay' }]);
    expect(inR.dsl).toBe(B.slow);
    expect(inR.dslT).toBeGreaterThan(0.5);
    expect(out.dslT).toBeUndefined();
    const e = mk(10, 0),
      g = scene([e], { cay: 'b' });
    fire(g, 'semaver', 0);
    expect(g.hits[0]).toMatchObject({
      e,
      dmg: expect.closeTo(num(WD.semaver.dmg, 0) * B.dmgMul!, 6),
      w: 'semaver',
    });
    expect(e.slow).toBe(0.6); // Semaver'in kendi yavaşlatması da sürer
    expect(e.dsl).toBe(B.slow);
  });
  it('kimse yokken çökmez (dalga dahil)', () => {
    for (const br of [undefined, 'a', 'b'] as const) {
      const s = scene([], br ? { cay: br } : {});
      for (let k = 0; k < 80; k++) expect(() => fire(s, 'cay', 0, 0.05)).not.toThrow();
      expect(s.hits).toHaveLength(0);
    }
  });
});

describe('Yaka Kartı Tadil', () => {
  const W = WD.kart,
    A = W.mods!.a.fx,
    B = W.mods!.b.fx;
  it('dalsız: yalnız önündeki hat (sv1), sersemletme yok', () => {
    const front = mk(20, 0),
      back = mk(-20, 0),
      s = scene([front, back]);
    fire(s, 'kart', 0);
    expect(s.hits).toEqual([{ e: front, dmg: num(W.dmg, 0), w: 'kart' }]);
    expect(front.stun).toBeUndefined();
    expect(s.wt.kart).toBeCloseTo(num(W.cd, 0));
  });
  it('A Döner Kapı: her yöne (arka, üst) r × rMul içinde vurur, hasar × dmgMul, bekleme × cdMul; ölüye vurmaz', () => {
    const R = num(W.r, 0) * A.rMul!,
      front = mk(20, 0),
      back = mk(-20, 0),
      up = mk(0, -25),
      far = mk(R + 30, 0),
      dead = mk(5, 0, { dead: true }),
      s = scene([front, back, up, far, dead], { kart: 'a' });
    fire(s, 'kart', 0);
    expect(s.hits.map((h) => h.e)).toEqual([front, back, up]);
    expect(s.hits[0].dmg).toBeCloseTo(num(W.dmg, 0) * A.dmgMul!);
    expect(s.wt.kart).toBeCloseTo(num(W.cd, 0) * A.cdMul!);
    expect(s.fx.filter((f) => f.k === 'lash')).toHaveLength(2);
  });
  it('B Turnike: hat × rMul uzar; her yönde hattaki ilk (boss değil) stunFirst sn sersemler, diğerleri sersemlemez', () => {
    const L = num(W.r, 2) * B.rMul!,
      boss = mk(5, 0, { boss: true }),
      first = mk(15, 0),
      second = mk(30, 0),
      far = mk(L - 5, 0),
      behind = mk(-25, 0), // sv3: arkaya da savurur
      s = scene([far, second, boss, first, behind], { kart: 'b' });
    fire(s, 'kart', 2);
    expect(new Set(s.hits.map((h) => h.e))).toEqual(new Set([far, second, boss, first, behind]));
    expect(first.stun).toBe(B.stunFirst);
    expect(behind.stun).toBe(B.stunFirst);
    for (const e of [boss, second, far]) expect(e.stun).toBeUndefined();
    expect(s.wt.kart).toBeCloseTo(num(W.cd, 2) * B.cdMul!);
  });
  it('B: Yönetici Kartı dalı taşır (evrimin kendi sersemletmesi kalır, ilki en az stunFirst)', () => {
    const a = mk(10, 0),
      b = mk(40, 0),
      s = scene([a, b], { kart: 'b' });
    fire(s, 'vipkart', 0);
    expect(a.stun).toBe(Math.max(B.stunFirst!, WD.vipkart.stun as number));
    expect(b.stun).toBe(WD.vipkart.stun);
  });
  it('kimse yokken çökmez', () => {
    for (const br of [undefined, 'a', 'b'] as const) {
      const s = scene([], br ? { kart: br } : {});
      expect(() => fire(s, 'kart', 2)).not.toThrow();
      expect(s.hits).toHaveLength(0);
    }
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
