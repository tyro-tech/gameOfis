// Düşman v2 karelerini oyunun atlasına gömer (açılışta çizilmesin): src/art/enemy*.ts → public/assets/enemies.*
//   npm run game:enemies                         → game/public/assets/enemies.png + enemies.json (oyun bunu yükler)
//   npm run game:enemies -- <klasör>             → aynı ikili, verilen klasöre
//   npm run game:enemies -- <klasör> --frames    → ayrıca kare başına PNG: <klasör>/frames/<kare>.png
// Tip listesi yok: `src/art/enemy*.ts` dosyalarının dışa verdiği her `*_FRAMES` tablosu + IT kadrosunun (`LOOKS`) her
// görünümü yazılır; yeni tip = yeni kare. Aynı adı iki tablo verirse hata. Çapa kare boyundan: 40×34 ayak hizası (31/34),
// diğerleri taban; kadro ve `data/enemy-look.json` mid listesi kare ortası (bugün oyunda durdukları yer). JSON, sprites.json ile aynı biçimdedir (Phaser atlas hash). Kareler sıralı ve aynı piksel aynı yeri
// paylaşır: aynı kaynak her makinede aynı dosyayı verir. Güncelliği `src/art/enemy-look.test.ts` korur.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { encode } from './png-rgba.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  FOOT = { x: 0.5, y: 31 / 34 },
  BASE = { x: 0.5, y: 1 },
  MID = { x: 0.5, y: 0.5 },
  LOOK = JSON.parse(readFileSync(path.join(root, 'src/data/enemy-look.json'), 'utf8'));

/** Bütün düşman kareleri: { ad: { w, h, px: Buffer, anchor } } */
export async function enemyFrames() {
  const dir = path.join(root, 'src/art'),
    files = readdirSync(dir)
      .filter((f) => /^enemy.*\.ts$/.test(f) && !/\.(test|d)\.ts$/.test(f))
      .sort(),
    js = await build({
      stdin: {
        contents: [
          ...files.map((f, i) => `import * as m${i} from './${f.slice(0, -3)}';`),
          `import { LOOKS } from './roster';`,
          `import { CLASSIC, zombieFrames } from './enemy-art';`,
          `export const looks = LOOKS.map((l) => l.id);`,
          `export const sets = [...[CLASSIC, ...LOOKS].map(zombieFrames), ...[${files.map((_, i) => `m${i}`)}]`,
          `  .flatMap((m) => Object.keys(m).filter((k) => /_FRAMES$/.test(k)).map((k) => m[k]))];`,
        ].join('\n'),
        resolveDir: dir,
      },
      bundle: true,
      write: false,
      format: 'esm',
    }),
    { sets, looks } = await import(
      `data:text/javascript;base64,${Buffer.from(js.outputFiles[0].text).toString('base64')}`
    ),
    out = {},
    from = {},
    mid = [...looks, ...LOOK.mid],
    anchor = (n, c) =>
      mid.some((id) => n.startsWith(`${id}_`)) ? MID : c.w === 40 && c.h === 34 ? FOOT : BASE;
  for (const set of sets)
    for (const [n, f] of Object.entries(set)) {
      if (from[n] === f) continue; // aynı tablo başka dosyadan yeniden dışa verilmiş
      if (from[n]) throw new Error(`${n}: iki ayrı çizim`);
      from[n] = f;
      const c = f();
      out[n] = {
        w: c.w,
        h: c.h,
        px: Buffer.from(c.pixels()),
        anchor: anchor(n, c),
      };
    }
  return out;
}

/**
 * Raf raf dizer (1 px boşluk); boyu büyük kare önce, eşitse ada göre. `maxH` aşılınca yeni sayfa: her sayfa ayrı doku
 * (`pages`, kareleri kendi içinde); tek sayfada sonuç doğrudan o sayfadır.
 */
export function pack(frames, W = 1024, maxH = Infinity) {
  const at = new Map(),
    size = [0],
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
    if (y + f.h > maxH) [x, y, row] = [0, 0, size.push(0) * 0];
    at.set(id, [size.length - 1, x, y]);
    x += f.w + 1;
    row = Math.max(row, f.h);
    size[size.length - 1] = y + row;
  }
  const pages = size.map((h) => ({ w: W, h, px: Buffer.alloc(W * h * 4), frames: {} }));
  for (const n of [...names].sort()) {
    const { w, h, px: src, anchor, id } = frames[n],
      [p, fx, fy] = at.get(id);
    for (let j = 0; j < h; j++) src.copy(pages[p].px, ((fy + j) * W + fx) * 4, j * w * 4, (j + 1) * w * 4);
    pages[p].frames[n] = {
      frame: { x: fx, y: fy, w, h },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w, h },
      sourceSize: { w, h },
      anchor,
    };
  }
  return { ...pages[0], unique: at.size, pages };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    out = path.resolve(args.find((a) => !a.startsWith('--')) ?? path.join(root, 'public/assets')),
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
