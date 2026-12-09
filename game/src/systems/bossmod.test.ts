import { describe, expect, it } from 'vitest';
import { BOSSMOD, EVENTS } from '../data';
import APPROVED from '../data/bossmod.json';
import {
  bossModText,
  delayBosses,
  hiddenAt,
  modFits,
  pickBossMods,
  regenAmt,
  type BossModCtx,
} from './bossmod';

const BOSSES = EVENTS.filter((e) => e.do === 'boss' && e.type).map((e) => e.type!);
const ctx = (o: Partial<BossModCtx> = {}): BossModCtx => ({
  persona: 'pinar',
  day: 3,
  runs: 5,
  week: 1,
  dayIdx: 2,
  rule: 'per',
  agendaBoss: [],
  bosses: BOSSES,
  ...o,
});

describe('R13 boss gündem maddesi (faz2-systems.md §6)', () => {
  it('veri: 7 madde, onaylı ad ≤ 18, satır ≤ 40; sayılar tasarımdaki gibi', () => {
    expect(Object.keys(BOSSMOD.mods)).toEqual([
      'kamera',
      'liste',
      'uzatma',
      'gundemdisi',
      'ekkatilimci',
      'ertelendi',
      'kisa',
    ]);
    for (const m of Object.values(BOSSMOD.mods)) {
      expect(m.name.length).toBeGreaterThan(0);
      expect(m.name.length).toBeLessThanOrEqual(18);
      expect(m.line.length).toBeLessThanOrEqual(40);
    }
    expect(BOSSMOD.chance).toBe(0.4);
    expect(BOSSMOD.maxPerDay).toBe(2);
    expect(APPROVED.mods.liste.name).toBe('Herkes Davetli');
    expect(modFits(BOSSMOD.mods.ertelendi, 'm55')).toBe(false);
    expect(modFits(BOSSMOD.mods.kamera, 'm55')).toBe(true);
  });
  it('1. hafta Pazartesi hiç; günde en çok 2; uygun madde; tohumlu (aynı gün aynı)', () => {
    expect(pickBossMods(ctx({ week: 1, dayIdx: 0 }))).toEqual({});
    let any = 0,
      tot = 0;
    for (let d = 1; d <= 300; d++) {
      const c = ctx({ day: d, runs: d * 3 }),
        a = pickBossMods(c);
      expect(pickBossMods(c)).toEqual(a);
      const ks = Object.keys(a);
      expect(ks.length).toBeLessThanOrEqual(2);
      for (const [t, id] of Object.entries(a)) expect(modFits(BOSSMOD.mods[id], t)).toBe(true);
      if (ks.length) any++;
      tot += ks.length;
    }
    // 5 boss × %40, tavan 2: ortalama ~1,6 madde/gün
    expect(any).toBeGreaterThan(200);
    expect(tot / 300).toBeGreaterThan(1.2);
  });
  it('eksen tekliği: gündem ya da gün kuralı değiştirdiği boss maddesiz', () => {
    for (let d = 1; d <= 200; d++) {
      expect(pickBossMods(ctx({ day: d, agendaBoss: ['bedo'] })).bedo).toBeUndefined();
      expect(pickBossMods(ctx({ day: d, rule: 'car' })).kuyruk).toBeUndefined();
      expect(pickBossMods(ctx({ day: d, rule: 'cum' })).gm).toBeUndefined();
    }
  });
  it('Ertelendi: +30 oyun-sn, saat etiketi; komşu ağır olaya 60 sn yakınsa madde düşer', () => {
    const ev = EVENTS.filter((e) => ['boss', 'murat', 'end'].includes(e.do));
    const a = delayBosses(ev, { kuyruk: 'ertelendi', can: 'kamera' });
    const k0 = ev.find((e) => e.type === 'kuyruk')!,
      k1 = a.events.find((e) => e.type === 'kuyruk')!;
    expect(k1.t).toBe(k0.t + 30);
    expect(k1.time).not.toBe(k0.time);
    expect(a.mods).toEqual({ kuyruk: 'ertelendi', can: 'kamera' });
    expect(ev.find((e) => e.type === 'kuyruk')!.t).toBe(k0.t); // girdi değişmez
    // F5O eşit takvim: Bedo 567 → 597 (Murat 500, GM 700 uzak) ve GM 700 → 730 (m55 891 uzak) kalır;
    // Performans Müdürü 433 → 463 Murat Bey'e (500) 60 sn'den yakın → madde düşer, saat yerinde
    expect(delayBosses(ev, { bedo: 'ertelendi' }).mods.bedo).toBe('ertelendi');
    expect(delayBosses(ev, { gm: 'ertelendi' }).mods.gm).toBe('ertelendi');
    const g = delayBosses(ev, { can: 'ertelendi' });
    expect(g.mods.can).toBeUndefined();
    expect(g.events.find((e) => e.type === 'can')!.t).toBe(ev.find((e) => e.type === 'can')!.t);
  });
  it("Kamera Kapalı: 10 sn'de bir 2 sn; Toplantı Uzatıldı: yarı canda bir kez %25", () => {
    expect(hiddenAt(1, [10, 2])).toBe(false);
    expect(hiddenAt(8.5, [10, 2])).toBe(true);
    expect(hiddenAt(10.5, [10, 2])).toBe(false);
    expect(hiddenAt(19, [10, 2])).toBe(true);
    expect(hiddenAt(5, undefined)).toBe(false);
    expect(regenAmt(60, 100, false, [0.5, 0.25])).toBe(0);
    expect(regenAmt(40, 100, false, [0.5, 0.25])).toBe(25);
    expect(regenAmt(40, 100, true, [0.5, 0.25])).toBe(0);
    expect(regenAmt(0, 100, false, [0.5, 0.25])).toBe(0);
  });
  it('oyuncu metni: onaylı ad + satır; bilinmeyen id null', () => {
    expect(bossModText('kisa')).toEqual({
      name: 'Kısa Toplantı',
      line: "Gerçekten kısa. 45 sn'de ödülsüz kalkar.",
    });
    expect(bossModText('yok')).toBeNull();
    expect(bossModText(undefined)).toBeNull();
  });
});
