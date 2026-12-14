import { describe, expect, it } from 'vitest';
import { HIDDEN } from './catalog';
import { handbookView, HANDBOOK_TABS, LOCKED, nextTab, UNSEEN, type HandbookRow } from './handbook';
import { ORDER } from './unlocks';
import { PERSONA } from '../data';

const rows = (L: unknown[]) => L.filter((x): x is HandbookRow => 'name' in (x as object));

describe('handbookView', () => {
  it('Personel: açılmış lakap + tanım, kilitli ad gizli', () => {
    const v = handbookView({ unlocked: ['pinar', 'serkan'], seen: {} });
    const s = rows(v.tabs.staff);
    expect(s).toHaveLength(ORDER.length);
    expect(s[0].name).toBe(PERSONA.pinar.lakap);
    expect(s[0].body).toBe(PERSONA.pinar.txt);
    const locked = s.filter((r) => r.dim);
    expect(locked.length).toBe(ORDER.length - 2);
    for (const r of locked) {
      expect(r.name).toBe(HIDDEN);
      expect(r.sub).toBe(LOCKED);
    }
    expect(v.count.staff).toEqual({ have: 2, total: ORDER.length });
  });
  it('gizli persona (Murat) kilitliyken koşulu da gizli', () => {
    const v = handbookView({ unlocked: [], seen: {} });
    const m = rows(v.tabs.staff)[ORDER.indexOf('murat')];
    expect(m.name).toBe(HIDDEN);
    expect(m.body).toBeNull();
  });
  it('görülmeyen düşman/silah adı gizli, açıklama yok', () => {
    const v = handbookView({ unlocked: [], seen: {} });
    for (const r of [...rows(v.tabs.enemies), ...rows(v.tabs.weapons)]) {
      expect(r.name).toBe(HIDDEN);
      expect(r.sub).toBe(UNSEEN);
      expect(r.body).toBeNull();
    }
    expect(v.count.weapons.have).toBe(0);
  });
  it("'all' her şeyi açar; düşman sekmesinde Boss ve Düşman başlıkları", () => {
    const v = handbookView({ unlocked: [...ORDER], seen: 'all' });
    expect(v.tabs.enemies[0]).toEqual({ head: 'Boss' });
    expect(v.tabs.enemies.some((x) => 'head' in x && x.head === 'Düşman')).toBe(true);
    for (const r of rows(v.tabs.weapons)) {
      expect(r.name).not.toBe(HIDDEN);
      expect(r.body).toBeTruthy();
    }
    expect(v.count.enemies.have).toBe(v.count.enemies.total);
  });
});

describe('nextTab', () => {
  it('sarar', () => {
    expect(nextTab('staff', 1)).toBe('enemies');
    expect(nextTab('staff', -1)).toBe('weapons');
    expect(nextTab('weapons', 1)).toBe('staff');
    expect(HANDBOOK_TABS).toHaveLength(3);
  });
});
