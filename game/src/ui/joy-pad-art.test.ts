import { describe, expect, it } from 'vitest';
import { KIT } from './kit-ink';
import { PAD } from './play-zones';
import { aimIndex, aimPixels, PAD_ART, padPixels, type PadPixels } from './joy-pad-art';

const { rim, drop } = PAD_ART;
const alpha = (p: PadPixels, x: number, y: number) => p.px[(y * p.w + x) * 4 + 3];
const rgb = (p: PadPixels, x: number, y: number) =>
  '#' +
  [...p.px.slice((y * p.w + x) * 4, (y * p.w + x) * 4 + 3)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('');
/** dolu piksellerin ağırlık merkezi (merkeze göre) */
const mass = (p: PadPixels) => {
  let sx = 0,
    sy = 0;
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (!alpha(p, x, y)) continue;
      sx += x + 0.5 - p.w / 2;
      sy += y + 0.5 - p.h / 2;
    }
  return { x: sx, y: sy };
};

describe('F5S joystick çizimi', () => {
  it('ölçü: taban ve topuz tam sayı sanat pikseliyle PAD ölçüsüne denk; pay taban dışında', () => {
    expect(PAD_ART.base * PAD.art).toBe(PAD.d);
    expect(PAD_ART.knob * PAD.art).toBe(PAD.knob);
    expect(padPixels('base').w).toBe(PAD_ART.base + 2 * rim);
    expect(padPixels('lit').w).toBe(PAD_ART.base + 2 * rim);
    expect(aimPixels(0).w).toBe(PAD_ART.base + 2 * rim);
    expect(padPixels('knob').w).toBe(PAD_ART.knob + 2 * drop);
    // yön oku ekran kenarı payının içinde kalır
    expect(rim * PAD.art).toBeLessThanOrEqual(PAD.inset);
  });
  it('taban: köşeler boş, mürekkep kontur, disk düşmanı örtmeyecek kadar saydam, dört yön oku simetrik', () => {
    const b = padPixels('base'),
      n = b.w,
      h = n / 2;
    expect(alpha(b, 0, 0)).toBe(0);
    expect(rgb(b, rim, h)).toBe(KIT.ink);
    const mid = alpha(b, h, h);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(110);
    const up = alpha(b, h, h - 22);
    expect(up).toBeGreaterThan(mid);
    expect([alpha(b, h + 21, h), alpha(b, h - 1, h + 21), alpha(b, h - 22, h - 1)]).toEqual([up, up, up]);
  });
  it('basılı taban dururkenden belirgin; topuz opak, konturlu, ışık sol üstten, gölge sağ altta', () => {
    const b = padPixels('base'),
      l = padPixels('lit'),
      h = l.w / 2;
    for (const x of [rim, rim + 2, h]) expect(alpha(l, x, h)).toBeGreaterThan(alpha(b, x, h));
    const k = padPixels('knob'),
      c = k.w / 2;
    expect(alpha(k, 0, 0)).toBe(0);
    expect(alpha(k, c, c)).toBe(255);
    expect(rgb(k, drop, c)).toBe(KIT.ink);
    expect(rgb(k, c - 7, c - 7)).toBe(KIT.paperHi);
    expect(rgb(k, c + 7, c + 7)).toBe(KIT.paperSh);
    expect(alpha(k, k.w - 1, c + 2)).toBeGreaterThan(0);
    expect(alpha(k, 0, c - 2)).toBe(0);
  });
  it('yön: 16 yönün her birinde vurgu o yana düşer, halkanın dışına taşar, merkezi örtmez', () => {
    for (let i = 0; i < PAD_ART.dirs; i++) {
      const a = (i / PAD_ART.dirs) * Math.PI * 2,
        p = aimPixels(i),
        m = mass(p),
        h = p.w / 2,
        at = (r: number) => alpha(p, Math.floor(h + Math.cos(a) * r), Math.floor(h + Math.sin(a) * r));
      expect(aimIndex(Math.cos(a), Math.sin(a))).toBe(i);
      expect(aimIndex(m.x, m.y), `yön ${i}`).toBe(i);
      expect(at(PAD_ART.base / 2 + 3), `ok ${i}`).toBe(255);
      expect(at(0)).toBe(0);
      expect(at(-PAD_ART.base / 2 + 2)).toBe(0);
    }
  });
});
