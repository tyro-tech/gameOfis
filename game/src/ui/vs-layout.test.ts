import { describe, expect, it } from 'vitest';
import {
  VS_BH,
  VS_BW,
  VS_CORE,
  VS_PLATE_RESERVE,
  VS_SPIKE,
  VS_POSE,
  balancedWidth,
  boltY,
  bubBox,
  burstPoly,
  inPoly,
  overlap,
  poseOf,
  vsBolt,
  vsLayout,
  type Rect,
  type VsIn,
  type VsLayout,
} from './vs-layout';

const last = <T>(a: readonly T[]) => a[a.length - 1];

/** cihaz: CSS boyutu, arayüz ölçeği, DPR, güvenli alan (üst/alt) */
const dev = (W: number, H: number, s: number, dpr: number, top = 0, bottom = 0): VsIn => ({
  W: W / s,
  H: H / s,
  s,
  dpr,
  safe: { top, bottom, left: 0, right: 0 },
});
const SIZES: [string, VsIn][] = [
  ['402×874 (iPhone, dikey)', dev(402, 874, 1, 3, 59, 34)],
  ['375×667 (küçük telefon)', dev(375, 667, 1, 2, 20, 0)],
  ['960×540 (PC pencere)', dev(960, 540, 1, 1)],
  ['1366×768 (dizüstü)', dev(1366, 768, 1, 1)],
];
// tipik balonlar: iki satır söz (17 px + iç boşluk); uzun söz üç satır
const BUB = 66,
  BUB3 = 88;
const mid = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const bust = (p: { x: number; y: number }, L: VsLayout) => mid({ ...p, w: L.bw, h: L.bh });
const corners = (r: Rect) => [
  { x: r.x, y: r.y },
  { x: r.x + r.w, y: r.y },
  { x: r.x, y: r.y + r.h },
  { x: r.x + r.w, y: r.y + r.h },
];
const onScreen = (r: Rect, inp: VsIn) =>
  r.x >= -0.5 && r.y >= -0.5 && r.x + r.w <= inp.W + 0.5 && r.y + r.h <= inp.H + 0.5;
/** VS damgası kutusu (eğik metin + kontur payı) */
const vsBox = (L: VsLayout): Rect => ({
  x: L.vs.x - L.vs.size * 0.75,
  y: L.vs.y - L.vs.size * 0.55,
  w: L.vs.size * 1.5,
  h: L.vs.size * 1.1,
});

describe.each(SIZES)('VS yerleşimi (F5M çapraz): %s', (_n, inp) => {
  for (const [label, h] of [
    ['iki satır', BUB],
    ['üç satır', BUB3],
  ] as const) {
    const L = vsLayout(inp, h, h);
    it(`${label}: ölçek tam sayı (cihaz pikselinde), büst ≥ ×3`, () => {
      expect(Number.isInteger(L.kDev)).toBe(true);
      expect(L.kCss).toBeGreaterThanOrEqual(3);
      expect(L.bw).toBeCloseTo(VS_BW * L.sc);
      expect(L.bh).toBeCloseTo(VS_BH * L.sc);
    });
    it(`${label}: boss sağ üstte, kahraman sol altta (yan yana değil, çapraz)`, () => {
      const b = bust(L.boss, L),
        k = bust(L.hero, L);
      expect(b.x).toBeGreaterThan(k.x + L.bw * 0.25);
      expect(b.y).toBeLessThan(k.y - L.bh * 0.25);
      expect(b.x).toBeGreaterThan(inp.W / 2);
      expect(k.x).toBeLessThan(inp.W / 2);
      expect(L.bossFrom.x).toBeGreaterThan(0); // sağ üstten girer
      expect(L.bossFrom.y).toBeLessThan(0);
      expect(L.heroFrom.x).toBeLessThan(0); // sol alttan girer
      expect(L.heroFrom.y).toBeGreaterThan(0);
    });
    it(`${label}: yüzler, balonlar, ad sütunları ekranda`, () => {
      for (const r of [L.bossFace, L.heroFace, bubBox(L.bossBub), bubBox(L.heroBub)])
        expect(onScreen(r, inp)).toBe(true);
      for (const c of [L.bossCol, L.heroCol]) {
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.x + c.w).toBeLessThanOrEqual(inp.W + 0.5);
        expect(c.w).toBeGreaterThanOrEqual(60);
      }
    });
    it(`${label}: balonlar birbirine ve yüzlere binmez; VS damgası yüzlere binmez`, () => {
      const bb = bubBox(L.bossBub),
        hb = bubBox(L.heroBub);
      expect(overlap(bb, hb)).toBe(false);
      for (const f of [L.bossFace, L.heroFace]) {
        expect(overlap(bb, f)).toBe(false);
        expect(overlap(hb, f)).toBe(false);
        expect(overlap(vsBox(L), f)).toBe(false);
      }
    });
    it(`${label}: şimşek kesiti iki yarıyı ayırır (boss yüzü üstte, kahraman yüzü altta)`, () => {
      const xs = L.bolt.map((p) => p.x);
      expect(xs.every((x, i) => i === 0 || x > xs[i - 1])).toBe(true); // soldan sağa tek değerli
      expect(xs[0]).toBeLessThanOrEqual(0);
      expect(xs[xs.length - 1]).toBeGreaterThanOrEqual(inp.W);
      for (const p of corners(L.bossFace)) expect(p.y).toBeLessThan(boltY(L.bolt, p.x) - VS_CORE);
      for (const p of corners(L.heroFace)) expect(p.y).toBeGreaterThan(boltY(L.bolt, p.x) + VS_CORE);
      expect(inPoly(mid(L.bossFace), L.bossPoly)).toBe(true);
      expect(inPoly(mid(L.heroFace), L.heroPoly)).toBe(true);
      expect(inPoly(mid(L.bossFace), L.heroPoly)).toBe(false);
      // balonlar kendi yarısında
      for (const p of corners(bubBox(L.bossBub))) expect(p.y).toBeLessThan(boltY(L.bolt, p.x));
      for (const p of corners(bubBox(L.heroBub))) expect(p.y).toBeGreaterThan(boltY(L.bolt, p.x));
      // VS damgası kesitin üstünde (merkezi kesit çizgisinde)
      expect(Math.abs(L.vs.y - boltY(L.bolt, L.vs.x))).toBeLessThanOrEqual(1);
    });
    it(`${label}: balon kuyrukları kendi karakterine bakar`, () => {
      const b = bust(L.boss, L),
        k = bust(L.hero, L),
        reach = Math.max(L.bw, L.bh);
      expect(Math.hypot(L.bossBub.tip.x - b.x, L.bossBub.tip.y - b.y)).toBeLessThan(reach);
      expect(Math.hypot(L.heroBub.tip.x - k.x, L.heroBub.tip.y - k.y)).toBeLessThan(reach);
    });
  }
});

describe('VS yerleşimi: sınır durumları', () => {
  it('telefonda uzun ekran boşluğu altta yığılmaz (kahraman balonu ile ipucu arası ≤ plaka payı + 80)', () => {
    const L = vsLayout(dev(402, 874, 1, 3, 59, 34), BUB, BUB);
    expect(L.hintTop - (L.heroBub.y + L.heroBub.h + VS_SPIKE)).toBeLessThanOrEqual(VS_PLATE_RESERVE + 80);
  });
  it('balonsuz (boş söz) ve NaN girdi: sonlu, NaN yok', () => {
    for (const L of [
      vsLayout(dev(402, 874, 1, 3), 0, 0),
      vsLayout(
        { W: NaN, H: NaN, s: NaN, dpr: NaN, safe: { top: NaN, bottom: NaN, left: NaN, right: NaN } },
        NaN,
        NaN,
      ),
    ]) {
      const j = JSON.stringify(L);
      expect(j.includes('null')).toBe(false); // JSON'da NaN/Infinity null olur
      expect(Number.isFinite(L.kDev)).toBe(true);
    }
  });
  it('patlama balonu dikdörtgeni diken payı kadar aşar, fazlası değil; tohum aynıysa aynı', () => {
    const r = { x: 10, y: 20, w: 300, h: 70 },
      p = burstPoly(r, VS_SPIKE, 3);
    expect(p.length).toBeGreaterThanOrEqual(14);
    for (const q of p) {
      expect(q.x).toBeGreaterThanOrEqual(r.x - VS_SPIKE - 0.5);
      expect(q.x).toBeLessThanOrEqual(r.x + r.w + VS_SPIKE + 0.5);
      expect(q.y).toBeGreaterThanOrEqual(r.y - VS_SPIKE - 0.5);
      expect(q.y).toBeLessThanOrEqual(r.y + r.h + VS_SPIKE + 0.5);
    }
    expect(burstPoly(r, VS_SPIKE, 3)).toEqual(p);
  });
  it('şimşek: zigzag (taban çizgisinin iki yanına geçer), 3 dal, deterministik', () => {
    const base = { c: { x: 200, y: 400 }, m: 0.22 },
      a = vsBolt(base, -30, 430),
      b = vsBolt(base, -30, 430);
    expect(a).toEqual(b);
    expect(a.branches).toHaveLength(3);
    const d = a.pts.map((p) => p.y - (400 + 0.22 * (p.x - 200))),
      flips = d.slice(1).filter((v, i) => Math.sign(v) !== Math.sign(d[i])).length;
    expect(flips).toBeGreaterThanOrEqual(a.pts.length / 2);
  });
});

/** sabit genişlikli yazı tipiyle kelime kaydırma (ölçüm 7 px/harf): satır sayısı */
function wrapN(text: string, w: number, ch = 7) {
  let n = 1,
    cur = 0;
  for (const word of text.split(' ')) {
    const len = word.length * ch;
    if (cur === 0) cur = len;
    else if (cur + ch + len <= w) cur += ch + len;
    else {
      n++;
      cur = len;
    }
  }
  return n;
}
function wrapLines(text: string, w: number, ch = 7) {
  const out: string[] = [];
  for (const word of text.split(' ')) {
    const prev = last(out);
    if (prev != null && (prev.length + 1 + word.length) * ch <= w) out[out.length - 1] = `${prev} ${word}`;
    else out.push(word);
  }
  return out;
}

describe('dengeli satır kırma (F5O: balonda tek kelime alt satıra düşmez)', () => {
  it('"… süresi." yetimi: satır sayısı aynı, son satır tek kelime değil', () => {
    const t = 'Deneme süresindesin. Porsiyon da yarım ve gerekçe süresi.';
    const maxW = 7 * 50; // ilk satıra 50 harf sığar → "süresi." tek kalır
    expect(last(wrapLines(t, maxW))).toBe('süresi.');
    const w = balancedWidth((x) => wrapN(t, x), maxW);
    expect(wrapN(t, w)).toBe(wrapN(t, maxW));
    expect(w).toBeLessThan(maxW);
    expect(last(wrapLines(t, w))!.split(' ').length).toBeGreaterThan(1);
  });
  it('tek satır ve bozuk girdi: genişlik değişmez; hiçbir zaman maxW üstü değil', () => {
    expect(balancedWidth((x) => wrapN('Kısa laf.', x), 300)).toBe(300);
    expect(balancedWidth(() => 1, NaN)).toBeNaN();
    expect(balancedWidth(() => 2, 0)).toBe(0);
    for (const t of ['Bir iki üç dört beş altı yedi sekiz dokuz on', 'Verimliliğiniz %34. Düzeltiyorum.']) {
      const w = balancedWidth((x) => wrapN(t, x), 160);
      expect(w).toBeLessThanOrEqual(160);
      expect(wrapN(t, w)).toBe(wrapN(t, 160));
    }
  });
});

describe('boss hareketleri (F5O: her boss kendine özgü)', () => {
  it('5 boss ve GM varyantları kendi hareketi + efektiyle; renk boss renginden (Hayro çorbası hariç)', () => {
    const want: Record<string, [string, string]> = {
      kuyruk: ['drops', 'lunge'],
      can: ['chart', 'stab'],
      bedo: ['scan', 'tilt'],
      gm: ['glint', 'adjust'],
      m55: ['clock', 'tap'],
    };
    for (const [id, [fx, move]] of Object.entries(want)) {
      expect([VS_POSE[id].fx, VS_POSE[id].move]).toEqual([fx, move]);
      if (id !== 'kuyruk') expect(VS_POSE[id].col).toBe(''); // Hayro'nun çorbası turuncu kalır (F5M)
    }
    for (const id of ['gmk1', 'gmk2', 'gmk3']) expect(poseOf(id).fx).toBe('glint');
    const bosses = Object.keys(want).map((k) => VS_POSE[k].fx);
    expect(new Set(bosses).size).toBe(bosses.length);
  });
  it('efekt noktası büst içinde; bilinmeyen kimlik yıldız + atılma', () => {
    for (const p of Object.values(VS_POSE)) {
      expect(p.at[0]).toBeGreaterThanOrEqual(0);
      expect(p.at[0]).toBeLessThanOrEqual(VS_BW);
      expect(p.at[1]).toBeGreaterThanOrEqual(0);
      expect(p.at[1]).toBeLessThanOrEqual(VS_BH);
    }
    expect(poseOf('yok')).toMatchObject({ fx: 'star', move: 'lunge' });
  });
});
