// Mürekkep dilindeki kahraman karelerini PNG atlasına yazar (telefonda açılışta çizilmesin: 240×184'lük tek kare Mac'te
// ~100 ms). Kaynak kod `src/art/<kişi>-ink-*.ts`; dışa verdiği her `*_INK_FIGURE | _EXTRA | _FIELD | _AVATAR` tablosu.
//   node game/tools/hero-atlas.mjs [klasör]   → heroes.png + heroes.json (varsayılan game/public/assets)
// JSON, sprites.json ile aynı biçimde (Phaser atlas hash). Henüz oyuna bağlı değil; çıktı elle commit'lenmez.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { encode } from './png-rgba.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  dir = path.join(root, 'src/art'),
  out = path.resolve(process.argv[2] ?? path.join(root, 'public/assets')),
  files = readdirSync(dir)
    .filter((f) => /-ink-.*\.ts$/.test(f) && !/\.test\.ts$/.test(f))
    .sort(),
  js = await build({
    stdin: {
      contents: files.map((f, i) => `export * as m${i} from './${f.slice(0, -3)}';`).join('\n'),
      resolveDir: dir,
    },
    bundle: true,
    write: false,
    format: 'esm',
  }),
  mods = await import(
    `data:text/javascript;base64,${Buffer.from(js.outputFiles[0].text).toString('base64')}`
  ),
  frames = Object.values(mods)
    .flatMap((m) => Object.entries(m))
    .filter(([k]) => /_INK_(FIGURE|EXTRA|FIELD|AVATAR)$/.test(k) && k !== 'INK_AVATAR')
    .flatMap(([k, t]) =>
      Object.entries(t).map(([name, make]) => {
        const f = make();
        return {
          name,
          w: f.w,
          h: f.h,
          px: Buffer.from(f.pixels()),
          // saha karesi ayaktan (64×60, taban y = 44), öbürleri sol üstten
          anchor: k.endsWith('_FIELD') ? { x: 0.5, y: 44 / 60 } : { x: 0, y: 0 },
        };
      }),
    )
    .sort((a, b) => b.h - a.h || (a.name < b.name ? -1 : 1)),
  W = 1024;
let x = 0,
  y = 0,
  row = 0;
for (const f of frames) {
  if (x + f.w > W) [x, y, row] = [0, y + row + 1, 0];
  [f.x, f.y] = [x, y];
  x += f.w + 1;
  row = Math.max(row, f.h);
}
const H = y + row,
  px = Buffer.alloc(W * H * 4);
for (const f of frames)
  for (let j = 0; j < f.h; j++) f.px.copy(px, ((f.y + j) * W + f.x) * 4, j * f.w * 4, (j + 1) * f.w * 4);
mkdirSync(out, { recursive: true });
const png = encode({ w: W, h: H, px });
writeFileSync(path.join(out, 'heroes.png'), png);
writeFileSync(
  path.join(out, 'heroes.json'),
  JSON.stringify({
    frames: Object.fromEntries(
      frames
        .map(({ name, x, y, w, h, anchor }) => [
          name,
          {
            frame: { x, y, w, h },
            rotated: false,
            trimmed: false,
            spriteSourceSize: { x: 0, y: 0, w, h },
            sourceSize: { w, h },
            anchor,
          },
        ])
        .sort(([a], [b]) => (a < b ? -1 : 1)),
    ),
    meta: {
      app: 'game/tools/hero-atlas.mjs',
      image: 'heroes.png',
      format: 'RGBA8888',
      size: { w: W, h: H },
      scale: '1',
    },
  }),
);
console.log(`${frames.length} kare · ${W}×${H} · ${(png.length / 1024).toFixed(0)} KB · ${out}`);
