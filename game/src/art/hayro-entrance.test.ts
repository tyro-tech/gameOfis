import { describe, expect, it } from 'vitest';
import { moveFrame, vsFrameOf } from './entrance-art';
import { HAYRO_ENTRANCE as A } from './hayro-entrance';
import { clearStamp } from '../ui/entrance-layout';
import { vsLayout } from '../ui/vs-layout';

describe('Hayro Şef giriş kareleri', () => {
  const px = Object.fromEntries(Object.entries(A.frames).map(([k, f]) => [k, f()]));

  it('her kare aynı boyda, dolu ve ayakları aynı tabanda', () => {
    for (const [k, c] of Object.entries(px)) {
      expect([c.w, c.h], k).toEqual([A.w, A.h]);
      const d = c.pixels();
      let n = 0,
        foot = 0;
      for (let i = 0; i < d.length; i += 4)
        if (d[i + 3]) {
          n++;
          // buhar tabanın altına iner; taban koyu ayakkabı ve dış çizgiden okunur
          if (d[i] < 0x30 && d[i + 1] < 0x20) foot = Math.max(foot, Math.floor(i / 4 / c.w));
        }
      expect(n, k).toBeGreaterThan(5000);
      // ilk karede ayaklar buharın içinde
      if (k !== 'prep0') expect(Math.abs(foot - A.foot), k).toBeLessThanOrEqual(2);
    }
  });

  it('VS duruşunda dış çizgi #15171c ve dev kepçe görünen kutuda kalır', () => {
    const c = px.vs2,
      d = c.pixels(),
      at = (x: number, y: number) => (y * c.w + x) * 4,
      [vx, vy] = A.vs.at;
    let right = 0;
    // çorbanın buharı (üst 26 satır) çizgisizdir
    for (let y = 27; y < c.h - 1; y++)
      for (let x = 1; x < c.w - 1; x++) {
        const i = at(x, y);
        if (!d[i + 3]) continue;
        if (y < vy + 56) right = Math.max(right, x);
        const open = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some((j) => !d[j + 3]);
        if (open) expect([d[i], d[i + 1], d[i + 2]], `${x},${y}`).toEqual([0x15, 0x17, 0x1c]);
      }
    // telefonda ekranın sağ kenarı büst kutusunun 65. sütunu (vs-layout): kepçe ve el kesilmez
    expect(right - vx).toBeLessThanOrEqual(65);
  });

  it.each([
    [390, 844, 3],
    [320, 568, 2],
    [1280, 720, 1],
    [1920, 1080, 1],
  ])('%i×%i: kepçe ekranda, VS damgası ne kepçeyi ne yüzü örter', (W, H, dpr) => {
    const safe = { top: 0, bottom: 0, left: 0, right: 0 },
      L = vsLayout({ W, H, s: 1, dpr, safe }, 60, 60),
      s = clearStamp(A, L),
      px = (u: number) => L.boss.x + (u - A.vs.at[0]) * L.sc,
      py = (v: number) => L.boss.y + (v - A.vs.at[1]) * L.sc,
      // kepçe; göz, burun ve bıyık (ağız konuşurken bıyığın hemen altında)
      face = [44, 38, 40, 28] as const;
    for (const [x, y, w, h] of [A.vs.keep!, face]) {
      expect(px(x + w)).toBeLessThanOrEqual(W);
      const hit =
        s.x - s.size * 0.75 < px(x + w) &&
        s.x + s.size * 0.75 > px(x) &&
        s.y - s.size * 0.55 < py(y + h) &&
        s.y + s.size * 0.55 > py(y);
      expect(hit).toBe(false);
    }
  });

  it('gong anında tepsi ve kepçe yüzü örtmez: göz sarısı ve ağız içi görünür', () => {
    for (const k of A.hold) {
      const d = px[k].pixels();
      let eye = 0,
        mouth = 0;
      for (let y = 34; y < 74; y++)
        for (let x = 62; x < 100; x++) {
          const i = (y * A.w + x) * 4,
            v = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
          if (v === 0xffd84d || v === 0xffe98a) eye++;
          if (v === 0x6a1420 || v === 0xf4a0a0 || v === 0xfffaf0) mouth++;
        }
      expect(eye, k).toBeGreaterThan(30);
      expect(mouth, k).toBeGreaterThan(60);
    }
  });

  it('verinin andığı her kare var; imza hareketi sıralı, vuruştan önce ve kısa', () => {
    const names = [
      ...A.move.map((m) => m.f),
      ...A.hold,
      ...A.vs.talk,
      A.vs.rest,
      A.vs.blink,
      A.quick,
      A.glint.f,
    ];
    for (const n of names) expect(A.frames[n], n).toBeTypeOf('function');
    const ms = A.move.map((m) => m.ms);
    expect([...ms].sort((a, b) => a - b)).toEqual(ms);
    expect(ms[ms.length - 1]).toBeLessThan(A.hitAt);
    expect(A.hitAt).toBeLessThanOrEqual(600);
  });

  it('kare seçimi: buhar → pervane → savuruş → gong; hareketi azaltta yalnız iki poz', () => {
    expect([0, 300, 400, 440, 500, 550, 590].map((t) => moveFrame(A, t))).toEqual([
      'prep0',
      'prep1',
      'spin0',
      'spin1',
      'swing0',
      'swing1',
      'hit0',
    ]);
    const calm = new Set(Array.from({ length: 120 }, (_, i) => moveFrame(A, i * 10, true)));
    expect([...calm]).toEqual(['prep0', 'hit0']);
    // konuşurken ağız oynar, sonra dinler
    expect(new Set([0, 110, 220].map((t) => vsFrameOf(A, 1200 + t, 1200, 1900))).size).toBeGreaterThan(1);
    expect(vsFrameOf(A, 1950, 1200, 1900)).toBe(A.vs.rest);
  });

  it('havalanan tabak ve bardak: altı farklı, dolu kare', () => {
    const seen = new Set(
      A.prop!.frames.map((f) => {
        const d = f().pixels();
        expect(d.filter((v, i) => i % 4 === 3 && v).length).toBeGreaterThan(150);
        return d.join();
      }),
    );
    expect(seen.size).toBe(6);
  });
});
