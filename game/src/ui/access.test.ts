import { describe, expect, it } from 'vitest';
import { exportSave, importSave } from './access';

describe('kayıt yedeği', () => {
  it('kod gidip gelir (Türkçe karakterler dahil), bozuk kod reddedilir', () => {
    const sv = { day: 7, gold: 120, seenUnlock: ['hale'], note: 'çay ğ ş İ ı ö ü' };
    const code = exportSave(sv);
    expect(code.startsWith('OFIS1:')).toBe(true);
    expect(importSave(code)).toEqual(sv);
    expect(importSave('OFIS1:bozuk!!')).toBeNull();
    expect(importSave(exportSave({ foo: 1 }))).toBeNull();
  });
});
