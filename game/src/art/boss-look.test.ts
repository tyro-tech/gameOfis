import { describe, expect, it, vi } from 'vitest';
import { BOSS_ATK, ED } from '../data';
import { attacksOf } from '../systems/boss-attacks';
import type { Enemy } from '../scenes/GameScene';
import { hasLook, poseBoss, type LookCtx } from './boss-look';
import { kilitLive } from './kilitcioglu-art';

/** Sahte sprite: son kare + oynayan animasyon. */
function boss(type: string, over: object = {}) {
  const spr = {
    texture: { key: `boss_${ED[type].spr}` },
    frame: { name: `${ED[type].spr}_0` },
    anims: { isPlaying: true, currentAnim: { key: ED[type].spr }, currentFrame: { index: 1 }, stop: vi.fn() },
    setFrame(f: string) {
      spr.frame.name = f;
      spr.anims.isPlaying = false;
    },
    play(a: string | { key: string }) {
      spr.anims.currentAnim = { key: typeof a === 'string' ? a : a.key };
      spr.anims.isPlaying = true;
    },
  };
  return { type, spr, atk: { t: {}, zone: {} }, ...over } as unknown as Enemy & { spr: typeof spr };
}
const ctx = (now: number, on = true): LookCtx => ({
  now,
  bands: [],
  on: () => on,
  talking: false,
  dist: 200,
});

describe('Saha bosslarının görünüm kaydı (art/boss-look.ts)', () => {
  const LOOKS = Object.keys(ED).filter((k) => ED[k].boss && hasLook(k));
  it('altı boss kayıtlı; sıradan düşman değil', () => {
    expect(LOOKS.sort()).toEqual(['bedo', 'can', 'gm', 'kuyruk', 'm55', 'mute']);
    expect(hasLook('zombie')).toBe(false);
  });

  it('sayaçlı saldırı: uyarı biter bitmez vuruş pozu, toparlanınca yürüyüş', () => {
    for (const type of LOOKS)
      for (const d of attacksOf(BOSS_ATK, type, false, true)) {
        if (!['retinue', 'fan', 'ring', 'spray', 'summon'].includes(d.shape)) continue;
        if (type === 'mute' || (type === 'kuyruk' && d.id === 'minions')) continue; // çizimi yok: yürüyüşle çağırır
        const e = boss(type, { angry: type === 'bedo' && d.id === 'ring' }), // halka yalnız öfkede
          T = d.tele! / 1000;
        e.atk!.t[d.id] = 0.01;
        poseBoss(e, ctx(10));
        const tell = e.spr.frame.name;
        e.atk!.t[d.id] = d.cd;
        poseBoss(e, ctx(10.011));
        expect(e.spr.frame.name, `${type}.${d.id} vuruş`).not.toBe(tell);
        expect(e.spr.anims.isPlaying).toBe(false);
        poseBoss(e, ctx(10 + T + 3));
        expect(e.spr.anims.currentAnim.key, `${type}.${d.id} yürüyüş`).toBe(e.angry ? 'bedoA' : ED[type].spr);
      }
  });

  it('Bedo: öfkede kırmızı lazer karesi ve öfkeli yürüyüş; lazerin saati hattın kendisi', () => {
    const e = boss('bedo', { angry: true });
    (e.atk as unknown as { beam: object }).beam = { laser: { t: 0.95, a: 0 } };
    poseBoss(e, ctx(10));
    expect(e.spr.frame.name).toBe('bedoLA_6');
    e.atk!.beam = {};
    poseBoss(e, ctx(13));
    expect(e.spr.anims.currentAnim.key).toBe('bedoA');
  });

  it('yarıda kesilen lider uyarısı pozu takılı bırakmaz', () => {
    for (const type of ['can', 'gm', 'm55', 'kuyruk', 'bedo']) {
      const e = boss(type);
      e.atk!.t.lead = 0.3;
      poseBoss(e, ctx(5));
      expect(e.spr.anims.isPlaying, type).toBe(false);
      for (let t = 5; t < 8; t += 0.1) poseBoss(e, ctx(t, false));
      expect(e.spr.anims.isPlaying, type).toBe(true);
    }
  });

  it('Sizi Ararız: saldırı durumu olmadan da pozlu; uzakta yürür, yakında uzanır, itilince kayar', () => {
    const e = boss('sizi', { atk: undefined, stun: 0 });
    const at = (dist: number, stun = 0) => {
      e.stun = stun;
      poseBoss(e, { ...ctx(1), dist });
      return e.spr.anims.currentAnim.key;
    };
    expect(hasLook('sizi')).toBe(true);
    expect([at(300), at(40), at(40, 0.5), at(300)]).toEqual(['sizi', 'siziA', 'siziS', 'sizi']);
  });

  it('saldırı durumu olmayan kopya ve eski atlas karesi: dokunulmaz', () => {
    const copy = boss('can', { atk: undefined }),
      old = boss('gm');
    old.atk!.t.mail = 0.1;
    old.spr.texture.key = 'sp';
    for (const e of [copy, old]) {
      poseBoss(e, ctx(1));
      expect(e.spr.anims.isPlaying).toBe(true);
    }
  });

  it('kilitLive: iş saati alanın yaşından, sayaçlar uyarı süresinin altına inince', () => {
    expect(kilitLive({ t: { lead: 0.7, minions: 0.3 }, zone: { rush: { t: 0.2 } } })).toEqual({
      rush: 0.2,
      minions: 0.5,
    });
    expect(kilitLive({ t: { lead: 0.2 }, zone: {} }, () => false)).toEqual({});
  });

  it('geç gelen sayfa: eski kareyle doğan Sizi ve kurul, sayfa gelince yeni çizime geçer', () => {
    for (const [type, look] of [
      ['sizi', 'sizi'],
      ['gm', 'gmk2'],
    ]) {
      const have = new Set<string>(),
        e = boss('gm') as unknown as Enemy,
        spr = Object.assign(e.spr, {
          scene: { textures: { exists: (k: string) => have.has(k) }, cache: { json: { get: () => null } } },
          texture: { key: 'sp' },
        }) as unknown as { frame: { name: string }; texture: { key: string }; play: (a: unknown) => void };
      e.type = type;
      spr.frame.name = `${look}_3`;
      const play = vi.fn((a: unknown) => {
        spr.texture.key = `boss_${String(typeof a === 'string' ? a : look)}`;
      });
      spr.play = play;
      poseBoss(e, ctx(1)); // sayfa henüz yok: eski kare kalır, hata yok
      expect(play, look).not.toHaveBeenCalled();
      have.add(`boss_${look}`);
      poseBoss(e, ctx(1.02));
      expect(play.mock.calls[0][0], look).toBe(look);
      expect(spr.texture.key).toBe(`boss_${look}`);
    }
  });
});
