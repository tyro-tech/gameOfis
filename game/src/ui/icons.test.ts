import { describe, expect, it } from 'vitest';
import { EVOS, PD, TRADE, UPG, UPG_F2, UPG_F3, WD } from '../data';
import { ICONS } from './icons';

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
