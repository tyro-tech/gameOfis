import { describe, expect, it, vi } from 'vitest';

vi.mock('./audio', () => ({ Audio: { sfx: vi.fn() } }));

import atlas from '../../public/assets/sprites.json';
import { PERSONA, WD } from '../data';
import type { GameScene } from '../scenes/GameScene';
import { KITS } from './kits';
import { Rng } from './rng';
import {
  addPost,
  isArc,
  postPx,
  HAND_T,
  shotPose,
  shotPx,
  popPx,
  codePool,
  syncProjectiles,
  updatePosts,
  updateShots,
  type Post,
  type Shot,
} from './projectiles';
import { PXFX_FRAMES, PXFX_TEX, pxFrame } from '../art/pxfx';
import projSrc from './projectiles.ts?raw';
import { weaponFn } from './weapons';

/**
 * H1 (Cenk 2026-12-08): Pınar "Sıra Beklemem" (Latte Tadil c, `line`) terfisinden sonra bardak görünmez oldu: atış
 * pozu ve isabet vardı, uçuş yoktu. Kök neden: çizim (`syncProjectiles`) her latte'ye kavis formülünü uyguluyordu;
 * düz latte'de `t`/`T` yok → sprite konumu NaN. Bu dosya her mermi atan silah (evrimler dahil) × her seviye × her
 * Tadil dalı (tekli ve ikili) için: kare atlasta, çizim pozu sonlu, sprite ekranda bir konumda.
 */

const FRAMES = new Set(Object.keys((atlas as { frames: Record<string, unknown> }).frames));
/** `Shot.k` birliğinin tamamı: her türün atlas karesi `<k>_0` olmalı */
const KINDS: Shot['k'][] = ['latte', 'atas', 'kv', 'altinkv', 'hbub', 'gul'];
/** mermi (`addShot`) atan temel silahlar (systems/weapons.ts) */
const SHOOTERS = ['latte', 'hallederiz', 'atas', 'kartvizit', 'gul'];

interface E {
  x: number;
  y: number;
  r: number;
  hp: number;
  dead?: boolean;
  boss?: boolean;
}

/** Phaser'sız sprite: son çizim durumu (`frame` kare adı, `key` doku) */
function fakeSprite(key: string, frame: string) {
  const spr = {
    key,
    frame,
    x: 0,
    y: 0,
    rot: 0,
    flip: false,
    scaleX: 1,
    visible: true,
    alpha: 1,
    setDepth: () => spr,
    setOrigin: () => spr,
    setScale: (k: number) => ((spr.scaleX = k), spr),
    setPosition: (x: number, y: number) => ((spr.x = x), (spr.y = y), spr),
    setRotation: (r: number) => ((spr.rot = r), spr),
    setFlipX: (f: boolean) => ((spr.flip = f), spr),
    setFrame: (f: string) => ((spr.frame = f), spr),
    destroy: () => {},
  };
  return spr;
}
type FakeSprite = ReturnType<typeof fakeSprite>;

function scene(kmod: Record<string, string[]> = {}) {
  const d2 = (e: E, x: number, y: number) => (e.x - x) ** 2 + (e.y - y) ** 2;
  // halka: her yönde hedef (kalabalık seçimi ve sıçrama da bir aday bulsun)
  const en: E[] = [];
  for (let k = 0; k < 10; k++)
    en.push({ x: Math.cos(k * 0.63) * (50 + k * 6), y: Math.sin(k * 0.63) * (50 + k * 6), r: 6, hp: 1e9 });
  const s = {
    p: { x: 0, y: 0, areaMul: 1, cdMul: 1, face: 1 },
    rt: 10,
    fxUp: 2,
    wt: {} as Record<string, number>,
    f2: { mod: {}, kmod },
    perks: {} as Record<string, number>,
    rng: new Rng(7),
    en,
    bosses: [] as E[],
    shots: [] as Shot[],
    posts: [] as unknown[],
    puddles: [] as unknown[],
    fx: [] as unknown[],
    add: { sprite: (_x: number, _y: number, key: string, frame: string) => fakeSprite(key, frame) },
    attackAnim: () => {},
    addFx: (f: unknown) => s.fx.push(f),
    floatText: () => {},
    hit: () => {},
    query: (x: number, y: number, R: number, fn: (e: E) => void) => {
      for (const e of s.en) if (d2(e, x, y + 10) < (R + e.r) ** 2) fn(e);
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

/** Tadil yapılandırmaları: dalsız, her dal tek başına, her ikili (imza değiştirici en çok 2) */
function modSets(base: string): string[][] {
  const brs = Object.keys(WD[base]?.mods ?? {});
  const out: string[][] = [[]];
  for (const a of brs) out.push([a]);
  for (let i = 0; i < brs.length; i++) for (let j = i + 1; j < brs.length; j++) out.push([brs[i], brs[j]]);
  return out;
}

const levels = (id: string) => Math.max(1, (WD[id].dmg as number[] | undefined)?.length ?? 1);

/** Her mermi: atlas karesi var, görünür, çizim pozu ve sprite konumu sonlu. */
function checkShots(s: ReturnType<typeof scene>, tag: string) {
  syncProjectiles(s as unknown as GameScene);
  for (const sh of s.shots) {
    const spr = sh.spr as unknown as FakeSprite,
      q = shotPose(sh, s.p.x);
    const px = shotPx(sh);
    if (px) {
      // T3: latte/Venti bardağı PixelLab dokusunda, döngü karesi
      expect(spr.key, tag).toBe(PXFX_TEX);
      expect(PXFX_FRAMES, `${tag}: kare ${spr.frame}`).toContain(spr.frame);
      expect(spr.frame.startsWith(`${px}_`), tag).toBe(true);
      // Cenk 2026-12-13 "kötü gözüküyor": PixelLab karesi karakterlerle aynı ölçekte, fxUp (burada 2) yok
      expect(spr.scaleX, `${tag}: ölçek`).toBe(1);
    } else {
      expect(FRAMES.has(spr.frame), `${tag}: kare ${spr.frame}`).toBe(true);
      expect(spr.frame, tag).toBe(`${sh.k}_0`);
    }
    expect(spr.visible && spr.alpha > 0, `${tag}: görünür`).toBe(true);
    for (const v of [q.x, q.y, q.rot, spr.x, spr.y, spr.rot])
      expect(Number.isFinite(v), `${tag}: ${sh.k}${sh.line ? ' (düz)' : ''} poz ${JSON.stringify(q)}`).toBe(
        true,
      );
  }
}

describe('mermi çizimi (H1: terfiden sonra görünmez latte)', () => {
  it('her mermi türünün atlas karesi var', () => {
    for (const k of KINDS) expect(FRAMES.has(`${k}_0`), k).toBe(true);
  });

  it('T3 + T9b: latte/Venti, kartvizit/Altın, Hallederiz/Hallettik PixelLab; ataş ve gül atlas', () => {
    expect(shotPx({ k: 'latte', w: 'latte' })).toBe('latte_proj');
    expect(shotPx({ k: 'latte', w: 'venti' })).toBe('venti_proj');
    expect(shotPx({ k: 'kv', w: 'kartvizit' })).toBe('kv_proj');
    expect(shotPx({ k: 'altinkv', w: 'altinkv' })).toBe('altinkv_proj');
    expect(shotPx({ k: 'hbub', w: 'hallederiz' })).toBe('hbub_proj');
    expect(shotPx({ k: 'hbub', w: 'hallettik' })).toBe('hallettik_proj');
    expect(popPx('hallederiz')).toBe('hbub_pop');
    expect(popPx('hallettik')).toBe('hallettik_pop');
    for (const k of ['atas', 'gul'] as const) expect(shotPx({ k, w: k }), k).toBeNull();
  });
  it('T9b: kod çukuru yalnız Legacy/Monolit (buzlu zemin ve kâğıt yığını eski çizimde)', () => {
    expect(codePool({ w: 'legacy' })).toBe(true);
    expect(codePool({ w: 'monolit' })).toBe(true);
    expect(codePool({})).toBe(true);
    expect(codePool({ w: 'latte', ice: true })).toBe(false);
    expect(codePool({ w: 'faks', paper: true })).toBe(false);
  });

  it('T3: post logolu kutu değil (lipost_0 kalktı: marka riski), yazısız kart; viral çocuğu mini kart', () => {
    expect(projSrc).not.toContain("'lipost_0'");
    expect(postPx({})).toBe('post_proj');
    expect(postPx({ mini: true })).toBe('viral_card_mini');
    const s = scene(),
      G = s as unknown as GameScene;
    addPost(G, { x: 0, y: 0, t: 0, T: 0.5, R: 44, dmg: 1, viral: true, id: 'viral' });
    const first = s.posts[0] as Post;
    expect((first.spr as unknown as FakeSprite).key).toBe(PXFX_TEX);
    expect((first.spr as unknown as FakeSprite).frame).toBe(pxFrame('post_proj', 0));
    updatePosts(G, 0.49);
    updatePosts(G, 0.02); // çocuklar aynı adımda da ilerler: kısa adımla patlamadan yakala
    const kids = s.posts as Post[];
    expect(kids.length).toBe(3);
    syncProjectiles(G);
    for (const q of kids) {
      expect(q.mini).toBe(true);
      expect((q.spr as unknown as FakeSprite).scaleX, 'mini kart ölçeği').toBe(1);
      expect((q.spr as unknown as FakeSprite).frame).toBe(pxFrame('viral_card_mini', 0));
    }
    // patlama: viral_split efekti karakter ölçeğinde (×1, alan 44 olsa da büyütme yok); eski mavi halka yok (çift
    // halka olmasın, Cenk 2026-12-13)
    const fx = s.fx as { k: string; px?: string; sc?: number; layer?: string }[];
    expect(fx.find((f) => f.k === 'px')).toMatchObject({ px: 'viral_split', sc: 1, layer: 'top', feet: 0 });
    expect(fx.some((f) => f.k === 'ring')).toBe(false);
    updatePosts(G, 0.4);
    expect(fx.filter((f) => f.px === 'post_hit').length).toBe(3); // çocuklar normal patlar
    expect(fx.some((f) => f.k === 'ring')).toBe(false);
    expect(fx.every((f) => f.k !== 'px' || f.sc === 1)).toBe(true);
  });

  it('her kahramanın başlangıç ve imza silahı mermi atıyorsa listede', () => {
    for (const [h, P] of Object.entries(PERSONA)) {
      const kit = KITS.kit[h as keyof typeof KITS.kit];
      for (const id of [P.start, kit?.imza].filter(Boolean) as string[]) {
        const b = WD[id]?.base ?? id;
        if (['latte', 'hallederiz', 'atas', 'kartvizit', 'gul'].includes(b)) expect(SHOOTERS, h).toContain(b);
      }
    }
  });

  const ids = Object.keys(WD).filter((id) => SHOOTERS.includes(WD[id].base ?? id));
  it('mermi atan silahların hepsi (evrimler dahil) tarandı', () => {
    for (const b of SHOOTERS) expect(ids, b).toContain(b);
    expect(ids).toEqual(expect.arrayContaining(['venti', 'altinkv', 'hallettik', 'buket']));
  });

  for (const id of ids)
    it(`${id}: her seviye × her Tadil dalı uçuş boyunca çizilir`, () => {
      const base = WD[id].base ?? id,
        fn = weaponFn(id)!;
      for (let i = 0; i < levels(id); i++)
        for (const ms of modSets(base)) {
          const s = scene(ms.length ? { [base]: ms } : {}),
            tag = `${id} sv${i + 1} [${ms.join(',') || '-'}]`;
          fn(s as unknown as GameScene, id, i, 0.05);
          expect(s.shots.length, `${tag}: mermi`).toBeGreaterThan(0);
          checkShots(s, tag);
          // uçuş boyunca (iniş, sıçrayan ikinci bardak, dönen kart dahil)
          for (let k = 0; k < 40 && s.shots.length; k++) {
            updateShots(s as unknown as GameScene, 0.05);
            checkShots(s, `${tag} t${k}`);
          }
        }
    });

  it('Sıra Beklemem (Latte c): düz bardak hat boyunca ilerler, kavis yok', () => {
    const s = scene({ latte: ['c'] });
    weaponFn('latte')!(s as unknown as GameScene, 'latte', 4, 0.05);
    const sh = s.shots[0];
    expect(sh.line).toBe(true);
    expect(isArc(sh)).toBe(false);
    syncProjectiles(s as unknown as GameScene);
    const spr = sh.spr as unknown as FakeSprite,
      x0 = spr.x,
      y0 = spr.y;
    expect([x0, y0]).toEqual([Math.round(sh.x), Math.round(sh.y)]);
    updateShots(s as unknown as GameScene, 0.1);
    syncProjectiles(s as unknown as GameScene);
    expect(Math.hypot(spr.x - x0, spr.y - y0)).toBeGreaterThan(15); // 230 px/sn × 0,1 sn
  });

  it("kavisli latte: oyuncunun anlık x'inden hedefe, ortada 18 px yukarıda", () => {
    const sh = { k: 'latte', x: 0, y: 0, sy: 0, tx: 100, ty: 0, t: 0.5, T: 1 } as Shot;
    expect(shotPose(sh, 0)).toMatchObject({ x: 50, y: -18 });
    expect(shotPose(sh, 20)).toMatchObject({ x: 60, y: -18 });
    expect(shotPose({ ...sh, sx: 40 } as Shot, 0)).toMatchObject({ x: 70 }); // sıçrayan bardak: inişten çıkar
  });
});

describe('gül elden çıkar (yalnız çizim)', () => {
  const at = (life: number, hand?: [number, number]) =>
    shotPose({ k: 'gul', x: 10, y: 20, life, L: 1, rot: 0, hand } as unknown as Shot, 0);
  it('doğarken bakılan yöndeki elde ve dik; HAND_T sonra gerçek yolunda', () => {
    expect(at(1, [-16, -4])).toEqual({ x: -6, y: 16, rot: 0, flip: false });
    expect(at(1 - HAND_T / 2, [16, -4])).toMatchObject({ x: 18, y: 18 });
    expect(at(1 - HAND_T, [16, -4])).toMatchObject({ x: 10, y: 20 });
    expect(at(1)).toMatchObject({ x: 10, y: 20 });
  });
});
