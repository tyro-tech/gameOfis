import { describe, expect, it } from 'vitest';
import { WD } from '../data';
import { Rng } from './rng';
import {
  KITS,
  imzaLv,
  isImza,
  kitBranches,
  kitOf,
  mergedFx,
  nearMul,
  poolAllowed,
  statLine,
  statMul,
  type KitsData,
} from './kits';
import {
  MAX_LV,
  applyChoice,
  maxWeapons,
  remainingAfter,
  rollOptions,
  type CardOption,
  type Loadout,
} from './progression';
import { goalsOf } from './goals';
import { IMPLEMENTED } from './weapons';

const MAIN = ['pinar', 'mahmut', 'ibo', 'serkan'] as const;
const lo = (persona: string, w: Record<string, number>, extra: Partial<Loadout> = {}): Loadout => ({
  w,
  pas: {},
  perks: {},
  mod: {},
  modOff: {},
  dept: {},
  kit: kitOf(persona),
  kmod: {},
  kTaken: {},
  ...extra,
});
const roll = (persona: string, l: Loadout, seed: number) =>
  rollOptions(l, new Rng(seed), IMPLEMENTED, persona, { faz2: true, banned: new Set() });

describe('kits.json (Faz D, character-kits §2)', () => {
  it('4 ana persona: imza, 2 yakın, 1 yasak, 4 değiştirici; silahlar var', () => {
    for (const p of MAIN) {
      const k = kitOf(p)!;
      expect(k, p).toBeTruthy();
      expect(WD[k.imza], p).toBeTruthy();
      expect(k.yakin).toHaveLength(2);
      expect(k.yasak).toHaveLength(1);
      for (const id of [...k.yakin, ...k.yasak]) expect(WD[id], id).toBeTruthy();
      expect(k.mods).toEqual(['a', 'b', 'c', 'd']);
      for (const b of k.mods) expect(WD[k.imza].mods?.[b]?.name, `${p} ${b}`).toBeTruthy();
      expect(k.stat?.text).toContain('{v}');
    }
  });
  it('kapalıyken kit yok (bugünkü davranış)', () => {
    expect(kitOf('pinar', { ...KITS, on: 0 })).toBeUndefined();
  });
  it('kapı: metin onayı yoksa m3/m4 (c/d) teklif edilmez, stat satırı yazılmaz', () => {
    const off: KitsData = { ...KITS, approved: false };
    const k = kitOf('pinar')!;
    expect(kitBranches(k, off)).toEqual(['a', 'b']);
    expect(statLine(k, 5, off)).toBeNull();
    expect(kitBranches(k)).toEqual(['a', 'b', 'c', 'd']);
  });
  it('D3: kalan 6 persona kitli; imza değiştirici sayısı tasarım tablosu (§3); Nuri m1/m3 CEO yedek adları', () => {
    const want: Record<string, number> = { hale: 3, huseyin: 3, erhan: 3, mehmet: 4, timur: 3, nuri: 3 };
    for (const [p, n] of Object.entries(want)) {
      const k = kitOf(p)!;
      expect(k, p).toBeTruthy();
      expect(k.mods, p).toHaveLength(n);
      expect(WD[k.imza].only, p).toBe(p);
      for (const b of k.mods) expect(WD[k.imza].mods?.[b]?.name, `${p} ${b}`).toBeTruthy();
      expect(k.stat?.text).toContain('{v}');
    }
    expect(WD.gul.mods?.a?.name).toBe('Göz Kamaştırıcı');
    expect(WD.gul.mods?.c?.name).toBe('Fan Buluşması');
    expect(Object.keys(KITS.kit)).toHaveLength(11);
  });
  it('FK2 Murat Bey kiti: imza Tepsi Turu (değiştiricisiz), Kariyer Postu ve kendi tepsisi pasifi yasak', () => {
    const k = kitOf('murat')!;
    expect(k.imza).toBe('tepsitur');
    expect(k.mods).toEqual([]);
    expect(k.yasak).toEqual(['post']);
    expect(k.yasakP).toEqual(['tepsi']);
    expect(WD.cayocagi.base).toBe('tepsitur');
    expect(k.stat?.text).toContain('{v}');
  });
});

describe('havuz kuralı', () => {
  it('yasak ve başkasının imzası gelmez; elindeyse gelir', () => {
    const k = kitOf('pinar')!;
    expect(poolAllowed(k, 'kase', false)).toBe(false); // yasak
    expect(poolAllowed(k, 'faks', false)).toBe(false); // Mahmut'un imzası
    expect(poolAllowed(k, 'latte', false)).toBe(true);
    expect(poolAllowed(k, 'kase', true)).toBe(true);
    expect(nearMul(k, 'cay')).toBe(KITS.nearW);
    expect(nearMul(k, 'atas')).toBe(1);
  });
  it("200 çekimde Pınar'a Kaşe ve başkasının imzası hiç gelmez; yakın silah ortalamadan sık", () => {
    const seen: Record<string, number> = {};
    for (let s = 1; s <= 200; s++)
      for (const o of roll('pinar', lo('pinar', { latte: 1 }), s))
        if (o.kind === 'w' && !o.lv) seen[o.id] = (seen[o.id] ?? 0) + 1;
    for (const id of ['kase', 'faks', 'legacy', 'kartvizit']) expect(seen[id] ?? 0, id).toBe(0);
    expect(seen.cay ?? 0).toBeGreaterThan(seen.atas ?? 0);
  });
  it('slot 4: 4 silah varken yeni silah kartı yok', () => {
    expect(maxWeapons()).toBe(4);
    for (let s = 1; s <= 60; s++) {
      const o = roll('pinar', lo('pinar', { latte: 2, cay: 1, post: 1, atas: 1 }), s);
      expect(o.some((x) => x.kind === 'w' && !x.lv)).toBe(false);
    }
  });
});

describe('imza değiştiricileri ve ekranda imza ailesi', () => {
  it('her ekranda en az bir imza ailesi kartı (imza sv ya da değiştirici)', () => {
    for (const p of MAIN) {
      const k = kitOf(p)!;
      for (let s = 1; s <= 120; s++) {
        const o = roll(p, lo(p, { [k.imza]: 2, atas: 1 }), s);
        expect(
          o.some((x) => (x.kind === 'w' || x.kind === 'mod' || x.kind === 'evo') && isImza(k, x.id)),
          `${p} tohum ${s}: ${JSON.stringify(o)}`,
        ).toBe(true);
      }
    }
  });
  it("değiştirici imza sv 2'den: sv 1'de yok, sv 2'de var; DESTANSI payı ekran başına ≤ 1/3", () => {
    const has = (lv: number) => {
      let n = 0,
        scr = 0;
      for (let s = 1; s <= 300; s++) {
        const o = roll('pinar', { ...lo('pinar', { latte: lv, atas: 1, cay: 1 }), pas: { espresso: 1 } }, s);
        if (o.some((x) => x.kind === 'mod' || x.kind === 'perk')) scr++;
        n += o.filter((x) => x.kind === 'mod').length;
      }
      return { n, scr: scr / 300 };
    };
    expect(has(1).n).toBe(0);
    const h2 = has(2);
    expect(h2.n).toBeGreaterThan(0);
    // ekran başına DESTANSI (değiştirici + özel) ihtimali; Bedo hedefi ≤ 1/3 (gürültü payı 0,1)
    expect(h2.scr).toBeLessThan(0.45);
  });
  it('mesaide her biri bir kez, aynı anda en çok 2; imzada A ile B birlikte alınabilir', () => {
    const l = lo('ibo', { legacy: 3 });
    applyChoice(l, { kind: 'mod', id: 'legacy', br: 'a' });
    applyChoice(l, { kind: 'mod', id: 'legacy', br: 'b' });
    expect(l.kmod!.legacy).toEqual(['a', 'b']);
    expect(l.mod!.legacy).toBeUndefined(); // Tadil kilidi yok
    applyChoice(l, { kind: 'mod', id: 'legacy', br: 'c' });
    expect(l.kmod!.legacy).toEqual(['b', 'c']); // en eski çıkar (sahne önce sorar)
    expect(l.kTaken!.legacy).toEqual(['a', 'b', 'c']);
    for (let s = 1; s <= 80; s++)
      for (const o of roll('ibo', l, s))
        if (o.kind === 'mod') expect(['a', 'b', 'c'].includes(o.br), JSON.stringify(o)).toBe(false);
  });
  it("imzada sabit Tadil çifti gelmez (değiştirici havuzdan); Danışman'da öbür değiştirici kalır", () => {
    const l = lo('pinar', { latte: 3 });
    for (let s = 1; s <= 40; s++) {
      const o = roll('pinar', l, s);
      expect(o.filter((x) => x.kind === 'mod').length).toBeLessThanOrEqual(3);
      expect(o[0]?.kind === 'mod' && o[1]?.kind === 'mod' && o[0].br === 'a' && o[1].br === 'b').toBe(false);
    }
    const opts: CardOption[] = [
      { kind: 'mod', id: 'latte', br: 'a' },
      { kind: 'mod', id: 'latte', br: 'c' },
      { kind: 'w', id: 'cay', lv: 0 },
    ];
    applyChoice(l, opts[0]);
    expect(remainingAfter(opts, opts[0], l).map((x) => x.kind)).toEqual(['mod', 'w']);
  });
  it('imza evrimleşse de değiştirici gelir (evrim son kademe sayılır; T30g: 3)', () => {
    const k = kitOf('pinar')!;
    expect(imzaLv(k, { venti: 1 })).toBe(MAX_LV);
    expect(imzaLv(k, {})).toBe(0);
  });
  it('birleşik etki: çarpanlar çarpılır, diğerleri birleşir', () => {
    const a = WD.faks.mods!.a.fx,
      b = WD.faks.mods!.b.fx,
      m = mergedFx('faks', ['a', 'b'])!;
    expect(m.dmgMul).toBeCloseTo((a.dmgMul ?? 1) * (b.dmgMul ?? 1));
    expect(m.rings).toEqual(b.rings);
    expect(mergedFx('faks', ['a', 'b'])).toBe(m); // önbellek
    expect(mergedFx('faks', [])).toBeUndefined();
  });
});

describe('stat basamağı', () => {
  it('terfi başına, tavanlı; can ekleme, bekleme azaltma', () => {
    const p = kitOf('pinar')!,
      m = kitOf('mahmut')!,
      i = kitOf('ibo')!;
    expect(statMul(p, 'spd', 1)).toBe(1);
    expect(statMul(p, 'spd', 11)).toBeCloseTo(1.17); // T30g: per ×1,7 (terfi azaldı)
    expect(statMul(p, 'spd', 99)).toBeCloseTo(1.2); // tavan +%20
    expect(statMul(p, 'hp', 50)).toBe(0); // başka anahtar nötr
    expect(statMul(m, 'hp', 6)).toBeCloseTo(20); // T35: per 3,4 → 4 (küsurat yok)
    expect(statMul(m, 'hp', 99)).toBe(40);
    expect(statMul(i, 'cd', 11)).toBeCloseTo(0.83);
    expect(statMul(undefined, 'spd', 9)).toBe(1);
    expect(statMul(p, 'spd', NaN)).toBe(1);
  });
  it('terfi ekranı satırı şablondan (sayı kits.json)', () => {
    const p = kitOf('pinar')!;
    expect(statLine(p, 1)).toBe('Hız +%1,7');
    expect(statLine(p, 8)).toBe('Hız +%1,7 · toplam +%11,9');
    expect(statLine(p, 99)).toBe('Hız +%1,7 · toplam +%20 (tavan)');
    expect(statLine(kitOf('mahmut'), 4)).toBe('Can +4 · toplam +12');
    expect(statLine(kitOf('ibo'), 3)).toBe('Bekleme −%1,7 · toplam −%3,4');
  });
});

describe('kayıt göçü (slot 6 → 4)', () => {
  it('6 silah döneminin maxW sayacı (5–6) bozulmaz, hedef "tam kadro" 4 ile erişilir', () => {
    const sv = { goals: { v: 1, c: { maxW: 6, 'kw:latte': 40 }, done: ['t_multitask'], seen: [] } };
    const g = goalsOf(sv as never)!;
    expect(g.c.maxW).toBe(6);
    expect(g.done).toContain('t_multitask');
    const bad = goalsOf({ goals: { v: 1, c: { maxW: Number.NaN }, done: [], seen: [] } } as never)!;
    expect(bad.c.maxW).toBe(0);
    expect(maxWeapons()).toBeGreaterThanOrEqual(4); // t_multitask need 4 erişilebilir
  });
});
