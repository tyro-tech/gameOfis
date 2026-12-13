import { describe, expect, it } from 'vitest';
import { EVOS, PD, TRADE, UPG, UPG_F2, UPG_F3, WD } from '../data';
import { ICONS, ICON_PX, iconBounds } from './icons';

/** T29: kartta, dükkânda ve HUD envanterinde emoji'ye düşen ikon kalmasın (`iconImage` ikon yoksa emoji çizer). */
describe('pixel ikon kapsaması', () => {
  const evo = new Set(EVOS.map((v) => v.to));
  it('her silah, pasif, takaslı, dükkân kalemi ve can kartının pixel ikonu var', () => {
    const ids = [
      ...Object.keys(WD).filter((id) => !evo.has(id)),
      ...Object.keys(PD),
      ...Object.keys(TRADE),
      ...Object.keys(UPG),
      ...Object.keys(UPG_F2),
      ...Object.keys(UPG_F3),
      'simit',
      'izin',
    ];
    expect(ids.filter((id) => !ICONS[id])).toEqual([]);
  });
  it('evrimin temel silahının ikonu var (evrim ikonu ondan üretilir)', () => {
    expect(EVOS.filter((v) => !ICONS[v.w]).map((v) => v.w)).toEqual([]);
  });
  it('ikon haritaları 18×18 dokuya dış çizgiyle sığar', () => {
    for (const [id, ic] of Object.entries(ICONS)) {
      expect(ic.rows.length, id).toBeLessThanOrEqual(16);
      for (const r of ic.rows) expect(r.length, id).toBeLessThanOrEqual(16);
    }
  });
});

// T14b: düğmede ikon görünür kutusundan ortalanır (dişli haritası 14 geniş, görünür 10 + dış çizgi)
describe('iconBounds', () => {
  it('dişli ve kapı: görünür kutu dış çizgi dahil, doku içinde', () => {
    // dişli: 9 satır, sütun 1..10 → dış çizgiyle 12 × 11; doku ofseti (18 − 14) / 2 = 2, (18 − 9) / 2 = 4
    expect(iconBounds('gear')).toEqual({ x: 2, y: 3, w: 12, h: 11 });
    // kapı: 12 satır, sütun 1..13 → 15 × 14
    expect(iconBounds('cikis')).toEqual({ x: 2, y: 2, w: 15, h: 14 });
    for (const id of Object.keys(ICONS)) {
      const b = iconBounds(id);
      expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= ICON_PX && b.y + b.h <= ICON_PX, id).toBe(true);
    }
  });
});
