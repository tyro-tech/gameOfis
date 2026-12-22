import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PERSONA, type PersonaId } from '../data';
import { figureFrame, listenFrame, moveHit, moveMs, restFrame } from '../ui/hero-figure';
import { FIG_SPILL, overlap, vsLayout, type VsIn } from '../ui/vs-layout';
import { VS, vsPlan } from '../systems/encounter';
import { heroBox, heroPlateY, introFit } from '../systems/intro-tips';
import {
  ATLAS_ANCHOR,
  heroBody,
  heroFigure,
  heroLook,
  isInk,
  playThrow,
  type ArtFrame,
  type FigureFrame,
} from './hero-look';

const IDS = Object.keys(PERSONA) as PersonaId[],
  DRAWN = IDS.filter((id) => heroLook(id));

// mürekkep seti: kareler üretilmiş atlastan okunur (public/assets/heroes*, npm run game:heroes)
type Cell = { frame: { x: number; y: number; w: number; h: number }; anchor: { x: number; y: number } };
type Sheet = { w: number; h: number; px: Uint8Array };
const ROOT = resolve(__dirname, '../..'),
  asset = (f: string) => resolve(ROOT, 'public/assets', f),
  tool = (f: string) => import(/* @vite-ignore */ resolve(ROOT, 'tools', f)),
  JSONS = JSON.parse(readFileSync(asset('heroes.json'), 'utf8')) as {
    textures: { image: string; frames: (Cell & { filename: string })[] }[];
  },
  { decode } = await tool('png-rgba.mjs'),
  SHEETS = JSONS.textures.map((t) => decode(asset(t.image)) as Sheet),
  /** ad → [kare, sayfa] */
  ATLAS = new Map(JSONS.textures.flatMap((t, i) => t.frames.map((f) => [f.filename, [f, i]] as const)));
function atlasFrame(name: string): ArtFrame | undefined {
  const hit = ATLAS.get(name);
  if (!hit) return undefined;
  const f = hit[0].frame,
    SHEET = SHEETS[hit[1]];
  const px = new Uint8ClampedArray(f.w * f.h * 4);
  for (let y = 0; y < f.h; y++) {
    const at = ((f.y + y) * SHEET.w + f.x) * 4;
    px.set(SHEET.px.subarray(at, at + f.w * 4), y * f.w * 4);
  }
  return { w: f.w, h: f.h, pixels: () => px };
}
const draw = (f: FigureFrame): ArtFrame => (typeof f === 'string' ? atlasFrame(f)! : f()),
  fieldFrame = (id: PersonaId, name: string) => {
    const { frames } = heroLook(id)!.field;
    return frames ? frames[name]?.() : atlasFrame(name);
  };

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
  it('on bir personanın hepsi kayıtlı', () => {
    expect(DRAWN).toEqual(IDS);
  });

  it.each(DRAWN)('%s: animasyon kareleri eksiksiz, boyut tuvalle aynı, ayak atlasla aynı yerde', (id) => {
    const { field } = heroLook(id)!,
      spr = PERSONA[id].spr;
    for (const a of ['idle', 'walk', 'attack', 'hit', 'death'])
      expect(field.anims).toHaveProperty(`${spr}_${a}`);
    for (const [a, d] of Object.entries(field.anims))
      for (let i = 0; i < d.n; i++) {
        const f = fieldFrame(id, `${a}_${i}`)!;
        expect(f, `${a}_${i}`).toBeTruthy();
        expect([f.w, f.h]).toEqual([field.w, field.h]);
      }
    expect(field.hit).toBeLessThan(field.anims[`${spr}_attack`].n);
    // atlas karesinde taban çapanın 2 px altı (y 33 / çapa 31): yeni kare en çok 1 px oynar
    const e = extent(fieldFrame(id, `${spr}_idle_0`)!);
    expect(
      Math.abs(e.y1 - Math.round(field.anchor.y * field.h) - (33 - ATLAS_ANCHOR[1])),
    ).toBeLessThanOrEqual(1);
  });

  it.each(DRAWN)('%s: büyük figürün ölçüleri çizimle aynı', (id) => {
    const g = heroFigure(id)!,
      used = [g.idle, ...g.listen, ...g.move.map((m) => m[0]), ...g.talk];
    // çizilen her kare bir rolde: hiçbiri düşmez, hiçbiri iki kez geçmez
    expect([...used].sort((a, b) => a - b)).toEqual(g.frames.map((_, i) => i));
    expect(g.hit).toBeLessThan(g.move.length);
    expect(g.loop ?? 1).toBeLessThanOrEqual(g.listen.length);
    expect(moveHit(g)).toBeGreaterThanOrEqual(190); // atılmanın gerilme payı (vs-intro POSE_HIT)
    const e = extent(draw(g.frames[g.idle]));
    expect(e.x0).toBeGreaterThanOrEqual(g.body[0]);
    expect(e.x1).toBeLessThan(g.body[1]);
    expect(e.y0).toBe(g.top);
    // söz kareleri `wide` içinde (kenarda en çok birkaç sütun omuz)
    for (const k of g.talk) {
      const t = extent(draw(g.frames[k]));
      expect(t.x0).toBeGreaterThanOrEqual(g.wide[0] - FIG_SPILL);
      expect(t.x1).toBeLessThanOrEqual(g.wide[1]);
    }
  });

  it('mürekkep atlası çizimle aynı; kırmızıysa: npm run game:heroes', { timeout: 180_000 }, async () => {
    const { heroPages, HERO_W } = await tool('hero-atlas.mjs'),
      a = (await heroPages()) as { pages: Sheet[]; json: unknown };
    expect(JSONS, 'npm run game:heroes').toEqual(a.json);
    a.pages.forEach((p, i) => {
      expect([SHEETS[i].w, SHEETS[i].h]).toEqual([p.w, p.h]);
      expect(Buffer.compare(SHEETS[i].px, p.px), 'npm run game:heroes').toBe(0);
      expect(Math.max(p.w, p.h)).toBeLessThanOrEqual(HERO_W);
    });
  });

  it('mürekkep seti: figür, avatar ve saha kareleri atlasta, çapa kayıtla aynı', () => {
    const ink = DRAWN.filter((id) => isInk(heroFigure(id)!));
    expect(ink).toEqual(IDS); // on biri de mürekkep
    for (const id of ink) {
      const { field, figure, avatar } = heroLook(id)!;
      expect(field.frames, id).toBeNull();
      expect(figure.frames.map((f) => draw(f) && [draw(f).w, draw(f).h])).toEqual(
        figure.frames.map(() => [figure.w, figure.h]),
      );
      expect([atlasFrame(avatar!)?.w, atlasFrame(avatar!)?.h]).toEqual([64, 72]);
      expect(ATLAS.get(`${id}_idle_0`)?.[0].anchor).toEqual(field.anchor);
      // bütün kareler `wide` içinde: boss sahnesinde figür sığıyorsa hiçbir kare kenarda kesilmez
      for (const f of figure.frames) {
        const e = extent(draw(f));
        expect(e.x0, `${id} ${String(f)}`).toBeGreaterThanOrEqual(figure.wide[0]);
        expect(e.x1, `${id} ${String(f)}`).toBeLessThan(figure.wide[1]);
      }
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
  });
});

describe('figürün boss sahnesindeki sırası', () => {
  const clock = (id: PersonaId) => {
    const p = vsPlan('Menüyü ben yazarım. Sırayı da.', 'Ben kuyrukta beklemem.');
    return {
      g: heroFigure(id)!,
      p,
      c: {
        from: p.heroAt!,
        at: p.moveAt,
        typed: p.replyAt + 400,
        end: p.replyRead,
        talk: true,
        calm: false,
      },
    };
  };
  it.each(DRAWN)(
    '%s: boss konuşurken bütün dinleme kareleri, sonra bütün imza kareleri, sonra kendi lafı',
    (id) => {
      const { g, p, c } = clock(id),
        seen: number[] = [];
      for (let t = c.from; t < c.end; t += 10) {
        const f = figureFrame(g, c, t);
        if (seen[seen.length - 1] !== f) seen.push(f);
      }
      const want = [...g.listen, ...g.move.map((m) => m[0]), g.talk[0]],
        tail = seen.indexOf(g.move[0][0]);
      expect(seen.slice(0, g.listen.length)).toEqual(g.listen);
      expect(seen.slice(tail, tail + g.move.length + 1)).toEqual(want.slice(g.listen.length));
      expect(seen[seen.length - 1]).toBe(g.talk[g.talk.length - 1]);
      // boss sözünü bitirene dek yalnız dinler; hareket kart kapanmadan biter, lafına da süre kalır
      for (let t = c.from; t <= p.sayEnd; t += 10) expect(g.listen).toContain(figureFrame(g, c, t));
      expect(c.at + moveMs(g) + 700).toBeLessThan(p.holdMs);
    },
  );
  it('kahraman boss lafının %35–40’ında girer; söz ve süre değişmez', () => {
    const { p } = clock('pinar'),
      share = (p.heroAt! - p.sayAt) / (p.sayEnd - p.sayAt);
    expect(share).toBeGreaterThanOrEqual(0.35);
    expect(share).toBeLessThanOrEqual(0.4);
    expect(p.replyAt).toBe(p.sayEnd + VS.heroGap + VS.replyAfter);
  });
  it('söz karesi sığmıyorsa bekleyiş; hareketi azaltta tek poz; bozuk saatte geçerli kare', () => {
    const { g, c } = clock('erhan'),
      ok = g.frames.map((_, i) => i);
    expect(figureFrame(g, { ...c, talk: false }, c.at + moveMs(g) + 10)).toBe(g.idle);
    for (const t of [0, 1100, 9000]) expect(figureFrame(g, { ...c, calm: true }, t)).toBe(g.idle);
    for (const t of [-1, NaN, 1e9]) {
      expect([g.idle, g.listen[0]]).toContain(restFrame(g, t));
      expect(ok).toContain(figureFrame(g, c, t));
      expect(g.listen).toContain(listenFrame(g, t));
    }
    // baş sallama (3, 4) dönüşümlü sürer
    expect([5, 6, 7, 8].map((i) => listenFrame(g, i * 420 + 1))).toEqual(
      [4, 3, 4, 3].map((_, i) => g.listen[2 + ((i + 1) % 2)]),
    );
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
        // kenardan taşma yalnız omuz ve parmak ucu payı kadar
        const spill = isInk(fig) ? 0 : FIG_SPILL; // mürekkep figürü hiçbir karede taşmaz
        expect(F.x + (fig.wide[0] + spill) * F.sc).toBeGreaterThanOrEqual(0);
        expect(F.x + (fig.wide[1] - spill) * F.sc).toBeLessThanOrEqual(inp.W);
        expect(L.heroFace.x + L.heroFace.w).toBeLessThanOrEqual(inp.W);
        const v = L.vs.size;
        expect(
          overlap({ x: L.vs.x - v * 0.75, y: L.vs.y - v * 0.55, w: v * 1.5, h: v * 1.1 }, L.heroFace),
        ).toBe(false);
        expect(overlap(L.heroBub, L.heroFace)).toBe(false);
        if (L.mode === 'phone') {
          // ad plakası balonun altında: figürün gövdesine ve elindeki eşyaya değmez
          const fit = introFit(
              { ...inp, fig },
              { sayH: b, repH: h, plate: null, colTop: () => 0, tipsH: null },
            ),
            y = heroPlateY(inp, fit, 26);
          if (y != null) {
            expect(y).toBeGreaterThanOrEqual(fit.heroBub.y + h);
            expect(y).toBeGreaterThanOrEqual(heroBox(fit.L).y + heroBox(fit.L).h - fit.L.heroFig!.sc);
            expect(y + 26).toBeLessThanOrEqual(inp.H - inp.safe.bottom);
          } else expect(inp.H < 700 || h > 60).toBe(true); // uzun telefonda kısa lafta her zaman yer var
        }
        if (L.mode === 'pc') expect(L.heroCol.x).toBeGreaterThanOrEqual(box.x + box.w - F.sc);
      }
    });
  it('figürsüz yerleşim değişmez', () => {
    const inp = SCREENS[0][1];
    expect(vsLayout({ ...inp, fig: null }, 80, 80)).toEqual(vsLayout(inp, 80, 80));
    expect(vsLayout(inp, 80, 80).heroFig).toBeUndefined();
  });
});
