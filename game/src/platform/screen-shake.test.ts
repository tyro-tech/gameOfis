// T33: shakeCss ayar çarpanı. Sarsıntı kuralı (systems/shake-policy.test.ts) neyin sarsacağını söyler; bu yalnız
// Ayarlar'daki "Ekran sarsıntısı" şiddetini (Kapalı 0 / Hafif 0,5 / Tam 1) çıktıya uygular.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { shakeCss } from './screen';

// screen.ts DOM'a dokunan yerleşim modüllerini içe aktarır; burada yalnız shakeCss sınanır
vi.mock('./layout-host', () => ({ layout: { current: { s: 1 }, syncSafe: () => undefined } }));
vi.mock('./dpr', () => ({ DPR: 2 }));

const cam = () => {
  const calls: { ms: number; x: number }[] = [];
  return {
    calls,
    c: {
      width: 400,
      height: 800,
      zoom: 1,
      shake: (ms: number, v: { x: number }) => calls.push({ ms, x: v.x }),
    } as unknown as Phaser.Cameras.Scene2D.Camera,
  };
};
const level = (v: string | null) =>
  vi.stubGlobal('localStorage', { getItem: () => v, setItem: () => undefined });

describe('shakeCss ayar çarpanı', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('Tam: bugünkü yoğunluk; Hafif: yarısı; Kapalı: hiç sarsmaz', () => {
    const full = cam(),
      half = cam(),
      off = cam();
    level(null);
    shakeCss(full.c, 200, 4);
    level('h');
    shakeCss(half.c, 200, 4);
    level('0');
    shakeCss(off.c, 200, 4);
    expect(full.calls).toHaveLength(1);
    expect(full.calls[0].x).toBeGreaterThan(0);
    expect(half.calls[0].x).toBeCloseTo(full.calls[0].x / 2, 10);
    expect(off.calls).toHaveLength(0);
  });
});
