import { describe, expect, it } from 'vitest';
import { PINAR_REST, type PinarPose } from './opening-v3';
import { HEAD } from './park-ink';
import { PARK_PLANS, parkFrame, parkSeat, seatBones, type ParkPlan } from './pinar-park';
import {
  LATTE_FALL_AT,
  PINAR_BED,
  PINAR_LATTE_FALL,
  PINAR_LATTE_HAND,
  PINAR_LATTE_HELD,
  PINAR_SHOCK,
  PINAR_SIT,
  type Art,
} from './pinar-scenes';

/** dolu piksellerin kutusu ve renkleri; yarı saydam piksel yok */
function scan(a: Art) {
  const d = a.pixels(),
    colors = new Set<number>();
  expect(d.length).toBe(a.w * a.h * 4);
  let [x0, y0, x1, y1] = [a.w, a.h, -1, -1],
    half = 0;
  for (let i = 0; i < a.w * a.h; i++) {
    if (d[i * 4 + 3] % 255) half++;
    if (!d[i * 4 + 3]) continue;
    const x = i % a.w,
      y = (i - x) / a.w;
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    colors.add((d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2]);
  }
  expect(half).toBe(0);
  return { x0, y0, x1, y1, colors };
}
const INK = 0x15171c;

describe('Pınar v2 sahne çizimleri', () => {
  it('kovulma: şok yüzü, latte (elde, el açık, düşen) dolu, dış çizgili, üstten kesilmez', () => {
    for (const a of [PINAR_SHOCK, PINAR_LATTE_HELD, PINAR_LATTE_HAND, ...PINAR_LATTE_FALL]) {
      const s = scan(a);
      expect(s.colors.has(INK)).toBe(true);
      expect(s.y0).toBeGreaterThanOrEqual(0);
      expect(s.colors.size).toBeLessThan(90);
    }
    // yüz, bardak ve düşen bardak kendi tuvalinin kenarında kesilmez (yalnız omuz ve kol alttan taşar)
    expect(scan(PINAR_SHOCK).x0).toBeGreaterThan(0);
    for (const a of PINAR_LATTE_FALL) {
      const s = scan(a);
      expect(Math.min(s.x0, s.y0, a.w - 1 - s.x1, a.h - 1 - s.y1)).toBeGreaterThanOrEqual(1);
    }
    expect(LATTE_FALL_AT).toHaveLength(PINAR_LATTE_FALL.length);
  });
  it('yatak: göz kapalı / açık / telefonlu ve doğrulmuş kareler farklı; aynı çağrı aynı tampon', () => {
    const key = (a: Art) => a.pixels().join();
    const all = [PINAR_BED.asleep, PINAR_BED.awake, PINAR_BED.phone, PINAR_SIT.open, PINAR_SIT.blink].map(
      key,
    );
    expect(new Set(all).size).toBe(5);
    expect(PINAR_BED.asleep.pixels()).toBe(PINAR_BED.asleep.pixels());
    // telefon kediye (x ≥ 46) değmez: çizim x 8'den başlar
    expect(8 + scan(PINAR_BED.phone).x1).toBeLessThan(46);
  });
  it('park: her poz tuvale sığar, ayak tabanı yerinde; göz ve ağız ifadesi kareyi değiştirir', () => {
    const rest: PinarPose = {
      legs: 'cross',
      eyes: 'open',
      look: 0,
      brows: 0,
      mouth: 'flat',
      latte: 'rest',
      hand: 'knee',
      head: 0,
      rim: 0,
    };
    const seen = new Set<string>(),
      put = (p: Partial<PinarPose>) => {
        const c = parkSeat({ ...rest, ...p }, 1),
          s = scan(c);
        expect(s.x0, JSON.stringify(p)).toBeGreaterThanOrEqual(1);
        expect(s.x1, JSON.stringify(p)).toBeLessThanOrEqual(c.w - 2);
        expect(s.y1).toBeGreaterThanOrEqual(125);
        expect(s.y1).toBeLessThanOrEqual(127);
        seen.add(c.pixels().join());
      };
    for (const eyes of ['open', 'up', 'wide', 'half', 'squint', 'closed'] as const) put({ eyes });
    for (const mouth of ['o', 'tight', 'sigh'] as const) put({ mouth });
    for (const latte of ['mid', 'sip', 'chest'] as const) put({ latte });
    for (const hand of ['visor', 'head'] as const) put({ hand, head: 1 });
    for (const brows of [-1, 1, 2, 3] as const) put({ brows });
    put({ legs: 'open' });
    expect(seen.size).toBe(6 + 3 + 3 + 2 + 4 + 1);
    // ayakta ve koşu: her plan kendi boyunda; kare tuvale sığar, ayak tabanı yerinde (geçişte birkaç piksel havada)
    for (const plan of Object.keys(PARK_PLANS) as ParkPlan[]) {
      const { k, n } = PARK_PLANS[plan],
        frames = new Set<string>();
      for (let i = 0; i < n; i++) {
        const f = parkFrame(plan, i, 1),
          s = scan(f.c);
        frames.add(f.c.pixels().join());
        expect(s.colors.has(INK), plan).toBe(true);
        expect(s.y0, plan + i).toBeGreaterThanOrEqual(1);
        if (plan === 'close') continue; // omuzlar tuvalin altından, saç sağından taşar
        expect(s.x0, plan + i).toBeGreaterThanOrEqual(1);
        expect(s.x1, plan + i).toBeLessThanOrEqual(f.c.w - 2);
        expect(Math.abs(s.y1 - f.oy), plan + i).toBeLessThanOrEqual(Math.ceil(5 * k));
      }
      expect(frames.size, plan).toBe(n);
    }
  });
  it('park oturuşu: yetişkin oranı (Cenk 2026-12-22), kollar ve bacaklar eşit, iki bot ayrı', () => {
    const b = seatBones(PINAR_REST),
      len = (a: number[], c: number[]) => Math.hypot(a[0] - c[0], a[1] - c[1]) / HEAD,
      crotch = Math.max(b.hip[0][1], b.hip[1][1]) + 3;
    expect((126 - (b.chin[1] - HEAD)) / HEAD).toBeGreaterThan(4.8); // tepe–taban, baş boyu
    expect((126 - (b.chin[1] - HEAD)) / HEAD).toBeLessThan(5.5);
    expect((crotch - b.chin[1]) / HEAD).toBeCloseTo(2.3, 1);
    expect((b.shoulder[1][0] - b.shoulder[0][0] + 6.6) / HEAD).toBeCloseTo(1.5, 1); // kol kalınlığıyla
    for (const [p, q] of [
      ['shoulder', 'elbow'],
      ['elbow', 'wrist'],
      ['hip', 'knee'],
      ['knee', 'ankle'],
    ] as const)
      expect(Math.abs(len(b[p][0], b[q][0]) - len(b[p][1], b[q][1])), p).toBeLessThan(0.1);
    // botlar arasında boş sütun kalır (bilek hizası)
    const c = parkSeat(PINAR_REST, 0),
      d = c.pixels(),
      row = (y: number) => Array.from({ length: c.w }, (_, x) => d[(y * c.w + x) * 4 + 3] > 0);
    const r = row(108),
      runs = r.filter((on, x) => on && !r[x - 1]).length;
    expect(runs).toBe(2);
  });
  it('park eli (Cenk 2026-12-22): dört parmak birden bardak boyunun en çok %42 kadarı', () => {
    // parmakların en uzun olduğu sütun (uçtan içeride); ten ve oje sayılır. Bardak: kapak üstü → taban 14,6 birim
    const { k } = PARK_PLANS.close,
      z = 1.25, // yakın planda bardağın boyu (inkLatte)
      f = parkFrame('close', 2, 1, 1),
      d = f.c.pixels(),
      x = Math.round(f.ox - 18.75 * k),
      hand = Array.from({ length: f.c.h }, (_, y) => y).filter((y) => {
        const i = (y * f.c.w + x) * 4,
          [r, g, bl] = [d[i], d[i + 1], d[i + 2]],
          skin = r > 190 && g > 100 && g < 190 && bl > 60 && bl < 140,
          nail = r > 190 && g < 130 && bl > 110;
        return y > f.oy + 60 && (skin || nail);
      });
    const span = (hand[hand.length - 1] - hand[0] + 1) / (14.6 * z * k);
    expect(span).toBeGreaterThan(0.25);
    expect(span).toBeLessThan(0.42);
  });
});
