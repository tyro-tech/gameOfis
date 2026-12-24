import { describe, expect, it, vi } from 'vitest';

vi.mock('./audio', () => ({ Audio: { sfx: vi.fn() } }));

import { WD } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { Rng } from './rng';
import { MODES, MODE_IDS } from './mode';
import {
  AIMS,
  aimFor,
  aimOf,
  boomOf,
  boomSpeed,
  boomStep,
  dirAngle,
  fanAngle,
  lobLand,
  isCone,
  validateAims,
  type AimBoomerang,
} from './aim-modes';
import { shotPose, syncProjectiles, updateShots, type Shot } from './projectiles';
import { weaponFn } from './weapons';

/**
 * Survivor "A — Nişan" (gap analizi §2.A): mod başına nişan profili. Saf hesap (profil seçimi, yelpaze, bumerang ve
 * yay yörüngesi) + silah tarafı (sahte sahne, `projectiles.test.ts` kalıbı): Mülakat Günü'nde Ataş baktığı yöne,
 * Kartvizit bumerang, Latte yay + buz; diğer modlarda ve profilde olmayan silahta bugünkü yol.
 */

const SKILL = AIMS.skill;
const IV = { mode: 'survivor', iv: true } as const;
const AUTO = { mode: 'survivor', iv: false } as const;
const BOOM = SKILL.kartvizit as AimBoomerang;
const GOLD = SKILL.altinkv as AimBoomerang;
/** Mermi atan desenler (`aimFire`); koni, karşı darbe ve seken tepsi silahın kendisinde (`sig-moves.test.ts`). */
const MISSILE = new Set(['facing', 'boomerang', 'lob']);

describe('nişan profili (modes.json aims)', () => {
  it('veri geçerli; yalnız Survivor skill, kalan modlar auto (boş profil)', () => {
    expect(validateAims(Object.keys(WD), (id) => WD[id].coneDeg)).toEqual([]);
    for (const id of MODE_IDS) expect(MODES[id].aim, id).toBe(id === 'survivor' ? 'skill' : 'auto');
    expect(Object.keys(aimOf('story'))).toEqual([]);
    expect(Object.keys(aimOf('overtime'))).toEqual([]);
  });
  it('kamera kuralı: mülakatsız Survivor (takvim motoru, bot gün satırları) Hikâye nişanında', () => {
    expect(aimFor({ mode: 'survivor', iv: true })).toBe(SKILL);
    expect(aimFor({ mode: 'survivor', iv: false })).toBe(AIMS.auto);
    expect(aimFor({ mode: 'survivor' })).toBe(AIMS.auto);
    expect(aimFor({ mode: 'overtime', iv: true })).toBe(AIMS.auto);
    expect(aimFor(undefined)).toBe(AIMS.auto);
  });
  it('Mülakat profili (Cenk 2026-12-18): Ataş yöne, Kartvizit/Altın Kartvizit bumerang; Latte/Venti güdümlü tek hedef (profilde yok); Lodos/Poyraz koni', () => {
    expect(
      Object.keys(SKILL)
        .filter((id) => MISSILE.has(SKILL[id].by))
        .sort(),
    ).toEqual(['altinkv', 'atas', 'kartvizit', 'zimba']); // S2 Zımba Teli: Ataş evrimi, baktığı yöne
    expect(SKILL.atas.by).toBe('facing');
    expect(BOOM.by).toBe('boomerang');
    expect(WD.altinkv.base).toBe('kartvizit');
    expect(GOLD.by).toBe('boomerang');
    expect(GOLD.range).toBeGreaterThan(BOOM.range);
  });
});

describe('koni nişanı (T26d Lodos/Poyraz, Cenk 2026-12-18: yalnız Survivor)', () => {
  it('yalnız Survivor profilinde; Hikâye, Fazla Mesai, mülakatsız Survivor ve cfg yokken kapalı', () => {
    for (const id of ['lodos', 'poyraz']) {
      expect(SKILL[id], id).toEqual({ by: 'cone' });
      expect(isCone(aimFor(IV), id), id).toBe(true);
      for (const cfg of [{ mode: 'story' }, { mode: 'overtime' }, AUTO, undefined] as const)
        expect(isCone(aimFor(cfg as never), id), `${id} ${JSON.stringify(cfg)}`).toBe(false);
    }
    expect(isCone(SKILL, 'atas')).toBe(false);
  });
  it('doğrulama: koni açısı silah verisinde > 0 olmalı', () => {
    expect(validateAims(Object.keys(WD), (id) => (id === 'poyraz' ? 0 : WD[id].coneDeg))).toEqual([
      'skill.poyraz: wd.json coneDeg > 0 değil',
    ]);
  });
});

describe('saf yörünge', () => {
  it('yelpaze ortada simetrik; bozuk bakış sağa', () => {
    expect(fanAngle(1, 0, 1, 0.3)).toBe(1);
    expect([0, 1, 2].map((k) => fanAngle(0, k, 3, 0.2))).toEqual([-0.2, 0, 0.2]);
    expect(dirAngle({ x: 0, y: 1 })).toBeCloseTo(Math.PI / 2);
    expect(dirAngle({ x: 0, y: 0 })).toBe(0);
    expect(dirAngle({ x: NaN, y: 1 })).toBe(0);
  });
  it('bumerang: bakış yönünde range px gider, yavaşlar, döner ve kahramana gelir', () => {
    const sh: Parameters<typeof boomStep>[0] = { x: 0, y: 0, bo: boomOf(BOOM, 0, 2) };
    let turned = 0,
      far = 0,
      steps = 0;
    for (; steps < 1000 && !sh.dead; steps++) {
      if (boomStep(sh, 0, 0, 1 / 60)) turned++;
      far = Math.max(far, sh.x);
      expect(Math.abs(sh.y)).toBeLessThan(1e-9);
    }
    expect(turned).toBe(1);
    expect(far).toBeCloseTo(BOOM.range, 0);
    expect(sh.dead).toBe(true);
    expect(steps / 60).toBeLessThan(BOOM.maxLife); // yakalandı, güvenlik süresinden önce
    expect(boomSpeed(sh.bo!, 0)).toBeCloseTo((2 * BOOM.range) / BOOM.out);
    expect(boomSpeed(sh.bo!, BOOM.out)).toBe(0);
  });
  it('bumerang dönüşte hareket eden kahramanı izler; dt büyük de olsa en uzak noktayı aşmaz', () => {
    const sh: Parameters<typeof boomStep>[0] = { x: 0, y: 0, bo: boomOf(BOOM, 0, 1) };
    boomStep(sh, 0, 0, 5);
    expect(sh.x).toBeCloseTo(BOOM.range);
    expect(sh.back).toBe(true);
    const s2: Parameters<typeof boomStep>[0] = { x: 0, y: 0, bo: boomOf(BOOM, Math.PI / 2, 1) };
    for (let k = 0; k < 400 && !s2.dead; k++) boomStep(s2, 200, 0, 1 / 60);
    expect(Math.hypot(s2.x - 200, s2.y)).toBeLessThanOrEqual(BOOM.catchR + 4);
  });
  it('delme hakkı yalnız refill açıkken taşınır; bozuk dt hiçbir şey yapmaz', () => {
    expect(boomOf(BOOM, 0, 3).pierce).toBe(BOOM.refill ? 3 : null);
    expect(boomOf({ ...BOOM, refill: false }, 0, 3).pierce).toBeNull();
    const sh = { x: 1, y: 2, bo: boomOf(BOOM, 0, 1) };
    expect(boomStep(sh, 0, 0, NaN)).toBe(false);
    expect(boomStep(sh, 0, 0, 0)).toBe(false);
    expect([sh.x, sh.y]).toEqual([1, 2]);
  });
  it('yay: iniş noktası bakış yönünde dist px', () => {
    const at = lobLand(10, 20, Math.PI, 95);
    expect(at.x).toBeCloseTo(-85);
    expect(at.y).toBeCloseTo(20);
  });
});

interface E {
  x: number;
  y: number;
  r: number;
  hp: number;
  dead?: boolean;
}
function scene(cfg: { mode: string; iv?: boolean } | undefined, en: E[], face = { dx: 1, dy: 0 }) {
  const d2 = (e: E, x: number, y: number) => (e.x - x) ** 2 + (e.y - y) ** 2;
  const sprite = () => {
    const spr = {
      setDepth: () => spr,
      setOrigin: () => spr,
      setScale: () => spr,
      setPosition: () => spr,
      setRotation: () => spr,
      setFlipX: () => spr,
      setFrame: () => spr,
      destroy: () => {},
      visible: true,
    };
    return spr;
  };
  const s = {
    cfg,
    p: { x: 0, y: 0, areaMul: 1, cdMul: 1, face: face.dx < 0 ? -1 : 1, ...face },
    rt: 10,
    fxUp: 1,
    wt: {} as Record<string, number>,
    f2: { mod: {} as Record<string, string>, kmod: {} as Record<string, string[]> },
    perks: {} as Record<string, number>,
    rng: new Rng(7),
    en,
    bosses: [] as E[],
    shots: [] as Shot[],
    posts: [] as unknown[],
    puddles: [] as { slow?: number; ice?: boolean; R: number }[],
    fx: [] as unknown[],
    hits: [] as { e: E; w: string }[],
    add: { sprite },
    attackAnim: () => {},
    addFx: (f: unknown) => s.fx.push(f),
    floatText: () => {},
    hit: (e: E, _d: number, _x: number, _y: number, w: string) => s.hits.push({ e, w }),
    query: (x: number, y: number, R: number, fn: (e: E) => void) => {
      for (const e of s.en) if (!e.dead && d2(e, x, y + 10) < (R + e.r) ** 2) fn(e);
    },
    bossNear: () => undefined,
    nearest: (x: number, y: number, n: number, maxD: number) =>
      s.en
        .filter((e) => !e.dead && d2(e, x, y) <= maxD * maxD)
        .sort((a, b) => d2(a, x, y) - d2(b, x, y))
        .slice(0, n),
  };
  return s;
}
const G = (s: unknown) => s as GameScene;

describe('silah tarafı (Mülakat Günü)', () => {
  it('Ataş: düşman arkada da olsa baktığı yöne atar; boş sahada da atar', () => {
    const behind = [{ x: -60, y: 0, r: 6, hp: 100 }];
    const s = scene(IV, behind, { dx: 0, dy: -1 });
    weaponFn('atas')!(G(s), 'atas', 2, 0.05);
    expect(s.shots.length).toBe(WD.atas.n![2]);
    for (const sh of s.shots) expect(sh.vy!).toBeLessThan(0); // yukarı
    expect(s.wt.atas).toBeCloseTo(WD.atas.cd![2]);
    const empty = scene(IV, []);
    weaponFn('atas')!(G(empty), 'atas', 0, 0.05);
    expect(empty.shots.length).toBe(1);
    expect(empty.shots[0].vx!).toBeGreaterThan(0);
  });
  it('auto (Hikâye, mülakatsız Survivor, cfg yok): Ataş bugünkü gibi en yakına, hedef yoksa atmaz', () => {
    for (const cfg of [{ mode: 'story' }, { mode: 'survivor', iv: false }, undefined]) {
      const s = scene(cfg, [{ x: -60, y: 0, r: 6, hp: 100 }], { dx: 0, dy: -1 });
      weaponFn('atas')!(G(s), 'atas', 0, 0.05);
      expect(s.shots[0].vx!).toBeLessThan(0); // arkadaki düşmana
      const e = scene(cfg, []);
      weaponFn('atas')!(G(e), 'atas', 0, 0.05);
      expect(e.shots.length).toBe(0);
      expect(e.wt.atas).toBe(0.12);
    }
  });
  it('Kartvizit: bakış yönünde yelpaze, gidişte ve dönüşte aynı düşmanı vurur, kahramanda biter', () => {
    // iki kartın yolu üstünde birer düşman (yelpaze ±fan/2; sahte sorgu y + 10)
    const foes = [-1, 1].map((k) => ({ x: 60, y: -2 + 60 * Math.tan((k * BOOM.fan) / 2), r: 6, hp: 1e9 }));
    const s = scene(IV, foes);
    weaponFn('kartvizit')!(G(s), 'kartvizit', 0, 0.05);
    expect(s.shots.length).toBe(WD.kartvizit.n![0]);
    for (const sh of s.shots) {
      expect(sh.bo).toBeTruthy();
      expect(sh.k).toBe('kv');
      expect(sh.vx!).toBeGreaterThan(0);
    }
    for (let k = 0; k < 400 && s.shots.length; k++) updateShots(G(s), 1 / 60);
    expect(s.shots.length).toBe(0);
    // iki kart, her biri gidişte + dönüşte (delme her bacakta yenilenir)
    for (const foe of foes) expect(s.hits.filter((h) => h.e === foe).length).toBe(2);
  });
  it('Kartvizit Hedefli Network (Tadil a, kendi nişanı) profili ezer: eski hedefli yol', () => {
    const s = scene(IV, [{ x: -60, y: 0, r: 6, hp: 100 }]);
    s.f2.mod.kartvizit = 'a';
    weaponFn('kartvizit')!(G(s), 'kartvizit', 0, 0.05);
    expect(s.shots.every((sh) => !sh.bo)).toBe(true);
  });
  it('Altın Kartvizit (evrim): baktığı yöne büyük bumerang, altın kart, sınırsız delme; diğer modlarda eski 360° ağ', () => {
    const s = scene(IV, [{ x: -60, y: 0, r: 6, hp: 100 }], { dx: 0, dy: 1 });
    weaponFn('altinkv')!(G(s), 'altinkv', 0, 0.05);
    expect(s.shots.length).toBe(WD.altinkv.n![0]);
    expect(s.shots.every((sh) => !!sh.bo && sh.k === 'altinkv' && sh.w === 'altinkv')).toBe(true);
    expect(s.shots.every((sh) => sh.pierce === WD.altinkv.pierce![0])).toBe(true);
    const ang = s.shots.map((sh) => Math.atan2(sh.vy!, sh.vx!));
    const mid = ang.reduce((a, b) => a + b, 0) / ang.length;
    expect(mid).toBeCloseTo(Math.PI / 2); // aşağı bakıyor: yelpaze aşağı
    let far = 0;
    for (let k = 0; k < 240 && s.shots.length; k++) {
      updateShots(G(s), 1 / 60);
      for (const sh of s.shots) far = Math.max(far, Math.hypot(sh.x, sh.y + 12));
    }
    expect(far).toBeGreaterThan(BOOM.range + 10);
    expect(far).toBeLessThanOrEqual(GOLD.range + 1);
    const o = scene(AUTO, [{ x: 60, y: 0, r: 6, hp: 100 }]);
    weaponFn('altinkv')!(G(o), 'altinkv', 0, 0.05);
    expect(o.shots.every((sh) => sh.boom && !sh.bo && sh.k === 'altinkv')).toBe(true);
  });
  it('Latte (Mülakat): baktığı yöne değil, en yakın düşmana kilitlenir; hedef yoksa atmaz', () => {
    const s = scene(IV, [{ x: 50, y: 0, r: 6, hp: 100 }], { dx: -1, dy: 0 });
    weaponFn('latte')!(G(s), 'latte', 0, 0.05);
    expect(s.shots.length).toBe(1);
    expect(s.shots[0].tx!).toBeGreaterThan(0);
    expect(s.shots[0].ah).toBeUndefined();
    const e = scene(IV, []);
    weaponFn('latte')!(G(e), 'latte', 0, 0.05);
    expect(e.shots.length).toBe(0);
  });
  it('Latte Tadil A Buzlu Zemin kendi birikintisini koyar; Sıra Beklemem (c) ve m4 kendi nişanında', () => {
    const a = scene(IV, [{ x: 40, y: 0, r: 6, hp: 100 }]);
    a.f2.mod.latte = 'a';
    weaponFn('latte')!(G(a), 'latte', 0, 0.05);
    expect(a.shots[0].pud?.R).toBe(WD.latte.mods!.a.fx!.puddleR);
    for (const m of ['c', 'd']) {
      const s = scene(IV, [{ x: 40, y: 0, r: 6, hp: 100 }]);
      s.f2.kmod.latte = [m];
      weaponFn('latte')!(G(s), 'latte', 1, 0.05);
      expect(
        s.shots.every((sh) => sh.ah === undefined),
        m,
      ).toBe(true);
    }
  });
  it('Venti (Mülakat): Latte gibi en yakına kilitlenir, baktığı yöne atmaz', () => {
    const s = scene(IV, [{ x: 60, y: 0, r: 6, hp: 100 }], { dx: -1, dy: 0 });
    weaponFn('venti')!(G(s), 'venti', 0, 0.05);
    expect(s.shots.length).toBeGreaterThan(0);
    expect(s.shots.every((sh) => sh.w === 'venti' && sh.tx! > 0 && sh.ah === undefined)).toBe(true);
  });
  it('Lodos/Poyraz (koni): kaçarken arkadaki düşmana esmez, baktığı yöne düz eser; önündekini vurur', () => {
    for (const id of ['lodos', 'poyraz']) {
      const behind = { x: -40, y: 0, r: 6, hp: 100 };
      const s = scene(IV, [behind], { dx: 1, dy: 0 });
      weaponFn(id)!(G(s), id, 0, 0.05);
      expect(s.hits.length, id).toBe(0);
      expect(s.fx.length, id).toBe(1); // boşa da olsa görünür
      expect(s.wt[id]).toBeCloseTo(WD[id].cd![0]);
      const ahead = { x: 50, y: 0, r: 6, hp: 100 };
      const a = scene(IV, [behind, ahead], { dx: 1, dy: 0 });
      weaponFn(id)!(G(a), id, 0, 0.05);
      expect(a.hits.map((h) => h.e)).toEqual([ahead]);
    }
  });
  it('Lodos/Poyraz Hikâye, Fazla Mesai, mülakatsız Survivor: en yakına (arkadaysa arkaya), hedef yoksa esmez', () => {
    for (const id of ['lodos', 'poyraz'])
      for (const cfg of [{ mode: 'story' }, { mode: 'overtime' }, AUTO, undefined]) {
        const behind = { x: -40, y: 0, r: 6, hp: 100 };
        const s = scene(cfg, [behind], { dx: 1, dy: 0 });
        weaponFn(id)!(G(s), id, 0, 0.05);
        expect(
          s.hits.map((h) => h.e),
          `${id} ${cfg?.mode}`,
        ).toEqual([behind]);
        const e = scene(cfg, [], { dx: 1, dy: 0 });
        weaponFn(id)!(G(e), id, 0, 0.05);
        expect(e.fx.length).toBe(0);
        expect(e.wt[id]).toBe(0.2);
      }
  });
  it('Lodos kurdelesi hasar hattıyla aynı açı, boy ve ende (Hikâye en yakına, Survivor konisi hedefe)', () => {
    const foe = { x: 30, y: -40, r: 6, hp: 1e9 };
    const st = scene({ mode: 'story' }, [foe]);
    weaponFn('lodos')!(G(st), 'lodos', 0, 0.05);
    const gale = (q: unknown) => q as { R: number; br: { kind: string; dir: number; w: number } };
    expect(gale(st.fx[0]).br.kind).toBe('gale');
    expect(gale(st.fx[0]).br.dir).toBeCloseTo(Math.atan2(-40, 30));
    expect(gale(st.fx[0]).R).toBe((WD.lodos.len as number[])[0] * st.p.areaMul);
    expect(gale(st.fx[0]).br.w).toBe((WD.lodos.w as number[])[0] * st.p.areaMul);
    const iv = scene(IV, [foe], { dx: 0.6, dy: -0.8 });
    weaponFn('lodos')!(G(iv), 'lodos', 0, 0.05);
    expect(gale(iv.fx[0]).br.dir).toBeCloseTo(Math.atan2(-0.8, 0.6));
  });
  it('profildeki silahlar her seviye ve Tadil dalında sonlu çizilir', () => {
    for (const id of Object.keys(SKILL).filter((w) => MISSILE.has(SKILL[w].by)))
      for (let i = 0; i < WD[id].dmg.length; i++)
        for (const br of [undefined, ...Object.keys(WD[WD[id].base ?? id].mods ?? {})]) {
          const s = scene(IV, [{ x: 30, y: 30, r: 6, hp: 1e9 }], { dx: 0.6, dy: 0.8 });
          if (br) s.f2.kmod[WD[id].base ?? id] = [br];
          weaponFn(id)!(G(s), id, i, 0.05);
          expect(s.shots.length, `${id} ${i} ${br}`).toBeGreaterThan(0);
          for (let k = 0; k < 200 && s.shots.length; k++) {
            updateShots(G(s), 1 / 60);
            syncProjectiles(G(s));
            for (const sh of s.shots) {
              const q = shotPose(sh, s.p.x);
              expect(Number.isFinite(q.x) && Number.isFinite(q.y), `${id} ${i} ${br}`).toBe(true);
            }
          }
          expect(s.shots.length, `${id} ${i} ${br}: mermi kalmadı`).toBe(0);
        }
  });
});
