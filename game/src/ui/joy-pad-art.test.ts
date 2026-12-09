import { describe, expect, it } from 'vitest';
import { PAD } from './play-zones';
import { PAD_ART, padPixels } from './joy-pad-art';

const alpha = (p: ReturnType<typeof padPixels>, x: number, y: number) => p.px[(y * p.w + x) * 4 + 3];
const rgb = (p: ReturnType<typeof padPixels>, x: number, y: number) =>
  [...p.px.slice((y * p.w + x) * 4, (y * p.w + x) * 4 + 3)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('');

describe('F5S joystick çizimi', () => {
  it('ölçü: taban ve topuz tam sayı sanat pikseliyle PAD ölçüsüne denk', () => {
    expect(PAD_ART.base * PAD.art).toBe(PAD.d);
    expect(PAD_ART.knob * PAD.art).toBe(PAD.knob);
    expect(padPixels('base').w).toBe(PAD_ART.base);
    expect(padPixels('knob').w).toBe(PAD_ART.knob);
  });
  it('taban: köşeler boş, dış çizgi #15171c, disk yarı saydam, dört çentik simetrik', () => {
    const b = padPixels('base'),
      n = b.w;
    expect(alpha(b, 0, 0)).toBe(0);
    expect(rgb(b, 0, n / 2)).toBe('15171c');
    const mid = alpha(b, n / 2, n / 2);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(255);
    // çentik (yukarı) ve döndürülmüşleri aynı saydamlıkta, diskten açık
    const up = alpha(b, n / 2, 4),
      right = alpha(b, n - 5, n / 2),
      down = alpha(b, n / 2 - 1, n - 5),
      left = alpha(b, 4, n / 2 - 1);
    expect(up).toBeGreaterThan(mid);
    expect([right, down, left]).toEqual([up, up, up]);
  });
  it('basılı taban halkası parlak (camgöbeği), topuz opak ve dış çizgili, gölge yarı saydam', () => {
    const l = padPixels('lit');
    expect(rgb(l, 1, l.w / 2)).toBe('4fd3ff');
    const k = padPixels('knob');
    expect(alpha(k, 0, 0)).toBe(0);
    expect(alpha(k, k.w / 2, k.w / 2)).toBe(255);
    expect(rgb(k, 0, k.w / 2)).toBe('15171c');
    // ışık sol üstten: sol üst bölge sağ alttan açık
    expect(parseInt(rgb(k, 4, 4).slice(0, 2), 16)).toBeGreaterThan(parseInt(rgb(k, 9, 9).slice(0, 2), 16));
    const s = padPixels('shadow');
    expect(alpha(s, s.w / 2, s.w / 2)).toBeLessThan(128);
  });
});
