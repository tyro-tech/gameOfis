import { describe, expect, it } from 'vitest';
import { CAREER, EVOS, PERKS, WD, careerTitle } from '../data';
import { EVO_LV, EVO_OWN_W, applyChoice, rollOptions, type Loadout } from './progression';
import { Rng } from './rng';
import { isImza, kitOf } from './kits';
import { IMPLEMENTED } from './weapons';

const ALL = new Set(Object.keys(WD));

describe('rollOptions', () => {
  it('her zaman 3 kart', () => {
    const r = new Rng(3);
    for (let i = 0; i < 200; i++) expect(rollOptions({ w: { latte: 1 }, pas: {} }, r, ALL)).toHaveLength(3);
  });
  it('silah sv4 + eşleşen pasif → ilk kart evrim', () => {
    for (const v of EVOS) {
      const o = rollOptions({ w: { [v.w]: EVO_LV }, pas: { [v.p]: 1 } }, new Rng(9), ALL);
      expect(o[0]).toEqual({ kind: 'evo', id: v.to, from: v.w });
      expect(o.filter((x) => x.kind === 'evo')).toHaveLength(1);
    }
  });
  it('sv2 iken ya da pasif yoksa evrim yok (evoLv 3, Faz A ayar turu)', () => {
    expect(
      rollOptions({ w: { kart: 2 }, pas: { terfi: 1 } }, new Rng(9), ALL).some((x) => x.kind === 'evo'),
    ).toBe(false);
    const o = rollOptions({ w: { kart: 5 }, pas: {} }, new Rng(9), ALL);
    expect(o.some((x) => x.kind === 'evo')).toBe(false);
  });
  it('6 silah varken yeni silah gelmez; evrim silahları havuza girmez', () => {
    const w = { latte: 1, faks: 1, atas: 1, cay: 1, postit: 1, kase: 1 };
    const r = new Rng(5);
    for (let i = 0; i < 200; i++)
      for (const o of rollOptions({ w: { ...w }, pas: {} }, r, ALL))
        if (o.kind === 'w') {
          expect(o.id in w).toBe(true);
          expect(WD[o.id].evo).toBeFalsy();
        }
  });
  it('havuz boşsa Simit Molası ve 3. sırada Yıllık İzin', () => {
    const maxed: Loadout = {
      w: {},
      pas: Object.fromEntries(
        ['espresso', 'ayakkabi', 'tepsi', 'linkedin', 'monitor', 'terfi'].map((k) => [k, 5]),
      ),
    };
    expect(rollOptions(maxed, new Rng(1), new Set())).toEqual([
      { kind: 'heal', amt: 40 },
      { kind: 'heal', amt: 40 },
      { kind: 'heal', amt: 999 },
    ]);
  });
});

describe('E6: eş pasifi elde olan silahın ağırlığı', () => {
  // excel ↔ espresso, cay ↔ tepsi (evos.json); ikisi de sv2 → taban ağırlık eşit (2,2 + 0,9×2)
  const two = new Set(['excel', 'cay']);
  const share = (pas: Record<string, number>) => {
    const r = new Rng(11),
      N = 4000;
    let ex = 0;
    for (let i = 0; i < N; i++) {
      const [o] = rollOptions({ w: { excel: 2, cay: 2 }, pas }, r, two, undefined, { only: 'w', n: 1 });
      if (o.kind === 'w' && o.id === 'excel') ex++;
    }
    return ex / N;
  };
  it('eş pasif eldeyse silah ×EVO_OWN_W, olmayan değişmez', () => {
    expect(EVO_OWN_W).toBe(4);
    expect(share({})).toBeCloseTo(0.5, 1);
    // excel 4×4 = 16, cay 4 → 0,8
    expect(share({ espresso: 1 })).toBeCloseTo(EVO_OWN_W / (EVO_OWN_W + 1), 1);
    // ikisinin de eşi eldeyse yine eşit
    expect(share({ espresso: 1, tepsi: 1 })).toBeCloseTo(0.5, 1);
  });
  it('sahip olunmayan silaha (sv0) dokunmaz', () => {
    const r = new Rng(4),
      N = 4000;
    let ex = 0;
    for (let i = 0; i < N; i++) {
      const [o] = rollOptions({ w: { cay: 1 }, pas: { espresso: 1 } }, r, two, undefined, {
        only: 'w',
        n: 1,
      });
      if (o.kind === 'w' && o.id === 'excel') ex++;
    }
    // excel yeni (1), cay sv1 (3,1) → ~0,24
    expect(ex / N).toBeCloseTo(1 / 4.1, 1);
  });
});

describe('personaya özel silah', () => {
  it("hallederiz yalnızca Serkan'a gelir", () => {
    const r = new Rng(4);
    let serkan = 0;
    for (let i = 0; i < 300; i++) {
      expect(
        rollOptions({ w: { latte: 1 }, pas: {} }, r, ALL, 'pinar').some(
          (o) => o.kind === 'w' && o.id === 'hallederiz',
        ),
      ).toBe(false);
      if (
        rollOptions({ w: { latte: 1 }, pas: {} }, r, ALL, 'serkan').some(
          (o) => o.kind === 'w' && o.id === 'hallederiz',
        )
      )
        serkan++;
    }
    expect(serkan).toBeGreaterThan(0);
  });
});

describe('applyChoice', () => {
  it('evrim temel silahı kaldırır, evrimi sv1 ekler', () => {
    const l: Loadout = { w: { kart: 5, latte: 2 }, pas: { terfi: 1 } };
    const r = applyChoice(l, { kind: 'evo', id: 'vipkart', from: 'kart' });
    expect(l.w).toEqual({ latte: 2, vipkart: 1 });
    expect(r.evo?.to).toBe('vipkart');
  });
  it('evrimleşmiş silahın temeli bir daha gelmez', () => {
    const r = new Rng(2);
    for (let i = 0; i < 200; i++)
      expect(
        rollOptions({ w: { vipkart: 1 }, pas: {} }, r, ALL).some((o) => o.kind === 'w' && o.id === 'kart'),
      ).toBe(false);
  });
});

describe('karaktere özel terfi (ayrıcalık)', () => {
  it('terfilerin yaklaşık yarısında personaya özel ayrıcalık; en çok bir; max olunca gelmez', () => {
    const r = new Rng(5);
    for (const persona of ['pinar', 'mahmut', 'ibo', 'serkan']) {
      const l: Loadout = { w: { latte: 1 }, pas: {}, perks: {} };
      for (let i = 0; i < 30; i++) {
        const o = rollOptions(l, r, ALL, persona);
        const perks = o.filter((x) => x.kind === 'perk');
        expect(perks.length).toBeLessThanOrEqual(1);
        if (perks[0]) applyChoice(l, perks[0]);
      }
      const P = PERKS[persona];
      for (const [id, n] of Object.entries(l.perks!)) expect(n).toBeLessThanOrEqual(P[id].max);
    }
  });
  it('özel kart ~%30 terfide gelir (garanti değil; Faz D perkChance 0,3)', () => {
    const r = new Rng(11);
    let n = 0;
    for (let i = 0; i < 400; i++)
      if (
        rollOptions({ w: { latte: 1 }, pas: {}, perks: {} }, r, ALL, 'pinar').some((x) => x.kind === 'perk')
      )
        n++;
    expect(n).toBeGreaterThan(80);
    expect(n).toBeLessThan(160);
  });
  it('unvan seviyeyle yükselir', () => {
    expect(careerTitle('pinar', 1)).toBe(CAREER.pinar[0]);
    expect(careerTitle('pinar', 99)).toBe(CAREER.pinar[CAREER.pinar.length - 1]);
  });
});

describe('pickPlan (Faz D K5: toplu terfi + Danışman tek sayaç, tavan 3)', () => {
  it('tek terfi: tek seçim; Danışman: yeni + aynı set', async () => {
    const { pickPlan } = await import('./progression');
    expect(pickPlan(1, 1)).toEqual(['new']);
    expect(pickPlan(1, 2)).toEqual(['new', 'same']);
  });
  it('Fazla Mesai paketi 3 terfi; tavan 3 (Danışman dahil)', async () => {
    const { pickPlan, PICK_CAP } = await import('./progression');
    expect(PICK_CAP).toBe(3);
    expect(pickPlan(3, 1)).toEqual(['new', 'new', 'new']);
    expect(pickPlan(5, 1)).toHaveLength(3);
    expect(pickPlan(3, 2)).toEqual(['new', 'same', 'new']);
    expect(pickPlan(0, 1)).toEqual(['new']);
  });
});

describe('FD-C: imza ailesi zorlaması yalnız sv artışından (character-kits §8)', () => {
  const kitLo = (w: Record<string, number>, pas: Record<string, number> = {}): Loadout => ({
    w,
    pas,
    perks: {},
    mod: {},
    modOff: {},
    dept: {},
    kit: kitOf('pinar'),
    kmod: {},
    kTaken: {},
  });
  /** 400 ekran: ekran başına değiştirici kartı ve imza ailesi kartı olan ekran payı */
  const stats = (l: Loadout) => {
    let mod = 0,
      fam = 0;
    for (let s = 1; s <= 400; s++) {
      const o = rollOptions(l, new Rng(s), IMPLEMENTED, 'pinar', { faz2: true, banned: new Set() });
      mod += o.filter((x) => x.kind === 'mod').length;
      if (o.some((x) => (x.kind === 'w' || x.kind === 'mod' || x.kind === 'evo') && isImza(l.kit, x.id)))
        fam++;
    }
    return { mod: mod / 400, fam: fam / 400 };
  };
  it('imza sv artışı varken her ekranda imza ailesi; zorla gelen kart sv artışı, değiştirici değil', () => {
    const st = stats(kitLo({ latte: 2, atas: 1, cay: 1 }, { espresso: 1 }));
    expect(st.fam).toBe(1);
    expect(st.mod).toBeLessThanOrEqual(0.25); // kabul ölçütü: değiştirici ≤ 0,25 / ekran
  });
  it('imza sv 5 ya da evrimleşmiş: aile yalnız değiştirici, zorlama yok (eskiden ekran başına 1,0)', () => {
    for (const w of [
      { latte: 5, atas: 1, cay: 2 } as Record<string, number>,
      { venti: 1, atas: 1, cay: 2 },
    ]) {
      const st = stats(kitLo(w));
      expect(st.mod, JSON.stringify(w)).toBeGreaterThan(0); // havuzda kendi ağırlığıyla kalır
      expect(st.mod, JSON.stringify(w)).toBeLessThanOrEqual(0.25);
      expect(st.fam, JSON.stringify(w)).toBeLessThan(0.5); // imza ailesisiz ekran olağan
    }
  });
});
