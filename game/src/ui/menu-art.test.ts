// T33c ana menü sahnesi (saf): yerleşim tuvalde, kare deterministik, döngüler ve gökyüzü geçişi doğru.
import { describe, expect, it } from 'vitest';
import {
  LANE_MODES,
  MENU_LAYOUT,
  MODE_SKY,
  MURAT_FIRST,
  MURAT_PERIOD,
  SKY_FADE,
  lanePersonas,
  logoCells,
  menuArt,
  menuFit,
  menuLoops,
  skyAt,
  type ArtBox,
  type MenuKind,
} from './menu-art';

const KINDS: MenuKind[] = ['pc', 'phone'];
const inside = (b: ArtBox, w: number, h: number) => b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h;
const overlap = (a: ArtBox, b: ArtBox) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const px = (d: Uint8ClampedArray, w: number, x: number, y: number) => [
  ...d.slice((y * w + x) * 4, (y * w + x) * 4 + 4),
];
const still = (sel: (typeof LANE_MODES)[number]) => ({ sel, sky: skyAt(sel, sel, 1), t: 2 });

describe('menu-art yerleşim', () => {
  it('tuval boyları: PC 320×180, telefon 130×282', () => {
    expect([MENU_LAYOUT.pc.w, MENU_LAYOUT.pc.h]).toEqual([320, 180]);
    expect([MENU_LAYOUT.phone.w, MENU_LAYOUT.phone.h]).toEqual([130, 282]);
  });
  for (const k of KINDS)
    it(`${k}: kutular tuvalde, şeritler çakışmaz, ayak şeridinde, panel/buton/rozet ayrık`, () => {
      const L = MENU_LAYOUT[k];
      const boxes = [...L.lanes, ...L.signs, L.plaque, L.logo, L.panel, L.cta, L.badge, L.gear];
      for (const b of boxes) expect(inside(b, L.w, L.h), JSON.stringify(b)).toBe(true);
      expect(L.lanes).toHaveLength(3);
      for (let i = 0; i < 3; i++) {
        for (let j = i + 1; j < 3; j++) expect(overlap(L.lanes[i], L.lanes[j])).toBe(false);
        const f = L.feet[i],
          ln = L.lanes[i];
        expect(f.x >= ln.x && f.x < ln.x + ln.w && f.y > L.floor).toBe(true);
        expect(overlap(L.signs[i], ln)).toBe(true);
      }
      for (const [a, b] of [
        [L.panel, L.cta],
        [L.badge, L.gear],
        [L.logo, L.plaque],
      ])
        expect(overlap(a, b)).toBe(false);
      // dokunma: telefonda ×3 ölçekte şerit ≥ 44 pt
      if (k === 'phone')
        for (const ln of L.lanes) expect(Math.min(ln.w, ln.h) * 3).toBeGreaterThanOrEqual(44);
    });
  it('menuFit: tam sayı ölçek; dikey görünüm telefon tuvali, yatay PC', () => {
    expect(menuFit(390, 844)).toMatchObject({ kind: 'phone', scale: 3, x: 0 });
    expect(menuFit(1280, 720)).toMatchObject({ kind: 'pc', scale: 4, x: 0, y: 0 });
    const f = menuFit(1440, 900);
    expect(f.kind).toBe('pc');
    expect(Number.isInteger(f.scale) && f.scale >= 1).toBe(true);
    expect(menuFit(100, 50).scale).toBe(1);
  });
  it('logo: OF!İŞ, ünlem ayrı hücreler, 11 satır', () => {
    const { cells, cols } = logoCells();
    expect(new Set(cells.map((c) => c.ch))).toEqual(new Set(['O', 'F', '!', 'İ', 'Ş']));
    expect(cols).toBe(33);
    expect(Math.max(...cells.map((c) => c.r))).toBeLessThan(11);
  });
});

describe('menu-art kare', () => {
  for (const k of KINDS)
    for (const m of LANE_MODES)
      it(`${k}/${m}: arka katman opak, ön katman yalnız turnike, deterministik`, () => {
        const a = menuArt(k, still(m)),
          b = menuArt(k, still(m));
        expect(a.back).toEqual(b.back);
        expect(a.front).toEqual(b.front);
        expect(a.back.length).toBe(a.w * a.h * 4);
        for (let i = 3; i < a.back.length; i += 4) expect(a.back[i]).toBe(255);
        let n = 0;
        for (let i = 3; i < a.front.length; i += 4) if (a.front[i]) n++;
        expect(n).toBeGreaterThan(200);
        expect(n).toBeLessThan(a.w * a.h * 0.2);
      });
  it('gökyüzü moda göre: üç mod üç farklı pencere, salon aynı', () => {
    const L = MENU_LAYOUT.pc,
      f = (['story', 'survivor', 'overtime'] as const).map(
        (m) => menuArt('pc', { sel: 'story', sky: skyAt(m, m, 1), t: 2 }).back,
      );
    expect(px(f[0], L.w, 200, 14)).not.toEqual(px(f[1], L.w, 200, 14));
    expect(px(f[1], L.w, 200, 14)).not.toEqual(px(f[2], L.w, 200, 14));
    expect(px(f[0], L.w, 90, 100)).toEqual(px(f[2], L.w, 90, 100)); // asansör kapısı
    expect(MODE_SKY).toEqual({ story: 'dawn', survivor: 'noon', overtime: 'night' });
  });
  it('seçili şerit: okuyucu yeşil, diğerleri sönük', () => {
    for (const k of KINDS) {
      const L = MENU_LAYOUT[k],
        cab = k === 'pc' ? [153, 205, 257] : [0, 41, 82],
        top = k === 'pc' ? 104 : 178;
      LANE_MODES.forEach((m, i) => {
        const fr = menuArt(k, still(m));
        cab.forEach((x, j) => {
          const [r, g] = px(fr.front, L.w, x + 3, top - 2);
          expect(g > r + 40, `${k} ${m} şerit ${j}`).toBe(i === j);
        });
      });
    }
  });
});

describe('menu-art döngüler', () => {
  it('kat göstergesi 23 → 24 bir kez, ok yalnız geçişte', () => {
    const seq = Array.from({ length: 600 }, (_, i) => menuLoops(i / 20, 'pc'));
    expect(seq[0].floor).toBe('23');
    const flips = seq.filter((s, i) => i && s.floor !== seq[i - 1].floor).length;
    expect(flips).toBe(1);
    expect(seq.slice(20).every((s) => s.floor === '24' && !s.arrow)).toBe(true);
  });
  it('"!" ve floresan yanıp söner; saniyede en çok 3 sönme (WCAG 2.3.1)', () => {
    const N = 20 * 60,
      seq = Array.from({ length: N }, (_, i) => menuLoops(i / 100, 'pc'));
    for (const key of ['bang', 'fluoOff'] as const) {
      const vals = seq.map((s) => (key === 'bang' ? !s.bang : s.fluoOff));
      expect(vals.some(Boolean)).toBe(true);
      for (let s = 0; s + 100 <= N; s += 10) {
        let edges = 0;
        for (let i = s + 1; i < s + 100; i++) if (vals[i] && !vals[i - 1]) edges++;
        expect(edges).toBeLessThanOrEqual(3);
      }
    }
  });
  it('okuyucu nabzı üç seviye arasında döner', () => {
    const lv = new Set(Array.from({ length: 30 }, (_, i) => menuLoops(i / 10, 'pc').reader));
    expect(lv).toEqual(new Set([0, 1, 2]));
  });
  it('bulutlar kayar (tam sayı, zamanla artar)', () => {
    expect(menuLoops(0, 'pc').cloud).toBe(0);
    expect(menuLoops(10, 'pc').cloud).toBeGreaterThan(menuLoops(5, 'pc').cloud);
  });
  for (const k of KINDS)
    it(`${k}: Murat Bey ilk ${MURAT_FIRST} sn'de, sonra her ${MURAT_PERIOD} sn'de soldan sağa geçer`, () => {
      expect(menuLoops(MURAT_FIRST - 0.1, k).murat).toBeNull();
      const a = menuLoops(MURAT_FIRST + 1, k).murat!,
        b = menuLoops(MURAT_FIRST + 2, k).murat!;
      expect(b.x).toBeGreaterThan(a.x);
      expect(menuLoops(MURAT_FIRST + 1 + MURAT_PERIOD, k).murat).toEqual({
        x: a.x,
        frame: expect.any(Number),
      });
      // turdan sonra sahnede değil, bir sonraki tura kadar
      expect(menuLoops(MURAT_FIRST + MURAT_PERIOD - 0.5, k).murat).toBeNull();
    });
  it('gökyüzü geçişi 0,4 sn, 1/16 adım; aynı modda anında', () => {
    expect(skyAt('story', 'overtime', 0)).toEqual({ from: 'dawn', to: 'night', mix: 0 });
    expect(skyAt('story', 'overtime', SKY_FADE / 2).mix).toBe(0.5);
    expect(skyAt('story', 'overtime', SKY_FADE).mix).toBe(1);
    expect(skyAt('survivor', 'survivor', 0).mix).toBe(1);
    // geçiş ortasında pencerede iki gökyüzü de var (dither)
    const L = MENU_LAYOUT.pc,
      mid = menuArt('pc', { sel: 'overtime', sky: skyAt('story', 'overtime', SKY_FADE / 2), t: 2 }).back,
      dawn = menuArt('pc', still('story')).back,
      night = menuArt('pc', { sel: 'overtime', sky: skyAt('overtime', 'overtime', 1), t: 2 }).back;
    let fromN = 0,
      toN = 0;
    for (let y = 10; y < 20; y++)
      for (let x = 170; x < 210; x++) {
        const p = String(px(mid, L.w, x, y));
        if (p === String(px(dawn, L.w, x, y))) fromN++;
        if (p === String(px(night, L.w, x, y))) toN++;
      }
    expect(fromN).toBeGreaterThan(100);
    expect(toN).toBeGreaterThan(100);
  });
});

describe('lanePersonas', () => {
  const valid = ['pinar', 'mahmut', 'ibo', 'serkan'];
  it('Hikâye Pınar; Survivor son persona (yoksa Erhan); Fazla Mesai Timur', () => {
    expect(lanePersonas('mahmut', valid)).toEqual({ story: 'pinar', survivor: 'mahmut', overtime: 'timur' });
    expect(lanePersonas(null, valid).survivor).toBe('erhan');
    expect(lanePersonas('bozuk', valid).survivor).toBe('erhan');
  });
  it('aynı kişi iki şeritte görünmez (T33d): son persona Pınar ya da Timur ise Survivor Erhan', () => {
    const all = [...valid, 'timur', 'erhan'];
    for (const last of ['pinar', 'timur', 'mahmut', 'erhan', null]) {
      const p = lanePersonas(last, all);
      expect(new Set(Object.values(p)).size).toBe(3);
    }
    expect(lanePersonas('pinar', all).survivor).toBe('erhan');
    expect(lanePersonas('timur', all).survivor).toBe('erhan');
  });
});
