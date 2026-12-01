import { describe, expect, it } from 'vitest';
import { ULTI } from '../data';
import { PACE } from './meta';
import {
  UltiBar,
  autoDecide,
  bossHitFill,
  capBossDamage,
  hasUlti,
  hurtFill,
  killFill,
  rollbackHeal,
  ultiText,
} from './ulti';

const base = { near: 0, boss: false, hp: 1, fullFor: 0, loss: 0 };

describe('ulti çubuğu', () => {
  it("20 ile başlar, taban 0,05/oyun sn, 100'de durur", () => {
    const b = new UltiBar();
    expect(b.v).toBe(20);
    b.tick(1, 100);
    expect(b.v).toBeCloseTo(25);
    b.tick(1, 10000);
    expect(b.v).toBe(100);
    expect(b.ready).toBe(true);
  });
  it('PACE.ultiFill: kısa 1,0 · tam 1,45; çarpan dolumu ölçekler', () => {
    expect(PACE.quick.ultiFill).toBe(1);
    expect(PACE.full.ultiFill).toBe(1.45);
    const b = new UltiBar(PACE.full.ultiFill, 1, 0);
    b.tick(1, 100);
    expect(b.v).toBeCloseTo(5 * 1.45);
  });
  it('devirme xp ile tartılır, 1 oyun sn penceresinde en çok 2,5', () => {
    expect(killFill(4, 0)).toBeCloseTo(0.4);
    expect(killFill(4, 2.3)).toBeCloseTo(0.2);
    expect(killFill(4, 2.5)).toBe(0);
    const b = new UltiBar(1, 1, 0);
    for (let i = 0; i < 50; i++) b.onKill(1); // aynı oyun anında 50 devirme
    expect(b.v).toBeCloseTo(2.5);
    b.tick(0, 1.01); // pencere kaydı: yeni pay gelir (taban 0,05 × 1,01 dahil)
    b.onKill(1);
    expect(b.v).toBeCloseTo(2.5 + 0.0505 + 0.1);
  });
  it('boss vuruşu %1 başına 0,5, boss başına en çok 20; devrilince +15', () => {
    expect(bossHitFill(0.1, 0)).toBeCloseTo(5);
    expect(bossHitFill(0.5, 18)).toBeCloseTo(2);
    const b = new UltiBar(1, 1, 0),
      boss = {};
    b.onBossHit(boss, 0.3);
    b.onBossHit(boss, 0.3);
    expect(b.v).toBeCloseTo(20);
    b.onBossHit({}, 0.02); // başka boss: kendi tavanı
    expect(b.v).toBeCloseTo(21);
    b.onBossKill();
    expect(b.v).toBeCloseTo(36);
  });
  it('hasar alma 0,3/can, vuruş başına en çok 6; İbrahim ×1,5', () => {
    expect(hurtFill(10)).toBeCloseTo(3);
    expect(hurtFill(40)).toBe(6);
    expect(hurtFill(10, 1.5)).toBeCloseTo(4.5);
    expect(ULTI.persona.ibo?.hurtFill).toBe(1.5);
  });
  it('aktifken dolmaz, süre bitince 0; gösterilen doluluk kalan süre', () => {
    const b = new UltiBar(1, 1, 100);
    expect(b.fire(4)).toBe(true);
    expect(b.fire(4)).toBe(false);
    b.onKill(10);
    b.onBossKill();
    expect(b.v).toBe(0);
    b.tick(1, 100);
    expect(b.shown).toBeCloseTo(0.75);
    expect(b.tick(1, 0, true)).toBe(false); // ağır çekimde süre donar
    expect(b.active).toBeCloseTo(3);
    expect(b.tick(3.01, 0)).toBe(true);
    expect(b.v).toBe(0);
    expect(b.used).toBe(1);
  });
  it('dolu bekleme süresi sayılır, dolu değilse sıfırlanır', () => {
    const b = new UltiBar(1, 1, 100);
    b.tick(2, 0);
    b.tick(3, 0);
    expect(b.fullFor).toBeCloseTo(5);
  });
});

describe('boss tavanı ve rollback', () => {
  it("boss'a ulti başına toplam en çok maxHp × %8", () => {
    expect(capBossDamage(1000, 0, 40)).toBe(40);
    expect(capBossDamage(1000, 60, 40)).toBe(20);
    expect(capBossDamage(1000, 80, 40)).toBe(0);
    const b = new UltiBar(1, 1, 100),
      boss = {};
    b.fire(1);
    expect(b.bossShare(boss, 1000, 70)).toBe(70);
    expect(b.bossShare(boss, 1000, 70)).toBe(10);
    expect(b.bossDmg).toBe(80);
    b.v = 100;
    b.active = 0;
    b.fire(1); // yeni ulti: tavan baştan
    expect(b.bossShare(boss, 1000, 50)).toBe(50);
  });
  it('rollback: son 5 sn kaybı, [%10, %40] maxHp', () => {
    expect(rollbackHeal(5, 100, 0.1, 0.4)).toBe(10);
    expect(rollbackHeal(25, 100, 0.1, 0.4)).toBe(25);
    expect(rollbackHeal(90, 100, 0.1, 0.4)).toBe(40);
    const b = new UltiBar();
    b.onHurt(10);
    b.tick(3, 0);
    b.onHurt(7);
    b.tick(3, 0);
    expect(b.loss(5)).toBe(7); // ilk vuruş 6 sn önceydi
  });
});

describe('otomatik ulti', () => {
  it('kalabalık, boss, düşük can ya da 8 sn bekleme', () => {
    expect(autoDecide('pinar', base)).toBe(false);
    expect(autoDecide('pinar', { ...base, near: 12 })).toBe(true);
    expect(autoDecide('serkan', { ...base, boss: true })).toBe(true);
    expect(autoDecide('mahmut', { ...base, hp: 0.3 })).toBe(true);
    expect(autoDecide('pinar', { ...base, fullFor: 8 })).toBe(true);
  });
  it('İbrahim: kalabalık/boss değil, son 5 sn kaybı ≥ %20', () => {
    expect(autoDecide('ibo', { ...base, near: 30, boss: true })).toBe(false);
    expect(autoDecide('ibo', { ...base, loss: 0.2 })).toBe(true);
    expect(autoDecide('ibo', { ...base, hp: 0.2 })).toBe(true);
  });
});

describe('metin onayı', () => {
  it('A dalgası 4 persona tanımlı, B dalgası henüz yok', () => {
    for (const id of ['pinar', 'mahmut', 'ibo', 'serkan'] as const) expect(hasUlti(id)).toBe(true);
    for (const id of ['hale', 'timur', 'nuri'] as const) expect(hasUlti(id)).toBe(false);
  });
  it('repoda onaysız metin yok: yalnız sayılar + nötr sistem metni', () => {
    expect(ULTI.approved).toBe(false); // Cenk onayı gelince metin eklenir ve true (game/CLAUDE.md)
    for (const u of Object.values(ULTI.persona)) {
      expect(u.name).toBeUndefined();
      expect(u.say).toBeUndefined();
      expect(u.ready).toBeUndefined();
    }
    expect(ultiText('pinar')).toMatchObject({ name: 'ULTİ', say: [], ready: [], approved: false });
  });
  it('onay bayrağı: true + metin varsa metin, persona approved: false tek tek kapatır', () => {
    const def = { ...ULTI.persona.pinar!, name: 'Ad', say: ['a'], ready: ['b'] },
      data = { ...ULTI, approved: true, persona: { pinar: def, serkan: { ...def, approved: false } } };
    expect(ultiText('pinar', data)).toMatchObject({ name: 'Ad', say: ['a'], ready: ['b'], approved: true });
    expect(ultiText('serkan', data).approved).toBe(false);
    expect(ultiText('pinar', { ...data, approved: false }).name).toBe('ULTİ');
  });
  it('satır uzunlukları: ad ≤ 18, balon ≤ 40 karakter', () => {
    for (const u of Object.values(ULTI.persona)) {
      expect((u.name ?? '').length).toBeLessThanOrEqual(18);
      for (const t of [...(u.say ?? []), ...(u.ready ?? [])]) expect(t.length).toBeLessThanOrEqual(40);
    }
  });
});
