// Boydan figürleri (sahneli karakter seçimi) oyunun okuduğu PNG şeritlere gömer: tek kare 0,5–5 sn çizilir, oyunda asla
// çizilmez. Kaynak `src/art/stage-look.ts STAGE`; yeni kayıt = betiği yeniden çalıştır, oyunda kod değişmez.
//   npm run game:stage               → game/public/assets/stage-<id>.png (bekleyiş kareleri yan yana, ortak kutuya
//                                      kırpılmış) + kaydında `move` varsa stage-<id>-move.png (imza hareketi, kendi
//                                      kutusuna kırpılmış) + stage-sil.png (yarım boy siluetler, yüklenirken) + stage.json
//   npm run game:stage -- <klasör>   → aynıları, verilen klasöre
// Güncelliği `src/ui/stage-place.test.ts` korur: json `hash` = figür kaynaklarının (sahneler hariç) paketlenmiş özeti.
import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { encode } from './png-rgba.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  entry = path.join(root, 'src/art/stage-look.ts'),
  opts = { bundle: true, format: 'esm', write: false, logLevel: 'error' };

/**
 * figür çizimlerinin özeti: sahne dosyaları dışarıda (onlar oyunda çizilir); yorum, biçim ve tip etkisiz (adlar
 * kısaltılmaz: esbuild kısa adları kaynaktaki harf sıklığına göre seçer, tip eklemek bile özeti değiştirirdi)
 */
export async function stageHash() {
  const r = await build({
    ...opts,
    entryPoints: [entry],
    minifyWhitespace: true,
    minifySyntax: true,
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
/** kareler → ortak kutuya kırpılmış yan yana şerit; `foot` kırpılmış karede eksen / taban noktası */
function stripOf(frames, foot) {
  const { w: W, h: H } = frames[0],
    px = frames.map((f) => f.pixels()),
    [x0, y0, x1, y1] = boxOf(px, W, H),
    w = x1 - x0,
    h = y1 - y0,
    img = blank(w * px.length, h);
  px.forEach((d, i) => {
    for (let y = 0; y < h; y++) {
      const at = ((y0 + y) * W + x0) * 4;
      img.px.set(d.subarray(at, at + w * 4), (y * img.w + i * w) * 4);
    }
  });
  return { img, file: encode(img), cell: { n: px.length, w, h, foot: [foot[0] - x0, foot[1] - y0] } };
}
const say = (what, { img, file, cell }, t0) =>
  console.log(
    `${what}: ${cell.n} kare ${cell.w}×${cell.h} · ${(file.length / 1024).toFixed(0)} KB · doku ${(img.px.length / 1024 / 1024).toFixed(1)} MB · ${((Date.now() - t0) / 1000).toFixed(1)} sn`,
  );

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
      idle = stripOf(
        q.idle.map((mk) => mk()),
        q.foot,
      ),
      { w, h } = idle.cell,
      { img } = idle;
    writeFileSync(path.join(out, `stage-${id}.png`), idle.file);
    // yarım boy siluet: 2×2'nin herhangi biri doluysa dolu
    const s = blank(Math.ceil(w / 2), Math.ceil(h / 2));
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (img.px[(y * img.w + x) * 4 + 3]) s.px.set([14, 12, 22, 255], ((y >> 1) * s.w + (x >> 1)) * 4);
    who[id] = { ...idle.cell, cx: q.cx ?? 284, rim: q.rim };
    sils.push([id, s]);
    say(id, idle, t0);
    const file = path.join(out, `stage-${id}-move.png`),
      t1 = Date.now();
    if (!q.move) {
      rmSync(file, { force: true });
      continue;
    }
    const move = stripOf(
      q.move.frames.map((mk) => mk()),
      q.foot,
    );
    writeFileSync(file, move.file);
    who[id].move = { ...move.cell, ms: [...q.move.ms], hit: q.move.hit };
    say(`${id} hareket`, move, t1);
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
