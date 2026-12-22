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
  dull,
  zombieFrames,
  type EnemyFrame,
} from './enemy-art';
import { LOOKS } from './roster';

const all = Object.assign({}, SMALL_FRAMES, ...[CLASSIC, ...LOOKS].map(zombieFrames)) as Record<
  string,
  () => EnemyFrame
>;
const shot = (f: () => EnemyFrame) => {
  const { w, h } = f(),
    d = f().pixels(),
    xs: number[] = [],
    ys: number[] = [];
  let sum = 0;
  for (let i = 0; i < w * h; i++)
    if (d[i * 4 + 3]) {
      xs.push(i % w);
      ys.push(Math.floor(i / w));
      sum += 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
    }
  const min = (a: number[]) => Math.min(...a),
    max = (a: number[]) => Math.max(...a);
  return { w, h, d, x0: min(xs), x1: max(xs), y0: min(ys), y1: max(ys), lum: sum / xs.length };
};
const count = (re: RegExp) => Object.keys(all).filter((n) => re.test(n)).length;

describe('düşman v2 pilotu (art/enemy-art.ts)', () => {
  it('adlar atlasla aynı; tip başına kare sayısı bugünkünden en çok 2 fazla', () => {
    expect(count(/^zombie_(walk|hit|death)_\d$/)).toBe(16); // atlasta 6 + 3 + 7
    for (const L of LOOKS) {
      expect(count(new RegExp(`^${L.id}_(walk|death)_\\d$`)), L.id).toBe(13); // bugün 6 + 7
      expect(count(new RegExp(`^${L.id}_hit_\\d$`)), L.id).toBe(2);
    }
    for (const t of ['mail', 'bot']) {
      expect(Object.keys(all)).toEqual(expect.arrayContaining([`${t}_0`, `${t}_1`]));
      expect(count(new RegExp(`^${t}_`)), t).toBe(4); // bugün 2
    }
  });

  it('kare boyu atlastaki; yarı saydam piksel yok', () => {
    for (const [n, f] of Object.entries(all)) {
      const s = shot(f);
      expect([s.w, s.h], n).toEqual(
        n.startsWith('mail') ? [MAIL_W, MAIL_H] : n.startsWith('bot') ? [BOT_W, BOT_H] : [ZOMBIE_W, ZOMBIE_H],
      );
      for (let i = 3; i < s.d.length; i += 4) if (s.d[i] % 255) throw new Error(`${n} alfa`);
    }
  });

  it('zombi yürürken taban çizgisi sabit (y 33) ve eski boyda; ölümde kareden taşmaz', () => {
    for (const [n, f] of Object.entries(all)) {
      if (/^(mail|bot)/.test(n)) continue;
      const s = shot(f);
      if (/walk|hit/.test(n)) {
        expect(s.y1, n).toBe(33);
        expect(s.y1 - s.y0 + 1, n).toBeLessThanOrEqual(32); // eski 29–31
      }
      // alt satır yalnız dış çizgi: ayak ya da baş kareden kesilmez
      for (let x = 0; x < s.w; x++) {
        const k = (33 * s.w + x) * 4;
        if (s.d[k + 3]) expect([...s.d.slice(k, k + 3)], `${n} x${x}`).toEqual([0x15, 0x17, 0x1c]);
      }
      expect(s.x0, n).toBeGreaterThan(0);
      expect(s.x1, n).toBeLessThan(ZOMBIE_W);
    }
  });

  it('kahramandan mat: hiçbir yürüyüş karesinin ortalama parlaklığı 125i geçmez', () => {
    for (const [n, f] of Object.entries(all))
      if (!/hit|death/.test(n)) expect(shot(f).lum, n).toBeLessThan(125);
    expect(dull('#ffffff')).toBe('#919191');
  });
});
