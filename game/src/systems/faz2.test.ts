import { describe, expect, it } from 'vitest';
import { F3_TADIL, FAZ2, PD, TRADE, UPG, UPG_F2, WD } from '../data';
import TAGS_ from '../data/tags.json';
import {
  canSkip,
  capHeal,
  deptHit,
  deptKill,
  f2CardText,
  f2UpgText,
  faz2On,
  LunchClock,
  lunchPicks,
  lunchText,
  newRun,
  runPay,
  slowBy,
  slowMul,
  tradeMul,
} from './faz2';
import { Momentum } from './momentum';
import {
  applyChoice,
  cardKey,
  noteOffer,
  pendingMod,
  replaceCard,
  rollOptions,
  special,
  type CardOption,
  type Loadout,
  type RollOpts,
} from './progression';
import { Rng } from './rng';
import { Save } from './save';

/** terfi havuzu: davranışı yazılmış silahlar (weapons.ts IMPLEMENTED; sahne yüklemeden) */
const IMPL = new Set(Object.keys(WD));
const F2: RollOpts = { faz2: true };
const roll = (l: Loadout, s: number, o: RollOpts = F2, persona = 'pinar') =>
  rollOptions(l, new Rng(s), IMPL, persona, o);
const keys = (os: CardOption[]) => os.map(cardKey);

describe('Faz 2 kapı (metin kuralı)', () => {
  it('bayrak: onay ya da ?faz2 (Cenk 2026-12-02: Faz 2 metinleri onaylı, canlıya)', () => {
    // KAPI: approved true yalnız onay dosyası "approved" iken (approvals/2026-12-01-faz2-lines.md)
    expect(FAZ2.approved).toBe(true);
    expect(faz2On('')).toBe(true);
    const off = { ...FAZ2, approved: false };
    expect(faz2On('', off)).toBe(false);
    expect(faz2On('?test', off)).toBe(false);
    expect(faz2On('?test&faz2', off)).toBe(true);
  });
  it('onaysız veride (approved false) metin hiç çıkmaz', () => {
    const off = { ...FAZ2, approved: false };
    expect(f2CardText({ kind: 'p', id: 'mesai' }, '', off)).toBeNull();
    expect(f2CardText({ kind: 'mod', id: 'atas', br: 'a' }, '?test', off)).toBeNull();
    expect(f2UpgText('kapsam', '', off)).toBeNull();
    expect(lunchText('', off)).toBeNull();
  });
  it('approved false iken oyunda teklif yok: bugünkü rollOptions hiç Faz 2 kartı vermez', () => {
    // Tadil bekleyen (Ataş sv3), departman eşi (Ataş + Post-it: Kırtasiye), takaslı havuzu açık olsa gelecek durum
    const seen = new Set<string>();
    for (let s = 1; s <= 400; s++) {
      const l: Loadout = { w: { atas: 3, postit: 2, latte: 3 }, pas: {}, mod: {}, modOff: {}, dept: {} };
      for (const o of rollOptions(l, new Rng(s), IMPL, 'pinar')) seen.add(cardKey(o));
    }
    for (const k of seen) {
      expect(k).not.toMatch(/^(mod|dept):/);
      expect(Object.keys(TRADE).map((id) => `p:${id}`)).not.toContain(k);
    }
  });
  it('approved false iken metin oyuncuya çıkmaz; ?faz2 ya da onayla çıkar', () => {
    const tr = { kind: 'p', id: 'mesai' } as const,
      md = { kind: 'mod', id: 'atas', br: 'b' } as const,
      dp = { kind: 'dept', id: 'idari' } as const;
    if (!FAZ2.approved) {
      expect(f2CardText(tr)).toBeNull();
      expect(f2CardText(md, '?test')).toBeNull();
      expect(f2UpgText('kapsam')).toBeNull();
      expect(lunchText()).toBeNull();
    }
    const on = { ...FAZ2, approved: true };
    expect(f2CardText(tr, '', on)?.name).toBe('Mesai Uzatma');
    expect(f2CardText(md, '?test&faz2')?.name).toBe('Sekmeli Ataş');
    expect(f2CardText(dp, '', on)?.name).toBe('Islak İmza');
    expect(f2CardText({ kind: 'p', id: 'terfi' }, '', on)).toBeNull();
    expect(f2UpgText('atla', '', on)?.name).toBe('Atla');
    expect(lunchText('', on)?.opts.skip.name).toBe('Masada Yerim');
  });
  it('onaylı metin veride ve sınırda: ad ≤ 18, açıklama ≤ 40', () => {
    const all: { name?: string; desc?: string }[] = [
      ...Object.values(TRADE),
      ...Object.values(UPG_F2),
      ...Object.values(WD).flatMap((w) => Object.values(w.mods ?? {})),
      ...Object.values(TAGS_ as Record<string, { bonus?: { name?: string; desc?: string } }>).map(
        (t) => t.bonus!,
      ),
      ...Object.values(FAZ2.text.lunch.opts),
    ];
    // Tadil: pilot 4 silah (Cenk onaylı) + Faz 3 R18 dilimleri (nötr çalışma adı, `tadil.json` kapısı arkasında)
    const modded = F3_TADIL.pilot.length + F3_TADIL.weapons.length,
      // Faz D imza değiştiricileri m3/m4 (kits.json; ekip onaylı, approvals/2026-12-03-faz-d-kits.md)
      // + D3 imza silahlarının (Tadil listesinde değil) bütün dalları
      kitMods = Object.values(WD).reduce((a, w) => a + Object.keys(w.mods ?? {}).length, 0) - 2 * modded;
    expect(all).toHaveLength(5 + 2 + 2 * modded + kitMods + 5 + 4);
    for (const t of all) {
      expect(t.name?.length ?? 0).toBeGreaterThan(0);
      expect(t.name!.length).toBeLessThanOrEqual(18);
      expect(t.desc!.length).toBeLessThanOrEqual(40);
    }
    // Cenk: takas kartı "Mesai Uzatma" (mod adı Fazla Mesai ile karışmasın)
    expect(TRADE.mesai.name).toBe('Mesai Uzatma');
  });
  it('eski tablolar bugünkü gibi: PD 6 düz pasif, UPG 8 kalem', () => {
    expect(Object.keys(PD)).toHaveLength(6);
    expect(Object.keys(TRADE)).toEqual(['mesai', 'acikkapi', 'multitask', 'odak', 'kosu']);
    expect(Object.keys(UPG)).toHaveLength(8);
    expect(Object.keys(UPG_F2)).toEqual(['kapsam', 'atla']);
  });
  it('eski kayıt: yeni Özlük kalemleri 0, fiyat 150 / 100', () => {
    expect(Save.up('kapsam')).toBe(0);
    expect(Save.cost('kapsam')).toBe(150);
    expect(Save.cost('atla')).toBe(100);
    expect(Save.cost('yok')).toBe(Infinity);
  });
});

describe('R8 takaslı çarpan', () => {
  it('Fazla Mesai sv3: hasar ×1,45, can ×0,76; takaslı yoksa 1', () => {
    expect(tradeMul({}, 'dmg')).toBe(1);
    expect(tradeMul({ mesai: 3 }, 'dmg')).toBeCloseTo(1.45);
    expect(tradeMul({ mesai: 3 }, 'hp')).toBeCloseTo(0.76);
    expect(tradeMul({ multitask: 3 }, 'cd')).toBeCloseTo(0.73);
    expect(tradeMul({ terfi: 3 }, 'dmg')).toBe(1);
  });
});

describe('R9 departman', () => {
  it('bonus yoksa çarpan 1 ve RNG tüketmez', () => {
    let n = 0;
    expect(deptHit({}, 'atas', false, () => (n++, 0)).mul).toBe(1);
    expect(n).toBe(0);
  });
  it('Kırtasiye +%20 + sersem; İdari boss +%25; iki etiket çarpımsal', () => {
    const h = deptHit({ kirtasiye: 1 }, 'atas', false, () => 0);
    expect(h.mul).toBeCloseTo(1.2);
    expect(h.stun).toBe(0.3);
    expect(deptHit({ idari: 1 }, 'faks', true, () => 0).mul).toBeCloseTo(1.25);
    expect(deptHit({ kirtasiye: 1, idari: 1 }, 'kase', false, () => 1).mul).toBeCloseTo(1.2 * 1.15);
  });
  it('Ağ XP +%25, İkram can saniyede en çok 3', () => {
    expect(deptKill({ ag: 1 }, 'kart').xp).toBeCloseTo(1.25);
    const st = { sec: -1, got: 0 };
    let g = 0;
    for (let i = 0; i < 10; i++) g += capHeal(st, 5.5, deptKill({ ikram: 1 }, 'latte').heal);
    expect(g).toBe(3);
    expect(capHeal(st, 6.1, 0.5)).toBe(0.5);
  });
});

describe('R10 Tadil bekleyeni', () => {
  it('sv3 + mods → bekler; teklif 3 kez sonra düşer; dal alınca bitmez', () => {
    const l: Loadout = { w: { atas: 3, latte: 4 }, pas: {}, mod: {}, modOff: {} };
    expect(pendingMod(l)).toBe('latte');
    l.mod!.latte = 'a';
    expect(pendingMod(l)).toBe('atas');
    for (let i = 0; i < 3; i++)
      noteOffer(l, [
        { kind: 'mod', id: 'atas', br: 'a' },
        { kind: 'mod', id: 'atas', br: 'b' },
      ]);
    expect(pendingMod(l)).toBeNull();
    expect(cardKey({ kind: 'mod', id: 'atas', br: 'b' })).toBe('mod:atas:b');
  });
});

describe('R12 Öğle Arası saati', () => {
  it('12:30 bir kez; kapalıyken hiç', () => {
    expect(new LunchClock(false).tick(400, 1, false, false)).toBe(false);
    const c = new LunchClock(true);
    expect(c.tick(349, 1, false, false)).toBe(false);
    expect(c.tick(351, 1, false, true)).toBe(false);
    expect(c.tick(352, 2, false, false)).toBe(true);
    expect(c.tick(353, 3, false, false)).toBe(false);
  });
  it('boss varken bekler, devrilince 2 sn sonra (Bedo §9.5: 12:40 ölür → +2 sn)', () => {
    const c = new LunchClock(true);
    expect(c.tick(360, 10, true, false)).toBe(false);
    expect(c.tick(370, 20, false, false)).toBe(false);
    expect(c.tick(371, 22.1, false, false)).toBe(true);
  });
  it('13:30 (until 450) sonrası boss beklenmez: boss canlıyken de ilk bloksuz adımda açılır', () => {
    const d = new LunchClock(true);
    for (let t = 350; t <= 450; t += 5) expect(d.tick(t, t / 2, true, false)).toBe(false);
    expect(d.tick(451, 300, true, true)).toBe(false); // terfi ekranı açık: bekler
    expect(d.done).toBe(false);
    expect(d.tick(452, 301, true, false)).toBe(true);
    expect(d.done).toBe(true);
    expect(d.tick(453, 302, false, false)).toBe(false);
    // hiç boss görmeden 13:30 sonrası: yine açılır (bir kez)
    const e = new LunchClock(true);
    expect(e.tick(460, 1, false, false)).toBe(true);
    // boss öldükten sonraki 2 sn içinde 13:30 geçerse beklemez
    const f = new LunchClock(true);
    expect(f.tick(440, 10, true, false)).toBe(false);
    expect(f.tick(449, 11, false, false)).toBe(false);
    expect(f.tick(451, 11.5, false, false)).toBe(true);
  });
  it('prim payı: 2 atlama + inme = %21', () => {
    const r = newRun(true);
    r.skips = 2;
    r.lunchPick = 'skip';
    expect(runPay(r)).toBeCloseTo(0.21);
    expect(runPay(newRun(false))).toBe(0);
  });
});

describe('rollOptions Faz 2 dalı (faz2-systems.md §8.2)', () => {
  it('opts yoksa ve faz2 kapalıysa bugünkü çıktı + RNG aynı', () => {
    for (let s = 1; s <= 60; s++) {
      const l: Loadout = { w: { latte: 2, atas: 1 }, pas: { espresso: 1 }, perks: {} };
      const a = new Rng(s),
        b = new Rng(s);
      expect(rollOptions(l, a, IMPL, 'pinar')).toEqual(rollOptions(l, b, IMPL, 'pinar', {}));
      expect(a.next()).toBe(b.next());
    }
  });
  it('evrim + Tadil aynı terfide yok; evrim yoksa Tadil A/B en üstte, üçüncü kart havuzdan (özel yok)', () => {
    const evo: Loadout = { w: { excel: 4, atas: 3 }, pas: { espresso: 1 }, mod: {}, modOff: {} };
    for (let s = 1; s <= 50; s++) {
      const o = roll(evo, s);
      expect(o[0].kind).toBe('evo');
      expect(o.some((x) => x.kind === 'mod')).toBe(false);
    }
    const tad: Loadout = { w: { atas: 3, latte: 1 }, pas: {}, perks: {}, mod: {}, modOff: {} };
    for (let s = 1; s <= 50; s++) {
      const o = roll(tad, s);
      expect(keys(o.slice(0, 2))).toEqual(['mod:atas:a', 'mod:atas:b']);
      expect(['w', 'p', 'heal']).toContain(o[2].kind);
    }
  });
  it('bir terfide en çok bir özel karar; departman kartı ≤ 1 ve evrim/Tadil ile gelmez', () => {
    let dept = 0;
    for (let s = 1; s <= 300; s++) {
      // Kırtasiye eşi (atas + postit) + İdari eşi (faks + kase): iki bonus uygun, Tadil yok (sv < 3)
      const l: Loadout = {
        w: { atas: 2, postit: 1, faks: 2, kase: 1 },
        pas: {},
        mod: {},
        modOff: {},
        dept: {},
      };
      const o = roll(l, s);
      expect(o.filter(special).length).toBeLessThanOrEqual(1);
      dept += o.filter((x) => x.kind === 'dept').length;
      const t: Loadout = { ...l, w: { ...l.w, atas: 3 } };
      expect(roll(t, s).some((x) => x.kind === 'dept')).toBe(false);
    }
    expect(dept).toBeGreaterThan(50); // ağırlık 3: sık gelir
  });
  it('departman ilk uygun terfide sabit (deptFirst; Bedo §9.2), evrim/Tadil varken yine gelmez', () => {
    for (let s = 1; s <= 200; s++) {
      const l: Loadout = { w: { atas: 2, postit: 1 }, pas: {}, perks: {}, mod: {}, modOff: {}, dept: {} };
      const o = roll(l, s, { faz2: true, deptFirst: true });
      expect(o).toHaveLength(3);
      expect(o.filter((x) => x.kind === 'dept')).toHaveLength(1);
      expect(o.filter(special)).toHaveLength(1);
      // Tadil bekleyen terfide sabit kart da yok
      expect(
        roll({ ...l, w: { atas: 3, postit: 1 } }, s, { faz2: true, deptFirst: true }).some(
          (x) => x.kind === 'dept',
        ),
      ).toBe(false);
    }
    // deptFirst yokken ağırlıklı (bazen gelmez)
    let miss = 0;
    for (let s = 1; s <= 200; s++) {
      const l: Loadout = { w: { atas: 2, postit: 1 }, pas: {}, perks: {}, mod: {}, modOff: {}, dept: {} };
      if (!roll(l, s).some((x) => x.kind === 'dept')) miss++;
    }
    expect(miss).toBeGreaterThan(0);
  });
  it('2 farklı takaslıdan sonra yeni takaslı yok; sahip olunan yükselir; max 3', () => {
    const seen = new Set<string>();
    for (let s = 1; s <= 400; s++) {
      const l: Loadout = { w: { latte: 1 }, pas: { mesai: 1, odak: 3 }, mod: {}, modOff: {} };
      for (const k of keys(roll(l, s))) seen.add(k);
    }
    expect(seen.has('p:mesai')).toBe(true);
    for (const id of ['acikkapi', 'multitask', 'kosu', 'odak']) expect(seen.has(`p:${id}`)).toBe(false);
    const fresh = new Set<string>();
    for (let s = 1; s <= 300; s++) for (const k of keys(roll({ w: { latte: 1 }, pas: {} }, s))) fresh.add(k);
    expect([...fresh].filter((k) => k.slice(2) in TRADE).length).toBeGreaterThan(2);
  });
  it('banlı kart hiç gelmez (persona kartı dahil); Masa Sohbeti yalnız pasif', () => {
    const banned = new Set(['w:atas', 'p:espresso', 'perk:story']);
    for (let s = 1; s <= 300; s++) {
      const l: Loadout = { w: { latte: 1 }, pas: {}, perks: {}, mod: {}, modOff: {} };
      for (const k of keys(roll(l, s, { faz2: true, banned }))) expect(banned.has(k)).toBe(false);
      const m = roll(l, s, { faz2: true, only: 'p', n: 1 });
      expect(m).toHaveLength(1);
      expect(m[0].kind).toBe('p');
    }
  });
  it('replaceCard: çıkarılabilir kart ekranda olmayan yenisiyle değişir; evrim/Tadil çıkmaz', () => {
    const l: Loadout = { w: { latte: 1 }, pas: {}, perks: {}, mod: {}, modOff: {} };
    const cur: CardOption[] = [
      { kind: 'w', id: 'atas', lv: 0 },
      { kind: 'p', id: 'terfi', lv: 0 },
      { kind: 'mod', id: 'atas', br: 'a' },
    ];
    expect(replaceCard(l, new Rng(3), IMPL, 'pinar', { ...F2, banned: new Set(['w:atas']) }, cur, 0)).toBe(
      true,
    );
    expect(['w:atas', 'p:terfi']).not.toContain(cardKey(cur[0]));
    expect(replaceCard(l, new Rng(3), IMPL, 'pinar', F2, cur, 2)).toBe(false);
  });
  it('applyChoice: Tadil dalı ve departman yazılır, seviye harcanmaz', () => {
    const l: Loadout = { w: { atas: 3 }, pas: {}, mod: {}, dept: {} };
    applyChoice(l, { kind: 'mod', id: 'atas', br: 'b' });
    applyChoice(l, { kind: 'dept', id: 'kirtasiye' });
    expect(l).toMatchObject({ w: { atas: 3 }, mod: { atas: 'b' }, dept: { kirtasiye: 1 } });
    expect(pendingMod(l)).toBeNull();
  });
});

describe('Faz 2 küçük kurallar', () => {
  it('oranlı yavaşlatma: güçlüsü kalır, süre bitince 1', () => {
    const e: { dsl?: number; dslT?: number } = {};
    expect(slowMul(e)).toBe(1);
    slowBy(e, 0.2, 1);
    slowBy(e, 0.4, 0.5);
    expect(slowMul(e)).toBeCloseTo(0.6);
    e.dslT = 0;
    expect(slowMul(e)).toBe(1);
    slowBy(e, 0.1, 1);
    expect(slowMul(e)).toBeCloseTo(0.9);
  });
  it('Atla: Özlük alınmış ve 5 hakkı var; Öğle kartları; momentum nefese döner', () => {
    const r = newRun(true);
    expect(canSkip(r, 0)).toBe(false);
    expect(canSkip(r, 1)).toBe(true);
    r.skips = FAZ2.atla.max;
    expect(canSkip(r, 1)).toBe(false);
    expect(canSkip(newRun(false), 1)).toBe(false);
    expect(lunchPicks(false)).toEqual(['tabldot', 'tatli', 'skip']);
    const m = new Momentum();
    for (let i = 0; i < 200; i++) m.update(0.05, 0.2, 1, false);
    m.rest();
    expect(m.phase).toBe('relief');
    expect(m.heat).toBe(0);
  });
});
