#!/usr/bin/env node
// Marka kapağı "Kapanan asansör" (Cenk 2026-12-23: K1, L1, Y2) → docs/art/2026-12-23-brand/cover/ (SVG + PNG) ve
// link paylaşım görseli game/public/icons/share.jpg. Ad, aynı klasördeki logo/*.svg'den.
// Kullanım (repo kökünden): node game/tools/brand-cover-build.mjs [kadraj adı parçası]   (ses yok)
// Karşılaştırma sayfası: SHEET=<yol.png> ile dört kadraj tek sayfada.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { cover } from './brand-cover/scene.mjs';
import { LAYOUTS } from './brand-cover/layouts.mjs';
import { encode8 } from './brand-cover/png8.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const brand = path.join(root, 'docs/art/2026-12-23-brand');
const logo = (file = 'logo-survivors-dark-bg') =>
  readFileSync(path.join(brand, `logo/${file}.svg`), 'utf8').replace(/^<svg[^>]*>|<\/svg>\s*$/g, '');
const only = process.argv[2] ?? '';

// ekran görüntüsünün ham pikselleri (RGBA), tarayıcının kendi çözücüsüyle
const pixels = async (page, png) => {
  const b64 = await page.evaluate(
    async (url) => {
      const im = await createImageBitmap(await (await fetch(url)).blob());
      const c = new OffscreenCanvas(im.width, im.height).getContext('2d');
      c.drawImage(im, 0, 0);
      const blob = new Blob([c.getImageData(0, 0, im.width, im.height).data]);
      return new Promise((ok) => {
        const r = new FileReader();
        r.onload = () => ok(r.result.split(',')[1]);
        r.readAsDataURL(blob);
      });
    },
    `data:image/png;base64,${png.toString('base64')}`,
  );
  return Buffer.from(b64, 'base64');
};

const browser = await chromium.launch({ args: ['--mute-audio'] });
for (const [name, layout] of Object.entries(LAYOUTS)) {
  if (!name.includes(only)) continue;
  const svg = cover(layout, logo(layout.logo.file));
  const out = path.join(brand, 'cover', name);
  writeFileSync(`${out}.svg`, svg);
  const page = await browser.newPage({ viewport: { width: layout.W, height: layout.H } });
  await page.setContent(`<style>html,body{margin:0;overflow:hidden}svg{display:block}</style>${svg}`);
  const px = await pixels(page, await page.screenshot());
  writeFileSync(`${out}.png`, encode8({ w: layout.W, h: layout.H, px }));
  if (name.includes('share'))
    await page.screenshot({
      path: path.join(root, 'game/public/icons/share.jpg'),
      type: 'jpeg',
      quality: 82,
    });
  await page.close();
  console.log(name);
}
if (process.env.SHEET) {
  const src = (n) =>
    `data:image/png;base64,${readFileSync(path.join(brand, 'cover', `${n}.png`)).toString('base64')}`;
  const [phone, ipad, share, square] = Object.keys(LAYOUTS);
  const fig = (n, h) =>
    `<figure><img src="${src(n)}" style="height:${h}px"><figcaption>${n.replace('cover-', '')}</figcaption></figure>`;
  const page = await browser.newPage({ viewport: { width: 2560, height: 1420 } });
  await page.setContent(`<style>body{margin:0;background:#1b1e2a;color:#9aa3c0;font:600 22px -apple-system,sans-serif}.w{display:flex;gap:44px;padding:40px}.c{display:flex;flex-direction:column;gap:30px}figure{margin:0}img{display:block;border-radius:18px}figcaption{margin-top:10px}</style>
  <div class="w">${fig(phone, 1290)}${fig(ipad, 1290)}<div class="c">${fig(share, 440)}${fig(square, 780)}</div></div>`);
  await page.screenshot({ path: process.env.SHEET });
}
await browser.close();
