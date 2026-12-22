import { describe, expect, it } from 'vitest';
import {
  BOT_H,
  BOT_W,
  CLASSIC,
  MAIL_H,
  MAIL_W,
  SMALL_FRAMES,
  ZOMBIE_H,
  ZOMBIE_W,
  cloth,
  dull,
  zombieFrames,
  type EnemyFrame,
} from './enemy-art';
import { BUG_FRAMES } from './enemy-bugs-art';
import { CREW_FOES, CREW_FRAMES } from './enemy-crew-art';
import { PAPER_FRAMES } from './enemy-paper-art';
import { PINAR_FRAMES } from './pinar-art';
import { LOOKS } from './roster';

const all = Object.assign(
  {},
  SMALL_FRAMES,
  CREW_FRAMES,
  PAPER_FRAMES,
  BUG_FRAMES,
  ...[CLASSIC, ...LOOKS].map(zombieFrames),
) as Record<string, () => EnemyFrame>;
const lumOf = (d: ArrayLike<number>, i: number) => 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
const shot = (f: () => EnemyFrame) => {
  const { w, h } = f(),
    d = f().pixels(),
    xs: number[] = [],
    ys: number[] = [];
  let sum = 0,
    bright = 0;
  for (let i = 0; i < w * h; i++)
    if (d[i * 4 + 3]) {
      xs.push(i % w);
      ys.push(Math.floor(i / w));
      sum += lumOf(d, i);
      if (lumOf(d, i) > 200) bright++;
    }
  return {
    w,
    h,
    d,
    y0: Math.min(...ys),
    y1: Math.max(...ys),
    lum: sum / xs.length,
    bright: bright / xs.length,
  };
};
const count = (re: RegExp) => Object.keys(all).filter((n) => re.test(n)).length;
/** havada duranlar: taban çizgisi aranmaz */
const airborne = (n: string) => /^(mail|bot|wa|invite|sinek)_|^hamam_walk_2$/.test(n);
/** bugünkü kare boyları (atlas, `bugs.ts`, `mute-art.ts`); yazmayan insan boyu 40×34 */
const SIZE: Record<string, [number, number]> = {
  mail: [MAIL_W, MAIL_H],
  bot: [BOT_W, BOT_H],
  wa: [16, 15],
  cal: [16, 19],
  onay: [15, 16],
  invite: [20, 20],
  kene: [28, 23],
  sinek: [28, 23],
  sahmeran: [32, 28],
};
/** küçük evrak ve böcekler: [yürüyüş adı, kare, ölüm karesi] */
const REST: Record<string, [string, number, number]> = {
  wa: ['wa', 3, 2],
  cal: ['cal', 4, 2],
  onay: ['onay', 4, 2],
  invite: ['invite', 6, 1],
  hamam: ['hamam_walk', 4, 4],
  fitne: ['fitne_walk', 4, 4],
  salyangoz: ['salyangoz_walk', 4, 4],
  kene: ['kene_walk', 4, 2],
  sinek: ['sinek_walk', 4, 2],
  sahmeran: ['sahmeran_walk', 4, 3],
};
/** tip → bugünkü hareket kareleri (atlas ya da `dasher-art.ts`) */
const MOVES: Record<string, Record<string, number>> = {
  yalaka: { yalaka_walk: 6, yalaka_idle: 4 },
  dakika: { dakika: 6 },
  torpilli: { torpilli: 6 },
  kidemli: { kidemli: 6 },
  fikir: { fikir: 6 },
  hediye: { hediye: 6 },
  kseg: { kseg: 6 },
  dasher: { dasher_walk: 6, dasher_tele: 2, dasher_dash: 2, dasher_tired: 2 },
};

describe('düşman v2 (art/enemy-*art.ts)', () => {
  it('kare adları oyundaki gibi; hareket kareleri aynı, tip başına 1 vurulma ve 4 ölüm', () => {
    for (const id of ['zombie', ...LOOKS.map((L) => L.id)]) {
      expect(count(new RegExp(`^${id}_walk_\\d$`)), id).toBe(6);
      expect(count(new RegExp(`^${id}_hit_\\d$`)), id).toBe(1);
      expect(count(new RegExp(`^${id}_death_\\d$`)), id).toBe(4);
    }
    expect(count(/^zombie_idle_\d$/)).toBe(4);
    expect(CREW_FOES.map((f) => f.id).sort()).toEqual(Object.keys(MOVES).sort());
    // kapı görevlisi düşman değil: yalnız devriye
    expect(count(/^guard_\d$/)).toBe(6);
    expect(count(/^guard_/)).toBe(6);
    for (const [id, [walk, n, dead]] of Object.entries(REST)) {
      expect(count(new RegExp(`^${walk}_\\d$`)), walk).toBe(n);
      expect(count(new RegExp(`^${id}_death_\\d$`)), id).toBe(dead);
      expect(count(new RegExp(`^${id}_`)), id).toBe(n + 1 + dead);
    }
    for (const [id, m] of Object.entries(MOVES)) {
      for (const [a, n] of Object.entries(m)) expect(count(new RegExp(`^${a}_\\d$`)), a).toBe(n);
      const move = Object.values(m).reduce((a, b) => a + b, 0);
      expect(count(new RegExp(`^${id}_`)), id).toBe(move + 5);
    }
    // mail: üçüncü çırpma; küçüklerde 1 vurulma, 1 ölüm
    expect(count(/^mail_\d$/)).toBe(3);
    expect(count(/^bot_\d$/)).toBe(2);
    expect(count(/^(mail|bot)_(hit|death)_0$/)).toBe(4);
  });

  it('kare boyu atlastaki; yarı saydam piksel yok; kenarda yalnız dış çizgi (kırpılma yok)', () => {
    for (const [n, f] of Object.entries(all)) {
      const s = shot(f);
      expect([s.w, s.h], n).toEqual(SIZE[n.split('_')[0]] ?? [ZOMBIE_W, ZOMBIE_H]);
      for (let y = 0; y < s.h; y++)
        for (let x = 0; x < s.w; x++) {
          const k = (y * s.w + x) * 4;
          if (s.d[k + 3] % 255) throw new Error(`${n} alfa`);
          const rim = x === 0 || y === 0 || x === s.w - 1 || y === s.h - 1;
          if (rim && s.d[k + 3])
            expect([...s.d.slice(k, k + 3)], `${n} ${x},${y}`).toEqual([0x15, 0x17, 0x1c]);
        }
    }
  });

  it('yürürken taban çizgisi sabit (karenin alt satırı): ayak yerden kopmaz', () => {
    for (const [n, f] of Object.entries(all))
      if (!airborne(n) && !/death/.test(n)) expect(shot(f).y1, n).toBe(f().h - 1);
  });

  it('kahraman önde: hareket karelerinde parlak piksel Pınar’ınkinden az', () => {
    const hero = shot(PINAR_FRAMES.pinar_walk_0);
    for (const [n, f] of Object.entries(all)) {
      if (/hit|death/.test(n)) continue;
      const s = shot(f);
      expect(s.bright, n).toBeLessThan(hero.bright * 0.8);
      // kâğıt açık gridir ama beyazı yoktur
      expect(s.lum, n).toBeLessThan(/^(mail|invite)_/.test(n) ? 125 : hero.lum + 8);
    }
  });

  it('kumaş rengi eskiyle matın ortası; koyu kumaş zeminden bir ton açık', () => {
    const l = (h: string) =>
      lumOf(
        [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
        0,
      );
    expect(l(cloth('#ffffff'))).toBeGreaterThan(l(dull('#ffffff')) + 40);
    expect(l(cloth('#ffffff'))).toBeLessThan(230);
    expect(l(cloth('#1c1e26'))).toBeGreaterThan(l('#1c1e26') + 12);
  });
});
