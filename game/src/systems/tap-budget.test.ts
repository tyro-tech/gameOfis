// Dokunuş bütçesi (ADR 0019 §4): tutanaktan 09:00'a hızlı oyuncunun dokunuşu bugünküyle aynı ya da az. Sahne Faz 3'te
// gelince `game/tests/hub.mjs` aynı `TapLog` ile gerçek sayıyı ölçer; buradaki model onun tabanı ve sınırıdır.
import { describe, expect, it } from 'vitest';
import { TAP_BASE, TapLog, fastPath, tapCount } from './tap-budget';

describe('model', () => {
  it('bugünkü yol (merkez yok, Mesai Kartı var) = taban 3', () => {
    const p = fastPath({ hub: false, card: true });
    expect(p.map((s) => s.screen)).toEqual(['tutanak', 'morning', 'card', 'shift']);
    expect(tapCount(p)).toBe(TAP_BASE);
  });
  it("Hikâye merkezi: Mesai Kartı Hikâye'de yoksa bütçe aşılmaz", () => {
    const p = fastPath({ hub: true, card: false });
    expect(p.map((s) => s.screen)).toEqual(['tutanak', 'hub', 'morning', 'shift']);
    expect(tapCount(p)).toBeLessThanOrEqual(TAP_BASE);
  });
  it('bekçi: merkez + Mesai Kartı birlikte bütçeyi aşar (Faz 3 tasarımı bunu seçemez)', () => {
    expect(tapCount(fastPath({ hub: true, card: true }))).toBeGreaterThan(TAP_BASE);
  });
});

describe('TapLog (headless sayaç)', () => {
  it('iki ekran arasındaki dokunuşu sayar; son girişten başlar', () => {
    const t = new TapLog();
    t.enter('tutanak');
    t.tap('tutanak'); // eski tur
    t.enter('morning');
    t.enter('shift');
    t.enter('tutanak');
    t.tap('tutanak');
    t.enter('hub');
    t.tap('hub');
    t.enter('morning');
    t.tap('morning');
    t.enter('shift');
    expect(t.between('tutanak', 'shift')).toBe(3);
    expect(t.between('hub', 'shift')).toBe(2);
  });
  it('yol yoksa null; temizlenir', () => {
    const t = new TapLog();
    expect(t.between('tutanak', 'shift')).toBeNull();
    t.enter('tutanak');
    t.tap('tutanak');
    expect(t.between('tutanak', 'shift')).toBeNull(); // mesaiye varılmadı
    t.clear();
    t.enter('tutanak');
    t.enter('shift');
    expect(t.between('tutanak', 'shift')).toBe(0);
  });
});
