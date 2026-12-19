import { describe, expect, it } from 'vitest';
import { BOSSQ, FINAL, MID } from '../data';
import { bossQuote, cutQuote, cutText, hitap, midFor } from './cuts';
import { Save } from './save';
import { emptyLineSave } from './lines/memory';

describe('hikâye: gün içi sahne sürümleri (midFor)', () => {
  it('1. hafta: ilk karşılaşma, sonra kısa tekrar; 2. ve 3. hafta haftaya özel', () => {
    Save.data.day = 0;
    Save.data.lines = emptyLineSave();
    expect(midFor('bedo')).toBe(MID.bedo);
    expect(midFor('bedo')).toBe(MID.bedo_again);
    Save.data.day = 5; // 2. hafta
    expect(midFor('bedo')).toBe(MID.bedo_w2);
    expect(midFor('murat')).toBe(MID.murat_w2);
    Save.data.day = 12; // 3. hafta
    expect(midFor('bedo')).toBe(MID.bedo_w3);
    Save.data.day = 20; // 5. hafta: 3. haftanın sürümü kalır
    expect(midFor('murat')).toBe(MID.murat_w3);
    Save.data.day = 0;
  });
  it("Murat'ın hitabı karaktere göre ({HITAP})", () => {
    expect(hitap('pinar')).toBe('ablacım');
    expect(hitap('hale')).toBe('abim'); // ablacım yalnız Pınar (CLAUDE.md §6)
    expect(hitap('timur')).toBe('hocam');
    expect(hitap('serkan')).toBe('abim');
    expect(cutText(MID.murat_w3[0], 'timur')).toContain('hocam');
    expect(cutText(FINAL.intro[2], 'pinar')).toContain('ablacım');
    expect(cutQuote(FINAL.intro[2], 'serkan')).not.toContain('{HITAP}');
  });
  it("Cuma'da panelin Cuma alıntısı (qFri), diğer günler q; persona alıntısı yoksa Pınar'ınki", () => {
    const gm = MID.gm[1];
    expect(cutQuote(gm, 'ibo', 0, 2)).toBe(gm.q);
    expect(cutQuote(gm, 'ibo', 4, 4)).toBe(gm.qFri);
    const q = MID.kuyruk[1].q as Record<string, string>;
    expect(cutQuote(MID.kuyruk[1], 'timur', 0, 0)).toBe(q.timur);
  });
  it('finalde 10 karakterin hepsine istifa kapanışı var', () => {
    for (const p of [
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
    ])
      expect(FINAL.istifa[p]?.t.length).toBeGreaterThan(10);
  });
});

describe('boss giriş repliği (bossQuote → satır motoru, D2)', () => {
  const text = (q: string) => q.slice(1, q.lastIndexOf('"'));
  it('ilk karşılaşma tanışma cümlesi, Cuma GM Cuma sözü, satırı yoksa yedek', () => {
    Save.data.lines = emptyLineSave();
    Save.data.day = 1;
    expect(text(bossQuote('bedo', 'X', 'pinar', { first: true }).text)).toBe(BOSSQ.bedo.first);
    expect(bossQuote('bedo', 'X', 'pinar').text).toContain(BOSSQ.bedo.tip);
    Save.data.day = 4; // Cuma
    expect(text(bossQuote('gm', 'X', 'pinar').text)).toBe(BOSSQ.gm.fri);
    expect(bossQuote('yok', 'YEDEK', 'pinar').text).toBe('YEDEK');
    Save.data.day = 0;
  });
  it('günler arası taze: aynı boss art arda günlerde aynı repliği söylemez, havuz dolaşılır', () => {
    Save.data.lines = emptyLineSave();
    const said: string[] = [];
    for (let d = 0; d < 20; d++) {
      Save.data.day = d * 5 + 1; // hep Salı: Cuma sözü karışmasın
      Save.data.runs = d;
      said.push(text(bossQuote('can', 'X', 'ibo').text));
    }
    for (let i = 1; i < said.length; i++) expect(said[i]).not.toBe(said[i - 1]);
    expect(new Set(said).size).toBeGreaterThanOrEqual(Math.min(8, BOSSQ.can.lines.length));
    for (const t of said) expect(BOSSQ.can.lines).toContain(t);
    Save.data.day = 0;
    Save.data.runs = 0;
  });
});

describe('boss tekrar karşılaşması (Faz 1 koşullu paket)', () => {
  const text = (q: string) => q.slice(1, q.lastIndexOf('"'));
  it('ilk deneme günün satırı; aynı gün yeniden deneme again.1; son Fesih bu boss’tan again.2 + Pınar cevabı', () => {
    Save.data.lines = emptyLineSave();
    Save.data.day = 1;
    const isAgain = (t: string) => [...BOSSQ_AGAIN].includes(t);
    expect(isAgain(text(bossQuote('kuyruk', 'X', 'pinar').text))).toBe(false);
    Save.data.lines.fesih = { last: 'gm', streak: 1, today: 1 };
    expect(text(bossQuote('kuyruk', 'X', 'pinar').text)).toBe('Sıra yine sende. Menü aynı.');
    // ilk karşılaşmada tanışma cümlesi kalır (`!ilk`)
    expect(text(bossQuote('bedo', 'X', 'pinar', { first: true }).text)).toBe(BOSSQ.bedo.first);
    Save.data.lines.fesih = { last: 'kuyruk', streak: 1, today: 1 };
    const q = bossQuote('kuyruk', 'X', 'pinar');
    expect(text(q.text)).toBe('Tepsin hâlâ bende.');
    expect(q.reply?.text).toBe('Şef, tepsimi geri istiyorum. Dolu.');
    expect(bossQuote('kuyruk', 'X', 'mahmut').reply).toBeNull(); // cevap Pınar'ın: başka persona kendi repliğini söyler
    // gece kararı 12 (F1Z): aynı boss'a üst üste ≥ 2 yenilgi → kart cevabı seri satırı; başka boss'un serisi saymaz
    Save.data.lines.fesih = { last: 'kuyruk', streak: 2, today: 2 };
    const q2 = bossQuote('kuyruk', 'X', 'pinar');
    expect(text(q2.text)).toBe('Tepsin hâlâ bende.');
    expect(q2.reply?.id).toBe('quip.pinar.boss.streak.1');
    const revenge = { can: 1, kuyruk: 2, bedo: 3, gm: 4, m55: 5 };
    for (const [b, n] of Object.entries(revenge)) {
      Save.data.lines.fesih = { last: b, streak: 1, today: 1 };
      expect(bossQuote(b, 'X', 'pinar').reply?.id, b).toBe(`quip.pinar.boss.revenge.${n}`);
      Save.data.lines.fesih = { last: b, streak: 3, today: 3 };
      expect(bossQuote(b, 'X', 'pinar').reply?.id, b).toBe('quip.pinar.boss.streak.1');
    }
    expect(bossQuote('m55', 'X', 'mahmut').reply).toBeNull();
    Save.data.lines = emptyLineSave();
    Save.data.day = 0;
  });
});
const BOSSQ_AGAIN = new Set(['Sıra yine sende. Menü aynı.', 'Tepsin hâlâ bende.']);
