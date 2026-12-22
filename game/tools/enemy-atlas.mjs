// Düşman v2 karelerini PNG'ye gömer (açılışta çizilmesin): art/enemy-*art.ts → tek atlas.
//   npm run game:enemies                         → docs/generated/enemy-atlas/enemies.png + enemies.json
//   npm run game:enemies -- <klasör>             → aynı ikili, verilen klasöre
//   npm run game:enemies -- <klasör> --frames    → ayrıca kare başına PNG: <klasör>/frames/<kare>.png
// JSON, sprites.json ile aynı biçimdedir (Phaser atlas hash, kare adı = oyundaki ad, çapa dahil). Kareler ada göre
// sıralı ve aynı piksel aynı yeri paylaşır: aynı kaynak her makinede aynı dosyayı verir. Oyuna kendiliğinden bağlanmaz.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { encode } from './png-rgba.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  // Çapa = karenin BUGÜN oyunda durduğu yer. Atlastan gelen insanlar ayaktan, küçükler tabandan asılı; açılışta tuvale
  // çizilen dokular (kadro `zw_*`, `bug_*`, dasher) ise çapasız, yani kare ortasından. Ortak bir çapaya geçmek sprite'ı
  // ~14 px yukarı kaydırır (gölge, isabet hissi): ayrı karar, burada yapılmaz.
  FOOT = { x: 0.5, y: 31 / 34 },
  BASE = { x: 0.5, y: 1 },
  MID = { x: 0.5, y: 0.5 };

/** Bütün düşman kareleri: { ad: { w, h, px: Buffer, anchor } } */
export async function enemyFrames() {
  const js = await build({
    stdin: {
      contents: `export * from './enemy-art'; export * from './enemy-crew-art'; export * from './enemy-paper-art'; export * from './enemy-bugs-art'; export { LOOKS } from './roster';`,
      resolveDir: path.join(root, 'src/art'),
    },
    bundle: true,
    write: false,
    format: 'esm',
  });
  const art = await import(
      `data:text/javascript;base64,${Buffer.from(js.outputFiles[0].text).toString('base64')}`
    ),
    out = {},
    add = (set, anchor, mid = /^$/) => {
      for (const [n, f] of Object.entries(set)) {
        const c = f();
        out[n] = { w: c.w, h: c.h, px: Buffer.from(c.pixels()), anchor: mid.test(n) ? MID : anchor };
      }
    };
  add(art.zombieFrames(art.CLASSIC), FOOT);
  for (const L of art.LOOKS) add(art.zombieFrames(L), MID);
  add(art.CREW_FRAMES, FOOT, /^dasher_/);
  add(art.SMALL_FRAMES, BASE);
  add(art.PAPER_FRAMES, BASE, /^invite_/);
  add(art.BUG_FRAMES, MID);
  return out;
}

/** Raf raf dizer (1 px boşluk); boyu büyük kare önce, eşitse ada göre. */
export function pack(frames, W = 1024) {
  const at = new Map(),
    names = Object.keys(frames).sort((a, b) => frames[b].h - frames[a].h || (a < b ? -1 : 1));
  let x = 0,
    y = 0,
    row = 0;
  for (const n of names) {
    const f = frames[n],
      id = `${f.w}x${f.h}:${f.px.toString('base64')}`;
    f.id = id;
    if (at.has(id)) continue;
    if (x + f.w > W) [x, y, row] = [0, y + row + 1, 0];
    at.set(id, [x, y]);
    x += f.w + 1;
    row = Math.max(row, f.h);
  }
  const H = y + row,
    px = Buffer.alloc(W * H * 4),
    json = {};
  for (const n of names) {
    const { w, h, px: src, anchor, id } = frames[n],
      [fx, fy] = at.get(id);
    for (let j = 0; j < h; j++) src.copy(px, ((fy + j) * W + fx) * 4, j * w * 4, (j + 1) * w * 4);
    json[n] = {
      frame: { x: fx, y: fy, w, h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w, h },
      sourceSize: { w, h },
      anchor,
    };
  }
  const sorted = Object.fromEntries(
    Object.keys(json)
      .sort()
      .map((n) => [n, json[n]]),
  );
  return { w: W, h: H, px, unique: at.size, frames: sorted };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    out = path.resolve(
      args.find((a) => !a.startsWith('--')) ?? path.join(root, '../docs/generated/enemy-atlas'),
    ),
    frames = await enemyFrames(),
    a = pack(frames);
  mkdirSync(out, { recursive: true });
  writeFileSync(path.join(out, 'enemies.png'), encode(a));
  writeFileSync(
    path.join(out, 'enemies.json'),
    JSON.stringify({
      frames: a.frames,
      meta: {
        app: 'game/tools/enemy-atlas.mjs',
        image: 'enemies.png',
        format: 'RGBA8888',
        size: { w: a.w, h: a.h },
        scale: '1',
      },
    }),
  );
  if (args.includes('--frames')) {
    mkdirSync(path.join(out, 'frames'), { recursive: true });
    for (const [n, f] of Object.entries(frames))
      writeFileSync(path.join(out, 'frames', `${n}.png`), encode(f));
  }
  console.log(`${Object.keys(frames).length} kare (${a.unique} farklı) · ${a.w}×${a.h} · ${out}`);
}
