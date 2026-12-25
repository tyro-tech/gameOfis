import { describe, expect, it, vi } from 'vitest';

vi.mock('./audio', () => ({ Audio: { sfx: vi.fn() } }));

import { WD } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { Rng } from './rng';
import { AIMS, aimFor, lvOf, ownPath, validateAims, type AimFork, type AimShadow } from './aim-modes';
import { TRAIL_JUMP, TRAIL_STEP, Trail, forkGen, forkMul } from './spread-moves';
import { kopyaLure, weaponFn } from './weapons';

/**
 * İmza silahı ikinci dalga (Cenk 2026-12-25): saf hesap (`spread-moves.ts`) + silah tarafı (`sig-spread.ts`, sahte
 * sahne): Mülakat Günü'nde Gruba Yaz çatallanır, Kopyalar kahramanın yolunu izler; diğer modlarda bugünkü yol.
 */

const IV = { mode: 'survivor', iv: true } as const;
const OTHERS = [{ mode: 'story' }, { mode: 'overtime' }, { mode: 'survivor', iv: false }, undefined] as const;
const F = AIMS.skill.grup as AimFork,
  FE = AIMS.skill.herkese as AimFork,
  S = AIMS.skill.kopya as AimShadow,
  SE = AIMS.skill.ajans as AimShadow;

describe('veri (modes.json aims)', () => {
  it('Hüseyin ve Mehmet imzaları + evrimleri yalnız skill profilinde; Excel zincir kalır', () => {
    expect([F.by, FE.by, S.by, SE.by]).toEqual(['fork', 'fork', 'shadow', 'shadow']);
    for (const id of ['grup', 'herkese', 'kopya', 'ajans']) {
      expect(ownPath(aimFor(IV)[id]), id).toBe(true);
      for (const cfg of OTHERS)
        expect(aimFor(cfg as never)[id], `${id} ${JSON.stringify(cfg)}`).toBeUndefined();
    }
    expect(aimFor(IV).excel).toBeUndefined();
    expect(lvOf(F.gen, 0)).toBe(3); // Cenk: 3 kuşak
    expect(lvOf(FE.gen, 0)).toBe(0); // evrim: kuşak sınırı yok
    expect(S.life).toBeGreaterThan(0);
    expect(SE.life).toBe(0); // evrim: kalıcı
    expect(lvOf(S.n, 0)).toBeLessThan(lvOf(S.n, 1));
    expect(lvOf(S.n, 1)).toBeLessThan(lvOf(S.n, 2));
    expect(lvOf(SE.n, 0)).toBeGreaterThan(lvOf(S.n, 2));
  });
  it('doğrulama: bozuk alan kırmızı', () => {
    expect(validateAims(Object.keys(WD), (id) => WD[id].coneDeg)).toEqual([]);
    const sk = AIMS.skill as Record<string, unknown>,
      keep = { ...sk };
    try {
      sk.grup = { ...F, gap: 0, gen: [3, -1], split: 1.5, cap: [] };
      sk.kopya = { ...S, n: [1, 99], mul: [], life: -1, every: 0, push: -1 };
      expect(validateAims(Object.keys(WD))).toEqual([
        'skill.grup.gap > 0 değil',
        'skill.grup.split kademe dizisi geçersiz',
        'skill.grup.cap kademe dizisi geçersiz',
        'skill.grup.gen ≥ 0 tam sayı değil',
        'skill.kopya.every > 0 değil',
        'skill.kopya.n kademe dizisi geçersiz',
        'skill.kopya.mul kademe dizisi geçersiz',
        'skill.kopya.push ≥ 0 değil',
        'skill.kopya.life ≥ 0 değil',
      ]);
    } finally {
      Object.assign(sk, keep);
    }
  });
});

describe('saf hesap (spread-moves)', () => {
  it('çatal: en yakın almamışa, tur tur, tavana kadar; kimse iki kez almaz', () => {
    const near: Record<string, number[]> = { a: [1, 2, 3], b: [1, 2, 4] },
      seen = new Set<number>([9]);
    expect(forkGen(['a', 'b'], (f) => near[f], seen, 2, 99)).toEqual([
      { from: 'a', to: 1 },
      { from: 'b', to: 2 },
      { from: 'a', to: 3 },
      { from: 'b', to: 4 },
    ]);
    expect([...seen].sort()).toEqual([1, 2, 3, 4, 9]);
    expect(forkGen(['a', 'b'], (f) => near[f], seen, 2, 99)).toEqual([]);
    expect(forkGen(['a', 'b'], (f) => near[f], new Set(), 2, 3).length).toBe(3);
    expect(forkGen([], () => [1], new Set(), 2, 3)).toEqual([]);
    expect(forkGen(['a'], (f) => near[f], new Set(), 2, 0)).toEqual([]);
  });
  it('büyüme: kuşak başına ×1,15, tavanlı', () => {
    expect(forkMul(0, 1.15, 3)).toBe(1);
    expect(forkMul(2, 1.15, 3)).toBeCloseTo(1.3225);
    expect(forkMul(40, 1.15, 3)).toBe(3);
  });
  it('iz: dublör köşeli yolu izler (düz çizgiyle kesmez), mesafe yol boyunca', () => {
    const t = new Trail(200),
      o = { x: 0, y: 0 };
    t.seed(0, 0, 1, 0);
    for (let x = 0; x <= 100; x++) t.push(x, 0);
    for (let y = 0; y <= 50; y++) t.push(100, y);
    t.at(50, 100, 50, o);
    expect([o.x, o.y].map(Math.round)).toEqual([100, 0]); // köşede
    t.at(80, 100, 50, o);
    expect(o.x).toBeCloseTo(70);
    expect(o.y).toBeCloseTo(0);
    t.at(0, 100, 50, o);
    expect(o).toEqual({ x: 100, y: 50 });
  });
  it('halka tampon dolunca da son `len` px doğru; örnek aralığı en az TRAIL_STEP', () => {
    const t = new Trail(100),
      o = { x: 0, y: 0 };
    t.seed(0, 0, 1, 0);
    let x = 0;
    for (; x <= 5000; x += 1.3) t.push(x, 0);
    x -= 1.3;
    for (const d of [10, 50, 100]) expect(t.at(d, x, 0, o).x).toBeCloseTo(x - d, 6);
    expect(t.count).toBeLessThanOrEqual(Math.ceil(100 / TRAIL_STEP) + 2);
  });
  it('ışınlanma ve boş iz `false`; bozuk konum yok sayılır', () => {
    const t = new Trail(100);
    expect(t.push(0, 0)).toBe(false);
    t.seed(0, 0, 1, 0);
    expect(t.push(NaN, 0)).toBe(true);
    expect(t.push(TRAIL_JUMP - 1, 0)).toBe(true);
    expect(t.push(2000, 0)).toBe(false);
    expect(t.count).toBe(0);
  });
  it('ilk iz arkaya düz; arkası duvarsa açık yöne, duvardan geçmez', () => {
    const o = { x: 0, y: 0 },
      t = new Trail(100);
    t.seed(0, 0, 1, 0);
    expect(t.at(34, 0, 0, o).x).toBeCloseTo(-34);
    const solid = (x: number) => x < -20; // solda duvar
    t.seed(0, 0, 1, 0, solid);
    for (let d = 0; d <= 100; d += 5) expect(solid(t.at(d, 0, 0, o).x)).toBe(false);
    expect(Math.hypot(o.x, o.y)).toBeCloseTo(100);
    t.seed(0, 0, 1, 0, () => true); // her yer duvar: kahramanın üstünde, çökmez
    expect(t.at(50, 0, 0, o)).toEqual({ x: 0, y: 0 });
  });
});

interface E {
  x: number;
  y: number;
  r: number;
  boss: boolean;
  dead?: boolean;
  slow: number;
}
const foe = (x: number, y: number, o: Partial<E> = {}): E => ({ x, y, r: 6, boss: false, slow: 0, ...o });
type Cfg = { mode: string; iv?: boolean } | undefined;
function scene(cfg: Cfg, en: E[]) {
  const d2 = (e: E, x: number, y: number) => (e.x - x) ** 2 + (e.y - y) ** 2;
  const imgs: { alive: boolean; x: number; y: number }[] = [];
  const s = {
    cfg,
    p: { x: 0, y: 0, areaMul: 1, cdMul: 1, face: 1, dx: 1, dy: 0, moving: true },
    rt: 10,
    wt: {} as Record<string, number>,
    f2: { mod: {} as Record<string, string>, kmod: {} as Record<string, string[]> },
    perks: {} as Record<string, number>,
    rng: new Rng(7),
    en,
    imgs,
    hitFrom: null as unknown,
    room: undefined as unknown,
    fx: [] as { k: string; br?: { kind: string; pts?: number[][]; gen?: number } }[],
    hits: [] as { e: E; d: number; w: string; t: number }[],
    onHit: null as ((e: E) => void) | null,
    attackAnim: () => {},
    addFx: (f: { k: string }) => s.fx.push(f),
    textures: { exists: () => false },
    add: {
      sprite: (x: number, y: number) => {
        const o = {
          alive: true,
          x,
          y,
          setAlpha: () => o,
          setTint: () => o,
          setDepth: () => o,
          setFlipX: () => o,
          play: () => o,
          setPosition: (a: number, b: number) => ((o.x = a), (o.y = b), o),
          destroy: () => (o.alive = false),
        };
        imgs.push(o);
        return o;
      },
    },
    hit: (e: E, d: number, _x: number, _y: number, w: string) => {
      if (e.dead) return;
      s.hits.push({ e, d, w, t: s.rt });
      s.onHit?.(e);
    },
    query: (x: number, y: number, R: number, fn: (e: E) => void) => {
      for (const e of s.en) if (!e.dead && (e.x - x) ** 2 + (e.y - 6 - y) ** 2 < (R + e.r) ** 2) fn(e);
    },
    nearest: (x: number, y: number, n: number, maxD: number) => {
      const boss = s.en.find((e) => e.boss && !e.dead && d2(e, x, y) <= maxD * maxD),
        out = s.en
          .filter((e) => e !== boss && !e.dead && d2(e, x, y) <= maxD * maxD)
          .sort((a, b) => d2(a, x, y) - d2(b, x, y));
      if (boss) out.unshift(boss);
      return out.slice(0, n);
    },
  };
  return s;
}
type Sc = ReturnType<typeof scene>;
const G = (s: unknown) => s as GameScene;
function run(s: Sc, id: string, i: number, steps: number, each?: (k: number) => void, dt = 1 / 60) {
  for (let k = 0; k < steps; k++) {
    each?.(k);
    s.rt += dt;
    s.wt[id] = (s.wt[id] ?? 0) - dt;
    weaponFn(id)!(G(s), id, i, dt);
  }
}
/** sık kalabalık: 20 px aralıklı ızgara */
const crowd = (n: number) =>
  Array.from({ length: n * n }, (_, k) => foe(20 + (k % n) * 20, (Math.floor(k / n) - n / 2) * 20));

describe('Gruba Yaz çatallanan mesaj (Mülakat Günü)', () => {
  it('1 → 2 → 4: kuşaklar aralıklı, hasar kuşak başına ×1,15, kimse iki kez almaz; RNG yok', () => {
    const s = scene(IV, crowd(6));
    run(s, 'grup', 0, 1);
    expect(s.hits.length).toBe(1); // ilk alan anında; bölünme sonra
    run(s, 'grup', 0, Math.ceil(F.gap * 3 * 60) + 3);
    const by = new Map<number, number[]>();
    for (const h of s.hits) by.set(h.t, [...(by.get(h.t) ?? []), h.d]);
    expect([...by.values()].map((l) => l.length)).toEqual([1, 2, 4]);
    [...by.values()].forEach((l, g) => l.forEach((d) => expect(d).toBeCloseTo(WD.grup.dmg[0] * F.grow ** g)));
    const ts = [...by.keys()];
    expect(ts[1] - ts[0]).toBeGreaterThan(F.gap - 0.02);
    expect(new Set(s.hits.map((h) => h.e)).size).toBe(7);
    expect(s.hits.every((h) => h.w === 'grup')).toBe(true);
    expect(s.rng.next()).toBe(new Rng(7).next());
  });
  it('her dala bir şimşek: dal alan düşmandan çıkar, kuşağıyla kalınlaşır', () => {
    const s = scene(IV, crowd(6));
    run(s, 'grup', 0, 30);
    const b = s.fx.filter((f) => f.br?.kind === 'bolt').map((f) => f.br!);
    expect(b.map((q) => q.gen)).toEqual([0, 1, 1, 2, 2, 2, 2]);
    const got = s.hits.map((h) => `${h.e.x},${h.e.y - 8}`);
    for (const q of b.slice(1)) expect(got).toContain(q.pts![0].join(','));
  });
  it('kademe: hedef tavanı veride; evrim kuşak sınırsız, tavanda durur', () => {
    for (const [id, i, A] of [
      ['grup', 1, F],
      ['grup', 2, F],
      ['herkese', 0, FE],
    ] as const) {
      const s = scene(IV, crowd(10));
      run(s, id, i, 1);
      s.wt[id] = 99;
      run(s, id, i, 600);
      expect(s.hits.length, `${id} ${i}`).toBe(lvOf(A.cap, i));
      expect(Math.max(...s.hits.map((h) => h.d))).toBeLessThanOrEqual(lvOf(WD[id].dmg, i) * A.growMax + 1e-9);
    }
  });
  it('alan düşman ölse de mesaj oradan bölünür; menzil dışına gitmez; tek düşmanda bir vuruş', () => {
    const a = foe(20, 0),
      b = foe(20 + F.hop - 10, 0),
      far = foe(20 + F.hop * 3, 0);
    const s = scene(IV, [a, b, far]);
    s.onHit = (e) => (e.dead = true);
    run(s, 'grup', 0, 60);
    expect(s.hits.map((h) => h.e)).toEqual([a, b]);
    const one = scene(IV, [foe(20, 0)]);
    run(one, 'grup', 0, 60);
    expect(one.hits.length).toBe(1);
  });
  it('kimse yokken ateş yok, kısa yoklama', () => {
    const s = scene(IV, [foe(F.range + 50, 0)]);
    run(s, 'grup', 0, 1);
    expect([s.hits.length, s.fx.length]).toEqual([0, 0]);
    expect(s.wt.grup).toBeCloseTo(0.2);
  });
  it('oda fiziği: dal duvarı ve kahramanın görmediğini atlar; isabet noktası geri konur', () => {
    const s = scene(IV, [foe(20, 0), foe(40, 0), foe(60, 0)]);
    s.room = { sees: (ax: number, _y: number, bx: number) => ax < 50 === bx < 50 };
    const from: unknown[] = [];
    s.onHit = () => from.push(s.hitFrom);
    run(s, 'grup', 0, 60);
    expect(s.hits.map((h) => h.e.x)).toEqual([20, 40]);
    expect(from[1]).toEqual({ x: 20, y: 0 });
    expect(s.hitFrom).toBeNull();
  });
  it('değiştiriciler: Geniş Katılımlı (+hedef, büyüme yok), Son Okuyan (tek patlama), Bilginize (yavaşlar)', () => {
    const a = scene(IV, crowd(8));
    a.f2.kmod.grup = ['a'];
    run(a, 'grup', 0, 1);
    a.wt.grup = 99;
    run(a, 'grup', 0, 120);
    expect(a.hits.length).toBe(lvOf(F.cap, 0) + 2);
    expect(new Set(a.hits.map((h) => h.d)).size).toBe(1);
    const b = scene(IV, crowd(8));
    b.f2.kmod.grup = ['b'];
    run(b, 'grup', 0, 1);
    b.wt.grup = 99;
    run(b, 'grup', 0, 120);
    expect(b.fx.filter((f) => f.k === 'ring').length).toBe(1);
    const c = scene(IV, crowd(4));
    c.f2.kmod.grup = ['c'];
    run(c, 'grup', 0, 1);
    expect(c.en.some((e) => (e as { dsl?: number }).dsl === 0.4)).toBe(true);
  });
  it('diğer modlarda bugünkü zincir: aynı anda 3 kişi, tek şimşek', () => {
    for (const cfg of OTHERS) {
      const s = scene(cfg as Cfg, crowd(6));
      run(s, 'grup', 0, 1);
      expect(s.hits.map((h) => +(h.d / WD.grup.dmg[0]).toFixed(4))).toEqual([1, 1.15, 1.3225]);
      const b = s.fx.filter((f) => f.br?.kind === 'bolt');
      expect(b.length).toBe(1);
      expect(b[0].br!.pts!.length).toBe(4);
      run(s, 'grup', 0, 30);
      expect(s.hits.length).toBe(3);
    }
  });
});

describe('Kopyalar iz süren dublör (Mülakat Günü)', () => {
  const live = (s: Sc) => s.imgs.filter((o) => o.alive);
  const walk = (s: Sc) => () => (s.p.x += 1.2);
  it('kademe başına dublör, kahramanın yolunda gap0 + gap × k geride; durunca aralık korunur', () => {
    for (const i of [0, 1, 2]) {
      const s = scene(IV, []);
      run(s, 'kopya', i, 200, walk(s));
      const n = lvOf(S.n, i),
        want = Array.from({ length: n }, (_, k) => s.p.x - S.gap0 - S.gap * k);
      expect(live(s).length).toBe(n);
      live(s).forEach((o, k) => expect(Math.abs(o.x - want[k])).toBeLessThanOrEqual(1));
      run(s, 'kopya', i, 60); // durdu
      live(s).forEach((o, k) => expect(Math.abs(o.x - want[k])).toBeLessThanOrEqual(1));
    }
  });
  it('köşeyi dönen kahramanın yolundan gider (çapraz kesmez)', () => {
    const s = scene(IV, []);
    run(s, 'kopya', 2, 200, walk(s));
    const X = s.p.x;
    run(s, 'kopya', 2, 100, () => {
      s.p.y += 1.2;
      for (const o of live(s)) expect(o.y < 1.01 || Math.abs(o.x - X) <= 1).toBe(true);
    });
  });
  it('değdiğine `every` sn’de bir vurur; hasar silahın; RNG yok', () => {
    const e = foe(-S.gap0, 0),
      s = scene(IV, [e]);
    run(s, 'kopya', 0, Math.round(S.every * 60 * 4));
    expect(s.hits.length).toBeGreaterThanOrEqual(4);
    expect(s.hits.length).toBeLessThanOrEqual(5);
    expect(s.hits.every((h) => h.d === WD.kopya.dmg[0] * lvOf(S.mul, 0) && h.w === 'kopya')).toBe(true);
    expect(s.rng.next()).toBe(new Rng(7).next());
  });
  it('savurma ve yarıçap katı veride: sıradan düşman itilir, boss itilmez', () => {
    const sk = AIMS.skill as Record<string, unknown>;
    sk.kopya = { ...S, n: 1, push: 6, rMul: 2 };
    try {
      const x = -S.gap0 - lvOf(WD.kopya.r!, 0) * 1.6, // düz yarıçapın dışında, katlısının içinde
        e = foe(x, 0),
        b = foe(x, 4, { boss: true }),
        s = scene(IV, [e, b]);
      run(s, 'kopya', 0, 1);
      expect(s.hits.length).toBe(2);
      expect(e.x).toBeCloseTo(x - 6);
      expect(b.x).toBe(x);
    } finally {
      sk.kopya = S;
    }
  });
  it('atış durunca (etraf boş) ömrü bitince gider; Ajans kalıcı', () => {
    const s = scene(IV, []);
    run(s, 'kopya', 2, 1);
    expect(live(s).length).toBe(lvOf(S.n, 2));
    run(s, 'kopya', 2, Math.ceil(S.life * 60) + 2, () => (s.wt.kopya = 1));
    expect(live(s).length).toBe(0);
    const a = scene(IV, []);
    run(a, 'ajans', 0, 1);
    run(a, 'ajans', 0, 1200, () => (a.wt.ajans = 1));
    expect(live(a).length).toBe(lvOf(SE.n, 0));
    expect(a.imgs.length).toBe(lvOf(SE.n, 0)); // yeniden yaratılmaz
  });
  it('evrim: duran dublörler Ajans’a geçer (yenisi eklenir, eskisi kalır)', () => {
    const s = scene(IV, []);
    run(s, 'kopya', 2, 10);
    run(s, 'ajans', 0, 600);
    expect(live(s).length).toBe(lvOf(SE.n, 0));
    expect(s.imgs.length).toBe(lvOf(SE.n, 0));
  });
  it('dublör sayısı tavanlı (Çift Ajan + Adet); Paravan boss’u çeker, sıradanı çekmez', () => {
    const s = scene(IV, []);
    s.f2.kmod.kopya = ['c', 'd'];
    (s.p as { nAdd?: number }).nAdd = 5;
    run(s, 'kopya', 2, 5);
    expect(live(s).length).toBe(S.max);
    const boss = foe(-40, 0, { boss: true });
    expect(kopyaLure(G(s), boss as never)).not.toBeNull();
    expect(kopyaLure(G(s), foe(-40, 0) as never)).toBeNull();
    run(s, 'kopya', 2, 60 * 2 + 5, () => (s.wt.kopya = 1));
    expect(kopyaLure(G(s), boss as never)).toBeNull(); // `lure` sn doldu
  });
  it('Yakın Takip aralığı ve vuruş arasını kısaltır; Okuyunca İmha Et yenilenince de patlar', () => {
    const s = scene(IV, []);
    s.f2.kmod.kopya = ['a'];
    run(s, 'kopya', 0, 5);
    expect(live(s)[0].x).toBe(Math.round(-S.gap0 * S.closeGap));
    const b = scene(IV, [foe(-S.gap0, 0)]);
    b.f2.kmod.kopya = ['b'];
    run(b, 'kopya', 0, Math.ceil(WD.kopya.cd![0] * 60) + 3);
    const boom = b.hits.filter((h) => h.d === WD.kopya.dmg[0] * lvOf(S.mul, 0) * 3).length;
    expect(boom).toBeGreaterThan(0);
    expect(boom).toBeLessThanOrEqual(lvOf(S.n, 0)); // dublör başına bir patlama
  });
  it('diğer modlarda bugünkü kopya: kahramanın yanında belirir, yerinde durur, RNG kullanır', () => {
    for (const cfg of OTHERS) {
      const s = scene(cfg as Cfg, []);
      run(s, 'kopya', 0, 1);
      const a = new Rng(7).next();
      expect(live(s)[0].x).toBeCloseTo(Math.cos(a) * 34);
      expect(live(s)[0].y).toBeCloseTo(Math.sin(a) * 26);
      run(s, 'kopya', 0, 1);
      const x = live(s)[0].x;
      run(s, 'kopya', 0, 60, walk(s));
      expect(live(s)[0].x).toBe(x);
    }
  });
});
