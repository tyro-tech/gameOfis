// Pınar yüz karşılaştırması (kart FO1 revizyon): boyalı ikon · eski büst (main) · v3 · A · B · C (64×72, ×6).
// Çalıştır (repo kökünden): node docs/art/2026-12-03-opening-v3/face-compare.mjs [eski heroArt.ts yolu]
// Ses yok.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..');
const bundle = async (entry) =>
  (
    await build({
      stdin: {
        contents: `import { heroBust } from ${JSON.stringify(entry)}; window.__bust = (o) => heroBust('pinar', o).canvas.toDataURL();`,
        resolveDir: ROOT,
      },
      bundle: true,
      write: false,
      format: 'iife',
      loader: { '.json': 'json' },
    })
  ).outputFiles[0].text;
const b64 = (p) => 'data:image/png;base64,' + readFileSync(p).toString('base64');
const browser = await chromium.launch({ args: ['--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 560 }, deviceScaleFactor: 1 });
const bust = async (entry) => {
  await page.setContent('<body></body>');
  await page.addScriptTag({ content: await bundle(entry) });
  return page.evaluate(() => window.__bust());
};
const NEW = join(ROOT, 'game/src/ui/heroArt.ts');
const variant = async (face) => {
  await page.setContent('<body></body>');
  await page.addScriptTag({ content: await bundle(NEW) });
  return page.evaluate((face) => window.__bust({ face }), face);
};
const oldPath = process.argv[2];
const old = oldPath && existsSync(oldPath) ? await bust(resolve(oldPath)) : null;
const v3 = await variant('v3'),
  A = await variant('a'),
  B = await variant('b'),
  C = await variant('c');
const cell = (src, label, css = '') =>
  `<figure><div class="f"><img src="${src}" style="${css}"></div><figcaption>${label}</figcaption></figure>`;
await page.setContent(`<style>
body{margin:0;background:#1a1c24;color:#d5d7ea;font:600 15px -apple-system,sans-serif;display:flex;gap:22px;padding:24px;align-items:flex-start}
figure{margin:0} .f{width:340px;height:460px;background:#f6c63e;overflow:hidden;position:relative;border-radius:6px}
img{image-rendering:pixelated;position:absolute} figcaption{margin-top:10px}
</style>
${cell(b64(join(HERE, '../2026-12-03-painted-icon/icon-1024.png')), 'boyalı ikon (hedef)', 'width:680px;left:-178px;top:-90px;image-rendering:auto')}
${old ? cell(old, 'eski büst (main)', 'width:384px;left:-22px;top:20px') : ''}
${cell(v3, 'v3 (beğenilmedi)', 'width:384px;left:-22px;top:20px')}
${cell(A, 'A: yumuşak oval, badem göz', 'width:384px;left:-22px;top:20px')}
${cell(B, 'B: iri açık göz, kısa çene', 'width:384px;left:-22px;top:20px')}
${cell(C, 'C: dar yüz, yarı inik kapak', 'width:384px;left:-22px;top:20px')}`);
await page.waitForTimeout(200);
const w = await page.evaluate(() => document.body.scrollWidth);
await page.setViewportSize({ width: Math.max(800, w), height: 540 });
await page.screenshot({ path: join(HERE, 'pinar-face-v2-compare.png') });
await browser.close();
console.log('yüz karşılaştırması →', join(HERE, 'pinar-face-v2-compare.png'));
