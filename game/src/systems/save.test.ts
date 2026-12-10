// Kayıt diski (ADR 0016 §3): açılışta göç + yazım, yedek, bozuk kopya, yazma kilidi, eski anahtarların taşınması,
// Vaka (hold) ve "Yeni oyun"un eski davranışı. Saf göç kuralları save-migrate.test.ts.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CURRENT } from './save-migrate';

const fx = (f: string) => readFileSync(new URL(`../../tests/fixtures/saves/${f}`, import.meta.url), 'utf8');
const KEY = 'of_save_phaser_v1',
  BAK = 'of_save_bak',
  BAD = 'of_save_bad';
const store = new Map<string, string>();
const disk = () => JSON.parse(store.get(KEY) ?? 'null') as Record<string, unknown> | null;

/** localStorage'ı kur, save.ts'i baştan yükle (açılış göçü modül yüklenirken koşar) */
async function boot(init: Record<string, string>) {
  store.clear();
  for (const [k, v] of Object.entries(init)) store.set(k, v);
  vi.resetModules();
  const save = await import('./save'),
    meta = await import('./meta');
  return { ...save, MetaSettings: meta.MetaSettings };
}
beforeEach(() => {
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('açılış', () => {
  it('v1 + eski 5 anahtar: kayda taşınır, hemen yazılır, anahtarlar silinir, yedek = özgün v1', async () => {
    const v1 = fx('v1-week1-friday.json');
    const { Save, SaveBoot } = await boot({
      [KEY]: v1,
      of_quick: '0',
      of_mode: 'full',
      of_persona: 'ibo',
      of_best: '700',
      of_hero_seen: '["pinar"]',
      of_mute: '1',
    });
    expect(SaveBoot).toEqual({ source: 'main', from: 1, legacy: true });
    expect(Save.data.prefs).toEqual({ mode: 'survivor', persona: 'ibo' }); // schema 5: mod kimliği; F6B tempo yok
    expect(disk()).toMatchObject({ schema: CURRENT, gold: 410, best: 700, seen: { hero: ['pinar'] } });
    for (const k of ['of_quick', 'of_mode', 'of_persona', 'of_best', 'of_hero_seen'])
      expect(store.has(k), k).toBe(false);
    expect(store.get('of_mute')).toBe('1'); // cihaz ayarı kayıt dışında kalır
    expect(store.get(BAK)).toBe(v1);
  });
  it('güncel şema (v10), anahtar yok: açılışta yazılmaz (bugünkü gibi)', async () => {
    const v10 = fx('v10-single-pace.json');
    await boot({ [KEY]: v10 });
    expect(store.get(KEY)).toBe(v10);
    expect(store.has(BAK)).toBe(false);
  });
  it('v2 kayıt, satır hafızasıyla: açılışta 4’e göçüp yazılır, eski metin yedekte, kalıcı kimlik', async () => {
    const v2 = fx('v2-line-hist.json');
    await boot({ [KEY]: v2 });
    expect(store.get(BAK)).toBe(v2);
    expect(disk()).toMatchObject({
      schema: CURRENT,
      lines: { hist: { 'ui:ot:ot.quip.pinar': ['ot.quip.pinar.1'] } },
    });
  });
  it('v2 kayıt: güncel şemaya göçüp hemen yazılır, yedek = özgün v2, alanlar aynen', async () => {
    const v2 = fx('v2-basic.json');
    const { Save, SaveBoot } = await boot({ [KEY]: v2 });
    expect(SaveBoot).toEqual({ source: 'main', from: 2, legacy: false });
    const { fullWins: _fw, ...raw } = JSON.parse(v2) as Record<string, unknown> & { prefs: object };
    expect('fullWins' in disk()!).toBe(false); // 9 → 10 (F6B)
    expect('pace' in (disk()!.prefs as object)).toBe(false);
    expect(disk()).toMatchObject({
      ...raw,
      schema: CURRENT,
      tea: null,
      clues: [],
      tries: 0,
      prefs: { persona: (raw.prefs as { persona: unknown }).persona, mode: 'survivor' }, // 4 → 5
      hist: { 'mood:pinar': ['yorgun'] }, // 5 → 6: satır katmanı (intro) lines'a
      lines: { hist: { 'cut:pinar:intro': [expect.any(String)] }, seen: [] },
    });
    expect(store.get(BAK)).toBe(v2);
    expect(Save.data.prefs.persona).toBe('pinar');
  });
  it('ana kayıt yarım: yedekten açılır, bozuk metin of_save_bad, ana onarılır', async () => {
    const { Save, SaveBoot } = await boot({ [KEY]: '{"day": 3, "go', [BAK]: fx('v1-first-day.json') });
    expect(SaveBoot.source).toBe('bak');
    expect(Save.data.gold).toBe(120);
    expect(store.get(BAD)).toBe('{"day": 3, "go');
    expect(disk()).toMatchObject({ schema: CURRENT, gold: 120 });
  });
  it('ikisi de bozuk: yeni kayıt, bozuk kopya saklanır', async () => {
    const { Save, SaveBoot } = await boot({ [KEY]: 'xx', [BAK]: 'yy' });
    expect(SaveBoot.source).toBe('new');
    expect(Save.data.day).toBe(0);
    expect(store.get(BAD)).toBe('xx');
  });
});

describe('yazma: önceki sağlam kayıt yedekte', () => {
  it('her yazımda bir önceki kayıt of_save_bak', async () => {
    const { Save } = await boot({ [KEY]: fx('v2-basic.json') });
    Save.data.gold = 1;
    Save.write();
    const first = store.get(KEY);
    Save.data.gold = 2;
    Save.write();
    expect(JSON.parse(store.get(BAK)!).gold).toBe(1);
    expect(store.get(BAK)).toBe(first);
    expect(disk()!.gold).toBe(2);
  });
});

describe('yazma kilidi: kayıt bu koddan yeni', () => {
  it('okunur ama hiç yazılmaz (ana, yedek, eski anahtarlar); içe aktarma reddedilir', async () => {
    const fut = fx('v99-future.json');
    const { Save, MetaSettings } = await boot({ [KEY]: fut, of_quick: '0' });
    expect(Save.locked).toBe(true);
    expect(Save.data.gold).toBe(120);
    Save.data.gold = 5;
    Save.write();
    MetaSettings.setMode('quick');
    Save.reset();
    expect(store.get(KEY)).toBe(fut);
    expect(store.has(BAK)).toBe(false);
    expect(store.get('of_quick')).toBe('0');
    expect(Save.load(JSON.parse(fx('v1-first-day.json')))).toBe(false);
    expect(store.get(KEY)).toBe(fut);
  });
  it('kilitsiz kod da gelecek şemalı yedeği içe aktarmaz', async () => {
    const { Save } = await boot({});
    expect(Save.load(JSON.parse(fx('v99-future.json')))).toBe(false);
    expect(Save.data.schema).toBe(CURRENT);
  });
});

describe('tercihler (eski MetaSettings davranışı)', () => {
  it('varsayılan Survivor; Fazla Mesai seçilir (kapalıyken Survivor); rekor yalnız büyür', async () => {
    const { MetaSettings } = await boot({});
    expect(MetaSettings.mode(true)).toBe('quick');
    MetaSettings.setMode('ot');
    expect([MetaSettings.mode(true), MetaSettings.mode(false)]).toEqual(['ot', 'quick']);
    expect(MetaSettings.best(300)).toBe(300);
    expect(MetaSettings.best(100)).toBe(300);
    expect(disk()).toMatchObject({ prefs: { mode: 'overtime' }, best: 300 });
    expect('pace' in (disk()!.prefs as object)).toBe(false); // F6B: tempo alanı yazılmaz
  });
  it('kahraman tanıtımı bir kez tam', async () => {
    const { Save } = await boot({});
    expect(Save.heroSeen('pinar')).toBe(false);
    Save.markHero('pinar');
    Save.markHero('pinar');
    expect(disk()!.seen).toEqual({ hero: ['pinar'] });
  });
});

describe('Yeni oyun ve içe aktarma: eski anahtarlardaki gibi', () => {
  it('reset: ilerleme ve görülen kahramanlar silinir; mod, persona, rekor kalır', async () => {
    const { Save } = await boot({ [KEY]: fx('v2-basic.json') });
    Save.reset();
    expect(disk()).toMatchObject({
      day: 0,
      gold: 0,
      prefs: { mode: 'survivor', persona: 'pinar' },
      best: 640,
      seen: { hero: [] },
    });
  });
  it('v1 yedek içe aktarılınca cihazdaki tercihler kalır; v2 yedek kendi tercihini getirir', async () => {
    const { Save } = await boot({ [KEY]: fx('v2-basic.json') });
    expect(Save.load(JSON.parse(fx('v1-week1-friday.json')))).toBe(true);
    expect(disk()).toMatchObject({
      schema: CURRENT,
      gold: 410,
      prefs: { persona: 'pinar' },
      best: 640,
    });
    const v2 = {
      ...JSON.parse(fx('v2-basic.json')),
      prefs: { mode: null, pace: 'quick', persona: 'ibo' },
      best: 1,
    };
    expect(Save.load(v2)).toBe(true);
    expect(disk()).toMatchObject({ prefs: { persona: 'ibo' }, best: 1 });
  });
});

describe('Vaka (hold): oyun alanları diske gitmez, tercih/rekor/görülen kahraman gider', () => {
  it('run içinde tercih ve rekor yazılır, gün yazılmaz; release sonrası ikisi de doğru', async () => {
    const { Save, MetaSettings } = await boot({ [KEY]: fx('v2-basic.json') });
    Save.hold();
    Save.data.day = 99;
    Save.data.gold = 9999;
    Save.write();
    expect(disk()!.day).toBe(1);
    MetaSettings.best(880);
    Save.markHero('ibo');
    expect(disk()).toMatchObject({ day: 1, gold: 120, best: 880, seen: { hero: ['pinar', 'ibo'] } });
    Save.release((sv) => (sv.gold += 5));
    expect(Save.data).toMatchObject({ day: 1, gold: 125, best: 880 });
    expect(disk()).toMatchObject({ day: 1, gold: 125, best: 880, seen: { hero: ['pinar', 'ibo'] } });
  });
});
