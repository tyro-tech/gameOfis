import { describe, expect, it } from 'vitest';
import {
  distance,
  fmtMetric,
  hourKey,
  hurtBreakdown,
  hurtCat,
  measure,
  shotKeys,
  type RunRec,
} from './playtest-metrics';

/** iki koşu: biri kazanır, biri 17:30'da (t 850) kaybeder */
const runs: RunRec[] = [
  {
    win: true,
    t: 900,
    lv: 20,
    maxHp: 100,
    hurt: 80,
    persona: 'pinar',
    promo: [
      { rt: 10, h: 9, lv: 2, w: false },
      { rt: 25, h: 10, lv: 3, w: false },
      { rt: 100, h: 13, lv: 4, w: false },
      { rt: 130, h: 15, lv: 5, w: true },
      { rt: 150, h: 16, lv: 6, w: false },
      { rt: 150, h: 16, lv: 6 }, // zarf (aynı sv): taban sayımına girmez
    ],
    hr: {
      15: { n: 10, en: 300, minHp: 0.5, hurt: 20, promo: 1, lv: 5 },
      16: { n: 10, en: 500, minHp: 0.3, hurt: 40, promo: 2, lv: 6 },
    },
    ttk: [
      { type: 'gm', sec: 20, h: 12 },
      { type: 'bedo', sec: 30, h: 15 },
      { type: 'kuyruk', sec: 50, h: 17 },
    ],
    src: { bedo: 0.3, gm: 0.1 },
    ulFill: [
      { s: 60, h: 10 },
      { s: 80, h: 14 },
    ],
  },
  {
    win: false,
    t: 850,
    lv: 15,
    maxHp: 100,
    hurt: 100,
    persona: 'mahmut',
    promo: [
      { rt: 12, h: 9, lv: 2 },
      { rt: 40, h: 11, lv: 3 },
    ],
    hr: { 15: { n: 4, en: 100, minHp: 0, hurt: 60, promo: 0, lv: 15 } },
    ttk: [],
    bossLeft: [{ type: 'bedo', h: 15 }],
    src: { bedo: 0.2 },
    ulFill: [{ s: 100, h: 12 }],
  },
];

describe('playtest-metrics (bot ve oyuncu ortak ölçü)', () => {
  it('hourKey: mesaide 9..17 (18:00 = 17), Fazla Mesai 17 + saat', () => {
    expect(hourKey(0, null)).toBe(9);
    expect(hourKey(650, null)).toBe(15);
    expect(hourKey(900, null)).toBe(17);
    expect(hourKey(5, 1)).toBe(18);
    expect(hourKey(5, 3)).toBe(20);
  });

  it('measure: terfi aralığı dönemlere, boss süresi doğuş saatine, can ve hasar öğleden sonraya', () => {
    const m = measure(runs, 'quick');
    expect(m.win).toBe(0.5);
    expect(m.sv).toBe(20); // [15, 20] medyan (üst)
    expect(m.gapAmMed).toBe(28); // 15 (10:00) · 28 (11:00) → üst medyan
    expect(m.gapAmMin).toBe(15);
    expect(m.gapNoonMed).toBe(75);
    expect(m.gapPmMed).toBe(30); // terfi arası 30, 20; zarf (aynı sv) sayılmaz (T1, balance-spec §20) → üst medyan
    expect(m.gapPmMin).toBe(20);
    expect(m.bossNoonMed).toBe(20);
    expect(m.bossPmMed).toBe(50); // [30, 50] → üst
    expect(m.bossPmKill).toBeCloseTo(2 / 3);
    expect(m.bossCount).toBe('1/2/1/0');
    expect(m.lateLoss).toBe(0); // 850 < 17:55
    // ilk koşu: (0,20 + 0,40) / 2 = 0,30; ikinci: 0,60 → üst medyan 0,60
    expect(m.hurtPm).toBeCloseTo(0.6);
    expect(m.minHpPm).toBe(0); // p10 of [0.3, 0]
    expect(m.bossShareKey).toBe('bedo');
    expect(m.bossShare).toBeCloseTo(0.5 / 1.8);
    expect(m.enemyPm).toBe(40); // (30 + 50) / 2 = 40 · 25 → üst medyan
    expect(m.floorPm).toBe(0.5); // ös sv artan iki terfi, biri tabanda
    expect(m.ultiFill).toBe(80);
  });

  it('measure: ikramiye ekranı terfi aralığını bölmez, ondan sonraki bekleme taban sayılmaz (T1, §20)', () => {
    const m = measure(
      [
        {
          win: true,
          t: 900,
          promo: [
            { rt: 100, h: 15, lv: 10, w: false },
            { rt: 112, h: 15, lv: 10, w: false }, // ikramiye
            { rt: 125, h: 15, lv: 11, w: true }, // ikramiyeden sonra kart temposu beklemesi
            { rt: 150, h: 16, lv: 12, w: true }, // terfi → terfi taban beklemesi
            { rt: 180, h: 17, lv: 13, w: false },
          ],
        } as RunRec,
      ],
      'quick',
    );
    expect(m.gapPmMed).toBe(25); // 25, 25, 30; ikramiyeyle bölünmüş 12 ve 13 değil
    expect(m.floorPm).toBe(0.5); // terfi → terfi iki ekran (150, 180), biri bekledi; 125 sayılmaz
  });

  it('measure: veri yoksa null (boş liste, eksik alanlar)', () => {
    const m = measure([], 'quick');
    expect(m.win).toBeNull();
    expect(m.gapPmMed).toBeNull();
    expect(m.minHpPm).toBeNull();
    const m2 = measure([{ win: true, t: 900, lv: 3, maxHp: 100, hurt: 0 }], 'quick');
    expect(m2.gapPmMed).toBeNull();
    expect(m2.bossPmKill).toBeNull();
    expect(m2.ultiFill).toBeNull();
  });

  it('measure ot: 19:00 sonrası aralık, ulaşılan saat', () => {
    const m = measure(
      [
        {
          win: false,
          t: 0,
          lv: 9,
          maxHp: 100,
          hurt: 0,
          promo: [
            { rt: 0, h: 18, lv: 2 },
            { rt: 1, h: 18, lv: 3 },
            { rt: 30, h: 19, lv: 4 },
            { rt: 50, h: 20, lv: 5 },
          ],
          ot: { min: 150 },
        },
      ],
      'ot',
    );
    expect(m.gapOt).toBe(29);
    expect(m.gapOtMin).toBe(20);
    expect(m.otHour).toBe(150);
  });

  it('measure ot: en kısa aralık saat sonu paketini (seviye artmayan ekran) saymaz, medyan sayar', () => {
    const m = measure(
      [
        {
          win: false,
          t: 0,
          lv: 9,
          maxHp: 100,
          hurt: 0,
          promo: [
            { rt: 0, h: 19, lv: 4 },
            { rt: 20, h: 19, lv: 5 },
            { rt: 21, h: 20, lv: 5 },
            { rt: 40, h: 20, lv: 6 },
          ],
        },
      ],
      'ot',
    );
    expect(m.gapOt).toBe(19);
    expect(m.gapOtMin).toBe(19);
  });

  it('distance: aynı ölçüler 0, ortak ölçü yoksa null, göreli fark', () => {
    const a = measure(runs, 'quick');
    expect(distance(a, a)).toBe(0);
    expect(distance({ x: 1 }, { y: 2 })).toBeNull();
    expect(distance({ sv: 10 }, { sv: 20 }, { sv: 1 })).toBeCloseTo(0.5);
  });

  it('fmtMetric: oran %, minHp iki hane, yoksa tire', () => {
    expect(fmtMetric('win', 0.456)).toBe('%46');
    expect(fmtMetric('minHpPm', 0.333)).toBe('0.33');
    expect(fmtMetric('gapPmMed', 12.34)).toBe('12.3');
    expect(fmtMetric('sv', null)).toBe('–');
  });
});

describe('Faz D ölçüleri: evoRun, svMax (balance-gate + playtest kaydı ortak)', () => {
  it('evrim ortalaması ve sv 5 silah medyanı; alan yoksa null', async () => {
    const { measure } = await import('./playtest-metrics');
    const base = { win: true, t: 900, lv: 20, maxHp: 100, hurt: 0 };
    const m = measure(
      [
        { ...base, evo: 0, wl: { latte: 5, cay: 3 } },
        { ...base, evo: 1, wl: { cay: 5, faks: 5, venti: 1 } },
        { ...base, evo: 0, wl: { latte: 4 } },
      ],
      'quick',
    );
    expect(m.evoRun).toBeCloseTo(1 / 3);
    expect(m.svMax).toBe(1); // [1, 3, 0]
    const n = measure([base], 'quick');
    expect([n.evoRun, n.svMax]).toEqual([null, null]);
  });
  it('evrimleşen silah sv 5 sayılır (character-kits §8: eskiden her satırda 0)', async () => {
    const { measure } = await import('./playtest-metrics');
    const base = { win: true, t: 900, lv: 20, maxHp: 100, hurt: 0 };
    // latte sv 5 → venti: temel silah listeden çıkar, venti sv 1
    expect(measure([{ ...base, evo: 1, wl: { venti: 1, cay: 3 } }], 'quick').svMax).toBe(1);
    expect(measure([{ ...base, evo: 2, wl: { venti: 1, fax2: 1, cay: 5 } }], 'quick').svMax).toBe(3);
    // evo alanı yoksa (eski kayıt) yalnız sv ≥ 5
    expect(measure([{ ...base, wl: { venti: 1, cay: 5 } }], 'quick').svMax).toBe(1);
  });
  it('T30g: son kademe maxLv ile (3 kademede sv 3 tam silah)', async () => {
    const { measure } = await import('./playtest-metrics');
    const base = { win: true, t: 900, lv: 12, maxHp: 100, hurt: 0 };
    const R = [{ ...base, evo: 1, wl: { venti: 1, cay: 3, faks: 2 } }];
    expect(measure(R, 'quick', { maxLv: 3 }).svMax).toBe(2);
    expect(measure(R, 'quick').svMax).toBe(1); // varsayılan 5 (eski kayıt)
  });
  it('T30g: ilk 60 sn kart, mesai başı kart, ekrandaki gem; alan yoksa null', async () => {
    const { measure } = await import('./playtest-metrics');
    const base = { win: true, t: 900, lv: 12, maxHp: 100, hurt: 0 };
    const m = measure(
      [
        { ...base, pickT: [16, 34, 56, 90, 130], gem: { scrMean: 4 } },
        { ...base, pickT: [17, 40, 61, 95], gem: { scrMean: 6 } },
        { ...base, pickT: [15, 33, 55, 59, 100, 140], gem: { scrMean: 8 } },
      ],
      'quick',
    );
    expect([m.pick60, m.pick60Max, m.picks, m.gemScr]).toEqual([3, 4, 5, 6]);
    const n = measure([base], 'quick');
    expect([n.pick60, n.pick60Max, n.picks, n.gemScr]).toEqual([null, null, null, null]);
  });
});

describe('hurtBreakdown (F2G: hurtPm kaynağa dökümü)', () => {
  const by = (o: Record<string, number>) => o;
  const R: RunRec[] = [
    {
      win: true,
      t: 900,
      lv: 20,
      maxHp: 100,
      hurt: 0,
      hr: {
        10: { n: 5, en: 50, minHp: 0.9, hurt: 10, promo: 0, lv: 3, by: by({ touch: 10 }) }, // sabah: sayılmaz
        15: {
          n: 10,
          en: 300,
          minHp: 0.5,
          hurt: 60,
          promo: 1,
          lv: 5,
          by: by({ touch: 30, 'btouch:gm': 10, 'atk:gm:mail': 12, 'atk:kuyruk:ladle': 6, kene: 2 }),
        },
      },
    },
    {
      win: false,
      t: 850,
      lv: 15,
      maxHp: 50,
      hurt: 0,
      hr: { 16: { n: 10, en: 400, minHp: 0, hurt: 20, promo: 1, lv: 6, by: by({ touch: 15, borc: 5 }) } },
    },
  ];
  const shot = shotKeys({
    gm: [
      { id: 'mail', shape: 'spray' },
      { id: 'dash', shape: 'line' },
    ],
    kuyruk: [{ id: 'ladle', shape: 'cone' }],
  });

  it('anahtarları sınıflar', () => {
    expect(hurtCat('touch')).toBe('temas');
    expect(hurtCat('btouch:gm')).toBe('bossTemas');
    expect(hurtCat('atk:gm:mail', shot)).toBe('mermi');
    expect(hurtCat('atk:kuyruk:ladle', shot)).toBe('bossAtk');
    expect(hurtCat('atk:gm:mail')).toBe('bossAtk'); // mermi listesi yoksa saldırı
    expect(hurtCat('borc')).toBe('diger');
    expect(hurtCat('?')).toBe('diger');
  });

  it('payları havuzlar (maxHp oranı), toplam 1, pm toplamı hurtPm', () => {
    const b = hurtBreakdown(R, shot)!;
    // pm saatleri: koşu 1 (maxHp 100) 0,30 / 0,10 / 0,12 / 0,06 / 0,02; koşu 2 (maxHp 50) 0,30 / 0,10 → toplam 1,0
    const cat = Object.fromEntries(b.cats.map((c) => [c.k, c.share]));
    expect(cat.temas).toBeCloseTo(0.6);
    expect(cat.bossTemas).toBeCloseTo(0.1);
    expect(cat.mermi).toBeCloseTo(0.12);
    expect(cat.bossAtk).toBeCloseTo(0.06);
    expect(cat.diger).toBeCloseTo(0.12);
    expect(b.rows[0]).toMatchObject({ k: 'touch', cat: 'temas' });
    const hp = measure(R, 'quick').hurtPm as number;
    expect(b.cats.reduce((a, c) => a + c.pm!, 0)).toBeCloseTo(hp);
    expect(b.rows.reduce((a, c) => a + c.share, 0)).toBeCloseTo(1);
  });

  it('hurtPm değişmez: by alanı ölçüyü etkilemez', () => {
    const plain = R.map((r) => ({
      ...r,
      hr: Object.fromEntries(Object.entries(r.hr!).map(([k, { by: _by, ...o }]) => [k, o])),
    }));
    expect(measure(R, 'quick')).toEqual(measure(plain, 'quick'));
  });

  it('döküm verisi yoksa null', () => {
    expect(hurtBreakdown(runs)).toBeNull();
  });

  it('T39: seçim ekranı temposu (ilk 60 sn, aralık, ardışık ekran); promo yoksa null', async () => {
    const { measure, screenPace } = await import('./playtest-metrics');
    const base = { win: true, t: 900, lv: 12, maxHp: 100, hurt: 0 };
    const pr = (...ts: number[]) => ts.map((rt, i) => ({ rt, h: 9, lv: i + 2 }));
    const m = measure(
      [
        { ...base, promo: pr(20, 41, 70, 110) },
        { ...base, promo: [...pr(16, 18, 40), { rt: 100, h: 12, lv: 9, b: true, bi: true }] }, // 2 sn arayla iki ekran: ardışık
      ],
      'quick',
    );
    expect([m.scr60, m.scr60Max, m.scrRun, m.scrGapMin, m.scrBurst, m.scrBoss, m.scrBossIntro]).toEqual([
      3, 3, 4, 2, 1, 1, 1,
    ]);
    expect(m.scrGapMed).toBe(29);
    expect(screenPace([base]).scrGapMin).toBeNull();
  });
});
