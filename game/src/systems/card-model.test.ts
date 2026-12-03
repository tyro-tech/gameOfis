import { describe, expect, it } from 'vitest';
import { deltaRows, deptProgress, ortakOf, rarityOf, shortText } from './card-model';

describe('rarityOf (K9)', () => {
  it('evrim EFSANE, perk/Tadil DESTANSI, yeni NADİR, seviye artışı STANDART', () => {
    expect(rarityOf({ kind: 'evo', id: 'venti', from: 'latte' })).toBe(3);
    expect(rarityOf({ kind: 'perk', id: 'x', lv: 0 })).toBe(2);
    expect(rarityOf({ kind: 'mod', id: 'latte', br: 'a' })).toBe(2);
    expect(rarityOf({ kind: 'dept', id: 'ikram' })).toBe(1);
    expect(rarityOf({ kind: 'w', id: 'faks', lv: 0 })).toBe(1);
    expect(rarityOf({ kind: 'w', id: 'latte', lv: 2 })).toBe(0);
    expect(rarityOf({ kind: 'p', id: 'espresso', lv: 0 })).toBe(1);
    expect(rarityOf({ kind: 'p', id: 'espresso', lv: 1 })).toBe(0);
    expect(rarityOf({ kind: 'heal', amt: 40 })).toBe(0);
    expect(rarityOf({ kind: 'lunch', pick: 'tatli', masa: null })).toBe(0);
  });
});

describe('deptProgress', () => {
  it('yeni silah ▨ ekler; eşiği tamamlayan kart işaretli', () => {
    const [d] = deptProgress({ kind: 'w', id: 'cay', lv: 0 }, { latte: 2 });
    expect(d).toMatchObject({ tag: 'ikram', have: 1, add: 1, need: 2, active: false, completes: true });
  });
  it('ilk silah: 0 + 1, tamamlamaz', () => {
    const [d] = deptProgress({ kind: 'w', id: 'faks', lv: 0 }, { latte: 1 });
    expect(d).toMatchObject({ tag: 'idari', have: 0, add: 1, completes: false });
  });
  it('seviye artışı kutu eklemez', () => {
    const [d] = deptProgress({ kind: 'w', id: 'latte', lv: 2 }, { latte: 2 });
    expect(d).toMatchObject({ have: 1, add: 0, completes: false });
  });
  it('bonus alınmışsa ya da eşik doluysa aktif', () => {
    expect(deptProgress({ kind: 'w', id: 'semaver', lv: 0 }, { latte: 1, cay: 1 })[0].active).toBe(true);
    expect(deptProgress({ kind: 'w', id: 'latte', lv: 1 }, { latte: 1 }, { ikram: 1 })[0].active).toBe(true);
  });
  it('pasif, perk, can: rozet yok', () => {
    expect(deptProgress({ kind: 'p', id: 'espresso', lv: 0 }, { latte: 1 })).toEqual([]);
    expect(deptProgress({ kind: 'heal', amt: 40 }, {})).toEqual([]);
  });
  it('iki etiketli silah iki rozet', () => {
    expect(deptProgress({ kind: 'w', id: 'kase', lv: 0 }, {}).map((d) => d.tag)).toEqual([
      'kirtasiye',
      'idari',
    ]);
  });
});

describe('ortakOf (ORTAK PROJE)', () => {
  it('iki departmandan da silah varken yeni iki etiketli silah', () => {
    expect(ortakOf({ kind: 'w', id: 'kase', lv: 0 }, { atas: 1, faks: 1 })).toEqual(['kirtasiye', 'idari']);
  });
  it('bir departman eksikse ya da seviye artışıysa yok', () => {
    expect(ortakOf({ kind: 'w', id: 'kase', lv: 0 }, { atas: 1 })).toBeNull();
    expect(ortakOf({ kind: 'w', id: 'kase', lv: 1 }, { atas: 1, faks: 1, kase: 1 })).toBeNull();
    expect(ortakOf({ kind: 'w', id: 'faks', lv: 0 }, { atas: 1, kase: 1 })).toBeNull();
  });
});

describe('deltaRows', () => {
  it('yeni silah: Hasar yok → n', () => {
    const [r] = deltaRows({ kind: 'w', id: 'faks', lv: 0 });
    expect(r).toMatchObject({ k: 'Hasar', a: 'yok', good: true });
  });
  it('seviye artışı: fark işaretli', () => {
    const rows = deltaRows({ kind: 'w', id: 'latte', lv: 1 }, { latte: 1 });
    expect(rows[0].k).toBe('Hasar');
    expect(rows[0].d).toMatch(/^\+%\d+$/);
  });
  it('pasif: şu an → sonra toplam, fark tek SV', () => {
    const [r] = deltaRows({ kind: 'p', id: 'espresso', lv: 1 });
    expect(r.a).toBe('−%8');
    expect(r.b).toMatch(/^−%1[56]$/);
    expect(r.d).toBe('−%8');
    expect(r.good).toBe(true);
  });
  it('Tadil: kazanç önce, bedel sonra (veri çipleri)', () => {
    const rows = deltaRows({ kind: 'mod', id: 'faks', br: 'a' });
    expect(rows.length).toBeGreaterThan(0);
    const firstBad = rows.findIndex((r) => !r.good);
    if (firstBad >= 0) expect(rows.slice(firstBad).every((r) => !r.good)).toBe(true);
  });
  it('can kartı', () => {
    expect(deltaRows({ kind: 'heal', amt: 999 })[0].b).toBe('tam');
  });
  it('perk: satır yok', () => {
    expect(deltaRows({ kind: 'perk', id: 'x', lv: 0 })).toEqual([]);
  });
});

describe('shortText', () => {
  it('short varsa o, yoksa ilk cümle', () => {
    expect(shortText('Bir. İki.', 'Kısa')).toBe('Kısa');
    expect(shortText('Tüm silahlar %8 daha sık çalışır. (Excel ile evrimleşir)')).toBe(
      'Tüm silahlar %8 daha sık çalışır.',
    );
    expect(shortText('Noktasız')).toBe('Noktasız');
    // uzun ilk cümle: iki noktaya kadar
    expect(shortText('Cızırtılı faks sesi halka halka yayılır: yakar, geri iter, kısa sersemletir.')).toBe(
      'Cızırtılı faks sesi halka halka yayılır.',
    );
    expect(shortText('Islak zemin: basan yavaşlar.')).toBe('Islak zemin: basan yavaşlar.');
  });
});
