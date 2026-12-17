import { describe, expect, it } from 'vitest';
import { CAREER, EVOS, PD, PERKS, WD, careerTitle, pasDesc } from '../data';
import PD_RAW from '../data/pd.json';
import {
  EVO_LV,
  EVO_OWN_W,
  MAX_LV,
  PAS_MAX_LV,
  applyChoice,
  evoHint,
  evoParts,
  replaceCard,
  rollOptions,
  type Loadout,
} from './progression';
import { BAL } from './balance';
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
    expect(EVO_OWN_W).toBe(8); // T30g: 4 → 8
    expect(share({})).toBeCloseTo(0.5, 1);
    // excel 4×8 = 32, cay 4 → 0,89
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

describe('T29: evrim eldeyken bileşen yükseltmesi gelmez, rozet çelişmez', () => {
  const LV = BAL.promo.evoLv;
  const F2 = { faz2: true, banned: new Set<string>() };
  /** Cenk'in iPhone vakaları: Kariyer Postu + Profesyonel Ağ (Pınar), Ice Latte + Çift Espresso */
  const cases: { persona: string; w: Record<string, number>; pas: Record<string, number>; evo: string }[] = [
    { persona: 'pinar', w: { post: LV, postit: 2 }, pas: { linkedin: 1 }, evo: 'viral' },
    { persona: 'pinar', w: { latte: LV }, pas: { espresso: 1 }, evo: 'venti' },
  ];
  for (const c of cases)
    it(`${c.evo}: 400 tohumda evrim kartıyla temel silah / eş pasif yükseltmesi aynı elde yok`, () => {
      const v = EVOS.find((x) => x.to === c.evo)!;
      for (let s = 1; s <= 400; s++)
        for (const opts of [undefined, F2]) {
          const l: Loadout = { w: { ...c.w }, pas: { ...c.pas }, perks: {}, kit: kitOf(c.persona) };
          const o = opts
            ? rollOptions(l, new Rng(s), IMPLEMENTED, c.persona, opts)
            : rollOptions(l, new Rng(s), IMPLEMENTED, c.persona);
          expect(o[0]).toEqual({ kind: 'evo', id: c.evo, from: v.w });
          expect(o).toHaveLength(3);
          expect(o.some((x) => x.kind === 'w' && x.id === v.w)).toBe(false);
          expect(o.some((x) => x.kind === 'p' && x.id === v.p)).toBe(false);
          expect(o.some((x) => evoHint(l, x) && x.kind === 'w' && x.id === v.w)).toBe(false);
        }
    });
  it('Kapsam Dışı yenilemesi de evrim bileşenini getirmez', () => {
    for (let s = 1; s <= 200; s++) {
      const l: Loadout = { w: { post: LV }, pas: { linkedin: 1 } };
      const cur = rollOptions(l, new Rng(s), IMPLEMENTED, 'serkan', F2);
      const i = cur.findIndex((x) => x.kind === 'w' || x.kind === 'p');
      if (i < 0) continue;
      replaceCard(l, new Rng(s + 1), IMPLEMENTED, 'serkan', F2, cur, i);
      expect(
        cur.some((x) => (x.kind === 'w' && x.id === 'post') || (x.kind === 'p' && x.id === 'linkedin')),
      ).toBe(false);
    }
  });
  it('evrim yokken bileşen yükseltmesi gelir (gereksiz yasak yok)', () => {
    const l: Loadout = { w: { post: LV - 1 }, pas: { linkedin: 1 } };
    let seen = 0;
    for (let s = 1; s <= 200; s++)
      if (rollOptions(l, new Rng(s), IMPLEMENTED, 'serkan').some((x) => x.kind === 'w' && x.id === 'post'))
        seen++;
    expect(seen).toBeGreaterThan(100);
  });
  it('evoParts: evrim kartının temel silahı ve eş pasifi', () => {
    expect([
      ...evoParts([
        { kind: 'evo', id: 'viral', from: 'post' },
        { kind: 'heal', amt: 40 },
      ]),
    ]).toEqual(['w:post', 'p:linkedin']);
    expect(evoParts([{ kind: 'w', id: 'post', lv: 1 }]).size).toBe(0);
  });
  it('evoHint: yalnız evrimi hazır eden kartta; evrim hazırsa (silah eşikte) rozet yok', () => {
    const l = { w: { post: LV - 1 }, pas: { linkedin: 1 } };
    expect(evoHint(l, { kind: 'w', id: 'post', lv: LV - 1 })).toBe(true); // 2.webp öncesi: sv2→3, eş pasif elde
    const ready = { w: { post: LV }, pas: { linkedin: 1 } };
    expect(evoHint(ready, { kind: 'w', id: 'post', lv: LV })).toBe(false); // 2.webp: sv3→4, evrim zaten hazır
    expect(evoHint({ w: { post: LV }, pas: {} }, { kind: 'p', id: 'linkedin', lv: 0 })).toBe(true);
    expect(evoHint({ w: { post: LV - 1 }, pas: {} }, { kind: 'p', id: 'linkedin', lv: 0 })).toBe(false);
    expect(evoHint({ w: { viral: 1 }, pas: { linkedin: 1 } }, { kind: 'p', id: 'linkedin', lv: 1 })).toBe(
      false,
    );
  });
});

describe('T30g: 3 kademe (parametric-progression §2)', () => {
  it('kademe veriden; evrim son kademede', () => {
    expect([MAX_LV, PAS_MAX_LV, EVO_LV]).toEqual([3, 3, 3]);
  });
  it('evrim olmayan her silahın sayı dizisi ve metni MAX_LV uzunlukta', () => {
    for (const [id, d] of Object.entries(WD)) {
      if (d.evo) continue;
      for (const [k, v] of Object.entries(d))
        if (Array.isArray(v) && k !== 'tags' && typeof v[0] !== 'string')
          expect(v, `${id}.${k}`).toHaveLength(MAX_LV);
      expect(d.desc, `${id}.desc`).toHaveLength(MAX_LV);
    }
  });
  it('kademe sınırı: son kademedeki silah ve pasif kartı gelmez', () => {
    const r = new Rng(3),
      all = new Set(Object.keys(WD).filter((id) => !WD[id].evo));
    for (let i = 0; i < 300; i++)
      for (const o of rollOptions({ w: { latte: MAX_LV, cay: 1 }, pas: { terfi: PAS_MAX_LV } }, r, all)) {
        if (o.kind === 'w') expect(o.id).not.toBe('latte');
        if (o.kind === 'p') expect(o.id).not.toBe('terfi');
      }
  });
  it('EVRİME 1 ADIM: son kademeye çıkaran silah kartı, eş pasif eldeyse', () => {
    const v = EVOS[0],
      l: Loadout = { w: { [v.w]: MAX_LV - 1 }, pas: { [v.p]: 1 } };
    expect(evoHint(l, { kind: 'w', id: v.w, lv: MAX_LV - 1 })).toBe(true);
    expect(evoHint({ ...l, w: { [v.w]: MAX_LV - 2 } }, { kind: 'w', id: v.w, lv: MAX_LV - 2 })).toBe(false);
  });
  it('pasif metnindeki {v} sayıdan dolar (ham metinde sayı yok)', () => {
    const raw = PD_RAW as Record<string, { desc: string }>;
    for (const [id, p] of Object.entries(PD)) {
      expect(p.desc, id).not.toContain('{v}');
      if (raw[id].desc.includes('{v}')) expect(p.desc).toMatch(/\d/);
    }
    expect(PD.espresso.desc).toContain('%13 ');
    expect(PD.ayakkabi.desc).toContain('%17 ');
    expect(PD.tepsi.desc).toContain('0,5 ');
    expect(PD.linkedin.desc).toContain('%58 ');
    expect(pasDesc('x {v} y', { stat: 'a', per: 0.25, unit: '/sn' })).toBe('x 0,3 y');
    expect(pasDesc('x {v} y', undefined)).toBe('x {v} y');
  });
});

describe('pasif yuvası (Mülakat Günü maxP, ADR 0022)', () => {
  it('yuvalar doluyken yeni pasif gelmez, sahip olunan yükselir', () => {
    const pas = { tepsi: 1, terfi: 1, ayakkabi: 1, espresso: 1 };
    for (let s = 0; s < 60; s++) {
      const o = rollOptions({ w: { latte: 1 }, pas: { ...pas }, maxP: 4 }, new Rng(s), ALL);
      expect(o.filter((x) => x.kind === 'p' && !(x.id in pas))).toEqual([]);
    }
  });
  it('maxP yokken bugünkü (sınırsız)', () => {
    const pas = { tepsi: 1, terfi: 1, ayakkabi: 1, espresso: 1 };
    let fresh = 0;
    for (let s = 0; s < 60; s++)
      fresh += rollOptions({ w: { latte: 1 }, pas: { ...pas } }, new Rng(s), ALL).filter(
        (x) => x.kind === 'p' && !(x.id in pas),
      ).length;
    expect(fresh).toBeGreaterThan(0);
  });
});
