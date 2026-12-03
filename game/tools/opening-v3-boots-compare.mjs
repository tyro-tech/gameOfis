// Bot / bacak yakın çekim önce·sonra ×8 (kart FO1b): güneşli + fırtına, eski sahne dosyası argümanla verilir.
// Çalıştır (repo kökünden): git show <eski>:game/src/art/opening-v3.ts > game/src/art/opening-v3.prev.ts &&
//   node game/tools/opening-v3-boots-compare.mjs game/src/art/opening-v3.prev.ts   (sonra .prev.ts'yi sil)
// Tarayıcı ve ses yok. Çıktı: pinar-boots-x8.png
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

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
  const len = Buffer.alloc(4),
    td = Buffer.concat([Buffer.from(type), data]),
    c = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
function png(file, rgba, w, h) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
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

// çıktılar ve girdiler belge klasöründe kalır (ADR 0015: araç game/tools/'ta)
const HERE = join(dirname(fileURLToPath(import.meta.url)), '../../docs/art/2026-12-03-opening-v3');
const ROOT = resolve(HERE, '../../..');
const NOW = await import(pathToFileURL(join(ROOT, 'game/src/art/opening-v3.ts')).href);
const OLD = process.argv[2] ? await import(pathToFileURL(resolve(process.argv[2])).href) : null;
const K = 8,
  CW = 44,
  CH = 60,
  GAP = 6;
const STORM = { storm: 1, rain: 1, led: 'ok', gate: 1 };
const shot = (mod, st) => {
  const sc = new mod.OpeningV3(201, 437),
    L = sc.L,
    d = sc.render({ t: 900, ...st }),
    x0 = L.cx + 6,
    y0 = L.feetY - 56;
  return (x, y) => d.subarray(((y0 + y) * L.W + x0 + x) * 4, ((y0 + y) * L.W + x0 + x) * 4 + 4);
};
const cells = [];
for (const st of [{}, STORM]) {
  if (OLD) cells.push(shot(OLD, st));
  cells.push(shot(NOW, st));
}
const fw = CW * K,
  W = cells.length * (fw + GAP) - GAP,
  H = CH * K,
  o = new Uint8ClampedArray(W * H * 4);
for (let i = 0; i < o.length; i += 4) o.set([21, 23, 28, 255], i);
cells.forEach((get, i) => {
  for (let y = 0; y < H; y++)
    for (let x = 0; x < fw; x++)
      o.set(get(Math.floor(x / K), Math.floor(y / K)), (y * W + i * (fw + GAP) + x) * 4);
});
png(join(HERE, 'pinar-boots-x8.png'), o, W, H);
console.log(
  'bot yakın çekim →',
  join(HERE, 'pinar-boots-x8.png'),
  OLD ? '(önce · sonra, güneşli · fırtına)' : '',
);
