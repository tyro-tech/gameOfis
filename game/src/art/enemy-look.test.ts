import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ED, ENEMY_LOOK } from '../data';
import type Phaser from 'phaser';
import { animGroups, enemyFps, enemyTex, EN_TEX } from './enemy-look';
import { LOOKS } from './roster';

type Atlas = { w: number; h: number; px: Uint8Array; frames: Record<string, unknown> };
const ROOT = resolve(__dirname, '../..'),
  file = (f: string) => resolve(ROOT, 'public/assets', f),
  tool = (f: string) => import(/* @vite-ignore */ resolve(ROOT, 'tools', f)),
  json = JSON.parse(readFileSync(file('enemies.json'), 'utf8')) as Pick<Atlas, 'frames'>,
  groups = animGroups(Object.keys(json.frames));

describe('düşman atlası (public/assets/enemies.*, art/enemy-look.ts)', () => {
  it('üretilmiş dosya çizimle aynı; kırmızıysa: npm run game:enemies', async () => {
    const { enemyFrames, pack } = await tool('enemy-atlas.mjs'),
      { decode } = await tool('png-rgba.mjs'),
      a = pack(await enemyFrames()) as Atlas,
      png = decode(file('enemies.png')) as Atlas;
    expect(json.frames, 'npm run game:enemies').toEqual(a.frames);
    expect([png.w, png.h]).toEqual([a.w, a.h]);
    expect(Buffer.compare(png.px, a.px), 'npm run game:enemies').toBe(0);
  });

  it('kadronun her görünümü ve klasik zombi: yürüyüş, vurulma, 4 kare ölüm', () => {
    for (const id of ['zombie', ...LOOKS.map((l) => l.id)])
      expect(
        ['walk', 'hit', 'death'].map((a) => groups.get(`${id}_${a}`)?.length),
        id,
      ).toEqual([6, 1, 4]);
  });

  it('çapa: kadro ve `mid` listesi kare ortası, insan ayaktan, küçük tabandan (sahadaki yerleri değişmez)', () => {
    const y = (n: string) => (json.frames[n] as { anchor: { y: number } }).anchor.y;
    for (const id of [...LOOKS.map((l) => l.id), ...ENEMY_LOOK.mid]) {
      const own = Object.keys(json.frames).filter((n) => n.startsWith(`${id}_`));
      expect(own.length, id).toBeGreaterThan(0);
      for (const n of own) expect(y(n), n).toBe(0.5);
    }
    expect(['zombie_walk_0', 'yalaka_walk_0', 'torpilli_0'].map(y)).toEqual(Array(3).fill(31 / 34));
    expect(['mail_0', 'bot_0'].map(y)).toEqual([1, 1]);
  });

  it('atlastaki her düşmanın ölümü de var, süresi tavanı aşmaz', () => {
    const C = ENEMY_LOOK.corpse;
    for (const [type, d] of Object.entries(ED)) {
      if (!groups.has(d.spr) && !groups.has(`${d.spr}_walk`)) continue;
      const g = groups.get(`${d.spr}_death`);
      expect(g?.length, type).toBeGreaterThan(0);
      expect(g!.length / enemyFps(`${d.spr}_death`) + C.hold + C.fade, type).toBeLessThanOrEqual(C.max);
    }
  });

  it('kare hızı: tam ad → eski animasyon → son ek → genel; Deadline Koşucusu ve kadro eski hızında', () => {
    expect(['walk', 'tele', 'dash', 'tired'].map((a) => enemyFps(`dasher_${a}`))).toEqual([12, 10, 14, 3]);
    expect(LOOKS.every((l) => enemyFps(`${l.id}_walk`) === 10)).toBe(true);
    expect(enemyFps('hamam_walk')).toBe(8);
    expect(enemyFps('invite')).toBe(12);
    expect(enemyFps('yeni_tip', 5)).toBe(5);
    expect(enemyFps('torpilli')).toBe(8);
    // çırpma: eski 2 kare 8 fps = sn'de 4; yenisi daha sakin
    expect(enemyFps('mail') / groups.get('mail')!.length).toBeLessThan(3);
  });

  it('gruplar kare sırasıyla; animasyon olmayan ad atlanır', () => {
    expect([...animGroups(['a_10', 'a_2', '__BASE', 'b_walk_0'])]).toEqual([
      ['a', ['a_2', 'a_10']],
      ['b_walk', ['b_walk_0']],
    ]);
  });
});

describe('sahadaki doku (enemyTex)', () => {
  const T = (...keys: string[]) =>
    ({
      exists: (k: string) => k === EN_TEX || keys.includes(k),
      get: () => ({ has: (f: string) => f in json.frames }),
    }) as unknown as Phaser.Textures.TextureManager;

  it("her boss kendi çizimiyle görünür; İK boss'u adaşı İK çalışanı zombisine dönmez", () => {
    const bosses = Object.entries(ED).filter(([, d]) => d.boss);
    expect(bosses.length).toBeGreaterThan(5);
    for (const [id, d] of bosses) expect(enemyTex(T(`boss_${d.spr}`), d.spr, true), id).toBe(`boss_${d.spr}`);
  });

  it('İK çalışanı zombisi ve sıradan düşman atlastan; bilinmeyen eski atlastan', () => {
    expect(enemyTex(T('boss_ik'), 'ik')).toBe(EN_TEX);
    expect(enemyTex(T(), 'zombie')).toBe(EN_TEX);
    expect(enemyTex(T(), 'yok_boyle_biri')).toBe('sp');
  });
});
