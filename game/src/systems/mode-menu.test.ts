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
  MENU_LABEL,
  menuFocus,
  menuCta,
  dayLabel,
  MODE_NAME,
  menuHook,
  MENU_TAGLINE,
  menuOn,
  menuLanes,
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
  it("iki mod, kilit yok; Hikâye Pınar ile sabaha, Survivor Personel Dosyası'na", () => {
    expect(MENU_MODES).toEqual(['story', 'survivor', 'overtime']); // tip listesi; lobi veriden (menuLanes)
    expect(menuLanes()).toEqual(['story', 'survivor']); // 2026-12-18: Fazla Mesai 18:00 "Kal?" uzantısı
    expect(MODES.overtime.enabled).toBe(false);
    expect(menuEvent('story')).toEqual({ type: 'pickMode', mode: 'story', persona: 'pinar', hero: true });
    expect(menuEvent('survivor')).toEqual({ type: 'menu', mode: 'survivor' });
    expect(menuEvent('overtime')).toEqual({ type: 'menu', mode: 'overtime' });
    expect(MODES.story.personas).toEqual(['pinar']);
  });
  it('odak: kayıtlı son mod; bozuk/eski değer Hikâye', () => {
    expect(menuFocus('overtime', MENU_MODES)).toBe('overtime');
    expect(menuFocus('story')).toBe('story');
    expect(menuFocus('daily')).toBe('story');
    expect(menuFocus(null)).toBe('story');
    expect(menuFocus(NaN)).toBe('story');
    expect(menuLanes()).toContain(menuFocus('overtime'));
  });
});

// T29: lobideki turnikeler veriden (`modes.json menu.lanes`); 2 ya da 3 turnikeye geçiş yalnız veri değişikliği
describe('turnike listesi (T29)', () => {
  it('veriden: geçerli liste soldan sağa aynen', () => {
    expect(menuLanes({ lanes: ['story', 'survivor', 'overtime'] })).toEqual([
      'story',
      'survivor',
      'overtime',
    ]);
    expect(menuLanes({ lanes: ['story', 'survivor'] })).toEqual(['story', 'survivor']);
    expect(menuLanes(MENU)).toEqual(menuLanes());
    expect(menuLanes().length).toBeGreaterThanOrEqual(2);
    expect(menuLanes().length).toBeLessThanOrEqual(3);
  });
  it('bilinmeyen ve yinelenen id atılır; boş, bozuk ya da tek mod → üç mod', () => {
    expect(menuLanes({ lanes: ['story', 'daily', 'story', 'survivor'] })).toEqual(['story', 'survivor']);
    for (const bad of [undefined, null, 'story', [], ['story'], [1, 2], { a: 1 }])
      expect(menuLanes({ lanes: bad })).toEqual(MENU_MODES);
  });
  it('turnikesi kalkan mod (Fazla Mesai) odakta kalmaz: Hikâye, Hikâye de yoksa ilk turnike', () => {
    const two = menuLanes({ lanes: ['story', 'survivor'] });
    expect(menuFocus('overtime', two)).toBe('story');
    expect(menuFocus('survivor', two)).toBe('survivor');
    expect(menuFocus('overtime', ['survivor', 'overtime'])).toBe('overtime');
    expect(menuFocus('story', ['survivor', 'overtime'])).toBe('survivor');
  });
});

describe('marka', () => {
  it('slogan onaylı (kök CLAUDE.md §1), asansör holünün pirinç plakasında', () => {
    expect(MENU_TAGLINE).toBe('Beyaz yaka paça hayatta kal.');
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
      expect(menuLanes()).toContain(menuFocus(data.prefs.mode));
      for (const k of ['day', 'gold', 'runs', 'wins', 'fesih'] as const)
        if (Number.isFinite(before[k]) && !(k === 'gold' && data.offer?.refund && Number(before.schema) < 12))
          expect(data[k], `${f} ${k}`).toBe(before[k]);
      // şema 12 iadesi: ₺ yalnız eski fiyatla harcanan kadar artar (azalmaz)
      if (data.offer?.refund && Number(before.schema) < 12)
        expect(data.gold).toBe(Number(before.gold) + data.offer.refund);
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
      blurb: 'Aday aranıyor. Bulununca kovalanıyor.',
      chips: ['Mülakat Günü', '~7,5 dakika'],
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
  it('birincil düğme (T33d): Hikâye bugünkü günüyle DEVAM, ilk gün BAŞLA; diğer modlar BAŞLA', () => {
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
    // Survivor oynanıyor (üstte Salı), Hikâye takvimi park: Hikâye'nin günü park takviminden
    expect(menuCta('story', sv(1, 0))).toEqual({ main: 'BAŞLA', info: 'Hafta 1 · Pazartesi' });
    expect(menuCta('story', sv(1, 7))).toEqual({ main: 'DEVAM', info: 'Hafta 2 · Çarşamba' });
    expect(menuCta('survivor', sv(1, 7))).toEqual({ main: 'BAŞLA', info: null });
    expect(menuCta('overtime', sv(9, 9))).toEqual({ main: 'BAŞLA', info: null });
    // bozuk gün → ilk gün
    expect(menuCta('story', sv(0, NaN))).toEqual({ main: 'BAŞLA', info: 'Hafta 1 · Pazartesi' });
    expect(dayLabel(-3)).toBe('Hafta 1 · Pazartesi');
    expect(dayLabel(4.7)).toBe('Hafta 1 · Cuma');
    expect(dayLabel(5)).toBe('Hafta 2 · Pazartesi');
  });
});

it('Survivor çipindeki süre survivor.json ile aynı (900 oyun sn / scale)', () => {
  const { scale } = JSON.parse(readFileSync(new URL('../data/survivor.json', import.meta.url), 'utf8')) as {
    scale: number;
  };
  const min = (900 / scale / 60).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  expect(MENU_LABEL.survivor.chips[1]).toBe(`~${min} dakika`);
});
