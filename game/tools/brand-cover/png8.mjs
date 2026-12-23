// Küçük PNG: 256 renge indirir (15 bit histogram, medyan kesim) ve paletli yazar; dış araç gerekmez.
import { crc32, deflateSync } from 'node:zlib';

/** @param {{ w: number, h: number, px: Buffer }} im RGBA */
export function encode8({ w, h, px }, colors = 256) {
  const n = new Float64Array(32768);
  const sum = [new Float64Array(32768), new Float64Array(32768), new Float64Array(32768)];
  const key = (i) => ((px[i] >> 3) << 10) | ((px[i + 1] >> 3) << 5) | (px[i + 2] >> 3);
  for (let i = 0; i < px.length; i += 4) {
    const k = key(i);
    n[k]++;
    for (let c = 0; c < 3; c++) sum[c][k] += px[i + c];
  }
  const pts = [];
  for (let k = 0; k < 32768; k++) if (n[k]) pts.push({ k, n: n[k], v: sum.map((s) => s[k] / n[k]) });
  const box = (p) => {
    const total = p.reduce((a, q) => a + q.n, 0);
    const mean = [0, 1, 2].map((c) => p.reduce((a, q) => a + q.v[c] * q.n, 0) / total);
    const vari = [0, 1, 2].map((c) => p.reduce((a, q) => a + q.n * (q.v[c] - mean[c]) ** 2, 0));
    const axis = vari.indexOf(Math.max(...vari));
    return { p, mean, axis, err: p.length > 1 ? vari[axis] : 0 };
  };
  const boxes = [box(pts)];
  while (boxes.length < colors) {
    const i = boxes.reduce((m, b, j) => (b.err > boxes[m].err ? j : m), 0);
    const b = boxes[i];
    if (!b.err) break;
    const lo = b.p.filter((q) => q.v[b.axis] <= b.mean[b.axis]);
    const hi = b.p.filter((q) => q.v[b.axis] > b.mean[b.axis]);
    boxes.splice(i, 1, box(lo), box(hi));
  }
  const lut = new Uint8Array(32768);
  for (const q of pts) {
    let best = 0,
      d = Infinity;
    for (let j = 0; j < boxes.length; j++) {
      const m = boxes[j].mean;
      const e = (m[0] - q.v[0]) ** 2 + (m[1] - q.v[1]) ** 2 + (m[2] - q.v[2]) ** 2;
      if (e < d) {
        d = e;
        best = j;
      }
    }
    lut[q.k] = best;
  }
  const raw = Buffer.alloc((w + 1) * h);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) raw[y * (w + 1) + 1 + x] = lut[key(i)];
  const chunk = (t, d) => {
    const body = Buffer.concat([Buffer.from(t, 'latin1'), d]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(d.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('PLTE', Buffer.from(boxes.flatMap((b) => b.mean.map(Math.round)))),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
