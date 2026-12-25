import { describe, expect, it } from 'vitest';
import { ACH, SURVIVOR, type AchData } from '../data';
import {
  ACH_TEXT_KEYS,
  achBand,
  achRows,
  achStat,
  stageRows,
  achHint,
  achOf,
  achPersonaOpen,
  achTitle,
  applyAch,
  at,
  isLive,
  karneBands,
  markAchSeen,
  achUnseen,
  stageOpen,
  type AchRun,
} from './achievements';
import type { SaveData } from './save';

/** kapalı bir mekânı açan başarım: sekiz mekân da açık, bu dosyada Çatı kapatılır (kapalı mekân yolu denensin) */
SURVIVOR.venues.cati.open = false;
const SHUT = ACH.goals.find((g) => g.unlock.length === 1 && g.unlock[0].stage && !isLive(g.unlock[0]))!;
const sv = (o: object = {}) => ({ gold: 0, up: {}, ...o }) as unknown as SaveData;
const run = (o: Partial<AchRun> = {}): AchRun => ({
  persona: 'pinar',
  venue: 'acik',
  noon: false,
  done: false,
  kills: 0,
  bosses: [],
  evos: [],
  nohit: 0,
  policy: 0,
  ...o,
});
const ids = (a: { id: string }[]) => a.map((d) => d.id);

describe('başarım verisi', () => {
  it('21 başarım, her biri en az bir şey açar, id sıralı ve tekil', () => {
    expect(ACH.goals).toHaveLength(21);
    expect(ids(ACH.goals)).toEqual(
      Array.from({ length: 21 }, (_, i) => `a${String(i + 1).padStart(2, '0')}`),
    );
    for (const g of ACH.goals) {
      expect(g.unlock.length).toBeGreaterThan(0);
      for (const u of g.unlock) expect(Object.keys(u)).toHaveLength(1);
    }
  });
  it('açılan mekânlar survivor.json venues ile aynı adlar', () => {
    for (const g of ACH.goals)
      for (const u of g.unlock) if (u.stage) expect(ACH.stages[u.stage], u.stage).toBeTruthy();
  });
});

describe('işleme', () => {
  it('ilk mülakat: a01 (İbrahim) biter, açılım kayıtta; ikinci çağrıda tekrar bitmez', () => {
    const s = sv({ iv: { runs: 1, done: 0, sizi: 0, best: 0 } });
    expect(ids(applyAch(s, run()))).toEqual(['a01']);
    expect(s.ach?.open).toContain('persona:ibo');
    expect(applyAch(s, run())).toEqual([]);
  });
  it('mekân ön koşulu: Yemekhane açılmadan orada 18:00 sayılmaz; açılınca zincir', () => {
    const s = sv({ iv: { runs: 1, done: 1, sizi: 0, best: 0 } });
    const a = applyAch(s, run({ noon: true, done: true, venue: 'yemekhane' }));
    // a02 Yemekhane'yi açar → aynı çağrıda a07 (Yemekhane 18:00) de biter
    expect(ids(a)).toEqual(['a01', 'a02', 'a05', 'a07']);
    expect(stageOpen('sunucu', s)).toBe(true);
    expect(stageOpen('cati', s)).toBe(false);
  });
  it('tek run sayaçları: 1000 etkisiz, beş farklı boss, hasarsız boss, evrimler', () => {
    const s = sv({ iv: { runs: 3, done: 0, sizi: 0, best: 0 } });
    const got = ids(
      applyAch(
        s,
        run({
          kills: 1000,
          bosses: ['kuyruk', 'can', 'bedo', 'gm', 'm55', 'can'],
          nohit: 1,
          evos: ['a', 'b', 'c', 'd', 'e'],
        }),
      ),
    );
    expect(got).toEqual(expect.arrayContaining(['a03', 'a04', 'a06', 'a11', 'a14', 'a17']));
    expect(s.ach?.c.boss).toBe(6);
    expect(s.ach?.c.bosses1).toBe(5);
  });
  it('form kademesi (pol) yokken a10/a16/a19 bitmez', () => {
    const s = sv({ iv: { runs: 99, done: 99, sizi: 1, best: 99 } });
    const got = ids(applyAch(s, run({ done: true, noon: true })));
    for (const id of ['a10', 'a16', 'a19']) expect(got).not.toContain(id);
    expect(got).toContain('a20');
  });
  it('bozuk kayıt onarılır (NaN, yanlış tip)', () => {
    const s = sv({ ach: { keep: 'x', done: [1, 'a01'], c: { noon: NaN, evos: 'x', kills1: -5 } } });
    const a = achOf(s);
    expect(a).toMatchObject({ keep: [], done: ['a01'], c: { noon: 0, evos: [], kills1: 0 } });
  });
});

describe('karne bandı', () => {
  it('en çok 3 band, fazlası Sicil’de görülmemiş kalır', () => {
    const s = sv({ iv: { runs: 1, done: 1, sizi: 0, best: 0 } });
    const fresh = applyAch(s, run({ noon: true, done: true, venue: 'yemekhane', bosses: ['kuyruk'] }));
    expect(fresh.length).toBeGreaterThan(3);
    const k = karneBands(s, fresh);
    expect(k.shown).toHaveLength(3);
    expect(k.more).toBe(fresh.length - 3);
    expect(achUnseen(s)).toHaveLength(fresh.length - 3);
    markAchSeen(s);
    expect(achUnseen(s)).toEqual([]);
  });
});

describe('persona rejimi', () => {
  it('göçte açık olan kapanmaz; başarımla açılır; köprülü persona eski koşul', () => {
    const s = sv({ ach: { keep: ['hale'], open: ['persona:ibo'] } });
    expect(achPersonaOpen('hale', s, () => false)).toBe(true);
    expect(achPersonaOpen('ibo', s, () => false)).toBe(true);
    expect(achPersonaOpen('mahmut', s, () => true)).toBe(false);
    expect(achPersonaOpen('erhan', s, () => true)).toBe(true); // a10 Aday Beyan Formu yok: köprü
    expect(achPersonaOpen('pinar', s, () => true)).toBeNull();
  });
});

describe('metin onay kapısı', () => {
  const off: AchData = { ...ACH, approved: false };
  it('onaylı: CEO ikinci göz metni; {n} sayıyla', () => {
    expect(achTitle(ACH.goals[0])).toBe('Mülakat Deneyimi Var');
    expect(achHint(ACH.goals[5])).toBe('Tek mülakatta 1.000 etkisiz.');
    expect(achHint(ACH.goals[12])).toContain('30 sn');
    expect(achHint(ACH.goals[13])).toContain('5 farklı');
    expect(achHint(ACH.goals[17])).toContain('6 farklı');
    expect(at('more', 4)).toBe("+4 kayıt daha Sicil'de.");
  });
  it('approved false → nötr sistem metni (düz işlev adı)', () => {
    expect(achTitle(ACH.goals[0], off)).toBe('Başarım 1');
    expect(achBand(ACH.goals[1], off)).toBe("12:00'yi gör."); // mekân baştan açık
    expect(achBand(SHUT, off)).toBe(`${ACH.stages[SHUT.unlock[0].stage!]} açıldı.`);
    expect(achBand(ACH.goals[0], off)).toBe('Demirbaş İbrahim açıldı.');
    expect(achHint(ACH.goals[6], off)).toBe("Yemekhane: 18:00'e ulaş.");
    expect(at('band', undefined, off)).toBe('BAŞARIM');
  });
  it('uzunluk: başlık ≤ 24, band ≤ 60, ipucu ≤ 50; marka adı yok', () => {
    const brand =
      /linkedin|whatsapp|instagram|twitter|tiktok|google|apple|microsoft|starbucks|turkcell|metrobüs a\.ş/i;
    for (const g of ACH.goals) {
      expect(achTitle(g).length, g.id).toBeLessThanOrEqual(24);
      expect(achBand(g).length, g.id).toBeLessThanOrEqual(60);
      expect(achHint(g).length, g.id).toBeLessThanOrEqual(50);
      for (const t of [achTitle(g), achBand(g), achHint(g)]) expect(brand.test(t), t).toBe(false);
    }
    for (const k of ACH_TEXT_KEYS()) if (ACH.text[k]) expect(brand.test(ACH.text[k])).toBe(false);
  });
  it('gerçek açılım / kayıt-only ayrımı', () => {
    const live = (id: string) => ACH.goals.find((g) => g.id === id)!.unlock.every(isLive);
    expect(live('a01')).toBe(true);
    expect(live('a04')).toBe(true);
    expect(live('a17')).toBe(true);
    expect(live('a02')).toBe(true); // Yemekhane herkese açık
    expect(live(SHUT.id)).toBe(false);
    expect(live('a18')).toBe(false);
  });
});

describe('achRows / stageRows (ekran modeli)', () => {
  it('kilitli "???" + ipucu + sayaç; biten başlık + band; yeni bayrağı', () => {
    const sv = { ach: undefined, iv: { runs: 1, done: 0, sizi: 0, best: 0 } } as unknown as SaveData;
    const r0 = achRows(sv);
    expect(r0).toHaveLength(21);
    expect(r0[0]).toMatchObject({ done: false, title: '???', n: 1, need: 1 });
    expect(r0[0].line).toBe(achHint(ACH.goals[0]));
    const at = ACH.goals.indexOf(SHUT);
    achOf(sv).done.push('a01', 'a02', SHUT.id);
    achOf(sv).seen.push('a01');
    const r1 = achRows(sv);
    expect(r1[0]).toMatchObject({ done: true, fresh: false, title: achTitle(ACH.goals[0]), live: true });
    expect(r1[1]).toMatchObject({ done: true, fresh: true, live: true });
    expect(r1[1].line).toBe(achHint(ACH.goals[1])); // baştan açık mekân: "açıldı" değil, koşul
    expect(r1[at]).toMatchObject({ done: true, fresh: true, live: false }); // mekân: kayıtta · yakında
    expect(r1[at].line).toBe(achBand(SHUT));
    expect(r1[at].line).not.toBe(achHint(SHUT));
  });
  it('mekânlar: Açık Ofis açık ve canlı, kilitliler "?" + ipucu', () => {
    const sv = {} as SaveData;
    const s = stageRows(sv);
    expect(s[0]).toMatchObject({ id: 'acik', open: true, live: true, hint: null });
    // seçilebilir mekân (survivor.json open) başarım beklemez
    expect(s.find((x) => x.id === 'otopark')).toMatchObject({ name: 'Otopark', open: true, live: true });
    expect(s.find((x) => x.id === 'yemekhane')).toMatchObject({ name: 'Yemekhane', open: true, live: true });
    const id = SHUT.unlock[0].stage!,
      y = s.find((x) => x.id === id)!;
    expect(y).toMatchObject({ name: '?', open: false });
    expect(y.hint).toBe(achHint(SHUT));
    achOf(sv).open.push(`stage:${id}`);
    expect(stageRows(sv).find((x) => x.id === id)).toMatchObject({ open: true, live: false });
  });
});

describe('a21 eşya kır (loot paketi)', () => {
  it("kırılan eşya birikir, 20'de biter; kırılmadıkça kayda sayaç yazılmaz", () => {
    const s = sv({ iv: { runs: 1, done: 0, sizi: 0, best: 0 } });
    applyAch(s, run());
    expect(s.ach?.c).not.toHaveProperty('broke');
    applyAch(s, run({ broke: 12 }));
    expect(ids(applyAch(s, run({ broke: 7 })))).not.toContain('a21');
    expect(ids(applyAch(s, run({ broke: 1 })))).toContain('a21');
    expect(achStat('broke', s)).toBe(20);
  });
});
