import { describe, expect, it } from 'vitest';
import { ULTI } from '../data';
import { PACE } from './meta';
import { plain } from './markup';
import {
  BAR,
  UltiBar,
  allyPick,
  autoDecide,
  bossDelay,
  bossHitFill,
  capBossDamage,
  decoyPts,
  hasUlti,
  hurtFill,
  killFill,
  markBonus,
  nearestFirst,
  nearestPt,
  pickFresh,
  rollbackHeal,
  timurSlow,
  ultiText,
  windFront,
  windTouches,
} from './ulti';

const base = { near: 0, boss: false, hp: 1, fullFor: 0, loss: 0 };

describe('ulti çubuğu', () => {
  it("20 ile başlar, taban BAR.base/oyun sn (Faz A 0,15), 100'de durur", () => {
    const b = new UltiBar();
    expect(b.v).toBe(20);
    b.tick(1, 100);
    expect(b.v).toBeCloseTo(20 + BAR.base * 100);
    b.tick(1, 10000);
    expect(b.v).toBe(100);
    expect(b.ready).toBe(true);
  });
  it('PACE.ultiFill: kısa 1,15 · tam 1,45; çarpan dolumu ölçekler', () => {
    expect(PACE.quick.ultiFill).toBe(1.15);
    expect(PACE.full.ultiFill).toBe(1.45);
    const b = new UltiBar(PACE.full.ultiFill, 1, 0);
    b.tick(1, 100);
    expect(b.v).toBeCloseTo(BAR.base * 100 * 1.45);
  });
  it('devirme xp ile tartılır, 1 oyun sn penceresinde en çok BAR.killCap (Faz A 1,5)', () => {
    expect(killFill(4, 0)).toBeCloseTo(0.4);
    expect(killFill(4, BAR.killCap - 0.2)).toBeCloseTo(0.2);
    expect(killFill(4, BAR.killCap)).toBe(0);
    const b = new UltiBar(1, 1, 0);
    for (let i = 0; i < 50; i++) b.onKill(1); // aynı oyun anında 50 devirme
    expect(b.v).toBeCloseTo(BAR.killCap);
    b.tick(0, 1.01); // pencere kaydı: yeni pay gelir (taban × 1,01 dahil)
    b.onKill(1);
    expect(b.v).toBeCloseTo(BAR.killCap + BAR.base * 1.01 + 0.1);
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
  it('bitiş kancası sırasında (muted) dolmaz', () => {
    const b = new UltiBar(1, 1, 100);
    b.fire(0.1);
    expect(b.tick(0.2, 0)).toBe(true);
    b.muted = true;
    expect(b.onKill(10)).toBe(0);
    expect(b.onBossKill()).toBe(0);
    b.muted = false;
    expect(b.onBossKill()).toBeCloseTo(15);
  });
  it('sürekli temas: saniye başına en çok 6 (adım başı çağrıda da)', () => {
    const b = new UltiBar(1, 1, 0);
    for (let i = 0; i < 60; i++) {
      b.onTouch(2); // 60 adımda 120 can: tavansız 36 olurdu
      b.tick(1 / 60, 0);
    }
    expect(b.v).toBeLessThanOrEqual(6 + 1e-9);
    expect(b.v).toBeGreaterThan(5.9);
    for (let i = 0; i < 60; i++) {
      b.onTouch(2);
      b.tick(1 / 60, 0);
    }
    expect(b.v).toBeLessThanOrEqual(12 + 1e-9);
    expect(b.loss(5)).toBeCloseTo(240); // rollback penceresi tam hasarı görür
  });
  it('dolu bekleme oyun saniyesiyle sayılır (8 oyun sn kuralı), dolu değilse sıfırlanır', () => {
    const b = new UltiBar(1, 1, 100);
    b.tick(2, 6); // kısa mesai: 2 gerçek sn = 6 oyun sn
    expect(b.fullFor).toBeCloseTo(6);
    b.tick(1, 3);
    expect(b.fullFor).toBeCloseTo(9);
    expect(autoDecide('pinar', { ...base, fullFor: b.fullFor })).toBe(true);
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

describe('otomatik ulti: B dalgası istisnaları', () => {
  it('Hale: görüşte ≥ 10 bildirim (kalabalık/boss değil; Bedo B ölçümü §8)', () => {
    expect(autoDecide('hale', { ...base, near: 30, boss: true })).toBe(false);
    expect(autoDecide('hale', { ...base, notify: 9 })).toBe(false);
    expect(autoDecide('hale', { ...base, notify: 10 })).toBe(true);
    expect(autoDecide('hale', { ...base, hp: 0.2 })).toBe(true);
  });
  it('Erhan: ≥ 6 düşman mermisi ya da standart', () => {
    expect(autoDecide('erhan', { ...base, bullets: 5 })).toBe(false);
    expect(autoDecide('erhan', { ...base, bullets: 6 })).toBe(true);
    expect(autoDecide('erhan', { ...base, near: 12 })).toBe(true);
  });
  it('Nuri: r px içinde ≥ 8 düşman', () => {
    expect(autoDecide('nuri', { ...base, near: 30, boss: true, nearR: 7 })).toBe(false);
    expect(autoDecide('nuri', { ...base, nearR: 8 })).toBe(true);
  });
  it('Timur: yürürken hiç basmaz, dururken standart', () => {
    expect(autoDecide('timur', { ...base, near: 20, hp: 0.1, moving: true })).toBe(false);
    expect(autoDecide('timur', { ...base, near: 12, moving: false })).toBe(true);
  });
  it('Hüseyin, Mehmet: standart', () => {
    expect(autoDecide('huseyin', { ...base, near: 12 })).toBe(true);
    expect(autoDecide('mehmet', { ...base, boss: true })).toBe(true);
    expect(autoDecide('mehmet', base)).toBe(false);
  });
});

describe('B dalgası saf yardımcılar', () => {
  it('nearestFirst: en yakından en çok n, girdi değişmez', () => {
    const L = [
      { x: 30, y: 0, id: 'c' },
      { x: 10, y: 0, id: 'a' },
      { x: 20, y: 0, id: 'b' },
    ];
    expect(nearestFirst(L, 0, 0, 2).map((e) => e.id)).toEqual(['a', 'b']);
    expect(nearestFirst(L, 0, 0, 0)).toEqual([]);
    expect(nearestFirst([], 0, 0, 5)).toEqual([]);
    expect(L[0].id).toBe('c');
  });
  it('Mehmet: kopyalar kenarı 60 px eşkenar üçgen, merkez başlangıç noktası', () => {
    const P = decoyPts(100, 50, 60);
    expect(P).toHaveLength(3);
    const d = (a: (typeof P)[0], b: (typeof P)[0]) => Math.hypot(a.x - b.x, a.y - b.y);
    expect(d(P[0], P[1])).toBeCloseTo(60);
    expect(d(P[1], P[2])).toBeCloseTo(60);
    expect((P[0].x + P[1].x + P[2].x) / 3).toBeCloseTo(100);
    expect((P[0].y + P[1].y + P[2].y) / 3).toBeCloseTo(50);
    expect(nearestPt(P, 100, -100)).toBe(P[0]); // üst köşe
    expect(nearestPt([], 0, 0)).toBeNull();
  });
  it('Nuri: en yüksek maxHp, boss/halka/kıdemli/ölü geçmez', () => {
    const c = [
      { x: 0, y: 0, type: 'zombie', maxhp: 10, boss: false },
      { x: 0, y: 0, type: 'kidemli', maxhp: 90, boss: false },
      { x: 0, y: 0, type: 'gm', maxhp: 1400, boss: true },
      { x: 0, y: 0, type: 'kseg', maxhp: 55, boss: true, seg: true },
      { x: 0, y: 0, type: 'cal', maxhp: 40, boss: false },
      { x: 0, y: 0, type: 'torpilli', maxhp: 30, boss: false, dead: true },
      { x: 0, y: 0, type: 'mail', maxhp: 9, boss: false },
    ];
    expect(allyPick(c, 2, ['kidemli']).map((e) => e.type)).toEqual(['cal', 'zombie']);
    expect(allyPick(c, 12, ['kidemli'])).toHaveLength(3);
    expect(ULTI.persona.nuri!.ban).toEqual(['kidemli']);
  });
  it('Timur: dururken dünya ×0,1 / boss ×0,4, yürürken ×0,6 / ×0,8', () => {
    const u = ULTI.persona.timur;
    expect(timurSlow(0, u)).toEqual({ e: 0.1, b: 0.4, still: true });
    expect(timurSlow(4.9, u).still).toBe(true);
    expect(timurSlow(5, u)).toEqual({ e: 0.6, b: 0.8, still: false });
  });
  it('UltiBar.cut: erken bitirir, bir sonraki tick bitişi bildirir', () => {
    const b = new UltiBar(1, 1, 100);
    b.cut(); // aktif değilken etkisiz
    expect(b.ready).toBe(true);
    b.fire(5);
    b.cut();
    expect(b.tick(0.05, 0)).toBe(true);
    expect(b.active).toBe(0);
    expect(b.v).toBe(0);
  });
  it('Erhan: süpürme arkadan öne, yanal ±R; ön çizgi geçtiği yeri siler', () => {
    expect(windFront(0, 1, 200)).toBe(-200);
    expect(windFront(0.5, 1, 200)).toBe(0);
    expect(windFront(2, 1, 200)).toBe(200);
    const w = { x: 0, y: 0, dx: 1, dy: 0, R: 200 };
    expect(windTouches({ x: 50, y: 0 }, w, 0)).toBe(false); // henüz önde
    expect(windTouches({ x: 50, y: 0 }, w, 60)).toBe(true);
    expect(windTouches({ x: -150, y: 100 }, w, 0)).toBe(true);
    expect(windTouches({ x: -150, y: 250 }, w, 0)).toBe(false); // yanda, ekran dışı
    expect(windTouches({ x: -260, y: 0 }, w, 200)).toBe(false); // arkada, ekran dışı
  });
  it('Hale: boss sayaçları ertelenir, başlamamış ve kepçe/porsiyon dokunulmaz', () => {
    // GM: çağırma 2, mail 0,5, atılma 1; halka (lazy) henüz başlamadı
    const gm = {
      type: 'gm',
      atk: { t: { yalaka: 2, mail: 0.5, dash: 1 } as Record<string, number>, zone: {} },
    };
    bossDelay(gm, 1);
    expect(gm.atk.t).toEqual({ yalaka: 3, mail: 1.5, dash: 2 });
    const hy = {
      type: 'kuyruk',
      atk: { t: { ladle: -1, portion: 2, tray: 0.5 } as Record<string, number>, zone: {} },
    };
    bossDelay(hy, 1);
    expect(hy.atk.t).toEqual({ ladle: -1, portion: 2, tray: 1.5 });
    bossDelay({ type: 'gm' }, 1); // durum yoksa sessiz
  });
  it('Hüseyin: işaret süresince +%25, sonra 0', () => {
    expect(markBonus(undefined, 10, 0.25)).toBe(0);
    expect(markBonus(15, 10, 0.25)).toBe(0.25);
    expect(markBonus(10, 10, 0.25)).toBe(0);
    expect(ULTI.persona.huseyin!.mark).toBe(0.25);
  });
  it("boss'a etki tablodaki tavanlar içinde (%8 genel tavanın altında)", () => {
    for (const id of ['huseyin', 'erhan', 'mehmet'] as const)
      expect(ULTI.persona[id]!.boss as number).toBeLessThanOrEqual(ULTI.bar.bossDmgCap);
  });
});

describe('metin onayı', () => {
  it('on persona tanımlı (A + B dalgası), her birinin süresi var', () => {
    for (const id of [
      'pinar',
      'mahmut',
      'ibo',
      'serkan',
      'hale',
      'huseyin',
      'erhan',
      'mehmet',
      'timur',
      'nuri',
    ] as const) {
      expect(hasUlti(id)).toBe(true);
      expect(ULTI.persona[id]!.dur).toBeGreaterThan(0);
    }
  });
  it('metin onaylı (Cenk 2026-12-01): her personada ad, açıklama, replik ve hazır balonu; onaysızsa nötr', () => {
    if (!ULTI.approved) {
      expect(ultiText('pinar')).toMatchObject({ name: 'ULTİ', say: [], ready: [], approved: false });
      return;
    }
    for (const u of Object.values(ULTI.persona)) {
      expect(u.name).toBeTruthy();
      expect(u.desc).toBeTruthy();
      expect(u.say?.length).toBeGreaterThan(0);
      expect(u.ready?.length).toBeGreaterThan(0);
    }
    expect(ultiText('pinar')).toMatchObject({ name: 'Mesai Dışı', approved: true });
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
      for (const t of [...(u.say ?? []), ...(u.ready ?? [])]) expect(plain(t).length).toBeLessThanOrEqual(40); // işaretler sayılmaz
    }
  });
});

describe('pickFresh (ulti repliği tekrar önleme)', () => {
  const L = ['a', 'b', 'c'];
  it('yakın zamanda söyleneni seçmez', () => {
    for (const r of [0, 0.4, 0.99]) expect(pickFresh(L, ['a'], r)).not.toBe('a');
    expect(pickFresh(L, ['a', 'b'], 0.5)).toBe('c');
  });
  it('hepsi söylendiyse yalnız en sonuncuyu dışlar; tek satırda o satır; boşta null', () => {
    for (const r of [0, 0.5, 0.99]) expect(pickFresh(L, ['b', 'c', 'a'], r)).not.toBe('a');
    expect(pickFresh(['x'], ['x'], 0.3)).toBe('x');
    expect(pickFresh([], [], 0.3)).toBeNull();
  });
  it('art arda 50 seçimde aynı satır iki kez üst üste gelmez', () => {
    let last: string[] = [];
    let prev = '';
    for (let i = 0; i < 50; i++) {
      const t = pickFresh(L, last, (i * 0.37) % 1)!;
      expect(t).not.toBe(prev);
      prev = t;
      last = [t];
    }
  });
});
