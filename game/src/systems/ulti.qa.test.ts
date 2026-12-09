import { describe, expect, it } from 'vitest';
import { ULTI } from '../data';
import { PACE } from './meta';
import {
  BAR,
  UltiBar,
  ULTI_BOSS_CAP,
  autoDecide,
  bossHitFill,
  capBossDamage,
  hurtFill,
  killFill,
  num,
  rollbackHeal,
  ultiDef,
} from './ulti';

/**
 * QA regresyon (T6): ulti çubuğunun sınır durumları. Kapsam: PACE kısa/tam dolum, devirme penceresi (killCap),
 * boss %8 tavanı, ağır çekimde donma, otomatik ulti eşikleri, İbrahim rollback sınırları. Temel davranış
 * `ulti.test.ts`'te; burada sınırlar, rastgele dizi değişmezleri ve veri sağlığı.
 */
const none = { near: 0, boss: false, hp: 1, fullFor: 0, loss: 0 };

/** küçük deterministik üreteç (sim RNG'sine bağlı değil) */
const lcg = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

describe('dolum: PACE kısa/tam', () => {
  it('yalnız taban: 450 oyun sn → BAR.base × 450 × tempo (Faz A: base 0,15; F2E kısa ×1,15 → 77,6, tam 97,9)', () => {
    for (const [pace, want] of [
      [PACE.quick, BAR.base * 450 * 1.15],
      [PACE.full, BAR.base * 450 * 1.45],
    ] as const) {
      const b = new UltiBar(pace.ultiFill, 1, 0);
      for (let i = 0; i < 4500; i++) b.tick(0.1, 0.1);
      expect(b.v).toBeCloseTo(want, 3);
    }
  });
  it('aynı olay dizisi: tam/kısa oranı PACE oranı (1,45 / 1,15; tavana dek)', () => {
    const run = (mul: number) => {
      const b = new UltiBar(mul, 1, 0);
      b.onKill(4);
      b.onBossHit({}, 0.05);
      b.onHurt(8);
      return b.v;
    };
    expect(run(PACE.full.ultiFill) / run(PACE.quick.ultiFill)).toBeCloseTo(1.45 / 1.15, 6);
  });
  it('çarpan tavanları büyütmez: devirme penceresi çarpandan ÖNCE kırpılır', () => {
    const b = new UltiBar(1.45, 1, 0);
    for (let i = 0; i < 100; i++) b.onKill(50);
    expect(b.v).toBeCloseTo(BAR.killCap * 1.45, 6);
  });
  it('çubuk 100 üstüne çıkmaz, 0 altına inmez, NaN olmaz (rastgele olay dizisi)', () => {
    for (const seed of [1, 7]) {
      const r = lcg(seed),
        b = new UltiBar(r() < 0.5 ? 1 : 1.45, r() < 0.5 ? 1 : 1.5),
        bosses = [{}, {}, {}];
      for (let i = 0; i < 1500; i++) {
        const k = Math.floor(r() * 7);
        if (k === 0) b.onKill(r() * 10);
        else if (k === 1) b.onBossHit(bosses[Math.floor(r() * 3)], r() * 0.3);
        else if (k === 2) b.onBossKill();
        else if (k === 3) b.onHurt(r() * 40);
        else if (k === 4 && b.ready) b.fire(0.5 + r() * 4);
        else b.tick(r() * 0.2, r() * 0.2, r() < 0.1);
        expect(Number.isFinite(b.v)).toBe(true);
        expect(b.v).toBeGreaterThanOrEqual(0);
        expect(b.v).toBeLessThanOrEqual(100);
        expect(b.active).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('dolum: devirme penceresi (killCap)', () => {
  it("pencere kenarı: 1,0 oyun sn dolunca eski pay düşer, 0,99 sn'de düşmez", () => {
    const b = new UltiBar(1, 1, 0);
    b.onKill(100); // tavan (BAR.killCap)
    expect(b.v).toBeCloseTo(BAR.killCap);
    b.tick(0, 0.999);
    const v1 = b.v;
    b.onKill(100);
    expect(b.v).toBe(v1); // pencere dolu
    b.tick(0, 0.002); // gt = 1,001 → ilk pay pencere dışı
    const v2 = b.v;
    b.onKill(100);
    expect(b.v - v2).toBeCloseTo(BAR.killCap);
  });
  it('xp 0 / negatif devirme dolum vermez', () => {
    const b = new UltiBar(1, 1, 0);
    b.onKill(0);
    b.onKill(-5);
    expect(b.v).toBe(0);
    expect(killFill(-1, 0)).toBe(0);
  });
  it('pencere payı taşarsa (inWin > cap) negatif olmaz', () => {
    expect(killFill(5, 99)).toBe(0);
  });
  it('tavan 2,5/oyun sn: 60 sn boyunca saniyede 1000 devirme → en çok 60 × 2,5', () => {
    const b = new UltiBar(1, 1, 0);
    for (let s = 0; s < 60; s++) {
      for (let i = 0; i < 1000; i++) b.onKill(1);
      b.tick(0, 1.0001);
    }
    // taban payı hariç: 60 pencere × 2,5
    expect(b.v - 0.05 * 60 * 1.0001).toBeLessThanOrEqual(60 * 2.5 + 1e-6);
  });
});

describe('dolum: boss', () => {
  it("boss başına 20 tavan; 3 boss = 60; devrilme +15; hepsi 100'de durur", () => {
    const b = new UltiBar(1, 1, 0),
      bosses = [{}, {}, {}];
    for (const x of bosses) for (let i = 0; i < 100; i++) b.onBossHit(x, 0.01); // her biri %100 hasar
    expect(b.v).toBeCloseTo(60);
    b.onBossKill();
    b.onBossKill();
    b.onBossKill();
    expect(b.v).toBe(100);
  });
  it('boss vuruşu kesri sıfır/negatifse dolum yok', () => {
    expect(bossHitFill(0, 0)).toBe(0);
    expect(bossHitFill(-0.2, 0)).toBe(0);
    expect(bossHitFill(1, 25)).toBe(0); // zaten tavanın üstünde
  });
  it('ulti aktifken boss vuruşu ve devrilmesi çubuğu doldurmaz', () => {
    const b = new UltiBar(1, 1, 100);
    b.fire(2);
    expect(b.onBossHit({}, 0.2)).toBe(0);
    expect(b.onBossKill()).toBe(0);
    expect(b.v).toBe(0);
  });
});

describe('boss %8 tavanı', () => {
  it('her persona boss payı ≤ ULTI_BOSS_CAP', () => {
    expect(ULTI_BOSS_CAP).toBe(0.08);
    for (const [id, u] of Object.entries(ULTI.persona)) {
      const f = num(u, 'boss', 0);
      expect(f, id).toBeLessThanOrEqual(ULTI_BOSS_CAP);
      expect(f, id).toBeGreaterThanOrEqual(0);
    }
  });
  it('capBossDamage: tavan dolunca 0, negatif olmaz, maxHp 0 güvenli', () => {
    expect(capBossDamage(0, 0, 10)).toBe(0);
    expect(capBossDamage(1000, 500, 10)).toBe(0);
    expect(capBossDamage(1000, 0, -5)).toBe(0);
    expect(capBossDamage(1000, 0, 1e9)).toBeCloseTo(80);
  });
  it('bossShare: iki ayrı boss ayrı tavan; toplam bossDmg doğru; yeni ulti tavanı sıfırlar', () => {
    const b = new UltiBar(1, 1, 100),
      A = {},
      B = {};
    b.fire(1);
    b.bossShare(A, 1000, 1000);
    b.bossShare(B, 500, 1000);
    expect(b.bossDmg).toBeCloseTo(80 + 40);
    b.tick(2, 0); // ulti biter
    expect(b.v).toBe(0);
    b.v = 100;
    b.fire(1);
    expect(b.bossShare(A, 1000, 1000)).toBeCloseTo(80);
  });
  it('kısa mesaide boss canı ×0,6: tavan küçülen maxHp ile ölçeklenir', () => {
    expect(capBossDamage(600, 0, 1e9)).toBeCloseTo(48);
  });
  it("rastgele: ulti başına boss hasarı hiçbir zaman maxHp × 0,08'i aşmaz", () => {
    const r = lcg(5);
    for (let n = 0; n < 200; n++) {
      const b = new UltiBar(1, 1, 100),
        boss = {},
        maxhp = 100 + r() * 5000;
      b.fire(1);
      let sum = 0;
      for (let i = 0; i < 10; i++) sum += b.bossShare(boss, maxhp, r() * maxhp * 0.1);
      expect(sum).toBeLessThanOrEqual(maxhp * ULTI_BOSS_CAP + 1e-9);
    }
  });
});

describe('donma koşulları (ağır çekim, aktif/pasif)', () => {
  it('aktifken donuk adımlar süreyi ve bitişi ilerletmez; çubuk sıfırda kalır', () => {
    const b = new UltiBar(1, 1, 100);
    b.fire(3);
    for (let i = 0; i < 500; i++) expect(b.tick(0.1, 0.1, true)).toBe(false);
    expect(b.active).toBeCloseTo(3);
    expect(b.v).toBe(0);
    expect(b.shown).toBeCloseTo(1);
  });
  it('bitiş adımı tam bir kez true döner; sonrası false, çubuk 0 ve yeniden dolmaya başlar', () => {
    const b = new UltiBar(1, 1, 100);
    b.fire(1);
    expect(b.tick(0.5, 0)).toBe(false);
    expect(b.tick(0.6, 0)).toBe(true);
    expect(b.tick(0.6, 0)).toBe(false);
    expect(b.v).toBe(0);
    b.tick(0, 10);
    expect(b.v).toBeCloseTo(BAR.base * 10);
  });
  it('aktif değilken donuk adım yine de taban doldurur ve dolu beklemeyi sayar (kasıtlı: saat durunca da dolar)', () => {
    const b = new UltiBar(1, 1, 99.9);
    b.tick(1, 10, true);
    expect(b.v).toBe(100);
    b.tick(2, 2, true);
    expect(b.fullFor).toBeCloseTo(10 + 2); // dolduran adım da sayılır (10 oyun sn) + donuk 2 oyun sn (T9: oyun sn)
  });
  it('dolu beklemesi çubuk düşünce sıfırlanır (ulti sonrası) ve dolu değilken artmaz', () => {
    const b = new UltiBar(1, 1, 100);
    b.tick(5, 5); // oyun sn (T9)
    expect(b.fullFor).toBe(5);
    b.fire(1);
    expect(b.fullFor).toBe(0);
    b.tick(1.5, 0);
    expect(b.fullFor).toBe(0);
  });
  it('fire: dolu değilken false; 99,99 dolu sayılmaz; dur ≥ 0,05', () => {
    const b = new UltiBar(1, 1, 99.99);
    expect(b.ready).toBe(false);
    expect(b.fire(1)).toBe(false);
    expect(b.used).toBe(0);
    b.v = 100;
    expect(b.fire(0)).toBe(true);
    expect(b.dur).toBe(0.05);
    expect(b.active).toBe(0.05);
  });
  it('aktifken add() 0 döner ve çubuğu oynatmaz; hasar yine de rollback günlüğüne yazılır', () => {
    const b = new UltiBar(1, 1, 100);
    b.fire(2);
    expect(b.add(50)).toBe(0);
    expect(b.onHurt(10)).toBe(0);
    expect(b.v).toBe(0);
    expect(b.loss(5)).toBe(10);
  });
});

describe('hasar dolumu', () => {
  it('vuruş tavanı kalıcı çarpandan SONRA uygulanır: İbrahim ×1,5 ile bile en çok 6', () => {
    expect(hurtFill(100, 1.5)).toBe(BAR.hurtCap);
    expect(hurtFill(10, 1.5)).toBeCloseTo(4.5);
  });
  it('sıfır/negatif hasar dolum ve günlük üretmez', () => {
    const b = new UltiBar(1, 1, 0);
    expect(b.onHurt(0)).toBe(0);
    expect(b.onHurt(-3)).toBe(0);
    expect(b.loss(10)).toBe(0);
  });
});

describe('İbrahim rollback sınırları', () => {
  const MIN = num(ultiDef('ibo'), 'healMin', 0.1),
    MAX = num(ultiDef('ibo'), 'healMax', 0.4);
  it('veri: %10–%40 ve pencere 5 sn', () => {
    expect(MIN).toBe(0.1);
    expect(MAX).toBe(0.4);
    expect(num(ultiDef('ibo'), 'window', 0)).toBe(5);
  });
  it('kayıp 0 → alt sınır (%10), kayıp eşiği → eşik, taşan → üst sınır; maxHp ölçeklenir', () => {
    for (const maxHp of [50, 100, 137.5, 1000]) {
      expect(rollbackHeal(0, maxHp, MIN, MAX)).toBeCloseTo(MIN * maxHp);
      expect(rollbackHeal(MIN * maxHp, maxHp, MIN, MAX)).toBeCloseTo(MIN * maxHp);
      expect(rollbackHeal(MAX * maxHp, maxHp, MIN, MAX)).toBeCloseTo(MAX * maxHp);
      expect(rollbackHeal(maxHp * 5, maxHp, MIN, MAX)).toBeCloseTo(MAX * maxHp);
    }
  });
  it('rastgele kayıp: sonuç her zaman [min, max] × maxHp içinde ve kayıpla azalmaz', () => {
    const r = lcg(11);
    let prev = -1;
    const maxHp = 120;
    for (let loss = 0; loss <= 200; loss += 0.5 + r()) {
      const h = rollbackHeal(loss, maxHp, MIN, MAX);
      expect(h).toBeGreaterThanOrEqual(MIN * maxHp - 1e-9);
      expect(h).toBeLessThanOrEqual(MAX * maxHp + 1e-9);
      expect(h).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = h;
    }
  });
  it('kayıp penceresi: tam 5,0 sn önceki vuruş dışarıda, 4,99 sn önceki içeride; 10 sn sonra günlükten silinir', () => {
    const b = new UltiBar();
    b.onHurt(9);
    b.tick(4.99, 0);
    expect(b.loss(5)).toBe(9);
    b.tick(0.01, 0);
    expect(b.loss(5)).toBe(0); // t > rt − sec: tam sınırda dışarıda
    b.tick(10, 0);
    expect(b.loss(30)).toBe(0); // günlük 10 sn'den eskiyi tutmaz
  });
  it('pencere ulti süresince/ağır çekimde de gerçek sn ile akar; ulti sonrası kayıp yeniden başlamaz', () => {
    const b = new UltiBar(1, 1, 100);
    b.onHurt(10);
    b.fire(1.5);
    b.tick(1, 0, true); // ağır çekim: süre donar ama gerçek saat (rt) akar
    expect(b.loss(5)).toBe(10);
    b.tick(4.5, 0, true);
    expect(b.loss(5)).toBe(0);
  });
});

describe('otomatik ulti eşikleri (autoDecide)', () => {
  it('kalabalık: 11 hayır, 12 evet; yakın ≥ 12 sıfır boss/can ile', () => {
    expect(autoDecide('pinar', { ...none, near: ULTI.auto.n - 1 })).toBe(false);
    expect(autoDecide('pinar', { ...none, near: ULTI.auto.n })).toBe(true);
  });
  it('can: tam %35 hayır (< kuralı), %34,99 evet', () => {
    expect(autoDecide('serkan', { ...none, hp: 0.35 })).toBe(false);
    expect(autoDecide('serkan', { ...none, hp: 0.3499 })).toBe(true);
    expect(autoDecide('serkan', { ...none, hp: 0 })).toBe(true);
  });
  it('bekleme: 7,99 hayır, 8 evet', () => {
    expect(autoDecide('mahmut', { ...none, fullFor: 7.99 })).toBe(false);
    expect(autoDecide('mahmut', { ...none, fullFor: 8 })).toBe(true);
  });
  it('boss: tek başına yeter (kalabalık ve can iyi olsa da)', () => {
    expect(autoDecide('mahmut', { ...none, boss: true })).toBe(true);
  });
  it('İbrahim: kayıp 0,19 hayır, 0,2 evet; kalabalık/boss yok sayılır; can ve 8 sn bekleme yine geçerli', () => {
    expect(autoDecide('ibo', { ...none, loss: 0.19 })).toBe(false);
    expect(autoDecide('ibo', { ...none, loss: 0.2 })).toBe(true);
    expect(autoDecide('ibo', { ...none, near: 99, boss: true })).toBe(false);
    expect(autoDecide('ibo', { ...none, hp: 0.1 })).toBe(true);
    expect(autoDecide('ibo', { ...none, fullFor: 8 })).toBe(true);
  });
  it('İbrahim dışında kayıp kuralı işlemez', () => {
    expect(autoDecide('pinar', { ...none, loss: 0.9 })).toBe(false);
  });
  it('tanımı olmayan persona standart kuralla çalışır, patlamaz', () => {
    const id = 'tanimsiz' as never; // B dalgası eklenince gerçek id'ler tanımlı olur
    expect(autoDecide(id, { ...none, near: 12 })).toBe(true);
    expect(autoDecide(id, none)).toBe(false);
  });
});

describe('ulti.json sayı sağlığı', () => {
  it('bar/auto alanları sonlu ve mantıklı', () => {
    for (const v of [...Object.values(ULTI.bar), ...Object.values(ULTI.auto)]) {
      expect(Number.isFinite(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
    }
    expect(ULTI.bar.start).toBeGreaterThanOrEqual(0);
    expect(ULTI.bar.start).toBeLessThan(100);
    expect(ULTI.auto.hp).toBeLessThan(1);
    expect(ULTI.bar.debounce).toBeGreaterThan(0);
  });
  it('her persona: süre > 0, tüm sayı alanları sonlu, oranlar ≤ 1', () => {
    for (const [id, u] of Object.entries(ULTI.persona)) {
      expect(u.dur, id).toBeGreaterThan(0);
      for (const [k, v] of Object.entries(u)) {
        if (typeof v !== 'number') continue;
        expect(Number.isFinite(v), `${id}.${k}`).toBe(true);
        expect(v, `${id}.${k}`).toBeGreaterThanOrEqual(0);
      }
      for (const k of ['dmg', 'boss', 'healMin', 'healMax', 'autoLoss', 'slow', 'bossSlow'])
        if (typeof u[k] === 'number') expect(u[k] as number, `${id}.${k}`).toBeLessThanOrEqual(1);
    }
  });
  it('PACE.ultiFill her iki modda tanımlı ve pozitif', () => {
    expect(PACE.quick.ultiFill).toBeGreaterThan(0);
    expect(PACE.full.ultiFill).toBeGreaterThan(PACE.quick.ultiFill);
  });
});
