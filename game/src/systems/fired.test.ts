import { describe, expect, it } from 'vitest';
import { ED, FIRED, PERSONA, type FiredCard, type FiredData } from '../data';
import { ELEV_DUR, SLAM_DUR, textW, wrapText } from '../art/fired-scene';
import { FLOOR } from './floor-plan';
import { HIST_CAP } from './gen';
import {
  FIRED_T,
  firedFigure,
  firedHour,
  firedLen,
  firedPhase,
  firedPick,
  firedPool,
  firedStart,
  firedStep,
  firedTap,
  firedZone,
  killerKey,
  pickFired,
} from './fired';

/** sırayla verilen sayılar, bitince son sayı */
const seq = (...v: number[]) => {
  let i = 0;
  return () => v[Math.min(i++, v.length - 1)];
};
const pools = (D: FiredData): [string, FiredCard[]][] => [
  ...Object.entries(D.by).map(([k, v]) => [`by.${k}`, v] as [string, FiredCard[]]),
  ...Object.entries(D.zone).map(([k, v]) => [`zone.${k}`, v] as [string, FiredCard[]]),
  ...Object.entries(D.time).map(([k, v]) => [`time.${k}`, v] as [string, FiredCard[]]),
  ...Object.entries(D.persona).map(([k, v]) => [`persona.${k}`, v ?? []] as [string, FiredCard[]]),
  ['gen', D.gen],
];
const BOSSES = ['can', 'm55', 'kuyruk', 'bedo', 'gm'];

describe('fired.json (T25a onaylı kovulma kartı)', () => {
  it('her havuz dolu, her satırda w/s/g boş değil, uzunluk sınırında', () => {
    for (const [k, cards] of pools(FIRED)) {
      expect(cards.length, k).toBeGreaterThan(0);
      for (const c of cards) {
        for (const f of ['w', 's', 'g'] as const) expect(c[f]?.trim(), `${k} ${f}`).toBeTruthy();
        expect(c.s.length, `${k}: ${c.s}`).toBeLessThanOrEqual(60);
        expect(c.g.length, `${k}: ${c.g}`).toBeLessThanOrEqual(70);
        expect(Object.keys(c).sort(), k).toEqual(['g', 's', 'w']);
      }
    }
    expect((FIRED as unknown as Record<string, unknown>)._, 'onay notu oyuna alınmaz').toBeUndefined();
  });

  it('anahtarlar oyunda karşılığı olan adlar', () => {
    const owners = new Set(['weekend', 'prompt']); // boss saldırıları (gm, bedo)
    for (const k of Object.keys(FIRED.by)) expect(!!ED[k] || owners.has(k), `by.${k}`).toBe(true);
    const icons = new Set(Object.values(FLOOR.doorIcon));
    for (const k of Object.keys(FIRED.zone)) expect(icons.has(k), `zone.${k}`).toBe(true);
    expect(Object.keys(FIRED.time).sort()).toEqual(['aksam', 'ogle', 'sabah']);
    for (const k of Object.keys(FIRED.persona)) expect(k in PERSONA, `persona.${k}`).toBe(true);
  });

  it('metin sahneye sığar: söz balonda ≤ 4 satır, gerekçe şeritte ≤ 2 satır, ad plakası taşmaz', () => {
    for (const [k, cards] of pools(FIRED))
      for (const c of cards) {
        expect(wrapText(c.s, 84).length, `${k}: ${c.s}`).toBeLessThanOrEqual(4);
        expect(wrapText(c.g, 160 - 12).length, `${k}: ${c.g}`).toBeLessThanOrEqual(2);
        expect(textW(c.w.toLocaleUpperCase('tr')), `${k}: ${c.w}`).toBeLessThanOrEqual(140);
      }
  });

  it('her kartın kovan figürü çözülür (boss büstü ya da animasyon adayı)', () => {
    for (const [k, cards] of pools(FIRED)) {
      const killer = k.startsWith('by.') ? k.slice(3) : 'zombie';
      for (const c of cards) {
        const f = firedFigure(c, killer);
        if ('boss' in f) expect(BOSSES, `${k} ${c.w}`).toContain(f.boss);
        else expect(f.anims.length, `${k} ${c.w}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('kart seçimi (T25c)', () => {
  const ctx = { persona: 'pinar', killer: 'zombie', zone: 'kitchen', hour: 10 };

  it('%25 persona havuzu (yalnız havuzu olan personada)', () => {
    expect(firedPool(ctx, seq(0.1))[0]).toBe('persona.pinar');
    expect(firedPool(ctx, seq(FIRED_T.persona + 0.01, 0.99))[0]).toBe('by.zombie');
    // Mahmut'un havuzu yok: ilk sayı genel havuz zarına gider
    expect(firedPool({ ...ctx, persona: 'mahmut' }, seq(0.1))[0]).toBe('gen');
    expect(firedPool({ ...ctx, persona: 'mahmut' }, seq(0.5))[0]).toBe('by.zombie');
  });

  it('%30 genel havuz araya girer; yoksa öldüren, not düşmanı Performans Müdürü', () => {
    expect(firedPool(ctx, seq(0.9, 0.2))[0]).toBe('gen');
    expect(firedPool(ctx, seq(0.9, 0.31))[0]).toBe('by.zombie');
    expect(killerKey('gradeD')).toBe('can');
    expect(firedPool({ ...ctx, killer: 'gradeD' }, seq(0.9, 0.9))[0]).toBe('by.can');
    expect(firedPool({ ...ctx, killer: 'gradeC' }, seq(0.9, 0.9))[0]).toBe('by.can');
    expect(firedPool({ ...ctx, killer: '' }, seq(0.9, 0.9))[0]).toBe('by.zombie');
  });

  it('öldüren eşleşmezse bölge, sonra saat, son çare genel', () => {
    const r = () => seq(0.9, 0.9);
    expect(firedPool({ ...ctx, killer: 'yok' }, r())[0]).toBe('zone.kitchen');
    expect(firedPool({ ...ctx, killer: 'yok', zone: null }, r())[0]).toBe('time.sabah');
    expect(firedPool({ ...ctx, killer: 'yok', zone: 'lounge', hour: 13 }, r())[0]).toBe('time.ogle');
    expect(firedPool({ ...ctx, killer: 'yok', zone: null, hour: 17.5 }, r())[0]).toBe('time.aksam');
    expect(firedPool({ ...ctx, killer: 'yok', zone: null, hour: NaN }, r())[0]).toBe('time.sabah');
    const bare: FiredData = { ...FIRED, by: {}, zone: {}, time: { sabah: [], ogle: [], aksam: [] } };
    expect(firedPool({ ...ctx, persona: 'mahmut' }, r(), bare)[0]).toBe('gen');
  });

  it('bir önceki kart gelmez; geçmiş persona başına son 6 kart', () => {
    const sv: { hist?: Record<string, string[]> } = {},
      c = { ...ctx, killer: 'zombie' },
      ids: string[] = [];
    for (let i = 0; i < 40; i++) {
      // her seferinde by.zombie (iki kart): ardışık aynı kart yok
      const p = firedPick(sv, c, seq(0.9, 0.9, (i * 0.37) % 1));
      ids.push(p.id);
      expect(p.pool).toBe('by.zombie');
      if (i) expect(p.id).not.toBe(ids[i - 1]);
    }
    const r = (i: number) => seq(0.9, 0.2, (i * 0.61) % 1);
    for (let i = 0; i < 12; i++) firedPick(sv, c, r(i));
    const h = sv.hist?.['fired:pinar'] ?? [];
    expect(h.length).toBe(HIST_CAP);
    expect(new Set(h).size).toBe(h.length);
    // aynı r dizisi, farklı geçmiş: geçmişteki ilk kart yasak
    const p = pickFired(c, seq(0.9, 0.2, 0), [`gen.0`]);
    expect(p.id).not.toBe('gen.0');
  });
});

describe('kovulma saati (T25c)', () => {
  it('slam + asansör, ilk 0,4 sn dokunuş yok sayılır, bitiş bir kez', () => {
    const f = firedStart({ id: 'gen.0', pool: 'gen', card: FIRED.gen[0] });
    expect(firedLen()).toBeCloseTo(SLAM_DUR + ELEV_DUR);
    firedStep(f, 0.2);
    expect(firedTap(f)).toBe(false);
    expect(f.t).toBeCloseTo(0.2);
    firedStep(f, NaN);
    firedStep(f, -1);
    expect(f.t).toBeCloseTo(0.2);
    firedStep(f, 0.25);
    expect(firedTap(f)).toBe(true);
    expect(firedStep(f, 0)).toBe(true);
    expect(firedStep(f, 1)).toBe(false);
    expect(firedTap(f)).toBe(false);
    const g = firedStart({ id: 'gen.1', pool: 'gen', card: FIRED.gen[1] });
    let n = 0;
    for (let i = 0; i < 200; i++) if (firedStep(g, 1 / 20)) n++;
    expect(n).toBe(1);
  });

  it('sahne evresi', () => {
    expect(firedPhase(0)).toEqual({ scene: 'slam', t: 0 });
    expect(firedPhase(SLAM_DUR - 0.01).scene).toBe('slam');
    expect(firedPhase(SLAM_DUR + 1)).toEqual({ scene: 'elevator', t: expect.closeTo(1) });
    expect(firedPhase(99).t).toBeCloseTo(ELEV_DUR);
    expect(firedPhase(NaN)).toEqual({ scene: 'slam', t: 0 });
  });

  it('bölge ve saat', () => {
    expect(firedZone('exec')).toBe('manager');
    expect(firedZone('lobby')).toBe('elevator');
    expect(firedZone('kitchen')).toBe('kitchen');
    expect(firedZone('open')).toBeNull();
    expect(firedZone(null)).toBeNull();
    expect(firedZone('open', 'stair')).toBe('stairs');
    expect(firedZone('meeting', 'wc')).toBe('stairs');
    expect(firedZone('open', 'meeting')).toBeNull();
    expect(firedHour(0)).toBe(9);
    expect(firedHour(450)).toBeCloseTo(13.5);
    expect(firedHour(9999)).toBe(18);
    expect(firedHour(NaN)).toBe(9);
    expect(firedHour(500, '21:30')).toBe(21);
    expect(firedHour(500, '02:10')).toBe(23);
    expect(firedHour(500, '06:00')).toBe(6);
  });

  it('kovan figürü: rol kartı rolün figürü, öldürenin kartı öldüren', () => {
    expect(firedFigure({ w: 'Güvenlik' }, 'zombie')).toEqual({ anims: ['guard'] });
    expect(firedFigure({ w: 'AI Ajan Bedo' }, 'zombie')).toEqual({ boss: 'bedo' });
    expect(firedFigure({ w: 'Genel Müdür' }, 'weekend')).toEqual({ boss: 'gm' });
    expect(firedFigure({ w: 'Performans Müdürü' }, 'gradeD')).toEqual({ boss: 'can' });
    expect(firedFigure({ w: 'Son Dakika Müdürü' }, 'm55')).toEqual({ boss: 'm55' });
    expect(firedFigure({ w: 'Fesih Bilinmeyen' }, 'prompt')).toEqual({ boss: 'bedo' });
    expect(firedFigure({ w: 'Plaza Zombisi' }, 'zombie')).toEqual({
      anims: ['zombie_idle', 'zombie', 'zombie_walk', 'zombie_idle'],
    });
    const İK = firedFigure({ w: 'İK' }, 'can');
    expect('anims' in İK && İK.anims[0]).toBe('ik_walk');
  });
});
