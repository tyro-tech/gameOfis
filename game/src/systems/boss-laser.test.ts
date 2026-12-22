import { hintText } from './hints';
import { describe, expect, it } from 'vitest';
import ATK_ from '../data/boss-attacks.json';
import ED_ from '../data/ed.json';
import PERSONA_ from '../data/persona.json';
import {
  attacksOf,
  beamPhase,
  beamStep,
  escapeDist,
  inLaser,
  laserRect,
  teleS,
  turnToward,
  validateAttacks,
  type AtkDef,
  type BeamState,
  type BossAtkData,
} from './boss-attacks';
import { BEDO_EYES, BEDO_PIVOT } from '../art/bedo-art';
import { BEDO_EYE, beamTicks, eyeRow, eyeSlits, scanAt } from './boss-laser-art';
import { spritePoint } from './boss-tell-art';

const ATK = ATK_ as unknown as BossAtkData;
const ED = ED_ as Record<string, { boss?: number; r: number }>;
const SPD = Math.min(
  ...Object.values(PERSONA_ as Record<string, { spd?: number }>).flatMap((p) => p.spd ?? []),
);
const LASER = ATK.bosses.bedo.find((d) => d.shape === 'laser')!;
/** sabit adım (systems/loop.ts) */
const DT = 1 / 60;

/** Işını `sec` sn boyunca oyuncu sabit dururken yürüt; ilk isabetin zamanı (yoksa null). */
function run(d: AtkDef, px: number, py: number, sec: number, b: BeamState = { a: 0, t: 0 }) {
  let hitAt: number | null = null,
    hits = 0;
  for (let i = 0; i < Math.round(sec / DT); i++) {
    const r = beamStep(b, d, DT, 0, 0, px, py);
    if (r.hit) {
      hits++;
      hitAt ??= b.t;
    }
  }
  return { hitAt, hits, b };
}

describe('T27 BEDO göz lazeri: veri', () => {
  it('Bedo listesinde, v2 değil (Cenk kararı: canlı), lider girdisinden hemen sonra', () => {
    expect(LASER).toBeTruthy();
    expect(LASER.v2).toBeUndefined();
    expect(ATK.bosses.bedo.map((d) => d.id).slice(0, 2)).toEqual(['lead', 'laser']);
    expect(attacksOf(ATK, 'bedo', false).some((d) => d.id === 'laser')).toBe(true);
  });
  it('değerler veride: uyarı 0,8–1 sn, ışın, genişlik, boy, dönüş, hasar, bekleme', () => {
    expect(LASER.tele).toBeGreaterThanOrEqual(800);
    expect(LASER.tele).toBeLessThanOrEqual(1000);
    for (const k of ['beam', 'w', 'len', 'turn', 'dmg', 'cd', 't0'] as const)
      expect(LASER[k]).toBeGreaterThan(0);
  });
  it('ipucu bedoLaser (T27c, CEO onaylı 2026-12-18), ses yok', () => {
    expect(LASER.tip).toBe('bedoLaser');
    expect(hintText('bedoLaser')).toBe('Konumunuz kaydedildi. Hattan yana çık.');
    expect(LASER.fx?.sfx).toBeUndefined();
  });
  it('doğrulayıcı temiz; kaçılabilir (uyarıda w/2, ışında uç hızı < oyuncu)', () => {
    const bosses = Object.keys(ED).filter((k) => ED[k].boss);
    expect(validateAttacks(ATK, { spd: SPD, bosses, enemies: Object.keys(ED) })).toEqual([]);
    expect(escapeDist(LASER, ATK.rules.hitR)).toBe(LASER.w! / 2);
    expect(SPD * teleS(LASER)).toBeGreaterThan(escapeDist(LASER, ATK.rules.hitR));
    expect(LASER.turn! * LASER.len!).toBeLessThan(SPD);
  });
  it('doğrulayıcı hızlı dönen ve eksik lazeri yakalar', () => {
    const one = (d: Partial<AtkDef>): BossAtkData => ({
      rules: ATK.rules,
      v2: false,
      bosses: { x: [LASER, { ...LASER, id: 'l2', ...d }] },
    });
    const o = { spd: 50, bosses: ['x'], enemies: [] };
    expect(validateAttacks(one({ turn: 1 }), o).join()).toMatch(/hızlı döner/);
    expect(validateAttacks(one({ len: undefined }), o).join()).toMatch(/len eksik/);
    expect(validateAttacks(one({ beam: 0 }), o).join()).toMatch(/geçersiz/);
  });
});

describe('T27 lazer geometrisi', () => {
  const d = LASER,
    L = d.len!,
    W = d.w!;
  it('hat dikdörtgeni ayaktan yöne, uzunluk len, genişlik w', () => {
    const r = laserRect(10, 20, 0, L, W);
    expect(r[0].x).toBe(10);
    expect([r[0].y, r[3].y].sort((m, n) => m - n)).toEqual([20 - W / 2, 20 + W / 2]);
    expect(r[2].x).toBeCloseTo(10 + L);
    const v = laserRect(0, 0, Math.PI / 2, L, W);
    expect(v[2].y).toBeCloseTo(L);
  });
  it('isabet: hattın içi evet, kenar dışı ve uç ötesi hayır, geri yön hayır', () => {
    expect(inLaser(80, 0, 0, 0, 0, L, W)).toBe(true);
    expect(inLaser(80, W / 2 - 0.5, 0, 0, 0, L, W)).toBe(true);
    expect(inLaser(80, W / 2 + 1, 0, 0, 0, L, W)).toBe(false);
    expect(inLaser(L + 2, 0, 0, 0, 0, L, W)).toBe(false);
    expect(inLaser(-10, 0, 0, 0, 0, L, W)).toBe(false);
    // çapraz
    const a = Math.PI / 4;
    expect(inLaser(Math.cos(a) * 60, Math.sin(a) * 60, 0, 0, a, L, W)).toBe(true);
    expect(inLaser(60, 0, 0, 0, a, L, W)).toBe(false);
  });
  it('dönüş adımı en çok max, kısa yoldan (±π sarar), NaN güvenli', () => {
    expect(turnToward(0, 1, 0.1)).toBeCloseTo(0.1);
    expect(turnToward(0, -1, 0.1)).toBeCloseTo(-0.1);
    expect(turnToward(0, 0.05, 0.1)).toBeCloseTo(0.05);
    expect(turnToward(3, -3, 0.1)).toBeCloseTo(3.1); // π'den geçen kısa yol
    expect(turnToward(1, NaN, 0.1)).toBe(1);
    expect(turnToward(1, 2, 0)).toBe(1);
  });
});

describe('T27 lazer zamanlaması', () => {
  const d = LASER,
    T = teleS(d);
  it('evreler: uyarı → ışın → bitti', () => {
    expect(beamPhase(0, d)).toBe('tell');
    expect(beamPhase(T - 0.01, d)).toBe('tell');
    expect(beamPhase(T + 0.01, d)).toBe('beam');
    expect(beamPhase(T + d.beam! + 0.01, d)).toBe('done');
  });
  it('uyarı dolmadan hasar yok (oyuncu hattın tam ortasında)', () => {
    const { hitAt, hits } = run(d, 60, 0, T + d.beam! + 0.5);
    expect(hits).toBe(1);
    expect(hitAt!).toBeGreaterThanOrEqual(T);
    const early = run(d, 60, 0, T - DT);
    expect(early.hits).toBe(0);
  });
  it('hattın dışındaki oyuncu (uyarıda kaçmış) vurulmaz; ışın ona yetişemez', () => {
    // uyarıda w/2 + 6 px yana çıkmış: ışının dönüşü ışın süresinde onu yakalamaz mı? turn × beam × r < sapma
    const side = d.w! / 2 + 24;
    const { hits } = run(d, 100, side, T + d.beam! + 0.5);
    expect(hits).toBe(0);
  });
  it('ışın oyuncuya döner ama en çok turn rad/sn; uyarıda yön kilitli', () => {
    const b: BeamState = { a: 0, t: 0 };
    run(d, 0, 100, T - DT, b); // uyarı boyunca oyuncu 90°'de: yön değişmez
    expect(b.a).toBe(0);
    run(d, 0, 100, 0.5, b);
    expect(b.a).toBeGreaterThan(0);
    expect(b.a).toBeLessThanOrEqual(d.turn! * 0.5 + 1e-9);
  });
  it('tek vuruş: ışın boyunca içerde kalsa da bir kez', () => {
    expect(run(d, 30, 0, 5).hits).toBe(1);
  });
  it('bozuk dt (NaN, negatif) zamanı ilerletmez, hata atmaz', () => {
    const b: BeamState = { a: 0, t: 0 };
    beamStep(b, d, NaN, 0, 0, 10, 0);
    beamStep(b, d, -1, 0, 0, 10, 0);
    expect(b.t).toBe(0);
  });
});

describe('T27 göz noktası (sprite ölçülü)', () => {
  it('kare adından göz satırı: yürüyüşte 1 px iniş, sakin = öfkeli', () => {
    expect(eyeRow('bedo_0')).toBe(14);
    expect(eyeRow('bedo_1')).toBe(13);
    expect(eyeRow('bedoA_2')).toBe(13);
    expect(eyeRow('bedoA_3')).toBe(14);
    expect(eyeRow(undefined)).toBe(BEDO_EYE.rows[0]);
    expect(eyeRow('bedo_9')).toBe(BEDO_EYE.rows[0]);
  });
  it('aynalı karede göz ortası çapa etrafında aynalanır (T25 dersi)', () => {
    const sc = 2,
      E = BEDO_EYES.bedo_0,
      R = eyeSlits(100, 200, 36, BEDO_PIVOT, sc, false, 'bedo_0'),
      Lf = eyeSlits(100, 200, 36, BEDO_PIVOT, sc, true, 'bedo_0');
    // sağa bakan: göz ortası çapanın sağında, sola bakan: aynı uzaklıkta solunda
    expect(R.cx - 100).toBeCloseTo(100 - Lf.cx);
    expect(R.cx).toBeGreaterThan(100);
    expect(R.cy).toBe(Lf.cy);
    // dikeyde: v2 karesinin kendi göz satırı (2 px yüksek yarığın ortası)
    expect(R.cy).toBeCloseTo(spritePoint(100, 200, 36, BEDO_PIVOT, sc, false, 0, E.row + 0.5)[1]);
    expect(R.cy).toBeLessThan(200 - 38 * sc);
    expect(R.rects.map((r) => r[3])).toEqual([2 * sc, 2 * sc]);
    // iki yarık, aynalıda da aynı genişlikte
    expect(R.rects.map((r) => r[2])).toEqual(Lf.rects.map((r) => r[2]));
  });
  it('göz karenin kendi satırını izler (v2 yürüyüşü); bilinmeyen kare eski atlas ölçüsüyle', () => {
    const y = (f: string) => eyeSlits(0, 0, 36, BEDO_PIVOT, 3, false, f).cy;
    for (const f of ['bedo_1', 'bedo_3', 'bedoLA_6'])
      expect(y(f) - y('bedo_0')).toBeCloseTo((BEDO_EYES[f].row - BEDO_EYES.bedo_0.row) * 3);
    expect(eyeSlits(0, 0, 28, 53, 1, false, 'yok_0').rects.map((r) => r[3])).toEqual([1, 1]);
  });
  it('göz parlaması karenin renginde: sakin camgöbeği, öfkeli kırmızı', () => {
    const red = (c: number) => c >> 16 > (c & 255);
    expect(red(BEDO_EYES.bedoL_6.col.main)).toBe(false);
    expect(red(BEDO_EYES.bedoLA_6.col.main)).toBe(true);
  });
});

describe('T27 lazer çizim yardımcıları', () => {
  it('tarama çubuğu uyarıda iki tur, sınırlı', () => {
    expect(scanAt(100, 0)).toBe(0);
    expect(scanAt(100, 0.25)).toBeCloseTo(50);
    expect(scanAt(100, 0.75)).toBeCloseTo(50);
    expect(scanAt(100, 1)).toBe(100);
    expect(scanAt(100, NaN)).toBe(0);
    expect(scanAt(0, 0.5)).toBe(0);
  });
  it('ışın çizgileri hat içinde, akışla kayar', () => {
    const a = beamTicks(40, 0),
      b = beamTicks(40, 0.05);
    expect(a[0]).toBe(0);
    expect(b[0]).toBeCloseTo(3);
    for (const k of [...a, ...b]) expect(k).toBeGreaterThanOrEqual(0);
    for (const k of [...a, ...b]) expect(k).toBeLessThanOrEqual(40);
    expect(beamTicks(0, 1)).toEqual([]);
  });
});
