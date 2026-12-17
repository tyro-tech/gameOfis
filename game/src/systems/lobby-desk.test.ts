import { describe, expect, it } from 'vitest';
import {
  DESK,
  deskItems,
  deskHint,
  deskItemLine,
  deskLineId,
  deskName,
  deskPick,
  hintShown,
  HINT_TIME,
  type DeskData,
} from './lobby-desk';

const OFF: DeskData = { ...DESK, approved: false };

describe('lobby-desk verisi (T15b onaylı)', () => {
  it('ad, ipucu, havuz boyları ve dört öğe', () => {
    expect(deskName()).toBe('Açık Rıza');
    expect(deskHint()).toBe('Dokunun. Bugün sıra yok.');
    expect(DESK.greet).toHaveLength(6);
    expect(DESK.close).toHaveLength(3);
    expect(DESK.handbook.intro).toHaveLength(3);
    expect(deskItems(false).map((x) => x.id)).toEqual(['settings', 'record', 'handbook', 'about']);
    expect(deskItems(false).map((x) => x.label)).toEqual([
      'Ayarlar',
      'Sicil',
      'Personel El Kitabı',
      'Hakkımızda',
    ]);
    // Survivor 2 (approvals/2026-12-17-survivor-perks.md §4): Mülakat açıkken başta Teklif Paketi + Başarımlar
    expect(deskItems(true).map((x) => x.id)).toEqual([
      'offer',
      'ach',
      'settings',
      'record',
      'handbook',
      'about',
    ]);
    expect(
      deskItems(true)
        .slice(0, 2)
        .map((x) => x.label),
    ).toEqual(['Teklif Paketi', 'Başarımlar']);
  });
  it('uzunluk sınırları: balon ≤ 42, alt başlık ≤ 28, giriş ≤ 90', () => {
    for (const s of [DESK.hint, ...DESK.greet, ...DESK.close, ...DESK.items.map((x) => x.line)])
      expect(s.length).toBeLessThanOrEqual(42);
    for (const x of DESK.items) expect(x.sub.length).toBeLessThanOrEqual(28);
    for (const s of DESK.handbook.intro) expect(s.length).toBeLessThanOrEqual(90);
  });
});

describe('deskPick', () => {
  it('bir önceki satır art arda gelmez', () => {
    for (let i = 0; i < 20; i++) {
      const r = i / 20,
        a = deskPick('greet', [], r)!;
      const b = deskPick('greet', [a.id], r)!;
      expect(b.id).not.toBe(a.id);
    }
  });
  it('kimlik havuz.sıra, metin havuzdan', () => {
    const p = deskPick('close', [], 0)!;
    expect(p.id).toMatch(/^close\.\d$/);
    expect(DESK.close[Number(p.id.split('.')[1])]).toBe(p.text);
    expect(deskLineId('intro', 2)).toBe('intro.2');
  });
  it('bozuk zar (NaN, 1, negatif) çökmez', () => {
    for (const r of [NaN, 1, -3, Infinity]) expect(deskPick('intro', [], r)).not.toBeNull();
  });
  it('onaysız veride balon/giriş yok', () => {
    expect(deskPick('greet', [], 0.3, OFF)).toBeNull();
    expect(deskHint(OFF)).toBeNull();
    expect(deskItemLine('settings', OFF)).toBeNull();
    expect(deskItemLine('about')).toBe("Hakkımızda burada. Hakkınızdaki Sicil'de.");
  });
});

describe('hintShown', () => {
  it('ilk sn görünmez, sonra on/every döngüsü', () => {
    expect(hintShown(0)).toBe(false);
    expect(hintShown(HINT_TIME.first + 0.1)).toBe(true);
    expect(hintShown(HINT_TIME.first + HINT_TIME.on + 0.1)).toBe(false);
    expect(hintShown(HINT_TIME.first + HINT_TIME.every + 0.1)).toBe(true);
    expect(hintShown(NaN)).toBe(false);
  });
});
