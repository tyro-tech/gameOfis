// Boydan figürleri (sahneli karakter seçimi) oyunun okuduğu PNG şeritlere gömer: tek kare 0,5–5 sn çizilir, oyunda asla
// çizilmez. Kaynak `src/art/stage-look.ts STAGE`; yeni kayıt = betiği yeniden çalıştır, oyunda kod değişmez.
//   npm run game:stage               → game/public/assets/stage-<id>.png (bekleyiş kareleri yan yana, ortak kutuya
//                                      kırpılmış) + stage-sil.png (yarım boy siluetler, yüklenirken) + stage.json
//   npm run game:stage -- <klasör>   → aynıları, verilen klasöre
// Güncelliği `src/ui/stage-place.test.ts` korur: json `hash` = figür kaynaklarının (sahneler hariç) paketlenmiş özeti.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { encode } from './png-rgba.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  entry = path.join(root, 'src/art/stage-look.ts'),
  opts = { bundle: true, format: 'esm', write: false, logLevel: 'error' };

/** figür çizimlerinin özeti: sahne dosyaları dışarıda (onlar oyunda çizilir), yorum ve biçim etkisiz */
export async function stageHash() {
  const r = await build({
    ...opts,
    entryPoints: [entry],
    minify: true,
    plugins: [
      {
        name: 'scenes-out',
        setup(b) {
          b.onResolve({ filter: /-scenes?$/ }, (a) => ({ path: a.path, external: true }));
        },
      },
    ],
  });
  return createHash('sha256').update(r.outputFiles[0].text).digest('hex').slice(0, 16);
}

/** dolu piksellerin kutusu [x0, y0, x1, y1) */
function boxOf(frames, w, h) {
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (const d of frames)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (d[(y * w + x) * 4 + 3]) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x + 1);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y + 1);
        }
  return [x0, y0, x1, y1];
}
const blank = (w, h) => ({ w, h, px: Buffer.alloc(w * h * 4) });

async function main() {
  const out = path.resolve(process.argv[2] ?? path.join(root, 'public/assets')),
    tmp = path.join(tmpdir(), `stage-atlas-${process.pid}.mjs`);
  await build({ ...opts, entryPoints: [entry], write: true, outfile: tmp });
  const { STAGE } = await import(pathToFileURL(tmp).href),
    who = {},
    sils = [];
  mkdirSync(out, { recursive: true });
  for (const [id, q] of Object.entries(STAGE)) {
    const t0 = Date.now(),
      made = q.idle.map((mk) => mk()),
      { w: W, h: H } = made[0],
      px = made.map((f) => f.pixels()),
      [x0, y0, x1, y1] = boxOf(px, W, H),
      w = x1 - x0,
      h = y1 - y0,
      strip = blank(w * px.length, h);
    px.forEach((d, i) => {
      for (let y = 0; y < h; y++) {
        const at = ((y0 + y) * W + x0) * 4;
        strip.px.set(d.subarray(at, at + w * 4), (y * strip.w + i * w) * 4);
      }
    });
    const file = encode(strip);
    writeFileSync(path.join(out, `stage-${id}.png`), file);
    // yarım boy siluet: 2×2'nin herhangi biri doluysa dolu
    const s = blank(Math.ceil(w / 2), Math.ceil(h / 2));
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (px[0][((y0 + y) * W + x0 + x) * 4 + 3])
          s.px.set([14, 12, 22, 255], ((y >> 1) * s.w + (x >> 1)) * 4);
    // ayak: figürün eksen / taban noktası kırpılmış karenin içinde
    who[id] = { n: px.length, w, h, foot: [q.foot[0] - x0, q.foot[1] - y0], cx: q.cx ?? 284, rim: q.rim };
    sils.push([id, s]);
    console.log(
      `${id}: ${px.length} kare ${w}×${h} · ${(file.length / 1024).toFixed(0)} KB · doku ${(strip.px.length / 1024 / 1024).toFixed(1)} MB · ${((Date.now() - t0) / 1000).toFixed(1)} sn`,
    );
  }
  const sil = blank(
    sils.reduce((a, [, s]) => a + s.w, 0),
    Math.max(...sils.map(([, s]) => s.h)),
  );
  let x = 0;
  for (const [id, s] of sils) {
    for (let y = 0; y < s.h; y++) s.px.copy(sil.px, (y * sil.w + x) * 4, y * s.w * 4, (y + 1) * s.w * 4);
    who[id].sil = [x, 0, s.w, s.h];
    x += s.w;
  }
  writeFileSync(path.join(out, 'stage-sil.png'), encode(sil));
  writeFileSync(
    path.join(out, 'stage.json'),
    JSON.stringify({ hash: await stageHash(), who }, null, 1) + '\n',
  );
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
