// FC VFX önizlemesi: game/src/art/vfx-art.ts karelerini ×4 büyütüp ofis zemini üstünde tek sayfaya dizer;
// her satırın sonunda düşman sprite'ı ve vuruşun düşman üstündeki hali (ayrışıyor mu?), en altta ×1 gerçek boy.
//   node game/tools/vfx-preview.mjs [çıkış klasörü]   (varsayılan docs/art/playtests/2026-12-03-vfx/)
//   → vfx-preview.png (×4 sayfa), vfx-sheet.png (×1 doku, Phaser'daki `vfx`)
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(GAME, '..');
const OUT = resolve(ROOT, process.argv[2] ?? 'docs/art/playtests/2026-12-03-vfx');
mkdirSync(OUT, { recursive: true });

const { outputFiles } = await build({
  stdin: {
    contents: `export { vfxSheet, drawVfx, VFX_FRAMES, vfxPixels } from './src/art/vfx-art.ts';`,
    resolveDir: GAME,
    loader: 'ts',
  },
  bundle: true,
  format: 'iife',
  globalName: 'VFXK',
  write: false,
});
const atlasPng =
  'data:image/png;base64,' + readFileSync(resolve(GAME, 'public/assets/sprites.png')).toString('base64');
const atlas = JSON.parse(readFileSync(resolve(GAME, 'public/assets/sprites.json'), 'utf8'));

const b = await chromium.launch({ args: ['--mute-audio'] });
const pg = await b.newPage();
await pg.addScriptTag({ content: outputFiles[0].text });
const res = await pg.evaluate(
  async ({ atlasPng, atlas }) => {
    const { vfxSheet, drawVfx, VFX_FRAMES, vfxPixels } = window.VFXK;
    const img = new Image();
    img.src = atlasPng;
    await img.decode();
    const fr = Array.isArray(atlas.frames)
      ? Object.fromEntries(atlas.frames.map((f) => [f.filename, f.frame]))
      : Object.fromEntries(Object.entries(atlas.frames).map(([k, v]) => [k, v.frame]));
    const S = 4,
      GAP = 6,
      LABEL = 150;
    const groups = [
      ['Kaşe', /^vfx_kase_/],
      ['Excel', /^vfx_excel_/],
      ['Faks', /^vfx_faks_/],
      ['Legacy', /^vfx_legacy_/],
      ['Sunum Lazeri', /^vfx_lazer_/],
      ['Kritik', /^vfx_crit_/],
      ['Ulti alevi', /^vfx_ulti_flame_(pinar|mahmut|ibo|serkan|hale)_/],
      ['Ulti alevi 2', /^vfx_ulti_flame_(huseyin|erhan|mehmet|timur|nuri)_/],
    ];
    const enemies = ['zombie_walk_0', 'yalaka_walk_0'];
    const rows = groups.map(([label, re]) => ({ label, names: VFX_FRAMES.filter((n) => re.test(n)) }));
    const rowW = (r) => r.names.reduce((a, n) => a + vfxPixels(n).w * S + GAP, 0);
    const rowH = (r) => Math.max(...r.names.map((n) => vfxPixels(n).h * S), 34 * S);
    const extra = 2 * (40 * S + GAP) + 40 * S;
    const W = LABEL + Math.max(...rows.map(rowW)) + extra + 20;
    const sheet = vfxSheet(document);
    const H = rows.reduce((a, r) => a + rowH(r) + 14, 10) + sheet.canvas.height * 1 + 60;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    // ofis zemini (systems/office.ts: 16 px karo, iki ton) ×4
    for (let y = 0; y < H; y += 16 * S)
      for (let x = 0; x < W; x += 16 * S) {
        g.fillStyle = ((x + y) / (16 * S)) % 2 ? '#2b2739' : '#2f2a3e';
        g.fillRect(x, y, 16 * S, 16 * S);
      }
    g.font = 'bold 18px monospace';
    let y = 10;
    for (const r of rows) {
      const h = rowH(r);
      g.fillStyle = '#f5f1ff';
      g.fillText(r.label, 10, y + h / 2 + 6);
      let x = LABEL;
      for (const n of r.names) {
        const p = vfxPixels(n);
        drawVfx(g, n, x, y + (h - p.h * S) / 2, S);
        x += p.w * S + GAP;
      }
      // karşılaştırma: düşman sprite'ı (×4) ve üstünde bu grubun ilk vuruş/iz karesi
      x += 20;
      const e = fr[enemies[0]];
      if (e) {
        g.drawImage(img, e.x, e.y, e.w, e.h, x, y + h - e.h * S, e.w * S, e.h * S);
        x += 40 * S + GAP;
        g.drawImage(img, e.x, e.y, e.w, e.h, x, y + h - e.h * S, e.w * S, e.h * S);
        const hit = r.names.find((n) => /_hit_1$|crit_1$|_flame_.*_0$/.test(n)) ?? r.names[0];
        const p = vfxPixels(hit);
        drawVfx(g, hit, x + (((e.w - p.w) / 2) | 0) * S, y + h - e.h * S + ((e.h / 2 - p.h / 2) | 0) * S, S);
      }
      y += h + 14;
    }
    g.fillStyle = '#f5f1ff';
    g.fillText('x1 doku (vfx)', 10, y + 20);
    g.drawImage(sheet.canvas, LABEL, y + 6);
    return {
      page: cv.toDataURL('image/png'),
      sheet: sheet.canvas.toDataURL('image/png'),
      frames: sheet.frames.length,
      size: [sheet.canvas.width, sheet.canvas.height],
    };
  },
  { atlasPng, atlas },
);
await b.close();
const save = (f, d) => writeFileSync(resolve(OUT, f), Buffer.from(d.split(',')[1], 'base64'));
save('vfx-preview.png', res.page);
save('vfx-sheet.png', res.sheet);
console.log(`vfx: ${res.frames} kare, doku ${res.size.join('×')} → ${OUT}`);
