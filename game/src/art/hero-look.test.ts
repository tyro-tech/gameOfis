import { describe, expect, it } from 'vitest';
import { PERSONA, type PersonaId } from '../data';
import { FIG_ACT, FIG_WIND, figureFrame, restFrame } from '../ui/hero-figure';
import { overlap, vsLayout, type VsIn } from '../ui/vs-layout';
import { heroBox } from '../systems/intro-tips';
import { ATLAS_ANCHOR, FIG, heroBody, heroFigure, heroLook, playThrow } from './hero-look';

const IDS = Object.keys(PERSONA) as PersonaId[],
  DRAWN = IDS.filter((id) => heroLook(id));

/** dolu piksellerin kutusu */
function extent(f: { w: number; h: number; pixels(): Uint8ClampedArray }) {
  const d = f.pixels();
  let x0 = f.w,
    x1 = -1,
    y0 = f.h,
    y1 = -1;
  for (let y = 0; y < f.h; y++)
    for (let x = 0; x < f.w; x++)
      if (d[(y * f.w + x) * 4 + 3]) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  return { x0, x1, y0, y1 };
}

describe('kahraman kaydı (hero-look)', () => {
  it('Pınar kayıtlı; kaydı olmayan persona eski çizimle çalışır', () => {
    expect(DRAWN).toContain('pinar');
    for (const id of IDS) if (!heroLook(id)) expect(heroFigure(id)).toBeNull();
  });

  it.each(DRAWN)('%s: animasyon kareleri eksiksiz, boyut tuvalle aynı, ayak atlasla aynı yerde', (id) => {
    const { field } = heroLook(id)!,
      spr = PERSONA[id].spr;
    for (const a of ['idle', 'walk', 'attack', 'hit', 'death'])
      expect(field.anims).toHaveProperty(`${spr}_${a}`);
    for (const [a, d] of Object.entries(field.anims))
      for (let i = 0; i < d.n; i++) {
        const f = field.frames[`${a}_${i}`]?.();
        expect(f, `${a}_${i}`).toBeTruthy();
        expect([f.w, f.h]).toEqual([field.w, field.h]);
      }
    expect(field.hit).toBeLessThan(field.anims[`${spr}_attack`].n);
    // atlas karesinde taban çapanın 2 px altı (y 33 / çapa 31): yeni kare en çok 1 px oynar
    const e = extent(field.frames[`${spr}_idle_0`]());
    expect(
      Math.abs(e.y1 - Math.round(field.anchor.y * field.h) - (33 - ATLAS_ANCHOR[1])),
    ).toBeLessThanOrEqual(1);
  });

  it.each(DRAWN)('%s: büyük figürün ölçüleri çizimle aynı', (id) => {
    const g = heroFigure(id)!;
    expect(g.frames).toHaveLength(Object.keys(FIG).length);
    for (const [i, cols] of [
      [FIG.idle, g.body],
      [FIG.listen, g.body],
      [FIG.wind, [0, g.body[1]]],
      [FIG.after, g.wide],
    ] as const) {
      const e = extent(g.frames[i]());
      expect(e.x0).toBeGreaterThanOrEqual(cols[0]);
      expect(e.x1).toBeLessThan(cols[1]);
      expect(e.y0).toBeGreaterThanOrEqual(g.top);
    }
  });

  it('gövde kutusu kare boyundan bağımsız', () => {
    expect(heroBody({ x: 100, y: 200 })).toEqual({ x: 80, y: 166, width: 40, height: 37 });
  });

  it('atış anı: animasyon elden çıkış karesinden başlar, art arda atışta takılmaz', () => {
    const calls: unknown[] = [],
      ps = {
        anims: { isPlaying: false, currentAnim: null as unknown, currentFrame: null as unknown },
        play: (...a: unknown[]) => calls.push(a),
      };
    playThrow(ps as never, 'pinar');
    expect(calls).toEqual([[{ key: 'pinar_attack', startFrame: heroLook('pinar')!.field.hit }]]);
    ps.anims = { isPlaying: true, currentAnim: { key: 'pinar_attack' }, currentFrame: { index: 3 } };
    playThrow(ps as never, 'pinar');
    expect(calls).toHaveLength(1);
    ps.anims.currentFrame = { index: 6 };
    playThrow(ps as never, 'pinar');
    expect(calls).toHaveLength(2);
    playThrow(ps as never, 'mahmut');
    expect(calls[2]).toEqual([`${PERSONA.mahmut.spr}_attack`, true]);
  });
});

describe('figürün boss sahnesindeki sırası', () => {
  const c = { at: 1000, end: 4000, wind: FIG_WIND, act: FIG_ACT, after: true, calm: false };
  it('yudumla girer → gerilir → fırlatır → story → yine dinler', () => {
    expect(figureFrame(c, 900)).toBe(FIG.listen);
    expect(figureFrame(c, 1000)).toBe(FIG.wind);
    expect(figureFrame(c, 1000 + FIG_WIND)).toBe(FIG.act);
    expect(figureFrame(c, 1000 + FIG_WIND + FIG_ACT)).toBe(FIG.after);
    expect(figureFrame({ ...c, after: false }, 3000)).toBe(FIG.idle);
    expect(figureFrame(c, 4100)).toBe(FIG.idle);
    expect(figureFrame(c, 4000 + 2500)).toBe(FIG.listen);
  });
  it('hareketi azaltta tek poz; bozuk saatte geçerli kare', () => {
    for (const t of [0, 1100, 9000]) expect(figureFrame({ ...c, calm: true }, t)).toBe(FIG.idle);
    for (const t of [-1, NaN, 1e9]) expect([FIG.idle, FIG.listen]).toContain(restFrame(t));
  });
});

describe('boss sahnesinde büyük figürün yeri', () => {
  const safe = { top: 47, bottom: 34, left: 0, right: 0 },
    none = { top: 0, bottom: 0, left: 0, right: 0 },
    SCREENS: [string, VsIn][] = [
      ['390×844', { W: 390, H: 844, s: 1, dpr: 3, safe }],
      ['402×874', { W: 402, H: 874, s: 1, dpr: 3, safe }],
      ['430×932', { W: 430, H: 932, s: 1, dpr: 3, safe }],
      ['375×667', { W: 375, H: 667, s: 1, dpr: 2, safe: none }],
      ['320×568', { W: 320, H: 568, s: 1, dpr: 2, safe: none }],
      ['1024×768', { W: 1024, H: 768, s: 1, dpr: 2, safe: none }],
      ['1280×720', { W: 1280, H: 720, s: 1, dpr: 1, safe: none }],
      ['1440×900', { W: 1440, H: 900, s: 1, dpr: 2, safe: none }],
      ['1920×1080', { W: 1920, H: 1080, s: 1, dpr: 1, safe: none }],
    ];
  for (const id of DRAWN)
    it.each(SCREENS)(`${id} %s: yüz ve bardak ekranda, damga, balon ve plaka yüzü örtmez`, (_n, inp) => {
      const fig = heroFigure(id)!;
      for (const [b, h] of [
        [60, 60],
        [84, 84],
        [110, 90],
      ]) {
        const L = vsLayout({ ...inp, fig }, b, h),
          F = L.heroFig!,
          box = heroBox(L);
        expect(Math.abs(F.sc * inp.dpr - Math.round(F.sc * inp.dpr))).toBeLessThan(1e-6);
        expect(L.heroFace.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.w).toBeLessThanOrEqual(inp.W);
        if (F.after) expect(F.x + fig.wide[0] * F.sc).toBeGreaterThanOrEqual(0);
        const v = L.vs.size;
        expect(
          overlap({ x: L.vs.x - v * 0.75, y: L.vs.y - v * 0.55, w: v * 1.5, h: v * 1.1 }, L.heroFace),
        ).toBe(false);
        expect(overlap(L.heroBub, L.heroFace)).toBe(false);
        expect(L.heroCol.y >= L.heroFace.y + L.heroFace.h || L.heroCol.x >= L.heroFace.x + L.heroFace.w).toBe(
          true,
        );
        if (L.mode === 'pc') expect(L.heroCol.x).toBeGreaterThanOrEqual(box.x + box.w - F.sc);
      }
    });
  it('figürsüz yerleşim değişmez', () => {
    const inp = SCREENS[0][1];
    expect(vsLayout({ ...inp, fig: null }, 80, 80)).toEqual(vsLayout(inp, 80, 80));
    expect(vsLayout(inp, 80, 80).heroFig).toBeUndefined();
  });
});
