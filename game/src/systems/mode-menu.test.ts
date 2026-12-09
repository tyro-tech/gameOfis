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
  menuFits,
  menuFocus,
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
const ctx = (o: Partial<RunCtx> = {}): RunCtx => ({ pace: 'quick', seed: () => 7, day: 3, tea: null, ...o });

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
  it('büstler: Hikâye Pınar, Survivor ≤ 3 (son seçilen önde), Fazla Mesai son seçilen', () => {
    const un = ['pinar', 'mahmut', 'ibo', 'serkan'] as const;
    expect(menuFaces('story', [...un], 'ibo')).toEqual(['pinar']);
    expect(menuFaces('survivor', [...un], 'ibo')).toEqual(['ibo', 'pinar', 'mahmut']);
    expect(menuFaces('survivor', ['pinar'], 'yok')).toEqual(['pinar']);
    expect(menuFaces('overtime', [...un], 'serkan')).toEqual(['serkan']);
    expect(menuFaces('overtime', [...un], null)).toEqual(['pinar']);
    expect(menuFaces('overtime', [], null)).toEqual(['pinar']);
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
      for (const b of [...L.cards, L.pace, ...L.row])
        expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(MIN_TAP);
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
    expect(toRunConfig(d, ctx({ story: true })).pace).toBe('quick');
    expect(toRunConfig(d, ctx({ story: true, pace: 'full' })).pace).toBe('full');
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
