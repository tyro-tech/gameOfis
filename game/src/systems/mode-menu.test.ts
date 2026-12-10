// F5A mod menüsü (saf): bayrak, olaylar, yerleşim (telefon/PC sığma, ≥ 44 pt), kayıt göçü (eski oyuncu menüye düşer,
// ilerleme kaybolmaz), bayrak kapalı eşliği (RunConfig, tutanak olayı).
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { shiftNext } from './hub-room';
import { MODES } from './mode';
import {
  MENU,
  MENU_MODES,
  menuEvent,
  menuFaces,
  chipsWidth,
  innerFits,
  MENU_LABEL,
  menuFits,
  menuFocus,
  menuProgress,
  MODE_NAME,
  menuHook,
  menuLayout,
  MENU_TAGLINE,
  menuOn,
  MIN_TAP,
} from './mode-menu';
import { CURRENT, loadSave, normalize } from './save-migrate';
import { toRunConfig, type RunCtx } from './run-config';

const DIR = new URL('../../tests/fixtures/saves/', import.meta.url);
const fixtures = readdirSync(DIR).filter((f) => f.endsWith('.json') && !f.startsWith('v99'));
const ctx = (o: Partial<RunCtx> = {}): RunCtx => ({ seed: () => 7, day: 3, tea: null, ...o });

describe('bayrak', () => {
  it('varsayılan açık (veri, F5F); ?modes=0 kapatır; Hikâye modu veride kapalı (menü açar)', () => {
    expect(MENU.on).toBe(true);
    expect(menuOn('')).toBe(true);
    expect(menuOn('?test')).toBe(true);
    expect(menuOn('?test&modes=0')).toBe(false);
    expect(menuOn('?test', { on: false })).toBe(false);
    expect(MODES.story.enabled).toBe(false);
  });
  it('?modes açar, ?modes=0 kapatır, benzer adlar açmaz', () => {
    expect(menuHook('?modes')).toBe(true);
    expect(menuHook('?test&modes')).toBe(true);
    expect(menuHook('?modes=1&test')).toBe(true);
    expect(menuHook('?modes=0')).toBe(false);
    expect(menuHook('?modesx')).toBeNull();
    expect(menuHook('?test')).toBeNull();
    expect(menuOn('?modes')).toBe(true);
    expect(menuOn('?modes=0', { on: true })).toBe(false);
    expect(menuOn('', { on: true })).toBe(true);
  });
});

describe('seçim', () => {
  it("üç mod, kilit yok; Hikâye Pınar ile sabaha, diğerleri Personel Dosyası'na", () => {
    expect(MENU_MODES).toEqual(['story', 'survivor', 'overtime']);
    expect(MODES.overtime.enabled).toBe(true);
    expect(menuEvent('story')).toEqual({ type: 'pickMode', mode: 'story', persona: 'pinar', hero: true });
    expect(menuEvent('survivor')).toEqual({ type: 'menu', mode: 'survivor' });
    expect(menuEvent('overtime')).toEqual({ type: 'menu', mode: 'overtime' });
    expect(MODES.story.personas).toEqual(['pinar']);
  });
  it('odak: kayıtlı son mod; bozuk/eski değer Hikâye', () => {
    expect(menuFocus('overtime')).toBe('overtime');
    expect(menuFocus('story')).toBe('story');
    expect(menuFocus('daily')).toBe('story');
    expect(menuFocus(null)).toBe('story');
    expect(menuFocus(NaN)).toBe('story');
  });
  it('büstler: sabit vitrin (F5I): Hikâye Pınar, Survivor Erhan · Pınar · Serkan, Fazla Mesai Timur', () => {
    expect(menuFaces('story')).toEqual(['pinar']);
    expect(menuFaces('survivor')).toEqual(['erhan', 'pinar', 'serkan']);
    expect(menuFaces('overtime')).toEqual(['timur']);
    // kopya döner: çağıran diziyi bozsa da vitrin değişmez
    menuFaces('survivor').pop();
    expect(menuFaces('survivor')).toHaveLength(3);
  });
});

describe('yerleşim: sığar, ≥ 44 pt, çakışmaz', () => {
  const cases: [string, number, number, { top: number; bottom: number; left: number; right: number }][] = [
    ['iPhone 402×874 (çentik)', 402, 874, { top: 62, bottom: 34, left: 0, right: 0 }],
    ['iPhone 402×874', 402, 874, { top: 0, bottom: 0, left: 0, right: 0 }],
    ['iPhone SE 375×667', 375, 667, { top: 20, bottom: 0, left: 0, right: 0 }],
    ['küçük 320×568', 320, 568, { top: 20, bottom: 0, left: 0, right: 0 }],
    ['PC 960×540', 960, 540, { top: 0, bottom: 0, left: 0, right: 0 }],
    ['PC 1366×768 → 1366×768', 1366, 768, { top: 0, bottom: 0, left: 0, right: 0 }],
    ['tablet 768×1024', 768, 1024, { top: 24, bottom: 20, left: 0, right: 0 }],
    ['yatay telefon 874×402', 874, 402, { top: 0, bottom: 21, left: 62, right: 62 }],
  ];
  for (const [n, W, H, sa] of cases)
    it(n, () => {
      const L = menuLayout(W, H, sa);
      expect(menuFits(L, W, H)).toEqual([]);
      if (W >= 375 && H >= 540) expect(innerFits(L)).toEqual([]);
      for (const b of [...L.cards, ...L.row]) expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(MIN_TAP);
      expect(L.cards[0].y).toBeGreaterThanOrEqual(sa.top);
      expect(L.row[0].y + L.row[0].h).toBeLessThanOrEqual(H - sa.bottom);
    });
  it("telefonda dikey yığın, kartlar alt yarıya yaslı (başparmak); PC'de yan yana", () => {
    const P = menuLayout(402, 874, { top: 62, bottom: 34, left: 0, right: 0 });
    expect(P.landscape).toBe(false);
    expect(P.cards[1].y).toBeGreaterThan(P.cards[0].y);
    expect(P.cards[2].y + P.cards[2].h).toBeGreaterThan(874 / 2);
    const D = menuLayout(960, 540);
    expect(D.landscape).toBe(true);
    expect(D.cards[1].x).toBeGreaterThan(D.cards[0].x);
    expect(D.cards[0].y).toBe(D.cards[2].y);
  });
});

describe('F6T: eski Kısa/Tam yeri kapandı', () => {
  const cases: [string, number, number, { top: number; bottom: number; left: number; right: number }][] = [
    ['telefon 402×874 (çentik)', 402, 874, { top: 62, bottom: 34, left: 0, right: 0 }],
    ['iPhone SE 375×667', 375, 667, { top: 20, bottom: 0, left: 0, right: 0 }],
    ['PC 1366×768', 1366, 768, { top: 0, bottom: 0, left: 0, right: 0 }],
  ];
  for (const [n, W, H, sa] of cases)
    it(`${n}: kartlar Ayarlar satırının hemen üstünde biter (araya 44'lük boş kutu girmez)`, () => {
      const L = menuLayout(W, H, sa);
      expect('pace' in L).toBe(false);
      const cardsBot = Math.max(...L.cards.map((c) => c.y + c.h)),
        gap = L.row[0].y - cardsBot;
      expect(gap).toBeGreaterThanOrEqual(12);
      expect(gap).toBeLessThanOrEqual(20);
    });
});

describe('F5B marka bloğu (büyük logo + onaylı slogan)', () => {
  const cases: [string, number, number, { top: number; bottom: number; left: number; right: number }][] = [
    ['telefon 402×874', 402, 874, { top: 62, bottom: 34, left: 0, right: 0 }],
    ['PC 960×540', 960, 540, { top: 0, bottom: 0, left: 0, right: 0 }],
    ['PC 1366×768', 1366, 768, { top: 0, bottom: 0, left: 0, right: 0 }],
    ['yatay telefon 874×402', 874, 402, { top: 0, bottom: 21, left: 62, right: 62 }],
  ];
  for (const [n, W, H, sa] of cases)
    it(n, () => {
      const L = menuLayout(W, H, sa);
      expect(menuFits(L, W, H)).toEqual([]);
      const B = L.brand!;
      expect(B).not.toBeNull();
      // logo üstü güvenli alanda, slogan başlığın ve kartların üstünde biter
      expect(B.y).toBeGreaterThanOrEqual(sa.top);
      expect(B.tagY + 18).toBeLessThan(L.head.y - 6);
      expect(L.head.y + 8).toBeLessThanOrEqual(Math.min(...L.cards.map((c) => c.y)));
    });
  it('telefonda kartlar yine alta yaslı (başparmak), marka boşluğun ortasında', () => {
    const L = menuLayout(402, 874, { top: 62, bottom: 34, left: 0, right: 0 });
    expect(L.cards[2].y + L.cards[2].h).toBeGreaterThan(874 - 34 - 140);
    expect(L.brand!.y).toBeGreaterThan(62 + 28);
    expect(L.brand!.size).toBe(48);
    expect(MENU_TAGLINE).toBe('Beyaz yaka paça hayatta kal.');
  });
  it('yer yoksa marka düşer, küçük logo kalır', () => {
    expect(menuLayout(375, 560).brand).toBeNull();
  });
});

describe('kayıt göçü: eski oyuncu menüye düşer, ilerleme kaybolmaz', () => {
  it('fixture var ve şema güncel', () => expect(fixtures.length).toBeGreaterThan(5));
  for (const f of fixtures)
    it(f, () => {
      const raw = readFileSync(new URL(f, DIR), 'utf8'),
        before = JSON.parse(raw) as Record<string, unknown>,
        { data, locked } = loadSave(raw, null);
      expect(locked).toBe(false);
      expect(data.schema).toBe(CURRENT);
      // menü açılır (odak geçerli bir mod), ilerleme alanları aynı
      expect(MENU_MODES).toContain(menuFocus(data.prefs.mode));
      for (const k of ['day', 'gold', 'runs', 'wins', 'fesih'] as const)
        if (Number.isFinite(before[k])) expect(data[k], `${f} ${k}`).toBe(before[k]);
      // menünün kayda tek yazısı `prefs.mode`: Hikâye seçimi normalize'dan sağ çıkar, başka alan değişmez
      const after = normalize(
        JSON.parse(JSON.stringify({ ...data, prefs: { ...data.prefs, mode: 'story' } })),
      );
      expect(after.prefs.mode).toBe('story');
      expect({ ...after, prefs: data.prefs }).toEqual(data);
    });
});

describe('bayrak kapalı eşliği', () => {
  it('RunConfig: Hikâye izi yoksa gün mesaisi Survivor (bugünkü); izle Hikâye', () => {
    const d = { persona: 'pinar' as const, seed: 7 };
    expect(toRunConfig(d, ctx()).mode).toBe('survivor');
    expect(toRunConfig(d, ctx({ story: false }))).toEqual(toRunConfig(d, ctx()));
    expect(toRunConfig(d, ctx({ story: true })).mode).toBe('story');
    // eğitim, Fazla Mesai ("Kal") Hikâye izinden etkilenmez
    expect(toRunConfig({ ...d, tutorial: true }, ctx({ story: true })).mode).toBe('tutorial');
    expect(toRunConfig({ ...d, ot: 'stay' }, ctx({ story: true })).mode).toBe('overtime');
  });
  it('tutanak: Hikâye bayraksız ocağa (kazanç bilgisiyle); Survivor bayraksız bugünkü olay', () => {
    expect(shiftNext({ persona: 'pinar', weekEnd: false, win: true, mode: 'story' }, '?test').ev).toEqual({
      type: 'next',
      persona: 'pinar',
      weekEnd: false,
      mode: 'story',
      hub: true,
      win: true,
    });
    expect(
      shiftNext({ persona: 'pinar', weekEnd: false, win: true, mode: 'survivor' }, '?test&ocak=0'),
    ).toEqual({
      ev: { type: 'next', persona: 'pinar', weekEnd: false, mode: 'survivor' },
      label: null,
    });
  });
});

describe('F5H kartlar: metin, iç yerleşim, ölü alan', () => {
  it('onaylı metin aynen; ad tek sabitten; Survivor alt satırı yok', () => {
    expect(MENU_LABEL.story).toEqual({
      name: MODE_NAME.story,
      blurb: 'Plazada ilk gün. İki haftalık deneme süresi.',
      chips: ['Plaza', '2 haftalık deneme'],
      sub: 'Ice Latte Pınar',
    });
    expect(MENU_LABEL.survivor).toEqual({
      name: MODE_NAME.survivor,
      blurb: 'Personanı seç. Takvim seni çoktan seçti.',
      chips: ['3 hafta', 'Boss + lanet'],
      sub: null,
    });
    expect(MENU_LABEL.overtime).toEqual({
      name: MODE_NAME.overtime,
      blurb: 'Herkes çıktı. Sen ve saat başı bir boss.',
      chips: ['Gece yarısı', 'Saatlik boss'],
      sub: '18:00–24:00',
    });
    expect(Object.keys(MODE_NAME)).toEqual([...MENU_MODES]);
  });
  it('devam bilgisi: takvimde ilerleme varsa; Fazla Mesai ve bozuk gün yok', () => {
    const cal = (of: 'story' | 'survivor', day: number) => ({
      of,
      day,
      tries: 0,
      next: null,
      lastTwist: null,
    });
    const sv = (day: number, park: number) => ({
      day,
      tries: 0,
      next: null,
      lastTwist: null,
      cal: cal('story', park),
      story: { done: null },
    });
    expect(menuProgress('survivor', sv(1, 0))).toBe('Devam: Hafta 1 · Salı');
    expect(menuProgress('story', sv(1, 0))).toBeNull();
    expect(menuProgress('story', sv(1, 7))).toBe('Devam: Hafta 2 · Çarşamba');
    expect(menuProgress('overtime', sv(9, 9))).toBeNull();
    expect(menuProgress('survivor', sv(NaN, 0))).toBeNull();
    expect(menuProgress('survivor', sv(-3, 0))).toBeNull();
  });
  it('telefonda kartlar büyür, marka bloğu başlığa yakın (ölü alan ≤ 48)', () => {
    const L = menuLayout(402, 874, { top: 62, bottom: 34, left: 0, right: 0 });
    expect(L.cards[0].h).toBeGreaterThanOrEqual(150);
    const B = L.brand!;
    expect(L.head.y - (B.tagY + 18)).toBeLessThanOrEqual(48);
    expect(L.inner.every((q) => q.kind === 'side')).toBe(true);
    expect(L.inner[1].fs).toBeGreaterThanOrEqual(56);
  });
  it('PC: sahne düzeni (büstler üstte), kartlar eskisinden büyük', () => {
    for (const [W, H] of [
      [960, 540],
      [1366, 768],
    ]) {
      const L = menuLayout(W, H);
      expect(L.inner.every((q) => q.kind === 'stage')).toBe(true);
      expect(L.cards[0].h).toBeGreaterThan(172);
      expect(innerFits(L)).toEqual([]);
    }
  });
  it('çip satırı tahmini ve sınır durumları', () => {
    expect(chipsWidth([])).toBe(0);
    expect(chipsWidth(['ab'])).toBeGreaterThan(14);
    // dar telefon: büstler küçülür ama çip satırı sığar
    const L = menuLayout(320, 568, { top: 20, bottom: 0, left: 0, right: 0 });
    expect(menuFits(L, 320, 568)).toEqual([]);
    for (const [i, q] of L.inner.entries())
      expect(q.chips.w).toBeGreaterThanOrEqual(chipsWidth(MENU_LABEL[MENU_MODES[i]].chips));
    // 0 büst ya da çok büst: grup kartın içinde
    const Z = menuLayout(402, 874, undefined, [0, 6, 1]);
    expect(innerFits(Z)).toEqual([]);
  });
});
