// İnce piksel boss karelerini PNG'ye gömer (bir kareyi kodla çizmek 0,2–0,8 sn): src/art/<boss>-ink-*.ts → public/assets/boss*
//   npm run game:bosses               → game/public/assets/bosses.json + boss-*.png + ent-*.png (oyun bunları yükler; commit'lenir)
//   npm run game:bosses -- <klasör>   → aynı dosyalar, verilen klasöre
// Sayfa = doku anahtarı (ad `_` yerine `-`): `boss_<spr>` saha kareleri (`*_INK_FRAMES`; CEO kıyafet başına ayrı), `boss_bust`
// büstler (`<tür>`, arka plansız `<tür>_bare`), `ent_<tür>` boss sahnesi (`*_INK_FIGURE` + saçılan nesne `prop<i>`; figürün boss
// renginde rim'i içinde, kenarda ENT_PAD px pay). Hangi sayfanın ne zaman yüklendiği `src/art/boss-pages.ts`'te. Güncelliği
// `src/art/boss-pages.test.ts` korur.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { pack } from './enemy-atlas.mjs';
import { encode } from './png-rgba.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  json = (f) => JSON.parse(readFileSync(path.join(root, 'src/data', f), 'utf8'));
/** dışa verilen tabloların öneki → boss'un iç kimliği ve saha dokusu */
const BOSS = {
  MUTE: ['mute', 'mute'],
  HAYRO: ['kuyruk', 'kuyruk'],
  IK: ['can', 'ik'],
  BEDO: ['bedo', 'bedo'],
  CEO: ['gm', 'gm'],
  KILIT: ['m55', 'kilit'],
  SIZI: ['sizi', 'sizi'],
};
/** dokudaki rim payı (kare pikseli): 1 px tam renk + 1 px yarı saydam */
export const ENT_PAD = 2;
const MAX_W = 2048;

const frameOf = (f) => ({ w: f.w, h: f.h, px: Buffer.from(f.pixels()), anchor: { x: 0, y: 0 } });

/** Boss renginde rim: figür karesi her yanda ENT_PAD büyür. */
function rimmed({ w, h, px, anchor }, hex) {
  const W = w + ENT_PAD * 2,
    H = h + ENT_PAD * 2,
    d = Buffer.alloc(W * H * 4),
    rim = parseInt(hex.slice(1), 16);
  for (let y = 0; y < h; y++) px.copy(d, ((y + ENT_PAD) * W + ENT_PAD) * 4, y * w * 4, (y + 1) * w * 4);
  let on = new Uint8Array(W * H).map((_, i) => (d[i * 4 + 3] ? 1 : 0));
  for (const al of [255, 110]) {
    const next = on.slice();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (on[i]) continue;
        let hit = false;
        for (let v = Math.max(0, y - 1); v <= Math.min(H - 1, y + 1) && !hit; v++)
          for (let u = Math.max(0, x - 1); u <= Math.min(W - 1, x + 1) && !hit; u++) hit = !!on[v * W + u];
        if (!hit) continue;
        next[i] = 1;
        d.set([rim >> 16, (rim >> 8) & 255, rim & 255, al], i * 4);
      }
    on = next;
  }
  return { w: W, h: H, px: d, anchor };
}

/** dolu sütunlar ve ilk satır (kare pikseli, rimsiz): [x0, x1, y0] */
function extent({ w, h, px }) {
  let [x0, x1, y0] = [w, 0, h];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (px[(y * w + x) * 4 + 3]) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        y0 = Math.min(y0, y);
      }
  return [x0, x1, y0];
}

/** Bütün sayfalar: { anahtar: { w, h, px, unique } } ve oyunun okuduğu dizin (kare → x, y, w, h). */
export async function bossPages() {
  const dir = path.join(root, 'src/art'),
    files = readdirSync(dir)
      .filter(
        (f) => /^(mute|hayro|ik|bedo|ceo|kilitcioglu|sizi)-ink-.*\.ts$/.test(f) && !/\.test\.ts$/.test(f),
      )
      .sort(),
    js = await build({
      stdin: {
        contents: files.map((f) => `export * from './${f.slice(0, -3)}';`).join('\n'),
        resolveDir: dir,
      },
      bundle: true,
      write: false,
      format: 'esm',
    }),
    art = await import(
      `data:text/javascript;base64,${Buffer.from(js.outputFiles[0].text).toString('base64')}`
    ),
    col = { ...json('bossc.json'), sizi: json('survivor.json').finale.tint },
    sets = { boss_bust: {} },
    info = {};
  for (const [pre, [type, spr]] of Object.entries(BOSS)) {
    for (const [n, f] of Object.entries(art[`${pre}_INK_FRAMES`]))
      (sets[`boss_${/^gmk\d/.exec(n)?.[0] ?? spr}`] ??= {})[n] = frameOf(f());
    sets.boss_bust[type] = frameOf(art[`${pre}_INK_BUST`].bust());
    sets.boss_bust[`${type}_bare`] = frameOf(art[`${pre}_INK_BUST`].bare());
    const e = art[`${pre}_INK_ENTRANCE`],
      page = (sets[`ent_${type}`] = {}),
      raw = Object.fromEntries(Object.entries(e.frames).map(([n, f]) => [n, frameOf(f())])),
      hold = e.hold.map((n) => extent(raw[n]));
    for (const [n, f] of Object.entries(raw)) page[n] = rimmed(f, col[type]);
    e.prop.frames.forEach((f, i) => (page[`prop${i}`] = frameOf(f())));
    info[`ent_${type}`] = {
      rest: extent(raw[e.vs.rest]),
      hold: [Math.min(...hold.map((q) => q[0])), Math.max(...hold.map((q) => q[1]))],
    };
  }
  const pages = {},
    index = {};
  for (const [key, frames] of Object.entries(sets)) {
    const w = Math.max(...Object.values(frames).map((f) => f.w)),
      cols = Math.min(
        Math.ceil(Math.sqrt(Object.keys(frames).length * 1.5)),
        Math.floor((MAX_W + 1) / (w + 1)),
      ),
      p = pack(frames, cols * (w + 1) - 1);
    if (Math.max(p.w, p.h) > MAX_W) throw new Error(`${key}: sayfa ${p.w}×${p.h}, sınır ${MAX_W}`);
    pages[key] = p;
    index[key] = {
      ...info[key],
      frames: Object.fromEntries(
        Object.entries(p.frames).map(([n, { frame: f }]) => [n, [f.x, f.y, f.w, f.h]]),
      ),
    };
  }
  return { pages, index };
}
export const pageFile = (key) => `${key.replaceAll('_', '-')}.png`;

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = path.resolve(process.argv[2] ?? path.join(root, 'public/assets')),
    { pages, index } = await bossPages();
  mkdirSync(out, { recursive: true });
  let kb = 0;
  for (const [key, p] of Object.entries(pages)) {
    const png = encode(p);
    kb += png.length / 1024;
    writeFileSync(path.join(out, pageFile(key)), png);
    console.log(
      `${key}: ${Object.keys(p.frames).length} kare (${p.unique} farklı) · ${p.w}×${p.h} · ${(png.length / 1024).toFixed(0)} KB · doku ${((p.w * p.h * 4) / 1048576).toFixed(1)} MB`,
    );
  }
  writeFileSync(path.join(out, 'bosses.json'), JSON.stringify(index));
  console.log(`${Object.keys(pages).length} sayfa · ${kb.toFixed(0)} KB · ${out}`);
}
