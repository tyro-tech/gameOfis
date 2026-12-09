import { describe, expect, it, vi } from 'vitest';
vi.mock('./audio', () => ({ Audio: { sfx: vi.fn() } }));
vi.mock('../platform/screen', () => ({ shakeCss: vi.fn() }));
vi.mock('../platform/haptics', () => ({ Haptic: { heavy: vi.fn(), light: vi.fn() } }));
import { BOSS_ATK } from '../data';
import type { Enemy, GameScene } from '../scenes/GameScene';
import { attacksOf, isLead, validateAttacks } from './boss-attacks';
import { makeLead } from './boss-lead-fx';
import { runAttacks } from './bosses';

/**
 * F2C: boss lider çerçevede bir saldırı (`retinue`, data/boss-attacks.json). Tek yürütücü `bosses.ts runAttacks`
 * uyarıyı (`tele`) verir, sonra `leadBegin` saat kilidi + maiyet/kaçış uygular. Bayrak kapalıyken (`s.lead` null)
 * girdi etkin listede yok: saldırı sayaçları F2B ile aynı.
 */

const PILOT = ['kuyruk', 'can'];

type Fake = Partial<Enemy> & { type: string; x: number; y: number };
const enemy = (o: Fake) => ({ hp: 10, maxhp: 10, spd: 30, dmgMul: 1, dead: false, ...o }) as unknown as Enemy;

/** Saldırı yürütücüsünün okuduğu kadar sahne: oyuncu, düşmanlar, lider durumu. */
function scene(lead: boolean, boss: Enemy, others: Enemy[]) {
  const ev: string[] = [];
  const s = {
    lead: lead ? makeLead('?bosslead=1', 7) : null,
    p: { x: boss.x + 400, y: boss.y },
    en: [boss, ...others],
    bosses: [boss],
    ot: 0,
    quick: true,
    rng: { next: () => 0.5 },
    events: { emit: (k: string) => ev.push(k) },
    enemySay: () => {},
    // diğer saldırılar (tepsi, not yelpazesi, bant) uzun adımlarda ateşlenir: görsel/hasar yan etkisi yok sayılır
    add: { image: () => ({ setDepth: () => ({}) }) },
    ebul: [],
    bands: [],
    full: () => true,
    damagePlayer: () => {},
  } as unknown as GameScene;
  return { s, ev };
}

const boss = (type: string) => enemy({ type, x: 0, y: 0, boss: true, hp: 500, maxhp: 500, spd: 30 } as Fake);
/** 20 sıradan düşman (ED türü `zombie`), boss'tan 10, 20, … px uzakta */
const crowd = () =>
  Array.from({ length: 20 }, (_, i) => enemy({ type: 'zombie', x: 10 * (i + 1), y: 0, spd: 30 }));

describe('F2C boss lider = retinue saldırısı', () => {
  it('pilot: Hayro + Performans Müdürü listenin başında retinue; diğer boss yok', () => {
    for (const b of Object.keys(BOSS_ATK.bosses)) {
      const l = BOSS_ATK.bosses[b];
      expect(l.filter(isLead).length, b).toBe(PILOT.includes(b) ? 1 : 0);
      if (PILOT.includes(b)) expect(isLead(l[0]), b).toBe(true);
    }
  });

  it('bayrak kapalıyken etkin listede yok (F2B listesi), açıkken var', () => {
    for (const b of PILOT) {
      expect(attacksOf(BOSS_ATK, b).some(isLead), b).toBe(false);
      expect(attacksOf(BOSS_ATK, b, BOSS_ATK.v2, true).some(isLead), b).toBe(true);
    }
  });

  it('telegraph kuralı: retinue uyarısı ≥ teleMin tam sayı ms, hasar vermez', () => {
    for (const b of PILOT) {
      const d = BOSS_ATK.bosses[b].find(isLead)!;
      expect(Number.isInteger(d.tele) && d.tele >= BOSS_ATK.rules.teleMin, b).toBe(true);
      expect(d.dmg, b).toBeUndefined();
    }
  });

  it('doğrulayıcı: iki maiyet ya da sonda maiyet reddedilir; maiyet ≥ 2 saldırıya sayılmaz', () => {
    const z = { shape: 'zone' as const, tele: 800, cd: 5, t0: 1, r: 18, ry: 0.7, dmg: 8 };
    const r = { id: 'lead', shape: 'retinue' as const, tele: 600, cd: 1, t0: 0.6 };
    const o = { spd: 50, bosses: ['x'], enemies: [] };
    const v = (l: object[]) =>
      validateAttacks({ rules: BOSS_ATK.rules, v2: false, bosses: { x: l } } as never, o);
    expect(v([r, { ...z, id: 'a' }, { ...z, id: 'b' }])).toEqual([]);
    expect(v([{ ...z, id: 'a' }, { ...z, id: 'b' }, r]).join()).toMatch(/başında değil/);
    expect(v([r, { ...r, id: 'l2' }, { ...z, id: 'a' }, { ...z, id: 'b' }]).join()).toMatch(/en çok 1/);
    expect(v([r, { ...z, id: 'a' }]).join()).toMatch(/en az 2/);
    expect(
      v([
        { ...r, tele: 300 },
        { ...z, id: 'a' },
        { ...z, id: 'b' },
      ]).join(),
    ).toMatch(/uyarı 300/);
  });

  it('bayrak kapalı: runAttacks retinue sayacına dokunmaz, lider olmaz', () => {
    const b = boss('kuyruk'),
      { s } = scene(false, b, crowd());
    for (let i = 0; i < 20; i++) runAttacks(s, b, 0.25);
    expect(b.atk!.t.lead).toBeUndefined();
    expect(b.led).toBeUndefined();
    expect(b.enc).toBeUndefined();
  });

  it('bayrak açık: uyarı süresince bekler, sonra saat kilidi + en yakın n maiyet, kalanlar kaçar', () => {
    for (const type of PILOT) {
      const b = boss(type),
        c = crowd(),
        { s } = scene(true, b, c),
        L = s.lead!,
        tele = BOSS_ATK.bosses[type].find(isLead)!.tele / 1000;
      // uyarı penceresi: tele dolmadan lider yok (uyarı çizilir: sayaç < tele)
      runAttacks(s, b, tele / 2);
      expect(L.run, type).toBeNull();
      expect(b.atk!.t.lead, type).toBeLessThan(tele);
      runAttacks(s, b, tele / 2 + 0.01);
      expect(L.run?.boss, type).toBe(b);
      expect(b.enc!.holds.has('lead'), type).toBe(true);
      expect(b.enc!.trail, type).toEqual(['intro', 'lock', 'retinue', 'fight']);
      const n = L.run!.joined.length;
      expect(n, type).toBeGreaterThanOrEqual(15);
      // en yakın n katılır (boss'a 10, 20, … px), kalanlar kaçar
      expect(L.run!.joined, type).toEqual(c.slice(0, n));
      expect(
        c.slice(n).every((e) => e.lead === 'x'),
        type,
      ).toBe(true);
      expect(
        c.slice(0, n).every((e) => e.lead === 'f'),
        type,
      ).toBe(true);
      // tek sefer: lider sürerken / bittikten sonra yeniden ateşlenmez
      for (let i = 0; i < 40; i++) runAttacks(s, b, 0.25);
      expect(L.n.leads, type).toBe(1);
    }
  });

  it('bir anda tek lider: ikinci pilot boss, ilki sürerken uyarı vermez ve beklemez (sayaç akmaz)', () => {
    const a = boss('kuyruk'),
      b2 = boss('can'),
      { s } = scene(true, a, crowd());
    (s as { bosses: Enemy[] }).bosses.push(b2);
    runAttacks(s, a, 1);
    expect(s.lead!.run?.boss).toBe(a);
    runAttacks(s, b2, 5);
    expect(b2.atk!.t.lead).toBeUndefined();
    expect(b2.led).toBeUndefined();
  });
});
