import { afterEach, describe, expect, it } from 'vitest';
import { F3_TADIL, FAZ2, WD, type F3ItemData } from '../data';
import { f2Loadout, f2Roll, type CardScene } from './faz2-fx';
import { newRun } from './faz2';
import {
  F3_ITEM_IDS,
  F3_ITEMS,
  MOD_PILOT,
  f3Gates,
  f3Hook,
  f3Loadout,
  f3Run,
  itemOn,
  modAllow,
  type F3Gates,
  type F3Item,
} from './faz3-items';
import { streamRng } from './gen';
import { contractFx } from './contract';
import { payout, type RunResult } from './meta';
import { applyChoice, cardKey, pendingMod, rollOptions, type Loadout, type RollOpts } from './progression';
import { Rng } from './rng';

const ALL = new Set(Object.keys(WD));
/** Verilen maddeleri test içinde kapatır (JSON'daki onay ne olursa olsun); diğerleri sevkiyattaki gibi. */
const shut = (...ids: F3Item[]): Record<F3Item, F3ItemData> => ({
  ...F3_ITEMS,
  ...Object.fromEntries(ids.map((i) => [i, { approved: false }])),
});
/** Bütün maddeler kapalı (Faz 3 maddeleri öncesi oyun) */
const ALL_SHUT = () => shut(...F3_ITEM_IDS);
const off = (): F3Gates => f3Gates('', ALL_SHUT());
/** Sevkiyattaki onaylar: R16 hedefler + R19 sözleşme + R18 Tadil + R22 Işıklar (Cenk onayı 2026-12-02) + R21 Vaka (2026-12-03) açık */
const SHIPPED: F3Gates = { goals: true, tadil: true, contract: true, daily: true, dark: true };

describe('Faz 3 madde kapıları (plan adım 0)', () => {
  it('beş madde, her biri kendi JSON onayıyla: hepsi açık (R16, R18, R19, R22 Cenk 2026-12-02; R21 2026-12-03)', () => {
    expect(F3_ITEM_IDS).toEqual(['goals', 'tadil', 'contract', 'daily', 'dark']);
    // KAPI: approved true yalnız madde bitip ölçülünce ve metni onaylanınca (açma ayrı karar, plan "Ne zaman")
    for (const id of F3_ITEM_IDS) expect(F3_ITEMS[id].approved, id).toBe(SHIPPED[id]);
    for (const s of ['', '?test', '?test&faz3', '?faz2&faz3', '?f3=', '?f3=goalsx']) {
      expect(f3Gates(s), s).toEqual(SHIPPED);
      // onay kapalıyken kancasız hiçbir madde açılmaz
      expect(Object.values(f3Gates(s, ALL_SHUT())), s).toEqual([false, false, false, false, false]);
    }
  });
  it('yerel kanca madde başına açar: ?f3=<id>[,<id>], ?f3=all hepsini', () => {
    expect(f3Gates('?test&f3=goals', ALL_SHUT())).toEqual({
      goals: true,
      tadil: false,
      contract: false,
      daily: false,
      dark: false,
    });
    expect(f3Gates('?f3=tadil,dark&seed=3', ALL_SHUT())).toMatchObject({
      tadil: true,
      dark: true,
      goals: false,
    });
    expect(Object.values(f3Gates('?f3=all', ALL_SHUT()))).toEqual([true, true, true, true, true]);
    expect(f3Hook('?f3=daily', 'daily')).toBe(true);
    expect(f3Hook('?xf3=daily', 'daily')).toBe(false);
  });
  it('onaylı madde ancak Faz 3 ana bayrağı açıkken açık; ana bayrak kapalıysa kanca yine açar', () => {
    const items = { ...ALL_SHUT(), contract: { approved: true } };
    expect(itemOn('contract', '', items, { approved: true })).toBe(true);
    expect(itemOn('contract', '', items, { approved: false })).toBe(false);
    expect(itemOn('goals', '', items, { approved: true })).toBe(false);
    expect(itemOn('goals', '?f3=goals', items, { approved: false })).toBe(true);
  });
});

/** Kart matrisi: başlangıç, pilot Tadil bekleyen, evrim hazır, 6 silah, Faz 2 açık/kapalı, Kapsam Dışı */
const LOADOUTS: Loadout[] = [
  { w: { latte: 1 }, pas: {} },
  { w: { atas: 3, latte: 2 }, pas: { espresso: 1 }, mod: {}, modOff: {} },
  { w: { faks: 4, excel: 3 }, pas: { tepsi: 2 }, mod: {}, modOff: {}, perks: {} },
  { w: { excel: 4, cay: 2 }, pas: { espresso: 1 }, mod: {}, modOff: {} },
  {
    w: { latte: 3, faks: 1, atas: 1, cay: 1, postit: 1, kase: 2 },
    pas: { linkedin: 3 },
    mod: {},
    modOff: {},
  },
  { w: { kartvizit: 3, kart: 3 }, pas: {}, mod: {}, modOff: {} },
];
const OPTS: (RollOpts | undefined)[] = [
  undefined,
  { faz2: true },
  { faz2: true, deptFirst: true },
  { faz2: true, banned: new Set(['w:cay', 'p:tepsi']) },
];
const PERSONAS = ['pinar', 'mahmut', 'ibo', 'serkan'];
/** Kartlar + çekişten sonraki RNG durumu (RNG tüketimi de aynı olmalı) */
function roll(l: Loadout, seed: number, persona: string, o: RollOpts | undefined) {
  const r = new Rng(seed),
    c = o ? rollOptions(l, r, ALL, persona, o) : rollOptions(l, r, ALL, persona);
  return { c, next: r.next() };
}
const RUNS: RunResult[] = [
  { win: true, kills: 240, level: 10, t: 900, rule: 'sal', quick: false, week: 2, persona: 'pinar' },
  { win: false, kills: 90, level: 5, t: 410, rule: 'cum', quick: true, week: 1, persona: 'ibo' },
  { win: true, kills: 300, level: 12, t: 900, rule: 'cum', quick: true, week: 4, grade: 2, f2pay: 0.06 },
  {
    win: true,
    kills: 200,
    level: 9,
    t: 900,
    rule: 'per',
    quick: false,
    agenda: 'sakin',
    curse: null,
    bonus: 12,
  },
];

describe.each(F3_ITEM_IDS)('kapı %s kapalıyken oyun bugünkü gibi', (id: F3Item) => {
  // Bu madde test içinde kapalı, diğerleri sevkiyattaki gibi; yalnız sevkiyatta açık olup kart/prime katkısı olan
  // maddeler (R19 sözleşme, R18 Tadil izin listesi) de kapatılır ki karşılaştırma Faz 3 maddeleri öncesi oyunla olsun.
  // R16 hedefler, R21 Vaka ve R22 Işıklar açık kalır: kart ve prime sızmadıkları da böylece sınanır. Madde katkısı ne
  // olursa olsun kart ve prim değişmez.
  const g = f3Gates('', shut(id, 'contract', 'tadil'));
  it('rollOptions: aynı kartlar, aynı RNG tüketimi', () => {
    expect(g[id]).toBe(false);
    expect(g.goals).toBe(id !== 'goals');
    expect(g.dark).toBe(id !== 'dark');
    expect(g.daily).toBe(id !== 'daily');
    for (const l of LOADOUTS)
      for (const o of OPTS)
        for (const p of PERSONAS)
          for (let seed = 1; seed <= 12; seed++) {
            const base = roll(structuredClone(l), seed, p, o),
              gated = roll({ ...structuredClone(l), ...f3Loadout(g, contractFx('proje')) }, seed, p, o);
            expect(gated, `${JSON.stringify(l.w)} ${p} #${seed}`).toEqual(base);
          }
  });
  it('payout: aynı prim ve döküm', () => {
    for (const r of RUNS)
      for (const tw of [null, 'maas', 'fatura'])
        expect(payout({ ...r, ...f3Run(g, 'danisman') }, tw)).toEqual(payout(r, tw));
  });
});

describe('R18 Tadil izin listesi', () => {
  // listede olmayan, mods'u olmayan silah (R18 dilimleri ilerledikçe hâlâ dışarıda kalan): Post-it
  const X = 'postit',
    xMods = WD[X].mods;
  afterEach(() => {
    if (xMods) WD[X].mods = xMods;
    else delete WD[X].mods;
  });
  it("bugünkü 4 pilot silah izinli ve hepsinin mods'u var; kapalıyken liste = pilot", () => {
    expect([...MOD_PILOT].sort()).toEqual(['atas', 'excel', 'faks', 'latte']);
    for (const id of MOD_PILOT) expect(WD[id].mods, id).toBeTruthy();
    expect([...modAllow(off())]).toEqual(F3_TADIL.pilot);
    // izin listesi verilmeyen Loadout (eski çağıranlar, testler) pilotla aynı
    const l: Loadout = { w: { atas: 3, latte: 4 }, pas: {}, mod: {}, modOff: {} };
    expect(pendingMod(l)).toBe('latte');
    expect(pendingMod({ ...l, modAllow: MOD_PILOT })).toBe('latte');
  });
  it("mods'u olup listede olmayan silaha Tadil gelmez; R18 açık ve listedeyse gelir", () => {
    WD[X].mods = WD.atas.mods; // R18 dilimi wd.json'a girmiş gibi
    const l: Loadout = { w: { [X]: FAZ2.mod.lv, latte: 1 }, pas: {}, mod: {}, modOff: {} };
    expect(pendingMod({ ...l, ...f3Loadout(off()) })).toBeNull();
    expect(rollOptions(l, new Rng(4), ALL, 'pinar', { faz2: true }).some((o) => o.kind === 'mod')).toBe(
      false,
    );
    // madde açık ama silah listede değil: yine yok
    expect(pendingMod({ ...l, modAllow: modAllow({ tadil: true }) })).toBeNull();
    const allow = modAllow({ tadil: true }, { ...F3_TADIL, weapons: [X] });
    expect(pendingMod({ ...l, modAllow: allow })).toBe(X);
    // listede ama madde kapalı: yok
    expect(pendingMod({ ...l, modAllow: modAllow({ tadil: false }, { ...F3_TADIL, weapons: [X] }) })).toBe(
      null,
    );
    const o = rollOptions({ ...l, modAllow: allow }, new Rng(4), ALL, 'pinar', { faz2: true });
    expect(o.slice(0, 2)).toEqual([
      { kind: 'mod', id: X, br: 'a' },
      { kind: 'mod', id: X, br: 'b' },
    ]);
  });
});

describe('R21 adım 1: kart akışı ayrı tohum (cardRng)', () => {
  /** İlk 3 terfinin kart dizisi; her terfiden önce `cosmetic(k)` kadar kozmetik `rng` çağrısı (her zaman ilk kart seçilir) */
  function firstThree(seed: number, faz2: boolean, cosmetic: (k: number) => number, oldWiring = false) {
    const rng = new Rng(seed),
      g: CardScene = {
        w: { latte: 1 },
        pas: {},
        perks: {},
        f2: newRun(faz2),
        persona: 'pinar',
        cardRng: oldWiring ? rng : streamRng(seed, 'card'),
      },
      seq: string[][] = [];
    for (let k = 0; k < 3; k++) {
      for (let i = cosmetic(k); i > 0; i--) rng.next(); // kırılma, partikül, replik, hasar sapması…
      const o = f2Roll(g, true);
      seq.push(o.map(cardKey));
      applyChoice(f2Loadout(g), o[0]);
    }
    return seq;
  }
  it('aynı tohum: araya rastgele sayıda kozmetik rng çağrısı girse de ilk 3 terfinin kartları aynı', () => {
    const noise = new Rng(2026);
    for (const faz2 of [true, false])
      for (let seed = 1; seed <= 40; seed++) {
        const base = firstThree(seed, faz2, () => 0);
        for (let t = 0; t < 4; t++) {
          const n = [noise.int(400), noise.int(400), noise.int(400)];
          expect(
            firstThree(seed, faz2, (k) => n[k]),
            `seed ${seed} faz2 ${faz2} ${n}`,
          ).toEqual(base);
        }
      }
  });
  it('test duyarlı: eski bağlantıda (kart = rng) kozmetik çağrı kart dizisini kaydırıyordu', () => {
    let moved = 0;
    for (let seed = 1; seed <= 40; seed++)
      if (
        JSON.stringify(firstThree(seed, true, () => 0, true)) !==
        JSON.stringify(firstThree(seed, true, (k) => 7 + k, true))
      )
        moved++;
    expect(moved).toBeGreaterThan(30);
  });
  it('akış tohumu: aynı tohum + ad aynı dizi; ad ve tohum ayırır; run rng ile çakışmaz', () => {
    const a = streamRng(42, 'card'),
      b = streamRng(42, 'card');
    const seq = (r: Rng) => Array.from({ length: 6 }, () => r.next());
    expect(seq(a)).toEqual(seq(b));
    expect(seq(streamRng(42, 'card'))).not.toEqual(seq(streamRng(43, 'card')));
    expect(seq(streamRng(42, 'card'))).not.toEqual(seq(streamRng(42, 'fx')));
    expect(seq(streamRng(42, 'card'))).not.toEqual(seq(new Rng(42)));
  });
});
