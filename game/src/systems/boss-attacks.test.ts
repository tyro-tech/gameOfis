import { describe, expect, it } from 'vitest';
import ATK_ from '../data/boss-attacks.json';
import ED_ from '../data/ed.json';
import PERSONA_ from '../data/persona.json';
import BOSSQ_ from '../data/bossq.json';
import {
  attacksOf,
  conePoly,
  damaging,
  delayAtk,
  escapeDist,
  fanAngles,
  inBand,
  inCone,
  initAtk,
  inLine,
  inZone,
  lineRect,
  ringAngles,
  teleS,
  validateAttacks,
  type AtkDef,
  type BossAtkData,
} from './boss-attacks';

const ATK = ATK_ as unknown as BossAtkData;
const ED = ED_ as Record<string, { boss?: number; r: number }>;
const BOSSQ = BOSSQ_ as Record<string, { atk?: Record<string, string> }>;
/** tipik oyuncu hızı: en yavaş persona (kaçılabilirlik için kötü durum) */
const SPD = Math.min(
  ...Object.values(PERSONA_ as Record<string, { spd?: number }>).flatMap((p) => p.spd ?? []),
);
const BOSSES = Object.keys(ED).filter((k) => ED[k].boss);
/** GameScene teması: `hypot(dx, dy × 1,4) < r + 6` */
const REACH = Object.fromEntries(BOSSES.map((b) => [b, ED[b].r + 6]));
const opts = { spd: SPD, bosses: BOSSES, enemies: Object.keys(ED), contactReach: REACH };
const all = Object.entries(ATK.bosses).flatMap(([b, l]) => l.map((d) => ({ b, d })));

describe('boss saldırı verisi (data/boss-attacks.json)', () => {
  it('doğrulayıcı temiz: şema, ≥ 2 saldırı, uyarı tabanı, kaçılabilirlik, çağırma türleri', () => {
    expect(SPD).toBe(50);
    expect(validateAttacks(ATK, opts)).toEqual([]);
  });

  it('her ED boss türünün saldırı listesi var, her boss en az 2 saldırı', () => {
    expect(Object.keys(ATK.bosses).sort()).toEqual([...BOSSES].sort());
    for (const b of BOSSES) expect(ATK.bosses[b].length, b).toBeGreaterThanOrEqual(2);
  });

  it('telegraph kuralı: hasar veren her saldırı ≥ 500 ms tam sayı uyarı verir', () => {
    expect(ATK.rules.teleMin).toBeGreaterThanOrEqual(500);
    for (const { b, d } of all) {
      expect(Number.isInteger(d.tele), `${b}.${d.id}`).toBe(true);
      expect(d.tele, `${b}.${d.id}`).toBeGreaterThanOrEqual(500);
    }
  });

  it('kaçılabilirlik: tipik hız × uyarı ≥ alanın kaçış mesafesi', () => {
    for (const { b, d } of all.filter((x) => damaging(x.d))) {
      const esc = escapeDist(d, ATK.rules.hitR);
      expect(esc, `${b}.${d.id}`).toBeGreaterThan(0);
      expect(SPD * teleS(d), `${b}.${d.id}: ${esc.toFixed(1)} px`).toBeGreaterThanOrEqual(esc);
    }
  });

  it('güdümlü mermi oyuncudan yavaş (kaçarak atlatılır)', () => {
    for (const { b, d } of all.filter((x) => x.d.home))
      expect(Math.hypot(...d.vel![0]), `${b}.${d.id}`).toBeLessThan(SPD);
  });

  it('atılma şeridi gövde temas eriminden dar değil (uyarı alanı = hasar alanı)', () => {
    for (const { b, d } of all.filter((x) => x.d.shape === 'line'))
      expect(d.w! / 2, b).toBeGreaterThanOrEqual(REACH[b]);
  });

  it('balon satırları bossq.json atk havuzunda', () => {
    for (const { b, d } of all.filter((x) => x.d.bark))
      expect(BOSSQ[b]?.atk?.[d.bark!], `${b}.${d.bark}`).toBeTruthy();
  });

  it('v2 saldırıları bayrak kapalıyken etkin listede yok', () => {
    const fake: BossAtkData = {
      ...ATK,
      bosses: { m55: [{ ...ATK.bosses.m55.find((d) => d.id === 'rush')!, v2: true }] },
    };
    expect(attacksOf(fake, 'm55', false).map((d) => d.id)).not.toContain('rush');
    expect(attacksOf(fake, 'm55', true).map((d) => d.id)).toContain('rush');
    expect(ATK.v2).toBe(false); // ADR 0018 §7b: açmadan önce balance:gate --full + telegraph payı
  });

  it('m55 rush canlıda (F2D: balance:gate --full ile açıldı, balance-spec §14)', () => {
    expect(attacksOf(ATK, 'm55').map((d) => d.id)).toEqual(['invites', 'rush']);
  });
});

describe('doğrulayıcı hatalı veriyi yakalar', () => {
  const base: AtkDef = { id: 'a', shape: 'zone', tele: 800, cd: 5, t0: 1, r: 18, ry: 0.7, dmg: 8 };
  const one = (d: Partial<AtkDef>, n = 2): BossAtkData => ({
    rules: ATK.rules,
    v2: false,
    bosses: { x: Array.from({ length: n }, (_, i) => ({ ...base, id: `a${i}`, ...d })) },
  });
  const o = { spd: 50, bosses: ['x'], enemies: [] };
  it('kısa ya da kesirli uyarı', () => {
    expect(validateAttacks(one({ tele: 400 }), o).join()).toMatch(/uyarı 400/);
    expect(validateAttacks(one({ tele: 600.5 }), o).join()).toMatch(/uyarı 600.5/);
  });
  it('kaçılamaz alan', () => {
    expect(validateAttacks(one({ r: 120, ry: 1, tele: 500 }), o).join()).toMatch(/kaçılamaz/);
  });
  it('tek saldırılı boss, eksik alan, bilinmeyen şekil', () => {
    expect(validateAttacks(one({}, 1), o).join()).toMatch(/en az 2/);
    expect(validateAttacks(one({ r: undefined }), o).join()).toMatch(/r eksik/);
    expect(validateAttacks(one({ shape: 'laser' as never }), o).join()).toMatch(/bilinmeyen şekil/);
  });
  it('oyuncudan hızlı güdümlü mermi', () => {
    const d = {
      shape: 'spray' as const,
      vel: [[60, 0]] as [number, number][],
      home: 1.6,
      life: 5,
      spr: ['x'],
    };
    expect(validateAttacks(one(d), o).join()).toMatch(/güdümlü/);
  });
});

describe('geometri: uyarı alanı = vuruş alanı', () => {
  it('koni: uyarı çokgeninin yay noktaları sınırda içeride, biraz dışı vurmaz', () => {
    const [ox, oy, dir, r, arc] = [100, 50, 0.7, 48, 100];
    const pts = conePoly(ox, oy, dir, r, arc);
    expect(pts).toHaveLength(12);
    for (const q of pts.slice(1)) {
      // yay noktası: kutupsal (yarıçap, eksenden açı); f ile ikisi de ölçeklenir (kenar ışınları için açı da sınırda)
      const rr = Math.hypot(q.x - ox, q.y - oy),
        da = Math.atan2(q.y - oy, q.x - ox) - dir,
        at = (f: number) =>
          [ox + Math.cos(dir + da * f) * rr * f, oy + Math.sin(dir + da * f) * rr * f] as const;
      expect(rr).toBeCloseTo(r, 9);
      expect(inCone(...at(0.999), ox, oy, dir, r, arc)).toBe(true);
      expect(inCone(...at(1.01), ox, oy, dir, r, arc)).toBe(false);
    }
    // yayın hemen dışındaki açı (yarım açı + 2°) vurmaz
    const a = dir + (arc / 2 + 2) * (Math.PI / 180);
    expect(inCone(ox + Math.cos(a) * 20, oy + Math.sin(a) * 20, ox, oy, dir, r, arc)).toBe(false);
  });

  it('elips alan: çizilen elipsin (r, r × ry) sınırı', () => {
    for (const a of ringAngles(16)) {
      const at = (f: number) => [10 + Math.cos(a) * 18 * f, 20 + Math.sin(a) * 18 * 0.7 * f] as const;
      expect(inZone(...at(0.999), 10, 20, 18, 0.7)).toBe(true);
      expect(inZone(...at(1.01), 10, 20, 18, 0.7)).toBe(false);
    }
  });

  it('atılma şeridi: uyarı dikdörtgeninin köşeleri sınırda', () => {
    const [ux, uy] = [0.6, 0.8],
      pts = lineRect(0, 0, ux, uy, 74, 40);
    const mid = { x: (pts[0].x + pts[2].x) / 2, y: (pts[0].y + pts[2].y) / 2 };
    for (const q of pts) {
      const at = (f: number) => [mid.x + (q.x - mid.x) * f, mid.y + (q.y - mid.y) * f] as const;
      expect(inLine(...at(0.999), 0, 0, ux, uy, 74, 40)).toBe(true);
      expect(inLine(...at(1.02), 0, 0, ux, uy, 74, 40)).toBe(false);
    }
  });

  it('bant: genişliğin yarısı', () => {
    expect(inBand(119.9, 100, 40)).toBe(true);
    expect(inBand(120.1, 100, 40)).toBe(false);
  });

  it('yelpaze açıları eski kodla bit bit aynı (a0 + k × spread)', () => {
    const a0 = 1.234;
    expect(fanAngles(a0, 3, 0.3)).toEqual([-1, 0, 1].map((k) => a0 + k * 0.3));
    expect(fanAngles(a0, 5, 0.22)).toEqual([-2, -1, 0, 1, 2].map((k) => a0 + k * 0.22));
    expect(ringAngles(12)).toEqual(Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2));
  });

  it('kaçış mesafesi: koni iç teğet çemberi, elips kısa ekseni, şerit yarısı', () => {
    const cone = { shape: 'cone', r: 48, arc: 100 } as AtkDef;
    const s = Math.sin((50 * Math.PI) / 180);
    expect(escapeDist(cone, 7)).toBeCloseTo((48 * s) / (1 + s), 6);
    expect(escapeDist({ shape: 'cone', r: 40, arc: 200 } as AtkDef, 7)).toBe(20);
    expect(escapeDist({ shape: 'zone', r: 18, ry: 0.7 } as AtkDef, 7)).toBeCloseTo(12.6, 6);
    expect(escapeDist({ shape: 'band', w: 40 } as AtkDef, 7)).toBe(20);
    expect(escapeDist({ shape: 'fan' } as AtkDef, 7)).toBe(7);
  });
});

describe('saldırı durumu', () => {
  it('doğumda t0; lazy sayaç boş, Hale ertelemesi yalnız başlamışlara (noDelay hariç)', () => {
    const defs = attacksOf(ATK, 'kuyruk');
    const st = initAtk(defs);
    expect(st.t).toEqual({ tray: 3 });
    st.t.ladle = -0.5;
    delayAtk(st, defs, 1);
    expect(st.t).toEqual({ tray: 4, ladle: -0.5 });
    const gm = initAtk(attacksOf(ATK, 'gm'));
    expect(gm.t).toEqual({ yalaka: 4, mail: 3, dash: 3 });
  });
});
