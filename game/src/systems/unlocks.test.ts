import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACH, F3_GOALS, PERSONA, ROSTER, SURVIVOR, openGoals, openRoster } from '../data';
import { achBand, achHint } from './achievements';
import { bars, effects, nameLine, roleLine } from '../ui/persona-info';
import { ORDER, UNLOCK, freshUnlocks, isPlayable, isUnlocked, progress, unlockHint } from './unlocks';
import type { SaveData } from './save';

const sv = (o: Partial<SaveData> = {}) =>
  ({
    runs: 0,
    wins: 0,
    fesih: 0,
    kills: 0,
    earned: 0,
    bestKills: 0,
    bestPay: 0,
    friWins: 0,
    seenUnlock: [],
    ...o,
  }) as SaveData;
const unlocked = (s: SaveData) => ORDER.filter((id) => isUnlocked(id, s));

describe('bütün personalar açık (Cenk 2026-12-24 "Evet, hepsi açılsın")', () => {
  it('oyunda açık; `?locks` ve veri bayrağı eski kilitleri geri getirir', () => {
    expect(openRoster('')).toBe(true);
    expect(openRoster('?test&iv=1')).toBe(true);
    expect(openRoster('?test&locks')).toBe(false);
    expect(openRoster('', false)).toBe(false);
    expect(openRoster(null)).toBe(false); // birim testi: aşağıdaki kilit kuralları sınanmaya devam eder
  });
  it('yeni oyuncuda 11 persona da açık (gizli Murat Bey dahil), açılış töreni yok', () => {
    expect(ORDER.every((id) => isUnlocked(id, sv(), true))).toBe(true);
    expect(freshUnlocks(sv({ runs: 9, wins: 4, fesih: 3 }), true)).toEqual([]);
  });
  it('"persona aç" hedefleri düşer, ötekiler kalır', () => {
    const g = openGoals(F3_GOALS, true).goals;
    expect(g.some((x) => x.cat === 'persona')).toBe(false);
    expect(g).toHaveLength(F3_GOALS.goals.filter((x) => x.cat !== 'persona').length);
    expect(openGoals(F3_GOALS, false)).toBe(F3_GOALS);
  });
  it('yalnız persona ya da açık mekân açan başarım "… başvurdu/açıldı" demez, koşulunu yazar; başka şey de açan aynı kalır', () => {
    const only = ACH.goals.filter((d) =>
      d.unlock.every((u) => u.persona || (!!u.stage && !!SURVIVOR.venues[u.stage]?.open)),
    );
    expect(only.length).toBeGreaterThan(0);
    for (const d of only) expect(achBand(d, ACH, true)).toBe(achHint(d));
    const mixed = ACH.goals.filter((d) => !only.includes(d));
    for (const d of mixed) expect(achBand(d, ACH, true)).toBe(achBand(d, ACH, false));
  });
});

describe('persona kilitleri', () => {
  it('baştan yalnızca Pınar ve Serkan; 8 persona + gizli Murat Bey açılacak', () => {
    expect(unlocked(sv())).toEqual(['pinar', 'serkan']);
    expect(Object.keys(UNLOCK)).toHaveLength(9);
    expect(ORDER).toHaveLength(11);
  });
  it('her açılacak personanın kartı var (oynanabilir ya da ROSTER)', () => {
    for (const id of ORDER) expect(id in PERSONA || id in ROSTER).toBe(true);
    expect(isPlayable('mahmut')).toBe(true);
    expect(isPlayable('hale')).toBe(true);
    expect(isPlayable('huseyin')).toBe(true);
    expect(isPlayable('erhan')).toBe(true);
    expect(isPlayable('timur')).toBe(true);
    expect(isPlayable('nuri')).toBe(true);
  });
  it('erken ve öğretici: ilk Fesih ya da 3 mesai → Mahmut, ilk 18:00 → İbo', () => {
    expect(unlocked(sv({ fesih: 1 }))).toContain('mahmut');
    expect(unlocked(sv({ runs: 2 }))).not.toContain('mahmut');
    expect(unlocked(sv({ runs: 3 }))).toContain('mahmut');
    expect(unlocked(sv({ wins: 1 }))).toContain('ibo');
    expect(unlocked(sv({ fesih: 3 }))).not.toContain('ibo');
  });
  it('sonrakiler sayaçlardan: Hale 3 Fesih ya da 6 mesai, Hüseyin 8 mesai, Erhan Cuma, Mehmet 1.500, Timur tam mesai, Nuri ₺200', () => {
    expect(isUnlocked('hale', sv({ runs: 5 }))).toBe(false);
    expect(isUnlocked('hale', sv({ runs: 6 }))).toBe(true);
    expect(isUnlocked('hale', sv({ fesih: 2 }))).toBe(false);
    expect(isUnlocked('hale', sv({ fesih: 3 }))).toBe(true);
    expect(isUnlocked('huseyin', sv({ runs: 8 }))).toBe(true);
    expect(isUnlocked('erhan', sv({ friWins: 1 }))).toBe(true);
    expect(isUnlocked('mehmet', sv({ bestKills: 1499 }))).toBe(false);
    expect(isUnlocked('mehmet', sv({ bestKills: 1500 }))).toBe(true);
    expect(isUnlocked('timur', sv({ wins: 2 }))).toBe(false);
    expect(isUnlocked('timur', sv({ wins: 3 }))).toBe(true);
    expect(isUnlocked('nuri', sv({ bestPay: 199 }))).toBe(false);
    expect(isUnlocked('nuri', sv({ bestPay: 200 }))).toBe(true);
  });
  it('eski kayıt (yeni sayaçlar yok) hata vermez, kilitli kalır', () => {
    const old = { runs: 2, wins: 1, fesih: 1, seenUnlock: [] } as unknown as SaveData;
    expect(isUnlocked('mehmet', old)).toBe(false);
    expect(progress('nuri', old)).toBe('₺0/₺200');
  });
  it('ilerleme: "1/3", binlik ayraç, ₺; tek adımlıkta boş', () => {
    expect(progress('ibo', sv())).toBe('');
    expect(progress('mahmut', sv({ runs: 1 }))).toBe('1/3 mesai');
    expect(progress('hale', sv({ fesih: 1, runs: 4 }))).toBe('1/3 · 4/6');
    expect(progress('mehmet', sv({ bestKills: 812 }))).toBe('812/1.500');
    expect(progress('nuri', sv({ bestPay: 9999 }))).toBe('₺200/₺200');
  });
  it('açılış töreni bir kez, sırayla', () => {
    expect(freshUnlocks(sv({ fesih: 3 }))).toEqual(['mahmut', 'hale']);
    expect(freshUnlocks(sv({ fesih: 3, seenUnlock: ['mahmut'] }))).toEqual(['hale']);
  });
});

describe('persona kartı', () => {
  it('rol satırı: "yeni mezun · 23"; açılacaklarda unvan', () => {
    expect(roleLine(PERSONA.pinar)).toBe('yeni mezun · 23');
    expect(roleLine(ROSTER.nuri)).toBe('çapkın danışman · 30');
  });
  it('kart ikinci satırı: "Ad · unvan · yaş"', () => {
    expect(nameLine(PERSONA.pinar)).toBe('Pınar · yeni mezun · 23');
    expect(nameLine(ROSTER.huseyin)).toBe('Hüseyin · birim müdürü · 40');
  });
  it('10 karakterin hepsinin mottosu var (kartta kilitliyken de görünür), kısa ve tırnaklı', () => {
    for (const id of ORDER) {
      const q = (id in PERSONA ? PERSONA[id as keyof typeof PERSONA] : ROSTER[id as keyof typeof ROSTER]).q;
      expect(q).toMatch(/^".+"$/);
      expect(q.length - 2).toBeLessThanOrEqual(44);
    }
  });
  it('kimlik esprisi yok: tanımlarda "Latin" geçmez', () => {
    expect(JSON.stringify(ROSTER)).not.toMatch(/latin/i);
  });
  it('etkiler veriden üretilir', () => {
    expect(effects(PERSONA.pinar)).toEqual(['+%10 XP', '−%10 hasar']);
    expect(effects(PERSONA.mahmut)).toContain('1 kez ölmez');
    expect(effects(PERSONA.serkan)).toContain('+%40 toplama menzili');
  });
  it('can ve hız çubukları 2–5, en hızlı Serkan (FS3: Mahmut en sağlam değil, Cenk 2026-12-03 kabul)', () => {
    for (const P of Object.values(PERSONA)) {
      const b = bars(P);
      expect(b.hp).toBeGreaterThanOrEqual(2);
      expect(b.spd).toBeLessThanOrEqual(5);
    }
    // FS3 denge (character-kits.md §11): Mahmut alınan hasar 1,5 → çubuk 3; Cenk 2026-12-03 kabul: Mahmut artık en sağlam değil
    expect(bars(PERSONA.mahmut).hp).toBeGreaterThanOrEqual(3);
    expect(bars(PERSONA.serkan).spd).toBe(5);
  });
});

describe('Survivor rejiminde Nuri köprüsü (survivor.json bridge.nuri)', () => {
  afterEach(() => vi.unstubAllGlobals());
  const N = SURVIVOR.bridge!.nuri!;
  it('Mülakat sayısı Hikâye sayısından küçük, Survivor prim tavanının (~₺170) altında', () => {
    expect(N).toBeLessThan(200);
    expect(N).toBeLessThanOrEqual(160);
  });
  it('rejimde köprü Mülakat sayısıyla açılır; Hikâye kuralı aynı', () => {
    expect(isUnlocked('nuri', sv({ bestPay: N }))).toBe(false); // ?test yok: eski kural (₺200)
    vi.stubGlobal('location', { search: '?iv=1&locks' }); // kilit kuralı: oyunda herkes açık
    expect(isUnlocked('nuri', sv({ bestPay: N - 1 }))).toBe(false);
    expect(isUnlocked('nuri', sv({ bestPay: N }))).toBe(true);
    expect(progress('nuri', sv({ bestPay: 9999 }))).toBe(`₺${N}/₺${N}`);
    expect(unlockHint('nuri')).toContain(`₺${N}`);
  });
});
