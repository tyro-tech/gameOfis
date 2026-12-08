import { describe, expect, it } from 'vitest';
import { VS_BH, VS_BW, inPoly, vsFrame, vsLayout, type VsIn, type VsLayout } from './vs-layout';

const phone = (W = 402, H = 874, dpr = 3, top = 59, bottom = 34): VsIn => ({
  W,
  H,
  s: 1,
  dpr,
  safe: { top, bottom, left: 0, right: 0 },
});
/** PC: CSS boyutu ve arayüz ölçeği (1080p'de 2) → mantıksal */
const pc = (Wc: number, Hc: number, s: number, dpr = 1): VsIn => ({
  W: Wc / s,
  H: Hc / s,
  s,
  dpr,
  safe: { top: 0, bottom: 0, left: 0, right: 0 },
});
const center = (p: { x: number; y: number }, L: VsLayout) => ({ x: p.x + L.bw / 2, y: p.y + L.bh / 2 });
// tipik balonlar: iki satır boss sözü, iki satır cevap (17/16 px + iç boşluk)
const BUB = 66;

describe('VS yerleşimi: telefon (dikey)', () => {
  const inp = phone(),
    L = vsLayout(inp, BUB, BUB);
  it('ölçek tam sayı: 402×874 DPR 3 → ×4 CSS (cihazda ×12), büst 256×288', () => {
    expect(L.mode).toBe('phone');
    expect(L.kCss).toBe(4);
    expect(L.kDev).toBe(12);
    expect(Number.isInteger(L.kDev)).toBe(true);
    expect(L.bw).toBe(VS_BW * 4);
    expect(L.bh).toBe(VS_BH * 4);
  });
  it('boss büstü sağ üst çeyrekte, kahraman sol alt çeyrekte (aynalama yok: ikisi de önden)', () => {
    const b = center(L.boss, L),
      h = center(L.hero, L);
    expect(b.x).toBeGreaterThan(inp.W / 2);
    expect(b.y).toBeLessThan(inp.H / 2);
    expect(h.x).toBeLessThan(inp.W / 2);
    expect(h.y).toBeGreaterThan(inp.H / 2);
  });
  it('her büst ve balon kendi yarısında; etiket boss yarısında', () => {
    expect(inPoly(center(L.boss, L), L.bossPoly)).toBe(true);
    expect(inPoly(center(L.hero, L), L.heroPoly)).toBe(true);
    expect(inPoly({ x: L.bossBub.x + L.bossBub.w / 2, y: L.bossBub.y + BUB / 2 }, L.bossPoly)).toBe(true);
    expect(inPoly({ x: L.heroBub.x + L.heroBub.w / 2, y: L.heroBub.y + BUB / 2 }, L.heroPoly)).toBe(true);
    expect(inPoly(L.tag, L.bossPoly)).toBe(true);
    expect(inPoly({ x: L.bossCol.x + 4, y: L.bossCol.y + 4 }, L.bossPoly)).toBe(true);
    expect(inPoly({ x: L.heroCol.x + L.heroCol.w - 4, y: L.heroCol.y + 4 }, L.heroPoly)).toBe(true);
  });
  it('üstte büyük boşluk yok: etiket ve boss balonu güvenli alanın hemen altında, büst balonun altında', () => {
    expect(L.tag.y - inp.safe.top).toBeLessThanOrEqual(12);
    expect(L.bossBub.y - inp.safe.top).toBeLessThanOrEqual(40);
    expect(L.boss.y - (L.bossBub.y + BUB)).toBeLessThanOrEqual(24);
  });
  it('balon kuyrukları büstün ağzına (boss aşağı, kahraman yukarı)', () => {
    expect(L.bossBub.tail).toBe('down');
    expect(L.heroBub.tail).toBe('up');
    expect(L.bossBub.tailX).toBeGreaterThan(L.boss.x);
    expect(L.bossBub.tailX).toBeLessThan(L.boss.x + L.bw);
    expect(L.heroBub.tailX).toBeGreaterThan(L.hero.x);
    expect(L.heroBub.tailX).toBeLessThan(L.hero.x + L.bw);
  });
  it('kahramanın balonu "Dokun" satırının üstünde biter; VS bölmenin ortasında', () => {
    expect(L.heroBub.y + BUB).toBeLessThanOrEqual(L.hintTop);
    expect(L.vs.x).toBe(inp.W / 2);
    expect(L.vs.rot).toBeGreaterThan(0); // sağa doğru iner
  });
  it.each([
    [375, 667, 2, 20, 0],
    [390, 844, 3, 47, 34],
    [430, 932, 3, 59, 34],
    [360, 780, 2.625, 24, 0],
    [320, 568, 2, 20, 0],
  ])('%i×%i DPR %f: tam sayı cihaz ölçeği, ≥ ×3, büstler ekranda, yerleşim sonlu', (W, H, dpr, t, b) => {
    const I = phone(W, H, dpr, t, b),
      Q = vsLayout(I, BUB, BUB);
    expect(Number.isInteger(Q.kDev)).toBe(true);
    expect(Q.kCss).toBeGreaterThanOrEqual(3);
    expect(Q.boss.x + Q.bw).toBeLessThanOrEqual(W);
    expect(Q.hero.x).toBeGreaterThanOrEqual(0);
    expect(center(Q.boss, Q).x).toBeGreaterThan(W / 2);
    expect(center(Q.hero, Q).x).toBeLessThan(W / 2);
    expect(center(Q.boss, Q).y).toBeLessThan(center(Q.hero, Q).y);
    expect(JSON.stringify(Q)).not.toMatch(/null|NaN/);
  });
  it('uzun balon alta taşarsa dizi yukarı kayar (kahraman balonu yine ekranda)', () => {
    const Q = vsLayout(inp, 150, 150);
    expect(Q.heroBub.y + 150).toBeLessThanOrEqual(inp.H - inp.safe.bottom);
  });
  it('bozuk girdi (NaN boyut, 0 ölçek) sonlu yerleşim verir', () => {
    const Q = vsLayout(
      { W: NaN, H: 874, s: 0, dpr: NaN, safe: { top: NaN, bottom: 0, left: 0, right: 0 } },
      NaN,
      -5,
    );
    expect(JSON.stringify(Q)).not.toMatch(/null|NaN/);
  });
});

describe('VS yerleşimi: PC (yatay)', () => {
  it('1920×1080 (arayüz ölçeği 2): ×6 CSS, sol yarı kahraman, sağ yarı boss, aynı hizada', () => {
    const I = pc(1920, 1080, 2),
      L = vsLayout(I, 50, 50);
    expect(L.mode).toBe('pc');
    expect(L.kCss).toBe(6);
    expect(L.kDev).toBe(6);
    expect(L.sc).toBe(3);
    expect(center(L.hero, L).x).toBeLessThan(I.W / 2);
    expect(center(L.boss, L).x).toBeGreaterThan(I.W / 2);
    expect(L.hero.y).toBe(L.boss.y);
    expect(inPoly(center(L.hero, L), L.heroPoly)).toBe(true);
    expect(inPoly(center(L.boss, L), L.bossPoly)).toBe(true);
    expect(L.bossBub.y).toBeGreaterThan(L.boss.y + L.bh);
    expect(L.bossBub.y + 50).toBeLessThanOrEqual(L.hintTop);
  });
  it('1366×768 → ×4; 1280×720 → ×4; DPR 2 ekranda cihaz ölçeği iki katı', () => {
    expect(vsFrame(pc(1366, 768, 1)).kCss).toBe(4);
    expect(vsFrame(pc(1280, 720, 1)).kCss).toBe(4);
    const r = vsFrame(pc(1920, 1080, 1, 2));
    expect([r.kCss, r.kDev]).toEqual([6, 12]);
  });
});
