// Mürekkep dilindeki kahraman karelerini oyunun atlasına gömer (açılışta çizilmesin: 240×184'lük tek kare Mac'te ~100 ms):
// src/art/<kişi>-ink-*.ts → public/assets/heroes*
//   npm run game:heroes               → game/public/assets/heroes-<sayfa>.png + heroes.json (oyun bunu yükler; commit'lenir)
//   npm run game:heroes -- <klasör>   → aynı ikili, verilen klasöre
// Kişi listesi yok: dosyaların dışa verdiği her `*_INK_FIGURE | _EXTRA | _FIELD | _AVATAR` tablosu yazılır; avatarı olmayan (yalnız
// ara sahnede oynayan) figür atlasa girmez. Aynı adı iki
// tablo verirse hata. Dizilim düşman atlasıyla aynı (`enemy-atlas.mjs pack`): aynı kaynak her makinede aynı
// dosyayı verir. Güncelliği `src/art/hero-look.test.ts` korur. Oyundaki kaydı `src/art/hero-looks.ts ink(...)`.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { pack } from './enemy-atlas.mjs';
import { encode } from './png-rgba.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** doku kenarı: aşan kareler ikinci sayfaya (tek doku anahtarı, Phaser multiatlas) */
export const HERO_W = 2048;
/** atlas sayfaları ve oyunun okuduğu JSON (kareler sayfa sayfa) */
export const heroPages = async () => {
  const { pages, unique } = pack(await heroFrames(), HERO_W, HERO_W);
  return {
    pages,
    unique,
    json: {
      textures: pages.map((p, i) => ({
        image: `heroes-${i}.png`,
        format: 'RGBA8888',
        size: { w: p.w, h: p.h },
        scale: 1,
        frames: Object.entries(p.frames).map(([filename, f]) => ({ filename, ...f })),
      })),
      meta: { app: 'game/tools/hero-atlas.mjs' },
    },
  };
};

/** Bütün mürekkep kareleri: { ad: { w, h, px: Buffer, anchor } }. Saha karesi ayaktan (64×60, taban y = 44), öbürleri sol üstten. */
export async function heroFrames() {
  const dir = path.join(root, 'src/art'),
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
    sets = Object.values(mods).flatMap((m) => Object.entries(m)),
    ready = new Set(sets.map(([k]) => /^(.+)_INK_AVATAR$/.exec(k)?.[1])),
    out = {};
  for (const [k, table] of sets) {
    const who = /^(.+)_INK_(FIGURE|EXTRA|FIELD|AVATAR)$/.exec(k)?.[1];
    if (!who || !ready.has(who)) continue;
    for (const [name, make] of Object.entries(table)) {
      if (out[name]) throw new Error(`${name}: iki ayrı çizim`);
      const f = make();
      out[name] = {
        w: f.w,
        h: f.h,
        px: Buffer.from(f.pixels()),
        anchor: k.endsWith('_FIELD') ? { x: 0.5, y: 44 / 60 } : { x: 0, y: 0 },
      };
    }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = path.resolve(process.argv[2] ?? path.join(root, 'public/assets')),
    { pages, unique, json } = await heroPages();
  mkdirSync(out, { recursive: true });
  let kb = 0;
  pages.forEach((p, i) => {
    const png = encode(p);
    kb += png.length / 1024;
    writeFileSync(path.join(out, `heroes-${i}.png`), png);
  });
  writeFileSync(path.join(out, 'heroes.json'), JSON.stringify(json));
  console.log(
    `${json.textures.reduce((a, t) => a + t.frames.length, 0)} kare (${unique} farklı) · ${pages.map((p) => `${p.w}×${p.h}`).join(' + ')} · ${kb.toFixed(0)} KB · ${out}`,
  );
}
