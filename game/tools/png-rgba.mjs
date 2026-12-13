// PNG yardımcıları (RGBA 8 bit, taramasız; yalnız Node zlib): pxfx hazırlık araçları (boss T8b, kahraman T9).
import { readFileSync } from 'node:fs';
import { inflateSync, deflateSync, crc32 } from 'node:zlib';

/** RGBA 8 bit, taramasız PNG çöz. */
export function decode(file) {
  const b = readFileSync(file);
  const w = b.readUInt32BE(16),
    h = b.readUInt32BE(20);
  if (b[24] !== 8 || b[25] !== 6 || b[28] !== 0) throw new Error(`${file}: RGBA8 taramasız değil`);
  const idat = [];
  for (let i = 8; i < b.length;) {
    const len = b.readUInt32BE(i),
      tag = b.subarray(i + 4, i + 8).toString('latin1');
    if (tag === 'IDAT') idat.push(b.subarray(i + 8, i + 8 + len));
    i += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)),
    st = w * 4,
    px = Buffer.alloc(st * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)];
    for (let x = 0; x < st; x++) {
      const v = raw[y * (st + 1) + 1 + x],
        a = x >= 4 ? px[y * st + x - 4] : 0,
        u = y > 0 ? px[(y - 1) * st + x] : 0,
        c = x >= 4 && y > 0 ? px[(y - 1) * st + x - 4] : 0,
        pa = Math.abs(u - c),
        pb = Math.abs(a - c),
        pc = Math.abs(a + u - 2 * c),
        pr = pa <= pb && pa <= pc ? a : pb <= pc ? u : c;
      px[y * st + x] = (v + [0, a, u, (a + u) >> 1, pr][f]) & 255;
    }
  }
  return { w, h, px };
}
export function encode({ w, h, px }) {
  const chunk = (t, d) => {
    const l = Buffer.alloc(4),
      c = Buffer.alloc(4),
      td = Buffer.concat([Buffer.from(t, 'latin1'), d]);
    l.writeUInt32BE(d.length);
    c.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([l, td, c]);
  };
  const hd = Buffer.alloc(13);
  hd.writeUInt32BE(w, 0);
  hd.writeUInt32BE(h, 4);
  hd[8] = 8;
  hd[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', hd),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
export const hex = (s) => [
  parseInt(s.slice(0, 2), 16),
  parseInt(s.slice(2, 4), 16),
  parseInt(s.slice(4, 6), 16),
];
export const OL = hex('15171c');
export const get = (im, x, y) => im.px.readUInt32BE((y * im.w + x) * 4);
export const set = (im, x, y, rgb, a = 255) => {
  const i = (y * im.w + x) * 4;
  im.px[i] = rgb[0];
  im.px[i + 1] = rgb[1];
  im.px[i + 2] = rgb[2];
  im.px[i + 3] = a;
};
export const isOl = (v) => (v & 255) === 255 && v >>> 8 === 0x15171c;

/** Kare içinde 1 px dış çizgi: saydam piksel, çizgi olmayan opak 4-komşuya değiyorsa #15171c. */
export function outline(im, fw) {
  const add = [];
  for (let y = 0; y < im.h; y++)
    for (let x = 0; x < im.w; x++) {
      if ((get(im, x, y) & 255) !== 0) continue;
      const f0 = Math.floor(x / fw) * fw;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const X = x + dx,
          Y = y + dy;
        if (X < f0 || X >= f0 + fw || Y < 0 || Y >= im.h) continue;
        const v = get(im, X, Y);
        if ((v & 255) !== 0 && !isOl(v)) {
          add.push([x, y]);
          break;
        }
      }
    }
  for (const [x, y] of add) set(im, x, y, OL);
  return add.length;
}
export function recolor(im, from, to) {
  const f = parseInt(from, 16),
    t = hex(to);
  let n = 0;
  for (let y = 0; y < im.h; y++)
    for (let x = 0; x < im.w; x++) {
      const v = get(im, x, y);
      if ((v & 255) !== 0 && v >>> 8 === f) {
        set(im, x, y, t);
        n++;
      }
    }
  return n;
}
