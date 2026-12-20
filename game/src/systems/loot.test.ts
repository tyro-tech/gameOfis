import { describe, expect, it } from 'vitest';
import MODES_ from '../data/modes.json';
import { MODE_IDS, validateModes } from './mode';
import {
  LOOT,
  LOOT_PICKS,
  PROP_IDS,
  blocked,
  blocksNear,
  breakSay,
  canRespawn,
  dropOf,
  healW,
  lowFoe,
  lowHeal,
  dropTable,
  foeDrops,
  guaranteeSpot,
  freezable,
  hbOf,
  lineOf,
  lootBook,
  lootRuleOf,
  propsFor,
  rollLoot,
  propsInView,
  spotOf,
  swapPick,
  sweepable,
  tipDue,
  type LootRule,
} from './loot';
import { hintText } from './hints';
import { decorOf, lobbyVariantOf, mapOf, planBlock } from './floor-plan';
import { hm } from './interview';
import { LOOT_FRAMES } from '../art/loot-art';
import { OUTLINE } from '../ui/pixelkit';
import { PERSONA } from '../data';
import { Rng } from './rng';

const IV = lootRuleOf({ mode: 'survivor', iv: true })!;

describe('loot kuralı (mod verisi)', () => {
  it('yalnız Mülakat Günü açık; diğer modlar ve takvimli Survivor kapalı', () => {
    expect(IV).toBeTruthy();
    expect(lootRuleOf({ mode: 'survivor', iv: false })).toBeNull();
    for (const m of MODE_IDS.filter((m) => m !== 'survivor')) {
      expect(lootRuleOf({ mode: m, iv: true })).toBeNull();
      expect(lootRuleOf({ mode: m })).toBeNull();
    }
    expect(lootRuleOf(null)).toBeNull();
  });
  it('her modda loot alanı var, doğrulayıcı temiz', () => {
    expect(validateModes(MODES_, Object.keys(PERSONA))).toEqual([]);
    const bad = structuredClone(MODES_) as { modes: Record<string, unknown>[] };
    bad.modes[0].loot = 'yok';
    expect(validateModes(bad, Object.keys(PERSONA)).join()).toMatch(/loot/);
  });
  it('Mülakat: toplu mail yerine Ortak Klasör, diğerleri aynı', () => {
    expect(swapPick(IV, 'mailpick')).toBe('klasor');
    expect(swapPick(IV, 'simit')).toBe('simit');
    expect(swapPick(null, 'mailpick')).toBe('mailpick');
  });
});

describe('kırılabilir yeri (spotOf)', () => {
  it('aynı tohum + blok = aynı sonuç; lobi boş', () => {
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) expect(spotOf(i, j, 7, IV, 'acik')).toEqual(spotOf(i, j, 7, IV, 'acik'));
    for (const seed of [1, 2, 3, 99]) expect(spotOf(0, 0, seed, IV, 'acik')).toBeNull();
  });
  it('yoğunluk ≤ p (sep seyreltir), yer oda içinde ve duvar/eşya dışında, Arşiv Kolisi yalnız Arşiv Bodrumu', () => {
    let n = 0,
      tot = 0;
    const kinds = new Set<string>();
    for (let i = -10; i <= 10; i++)
      for (let j = -10; j <= 10; j++) {
        if (!i && !j) continue;
        tot++;
        const plan = planBlock(i, j, 42),
          s = spotOf(i, j, 42, IV, 'acik', plan);
        if (!s) continue;
        n++;
        kinds.add(s.k);
        expect(s.x).toBeGreaterThanOrEqual(plan.room.x);
        expect(s.x).toBeLessThanOrEqual(plan.room.x + plan.room.w);
        expect(s.y).toBeGreaterThanOrEqual(plan.room.y);
        expect(s.y).toBeLessThanOrEqual(plan.room.y + plan.room.h);
        expect(blocked(plan, s.x, s.y, IV.block.pad)).toBe(false);
      }
    // sep 1: 3×3 komşulukta bir aday kalır → blok payı ~p/(1+8p)·…; kabaca p'nin üçte biri
    expect(n / tot).toBeGreaterThan(IV.block.p * 0.2);
    expect(n / tot).toBeLessThan(IV.block.p * (IV.block.sep ? 0.6 : 1.2));
    // tek tür (Cenk 2026-12-20, VS meşalesi): Mülakat'ta yalnız Çöp Kovası, Arşiv Bodrumu dahil
    expect([...kinds]).toEqual(['cop']);
    expect(IV.kinds).toEqual(['cop']);
    expect(propsFor('arsiv', IV)).toEqual(['cop']);
    expect(propsFor('acik')).not.toContain('koli');
    expect(propsFor('arsiv')).toContain('koli');
  });
  it('edge: kırılabilir VS meşalesi gibi duvar dibine / eşya kenarına yaslanır (tohumlu, aynı blok aynı yer)', () => {
    expect(IV.block.edge).toBeGreaterThan(IV.block.pad);
    const FREE: LootRule = { ...IV, block: { ...IV.block, edge: undefined } };
    let near = 0,
      nearFree = 0,
      n = 0,
      nFree = 0;
    for (const seed of [3, 11, 42])
      for (let i = -5; i <= 5; i++)
        for (let j = -5; j <= 5; j++) {
          const plan = planBlock(i, j, seed),
            a = spotOf(i, j, seed, IV, 'acik', plan),
            b = spotOf(i, j, seed, FREE, 'acik', plan);
          if (a) {
            n++;
            if (blocked(plan, a.x, a.y, IV.block.edge!)) near++;
            expect(blocked(plan, a.x, a.y, IV.block.pad)).toBe(false);
            expect(spotOf(i, j, seed, IV, 'acik')).toEqual(a);
          }
          if (b) {
            nFree++;
            if (blocked(plan, b.x, b.y, IV.block.edge!)) nearFree++;
          }
        }
    expect(n).toBe(nFree); // edge yalnız yeri seçer, sayıyı değiştirmez
    expect(near / n).toBeGreaterThan(0.85);
    expect(near / n).toBeGreaterThan(nearFree / nFree);
  });
  it('blocksNear: (2n+1)² blok', () => {
    expect(blocksNear(0, 0, 2)).toHaveLength(25);
  });
  it('dönüş: süre dolmadan ya da ekrandayken yok', () => {
    expect(canRespawn(10, 50, 90, false)).toBe(false);
    expect(canRespawn(10, 100, 90, true)).toBe(false);
    expect(canRespawn(10, 100, 90, false)).toBe(true);
  });
});

describe('düşüş', () => {
  it('ağırlıklı seçim veriye uyar, sınırlar güvenli', () => {
    const c: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) {
      const k = rollLoot(IV.drops, (i + 0.5) / 1000)!;
      c[k] = (c[k] ?? 0) + 1;
    }
    const sum = Object.values(IV.drops).reduce((a, b) => a + b!, 0);
    for (const [k, w] of Object.entries(IV.drops))
      expect(Math.abs(c[k] / 1000 - w! / sum)).toBeLessThan(0.01);
    expect(rollLoot(IV.drops, 0)).toBeTruthy();
    expect(rollLoot(IV.drops, 1)).toBeTruthy();
    expect(rollLoot(IV.drops, NaN)).toBeNull();
    expect(rollLoot({}, 0.5)).toBeNull();
  });
  it('boss ya da Sizi sahadayken yalnız can (simit)', () => {
    for (let u = 0; u < 1; u += 0.05) expect(dropOf(IV, true, u)).toBe('simit');
  });
  it('düşük can telafisi: eşik altında simit katı, yoksa 1', () => {
    expect(lowHeal({}, 0.1)).toBe(1);
    expect(lowHeal({ low: { hp: 0.4, simit: 3 } }, 0.39)).toBe(3);
    expect(lowHeal({ low: { hp: 0.4, simit: 3 } }, 0.4)).toBe(1);
    expect(lowHeal({ low: { hp: 0.4, simit: 3 } }, NaN)).toBe(1);
    expect(lowFoe({ low: { hp: 0.4, simit: 3, foe: 0.02 } }, 0.3)).toBe(0.02);
    expect(lowFoe({ low: { hp: 0.4, simit: 3, foe: 0.02 } }, 0.5)).toBe(0);
    expect(lowFoe({ low: { hp: 0.4, simit: 3 } }, 0.1)).toBe(0);
    expect(lowFoe(null, 0.1)).toBe(0);
    const R = { low: { hp: 0.4, simit: 1, foe: 0.1, until: '13:00', max: 2 } };
    expect(lowFoe(R, 0.2, 0, 0)).toBe(0.1);
    expect(lowFoe(R, 0.2, 400, 2)).toBe(0);
    expect(lowFoe(R, 0.2, 1e9, 0)).toBe(0);
    const V = { low: { hp: 0.5, simit: 1, foe: 0.1, lv: { a: 3, b: 1.5, behind: 2 } } };
    expect(lowFoe(V, 0.2, 400, 0, 7)).toBe(0.1); // 13:00 beklenen 9, 7 ≤ 7
    expect(lowFoe(V, 0.2, 400, 0, 8)).toBe(0);
  });
  it('K2 heal: simit ağırlığı × heal; 1 → aynı tablo, boss tablosu dokunulmaz', () => {
    const t = dropTable(IV, Infinity);
    expect(healW(t, 1)).toBe(t);
    expect(healW(t, 0.5).simit).toBe(t.simit! * 0.5);
    const n = (h: number) => {
      let c = 0;
      for (let i = 0; i < 1000; i++) if (dropOf(IV, false, (i + 0.5) / 1000, Infinity, h) === 'simit') c++;
      return c;
    };
    expect(n(0.5)).toBeLessThan(n(1));
    for (let u = 0; u < 1; u += 0.05) expect(dropOf(IV, true, u, Infinity, 0.5)).toBe('simit');
  });
});

describe('hedef süzgeci', () => {
  it('Tümünü Sil: boss, segment, elit, Sizi, müttefik, kopya, ölü hariç', () => {
    expect(sweepable({})).toBe(true);
    for (const f of ['dead', 'boss', 'seg', 'elite', 'sizi', 'ally', 'decoy'])
      expect(sweepable({ [f]: true })).toBe(false);
  });
  it('Sistem Bakımda: elit donar, boss ve Sizi donmaz', () => {
    expect(freezable({ elite: true })).toBe(true);
    for (const f of ['dead', 'boss', 'seg', 'sizi', 'ally', 'decoy'])
      expect(freezable({ [f]: true })).toBe(false);
  });
});

describe('metin kapısı (CEO onaylı, birebir)', () => {
  it('onaylı sözler aynen; onaysız ya da satırsızda yalnız ad', () => {
    expect(lineOf(LOOT.props.sebil)).toBe('Sebil arızalı.');
    expect(lineOf(LOOT.props.yazici)).toBe('Çevrimdışı.');
    expect(lineOf(LOOT.picks.sil)).toBe('Silindi. Geri alınamaz.');
    expect(lineOf(LOOT.picks.klasor)).toBe('Herkesin emeği: sizde.');
    expect(lineOf(LOOT.picks.bakim)).toBe('Planlı kesinti: 3 sn.');
    expect(lineOf(LOOT.picks.simit)).toBeNull();
    expect(lineOf(LOOT.props.koli)).toBe('Dosya kayıp.');
    expect(lineOf({ line: 'x', approved: false })).toBeNull();
    expect(LOOT.picks.simit.name).toBe('Simit');
  });
  it('Sistem Bakımda sözündeki süre T ile aynı', () => {
    expect(LOOT.picks.bakim.line).toContain(`${LOOT.picks.bakim.T} sn`);
  });
  it('El Kitabı "Ofis Eşyaları": onaylı satırlar aynen, Sistem Bakımda süresi T\'den (CEO 2026-12-18)', () => {
    expect(hbOf(LOOT.props.sebil)).toBe('Kırılınca ödül düşürür. Su gelmez.');
    expect(hbOf(LOOT.props.yazici)).toBe('Kırılınca ödül düşürür. Zaten çalışmıyordu.');
    expect(hbOf(LOOT.props.koli)).toBe("Yalnız Arşiv Bodrumu'nda. İçinden ödül çıkar, sahibi çıkmaz.");
    expect(hbOf(LOOT.picks.simit)).toBe('Can yeniler. Boss sahadayken düşen tek şey.');
    expect(hbOf(LOOT.picks.sil)).toBe('Ekrandaki sıradan düşmanlar silinir. Boss yedekli.');
    expect(hbOf(LOOT.picks.klasor)).toBe('Bütün puanlar size akar. Kimin olduğu sorulmaz.');
    expect(hbOf(LOOT.picks.bakim)).toBe(
      `Sıradan düşmanlar ${LOOT.picks.bakim.T} sn donar. Duyurusu sonra yapılır.`,
    );
    expect(hbOf({ hb: '{n} sn', approved: true, T: 5 })).toBe('5 sn');
    expect(hbOf({ hb: '{n} sn', approved: true })).toBeNull(); // sayı yoksa yarım satır çıkmaz
    expect(hbOf({ hb: 'x', approved: false })).toBeNull();
    const book = lootBook();
    expect(book.map((r) => r.name)).toEqual([
      ...PROP_IDS.map((k) => LOOT.props[k].name),
      ...LOOT_PICKS.map((k) => LOOT.picks[k].name),
    ]);
    for (const r of book) expect(r.body, r.name).toBeTruthy();
    expect(
      lootBook({ ...LOOT, props: { ...LOOT.props, sebil: { ...LOOT.props.sebil, approved: false } } })[0]
        .body,
    ).toBeNull();
  });
});

describe('ilk-kez ipucu (loot, veri kapısı)', () => {
  const P = [
    { x: 0, y: 0, broke: 5 },
    { x: 100, y: 0, broke: null },
  ];
  it('yalnız kural `tip` taşırken, sağlam kırılabilir görüşteyken, run başına bir kez', () => {
    expect(IV.tip).toBe('loot');
    expect(hintText('loot')).toBe('Eşyayı kır, düşeni al. Tutanak tutulmaz.');
    expect(tipDue(IV, false, P, () => true)).toBe('loot');
    expect(tipDue(IV, true, P, () => true)).toBeNull(); // verildi
    expect(tipDue(IV, false, P, (p) => p.x === 0)).toBeNull(); // görüşteki kırık
    expect(tipDue(IV, false, [], () => true)).toBeNull();
    expect(tipDue({ ...IV, tip: undefined }, false, P, () => true)).toBeNull();
    expect(tipDue(null, false, P, () => true)).toBeNull();
  });
  it('kural yalnız Mülakat Günü: Hikâye, Fazla Mesai, takvimli Survivor ipucu almaz', () => {
    for (const m of MODE_IDS)
      expect(
        tipDue(lootRuleOf({ mode: m }), false, P, () => true),
        m,
      ).toBeNull();
    expect(tipDue(lootRuleOf({ mode: 'survivor', iv: false }), false, P, () => true)).toBeNull();
  });
});

describe('kareler (art/loot-art.ts)', () => {
  it('Mülakat kırılabiliri küçük (VS meşalesi boyu, Cenk 2026-12-20): kahramanın yarısı kadar, sebilden küçük', () => {
    for (const k of IV.kinds!) {
      const p = LOOT_FRAMES[`${k}_0`]();
      expect(p.h, k).toBeLessThanOrEqual(20);
      expect(p.h * p.w, k).toBeLessThan(LOOT_FRAMES.sebil_0().h * LOOT_FRAMES.sebil_0().w * 0.5);
      expect(LOOT.props[k].r, k).toBeLessThan(LOOT.props.sebil.r);
    }
  });
  it('her kırılabilirde _0/_1, her yeni eşyada _0; dış çizgi #15171c', () => {
    for (const k of PROP_IDS)
      expect(Object.keys(LOOT_FRAMES)).toEqual(expect.arrayContaining([`${k}_0`, `${k}_1`]));
    for (const k of LOOT_PICKS.filter((k) => k !== 'simit')) expect(LOOT_FRAMES).toHaveProperty(`${k}_0`);
    const ol = [0x15, 0x17, 0x1c];
    for (const [name, f] of Object.entries(LOOT_FRAMES)) {
      expect(name).toMatch(/^[a-z]+_\d$/);
      const p = f(),
        d = p.pixels();
      let outline = 0,
        filled = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        filled++;
        if (d[i] === ol[0] && d[i + 1] === ol[1] && d[i + 2] === ol[2]) outline++;
      }
      expect(filled, name).toBeGreaterThan(20);
      expect(outline, name).toBeGreaterThan(8);
      // kenar sütun/satır boş değilse dış çizgi taşmıştır: kenarda yalnız dış çizgi ya da boşluk
      for (let x = 0; x < p.w; x++)
        for (const y of [0, p.h - 1]) {
          const i = (y * p.w + x) * 4;
          if (d[i + 3])
            expect(
              `#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`,
            ).toBe(OUTLINE);
        }
    }
  });
});

describe('loot paketi (Bedo 2026-12-18)', () => {
  const T11 = hm(IV.strongAfter!);
  it('katman oranları: ~%60–70 ₺/puan, ~%15–20 simit, ~%10–15 güçlü eşya', () => {
    const w = IV.drops,
      sum = Object.values(w).reduce((a, b) => a + (b ?? 0), 0),
      pct = (ks: string[]) => ks.reduce((a, k) => a + (w[k as keyof typeof w] ?? 0), 0) / sum;
    expect(pct(['lira', 'gem'])).toBeGreaterThanOrEqual(0.55);
    expect(pct(['lira', 'gem'])).toBeLessThanOrEqual(0.7);
    expect(pct(['simit'])).toBeGreaterThanOrEqual(0.12);
    expect(pct(['simit'])).toBeLessThanOrEqual(0.2);
    expect(pct(IV.strong!)).toBeGreaterThanOrEqual(0.1);
    expect(pct(IV.strong!)).toBeLessThanOrEqual(0.15);
  });
  it('güçlü eşya 11:00 öncesi çıkmaz; sonra çıkar', () => {
    expect(T11).toBe(200);
    const before = new Set<string>(),
      after = new Set<string>();
    for (let u = 0; u < 1; u += 0.002) {
      before.add(dropOf(IV, false, u, T11 - 1)!);
      after.add(dropOf(IV, false, u, T11)!);
    }
    for (const k of IV.strong!) {
      expect(before.has(k), k).toBe(false);
      expect(after.has(k), k).toBe(true);
    }
    expect(before.has('lira') && before.has('gem') && before.has('simit')).toBe(true);
    expect(Object.keys(dropTable(IV, 0))).not.toContain('sil');
    expect(dropTable({ ...IV, strong: undefined }, 0)).toBe(IV.drops);
  });
  it('sıradan düşman eşya bırakmaz yalnız loot kuralında; kural yoksa bugünkü gibi', () => {
    expect(foeDrops(IV)).toBe(false);
    expect(foeDrops(null)).toBe(true);
    expect(foeDrops({ ...IV, foeDrops: undefined })).toBe(true);
  });
  it('garanti kırılabilir: ilk 3 dk içinde, oyuncunun önünde, duvar/eşya dışında, RNG yok', () => {
    expect(IV.guarantee!.by).toBeLessThanOrEqual(180);
    for (const [x, y] of [
      [0, 0],
      [400, -250],
      [-900, 640],
    ]) {
      const a = guaranteeSpot(x, y, { x: 1, y: 0 }, IV.guarantee!.d, 7, IV.block.pad),
        b = guaranteeSpot(x, y, { x: 1, y: 0 }, IV.guarantee!.d, 7, IV.block.pad);
      expect(a).toEqual(b);
      if (!a) continue;
      expect(Math.round(Math.hypot(a.x - x, a.y - y))).toBeGreaterThanOrEqual(IV.guarantee!.d - 1);
      expect(
        blocked(
          planBlock(Math.floor((a.x + 160) / 320), Math.floor((a.y + 160) / 320), 7),
          a.x,
          a.y,
          IV.block.pad,
        ),
      ).toBe(false);
    }
    // ok koşulu hiçbir noktayı kabul etmezse yer yok
    expect(guaranteeSpot(0, 0, { x: 0, y: -1 }, 64, 7, 10, () => false)).toBeNull();
  });
});

describe('tek, net kırılabilir (Cenk 2026-12-20: VS meşalesi gibi, ekranda 2–4)', () => {
  it('telefon görüşünde (402×874, modern kat) çoğu an 2–4, nadiren 0 ya da 6+', () => {
    const h = [0, 0, 0, 0, 0, 0, 0];
    let tot = 0;
    for (let s = 0; s < 8; s++)
      for (let i = 0; i < 40; i++)
        for (let j = 0; j < 20; j++) {
          const n = propsInView(
            -2000 + i * 101,
            -2000 + j * 203,
            402,
            874,
            s * 7919 + 13,
            IV,
            'acik',
            'modern',
          );
          h[Math.min(n, 6)]++;
          tot++;
        }
    // ölçüm (p 0,8 sep 0): 2–4 %83, 0–1 %12, 5+ %5, ort 2,7
    expect((h[2] + h[3] + h[4]) / tot).toBeGreaterThan(0.75);
    expect(h[0] / tot).toBeLessThan(0.03);
    expect(h[6] / tot).toBeLessThan(0.03);
  });
  it('seyreltme (sep 1, veri seçeneği) komşuyu kaldırır: bitişik iki blokta aynı anda kırılabilir yok', () => {
    const SEP: LootRule = { ...IV, block: { ...IV.block, p: 0.3, sep: 1 } };
    for (const seed of [3, 11, 42])
      for (let i = -6; i <= 6; i++)
        for (let j = -6; j <= 6; j++) {
          if (!spotOf(i, j, seed, SEP, 'acik')) continue;
          for (const [di, dj] of [
            [1, 0],
            [0, 1],
            [1, 1],
            [1, -1],
          ])
            expect(spotOf(i + di, j + dj, seed, SEP, 'acik'), `${seed} ${i},${j}`).toBeNull();
        }
  });
  it('büyük eşya (saksı, kanepe, kolon, masa) asla kırılabilir değil; modern katta kırılabilire benzeyen dekor yok', () => {
    const big = ['planter', 'pplant', 'sofa', 'column', 'pouf', 'foosball', 'shelf', 'pdesk', 'exec_desk'];
    for (const k of big) expect(PROP_IDS as string[]).not.toContain(k);
    const look = ['pcooler', 'pprinter', 'copier'];
    for (const z of Object.values(mapOf('modern')!.zones))
      for (const v of z.variants)
        for (const it of v.items ?? []) expect(look, `${v.id} ${it[0]}`).not.toContain(it[0]);
    for (const it of lobbyVariantOf('modern').items ?? []) expect(look, `lobi ${it[0]}`).not.toContain(it[0]);
    expect(lobbyVariantOf(null).items?.some((it) => it[0] === 'pcooler')).toBe(true);
  });
  it('üç sınıf (Cenk 2026-12-20): engel yalnız büyük ve okunaklı, küçük eşya soluk süs; classic katta süs yok', () => {
    const m = mapOf('modern')!;
    // tur 2 (Cenk 2026-12-20 'engeller azaltılmalı'): kanepe ve yönetici masası da süs; masa adası sayısı azaldı
    expect([...m.solid].sort()).toEqual(['column', 'meeting_table', 'pdesk']);
    for (const k of [
      'pouf',
      'pchair',
      'pplant',
      'planter',
      'box_stack',
      'shelf',
      'server_rack',
      'foosball',
      'sofa',
      'exec_desk',
    ]) {
      const d = decorOf(k, 'modern');
      expect(d, k).not.toBeNull();
      expect(d!.alpha).toBeLessThan(1);
      expect(decorOf(k, null), k).toBeNull(); // Hikâye/FM bugünkü çizim
    }
    for (const k of m.solid) expect(decorOf(k, 'modern'), k).toBeNull();
    for (const k of PROP_IDS) expect(m.decor!.keys as string[]).not.toContain(k);
  });
});

describe('Çöp Kovası kırılma sözü (rules.iv.say, props.cop.says)', () => {
  const COP = LOOT.props.cop;
  it('veri: yalnız Mülakat kuralında; satırlar ≤ 40, tekrarsız, kural ≥ 20 sn cooldown', () => {
    expect(IV.say).toEqual({ p: 0.25, cd: 20 });
    expect(IV.say!.cd).toBeGreaterThanOrEqual(20);
    for (const k of Object.keys(LOOT.rules)) if (k !== 'iv') expect(LOOT.rules[k]?.say).toBeUndefined();
    expect(COP.approved).toBe(true);
    expect(COP.says!.length).toBeGreaterThanOrEqual(4);
    expect(new Set(COP.says).size).toBe(COP.says!.length);
    for (const l of COP.says!) expect([...l].length, l).toBeLessThanOrEqual(40);
  });
  it('kural ya da onay yoksa söz yok ve zar çekilmez (Hikâye/FM: loot none)', () => {
    let n = 0;
    const r = () => (n++, 0);
    const m = { at: -Infinity, last: -1 };
    expect(breakSay(null, COP, m, 100, r)).toBeNull();
    expect(breakSay({}, COP, m, 100, r)).toBeNull();
    expect(breakSay(IV, { ...COP, approved: false }, m, 100, r)).toBeNull();
    expect(breakSay(IV, LOOT.props.sebil, m, 100, r)).toBeNull();
    expect(n).toBe(0);
  });
  it('ihtimal ~%25, aradan en az cd sn, aynı satır art arda yok', () => {
    const rng = new Rng(7),
      m = { at: -Infinity, last: -1 };
    let tries = 0,
      said = 0,
      prev: string | null = null,
      prevAt = -Infinity;
    // her 1 sn bir kırılma: cooldown kapalıyken zar çekilmez
    for (let t = 0; t < 40000; t++) {
      const due = t - m.at >= IV.say!.cd;
      const l = breakSay(IV, COP, m, t, () => rng.next());
      if (due) tries++;
      if (!l) continue;
      said++;
      expect(t - prevAt).toBeGreaterThanOrEqual(IV.say!.cd);
      expect(l).not.toBe(prev);
      expect(COP.says).toContain(l);
      prev = l;
      prevAt = t;
    }
    expect(said / tries).toBeGreaterThan(0.22);
    expect(said / tries).toBeLessThan(0.28);
  });
});
