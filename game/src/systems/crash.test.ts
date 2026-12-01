import { describe, expect, it } from 'vitest';
import { ErrorGate, LockWatch, errInfo, liveSpeaker, pruneDead } from './crash';

describe('ErrorGate (duraklatma kararı)', () => {
  it('tek tük hata oyunu durdurmaz', () => {
    const g = new ErrorGate(8, 3000);
    for (let i = 0; i < 20; i++) expect(g.hit(i * 1000)).toBe('skip'); // saniyede bir: pencerede en çok 4
  });
  it('her karede tekrar eden hata kısa sürede durdurur', () => {
    const g = new ErrorGate(8, 3000);
    const r = Array.from({ length: 8 }, (_, i) => g.hit(i * 16));
    expect(r.slice(0, 7).every((x) => x === 'skip')).toBe(true);
    expect(r[7]).toBe('halt');
  });
  it('reset sonrası sayaç baştan', () => {
    const g = new ErrorGate(3, 1000);
    g.hit(0);
    g.hit(1);
    g.reset();
    expect(g.hit(2)).toBe('skip');
    expect(g.hit(3)).toBe('skip');
    expect(g.hit(4)).toBe('halt');
  });
});

describe('errInfo', () => {
  it('Error: mesaj, yığın, yer, sahneler', () => {
    const e = new TypeError("Cannot read properties of undefined (reading 'currentAnim')");
    const i = errInfo(e, 'step', ['Game', 'UI'], new Date('2026-12-01T10:00:00Z'), 3);
    expect(i.msg).toContain('currentAnim');
    expect(i.stack).toContain('TypeError');
    expect(i).toMatchObject({ where: 'step', scenes: ['Game', 'UI'], at: '2026-12-01T10:00:00.000Z', n: 3 });
  });
  it('Error olmayan değerler (string, undefined) de kaydedilir', () => {
    expect(errInfo('bozuk', 'promise', [], new Date(0)).msg).toBe('bozuk');
    expect(errInfo(undefined, 'promise', [], new Date(0)).msg).toBe('bilinmeyen hata');
  });
});

describe('liveSpeaker (ölmüş konuşmacı filtresi)', () => {
  it("canlı düşman ve sprite'sız konuşan (kahraman) konuşur", () => {
    expect(liveSpeaker({ spr: { active: true } })).toBe(true);
    expect(liveSpeaker({})).toBe(true);
  });
  it("ölmüş, gitmiş ya da sprite'ı yok edilmiş konuşmaz", () => {
    expect(liveSpeaker({ dead: true, spr: { active: true } })).toBe(false);
    expect(liveSpeaker({ gone: true })).toBe(false);
    expect(liveSpeaker({ spr: { active: false } })).toBe(false); // Phaser destroy → active false
  });
});

describe('LockWatch (kalıcı kilit bekçisi)', () => {
  it('kilit sınırı aşınca bir kez true, sonra sayaç sıfır', () => {
    const w = new LockWatch(6);
    let fired = 0;
    for (let i = 0; i < 60 * 7; i++) if (w.tick(true, 1 / 60)) fired++;
    expect(fired).toBe(1);
  });
  it('kilit kalkınca süre sıfırlanır (normal giriş kartı 3,8 sn tetiklemez)', () => {
    const w = new LockWatch(6);
    for (let k = 0; k < 5; k++) {
      for (let i = 0; i < 60 * 4; i++) expect(w.tick(true, 1 / 60)).toBe(false);
      w.tick(false, 1 / 60);
    }
  });
});

describe('pruneDead (perk öldürmesinden sonra ölü kalmaz)', () => {
  it('updEnemies süzgecinden sonra ölen öfkeli Bedo listeden çıkar, sıra korunur', () => {
    const z1 = { type: 'zombie' },
      bedo: { type: string; angry: boolean; dead?: boolean } = { type: 'bedo', angry: true },
      z2 = { type: 'zombie' };
    let en: { type: string; dead?: boolean }[] = [z1, bedo, z2];
    en = pruneDead(en); // updEnemies sonu: kimse ölü değil
    bedo.dead = true; // perkStep: Sınır dalgası Bedo'yu öldürür (kill → sprite destroy)
    en = pruneDead(en); // adım sonu süzgeci
    expect(en).toEqual([z1, z2]);
    expect(en.some((e) => e.dead)).toBe(false);
  });
  it('ölü yoksa aynı dizi döner (gereksiz kopya yok)', () => {
    const a = [{ dead: false }, {}];
    expect(pruneDead(a)).toBe(a);
  });
});
