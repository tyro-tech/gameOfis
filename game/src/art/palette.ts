/**
 * Ana palet (docs/art/graphics-roadmap.md §2): dışarıdan gelen her görsel (paketler, AI taslakları) ve yeni çizimler
 * bu renklere indirilir; tek palet, dağınık kaynakları tek stile bağlar. Hazır Resurrect 64 denendi (2026-11-30):
 * açık bej/haki tonu olmadığı için Mahmut'un gömleği ve Pınar'ın kabanı ten rengine döndü; bu yüzden palet
 * kendi sanatımızdan çıkarıldı. Outline (#15171c) her zaman korunur. Eşleme algısal (OKLab), önbellekli.
 */
import PALETTE from './palette.json';

/**
 * OF!İŞ paleti: atlasın 304 renginden algısal k-means ile çıkarılan 48 renk (`derived`, tools/palette.mjs --make)
 * + sabit vurgu renkleri (`accents`: arayüz, karakter, boss renkleri; az kullanıldıkları için k-means'te kaybolurlar).
 * Kendi atlasımız palete indirilmez (zaten tek stil); hedef dışarıdan gelen paketler, AI taslakları, yeni çizimler.
 */
export const OFIS: string[] = [...PALETTE.derived, ...PALETTE.accents];
/** zemin tonları (`palette.json floor`, Mülakat modern katı): yalnız zemin karolarında; OFIS'e ve indirgemeye girmez */
export const FLOOR_TONES: string[] = PALETTE.floor.tones;
/** palet dışı korunan renkler (outline) */
export const KEEP = ['15171c'];

const hex = (h: string) => [
  parseInt(h.slice(0, 2), 16),
  parseInt(h.slice(2, 4), 16),
  parseInt(h.slice(4, 6), 16),
];
const lin = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};
/** sRGB → OKLab */
export function oklab(r: number, g: number, b: number): [number, number, number] {
  const R = lin(r),
    G = lin(g),
    B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B),
    m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B),
    s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
const PAL = [...OFIS, ...KEEP].map((h) => {
  const c = hex(h);
  return { c, lab: oklab(c[0], c[1], c[2]) };
});
const cache = new Map<number, number>();
/** En yakın palet rengi (0xRRGGBB). */
export function nearest(r: number, g: number, b: number): number {
  const key = (r << 16) | (g << 8) | b;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const [L, A, B] = oklab(r, g, b);
  let best = 0,
    bd = Infinity;
  for (const p of PAL) {
    // açıklığa biraz daha ağırlık: pixel art'ta ton farkından çok değer (value) okunur
    const d = 1.4 * (p.lab[0] - L) ** 2 + (p.lab[1] - A) ** 2 + (p.lab[2] - B) ** 2;
    if (d < bd) {
      bd = d;
      best = (p.c[0] << 16) | (p.c[1] << 8) | p.c[2];
    }
  }
  cache.set(key, best);
  return best;
}
/** RGBA piksel dizisini yerinde palete indirir (saydam pikseller ve alfa korunur). */
export function quantize(d: Uint8ClampedArray) {
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const c = nearest(d[i], d[i + 1], d[i + 2]);
    d[i] = c >> 16;
    d[i + 1] = (c >> 8) & 255;
    d[i + 2] = c & 255;
  }
}
/** Tuvali yerinde palete indirir. */
export function quantizeCanvas(cv: HTMLCanvasElement) {
  const g = cv.getContext('2d');
  if (!g || !cv.width || !cv.height) return;
  const im = g.getImageData(0, 0, cv.width, cv.height);
  quantize(im.data);
  g.putImageData(im, 0, 0);
}
