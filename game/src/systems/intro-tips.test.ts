import { describe, expect, it } from 'vitest';
import { BOSS_ATK } from '../data';
import { INTRO_EDGE, INTRO_TIP_MAX, INTRO_TIP_PX, bossAtkTips, introFit, introTips } from './intro-tips';
import { VS_SPIKE, overlap, type Rect, type VsIn, type VsLayout } from '../ui/vs-layout';

describe('intro-tips (T21: boss ipucu giriş kartında)', () => {
  it('saldırı ipuçları veriden: Bedo ve CEO halka, Hayro kepçe; ipucusuz boss boş', () => {
    expect(bossAtkTips('bedo')).toContain('bossRing');
    expect(bossAtkTips('gm')).toContain('bossRing');
    expect(bossAtkTips('kuyruk')).toContain('kepce');
    expect(bossAtkTips('yok-boyle-boss')).toEqual([]);
  });

  it('önce saldırı ipucu, sonra gündem maddesi; görülmüş atlanır; kısa VS hiç', () => {
    expect(introTips({ type: 'bedo', mod: true })).toEqual(['bossRing', 'bossmod']);
    expect(introTips({ type: 'bedo', mod: false })).toEqual(['bossRing']);
    expect(introTips({ type: 'bedo', mod: true, seen: ['bossmod'] })).toEqual(['bossRing']);
    expect(introTips({ type: 'bedo', mod: true, seen: ['bossRing'] })).toEqual(['bossmod']);
    expect(introTips({ type: 'bedo', mod: true, seen: ['bossmod', 'bossRing'] })).toEqual([]);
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
    expect(f.L.kCss).toBeGreaterThanOrEqual(3);
    expect(f.heroBub.h).toBe(REP);
  });
});

describe('introFit (T22) sınır durumları', () => {
  it('320×568 sıkışık: plaka ekranın altına yaslanır, balon üstüne çıkar, ad bloğu balonun üstünde; ipucu uzamış sütunda', () => {
    const f = introFit(PHONES[0][1], {
      sayH: SAY,
      repH: REP,
      plate: plateH,
      colTop,
      tipsH: (w, px) => textH(TIPS, w, px),
    });
    expect(f.tips?.at).toBe('col');
    expect(f.tips!.y + f.tips!.h).toBeGreaterThan(f.L.bossCol.bottom); // sütun uzadı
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
