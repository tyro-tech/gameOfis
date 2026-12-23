// Bağımlılıksız PNG / GIF yazıcı (kare araçları ortak): `png`, `gif`, tam sayı ölçek `scale`, `crop`. Tarayıcı ve ses yok.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

// ---- PNG
const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
/** tam sayı ölçekle büyüt (en yakın komşu) */
export function scale(rgba, w, h, k) {
  const o = new Uint8ClampedArray(w * k * h * k * 4);
  for (let y = 0; y < h * k; y++)
    for (let x = 0; x < w * k; x++) {
      const s = ((Math.floor(y / k) * w + Math.floor(x / k)) * 4) | 0,
        d = (y * w * k + x) * 4;
      o[d] = rgba[s];
      o[d + 1] = rgba[s + 1];
      o[d + 2] = rgba[s + 2];
      o[d + 3] = 255;
    }
  return { d: o, w: w * k, h: h * k };
}
export function crop(rgba, w, x0, y0, cw, ch) {
  const o = new Uint8ClampedArray(cw * ch * 4);
  for (let y = 0; y < ch; y++)
    o.set(rgba.subarray(((y0 + y) * w + x0) * 4, ((y0 + y) * w + x0 + cw) * 4), y * cw * 4);
  return o;
}
export function png(file, rgba, w, h) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++)
    Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  writeFileSync(
    file,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr),
      chunk('IDAT', deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}

// ---- GIF (kare başına yerel palet, LZW)
function quant(rgba) {
  const n = rgba.length / 4,
    key = (i, sh) => ((rgba[i * 4] >> sh) << 16) | ((rgba[i * 4 + 1] >> sh) << 8) | (rgba[i * 4 + 2] >> sh);
  for (const sh of [0, 1, 2, 3, 4]) {
    const cnt = new Map();
    for (let i = 0; i < n; i++) cnt.set(key(i, sh), (cnt.get(key(i, sh)) ?? 0) + 1);
    if (cnt.size > 256 && sh < 4) continue;
    const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 256),
      idx = new Map(top.map(([k], i) => [k, i])),
      pal = new Uint8Array(768),
      mid = sh ? 1 << (sh - 1) : 0;
    top.forEach(([k], i) => {
      pal[i * 3] = Math.min(255, (((k >> 16) & 255) << sh) + mid);
      pal[i * 3 + 1] = Math.min(255, (((k >> 8) & 255) << sh) + mid);
      pal[i * 3 + 2] = Math.min(255, ((k & 255) << sh) + mid);
    });
    const px = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      let j = idx.get(key(i, sh));
      if (j === undefined) {
        let best = 1e9;
        for (let q = 0; q < top.length; q++) {
          const d =
            Math.abs(pal[q * 3] - rgba[i * 4]) +
            Math.abs(pal[q * 3 + 1] - rgba[i * 4 + 1]) +
            Math.abs(pal[q * 3 + 2] - rgba[i * 4 + 2]);
          if (d < best) {
            best = d;
            j = q;
          }
        }
        idx.set(key(i, sh), j);
      }
      px[i] = j;
    }
    return { pal, px };
  }
}
function lzw(px) {
  const bytes = [];
  let acc = 0,
    bits = 0,
    size = 9,
    next = 258,
    dict = new Map();
  const emit = (c) => {
    acc |= c << bits;
    bits += size;
    while (bits >= 8) {
      bytes.push(acc & 255);
      acc >>>= 8;
      bits -= 8;
    }
    if (next > (1 << size) - 1 && size < 12) size++;
  };
  emit(256);
  let cur = px[0];
  for (let i = 1; i < px.length; i++) {
    const k = px[i],
      key = (cur << 8) | k,
      hit = dict.get(key);
    if (hit !== undefined) cur = hit;
    else {
      emit(cur);
      if (next < 4096) dict.set(key, next++);
      else {
        emit(256);
        dict = new Map();
        size = 9;
        next = 258;
      }
      cur = k;
    }
  }
  emit(cur);
  emit(257);
  if (bits > 0) bytes.push(acc & 255);
  return bytes;
}
export function gif(file, frames, w, h, delayCs) {
  const parts = [Buffer.from('GIF89a'), Buffer.from([w & 255, w >> 8, h & 255, h >> 8, 0x70, 0, 0])];
  parts.push(Buffer.from([0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0]));
  for (const f of frames) {
    const { pal, px } = quant(f);
    parts.push(Buffer.from([0x21, 0xf9, 4, 0, delayCs & 255, delayCs >> 8, 0, 0]));
    parts.push(Buffer.from([0x2c, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0x87]));
    parts.push(Buffer.from(pal), Buffer.from([8]));
    const data = lzw(px);
    for (let i = 0; i < data.length; i += 255) {
      const sl = data.slice(i, i + 255);
      parts.push(Buffer.from([sl.length, ...sl]));
    }
    parts.push(Buffer.from([0]));
  }
  parts.push(Buffer.from([0x3b]));
  writeFileSync(file, Buffer.concat(parts));
}
