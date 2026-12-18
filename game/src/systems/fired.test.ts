import { describe, expect, it } from 'vitest';
import { ED, FIRED, LOSE, PERSONA, type FiredCard, type FiredData } from '../data';
import { ELEV_DUR, SLAM_DUR, textW } from '../art/fired-scene';
import { FLOOR } from './floor-plan';
import { HIST_CAP } from './gen';
import {
  CLOSE_RECENT,
  FIRED_T,
  closeLines,
  firedDrawT,
  firedFigure,
  firedHour,
  firedLen,
  firedPick,
  firedPool,
  firedStart,
  firedReady,
  firedSkip,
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

  it('pixel başlık (ad plakası) taşmaz; söz ve gerekçe gövde fontunda (T28b), uzunluk sınırında', () => {
    for (const [k, cards] of pools(FIRED))
      for (const c of cards)
        expect(textW(c.w.toLocaleUpperCase('tr')), `${k}: ${c.w}`).toBeLessThanOrEqual(140);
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

  it('%30 genel havuz araya girer; yoksa öldüren, not düşmanı İK', () => {
    expect(firedPool(ctx, seq(0.9, 0.2))[0]).toBe('gen');
    expect(firedPool(ctx, seq(0.9, 0.31))[0]).toBe('by.zombie');
    expect(killerKey('gradeD')).toBe('can');
    expect(firedPool({ ...ctx, killer: 'gradeD' }, seq(0.9, 0.9))[0]).toBe('by.can');
    expect(firedPool({ ...ctx, killer: 'gradeC' }, seq(0.9, 0.9))[0]).toBe('by.can');
    expect(firedPool({ ...ctx, killer: '' }, seq(0.9, 0.9))[0]).toBe('by.zombie');
  });

  it('Deadline Koşucusu (Mülakat, CEO 2026-12-18): kendi iki kartı; ölüm metni zombiye düşmez', () => {
    expect(firedPool({ ...ctx, killer: 'dasher' }, seq(0.9, 0.9))[0]).toBe('by.dasher');
    expect(FIRED.by.dasher).toHaveLength(2);
    for (const c of FIRED.by.dasher) {
      expect(c.w).toBe(ED.dasher.name);
      expect([...c.s].length).toBeLessThanOrEqual(60);
      expect([...c.g].length).toBeLessThanOrEqual(70);
    }
    expect(LOSE.dasher).toBe('Deadline Koşucusu çarpıp geçti. Proje yetişti. Sen yetişemedin.');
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

describe('kovulma saati (T25c, T28b oyuncu geçer)', () => {
  const start = (auto = false) => firedStart({ id: 'gen.0', pool: 'gen', card: FIRED.gen[0] }, auto);

  it('oyuncu geçene kadar bekler: slam ve asansör son pozda kalır', () => {
    const f = start();
    for (let i = 0; i < 20 * 20; i++) expect(firedStep(f, 1 / 20)).toBe(false); // 20 sn
    expect(f).toMatchObject({ scene: 'slam', done: false });
    expect(f.all).toBeCloseTo(20);
    expect(firedTap(f)).toBe(true);
    expect(f).toMatchObject({ scene: 'elevator', t: 0, done: false });
    for (let i = 0; i < 200; i++) firedStep(f, 1 / 20);
    expect(f).toMatchObject({ scene: 'elevator', done: false });
    expect(firedTap(f)).toBe(true);
    expect(f.done).toBe(true);
    // bittiyse adım ve girdi yok sayılır (mesai sonu bir kez)
    expect(firedStep(f, 1)).toBe(false);
    expect(firedTap(f)).toBe(false);
    expect(firedSkip(f)).toBe(false);
  });

  it('her sahnenin ilk 0,6 sn girdisi yok sayılır (çift dokunuş iki sahneyi geçmez)', () => {
    expect(FIRED_T.tapLock).toBe(0.6);
    const f = start();
    firedStep(f, 0.59);
    expect(firedReady(f)).toBe(false);
    expect(firedTap(f) || firedSkip(f)).toBe(false);
    firedStep(f, 0.02);
    expect(firedReady(f)).toBe(true);
    expect(firedTap(f)).toBe(true);
    expect(firedTap(f)).toBe(false); // asansör yeni açıldı: kilitli
    expect(f.scene).toBe('elevator');
    firedStep(f, NaN);
    firedStep(f, -1);
    expect(f.t).toBe(0);
    expect(firedReady(null)).toBe(false);
  });

  it('Geç: bütün sekans', () => {
    const f = start();
    firedStep(f, 0.7);
    expect(firedSkip(f)).toBe(true);
    expect(f).toMatchObject({ scene: 'slam', done: true });
  });

  it('güvenlik: 30 sn sonra sahne kendiliğinden geçer, sekans bir kez biter', () => {
    expect(FIRED_T.maxWait).toBe(30);
    const f = start();
    let ends = 0;
    for (let i = 0; i < 61 * 20 && !f.done; i++) if (firedStep(f, 1 / 20)) ends++;
    expect(ends).toBe(1);
    expect(f.all).toBeGreaterThanOrEqual(2 * FIRED_T.maxWait - 1e-6);
    expect(f.all).toBeLessThan(2 * FIRED_T.maxWait + 0.1);
  });

  it('auto (headless test, denge botu): eski deterministik süre, artan süre sonraki sahneye taşınır', () => {
    expect(firedLen()).toBeCloseTo(SLAM_DUR + ELEV_DUR);
    const f = start(true);
    firedStep(f, SLAM_DUR + 0.25);
    expect(f.scene).toBe('elevator');
    expect(f.t).toBeCloseTo(0.25);
    const g = start(true);
    let n = 0,
      steps = 0;
    for (let i = 0; i < 200; i++) {
      if (!g.done) steps++;
      if (firedStep(g, 1 / 20)) n++;
    }
    expect(n).toBe(1);
    expect(steps).toBeGreaterThanOrEqual(74); // 3,7 sn (1/20 adımın kayan nokta artığı: 74 ya da 75)
    expect(steps).toBeLessThanOrEqual(75);
    // tek büyük adım da iki sahneyi geçebilir
    const h = start(true);
    expect(firedStep(h, 10)).toBe(true);
    // auto kipte de dokunuş geçer
    const q = start(true);
    firedStep(q, 0.7);
    expect(firedTap(q)).toBe(true);
    expect(q.scene).toBe('elevator');
  });

  it('çizim zamanı: animasyon sonra durak (slam yavaş akış, asansör döngü)', () => {
    expect(firedDrawT('slam', 0.5)).toBeCloseTo(0.5);
    expect(firedDrawT('slam', SLAM_DUR + 4)).toBeCloseTo(SLAM_DUR + 1);
    expect(firedDrawT('slam', NaN)).toBe(0);
    expect(firedDrawT('elevator', 1)).toBeCloseTo(1);
    for (const t of [ELEV_DUR, ELEV_DUR + 0.2, ELEV_DUR + 7.77, 29.9]) {
      const d = firedDrawT('elevator', t);
      expect(d, `t=${t}`).toBeGreaterThanOrEqual(ELEV_DUR - 0.375 - 1e-9);
      expect(d, `t=${t}`).toBeLessThan(ELEV_DUR);
    }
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
    expect(firedFigure({ w: 'BEDO AI' }, 'zombie')).toEqual({ boss: 'bedo' });
    expect(firedFigure({ w: 'CEO' }, 'weekend')).toEqual({ boss: 'gm' });
    expect(firedFigure({ w: 'İK' }, 'gradeD')).toEqual({ boss: 'can' });
    expect(firedFigure({ w: 'Kilitçioğlu' }, 'm55')).toEqual({ boss: 'm55' });
    expect(firedFigure({ w: 'Fesih Bilinmeyen' }, 'prompt')).toEqual({ boss: 'bedo' });
    expect(firedFigure({ w: 'Plaza Zombisi' }, 'zombie')).toEqual({
      anims: ['zombie_idle', 'zombie', 'zombie_walk', 'zombie_idle'],
    });
    // İK artık boss adı (Cenk 2026-12-13): İK imzalı kart, öldüren kim olursa olsun İK'nın büstü
    expect(firedFigure({ w: 'İK' }, 'zombie')).toEqual({ boss: 'can' });
  });
});

describe('fesih tutanağı kapanışı (T28b)', () => {
  const C = FIRED.close;
  const all = [...C.gen, ...C.time.sabah, ...C.time.ogle, ...C.time.aksam, ...C.tomorrow];

  it('fired.json close: onaylı havuzlar dolu, satırlar ≤ 90, tekrar yok', () => {
    expect(C.gen.length).toBe(16);
    expect(Object.keys(C.time).sort()).toEqual(['aksam', 'ogle', 'sabah']);
    for (const k of ['sabah', 'ogle', 'aksam'] as const) expect(C.time[k].length, k).toBe(3);
    expect(C.tomorrow.length).toBe(6);
    for (const l of all) {
      expect(l.trim(), l).toBe(l);
      expect(l.length, l).toBeLessThanOrEqual(90);
    }
    expect(new Set(all).size).toBe(all.length);
    expect(JSON.stringify(C)).not.toContain('İstanbul');
  });

  it('kapanış %50 ölüm saatinin dilimi, değilse genel; her seferinde bir yarın satırı', () => {
    const sv: { hist?: Record<string, string[]> } = {};
    const [a, b] = closeLines(sv, 10, seq(0.2, 0));
    expect(C.time.sabah).toContain(a);
    expect(C.tomorrow).toContain(b);
    expect(C.time.ogle).toContain(closeLines({}, 13, seq(0.49, 0))[0]);
    expect(C.time.aksam).toContain(closeLines({}, 17.5, seq(0, 0))[0]);
    expect(C.gen).toContain(closeLines({}, 17.5, seq(0.5, 0))[0]);
    expect(C.time.sabah).toContain(closeLines({}, NaN, seq(0, 0))[0]);
    expect(sv.hist?.['fired-close:all']).toEqual(['time.sabah.0']);
    expect(sv.hist?.['fired-tomorrow:all']).toEqual(['tomorrow.0']);
  });

  it(`son ${CLOSE_RECENT} satır tekrar etmez (kapanış ve yarın ayrı), geçmiş ${CLOSE_RECENT} ile sınırlı`, () => {
    const sv: { hist?: Record<string, string[]> } = {},
      got: string[][] = [];
    for (let i = 0; i < 60; i++)
      got.push(closeLines(sv, 9 + (i % 9), seq((i * 0.37) % 1, (i * 0.61) % 1, 0)));
    for (let i = 1; i < got.length; i++) {
      const prevC = got.slice(Math.max(0, i - CLOSE_RECENT), i).map((x) => x[0]),
        prevY = got.slice(Math.max(0, i - CLOSE_RECENT), i).map((x) => x[1]);
      expect(prevC, `kapanış ${i}`).not.toContain(got[i][0]);
      expect(prevY, `yarın ${i}`).not.toContain(got[i][1]);
    }
    expect(sv.hist?.['fired-close:all']).toHaveLength(CLOSE_RECENT);
    expect(sv.hist?.['fired-tomorrow:all']).toHaveLength(CLOSE_RECENT);
  });

  it('havuz küçükse yine bir satır (bir önceki dışında); boş havuzda satır yok', () => {
    const D = { gen: ['a', 'b'], time: { sabah: [], ogle: [], aksam: [] }, tomorrow: ['y'] },
      sv: { hist?: Record<string, string[]> } = {},
      seen: string[] = [];
    for (let i = 0; i < 6; i++) {
      const [c, y] = closeLines(sv, 10, seq(0, 0, 0), D);
      if (i) expect(c).not.toBe(seen[i - 1]);
      seen.push(c);
      expect(y).toBe('y');
    }
    expect(
      closeLines({}, 10, seq(0), { gen: [], time: { sabah: [], ogle: [], aksam: [] }, tomorrow: [] }),
    ).toEqual([]);
    expect(closeLines({}, 10, seq(0), {} as never)).toEqual([]); // eksik veri: boş
    // dilim doluysa ama genel boşsa dilimden
    expect(
      closeLines({}, 10, seq(0.9, 0), { gen: [], time: { sabah: ['s'], ogle: [], aksam: [] }, tomorrow: [] }),
    ).toEqual(['s']);
  });
});
