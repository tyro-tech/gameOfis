// Park sahnesi önce/sonra (kart FO1): eski kareler docs/ux/playtests/2026-12-02-opening-park, yeniler bu klasörde.
// Önce: node game/tools/opening-v3-preview.mjs. Çalıştır: node game/tools/opening-v3-before-after.mjs
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// çıktılar ve girdiler belge klasöründe kalır (ADR 0015: araç game/tools/'ta)
const HERE = join(dirname(fileURLToPath(import.meta.url)), '../../docs/art/2026-12-03-opening-v3');
const OLD = join(HERE, '../../ux/playtests/2026-12-02-opening-park');
const b64 = (p) => 'data:image/png;base64,' + readFileSync(p).toString('base64');
const cell = (p, label, h) =>
  `<figure><img src="${b64(p)}" style="height:${h}px"><figcaption>${label}</figcaption></figure>`;
const browser = await chromium.launch({ args: ['--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 2200, height: 900 }, deviceScaleFactor: 1 });
await page.setContent(`<style>
body{margin:0;background:#1a1c24;color:#d5d7ea;font:600 15px -apple-system,sans-serif;padding:22px;width:max-content}
.row{display:flex;gap:18px;align-items:flex-start;margin-bottom:22px} figure{margin:0} img{image-rendering:pixelated;display:block;border-radius:4px} figcaption{margin-top:8px}
</style>
<div class="row">
${cell(join(OLD, 'phone-2-vitrin.png'), 'önce · telefon · güneşli', 760)}
${cell(join(HERE, 'park-phone-sun.png'), 'sonra · telefon · güneşli (201×437, ×3)', 760)}
${cell(join(OLD, 'phone-5-mask.png'), 'önce · karanlık', 760)}
${cell(join(HERE, 'park-phone-storm.png'), 'sonra · fırtına', 760)}
${cell(join(HERE, 'park-phone-flash.png'), 'sonra · şimşek anı', 760)}
</div>
<div class="row">
${cell(join(OLD, 'pc-2-vitrin.png'), 'önce · PC 1280×800', 420)}
${cell(join(HERE, 'park-pc-sun.png'), 'sonra · PC (427×267, ×3)', 420)}
${cell(join(HERE, 'park-pc-flash.png'), 'sonra · PC şimşek anı', 420)}
</div>`);
await page.waitForTimeout(300);
const box = await page.evaluate(() => [document.body.scrollWidth + 44, document.body.scrollHeight + 22]);
await page.setViewportSize({ width: box[0], height: box[1] });
await page.screenshot({ path: join(HERE, 'park-before-after.jpg'), type: 'jpeg', quality: 88 });
// oturan Pınar önce/sonra + siluet (Cenk 2026-12-03: "oturduğu anlaşılmıyor" → "bacak bacak üstüne ve hafif yana")
await page.setViewportSize({ width: 2200, height: 900 });
await page.setContent(`<style>
body{margin:0;background:#1a1c24;color:#d5d7ea;font:600 15px -apple-system,sans-serif;padding:22px;width:max-content}
.row{display:flex;gap:18px;align-items:flex-start} figure{margin:0} img{image-rendering:pixelated;display:block;border-radius:4px} figcaption{margin-top:8px}
</style>
<div class="row">
${cell(join(HERE, 'pinar-seated-before-x5.png'), 'önce · rev 3 (botlar kırpık, diz yamuk)', 640)}
${cell(join(HERE, 'pinar-seated-x5.png'), 'sonra · rev 4 (tam bot, düzgün diz)', 640)}
${cell(join(HERE, 'pinar-seated-silhouette-x5.png'), 'sonra · siluet testi', 640)}
${cell(join(HERE, 'pinar-seated-storm-before-x5.png'), 'önce · rev 3 fırtına', 640)}
${cell(join(HERE, 'pinar-seated-storm-x5.png'), 'sonra · rev 4 fırtına', 640)}
</div>`);
await page.waitForTimeout(300);
const box2 = await page.evaluate(() => [document.body.scrollWidth + 44, document.body.scrollHeight + 22]);
await page.setViewportSize({ width: box2[0], height: box2[1] });
await page.screenshot({ path: join(HERE, 'pinar-seated-v3-before-after-x5.png') });
await browser.close();
console.log('önce/sonra →', join(HERE, 'park-before-after.jpg'));
