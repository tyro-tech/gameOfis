/**
 * F5S görünür joystick çizimi (pixel art, kodla): taban 32×32 sanat pikseli (yarı saydam koyu disk, ince açık halka,
 * dört yön çentiği; `lit` basılıyken parlayan hâli), topuz 14×14 (dolgun, sol üstten ışık, ortada hafif çukur başlık),
 * topuz gölgesi 14×14. Saf: RGBA dizisi döner (birim testli); doku `ui/joy-pad.ts` kurar. Dış çizgi `#15171c`.
 */
export const PAD_ART = { base: 32, knob: 14 } as const;
export type PadArtKind = 'base' | 'lit' | 'knob' | 'shadow';

export interface PadPixels {
  w: number;
  h: number;
  /** RGBA, satır satır */
  px: Uint8ClampedArray;
}

const hex = (h: string): [number, number, number] => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const OUT = '#15171c';

/** Yukarıyı gösteren çentik (taban merkezine göre dx, dy); diğer yönler bunun döndürülmüşü. */
const NOTCH: [number, number][] = [
  [-1, -12],
  [0, -12],
  [-2, -11],
  [-1, -11],
  [0, -11],
  [1, -11],
  [-3, -10],
  [-2, -10],
  [1, -10],
  [2, -10],
];
/** (dx, dy) dört yönden birinin çentiğinde mi (piksel merkezine göre, -0.5 kaydırmalı ızgara) */
function notch(dx: number, dy: number) {
  const ix = Math.floor(dx),
    iy = Math.floor(dy);
  // dört döndürme: (x, y) → (y, -x-1) ızgarada; yukarı, sağ, aşağı, sol
  const rots: [number, number][] = [
    [ix, iy],
    [iy, -ix - 1],
    [-ix - 1, -iy - 1],
    [-iy - 1, ix],
  ];
  return rots.some(([x, y]) => NOTCH.some(([a, b]) => a === x && b === y));
}

export function padPixels(kind: PadArtKind): PadPixels {
  const n = kind === 'base' || kind === 'lit' ? PAD_ART.base : PAD_ART.knob,
    px = new Uint8ClampedArray(n * n * 4),
    c = n / 2;
  const set = (i: number, col: string, a: number) => {
    const [r, g, b] = hex(col);
    px.set([r, g, b, Math.round(a * 255)], i * 4);
  };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = x + 0.5 - c,
        dy = y + 0.5 - c,
        d = Math.hypot(dx, dy),
        i = y * n + x;
      if (kind === 'base' || kind === 'lit') {
        const lit = kind === 'lit';
        if (d > 16) continue;
        if (d > 15) set(i, OUT, 0.85);
        else if (d > 14) set(i, lit ? '#4fd3ff' : '#d9dfeb', lit ? 1 : 0.8);
        else if (d > 13)
          set(i, '#000000', dy < 0 ? 0.42 : 0.3); // iç gölge: üstte koyu (çukur)
        else if (notch(dx, dy)) set(i, lit ? '#ffffff' : '#d9dfeb', lit ? 0.9 : 0.6);
        else set(i, OUT, lit ? 0.46 : 0.4);
      } else if (kind === 'shadow') {
        if (d <= 7) set(i, '#000000', 0.35);
      } else {
        if (d > 7) continue;
        if (d > 6) {
          set(i, OUT, 1);
          continue;
        }
        // ışık sol üstten: -1 (gölge) … 1 (parlak)
        const s = -(dx + dy) / (6 * Math.SQRT2),
          cap = d > 3.2 && d <= 4.2; // başlığın çukur halkası bir ton koyu
        const band = s > 0.5 ? 0 : s > 0.05 ? 1 : s > -0.45 ? 2 : 3,
          ramp = ['#ffffff', '#eceef2', '#c3cad6', '#8a93a6'];
        set(i, ramp[Math.min(3, band + (cap ? 1 : 0))], 1);
      }
    }
  return { w: n, h: n, px };
}
