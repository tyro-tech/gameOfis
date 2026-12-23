import { describe, expect, it, vi } from 'vitest';

vi.mock('./audio', () => ({ Audio: { sfx: vi.fn() } }));

import { WD } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { Rng } from './rng';
import { AIMS, aimFor, lvOf, ownPath, validateAims, type AimBounce, type AimCounter } from './aim-modes';
import {
  bounceStep,
  flightLen,
  flingStep,
  launchVel,
  reflectOff,
  trayAngles,
  viewBox,
  type Tray,
} from './sig-moves';
import { weaponFn } from './weapons';

/**
 * İmza silahı ilk dalga (Cenk 2026-12-18 "Önce Timur + Murat"): saf desen hesabı (`sig-moves.ts`) + silah tarafı
 * (`sig-fire.ts`, sahte sahne): Mülakat Günü'nde Avuç İçi karşı darbe (fırlayan düşman mermi), Tepsi Turu seken tepsi;
 * Hikâye / Fazla Mesai / mülakatsız Survivor'da bugünkü yol.
 */

const IV = { mode: 'survivor', iv: true } as const;
const OTHERS = [{ mode: 'story' }, { mode: 'overtime' }, { mode: 'survivor', iv: false }, undefined] as const;
const C = AIMS.skill.avuc as AimCounter;
const CE = AIMS.skill.tekders as AimCounter;
const B = AIMS.skill.tepsitur as AimBounce;
const BE = AIMS.skill.cayocagi as AimBounce;

describe('veri (modes.json aims)', () => {
  it('Timur ve Murat imzaları + evrimleri yalnız Survivor skill profilinde; diğer modlarda yok', () => {
    expect([C.by, CE.by, B.by, BE.by]).toEqual(['counter', 'counter', 'bounce', 'bounce']);
    expect(WD.tekders.base).toBe('avuc');
    expect(WD.cayocagi.base).toBe('tepsitur');
    for (const id of ['avuc', 'tekders', 'tepsitur', 'cayocagi']) {
      expect(ownPath(aimFor(IV)[id]), id).toBe(true);
      for (const cfg of OTHERS)
        expect(aimFor(cfg as never)[id], `${id} ${JSON.stringify(cfg)}`).toBeUndefined();
    }
    expect(CE.chain).toBeGreaterThan(0); // evrim: fırlayan düşman çarptığını da fırlatır
    expect(C.chain).toBe(0);
    expect(lvOf(BE.n, 0)).toBeGreaterThan(lvOf(B.n, 9)); // evrim en yüksek kademeden çok tepsi
  });
  it('doğrulama: sayılar pozitif, n tam sayı kademe dizisi, chain ≥ 0 tam sayı', () => {
    expect(validateAims(Object.keys(WD), (id) => WD[id].coneDeg)).toEqual([]);
    const sk = AIMS.skill as Record<string, unknown>,
      keep = { ...sk };
    try {
      sk.avuc = { ...C, reach: 0, chain: -1 };
      sk.tepsitur = { ...B, n: [1, 1.5], spd: [] };
      expect(validateAims(Object.keys(WD))).toEqual([
        'skill.avuc.reach > 0 değil',
        'skill.avuc.chain ≥ 0 tam sayı değil',
        'skill.tepsitur.n kademe dizisi geçersiz',
        'skill.tepsitur.spd kademe dizisi geçersiz',
      ]);
    } finally {
      Object.assign(sk, keep);
    }
  });
});

describe('saf desen (sig-moves)', () => {
  it('fırlatma yönü birim × hız; bozuk vektör sağa', () => {
    const v = launchVel(3, 4, 100);
    expect(v.vx).toBeCloseTo(60);
    expect(v.vy).toBeCloseTo(80);
    expect(launchVel(0, 0, 50)).toEqual({ vx: 50, vy: 0 });
    expect(launchVel(NaN, 1, 50)).toEqual({ vx: 50, vy: 0 });
  });
  it('uçuş: toplam yol v0·T/2, adım boyu ne olursa; T anında biter', () => {
    for (const dt of [1 / 60, 1 / 30, 0.13, 5]) {
      const f = { vx: C.spd, vy: 0, t: 0, T: C.fly };
      let x = 0,
        done = false,
        n = 0;
      for (; !done && n < 1000; n++) {
        const st = flingStep(f, dt);
        expect(st.dx).toBeGreaterThanOrEqual(0); // geri dönmez
        x += st.dx;
        done = st.done;
      }
      expect(x, `dt ${dt}`).toBeCloseTo(flightLen(C.spd, C.fly), 6);
      expect(n).toBe(Math.ceil(C.fly / dt - 1e-9));
    }
    const bad = { vx: 1, vy: 0, t: 0, T: 0 };
    expect(flingStep(bad, 0.1)).toEqual({ dx: 0, dy: 0, done: true });
    const f = { vx: 1, vy: 0, t: 0, T: 1 };
    expect(flingStep(f, NaN)).toEqual({ dx: 0, dy: 0, done: false });
  });
  it('tepsi kutunun dört kenarından seker, hız büyüklüğü korunur', () => {
    const box = viewBox(0, 0, 200, 100, 10); // x ±90, y ±40
    expect(box).toEqual({ x0: -90, y0: -40, x1: 90, y1: 40 });
    const t: Tray = { x: 0, y: 0, vx: 170, vy: 90 },
      sp = Math.hypot(t.vx, t.vy),
      walls = new Set<string>();
    for (let k = 0; k < 600; k++) {
      const vx = t.vx,
        vy = t.vy;
      if (bounceStep(t, box, 1 / 60)) {
        if (vx > 0 && t.vx < 0) walls.add('sağ');
        if (vx < 0 && t.vx > 0) walls.add('sol');
        if (vy > 0 && t.vy < 0) walls.add('alt');
        if (vy < 0 && t.vy > 0) walls.add('üst');
      }
      expect(t.x).toBeGreaterThanOrEqual(box.x0);
      expect(t.x).toBeLessThanOrEqual(box.x1);
      expect(t.y).toBeGreaterThanOrEqual(box.y0);
      expect(t.y).toBeLessThanOrEqual(box.y1);
      expect(Math.hypot(t.vx, t.vy)).toBeCloseTo(sp);
    }
    expect([...walls].sort()).toEqual(['alt', 'sağ', 'sol', 'üst']);
  });
  it('kutu kayınca (oyuncu yürüdü) dışarıdaki tepsi kenara çekilir, içeri döner; bozuk konum ortaya', () => {
    const box = viewBox(500, 0, 200, 100, 0),
      t: Tray = { x: 0, y: 0, vx: -50, vy: 0 };
    expect(bounceStep(t, box, 1 / 60)).toBe(true);
    expect(t.x).toBe(400);
    expect(t.vx).toBe(50);
    const n: Tray = { x: NaN, y: 3, vx: 1, vy: 1 };
    bounceStep(n, box, 1 / 60);
    expect([n.x, n.y]).toEqual([500, 0]);
  });
  it('düşmandan seker yalnız ona doğru gidiyorsa; hız büyüklüğü aynı', () => {
    const t: Tray = { x: -5, y: 0, vx: 100, vy: 30 };
    expect(reflectOff(t, 0, 0)).toBe(true);
    expect(t.vx).toBeCloseTo(-100);
    expect(t.vy).toBeCloseTo(30);
    expect(reflectOff(t, 0, 0)).toBe(false); // artık uzaklaşıyor
    expect(trayAngles(3, 0).map((a) => +a.toFixed(4))).toEqual([0, 2.0944, 4.1888]);
    expect(trayAngles(0, 1)).toEqual([]);
  });
});

interface E {
  x: number;
  y: number;
  r: number;
  hp: number;
  boss: boolean;
  stun: number;
  kbx: number;
  kby: number;
  flash: number;
  pt?: number;
  dead?: boolean;
  seg?: boolean;
}
const foe = (x: number, y: number, o: Partial<E> = {}): E => ({
  x,
  y,
  r: 6,
  hp: 1e9,
  boss: false,
  stun: 0,
  kbx: 0,
  kby: 0,
  flash: 0,
  ...o,
});
function scene(cfg: { mode: string; iv?: boolean } | undefined, en: E[]) {
  const d2 = (e: E, x: number, y: number) => (e.x - x) ** 2 + (e.y - y) ** 2;
  const s = {
    cfg,
    p: { x: 0, y: 0, areaMul: 1, cdMul: 1, face: 1, dx: 1, dy: 0, moving: true },
    rt: 10,
    wt: {} as Record<string, number>,
    f2: { mod: {} as Record<string, string>, kmod: {} as Record<string, string[]> },
    perks: {} as Record<string, number>,
    rng: new Rng(7),
    en,
    bosses: [] as E[],
    orbit: [] as { x: number; y: number; px?: string }[],
    fx: [] as { k: string }[],
    hits: [] as { e: E; d: number; w: string }[],
    attackAnim: () => {},
    addFx: (f: { k: string }) => s.fx.push(f),
    floatText: () => {},
    view: () => ({ w: 300, h: 600, edge: 40 }),
    hit: (e: E, d: number, _x: number, _y: number, w: string) => {
      s.hits.push({ e, d, w });
      e.flash = 0.08;
    },
    // GameScene.query: gövde merkezi y − 6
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
const G = (s: unknown) => s as GameScene;
/** Silah döngüsü (GameScene.step): bekleme düşer, silah çağrılır. */
function run(s: ReturnType<typeof scene>, id: string, i: number, steps: number, dt = 1 / 60) {
  for (let k = 0; k < steps; k++) {
    s.wt[id] = (s.wt[id] ?? 0) - dt;
    s.orbit.length = 0;
    for (const e of s.en) if (e.stun > 0) e.stun -= dt;
    weaponFn(id)!(G(s), id, i, dt);
  }
}

describe('Avuç İçi karşı darbe (Mülakat Günü)', () => {
  it('değen düşman geri fırlar, uçarken yolundakine vurur; RNG tüketmez', () => {
    const t = foe(20, 0),
      a = foe(60, 0),
      b = foe(-40, 0);
    const s = scene(IV, [t, a, b]);
    run(s, 'avuc', 0, 1);
    expect(s.hits.map((h) => h.e)).toEqual([t]);
    expect(t.stun).toBeGreaterThan(0); // uçarken kendi yürümez, temas etmez
    expect(s.wt.avuc).toBeCloseTo(WD.avuc.cd![0]);
    run(s, 'avuc', 0, Math.ceil(C.fly * 60) + 2);
    expect(t.x).toBeCloseTo(20 + flightLen(C.spd, C.fly), 0);
    expect(t.y).toBe(0);
    expect(s.hits.filter((h) => h.e === a).length).toBe(1); // yolundaki bir kez
    expect(s.hits.find((h) => h.e === a)!.w).toBe('avuc'); // hasar silahın (karne, banDmg)
    expect(s.hits.find((h) => h.e === a)!.d).toBeCloseTo(WD.avuc.dmg[0] * C.ratio);
    expect(s.hits.some((h) => h.e === b)).toBe(false); // arkadaki değmedi
    expect(s.rng.next()).toBe(new Rng(7).next());
  });
  it('delme sınırı: en çok pierce kişiye çarpar', () => {
    const t = foe(20, 0),
      // sıçrama yarıçapının dışında (Avuç İçi r 18 + düşman 6): yalnız uçan düşman çarpar
      row = Array.from({ length: C.pierce + 3 }, (_, k) => foe(50 + k * 6, 0));
    const s = scene(IV, [t, ...row]);
    run(s, 'avuc', 0, 60);
    expect(new Set(s.hits.filter((h) => h.e !== t).map((h) => h.e)).size).toBe(C.pierce);
  });
  it('bugünkü sıçrama korunur: hedef çevresine splash × hasar, kısa sersem', () => {
    const t = foe(20, 0),
      n = foe(20, 14);
    const s = scene(IV, [t, n]);
    run(s, 'avuc', 0, 1);
    const h = s.hits.find((x) => x.e === n)!;
    expect(h.d).toBeCloseTo(WD.avuc.dmg[0] * C.splash);
    expect(n.stun).toBeGreaterThan(0);
  });
  it('boss fırlamaz (yalnız darbe); kimse değmiyorsa kısa yoklama', () => {
    const boss = foe(25, 0, { boss: true });
    const s = scene(IV, [boss]);
    run(s, 'avuc', 0, 40);
    expect(boss.x).toBe(25);
    expect(boss.stun).toBe(0);
    expect(s.hits[0].e).toBe(boss);
    const far = scene(IV, [foe(C.reach + 30, 0)]);
    run(far, 'avuc', 0, 1);
    expect(far.hits.length).toBe(0);
    expect(far.wt.avuc).toBeCloseTo(0.1);
  });
  it('ölen uçan düşman bırakılır (çökmez, taşımaz)', () => {
    const t = foe(20, 0);
    const s = scene(IV, [t]);
    run(s, 'avuc', 0, 1);
    t.dead = true;
    const x = t.x;
    run(s, 'avuc', 0, 10);
    expect(t.x).toBe(x);
  });
  it('Tek Ders: fırlayan düşman çarptığını da fırlatır (zincir)', () => {
    const t = foe(20, 0),
      a = foe(60, 0);
    const s = scene(IV, [t, a]);
    run(s, 'tekders', 0, 1);
    run(s, 'tekders', 0, 30);
    expect(a.x).toBeGreaterThan(80); // kendisi de uçtu
  });
  it('diğer modlarda bugünkü Avuç İçi: fırlatma yok, menzil 130, fırça vuruşu sıçrama yarıçapında', () => {
    for (const cfg of OTHERS) {
      const t = foe(100, 0);
      const s = scene(cfg as never, [t]);
      run(s, 'avuc', 0, 30);
      expect(t.x, JSON.stringify(cfg)).toBe(100);
      expect(s.hits[0].e).toBe(t);
      expect(s.fx[0]).toMatchObject({ k: 'brush', R: lvOf(WD.avuc.r as number[], 0), br: { kind: 'hit' } });
    }
  });
});

describe('Tepsi Turu seken tepsi (Mülakat Günü)', () => {
  it('kademe başına tepsi sayısı; görüş kutusunda kalır; yörünge çizimi tepsi karesiyle', () => {
    for (let i = 0; i < WD.tepsitur.dmg.length; i++) {
      const s = scene(IV, []);
      run(s, 'tepsitur', i, 1);
      expect(s.orbit.length).toBe(lvOf(B.n, i));
      for (let k = 0; k < 900; k++) {
        run(s, 'tepsitur', i, 1);
        for (const o of s.orbit) {
          expect(Math.abs(o.x)).toBeLessThanOrEqual(150 - B.edge + 1e-9);
          expect(Math.abs(o.y + 10)).toBeLessThanOrEqual(300 - B.edge + 1e-9);
          expect(o.px).toBe('cayocagi_tray');
        }
      }
    }
  });
  it('değdiği düşmana vurur, ondan seker; aynı düşmana hitCd aralıkla', () => {
    // ilk tepsi açısı −45°: (d, −d − 10) üstünde bir düşman
    const e = foe(30, -34);
    const s = scene(IV, [e]);
    let firstHit = -1;
    for (let k = 0; k < 120 && firstHit < 0; k++) {
      run(s, 'tepsitur', 0, 1);
      if (s.hits.length) firstHit = k;
    }
    expect(firstHit).toBeGreaterThanOrEqual(0);
    expect(s.hits[0].w).toBe('tepsitur');
    expect(e.pt).toBeCloseTo(s.rt + B.hitCd);
    const o = s.orbit[0];
    run(s, 'tepsitur', 0, 6);
    // sekti: düşmandan uzaklaşıyor
    expect(Math.hypot(s.orbit[0].x - e.x, s.orbit[0].y - (e.y - 6))).toBeGreaterThan(
      Math.hypot(o.x - e.x, o.y - (e.y - 6)),
    );
  });
  it('düşmandan düşmana: değdiğinden sonra seek içindeki sıradakine döner, ona da vurur', () => {
    const e = foe(30, -34),
      b = foe(-30, -34);
    const s = scene(IV, [e, b]);
    for (let k = 0; k < 240 && !s.hits.some((h) => h.e === b); k++) run(s, 'tepsitur', 0, 1);
    const first = s.hits.findIndex((h) => h.e === e),
      second = s.hits.findIndex((h) => h.e === b);
    expect(first).toBeGreaterThanOrEqual(0);
    expect(second).toBeGreaterThan(first);
  });
  it('Çay Ocağı daha çok tepsi; diğer modlarda bugünkü yörünge (bardak, iz)', () => {
    const s = scene(IV, []);
    run(s, 'cayocagi', 0, 1);
    expect(s.orbit.length).toBe(lvOf(BE.n, 0));
    for (const cfg of OTHERS) {
      const o = scene(cfg as never, []);
      run(o, 'tepsitur', 0, 1);
      expect(o.orbit.length).toBe(WD.tepsitur.n![0]);
      expect((o.orbit[0] as { tr?: unknown }).tr).toBeDefined();
    }
  });
});
