// Lodos/Poyraz rüzgâr şeridinin kısa boyları: çizimin ucu hasar alanında bitsin (weapons.ts, `gustPx`).
//   node game/tools/gust-trim.mjs   → game/src/assets/vfx/<lodos|poyraz>-gust-<en>.png (commit'lenir)
// Piksel ölçeklenmez: her kareden bitişik sütun bloğu çıkar, iki yaka en çok benzeyen yerden birleşir
// (rüzgâr çizgileri yatay, ek görünmez). Kuyruk ve öndeki yay olduğu gibi kalır.
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, encode } from './png-rgba.mjs';

const DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../src/assets/vfx');
const FRAMES = 10,
  AX = 8,
  /** yayın sütunundan geriye / öne dokunulmayan pay (px) */
  ARC_BACK = 10,
  ARC_FRONT = 5;
// enler `art/pxfx.ts` tablosuyla aynı (pxfx.test.ts PNG boyutunu denetler)
const CUTS = { lodos: [52, 76, 92, 110, 124], poyraz: [100, 146, 160] };

for (const [id, widths] of Object.entries(CUTS)) {
  const im = decode(resolve(DIR, `${id}-gust.png`)),
    fw = im.w / FRAMES,
    px = (f, x, y) => im.px.readUInt32BE((y * im.w + f * fw + x) * 4),
    // karenin sağ ucu (son dolu sütun + 1; boş kare 0)
    right = Array.from({ length: FRAMES }, (_, f) => {
      for (let x = fw - 1; x >= 0; x--) for (let y = 0; y < im.h; y++) if (px(f, x, y) & 255) return x + 1;
      return 0;
    }),
    rMax = Math.max(...right),
    diff = (f, a, b) => {
      let n = 0;
      for (let y = 0; y < im.h; y++) if (px(f, a, y) !== px(f, b, y)) n++;
      return n;
    };
  // öndeki beyaz yay: en uzun dikey beyaz koşunun sütunu (yoksa -1); kesilmez
  const white = (v) =>
      (v & 255) === 255 && v >>> 24 > 230 && ((v >>> 16) & 255) > 230 && ((v >>> 8) & 255) > 230,
    arc = Array.from({ length: FRAMES }, (_, f) => {
      let col = -1,
        best = 7;
      for (let x = AX; x < fw; x++)
        for (let y = 0, run = 0; y < im.h; y++) {
          run = white(px(f, x, y)) ? run + 1 : 0;
          if (run > best) [best, col] = [run, x];
        }
      return col;
    });
  for (const w of widths) {
    const out = { w: w * FRAMES, h: im.h, px: Buffer.alloc(w * FRAMES * im.h * 4) };
    for (let f = 0; f < FRAMES; f++) {
      const r = right[f],
        cut = Math.max(0, r - (w - Math.floor((rMax - r) / 3))),
        // kalan sütunlar: önce yayın gerisinden, yetmezse yayın önündeki çizgilerden çıkar
        cols = Array.from({ length: r }, (_, x) => x),
        drop = (n, lo, hi) => {
          const k = Math.min(n, Math.max(0, hi - lo));
          let best = Infinity,
            at = lo;
          for (let q = lo; k && q + k <= hi; q++) {
            const d = diff(f, q - 1, q + k - 1) + (q + k < r ? diff(f, q, q + k) : 0);
            if (d < best) [best, at] = [d, q];
          }
          return [k, at];
        },
        behind = arc[f] < 0 ? [AX + 2, r - 2] : [AX + 2, Math.max(AX + 2, arc[f] - ARC_BACK)],
        [k1, at1] = drop(cut, ...behind),
        [k2, at2] = arc[f] < 0 ? [0, 0] : drop(cut - k1, arc[f] + ARC_FRONT, r - 1);
      if (k2) cols.splice(at2, k2);
      if (k1) cols.splice(at1, k1);
      cols.slice(0, w).forEach((sx, x) => {
        for (let y = 0; y < im.h; y++) out.px.writeUInt32BE(px(f, sx, y), (y * out.w + f * w + x) * 4);
      });
    }
    writeFileSync(resolve(DIR, `${id}-gust-${w}.png`), encode(out));
  }
}
