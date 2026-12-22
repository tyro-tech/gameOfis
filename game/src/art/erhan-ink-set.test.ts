import { describe, expect, it } from 'vitest';
import { ERHAN_ANIMS, ERHAN_FIGURE_FRAMES, ERHAN_FRAMES } from './erhan-art';
import { ERHAN_INK_AVATAR, erhanInkAvatar } from './erhan-ink-avatar';
import { ERHAN_INK_FIELD } from './erhan-ink-field';
import {
  ERHAN_INK_BONES as B,
  ERHAN_INK_EXTRA,
  ERHAN_INK_FACE,
  ERHAN_INK_FIGURE,
  ERHAN_INK_H as H,
  ERHAN_PAL as P,
} from './erhan-ink-figure';
import { HERO_LOOKS } from './hero-looks';
import { INK, type InkFrame } from './pinar-ink';
import { INK_AVATAR } from './pinar-ink-avatar';

const read = (f: InkFrame) => {
  const d = f.pixels(),
    at = (x: number, y: number) => {
      const i = (y * f.w + x) * 4;
      return x < 0 || y < 0 || x >= f.w || y >= f.h || !d[i + 3]
        ? null
        : '#' + [0, 1, 2].map((q) => d[i + q].toString(16).padStart(2, '0')).join('');
    },
    on: [number, number][] = [];
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (at(x, y)) on.push([x, y]);
  const xs = on.map((p) => p[0]),
    ys = on.map((p) => p[1]);
  return { d, at, on, x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)] };
};
/** her kare bir kez çizilir (240×184 kare yavaş) */
const cache = new Map<() => InkFrame, ReturnType<typeof read> & { f: InkFrame }>(),
  see = (make: () => InkFrame) => {
    let q = cache.get(make);
    if (!q) {
      const f = make();
      cache.set(make, (q = { ...read(f), f }));
    }
    return q;
  };
const all = { ...ERHAN_INK_FIGURE, ...ERHAN_INK_EXTRA, ...ERHAN_INK_FIELD, ...ERHAN_INK_AVATAR };

describe('mürekkep Erhan seti', () => {
  it('kare adları ve sırası bugünkü setle aynı', () => {
    expect(Object.keys(ERHAN_INK_FIELD)).toEqual(Object.keys(ERHAN_FRAMES));
    expect(Object.keys(ERHAN_INK_FIGURE)).toEqual(Object.keys(ERHAN_FIGURE_FRAMES));
    expect(Object.keys(ERHAN_INK_FIELD)).toHaveLength(
      Object.values(ERHAN_ANIMS).reduce((a, d) => a + d.n, 0),
    );
    expect(ERHAN_INK_FACE).toHaveLength(HERO_LOOKS.erhan!.figure.frames.length - 1); // `said` sıra dışı;
  });
  it.each(Object.entries(all))('%s: yarı saydam yok, en çok 50 renk, dış kenar mürekkep', (name, make) => {
    const { f, d, at, on } = see(make);
    for (let i = 3; i < d.length; i += 4) expect(d[i] === 0 || d[i] === 255).toBe(true);
    expect(new Set(on.map(([x, y]) => at(x, y))).size).toBeLessThanOrEqual(50);
    if (name === 'erhan_hit_0') return; // vurulma parlaması: düz siluet
    const open = on.filter(
      ([x, y]) =>
        at(x, y) !== INK &&
        [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ].some(([u, v]) => u >= 0 && v >= 0 && u < f.w && v < f.h && !at(u, v)),
    );
    expect(open).toEqual([]);
  });
  it('büyük figür: 240×184, sol, sağ ve üst kenarda kesilmez; baş hep aynı yerde', () => {
    for (const [k, make] of Object.entries({ ...ERHAN_INK_FIGURE, ...ERHAN_INK_EXTRA })) {
      const r = see(make),
        { f } = r;
      expect([f.w, f.h], k).toEqual([240, 184]);
      const cut = r.on.filter(([x, y]) => (x === 0 || x === f.w - 1 || y === 0) && r.at(x, y) !== INK);
      expect(cut, k).toEqual([]);
    }
    for (const [x, y] of ERHAN_INK_FACE) {
      expect(Math.abs(x - 104)).toBeLessThanOrEqual(3);
      expect(Math.abs(y - 78)).toBeLessThanOrEqual(3);
    }
  });
  it('imza kareleri sağ kenardan en az 12 px içeride; vuruş karesi 14 px kayınca da tam görünür', () => {
    for (const i of [5, 6, 7])
      expect(see(ERHAN_INK_FIGURE[`erhanf_${i}`]).x[1], `${i}`).toBeLessThanOrEqual(227);
    // sağdaki kâğıtlar ve esinti; en alttaki omuz sayılmaz
    const hit = see(ERHAN_INK_FIGURE.erhanf_6);
    expect(Math.max(...hit.on.filter(([, y]) => y < 170).map((p) => p[0]))).toBeLessThanOrEqual(214);
    // şimşek çizgisinin altına parça konmaz: sağ yarıda, saçın dışında 48. satırın üstü boş
    expect(hit.on.filter(([x, y]) => x > 174 && y < 40)).toEqual([]);
  });
  it('oran: omuz 1,65 H, erkek eli 0,31–0,35; kol boyu ortak kuralda', () => {
    expect(+(B.shoulder / H).toFixed(2)).toBe(1.65);
    expect([B.upper / H, B.fore / H, B.hand / H].map((q) => +q.toFixed(2))).toEqual([1.3, 1.05, 0.7]);
    expect(B.palm / H).toBeGreaterThanOrEqual(0.31);
    expect(B.palm / H).toBeLessThanOrEqual(0.35);
  });
  it('yüz her karede açık: iki gözün yeri ten, göz ya da kapak; kâğıt ve esinti yüze girmez', () => {
    const wind = [P.paper, P.paperSh, P.line, P.gust, P.gustHi] as string[];
    ERHAN_INK_FACE.forEach(([X, Y], i) => {
      const r = see(ERHAN_INK_FIGURE[`erhanf_${i}`]);
      for (let y = Y - 14; y < Y + 32; y++)
        for (let x = X - 26; x <= X + 26; x++) expect(wind, `${i}: ${x},${y}`).not.toContain(r.at(x, y));
      // kapak çizgisi iki gözde de tam
      for (const s of [-1, 1]) {
        const lid = r.on.filter(
          ([x, y]) => (x - X) * s > 6 && (x - X) * s < 27 && y > Y - 6 && y < Y + 9 && r.at(x, y) === INK,
        );
        expect(lid.length, `${i} göz ${s}`).toBeGreaterThan(14);
      }
    });
  });
  it('saç rüzgârın yönüne savrulur: dururken sola, savurmada sağa', () => {
    const reach = (k: string) => {
      const r = see(ERHAN_INK_FIGURE[k]),
        i = +k.slice(-1),
        hair = r.on
          .filter(([x, y]) => y < 66 && ([P.hair, P.hairMid, P.hairHi] as string[]).includes(r.at(x, y)!))
          .map((p) => p[0] - ERHAN_INK_FACE[i][0]);
      return Math.min(...hair) + Math.max(...hair);
    };
    for (const i of [0, 1, 2, 3, 4, 5, 8, 9]) expect(reach(`erhanf_${i}`), `${i}`).toBeLessThan(-14);
    expect(reach('erhanf_6')).toBeGreaterThan(14);
    expect(Math.abs(reach('erhanf_7'))).toBeLessThan(6);
  });
  it('saha: 64×60 tuval, taban y = 46 (altında yalnız mürekkep gölge)', () => {
    for (const [k, make] of Object.entries(ERHAN_INK_FIELD)) {
      const r = see(make),
        { f } = r;
      expect([f.w, f.h], k).toEqual([64, 60]);
      if (k === 'erhan_death_2' || k === 'erhan_death_3') continue; // düşerken havada
      expect(r.y[1], k).toBeGreaterThanOrEqual(46);
      expect(r.y[1], k).toBeLessThanOrEqual(47);
    }
    expect(see(ERHAN_INK_FIELD.erhan_idle_0).y[1]).toBe(47);
  });
  it('avatar: baş ve iki omuz telefonda görünen pencerede; yüz ortada', () => {
    const r = see(erhanInkAvatar),
      { f } = r,
      { safe, chin, shoulder, mid, crown } = INK_AVATAR;
    expect([f.w, f.h]).toEqual([64, 72]);
    // savrulan saç tepe çizgisinin üstüne taşar, tuvalden çıkmaz
    expect(r.y[0]).toBeGreaterThanOrEqual(0);
    expect(r.y[0]).toBeLessThan(crown);
    const seen = r.on.filter(([x, y]) => x >= safe.x && x < safe.x + safe.w && y < safe.bottom - 1),
      // iki göz kapağı yüz ortasına eşit uzaklıkta
      lids = seen.filter(([x, y]) => r.at(x, y) === '#dfa67c').map((p) => p[0]);
    expect(Math.abs((Math.min(...lids) + Math.max(...lids)) / 2 - mid)).toBeLessThanOrEqual(1.5);
    for (const side of [-1, 1])
      expect(
        seen.some(([x, y]) => (x - mid) * side > 20 && y >= chin && y <= shoulder + 2 && r.at(x, y) !== INK),
      ).toBe(true);
  });
});
