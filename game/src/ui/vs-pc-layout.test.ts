import { describe, expect, it } from 'vitest';
import BOSS_PAGES from '../../public/assets/bosses.json';
import { ENTRANCES } from '../art/boss-entrances';
import { heroFigure, type HeroFigure } from '../art/hero-look';
import { PERSONA, type PersonaId } from '../data';
import { introFit, skipHintBox } from '../systems/intro-tips';
import { figureReach, seatRect, stageFit } from './entrance-layout';
import { pickScale } from './layout';
import {
  armBox,
  boltY,
  bubBox,
  overlap,
  pcStamp,
  sideCorner,
  stampBox,
  vsFrame,
  vsLayout,
  type VsIn,
} from './vs-layout';

/** PC boss sahnesi (CEO 2026-12-23): önce figürler, balon artan yere. */
const SCREENS = [
  [1920, 1080, 1],
  [1440, 900, 1],
  [1440, 900, 2],
  [1280, 720, 1],
  [1366, 768, 1],
  [960, 540, 1],
  [2560, 1440, 1],
] as const;
const BOSSES = Object.entries(ENTRANCES).map(([n, a]) => {
  const { rest } = BOSS_PAGES[`ent_${n}` as 'ent_mute'];
  return { n, a, reach: figureReach(a, rest as [number, number, number]) };
});
const HEROES = (Object.keys(PERSONA) as PersonaId[]).flatMap((id) => {
  const g = heroFigure(id);
  return g ? [[id, g] as [string, HeroFigure]] : [];
});
const base = (W: number, H: number, dpr: number, fig: HeroFigure): VsIn => {
  const s = pickScale('DESKTOP', W, H, dpr);
  return { W: W / s, H: H / s, s, dpr, safe: { top: 0, bottom: 0, left: 0, right: 0 }, fig };
};
/** balon boyları: PC'de 21 px yazı (alçak ekranda 17), iki ve üç satır */
const sayH = (inp: VsIn, lines: number) => Math.round((vsFrame(inp).small ? 22 : 27) * lines + 24);

describe.each(SCREENS)('PC boss sahnesi %i×%i @%i', (W, H, dpr) => {
  const all = HEROES.flatMap(([id, fig]) =>
    BOSSES.flatMap(({ n, a, reach }) => {
      const i0 = base(W, H, dpr, fig),
        inp: VsIn = { ...i0, boss: { ...reach, k: stageFit(a, i0).k } };
      return [2, 3].map((k) => ({
        at: `${id} ${n} ${k} satır`,
        inp,
        a,
        reach,
        fig,
        L: vsLayout(inp, sayH(inp, k), sayH(inp, k)),
      }));
    }),
  );
  it('kahraman ekranın en az %45’i (en çok ~%60), sol alta basar; boss %55–65, sağ üstte', () => {
    for (const { at, inp, L, reach } of all) {
      const b = L.heroFig!.box,
        top = L.boss.y + reach.y0 * L.sc,
        mid = L.boss.x + ((reach.x0 + reach.x1) / 2) * L.sc,
        boss = Math.min(boltY(L.bolt, mid), L.boss.y + 126 * L.sc) - top;
      // herkes aynı ölçekte: kısa saçlılar (Mahmut, İbrahim, Nuri) 1080p'de %44,2–44,4
      expect(b.h / inp.H, at).toBeGreaterThanOrEqual(0.44);
      expect(b.h / inp.H, at).toBeLessThanOrEqual(0.615);
      expect(b.y + b.h, at).toBeCloseTo(inp.H, 0);
      expect(b.x, at).toBeLessThan(inp.W * 0.1);
      // 960×540 tek yoğunlukta ince piksel boss 2 katta kalır (3 kat figür pikselini bölerdi)
      expect(boss / inp.H, at).toBeGreaterThanOrEqual(H < 600 ? 0.43 : 0.55);
      expect(boss / inp.H, at).toBeLessThanOrEqual(0.65);
      expect(L.boss.x + reach.x1 * L.sc, at).toBeLessThanOrEqual(inp.W);
      expect(top, at).toBeGreaterThanOrEqual(0);
    }
  });
  it('figür pikseli tam sayı cihaz pikseli; bütün kahramanlar aynı ölçekte', () => {
    const units = new Set<number>();
    for (const { at, inp, L, fig } of all) {
      const px = L.heroFig!.sc * inp.s * inp.dpr;
      expect(px, at).toBeCloseTo(Math.round(px), 6);
      expect(L.sc * inp.s * inp.dpr, at).toBeCloseTo(Math.round(L.sc * inp.s * inp.dpr), 6);
      units.add(Math.round((px * fig.w) / 120));
    }
    expect(units.size).toBe(1);
  });
  it('boss kesitten önceki ölçeğiyle VS’e geçer (boy sıçramaz)', () => {
    for (const { at, inp, L, a } of all) expect(L.sc, at).toBe(stageFit(a, inp).sc);
  });
  it('balonlar (üç satırda da) ekranda; yüzlere, figüre, aksesuara, birbirine ve damgaya değmez', () => {
    for (const { at, inp, L, a } of all) {
      const hb = bubBox(L.heroBub),
        bb = bubBox(L.bossBub),
        hero = L.heroFig!.box,
        vs = stampBox(pcStamp(L, inp, [L.bossFace, hero, hb, bb]));
      for (const r of [hb, bb]) {
        expect(r.x, at).toBeGreaterThanOrEqual(0);
        expect(r.y, at).toBeGreaterThanOrEqual(0);
        expect(r.x + r.w, at).toBeLessThanOrEqual(inp.W);
        expect(r.y + r.h, at).toBeLessThanOrEqual(inp.H);
        expect(overlap(r, L.heroFace), at).toBe(false);
        expect(overlap(r, L.bossFace), at).toBe(false);
        expect(overlap(r, seatRect(a, L, a.vs.keep!)), at).toBe(false);
        expect(overlap(r, vs), at).toBe(false);
      }
      expect(overlap(hb, hero), at).toBe(false); // fırlatma yayı dahil bütün kareler
      expect(overlap(hb, bb), at).toBe(false);
      expect(overlap(vs, L.heroFace), at).toBe(false);
      expect(overlap(vs, L.bossFace), at).toBe(false);
    }
  });
});

describe('PC boss sahnesi: ince piksel basamağı', () => {
  it('bossun ayakları kesitin altında kalır (1280×720 ve üstü)', () => {
    for (const [W, H, dpr] of SCREENS.filter((s) => s[1] >= 720))
      for (const { n, a, reach } of BOSSES) {
        const i = base(W, H, dpr, heroFigure('pinar')!),
          { sc } = vsFrame(i, stageFit(a, i).k);
        expect(((a.foot - a.vs.at[1] - reach.y0) * sc) / i.H, `${n} ${W}`).toBeGreaterThanOrEqual(0.605);
        // başı da ekranda: yüz kutusunun üstü sahnenin içinde
        expect(0.965 * i.H - (a.foot - a.main[1]) * sc, `${n} ${W}`).toBeGreaterThanOrEqual(0);
      }
  });
});

describe('PC boss sahnesi: geçme etiketi', () => {
  it.each(SCREENS)('%i×%i @%i: "Geç ▸ Enter" balonun altında kalmaz', (W, H, dpr) => {
    for (const { n, a, reach } of BOSSES)
      for (const lines of [2, 3]) {
        const i0 = base(W, H, dpr, heroFigure('pinar')!),
          inp: VsIn = { ...i0, boss: { ...reach, k: stageFit(a, i0).k } },
          h = sayH(inp, lines),
          fit = introFit(inp, {
            sayH: h,
            repH: h,
            plate: null,
            colTop: (L) => L.bossBub.y + h + 17,
            tipsH: null,
          });
        expect(skipHintBox(inp, fit, h, 76, 18), `${n} ${lines}`).not.toBeNull();
      }
  });
});

describe('PC boss sahnesi: gündem plakası ve ilk-kez ipuçları', () => {
  it.each(SCREENS)('%i×%i @%i: plaka ve çizilen ipucu ekranda, balona ve kahramana değmez', (W, H, dpr) => {
    for (const { n, a, reach } of BOSSES)
      for (const lines of [2, 3]) {
        const i0 = { ...base(W, H, dpr, heroFigure('pinar')!), mod: true },
          inp: VsIn = { ...i0, boss: { ...reach, k: stageFit(a, i0).k }, card: { boss: 330, hero: 330 } },
          text = (chars: number) => (w: number, px: number) =>
            Math.ceil((chars * px * 0.55) / w) * Math.round(px * 1.2),
          fit = introFit(inp, {
            sayH: sayH(inp, lines),
            repH: sayH(inp, lines),
            plate: (w) => 34 + 22 * Math.ceil(150 / w) + 17 * Math.ceil(250 / w),
            colTop: (L) => L.bossBub.y + L.bossBub.h + 17,
            leadH: text(24),
            tipsH: text(70),
          }),
          bub = { ...fit.heroBub };
        for (const r of [fit.plate, fit.lead, fit.tips]) {
          if (!r) continue;
          expect(r.x, n).toBeGreaterThanOrEqual(0);
          expect(r.x + r.w, n).toBeLessThanOrEqual(inp.W);
          expect(r.y, n).toBeGreaterThanOrEqual(0);
          expect(r.y + r.h, n).toBeLessThanOrEqual(inp.H);
          expect(overlap(r, bub), n).toBe(false);
          expect(overlap(r, fit.L.heroFig!.box), n).toBe(false);
          expect(overlap(r, fit.L.bossFace), n).toBe(false);
        }
        expect(fit.plate, n).not.toBeNull();
      }
  });
});

describe('PC boss sahnesi: ipucu hiç düşmez, damga kola binmez (2026-12-23)', () => {
  it.each(SCREENS)('%i×%i @%i', (W, H, dpr) => {
    for (const [id, fig] of HEROES)
      for (const { n, a, reach } of BOSSES)
        for (const plateW of [110, 170]) {
          const at = `${id} ${n} ${plateW}`,
            i0 = base(W, H, dpr, fig),
            inp: VsIn = { ...i0, boss: { ...reach, k: stageFit(a, i0).k }, card: { boss: 260, hero: 260 } },
            // ad plakası balonun solunda ya da (dar kalırsa) üstünde, sağa yaslı (ui/vs-intro.ts)
            plate = (L: ReturnType<typeof vsLayout>) => ({
              x: L.bossCol.x + L.bossCol.w - plateW,
              y: 10,
              w: plateW,
              h: 60,
            }),
            fit = introFit(inp, {
              sayH: sayH(inp, 2),
              repH: sayH(inp, 2),
              plate: null,
              colTop: (L) => L.bossBub.y + L.bossBub.h + 17,
              colSide: (L) => sideCorner(L, plate(L)),
              leadH: (w, px) => Math.ceil((40 * px * 0.5) / w) * Math.round(px * 1.3),
              tipsH: null,
            }),
            arm = armBox(seatRect(a, fit.L, a.vs.keep!), inp.H),
            vs = stampBox(
              pcStamp(fit.L, inp, [fit.L.bossFace, fit.L.heroFig!.box, bubBox(fit.L.bossBub), arm]),
            );
          expect(fit.lead, at).toBeTruthy();
          expect(overlap(fit.lead!, bubBox(fit.L.bossBub)), at).toBe(false);
          expect(fit.lead!.x, at).toBeGreaterThanOrEqual(0);
          expect(overlap(vs, arm), at).toBe(false);
        }
  });
  it('köşe: plaka balonun üstündeyse ikisinin solu, solundaysa plakanın altı; dar kalırsa yok', () => {
    const L = { bossBub: { x: 200, y: 80, w: 240, h: 70, style: 'boss' } } as unknown as ReturnType<
        typeof vsLayout
      >,
      bub = bubBox(L.bossBub).x;
    expect(sideCorner(L, { x: 270, y: 10, w: 160, h: 60 })).toMatchObject({ y: 14 });
    expect(sideCorner(L, { x: 20, y: 10, w: bub - 40, h: 60 })).toMatchObject({ y: 78 });
    expect(
      sideCorner({ ...L, bossBub: { ...L.bossBub, x: 90 } }, { x: 270, y: 10, w: 160, h: 60 }),
    ).toBeNull();
  });
});
