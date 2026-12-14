import { describe, expect, it } from 'vitest';
import { BAL, promoGap, type Balance } from './balance';
import {
  bankXp,
  barCap,
  canOpen,
  capBar,
  consume,
  extraUse,
  floorGap,
  inBossCalm,
  grantBonus,
  holdFor,
  nextKind,
  readyAfterCard,
  type CardKind,
  type LvState,
} from './card-pace';
import { xpNeed } from '../data';
import { Rng } from './rng';

const need = (lv: number) => xpNeed(lv);
const fresh = (): LvState => ({ level: 1, xp: 0, xpNext: need(1), pending: 0, bonus: 0, hold: 0 });
const CARD = BAL.pace.card;
/** Designer sayısı `xp.overflowKeep` başka bir değerde (tavan davranışını görmek için). */
const withKeep = (keep: number): Balance => ({ ...BAL, xp: { ...BAL.xp, overflowKeep: keep } });

describe('card-pace: seviye sayacı (T6 hata)', () => {
  it('veri: pace.card sayıları (gap > 0, tavan ≥ 1)', () => {
    expect(CARD.gap).toBeGreaterThan(0);
    expect(CARD.maxPending).toBeGreaterThanOrEqual(1);
  });

  it('ikramiye (zarf) çubuktaki puan ilerlemesini silmez, SV değişmez', () => {
    const s = fresh();
    s.xp = s.xpNext * 0.9;
    grantBonus(s);
    bankXp(s, need);
    expect(s.level).toBe(1);
    expect(s.pending).toBe(1);
    expect(s.xp / s.xpNext).toBeCloseTo(0.9, 6);
  });

  it('ikramiye beklerken çubuk olduğu yerde bekler (Designer ekonomisi: kart beklerken puan birikmez)', () => {
    const s = fresh();
    s.xp = s.xpNext * 0.4;
    grantBonus(s);
    s.xp += s.xpNext * 0.3; // bekleme sırasında toplanan
    bankXp(s, need);
    expect(s.xp / s.xpNext).toBeCloseTo(0.4, 6);
    consume(s, 'bonus');
    s.xp += s.xpNext * 0.3; // kart kapandı: yine birikir
    bankXp(s, need);
    expect(s.xp / s.xpNext).toBeCloseTo(0.7, 6);
  });

  it('çubuk doluyken zarf gelirse terfi de kuyruğa girer, önce terfi açılır', () => {
    const s = fresh();
    s.xp = s.xpNext; // eşik doldu, aynı adımda zarf
    grantBonus(s);
    bankXp(s, need);
    expect(s.level).toBe(2);
    expect(s.pending).toBe(2);
    expect(nextKind(s)).toBe('terfi'); // önce terfi (SV zaten arttı), sonra ikramiye
  });

  it('kart türü: terfi kartı sayısı = SV artışı, ikramiye kartı sayısı = zarf', () => {
    const s = fresh();
    grantBonus(s);
    s.xp = s.xpNext;
    bankXp(s, need);
    const seen: CardKind[] = [];
    for (let k = nextKind(s); k; k = nextKind(s)) {
      seen.push(k);
      consume(s, k);
    }
    expect(seen).toEqual(['terfi', 'bonus']);
    expect(s.pending).toBe(0);
    expect(s.bonus).toBe(0);
  });

  it('terfi beklerken taşan puan Designer sayısıyla (overflowKeep) sınırlı', () => {
    const s = fresh();
    s.xp = s.xpNext * 1.8;
    bankXp(s, need);
    expect(s.pending).toBe(1);
    expect(s.xp).toBeLessThanOrEqual(s.xpNext * BAL.xp.overflowKeep + 1e-9);
    const h = fresh();
    h.xp = h.xpNext * 1.8;
    bankXp(h, need, withKeep(0.5));
    expect(h.xp).toBeCloseTo(Math.min(need(1) * 0.8, h.xpNext * 0.5), 6);
  });

  it('tavan: kuyrukta en çok maxPending; fazlası çubukta (en çok bir tam çubuk), sayaç atlamaz', () => {
    const b = withKeep(1),
      s = fresh();
    for (let i = 0; i < 50; i++) {
      s.xp += s.xpNext * 3; // dev puan yağmuru
      bankXp(s, need, b);
      expect(s.pending).toBeLessThanOrEqual(CARD.maxPending);
      expect(s.xp).toBeLessThanOrEqual(s.xpNext);
    }
    expect(s.pending).toBe(CARD.maxPending);
    expect(s.level).toBe(1 + CARD.maxPending);
    expect(s.xp).toBe(s.xpNext); // dolu çubuk: kart kapanınca sıradaki terfi
    consume(s, 'terfi');
    bankXp(s, need, b);
    expect(s.level).toBe(2 + CARD.maxPending);
  });

  it('ikramiye tavana takılmaz (hiç kaybolmaz)', () => {
    const s = fresh();
    for (let i = 0; i < 5; i++) grantBonus(s);
    expect(s.pending).toBe(5);
    expect(s.bonus).toBe(5);
  });

  it('bozuk girdi (NaN puan, NaN eşik) sayacı bozmaz', () => {
    const s = fresh();
    s.xp = NaN;
    s.xpNext = NaN;
    bankXp(s, need);
    expect(Number.isFinite(s.xp)).toBe(true);
    expect(s.xpNext).toBe(need(1));
    expect(s.level).toBe(1);
    consume(s, 'terfi'); // boş kuyruk: eksiye inmez
    expect(s.pending).toBe(0);
  });
});

describe('card-pace: ekran temposu', () => {
  it('kart kapanınca sonraki en erken max(gap, promo.gap)', () => {
    for (const lv of [1, 4, 9, 20])
      expect(readyAfterCard(10, lv)).toBe(10 + Math.max(CARD.gap, promoGap(lv)));
  });

  it('ara sahne / boss girişi / mola kapanınca kart hemen değil, gap sonra açılır', () => {
    const rt = 50,
      ready = holdFor(rt, 0); // ekran açıkken her karede
    expect(canOpen(1, false, rt, ready)).toBe(false);
    expect(canOpen(1, false, rt + CARD.gap, ready)).toBe(true);
  });

  it('başka ekran açıkken ya da kuyruk boşken kart açılmaz', () => {
    expect(canOpen(1, true, 100, 0)).toBe(false);
    expect(canOpen(0, false, 100, 0)).toBe(false);
  });
});

/**
 * GameScene akışının küçük modeli: puan gelir (patlamalı), zarf düşer, ara sahne/boss girişi araya girer; kart
 * açılınca oyuncu bir süre düşünür ve seçer. Değişmezler: kart önceki ekrandan ≥ gap sonra, kaybolan kart yok,
 * terfi kartı = SV artışı, ikramiye kartı = zarf.
 */
function simulate(seed: number, b: Balance = BAL) {
  const rng = new Rng(seed),
    dt = 1 / 60,
    s = fresh(),
    log = { terfi: 0, bonus: 0, granted: 0, gaps: [] as number[] };
  let rt = 0,
    ready = 0,
    choosing = 0, // kalan düşünme süresi (gerçek sn; rt donuk)
    kind: CardKind = 'terfi',
    cutting = 0,
    lastClose = -Infinity;
  for (let frame = 0; frame < 60 * 60 * 10; frame++) {
    const draining = frame > 60 * 60 * 6; // son 4 dk gelir yok: kuyruk erir
    if (choosing > 0) {
      if ((choosing -= dt) <= 0) {
        consume(s, kind);
        ready = readyAfterCard(rt, s.level, b);
        lastClose = rt;
      }
      continue;
    }
    if (cutting > 0) {
      ready = holdFor(rt, ready, b);
      if ((cutting -= dt) <= 0) lastClose = rt;
      continue;
    }
    rt += dt;
    if (!draining) {
      const burst = rng.next() < 0.01 ? s.xpNext * (0.5 + rng.next() * 4) : 0; // toplu mail, sürü
      s.xp += s.xpNext * 0.04 * dt + burst;
      if (rng.next() < 0.0003) {
        grantBonus(s);
        log.granted++;
      }
    }
    bankXp(s, need, b);
    if (!draining && rng.next() < 0.002) {
      cutting = 0.5 + rng.next() * 3;
      continue;
    }
    if (canOpen(s.pending, false, rt, ready)) {
      log.gaps.push(rt - lastClose);
      kind = nextKind(s)!;
      log[kind]++;
      choosing = 0.3 + rng.next() * 4;
    }
  }
  return { s, log };
}

describe('card-pace: akış modeli', () => {
  for (const [seed, keep] of [
    [1, BAL.xp.overflowKeep],
    [7, BAL.xp.overflowKeep],
    [42, 1],
    [2026, 0.5],
  ])
    it(`seed ${seed}, overflowKeep ${keep}: kart öncesi nefes ≥ gap, kaybolan kart yok, sayaç tutarlı`, () => {
      const { s, log } = simulate(seed, withKeep(keep));
      expect(log.terfi).toBeGreaterThan(5);
      expect(Math.min(...log.gaps)).toBeGreaterThanOrEqual(CARD.gap - 1e-9);
      expect(s.pending).toBe(0); // kuyruk erir: kaybolan yok
      expect(s.level - 1).toBe(log.terfi); // her SV = bir terfi kartı
      expect(log.bonus).toBe(log.granted); // her zarf = bir ikramiye kartı
      expect(log.granted).toBeGreaterThan(0);
    });
});

describe('card-pace: T39 tek kapı hız tavanı', () => {
  it('veri: floorGap sv 1–3 20 sn, sv ile 2 sn artar, tavan 50', () => {
    expect([1, 2, 3].map((l) => floorGap(l))).toEqual([20, 20, 20]);
    expect(floorGap(10)).toBe(34);
    expect(floorGap(40)).toBe(50);
    expect(floorGap(1, { ...BAL, pace: { ...BAL.pace, card: { gap: 2.5, maxPending: 2 } } })).toBe(0);
  });

  it('toplu mail ne kadar puan getirirse getirsin çubuk floorGap dolmadan dolmaz', () => {
    const s = fresh();
    let lvAt = -1;
    for (let t = 0; t <= 30; t += 0.1) {
      s.xp += s.xpNext * 5; // her adımda beş çubuk puan
      capBar(s, barCap(t, s.level));
      if (bankXp(s, need) && lvAt < 0) lvAt = t;
      expect(s.xp).toBeLessThanOrEqual(s.xpNext);
    }
    expect(lvAt).toBeGreaterThanOrEqual(floorGap(1) - 1e-9);
    expect(lvAt).toBeLessThan(floorGap(1) + 0.2);
  });

  it('kart bekliyorken tavan dokunmaz; bozuk süre tavansız', () => {
    const s = { ...fresh(), pending: 1, xp: 3 };
    capBar(s, 0);
    expect(s.xp).toBe(3);
    expect(barCap(NaN, 1)).toBe(1);
    expect(barCap(-5, 1)).toBe(0);
  });

  it('ek seçim: ilk 60 sn yok, ekran başına en çok extra.max (2), PICK_CAP aşılmaz', () => {
    expect(BAL.pace.card.extra?.max).toBe(2);
    expect(extraUse(2, 1, 30, 3)).toBe(0);
    expect(extraUse(2, 1, 61, 3)).toBe(2);
    expect(extraUse(1, 1, 61, 3)).toBe(1);
    expect(extraUse(0, 1, 100, 3)).toBe(0);
    expect(extraUse(3, 3, 100, 3)).toBe(0); // Danışman + tavan dolu
    expect(extraUse(3, 2, 100, 3)).toBe(1);
  });
});

describe('card-pace: T40 boss girişi sakin payı', () => {
  it('girişten sonraki bossCalm (5) sn içinde ekran yok, sonra serbest; giriş yoksa serbest', () => {
    expect(BAL.pace.card.bossCalm).toBe(5);
    expect(inBossCalm(0)).toBe(true);
    expect(inBossCalm(4.9)).toBe(true);
    expect(inBossCalm(5)).toBe(false);
    expect(inBossCalm(Infinity)).toBe(false);
    expect(inBossCalm(10 + 1e9)).toBe(false);
  });
});
