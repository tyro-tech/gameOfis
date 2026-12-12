import { readFileSync, readdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { isD2 } from './story-scenes';

/**
 * Elle çizilmiş atlas kareleri (src/art/sprites/, T23 Pınar D2): `npm run game:export` atlası prototipten yeniden
 * kurar; `tools/sprite-overrides.mjs` bu kareleri son adımda geri koyar. Bu test atlasın override kaynaklarıyla
 * piksel piksel aynı olduğunu doğrular (override adımı atlanmış bir export ya da başka bir atlas D2'yi ezerse kırmızı).
 */
const ROOT = resolve(__dirname, '../..');
const DIR = resolve(ROOT, 'src/art/sprites');
const ATLAS = resolve(ROOT, 'public/assets');

type Rgba = { w: number; h: number; px: Uint8Array };

/** Yalnız 8 bit RGBA, taramasız PNG (canvas.toDataURL ve çizim betiğinin çıktısı). */
function decodePng(buf: Buffer): Rgba {
  expect(buf.subarray(1, 4).toString()).toBe('PNG');
  let o = 8,
    w = 0,
    h = 0;
  const idat: Buffer[] = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o),
      type = buf.subarray(o + 4, o + 8).toString(),
      data = buf.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      expect([data[8], data[9], data[12]], 'RGBA8, taramasız').toEqual([8, 6, 0]);
    } else if (type === 'IDAT') idat.push(data);
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)),
    bpp = 4,
    stride = w * bpp,
    px = new Uint8Array(w * h * bpp);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)],
      src = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[y * stride + x - bpp] : 0,
        b = y > 0 ? px[(y - 1) * stride + x] : 0,
        c = x >= bpp && y > 0 ? px[(y - 1) * stride + x - bpp] : 0;
      let pr = 0;
      if (ft === 1) pr = a;
      else if (ft === 2) pr = b;
      else if (ft === 3) pr = (a + b) >> 1;
      else if (ft === 4) {
        const p = a + b - c,
          pa = Math.abs(p - a),
          pb = Math.abs(p - b),
          pc = Math.abs(p - c);
        pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[y * stride + x] = (raw[src + x] + pr) & 255;
    }
  }
  return { w, h, px };
}

const files = (d: string): string[] =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(d, e.name)) : e.name.endsWith('.png') ? [join(d, e.name)] : [],
  );

describe('elle çizilmiş atlas kareleri (src/art/sprites)', () => {
  const frames = JSON.parse(readFileSync(resolve(ATLAS, 'sprites.json'), 'utf8')).frames as Record<
    string,
    { frame: { x: number; y: number; w: number; h: number } }
  >;
  const atlas = decodePng(readFileSync(resolve(ATLAS, 'sprites.png')));
  const list = files(DIR);

  it('Pınar D2: 27 kare (idle 4, walk 6, attack 7, hit 3, death 7)', () => {
    const pinar = list.map((f) => basename(f, '.png')).filter((n) => n.startsWith('pinar_'));
    expect(pinar).toHaveLength(27);
  });

  it('her kare atlasta aynı adla, aynı boyutta ve piksel piksel aynı', () => {
    for (const f of list) {
      const name = basename(f, '.png'),
        fr = frames[name]?.frame;
      expect(fr, name).toBeDefined();
      const src = decodePng(readFileSync(f));
      expect([src.w, src.h], name).toEqual([fr.w, fr.h]);
      let bad = 0;
      for (let y = 0; y < fr.h; y++)
        for (let x = 0; x < fr.w; x++) {
          const s = (y * src.w + x) * 4,
            t = ((fr.y + y) * atlas.w + fr.x + x) * 4;
          // saydam pikselin rengi önemsiz
          if (src.px[s + 3] === 0 && atlas.px[t + 3] === 0) continue;
          for (let k = 0; k < 4; k++) if (src.px[s + k] !== atlas.px[t + k]) bad++;
        }
      expect(bad, `${name}: atlas override'dan farklı (export override adımı atlanmış olabilir)`).toBe(0);
    }
  });

  it('lyingHead D2 tanıma: Pınar tepe satırı D2, diğer kahramanlar eski kural', () => {
    const top = (name: string) => {
      const fr = frames[name].frame,
        out: number[] = [];
      for (let y = 0; y < 2; y++)
        for (let x = 0; x < fr.w; x++) {
          const t = ((fr.y + y) * atlas.w + fr.x + x) * 4;
          out.push(...atlas.px.subarray(t, t + 4));
        }
      return out;
    };
    expect(isD2(top('pinar_idle_0'))).toBe(true);
    for (const p of ['mahmut', 'ibo', 'serkan', 'hale', 'timur'])
      expect(isD2(top(`${p}_idle_0`)), p).toBe(false);
  });
});
