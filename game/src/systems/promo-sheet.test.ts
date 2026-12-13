import { describe, expect, it } from 'vitest';
import { CAREER, PERSONA, WD } from '../data';
import {
  FORM,
  NO_REPEAT,
  RITUAL,
  SCHEMA,
  sheetPlace,
  sheetWidth,
  RITUAL_MS,
  RITUAL_READ_MS,
  PARAF_POOLS,
  poolOf,
  ritualEnd,
  ritualTap,
  rowGrow,
  type RitualClock,
  cornerDue,
  fill,
  pickLine,
  poolLayer,
  promoteBox,
  rowPrefix,
  schemaBoxes,
  schemaView,
  stampSpot,
  stepText,
  tiersOf,
  titleStep,
} from './promo-sheet';
import { MAX_LV, applyChoice, type Loadout } from './progression';
import { Rng } from './rng';
import type { Hist } from './gen';

describe('şema durumu (T30f org şeması)', () => {
  it('alınış sırası, boş kadro doldurulur, kademe koddan', () => {
    const b = schemaBoxes({ latte: 2, faks: 5 }, 4);
    expect(b.map((x) => x.id)).toEqual(['latte', 'faks', null, null]);
    expect(b[0].tiers).toBe(MAX_LV);
    expect(schemaBoxes({ telgraf: 1 }, 2)[0]).toMatchObject({ evolved: true, lv: MAX_LV, tiers: MAX_LV });
  });
  it('kademe sayısı 3 ya da 5: çubuk parça sayısı ve dolu parça doğru (T30b uyumu)', () => {
    for (const n of [3, 5]) {
      const b = schemaBoxes({ latte: 2, faks: n }, 4, () => n);
      const v = schemaView(b, { kind: 'w', id: 'latte', lv: 2 });
      expect(v.boxes[0].seg).toHaveLength(n);
      expect(v.boxes[0].seg.filter((s) => s === 'on')).toHaveLength(2);
      expect(v.boxes[0].seg[2]).toBe('next');
      expect(v.boxes[1].badge).toBe('max');
      expect(v.boxes[1].seg.every((s) => s === 'on')).toBe(true);
    }
  });
});

describe('rozet kuralları', () => {
  const boxes = schemaBoxes({ latte: 1, faks: 5, kartvizit: 2 }, 4);
  it('silah yükseltmesi: kutu +1 ile parlar, sıradaki parça açık sarı; başkası parlamaz', () => {
    const v = schemaView(boxes, { kind: 'w', id: 'latte', lv: 1 });
    expect(v.boxes[0]).toMatchObject({ hot: true, badge: 'up' });
    expect(v.boxes[0].seg.slice(0, 2)).toEqual(['on', 'next']);
    expect(v.boxes.filter((x) => x.hot)).toHaveLength(1);
    expect(v.hero.hot).toBe(false);
  });
  it('dolu silah MAX; boş kadro rozetsiz; yeni silah odakta ilk boş kadroya YENİ + hayalet ikon', () => {
    const idle = schemaView(boxes, null);
    expect(idle.boxes.map((x) => x.badge)).toEqual([null, 'max', null, null]);
    const v = schemaView(boxes, { kind: 'w', id: 'postit', lv: 0 });
    expect(v.boxes[3]).toMatchObject({ hot: true, badge: 'new', ghost: 'postit' });
    expect(v.boxes[1].badge).toBe('max');
  });
  it('evrim: temel silahın kutusu ★ TERFİ (MAX yerine); tören sonrası evrim kutusu tam ve rozetsiz', () => {
    const v = schemaView(boxes, { kind: 'evo', id: 'telgraf', from: 'faks' });
    expect(v.boxes[1]).toMatchObject({ hot: true, badge: 'evo' });
    const b2 = boxes.map((x) => ({ ...x }));
    expect(promoteBox(b2, 'faks', 'telgraf')).toBe(1);
    const after = schemaView(b2, null).boxes[1];
    expect(after.badge).toBe(null);
    expect(after.seg.every((s) => s === 'on')).toBe(true);
    expect(promoteBox(b2, 'yok', 'telgraf')).toBe(-1);
  });
  it('güçlendirme / özel hak kahramanı +1 ile parlatır; Tadil silahı rozetsiz; mola ve departman hiçbir şeyi', () => {
    expect(schemaView(boxes, { kind: 'p', id: 'kahve', lv: 0 }).hero).toEqual({ hot: true, badge: 'up' });
    expect(schemaView(boxes, { kind: 'perk', id: 'story', lv: 0 }).hero.hot).toBe(true);
    const m = schemaView(boxes, { kind: 'mod', id: 'kartvizit', br: 'a' });
    expect(m.boxes[2]).toMatchObject({ hot: true, badge: null });
    for (const o of [{ kind: 'heal', amt: 40 } as const, { kind: 'dept', id: 'ag' } as const]) {
      const v = schemaView(boxes, o as never);
      expect(v.hero.hot || v.boxes.some((x) => x.hot)).toBe(false);
    }
  });
  it('dolu silahın yükseltmesi (olmamalı) yine MAX, sıradaki parça yok', () => {
    const v = schemaView(boxes, { kind: 'w', id: 'faks', lv: 5 });
    expect(v.boxes[1].badge).toBe('max');
    expect(v.boxes[1].seg.includes('next')).toBe(false);
  });
});

describe('unvan basamağı ve metin', () => {
  it('career.json merdivenini okur; Pınar 6. basamak düzeltildi', () => {
    expect(titleStep('pinar', 1)).toEqual({ cur: CAREER.pinar[0], next: CAREER.pinar[1] });
    expect(titleStep('pinar', 99)).toEqual({ cur: 'Kurum Yüzü (Gönüllü)', next: null });
    expect(CAREER.pinar).not.toContain('İçerik Üreticisi (Mesai İçi)');
  });
  it('karşılığı olmayan persona genel sıraya düşer (yedek)', () => {
    expect(titleStep('yok-persona', 1)).toEqual({ cur: 'Stajyer', next: 'Uzman Yrd.' });
    expect(titleStep('yok-persona', 99).cur).toBe('Onursal Direktör');
  });
  it('her persona bir merdivene sahip (şema boş unvan göstermez)', () => {
    for (const id of Object.keys(PERSONA)) expect(titleStep(id, 1).cur.length).toBeGreaterThan(0);
  });
  it('kalıplar: unvan adımı 26 karakteri aşınca "→ yeni"; bant öneki düşebilir', () => {
    expect(stepText('Stajyer', 'Uzman Yrd.')).toBe('Stajyer → Uzman Yrd.');
    expect(stepText('Müdür Yardımcısı (Mecburen)', 'Müdür (Neyse)')).toBe('→ Müdür (Neyse)');
    expect(stepText('Tek', null)).toBe('Tek');
    expect(rowPrefix(2, 'YENİ SİLAH')).toBe('HEDEF 2 · YENİ SİLAH');
    expect(rowPrefix(2, 'YENİ SİLAH', false)).toBe('YENİ SİLAH');
    expect(fill(FORM.ui.newTitle, { b: 'Lead' })).toBe('Yeni unvan: Lead · iş aynı');
    expect(fill('{x} {y}', { x: 1 })).toBe('1 {y}');
  });
  it('onaylı metin: İK zinciri, KABUL damgası, "maaş" yok', () => {
    expect(FORM.ui.chain.roles).toEqual(['Amir', 'Müdür', 'İK']);
    expect(FORM.ui.row.stamp).toBe('KABUL');
    expect(JSON.stringify(FORM)).not.toMatch(/Hukuk|maaş/);
  });
});

describe('havuz seçimi (freshPick + hist)', () => {
  it('bir önceki satır gelmez; seçim geçmişe yazılır', () => {
    const hist: Hist = {},
      r = new Rng(7);
    let prev: string | null = null;
    for (let i = 0; i < 40; i++) {
      const t = pickLine('note', hist, 'pinar', r.next());
      expect(t).not.toBe(prev);
      expect(FORM.note).toContain(t);
      prev = t;
    }
    expect(hist[`${poolLayer('note')}:pinar`].length).toBeGreaterThan(1);
  });
  it('son 3 satır tekrar etmez (her havuz, her tohum)', () => {
    for (const p of ['note', 'seal', 'corner'] as const)
      for (let seed = 1; seed < 30; seed++) {
        const hist: Hist = {},
          r = new Rng(seed),
          seq: string[] = [];
        for (let i = 0; i < 40; i++) seq.push(pickLine(p, hist, 'ibo', r.next())!);
        for (let i = 3; i < seq.length; i++) expect(seq.slice(i - NO_REPEAT, i)).not.toContain(seq[i]);
      }
  });
  it('aynı tohum aynı satır (Math.random yok); persona geçmişleri ayrı', () => {
    const a: Hist = {},
      b: Hist = {};
    expect(pickLine('corner', a, 'pinar', 0.3)).toBe(pickLine('corner', b, 'pinar', 0.3));
    pickLine('corner', a, 'mahmut', 0.5);
    expect(Object.keys(a).sort()).toEqual(['promo-corner:mahmut', 'promo-corner:pinar']);
  });
  it('köşe notu: ~%15, mesai başına en çok 1', () => {
    expect(cornerDue(0.1, 0)).toBe(true);
    expect(cornerDue(0.1, 1)).toBe(false);
    expect(cornerDue(0.5, 0)).toBe(false);
    const r = new Rng(3);
    let n = 0;
    for (let i = 0; i < 4000; i++) if (cornerDue(r.next(), 0)) n++;
    expect(n / 4000).toBeGreaterThan(0.12);
    expect(n / 4000).toBeLessThan(0.18);
  });
  it('paraf havuzları (T13): zincir sırasıyla, dolu, satır ≤ 48 karakter; son satırlar tekrar etmez', () => {
    expect(PARAF_POOLS).toEqual(['parafAmir', 'parafMudur', 'parafIk']);
    for (const p of [...PARAF_POOLS, 'note', 'seal', 'corner'] as const) {
      const pool = poolOf(p);
      expect(pool.length, p).toBeGreaterThanOrEqual(6);
      for (const t of pool) expect([...t].length, t).toBeLessThanOrEqual(48);
      expect(new Set(pool).size, p).toBe(pool.length);
      const hist: Hist = {},
        r = new Rng(11),
        seq: string[] = [];
      for (let i = 0; i < 30; i++) seq.push(pickLine(p, hist, 'pinar', r.next())!);
      for (let i = NO_REPEAT; i < seq.length; i++) expect(seq.slice(i - NO_REPEAT, i)).not.toContain(seq[i]);
    }
  });
  it('havuz kapısı: poolApproved false olan havuz boş (yuva görünmez), diğerleri etkilenmez', () => {
    const was = FORM.poolApproved;
    FORM.poolApproved = { ...was, parafIk: false };
    try {
      expect(poolOf('parafIk')).toEqual([]);
      expect(pickLine('parafIk', {}, 'pinar', 0.3)).toBe(null);
      expect(poolOf('parafAmir').length).toBeGreaterThan(0);
    } finally {
      FORM.poolApproved = was;
    }
  });
  it('kapı: onay kapalıyken mizah havuzu boş, köşe notu çıkmaz', () => {
    const was = FORM.approved;
    FORM.approved = false;
    try {
      expect(pickLine('note', {}, 'pinar', 0.2)).toBe(null);
      expect(cornerDue(0, 0)).toBe(false);
    } finally {
      FORM.approved = was;
    }
  });
});

describe('tören süresi (Cenk 2026-12-13: ritüel okunur; eski "< 1 sn" kuralının yerine)', () => {
  it("Amir → Müdür → İK sırayla, adım başına 600–800 ms; mühür İK'dan sonra; toplam ~3–3,6 sn", () => {
    const p = [...RITUAL.paraf];
    expect(p).toEqual([...p].sort((a, b) => a - b));
    for (let k = 1; k < p.length; k++) {
      expect(p[k] - p[k - 1]).toBeGreaterThanOrEqual(600);
      expect(p[k] - p[k - 1]).toBeLessThanOrEqual(800);
    }
    expect(RITUAL.seal).toBeGreaterThan(p[2]);
    expect(RITUAL.line).toBeGreaterThanOrEqual(RITUAL.seal);
    expect(RITUAL_MS).toBeGreaterThanOrEqual(3000);
    expect(RITUAL_MS).toBeLessThanOrEqual(3600);
  });
  it('İK parafı + mühür + mühür satırı kapanışa kadar ≥ 1,8 sn ekranda', () => {
    expect(RITUAL_MS - RITUAL.line).toBeGreaterThanOrEqual(RITUAL_READ_MS);
    expect(RITUAL_READ_MS).toBeGreaterThanOrEqual(1800);
    expect(ritualEnd({ start: 0, sealAt: RITUAL.seal })).toBe(RITUAL_MS);
  });
  it('dokunuş: ilk dokunuş kalan adımları gösterir, mühürden sonra 400 ms yok sayılır, sonra kapatır', () => {
    const c: RitualClock = { start: 1000, sealAt: null };
    expect(ritualTap(c, 1100)).toBe('reveal');
    c.sealAt = 1100; // dokunuşla mühür hemen göründü
    expect(ritualTap(c, 1100 + 399)).toBe('ignore');
    expect(ritualTap(c, 1100 + RITUAL.guard)).toBe('close');
    // dokunuşla açılınca kendiliğinden kapanış doğal akıştan erken olmaz (okuma süresi korunur)
    expect(ritualEnd(c)).toBe(1000 + RITUAL_MS);
    // doğal akış: mühür görünür görünmez gelen dokunuş da korunur
    const n: RitualClock = { start: 0, sealAt: RITUAL.seal };
    expect(ritualTap(n, RITUAL.seal + 100)).toBe('ignore');
    expect(ritualTap(n, RITUAL.seal + 500)).toBe('close');
  });
  it('hareketi azalt: her şey baştan görünür (mühür t=0), süre aynı', () => {
    const r: RitualClock = { start: 0, sealAt: 0 };
    expect(ritualEnd(r)).toBe(RITUAL_MS);
    expect(ritualTap(r, 200)).toBe('ignore');
    expect(ritualTap(r, 500)).toBe('close');
  });
  it('evrim silahının kutusu (WD evo) çubuğu tam', () => {
    for (const id of Object.keys(WD).filter((k) => WD[k].evo)) {
      const [b] = schemaBoxes({ [id]: 1 }, 1);
      expect(b.lv).toBe(tiersOf(id));
    }
  });
});

describe('yerleşim (T30f)', () => {
  it('telefon: şema ≤ 100 px, form altında, blok eylem satırının üstünde', () => {
    const { fw, col } = sheetWidth(390, false);
    expect(fw).toBe(374); // T12: kenar payı 8
    expect(col).toBe(0);
    const L = sheetPlace({ W: 390, fw, col, top: 96, minTop: 50, bottom: 820, formH: 420, below: 140 });
    expect(L.schema.h).toBeLessThanOrEqual(100);
    expect(L.schema.slim).toBe(false);
    expect(L.schema.y).toBeGreaterThanOrEqual(96);
    expect(L.form.y).toBe(L.schema.y + L.schema.h + SCHEMA.gap);
    expect(L.actY + 140).toBeLessThanOrEqual(820);
    expect(Number.isInteger(L.form.y) && Number.isInteger(L.schema.x)).toBe(true);
  });
  it('telefon: yer yoksa önce HUD üstüne çıkar, sonra şema 24 px başlığa iner, en kötü güvenli alandan başlar', () => {
    const fw = sheetWidth(375, false).fw;
    const u = sheetPlace({ W: 375, fw, col: 0, top: 96, minTop: 24, bottom: 640, formH: 360, below: 140 });
    expect(u.schema.slim).toBe(false);
    expect(u.schema.y).toBeLessThan(96);
    expect(u.schema.y).toBeGreaterThanOrEqual(24);
    const a = sheetPlace({ W: 375, fw, col: 0, top: 96, minTop: 24, bottom: 640, formH: 400, below: 140 });
    expect(a.schema.slim).toBe(true);
    expect(a.schema.h).toBe(SCHEMA.slimH);
    const b = sheetPlace({ W: 375, fw, col: 0, top: 96, minTop: 24, bottom: 640, formH: 600, below: 140 });
    expect(b.schema.y).toBe(24);
    expect(b.form.y).toBe(24 + SCHEMA.slimH + SCHEMA.gap);
  });
  it('PC: solda 250 sütun, form ≤ 860 (T12), birlikte ortalı; dar ekranda sütun kalkar', () => {
    const w = sheetWidth(1280, true);
    expect(w).toEqual({ fw: 860, col: 250 });
    const L = sheetPlace({ W: 1280, ...w, top: 16, minTop: 16, bottom: 696, formH: 520, below: 68 });
    expect(L.schema.mode).toBe('pc');
    expect(L.schema.x).toBe(75);
    expect(L.form.x).toBe(345);
    expect(L.schema.h).toBe(520);
    expect(L.actY).toBe(L.form.y + 520);
    expect(sheetWidth(760, true).col).toBe(0);
  });
});

describe('tam ekran payı (T12)', () => {
  it('kalan pay satırlara eşit, tavanlı, tam sayı; pay yoksa 0', () => {
    expect(rowGrow(170, 3, 80)).toBe(56);
    expect(rowGrow(500, 3, 80)).toBe(80);
    expect(rowGrow(-20, 3, 80)).toBe(0);
    expect(rowGrow(100, 0, 80)).toBe(0);
  });
});

describe('T30f cilası', () => {
  it('evrim temel silahın kadro sırasına oturur (şema/HUD sırası değişmez)', () => {
    const l = { w: { latte: 1, faks: 5, kartvizit: 2 }, pas: {} } as unknown as Loadout;
    const ref = l.w;
    const r = applyChoice(l, { kind: 'evo', id: 'telgraf', from: 'faks' });
    expect(r.evo?.w).toBe('faks');
    expect(l.w).toBe(ref);
    expect(Object.keys(l.w)).toEqual(['latte', 'telgraf', 'kartvizit']);
    expect(l.w).toEqual({ latte: 1, telgraf: 1, kartvizit: 2 });
    expect(schemaBoxes(l.w, 4).map((b) => b.id)).toEqual(['latte', 'telgraf', 'kartvizit', null]);
  });
  it('KABUL damgası boş yer varsa çipe basmaz, eşitlikte sağ alt', () => {
    const area = { x: 0, y: 0, w: 300, h: 120 },
      chips = [
        { x: 0, y: 60, w: 300, h: 24 }, // tam genişlik çip satırı
        { x: 0, y: 90, w: 120, h: 20 }, // solda rozet
      ];
    const p = stampSpot(chips, area, 94, 34);
    const r = { x: p.x - 47, y: p.y - 17, w: 94, h: 34 };
    for (const q of chips)
      expect(r.x + r.w <= q.x || q.x + q.w <= r.x || r.y + r.h <= q.y || q.y + q.h <= r.y).toBe(true);
    // boş alan: sağ alt köşe
    expect(stampSpot([], area, 94, 34)).toEqual({ x: 300 - 47, y: 120 - 17 });
  });
  it('yer yoksa en az örtüşen konum (yine alan içinde)', () => {
    const p = stampSpot([{ x: 0, y: 0, w: 200, h: 60 }], { x: 0, y: 0, w: 200, h: 60 }, 94, 34);
    expect(p.x - 47).toBeGreaterThanOrEqual(0);
    expect(p.y + 17).toBeLessThanOrEqual(60);
  });
});
