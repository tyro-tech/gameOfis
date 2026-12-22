// Açılış parkı v3 çizimi (Cenk 2026-12-22 "park sahnesini tekrardan çizelim"), tarayıcısız kareler + süre ölçümü.
//   node game/tools/playtests/2026-12-22-park-v3-render.mjs <src klasörü> <çıktı klasörü> [ek]
//   W=195 H=422 K=1 AT=1400,3400 → sanat boyu, ölçek, anlar (ms). BENCH=1 → yalnız kurulum/kare süresi + tampon boyu.
//   Önce/sonra: eski ağacı `git archive <commit> game/src` ile çıkar, aynı betiği iki kaynakla koş.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { encode } from '../png-rgba.mjs';

const game = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  SRC = path.resolve(process.argv[2] ?? path.join(game, 'src')),
  OUT = path.resolve(process.argv[3] ?? path.join(game, '../docs/generated/park-v3/frames')),
  TAG = process.argv[4] ?? '',
  W = +(process.env.W ?? 195),
  H = +(process.env.H ?? 422),
  K = +(process.env.K ?? 2),
  AT = (process.env.AT ?? '1400,3400,3520,4900,5700').split(',').map(Number);
mkdirSync(OUT, { recursive: true });
const js = path.join(OUT, `.park${TAG}.mjs`);
await build({
  entryPoints: [path.join(SRC, 'art/opening-v3.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: js,
  logLevel: 'error',
});
const M = await import(pathToFileURL(js).href + `?${Date.now()}`);
const state = (ms) => ({ t: ms, ...M.openingTimeline(ms) });

if (process.env.BENCH) {
  const med = (a) => a.sort((x, y) => x - y)[a.length >> 1],
    now = () => performance.now(),
    ctor = [],
    first = [];
  const frames = [];
  let worst = 0,
    park;
  for (let n = 0; n < 5; n++) {
    let t0 = now();
    park = new M.OpeningV3(W, H);
    ctor.push(now() - t0);
    t0 = now();
    park.render(state(0), true);
    first.push(now() - t0);
    for (let ms = 50; ms < 5850; ms += 50) {
      t0 = now();
      park.render(state(ms), true);
      park.lifted?.(3);
      const d = now() - t0;
      frames.push(d);
      if (n > 1) worst = Math.max(worst, d);
    }
  }
  let bytes = 0;
  const seen = new Set(),
    walk = (o) => {
      if (!o || typeof o !== 'object' || seen.has(o)) return;
      seen.add(o);
      if (ArrayBuffer.isView(o)) {
        if (!seen.has(o.buffer)) bytes += o.byteLength;
        seen.add(o.buffer);
        return;
      }
      for (const v of o instanceof Map ? o.values() : Object.values(o)) walk(v);
    };
  walk(park);
  console.log(
    JSON.stringify({
      WxH: `${W}x${H}`,
      kurulumMs: +ctor[0].toFixed(1),
      kurulumOrtaMs: +med(ctor).toFixed(1),
      ilkKareMs: +first[0].toFixed(1),
      kareOrtaMs: +med(frames).toFixed(2),
      enUzunKareMs: +worst.toFixed(1),
      bellekMB: +(bytes / 1048576).toFixed(2),
    }),
  );
} else {
  const park = new M.OpeningV3(W, H);
  for (const ms of AT) {
    const f = park.compose(state(ms), K);
    writeFileSync(
      path.join(OUT, `park-${String(ms).padStart(4, '0')}${TAG}.png`),
      encode({ w: f.w, h: f.h, px: Buffer.from(f.d) }),
    );
  }
  console.log(`${AT.length} kare → ${OUT}`);
}
