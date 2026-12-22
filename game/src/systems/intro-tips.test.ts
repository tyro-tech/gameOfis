import { describe, expect, it } from 'vitest';
import { BOSS_ATK } from '../data';
import {
  INTRO_EDGE,
  INTRO_TIP_MAX,
  INTRO_TIP_PX,
  bossAtkTips,
  figLow,
  heroBox,
  introFit,
  introTips,
  skipHintBox,
} from './intro-tips';
import {
  VS_BRANCH_W,
  VS_CORE,
  VS_GLOW,
  VS_GLOW_OUT,
  VS_JITTER,
  VS_K_MIN,
  VS_SPIKE,
  overlap,
  vsBand,
  vsLayout,
  type Rect,
  type VsIn,
  type VsLayout,
} from '../ui/vs-layout';

describe('intro-tips (T21: boss ipucu giriş kartında)', () => {
  it('saldırı ipuçları veriden: Bedo lazer + halka, CEO halka, Hayro kepçe; ipucusuz boss boş', () => {
    expect(bossAtkTips('bedo')).toEqual(['bedoLaser', 'bossRing']);
    expect(bossAtkTips('gm')).toContain('bossRing');
    expect(bossAtkTips('kuyruk')).toContain('kepce');
    expect(bossAtkTips('yok-boyle-boss')).toEqual([]);
  });

  it('önce saldırı ipucu, sonra gündem maddesi; görülmüş atlanır; kısa VS hiç', () => {
    // Bedo ilk karşılaşma: lazer ipucu önce (T27c); INTRO_TIP_MAX = 2'de gündem maddesi sığmaz
    expect(introTips({ type: 'bedo', mod: true })).toEqual(['bedoLaser', 'bossRing']);
    expect(introTips({ type: 'bedo', mod: false })).toEqual(['bedoLaser', 'bossRing']);
    expect(introTips({ type: 'bedo', mod: true, seen: ['bedoLaser'] })).toEqual(['bossRing', 'bossmod']);
    expect(introTips({ type: 'bedo', mod: true, seen: ['bedoLaser', 'bossmod'] })).toEqual(['bossRing']);
    expect(introTips({ type: 'bedo', mod: true, seen: ['bedoLaser', 'bossRing'] })).toEqual(['bossmod']);
    expect(introTips({ type: 'bedo', mod: true, seen: ['bedoLaser', 'bossmod', 'bossRing'] })).toEqual([]);
    expect(introTips({ type: 'bedo', mod: true, short: true })).toEqual([]);
  });

  it('en çok INTRO_TIP_MAX satır; bilinmeyen tip kimliği atlanır', () => {
    const data = {
      ...BOSS_ATK,
      bosses: {
        x: [
          { ...BOSS_ATK.bosses.bedo[2], id: 'a', tip: 'bossRing' },
          { ...BOSS_ATK.bosses.bedo[2], id: 'b', tip: 'kepce' },
          { ...BOSS_ATK.bosses.bedo[2], id: 'c', tip: 'boyle-ipucu-yok' },
        ],
      },
    } as typeof BOSS_ATK;
    expect(bossAtkTips('x', data)).toEqual(['bossRing', 'kepce']);
    expect(introTips({ type: 'x', mod: true }, data)).toHaveLength(INTRO_TIP_MAX);
  });
});

// --- T22: VS kartında ipucu ve gündem plakası her telefonda sığar ---
/** cihaz: CSS boyutu, DPR, güvenli alan üst/alt (kare aracındaki `?sa=` ile aynı) */
const dev = (W: number, H: number, dpr: number, top: number, bottom: number): VsIn => ({
  W,
  H,
  s: 1,
  dpr,
  safe: { top, bottom, left: 0, right: 0 },
});
const PHONES: [string, VsIn][] = [
  ['320×568', dev(320, 568, 3, 20, 0)],
  ['375×667', dev(375, 667, 3, 20, 0)],
  ['390×844', dev(390, 844, 3, 47, 34)],
];
// metin ölçümü (Rubik yaklaşığı: ortalama karakter 0,55 em, satır 1,36 em; kontur payı 3)
const TIPS = ['Kepçe yakına savrulur. Mesafeni koru.', "Bu madde yalnız bu boss'a, yalnız bugün."];
const textH = (lines: readonly string[], w: number, px: number) =>
  lines.reduce((h, t) => h + Math.max(1, Math.ceil((t.length * px * 0.55) / w)) * px * 1.36, 0) + 3;
/** gündem plakası (UIScene.modPlate): etiket 10 + ad 17 px + satır 13 px (Rubik ~0,5 em), en az 58; 292'de 63 (kare) */
const lines = (t: string, w: number, px: number) => Math.max(1, Math.ceil((t.length * px * 0.5) / w));
const plateH = (w: number) =>
  Math.max(
    58,
    14 +
      lines('Toplantı Uzatıldı', w - 24, 17) * 21 +
      lines('Yarıda bir kez toparlanır. Son bir konu.', w - 24, 13) * 17 +
      11,
  );
/** boss ad bloğu (plaka + alt yazı): dar sütunda "HAYRO / ŞEF" iki satır */
const colTop = (L: VsLayout) => L.bossCol.y + (L.bossCol.w < 170 ? 92 : 56) + 8;
const SAY = 66, // iki satır boss sözü
  REP = 66; // iki satır kahraman cevabı
const inside = (r: Rect, inp: VsIn) =>
  r.x >= 0 && r.y >= inp.safe.top && r.x + r.w <= inp.W && r.y + r.h <= inp.H - inp.safe.bottom;
/** balon kutusu dikeniyle (kuyruk yukarı: üstte; alt kenara diken payı) */
const bub = (r: Rect): Rect => ({ x: r.x, y: r.y - VS_SPIKE - 14, w: r.w, h: r.h + VS_SPIKE * 2 + 14 });

describe.each(PHONES)('introFit (T22): %s', (_n, inp) => {
  const fit = (o: { plate?: boolean; tips?: readonly string[]; rep?: number }) =>
    introFit(inp, {
      sayH: SAY,
      repH: o.rep ?? REP,
      plate: o.plate === false ? null : plateH,
      colTop,
      tipsH: o.tips?.length ? (w, px) => textH(o.tips!, w, px) : null,
    });

  it('ipucu (iki satır) her zaman gösterilir, punto ≥ 12; kahraman balonuna ve gündem plakasına binmez', () => {
    for (const plate of [true, false])
      for (const rep of [REP, 0]) {
        const f = fit({ plate, tips: TIPS, rep });
        expect(f.tips).not.toBeNull();
        const t = f.tips!;
        expect(t.px).toBeGreaterThanOrEqual(INTRO_TIP_PX.min);
        expect(inside(t, inp)).toBe(true);
        if (rep) {
          expect(overlap(t, bub(f.heroBub))).toBe(false);
          // balon ekranın içinde, yüzün yalnız alt kenarına (çeneye) biner
          expect(inside(f.heroBub, inp)).toBe(true);
          expect(f.heroBub.y).toBeGreaterThanOrEqual(f.L.heroFace.y + f.L.heroFace.h - 24);
        }
        if (f.plate) expect(overlap(t, f.plate)).toBe(false);
        // sütunda: kahramanın yüz çerçevesine inmez (sütun en çok saçın üstüne dek uzar)
        if (t.at === 'col') expect(t.y + t.h).toBeLessThanOrEqual(f.L.heroFace.y);
        else expect(t.w).toBeGreaterThan(f.L.bossCol.w); // altta geniş: daha az satır
      }
  });

  it('gündem plakası ekranın içinde (genişlik ve alt kenar), kahraman balonunun altında', () => {
    for (const tips of [TIPS, []]) {
      const f = fit({ tips });
      const p = f.plate!;
      expect(p.x).toBeGreaterThanOrEqual(INTRO_EDGE);
      expect(p.x + p.w).toBeLessThanOrEqual(inp.W - INTRO_EDGE);
      expect(p.y + p.h).toBeLessThanOrEqual(inp.H - inp.safe.bottom);
      expect(p.y).toBeGreaterThanOrEqual(f.heroBub.y + f.heroBub.h + VS_SPIKE);
      expect(f.low).toBeGreaterThanOrEqual(p.y + p.h);
    }
  });

  it('yerleşim tam sayı ölçekte kalır; kahraman balonu yer ayırma için şişse de çizilen boyu gerçek', () => {
    const f = fit({ tips: TIPS });
    expect(Number.isInteger(f.L.kDev)).toBe(true);
    // kural ×3; ipucu sığmazsa (320) bir basamak, ×2'ye dek
    expect(f.L.kCss).toBeGreaterThanOrEqual(Math.max(VS_K_MIN, vsLayout(inp, SAY, REP).kCss - 1));
    expect(f.heroBub.h).toBe(REP);
  });
});

describe('introFit (T22) sınır durumları', () => {
  it('320×568 (T23): ipucu ayırıcıyı geçmez; büst bir basamak küçülür (×2), ipucu balon + plakanın altında', () => {
    const f = introFit(PHONES[0][1], {
      sayH: SAY,
      repH: REP,
      plate: plateH,
      colTop,
      tipsH: (w, px) => textH(TIPS, w, px),
    });
    expect(f.tips?.at).toBe('below');
    expect(f.L.kCss).toBe(VS_K_MIN);
    expect(f.heroColBottom).toBeNull(); // sıkışık kip gerekmedi: ad bloğu yerinde
    expect(f.tips!.y).toBeGreaterThanOrEqual(f.plate!.y + f.plate!.h);
    // küçük büstte de VS damgası (orantılı) iki yüze binmez
    const L = f.L,
      vs: Rect = {
        x: L.vs.x - L.vs.size * 0.75,
        y: L.vs.y - L.vs.size * 0.55,
        w: L.vs.size * 1.5,
        h: L.vs.size * 1.1,
      };
    expect(L.vs.size).toBeLessThan(72);
    for (const face of [L.bossFace, L.heroFace]) expect(overlap(vs, face)).toBe(false);
  });
  it('320×568 ipucusuz (yalnız gündem plakası): T22 sıkışık kip aynen (büst ×3, balon yukarı, ad bloğu üstünde)', () => {
    const f = introFit(PHONES[0][1], { sayH: SAY, repH: REP, plate: plateH, colTop, tipsH: null });
    expect(f.L.kCss).toBe(3);
    expect(f.heroBub.y).toBeLessThan(f.L.heroBub.y);
    expect(f.heroColBottom).not.toBeNull();
    expect(f.heroColBottom!).toBeLessThanOrEqual(f.heroBub.y - VS_SPIKE);
    expect(f.heroBub.tip.y).toBeLessThan(f.heroBub.y);
  });
  it('375×667: yer yetiyorsa sıkışık kip yok (ad bloğu yerinde)', () => {
    const f = introFit(PHONES[1][1], {
      sayH: SAY,
      repH: REP,
      plate: plateH,
      colTop,
      tipsH: (w, px) => textH(TIPS, w, px),
    });
    expect(f.heroColBottom).toBeNull();
  });
  it('geniş sütunda kısa ipucu boss sütununda kalır', () => {
    const big = dev(430, 932, 3, 59, 34);
    const f = introFit(big, {
      sayH: SAY,
      repH: REP,
      plate: null,
      colTop,
      tipsH: (w, px) => textH(['Kısa.'], w, px),
    });
    expect(f.tips?.at).toBe('col');
  });
  it('ipucu ve plaka yokken eski yerleşim (vsLayout ile aynı)', () => {
    const inp = PHONES[1][1];
    const f = introFit(inp, { sayH: SAY, repH: REP, plate: null, colTop, tipsH: null });
    expect(f.tips).toBeNull();
    expect(f.plate).toBeNull();
    expect(f.heroBub.y).toBe(f.L.heroBub.y);
  });
  it('NaN ölçüm donma yapmaz (ipucu yine bir kutu alır)', () => {
    const f = introFit(PHONES[0][1], {
      sayH: SAY,
      repH: NaN,
      plate: () => NaN,
      colTop: () => NaN,
      tipsH: () => NaN,
    });
    expect(f.L).toBeTruthy();
  });
});

// --- T23: ipucu ayırıcı şeride (zigzag + parıltı + dallar) ve kahraman büstüne binmez ---
describe('vsBand (T23): ayırıcı şeridin kapsamı drawBolt ölçüleriyle', () => {
  it('kesitin her noktası ± (çekirdek + parıltı + dış parıltı + titreşim) bandın içinde; dal kalınlığı dahil', () => {
    const L = vsLayout(PHONES[0][1], SAY, REP),
      pad = VS_CORE + VS_GLOW + VS_GLOW_OUT + VS_JITTER;
    for (const [x0, x1] of [
      [0, 320],
      [10, 160],
      [160, 320],
    ]) {
      const b = vsBand(L, x0, x1);
      for (const p of L.bolt)
        if (p.x >= x0 && p.x <= x1) {
          expect(b.top).toBeLessThanOrEqual(p.y - pad);
          expect(b.bottom).toBeGreaterThanOrEqual(p.y + pad);
        }
      for (const br of L.branches)
        for (const p of br)
          if (p.x >= x0 && p.x <= x1) {
            expect(b.top).toBeLessThanOrEqual(p.y - VS_BRANCH_W / 2);
            expect(b.bottom).toBeGreaterThanOrEqual(p.y + VS_BRANCH_W / 2);
          }
    }
  });
  it('boş kesit donma yapmaz', () => {
    const b = vsBand({ bolt: [], branches: [] }, 0, 100);
    expect(Number.isFinite(b.top)).toBe(true);
  });
});

describe.each(PHONES)('introFit (T23): %s ipucu ayırıcıya ve kahraman büstüne binmez', (_n, inp) => {
  it.each([
    ['plaka + cevap', true, REP],
    ['plakasız', false, REP],
    ['cevapsız', true, 0],
    ['tek ipucu', true, REP, [TIPS[0]]],
    ['kısa ipucu', true, REP, ['Kısa.']],
  ] as const)('%s', (_k, plate, rep, tips: readonly string[] = TIPS) => {
    const f = introFit(inp, {
      sayH: SAY,
      repH: rep,
      plate: plate ? plateH : null,
      colTop,
      tipsH: (w, px) => textH(tips, w, px),
    });
    const t = f.tips!;
    expect(t).not.toBeNull();
    expect(t.px).toBeGreaterThanOrEqual(INTRO_TIP_PX.min);
    // ayırıcı şerit (ipucunun x aralığında): ipucu tamamen üstünde ya da tamamen altında
    const band = vsBand(f.L, t.x, t.x + t.w);
    expect(t.y + t.h <= band.top || t.y >= band.bottom).toBe(true);
    // sütundaysa boss yarısında (şeridin üstünde)
    if (t.at === 'col') expect(t.y + t.h).toBeLessThanOrEqual(band.top);
    // kahraman büstü (rim dahil)
    expect(overlap(t, heroBox(f.L))).toBe(false);
    expect(inside(t, inp)).toBe(true);
  });
});

// --- T24: gri oyuncu ipucu ("Kuyruğu kes, şefi vur.") 320'de de görünür ---
const LEAD = ['Kuyruğu kes, şefi vur.'];
/** VS damgası (döndürülmüş kare; vs-intro çizimiyle aynı kaba kutu) */
const vsBox = (L: VsLayout): Rect => ({
  x: L.vs.x - L.vs.size * 0.75,
  y: L.vs.y - L.vs.size * 0.55,
  w: L.vs.size * 1.5,
  h: L.vs.size * 1.1,
});
describe.each(PHONES)('introFit (T24): %s gri oyuncu ipucu', (_n, inp) => {
  it.each([
    ['boss ipucu + plaka + cevap', TIPS, true, REP],
    ['boss ipucu, plakasız', TIPS, false, REP],
    ['boss ipucu, cevapsız', TIPS, true, 0],
    ['boss ipucusuz + plaka', [], true, REP],
    ['boss ipucusuz, plakasız', [], false, REP],
    ['boss ipucusuz, cevapsız', [], true, 0],
  ] as const)('%s', (_k, tips: readonly string[], plate, rep) => {
    const f = introFit(inp, {
      sayH: SAY,
      repH: rep,
      plate: plate ? plateH : null,
      colTop,
      leadH: (w, px) => textH(LEAD, w, px),
      tipsH: tips.length ? (w, px) => textH(tips, w, px) : null,
    });
    const g = f.lead!;
    expect(g).not.toBeNull(); // her zaman gösterilir
    expect(g.px).toBeGreaterThanOrEqual(INTRO_TIP_PX.min);
    expect(inside(g, inp)).toBe(true);
    // şimşek bandı (gri satırın x aralığında): tamamen üstünde ya da altında; sütundaysa üstünde
    const band = vsBand(f.L, g.x, g.x + g.w);
    expect(g.y + g.h <= band.top || g.y >= band.bottom).toBe(true);
    if (g.at === 'col') expect(g.y + g.h).toBeLessThanOrEqual(band.top);
    // büstler, VS damgası, balonlar, plaka
    expect(overlap(g, heroBox(f.L))).toBe(false);
    expect(overlap(g, f.L.bossFace)).toBe(false);
    expect(overlap(g, vsBox(f.L))).toBe(false);
    expect(overlap(g, bub(f.L.bossBub))).toBe(false);
    if (rep) expect(overlap(g, bub(f.heroBub))).toBe(false);
    if (f.plate) expect(overlap(g, f.plate)).toBe(false);
    // sarı ipuçları: griyle kesişmez, griden sonra gelir (aynı yerdeyse altında)
    if (tips.length) {
      const t = f.tips!;
      expect(t).not.toBeNull();
      expect(overlap(g, t)).toBe(false);
      if (t.at === g.at) expect(t.y).toBeGreaterThanOrEqual(g.y + g.h);
      expect(g.at === 'below' && t.at === 'col').toBe(false); // gri alta indiyse sarı sütunda kalmaz
    }
  });
});

describe('introFit (T24) ekran bazında', () => {
  const run = (inp: VsIn, tips: readonly string[]) =>
    introFit(inp, {
      sayH: SAY,
      repH: REP,
      plate: plateH,
      colTop,
      leadH: (w, px) => textH(LEAD, w, px),
      tipsH: tips.length ? (w, px) => textH(tips, w, px) : null,
    });
  it('320×568: gri satır sütuna sığmaz (bant) → plakanın altında, sarıların önünde', () => {
    for (const tips of [TIPS, []]) {
      const f = run(PHONES[0][1], tips);
      expect(f.lead?.at).toBe('below');
      expect(f.lead!.y).toBeGreaterThanOrEqual(f.plate!.y + f.plate!.h);
      if (tips.length) expect(f.tips!.y).toBeGreaterThan(f.lead!.y);
    }
  });
  it('390×844: gri satır boss sütununda kalır (yer var)', () => {
    for (const tips of [TIPS, []]) expect(run(PHONES[2][1], tips).lead?.at).toBe('col');
  });
  it('kısa VS (gri yok): eski yerleşim, lead null', () => {
    const f = introFit(PHONES[0][1], {
      sayH: SAY,
      repH: REP,
      plate: plateH,
      colTop,
      leadH: null,
      tipsH: null,
    });
    expect(f.lead).toBeNull();
  });
});

// --- T30: "Geç ▸ …" etiketi köşede, hiçbir şeye değmez ---
describe.each([...PHONES, ['PC 1280×720', dev(1280, 720, 1, 0, 0)] as [string, VsIn]])(
  'skipHintBox (T30): %s',
  (_n, inp) => {
    const HW = 84,
      HH = 18;
    it('sağ alt köşede, ekranın içinde; ipucuna, plakaya, balona, büste ve ayırıcı şeride değmez', () => {
      let shown = 0;
      for (const plate of [true, false])
        for (const tips of [TIPS, []])
          for (const rep of [REP, 0]) {
            const f = introFit(inp, {
                sayH: SAY,
                repH: rep,
                plate: plate ? plateH : null,
                colTop,
                tipsH: tips.length ? (w, px) => textH(tips, w, px) : null,
              }),
              b = skipHintBox(inp, f, rep, HW, HH);
            if (!b) continue;
            shown++;
            expect(inside(b, inp)).toBe(true);
            expect(b.x + b.w).toBe(inp.W - INTRO_EDGE);
            for (const r of [f.plate, f.tips, f.lead, heroBox(f.L)]) if (r) expect(overlap(b, r)).toBe(false);
            if (rep) expect(overlap(b, { ...f.heroBub, h: rep + VS_SPIKE })).toBe(false);
            const band = vsBand(f.L, b.x, b.x + b.w);
            expect(b.y + b.h < band.top || b.y > band.bottom).toBe(true);
          }
      // 390 ve PC'de olağan kartta (ipucu yok, iki laf) etiket görünür
      if (inp.W >= 390) expect(shown).toBeGreaterThan(0);
    });
    it('ölçü bozuksa çökmez', () => {
      const f = introFit(inp, { sayH: SAY, repH: REP, plate: null, colTop, tipsH: null });
      expect(() => skipHintBox(inp, f, NaN, NaN, NaN)).not.toThrow();
      expect(skipHintBox(inp, f, REP, inp.W * 2, HH)).toBeNull();
    });
  },
);

describe('figLow: alttaki ipucu yalnız üstüne bindiği figürü kısaltır', () => {
  const fig = { w: 240, h: 184, face: [104, 78], body: [17, 180], wide: [0, 240], top: 3 } as VsIn['fig'],
    at = (inp: VsIn) => {
      const L = vsLayout({ ...inp, fig }, 60, 60),
        hb = heroBox(L),
        tip = (x: number) => ({ at: 'below' as const, x, y: hb.y + 20, w: 200, h: 16, px: 13 });
      return { L, hb, tip };
    };
  it('PC: ipucu figürün sağında, figür kesilmez', () => {
    const { L, hb, tip } = at({ ...dev(720, 450, 1, 0, 0), s: 2 });
    expect(figLow({ L, lead: tip(hb.x + hb.w + 10), tips: null })).toBe(Infinity);
  });
  it('telefon: figürün üstüne binen ipucunun hemen üstünde biter', () => {
    const { L, hb, tip } = at(dev(320, 568, 3, 20, 0));
    expect(figLow({ L, lead: tip(hb.x + 10), tips: null })).toBe(hb.y + 14);
    expect(figLow({ L, lead: null, tips: null })).toBe(Infinity);
  });
});
