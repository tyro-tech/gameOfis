#!/usr/bin/env node
// Açılış v3 önizleme kareleri (kart FO1): park (güneşli / fırtına), rüzgâr döngüsü, kart okutma, karanlık + şimşek.
// Sahne saf veri (game/src/art/opening-v3.ts), burada PNG/GIF'e yazılır; tarayıcı ve ses yok.
// Kullanım: node game/tools/opening-v3-preview.mjs [klasör] [yalnız: stills|gifs]   (Node ≥ 23.6: .ts doğrudan)
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OpeningV3, openingTimeline, v3Silhouette, V3_T } from '../src/art/opening-v3.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.argv[2] ?? path.join(here, '../../docs/art/2026-12-03-opening-v3'));
const only = process.argv[3] ?? '';
// başka araç png/gif/scale/crop için içe aktarırsa kare üretmez (yalnız doğrudan çalıştırılınca)
const main = !!process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (main) mkdirSync(out, { recursive: true });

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

// ---- kareler
const PHONE = [201, 437],
  PC = [427, 267];
const still = (name, [W, H], state, k = 3, cr) => {
  const sc = new OpeningV3(W, H);
  let d = sc.render(state),
    w = sc.L.W,
    h = sc.L.H;
  if (cr) {
    const c = cr(sc.L);
    d = crop(d, w, c[0], c[1], c[2], c[3]);
    w = c[2];
    h = c[3];
  }
  const s = scale(d, w, h, k);
  png(path.join(out, name), s.d, s.w, s.h);
  return sc.L;
};
const anim = (name, [W, H], states, k, delayCs, cr) => {
  const sc = new OpeningV3(W, H);
  let w = sc.L.W,
    h = sc.L.H;
  const c = cr ? cr(sc.L) : null;
  const frames = states.map((st) => {
    let d = sc.render(st);
    if (c) d = crop(d, sc.L.W, c[0], c[1], c[2], c[3]);
    return scale(d, c ? c[2] : w, c ? c[3] : h, k).d;
  });
  if (c) {
    w = c[2];
    h = c[3];
  }
  gif(path.join(out, name), frames, w * k, h * k, delayCs);
};
const strip = (name, [W, H], states, k, cr) => {
  const sc = new OpeningV3(W, H),
    c = cr ? cr(sc.L) : [0, 0, sc.L.W, sc.L.H],
    gap = 4,
    fw = c[2] * k,
    fh = c[3] * k,
    tw = states.length * (fw + gap) - gap,
    o = new Uint8ClampedArray(tw * fh * 4);
  for (let i = 0; i < o.length; i += 4) o.set([21, 23, 28, 255], i);
  states.forEach((st, i) => {
    const f = scale(crop(sc.render(st), sc.L.W, c[0], c[1], c[2], c[3]), c[2], c[3], k).d;
    for (let y = 0; y < fh; y++)
      o.set(f.subarray(y * fw * 4, (y + 1) * fw * 4), (y * tw + i * (fw + gap)) * 4);
  });
  png(path.join(out, name), o, tw, fh);
};
const STORM = { storm: 1, rain: 1, led: 'ok', gate: 1 };
const faceCrop = (L) => [L.cx - 24, L.feetY - 128, 48, 48];
const readerCrop = (L) => [
  Math.max(0, L.reader.x - 64),
  L.reader.y - 22,
  Math.min(L.W - Math.max(0, L.reader.x - 64), 112),
  112,
];

if (main && only !== 'gifs') {
  still('park-phone-sun.png', PHONE, { t: 900 });
  still('park-pc-sun.png', PC, { t: 900 });
  still('park-phone-storm.png', PHONE, { t: 900, ...STORM });
  still('park-pc-storm.png', PC, { t: 900, ...STORM });
  still('park-phone-flash.png', PHONE, { t: 900, ...STORM, flash: 1, bolt: { seed: 5, dx: -34, age: 0.1 } });
  still('park-pc-flash.png', PC, { t: 900, ...STORM, flash: 1, bolt: { seed: 12, dx: 30, age: 0.1 } });
  still('pinar-face-x8.png', PHONE, { t: 900 }, 8, faceCrop);
  still('pinar-seated-x5.png', PHONE, { t: 900 }, 5, (L) => [L.cx - 60, L.feetY - 130, 120, 140]);
  still('pinar-seated-storm-x5.png', PHONE, { t: 900, storm: 1 }, 5, (L) => [
    L.cx - 60,
    L.feetY - 130,
    120,
    140,
  ]);
  {
    // siluet testi: tek renk figür + gri bank ("oturuyor" okunmalı)
    const sil = v3Silhouette(),
      big = scale(sil.data, sil.w, sil.h, 5);
    png(path.join(out, 'pinar-seated-silhouette-x5.png'), big.d, big.w, big.h);
  }
  // kare dizileri (yan yana): kart okutma yakın plan ×4, karanlık geçiş ×2
  strip(
    'card-swipe-strip.png',
    PHONE,
    [-200, 200, 480, 700, 900, 1060, 1300].map((ms) => ({ t: 2000 + ms, ...openingTimeline(ms) })),
    4,
    readerCrop,
  );
  strip(
    'storm-strip-phone.png',
    PHONE,
    [1200, 1700, 2100, V3_T.bolt1 + 30, V3_T.bolt1 + 110, V3_T.bolt1 + 180, 3200, V3_T.bolt2 + 30, 4500].map(
      (ms) => ({ t: 2000 + ms, ...openingTimeline(ms) }),
    ),
    2,
  );
  strip(
    'storm-strip-pc.png',
    PC,
    [1700, V3_T.bolt1 + 30, V3_T.bolt2 + 30, 4500].map((ms) => ({ t: 2000 + ms, ...openingTimeline(ms) })),
    2,
  );
}
if (main && only !== 'stills') {
  const fps = 12,
    dt = 1000 / fps;
  // rüzgâr döngüsü: 3 sn
  anim(
    'wind-loop-phone.gif',
    PHONE,
    Array.from({ length: 30 }, (_, i) => ({ t: i * dt })),
    2,
    8,
  );
  anim(
    'wind-loop-pc.gif',
    PC,
    Array.from({ length: 30 }, (_, i) => ({ t: i * dt })),
    1,
    8,
  );
  // kart okutma (yakın plan ×4) ve tam akış: okutma → karanlık → şimşek → yağmur
  const tl = (from, to) =>
    Array.from({ length: Math.ceil((to - from) / dt) }, (_, i) => ({
      t: 2000 + from + i * dt,
      ...openingTimeline(from + i * dt),
    }));
  anim('card-swipe.gif', PHONE, tl(-400, V3_T.dark + 100), 4, 8, readerCrop);
  anim('storm-transition-phone.gif', PHONE, tl(-300, V3_T.end), 2, 8);
  anim('storm-transition-pc.gif', PC, tl(-300, V3_T.end), 1, 8);
}
if (main) console.log('açılış v3 önizleme →', out);
