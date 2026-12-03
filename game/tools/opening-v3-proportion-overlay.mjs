// Oran kontrolü (kart FO1b rev 6): boyalı kapak ile Pınar büstü aynı baş yüksekliğine ölçeklenir ve üst üste
// bindirilir (büst %50 saydam). Baş H = kulaklık bandı tepesi–çene: kapakta y 252–710 (icon-1024), büstte y 7–41,6.
// Kılavuz çizgiler: baş tepesi, çene, kapaktaki bardak kapağı tepesi ve el üst/alt.
// Çalıştır (repo kökünden): node game/tools/opening-v3-proportion-overlay.mjs [önceki heroArt.ts]. Ses yok.
// Önceki dosya verilirse "önce" bindirmesi de çizilir (önceki dosya game/src/ui/ içinde olmalı: göreli importlar).
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// çıktılar ve girdiler belge klasöründe kalır (ADR 0015: araç game/tools/'ta)
const HERE = join(dirname(fileURLToPath(import.meta.url)), '../../docs/art/2026-12-03-opening-v3');
const ROOT = resolve(HERE, '../../..');
const K = 10, // büst ölçeği
  ICON = { top: 252, chin: 710, cx: 525 },
  BUST = { top: 7, chin: 41.6, cx: 32 };
const s = ((BUST.chin - BUST.top) * K) / (ICON.chin - ICON.top),
  left = BUST.cx * K - ICON.cx * s,
  top = BUST.top * K - ICON.top * s;
const iy = (y) => Math.round(top + y * s); // kapak y → kare y
const bundle = async (entry) =>
  (
    await build({
      stdin: {
        contents: `import { heroBust } from ${JSON.stringify(entry)}; window.__b = () => heroBust('pinar').canvas.toDataURL();`,
        resolveDir: ROOT,
      },
      bundle: true,
      write: false,
      format: 'iife',
      loader: { '.json': 'json' },
    })
  ).outputFiles[0].text;
const icon =
  'data:image/png;base64,' +
  readFileSync(join(HERE, '../2026-12-03-painted-icon/icon-1024.png')).toString('base64');
const browser = await chromium.launch({ args: ['--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 2720, height: 800 }, deviceScaleFactor: 1 });
const render = async (entry) => {
  await page.setContent('<body></body>');
  await page.addScriptTag({ content: await bundle(entry) });
  return page.evaluate(() => window.__b());
};
const bust = await render(join(ROOT, 'game/src/ui/heroArt.ts'));
const prev = process.argv[2] ? await render(resolve(process.argv[2])) : null;
const lines = [
  [BUST.top * K, '#00e0ff', 'baş tepesi'],
  [BUST.chin * K, '#00e0ff', 'çene'],
  [iy(776), '#ff3b6b', 'kapak: bardak kapağı'],
  [iy(870), '#9dff5b', 'kapak: el üstü'],
  [iy(950), '#9dff5b', 'kapak: el altı'],
]
  .map(
    ([y, c, t]) =>
      `<div class="ln" style="top:${y}px;border-color:${c}"><span style="color:${c}">${t}</span></div>`,
  )
  .join('');
const iconImg = `<img src="${icon}" style="position:absolute;width:${1024 * s}px;left:${left}px;top:${top}px">`;
const bustImg = (op, src = bust) =>
  `<img src="${src}" style="position:absolute;width:${64 * K}px;left:0;top:0;image-rendering:pixelated;opacity:${op}">`;
const cell = (inner, label) =>
  `<figure><div class="f">${inner}${lines}</div><figcaption>${label}</figcaption></figure>`;
await page.setContent(`<style>
body{margin:0;background:#1a1c24;color:#d5d7ea;font:600 15px -apple-system,sans-serif;display:flex;gap:20px;padding:20px}
figure{margin:0} .f{width:${64 * K}px;height:${72 * K}px;background:#f6c63e;overflow:hidden;position:relative}
.ln{position:absolute;left:0;right:0;border-top:2px dashed} .ln span{position:absolute;right:6px;top:-18px;font-size:12px;background:#1a1c24;padding:0 4px}
figcaption{margin-top:8px}
</style>
${cell(iconImg, 'kapak (aynı baş yüksekliği)')}
${cell(bustImg(1), 'büst ×10')}
${prev ? cell(iconImg + bustImg(0.5, prev), 'önce: üst üste (büst %50)') : ''}
${cell(iconImg + bustImg(0.5), prev ? 'sonra: üst üste (büst %50)' : 'üst üste: büst %50')}`);
await page.waitForTimeout(250);
await page.screenshot({ path: join(HERE, 'proportion-overlay.png') });
// el yakın çekim (×20, aynı ölçek): büst x 0–26, y 44–70 penceresi
const win = (inner, label) =>
  `<figure><div class="w"><div style="position:absolute;left:0;top:-880px;width:${64 * K}px;height:${72 * K}px;transform:scale(2);transform-origin:0 0">${inner}${lines}</div></div><figcaption>${label}</figcaption></figure>`;
await page.setContent(`<style>
body{margin:0;background:#1a1c24;color:#d5d7ea;font:600 15px -apple-system,sans-serif;display:flex;gap:20px;padding:20px}
figure{margin:0} .w{width:520px;height:520px;background:#f6c63e;overflow:hidden;position:relative}
.ln{position:absolute;left:0;right:0;border-top:2px dashed} .ln span{display:none} figcaption{margin-top:8px}
</style>
${win(iconImg, 'kapak')}
${prev ? win(bustImg(1, prev), 'önce') : ''}
${win(bustImg(1), 'sonra (×20)')}
${win(iconImg + bustImg(0.5), 'sonra + kapak (%50)')}`);
await page.waitForTimeout(250);
await page.setViewportSize({ width: (prev ? 4 : 3) * 540 + 20, height: 590 });
await page.screenshot({ path: join(HERE, 'hand-closeup.png') });
await browser.close();
console.log(
  'oran kontrolü →',
  join(HERE, 'proportion-overlay.png'),
  '+ hand-closeup.png, ölçek',
  s.toFixed(4),
);
